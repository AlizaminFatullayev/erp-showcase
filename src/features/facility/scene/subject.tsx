"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { models } from "@/features/machines/models";
import type { MachineNode, MachineSlug } from "@/features/machines/types";
import { asset } from "@/lib/utils/paths";
import { extraModels } from "../equipment/extra";
import { loadTree, type CadPiece, type CadTree } from "../equipment/pieces";
import { smooth } from "../engine/path";
import { plain, siteBuilder } from "../engine/finishes";
import { createScope, createSiteMaterials, disposeSiteMaterials, type SiteMaterials } from "../engine/site-materials";
import { useFacility, type FacilityState } from "../store";
import type { SceneObject } from "../types";
import { matrixOf } from "./batches";
import type { World } from "./world";

type Inspect = NonNullable<FacilityState["inspect"]>;
interface Frame { dt: number; i: Inspect; hover: string | null; instant: boolean }

/** A machine opened for a close look, whatever its shape comes from. */
interface Subject {
  group: THREE.Group;
  step(f: Frame): void;
  /** Piece under the pointer, and how far away. */
  hit(ray: THREE.Raycaster): { id: string; distance: number } | null;
  dispose(): void;
}
/** The open machine, for the pointer to ask. */
export const open: { subject: Subject | null; loading: boolean; failed: boolean } = { subject: null, loading: false, failed: false };

