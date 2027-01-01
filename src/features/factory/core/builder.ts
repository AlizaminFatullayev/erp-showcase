import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { libraryPart } from "./library";
import { palette, type Colour, type Finish } from "./palette";

type Swatch = readonly [finish: string, hex: string];

export interface Built<F extends string = Finish> {
  meshes: { finish: F; geometry: THREE.BufferGeometry }[];
  instances: { prop: string; matrices: THREE.Matrix4[] }[];
  bounds: THREE.Box3;
}

interface BoxOpts {
  /** Rotations in radians, applied around the centre of the solid. */
  rx?: number;
  ry?: number;
  rz?: number;
  /** Chamfer in metres. Omit for a plain box. */
  ch?: number;
}

interface CylOpts {
  axis?: "x" | "y" | "z";
  top?: number;
  seg?: number;
  open?: boolean;
}

/** Bevelled box, flat shaded: the edges are what catch the light. */
function chamferBox(w: number, h: number, d: number, c: number) {
  const x = w / 2, y = h / 2, z = d / 2;
  const s = [-1, 1];
  const pos: number[] = [];
  const v = (sx: number, sy: number, sz: number, axis: 0 | 1 | 2): number[] => [
    sx * (axis === 0 ? x : x - c),
    sy * (axis === 1 ? y : y - c),
    sz * (axis === 2 ? z : z - c),
  ];
  const tri = (a: number[], b: number[], e: number[]) => {
    // Orient every face away from the centre.
    const n = [
      (b[1] - a[1]) * (e[2] - a[2]) - (b[2] - a[2]) * (e[1] - a[1]),
      (b[2] - a[2]) * (e[0] - a[0]) - (b[0] - a[0]) * (e[2] - a[2]),
      (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]),
    ];
    const out = n[0] * (a[0] + b[0] + e[0]) + n[1] * (a[1] + b[1] + e[1]) + n[2] * (a[2] + b[2] + e[2]) > 0;
    pos.push(...a, ...(out ? b : e), ...(out ? e : b));
  };
  const quad = (a: number[], b: number[], e: number[], f: number[]) => {
    tri(a, b, e);
    tri(a, e, f);
  };
  for (const i of s) {
    quad(v(i, -1, -1, 0), v(i, 1, -1, 0), v(i, 1, 1, 0), v(i, -1, 1, 0));
    quad(v(-1, i, -1, 1), v(1, i, -1, 1), v(1, i, 1, 1), v(-1, i, 1, 1));
    quad(v(-1, -1, i, 2), v(1, -1, i, 2), v(1, 1, i, 2), v(-1, 1, i, 2));
    for (const j of s) {
      quad(v(i, j, -1, 0), v(i, j, 1, 0), v(i, j, 1, 1), v(i, j, -1, 1));
      quad(v(i, -1, j, 0), v(i, 1, j, 0), v(i, 1, j, 2), v(i, -1, j, 2));
      quad(v(-1, i, j, 1), v(1, i, j, 1), v(1, i, j, 2), v(-1, i, j, 2));
      for (const k of s) tri(v(i, j, k, 0), v(i, j, k, 1), v(i, j, k, 2));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * Composes many primitives into one mesh per surface finish, so a rack made of
 * two hundred beams costs a single draw call. `y` is always the underside of a solid.
 */
export class Builder<C extends string = Colour, F extends string = Finish> {
  private parts = new Map<string, THREE.BufferGeometry[]>();
  private props = new Map<string, THREE.Matrix4[]>();
  private stack = [new THREE.Matrix4()];

  /** `table` adds colours beyond the shared palette, as the facility does for its building surfaces. */
  constructor(
    readonly detail: boolean,
    private table: Record<string, Swatch> = palette,
  ) {}

  private get m() {
    return this.stack[this.stack.length - 1];
  }

  at(x: number, y: number, z: number, ry: number, fn: () => void) {
    const local = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
    this.stack.push(this.m.clone().multiply(local));
    fn();
    this.stack.pop();
    return this;
  }

  /** Like `at`, with free rotation: used for slant beds and parts lying on their side. */
  turn(at: [number, number, number], rot: [number, number, number], fn: () => void) {
    const local = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)).setPosition(...at);
    this.stack.push(this.m.clone().multiply(local));
    fn();
    this.stack.pop();
    return this;
  }

  private add(g: THREE.BufferGeometry, colour: C, local: THREE.Matrix4) {
    let geo = g;
    if (geo.index) {
      geo = geo.toNonIndexed();
      g.dispose();
    }
    geo.deleteAttribute("uv");
    geo.applyMatrix4(local.premultiply(this.m));
    const [finish, hex] = this.table[colour];
    const c = new THREE.Color(hex);
    const n = geo.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(arr, i * 3);
    geo.setAttribute("color", new THREE.BufferAttribute(arr, 3));
    if (!this.parts.has(finish)) this.parts.set(finish, []);
    this.parts.get(finish)!.push(geo);
    return this;
  }

  box(colour: C, w: number, h: number, d: number, x = 0, y = 0, z = 0, o: BoxOpts = {}) {
    const g =
      o.ch && this.detail
        ? chamferBox(w, h, d, Math.min(o.ch, w / 3, h / 3, d / 3))
        : new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0));
    return this.add(g, colour, m.setPosition(x, y + h / 2, z));
  }

  /** For axis "y", `y` is the underside. For "x" and "z", (x, y, z) is the centre. */
  cyl(colour: C, r: number, len: number, x = 0, y = 0, z = 0, o: CylOpts = {}) {
    const seg = o.seg ?? (this.detail ? 20 : 10);
    const g = new THREE.CylinderGeometry(o.top ?? r, r, len, seg, 1, o.open ?? false);
    const m = new THREE.Matrix4();
    if (o.axis === "x") m.makeRotationZ(-Math.PI / 2).setPosition(x, y, z);
    else if (o.axis === "z") m.makeRotationX(Math.PI / 2).setPosition(x, y, z);
    else m.setPosition(x, y + len / 2, z);
    return this.add(g, colour, m);
  }

  /** Straight round bar between two points. */
  bar(colour: C, r: number, a: [number, number, number], b: [number, number, number], seg = 6) {
    const from = new THREE.Vector3(...a);
    const dir = new THREE.Vector3(...b).sub(from);
    const len = dir.length();
    const g = new THREE.CylinderGeometry(r, r, len, seg, 1);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    const mid = from.addScaledVector(dir, len / 2);
    return this.add(g, colour, new THREE.Matrix4().makeRotationFromQuaternion(q).setPosition(mid));
  }

  /** Pipe run through the given points, with swept elbows and, if asked, bolted flanges at the ends of each straight. */
  pipe(colour: C, r: number, pts: [number, number, number][], o: { flange?: C; bend?: number } = {}) {
    const p = pts.map((v) => new THREE.Vector3(...v));
    const seg = this.detail ? 18 : 9;
    const bend = o.bend ?? r * 2.6;
    let from = p[0].clone();
    const straight = (a: THREE.Vector3, b: THREE.Vector3) => {
      if (a.distanceTo(b) < 0.02) return;
      this.bar(colour, r, a.toArray(), b.toArray(), seg);
      if (!o.flange) return;
      const d = b.clone().sub(a).normalize();
      const w = Math.min(0.1, r * 0.45);
      for (const [q, s] of [[a, 1], [b, -1]] as const) this.bar(o.flange, r * 1.5, q.toArray(), q.clone().addScaledVector(d, s * w).toArray(), seg);
    };
    for (let i = 1; i < p.length; i++) {
      if (i === p.length - 1) {
        straight(from, p[i]);
        break;
      }
      const a = p[i - 1].clone().sub(p[i]).normalize();
      const b = p[i + 1].clone().sub(p[i]).normalize();
      const start = p[i].clone().addScaledVector(a, bend);
      const end = p[i].clone().addScaledVector(b, bend);
      straight(from, start);
      const curve = new THREE.QuadraticBezierCurve3(start, p[i].clone().addScaledVector(a.clone().add(b), bend * 0.08), end);
      this.add(new THREE.TubeGeometry(curve, this.detail ? 10 : 5, r, seg), colour, new THREE.Matrix4());
      from = end;
    }
    return this;
  }

  /** Solid of revolution around the vertical axis: [radius, height] from bottom to top. */
  lathe(colour: C, profile: [number, number][], x: number, y: number, z: number, seg = this.detail ? 40 : 18) {
    const g = new THREE.LatheGeometry(profile.map(([pr, py]) => new THREE.Vector2(pr, py)), seg);
    return this.add(g, colour, new THREE.Matrix4().setPosition(x, y, z));
  }

  /** Small rolling element: few faces, meant to be placed by the dozen. */
  ball(colour: C, r: number, x: number, y: number, z: number) {
    return this.add(new THREE.IcosahedronGeometry(r, 1), colour, new THREE.Matrix4().setPosition(x, y, z));
  }

  sphere(colour: C, r: number, x: number, y: number, z: number, sy = 1) {
    const g = new THREE.SphereGeometry(r, this.detail ? 20 : 10, this.detail ? 12 : 6);
    return this.add(g, colour, new THREE.Matrix4().makeScale(1, sy, 1).setPosition(x, y, z));
  }

  torus(colour: C, r: number, tube: number, x: number, y: number, z: number, axis: "x" | "y" | "z" = "z") {
    const g = new THREE.TorusGeometry(r, tube, 8, this.detail ? 28 : 14);
    const m = new THREE.Matrix4();
    if (axis === "y") m.makeRotationX(Math.PI / 2);
    if (axis === "x") m.makeRotationY(Math.PI / 2);
    return this.add(g, colour, m.setPosition(x, y, z));
  }

  /** Extruded outline in the x/y plane, `depth` along z, centred on z. */
  prism(colour: C, outline: [number, number][], depth: number, x = 0, y = 0, z = 0) {
    const shape = new THREE.Shape(outline.map(([px, py]) => new THREE.Vector2(px, py)));
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    return this.add(g, colour, new THREE.Matrix4().setPosition(x, y, z - depth / 2));
  }

  /**
   * Shape modelled in Blender (art/blender), standing at the origin. False while the library is
   * not loaded, so the caller can draw its simpler version. `tint` paints white areas.
   */
  part(name: string, o: { at?: [number, number, number]; ry?: number; scale?: number | [number, number, number]; tint?: C } = {}): boolean {
    const list = libraryPart(name);
    if (!list) return false;
    const s = typeof o.scale === "number" ? [o.scale, o.scale, o.scale] : (o.scale ?? [1, 1, 1]);
    const m = new THREE.Matrix4().makeRotationY(o.ry ?? 0).scale(new THREE.Vector3(s[0], s[1], s[2])).setPosition(...(o.at ?? [0, 0, 0])).premultiply(this.m);
    for (const { finish, geometry } of list) {
      const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
      g.applyMatrix4(m);
      if (o.tint) {
        const c = new THREE.Color(this.table[o.tint][1]), a = g.attributes.color;
        for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * c.r, a.getY(i) * c.g, a.getZ(i) * c.b);
      }
      if (!this.parts.has(finish)) this.parts.set(finish, []);
      this.parts.get(finish)!.push(g);
    }
    return true;
  }

  /** Places one instance of a repeated prop from objects/props.ts. */
  inst(prop: string, x: number, y: number, z: number, ry = 0, scale: number | [number, number, number] = 1) {
    const s = typeof scale === "number" ? [scale, scale, scale] : scale;
    const local = new THREE.Matrix4()
      .makeRotationY(ry)
      .scale(new THREE.Vector3(s[0], s[1], s[2]))
      .setPosition(x, y, z);
    if (!this.props.has(prop)) this.props.set(prop, []);
    this.props.get(prop)!.push(this.m.clone().multiply(local));
    return this;
  }

  build(propBounds?: (prop: string) => THREE.Box3): Built<F> {
    const bounds = new THREE.Box3();
    const meshes: Built<F>["meshes"] = [];
    for (const [finish, list] of this.parts) {
      const geometry = mergeGeometries(list, false)!;
      list.forEach((g) => g.dispose());
      geometry.computeBoundingBox();
      bounds.union(geometry.boundingBox!);
      meshes.push({ finish: finish as F, geometry });
    }
    const instances = [...this.props].map(([prop, matrices]) => {
      if (propBounds) matrices.forEach((m) => bounds.union(propBounds(prop).clone().applyMatrix4(m)));
      return { prop, matrices };
    });
    return { meshes, instances, bounds };
  }
}

export type BuildFn = (b: Builder) => void;

/** Deterministic pseudo-random numbers, so the factory looks the same on every visit. */
export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