const mark = (strength: number) =>
  new THREE.MeshBasicMaterial({ color: "#f0a13c", transparent: true, opacity: strength, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

/** Moves each piece in turn, so taking off ten screws reads as ten movements. */
class Turns {
  private off = new Set<string>();
  private at = new Map<string, { t: number; wait: number; to: 0 | 1 }>();
  update(removed: string[], dt: number, instant: boolean) {
    const now = new Set(removed);
    const fresh = [...removed.filter((k) => !this.off.has(k)), ...[...this.off].filter((k) => !now.has(k)).reverse()];
    const gap = Math.min(0.16, 2.2 / Math.max(1, fresh.length));
    fresh.forEach((k, n) => this.at.set(k, { t: this.value(k), wait: n * gap, to: now.has(k) ? 1 : 0 }));
    this.off = now;
    for (const [k, a] of this.at) {
      if (instant) a.wait = 0;
      a.wait -= dt;
      if (a.wait > 0) continue;
      const way = a.to ? 1 : -1;
      a.t = instant ? a.to : THREE.MathUtils.clamp(a.t + (way * dt) / 0.95, 0, 1);
      if (!a.to && a.t === 0) this.at.delete(k);
    }
  }
  value(k: string) {
    return this.at.get(k)?.t ?? (this.off.has(k) ? 1 : 0);
  }
}

/* ------------------------------------------------------------- concept models */

function concept(model: string, materials: SiteMaterials): Subject {
  const def = extraModels[model] ?? models[model as MachineSlug];
  const group = new THREE.Group();
  const shapes: THREE.BufferGeometry[] = [];
  const all: { node: MachineNode; outer: THREE.Group; inner: THREE.Group; own: THREE.Mesh[] }[] = [];
  const hoverMat = mark(0.22), pickMat = mark(0.42);
  const walk = (nodes: MachineNode[], parent: THREE.Object3D) => {
    for (const node of nodes) {
      const outer = new THREE.Group(), inner = new THREE.Group();
      outer.rotation.set(...((node.rot ?? [0, 0, 0]) as [number, number, number]));
      outer.add(inner);
      parent.add(outer);
      const own: THREE.Mesh[] = [];
      if (node.build) {
        const b = siteBuilder(true);
        node.build(plain(b));
        for (const { geometry, finish } of b.build().meshes) {
          const m = new THREE.Mesh(geometry, materials[finish]);
          m.userData.sys = node.sys;
          m.receiveShadow = true;
          if (finish === "glass") m.renderOrder = 2;
          shapes.push(geometry);
          own.push(m);
          const over = new THREE.Mesh(geometry, hoverMat);
          over.visible = false;
          over.raycast = () => {};
          over.renderOrder = 3;
          m.add(over);
          inner.add(m);
        }
      }
      all.push({ node, outer, inner, own });
      if (node.children) walk(node.children, inner);
    }
  };
  walk(def.nodes, group);
  const turns = new Turns();
  let explode = 0, t = 0;
  return {
    group,
    step({ dt, i, hover, instant }) {
      turns.update(i.removed, dt, instant);
      explode += (i.exploded - explode) * (instant ? 1 : 1 - Math.exp(-dt * 5));
      if (i.run && !i.exploded && !i.removed.length) t = (t + dt) % def.cycle;
      for (const { node, outer, inner, own } of all) {
        const off = smooth(turns.value(node.sys));
        const [x, y, z] = node.at ?? [0, 0, 0];
        const o = node.offset ?? [0, 0.6, 0];
        const k = Math.max(explode, off * 1.5);
        outer.position.set(x + o[0] * k, y + o[1] * k + off * 0.25, z + o[2] * k);
        const p = node.move?.(t) ?? {};
        inner.position.set(p.x ?? 0, p.y ?? 0, p.z ?? 0);
        inner.rotation.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0);
        inner.scale.setScalar(Math.max(0.001, p.s ?? 1));
        for (const m of own) {
          m.visible = off < 0.97;
          const s = m.children[0] as THREE.Mesh;
          s.visible = i.part === node.sys || hover === node.sys;
          s.material = i.part === node.sys ? pickMat : hoverMat;
        }
      }
    },
    hit(ray) {
      const h = ray.intersectObject(group, true).find((x) => x.object.userData.sys && x.object.visible);
      return h ? { id: h.object.userData.sys as string, distance: h.distance } : null;
    },
    dispose() {
      shapes.forEach((g) => g.dispose());
      hoverMat.dispose();
      pickMat.dispose();
    },
  };
}

/* ------------------------------------------------------------------ real CAD */

/** Resting places for what has been taken off: small pieces right of the machine, large ones left. */
function tray(tree: CadTree, sizes: Map<string, THREE.Vector3>) {
  const out = new Map<string, THREE.Vector3>();
  const half = tree.size[0] / 2;
  const big: CadPiece[] = [], small: CadPiece[] = [];
  for (const p of tree.parts) (Math.max(...sizes.get(p.id)!.toArray()) > 0.1 ? big : small).push(p);
  small.sort((a, b) => a.name.localeCompare(b.name));
  const cols = 20;
  small.forEach((p, n) => out.set(p.id, new THREE.Vector3(half + 0.24 + (n % cols) * 0.052, 0, -0.68 + Math.floor(n / cols) * 0.058)));
  // Shelves: fill a row, then start the next one.
  let x = 0, z = -0.85, depth = 0;
  big.sort((a, b) => sizes.get(b.id)!.z - sizes.get(a.id)!.z);
  for (const p of big) {
    const s = sizes.get(p.id)!;
    if (x + s.x > 1.1) {
      x = 0;
      z += depth + 0.025;
      depth = 0;
    }
    out.set(p.id, new THREE.Vector3(-half - 0.24 - x - s.x / 2, 0, z + s.z / 2));
    x += s.x + 0.025;
    depth = Math.max(depth, s.z);
  }
  return out;
}

async function cad(folder: string, materials: SiteMaterials): Promise<Subject> {
  const [tree, gltf] = await Promise.all([loadTree(folder), new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(asset(`${folder}/parts.glb`))]);
  gltf.scene.updateMatrixWorld(true);
  const shapes = new Map<string, THREE.BufferGeometry>();
  gltf.scene.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    const from = m.geometry as THREE.BufferGeometry;
    const g = new THREE.BufferGeometry();
    for (const name of ["position", "normal", "color"] as const) {
      const a = from.getAttribute(name);
      const n = name === "color" ? 3 : a.itemSize;
      const f = new Float32Array(a.count * n);
      for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) f[i * n + k] = a.getComponent(i, k);
      g.setAttribute(name, new THREE.BufferAttribute(f, n));
    }
    g.setIndex(from.index);
    g.applyMatrix4(m.matrixWorld);
    g.computeBoundingBox();
    // Small shapes lose their node name to their mesh, never the other way round.
    shapes.set(m.name || m.parent!.name, g);
    (m.material as THREE.Material).dispose();
  });

  const group = new THREE.Group();
  const perShape = new Map<string, { piece: number; rest: THREE.Matrix4 }[]>();
  const sizes = new Map<string, THREE.Vector3>();
  const centres: THREE.Vector3[] = [], floors: number[] = [];
  const box = new THREE.Box3(), part = new THREE.Box3();
  tree.parts.forEach((p, n) => {
    box.makeEmpty();
    for (const s of p.solids) {
      const m = new THREE.Matrix4().set(s.m[0], s.m[1], s.m[2], s.m[3], s.m[4], s.m[5], s.m[6], s.m[7], s.m[8], s.m[9], s.m[10], s.m[11], 0, 0, 0, 1);
      if (!perShape.has(s.s)) perShape.set(s.s, []);
      perShape.get(s.s)!.push({ piece: n, rest: m });
      box.union(part.copy(shapes.get(s.s)!.boundingBox!).applyMatrix4(m));
    }
    sizes.set(p.id, box.getSize(new THREE.Vector3()));
    centres.push(box.getCenter(new THREE.Vector3()));
    floors.push(box.min.y);
  });
  const places = tray(tree, sizes);
  const rows = [...perShape].map(([key, list]) => {
    const mesh = new THREE.InstancedMesh(shapes.get(key)!, materials.gloss, list.length);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    group.add(mesh);
    return { mesh, list };
  });
  const hoverMat = mark(0.3), pickMat = mark(0.55);
  const overlay = (m: THREE.Material) => {
    const g = new THREE.Group();
    g.matrixAutoUpdate = false;
    group.add(g);
    return { g, m, id: "" };
  };
  const over = [overlay(hoverMat), overlay(pickMat)];
  const index = new Map(tree.parts.map((p, n) => [p.id, n]));
  const turns = new Turns();
  const shift = tree.parts.map(() => new THREE.Vector3(9, 9, 9));
  let explode = 0;
  const want = new THREE.Vector3(), a = new THREE.Vector3(), m4 = new THREE.Matrix4(), slide = new THREE.Matrix4();
  return {
    group,
    step({ dt, i, hover, instant }) {
      turns.update(i.removed, dt, instant);
      explode += (i.exploded - explode) * (instant ? 1 : 1 - Math.exp(-dt * 5));
      if (Math.abs(i.exploded - explode) < 0.0005) explode = i.exploded;
      const moved = new Set<number>();
      tree.parts.forEach((p, n) => {
        const v = turns.value(p.id);
        want.set(...p.spread).multiplyScalar(explode);
        // Keep the lowest pieces above the table when the machine is pulled apart.
        want.y += explode * 0.2;
        if (v > 0) {
          // Out along its own axis first, then over to the tray.
          const out = smooth(Math.min(1, v / 0.45)), over_ = smooth(Math.max(0, (v - 0.35) / 0.65));
          const s = places.get(p.id)!;
          a.set(...p.axis).multiplyScalar(0.11 * out).add(want);
          want.set(s.x - centres[n].x, 0.004 - floors[n], s.z - centres[n].z);
          a.lerp(want, over_);
          a.y += Math.sin(over_ * Math.PI) * 0.14;
          want.copy(a);
        }
        if (want.distanceToSquared(shift[n]) > 1e-10) {
          shift[n].copy(want);
          moved.add(n);
        }
      });
      if (moved.size)
        for (const { mesh, list } of rows) {
          let dirty = false;
          list.forEach(({ piece, rest }, k) => {
            if (!moved.has(piece)) return;
            dirty = true;
            const s = shift[piece];
            mesh.setMatrixAt(k, m4.multiplyMatrices(slide.makeTranslation(s.x, s.y, s.z), rest));
          });
          if (dirty) {
            mesh.instanceMatrix.needsUpdate = true;
            mesh.boundingSphere = null;
          }
        }
      [hover === i.part ? null : hover, i.part].forEach((id, k) => {
        const o = over[k];
        if (o.id !== (id ?? "")) {
          o.id = id ?? "";
          o.g.clear();
          const p = id ? tree.parts[index.get(id) ?? -1] : undefined;
          p?.solids.forEach((s) => {
            const mesh = new THREE.Mesh(shapes.get(s.s)!, o.m);
            mesh.matrixAutoUpdate = false;
            mesh.matrix.set(s.m[0], s.m[1], s.m[2], s.m[3], s.m[4], s.m[5], s.m[6], s.m[7], s.m[8], s.m[9], s.m[10], s.m[11], 0, 0, 0, 1);
            mesh.raycast = () => {};
            mesh.renderOrder = 3;
            o.g.add(mesh);
          });
        }
        if (o.id) {
          const s = shift[index.get(o.id)!];
          o.g.matrix.makeTranslation(s.x, s.y, s.z);
          o.g.matrixWorldNeedsUpdate = true;
        }
      });
    },
    hit(ray) {
      let best: { id: string; distance: number } | null = null;
      for (const { mesh, list } of rows) {
        const h = ray.intersectObject(mesh, false)[0];
        if (h && (!best || h.distance < best.distance)) best = { id: tree.parts[list[h.instanceId!].piece].id, distance: h.distance };
      }
      return best;
    },
    dispose() {
      rows.forEach((r) => r.mesh.dispose());
      shapes.forEach((g) => g.dispose());
      hoverMat.dispose();
      pickMat.dispose();
    },
  };
}

/** Draws the machine the visitor opened, in place of its plain copy on the floor. */
export function InspectedMachine({ world, object }: { world: World; object: SceneObject }) {
  const scene = useThree((s) => s.scene);
  const scope = useRef<ReturnType<typeof createScope> | null>(null);
  useEffect(() => {
    let gone = false;
    const s = createScope({ stay: true });
    scope.current = s;
    const materials = createSiteMaterials(s);
    const info = object.equipment!;
    const root = new THREE.Group();
    root.matrixAutoUpdate = false;
    matrixOf(object, root.matrix);
    scene.add(root);
    const show = (x: Subject) => {
      if (gone) return x.dispose();
      root.add(x.group);
      root.updateMatrixWorld(true);
      open.subject = x;
      open.loading = false;
      world.refresh(useFacility.getState().facility, [object.id]);
      useFacility.setState((q) => ({ opened: q.opened + 1 }));
    };
    Object.assign(open, { loading: true, failed: false });
    if (info.cad) cad(info.cad, materials).then(show, () => !gone && (Object.assign(open, { loading: false, failed: true }), useFacility.setState((q) => ({ opened: q.opened + 1 }))));
    else show(concept(info.model, materials));
    return () => {
      gone = true;
      scene.remove(root);
      open.subject?.dispose();
      open.subject = null;
      disposeSiteMaterials(materials);
      world.refresh(useFacility.getState().facility, []);
    };
  }, [world, object, scene]);

  useFrame((_, dt) => {
    const s = useFacility.getState();
    if (!s.inspect || !open.subject) return;
    open.subject.step({ dt: Math.min(dt, 0.05), i: s.inspect, hover: s.hoverPart, instant: s.reduced });
  }, -0.5);
  return null;
}
