import * as THREE from "three";
import { GROUND_DEPTH, shells, type Shell } from "../engine/buildings";
import { siteBuilder } from "../engine/finishes";
import { createScope, createSiteMaterials, disposeSiteMaterials, site, solidify, type Scope, type SiteMaterials } from "../engine/site-materials";
import { createSky, lights, skyEnvironment, type Light } from "../engine/sky";
import { sizes } from "../store";
import type { Building, Facility, SceneObject, SectionState } from "../types";
import { batch, disposeShapes, shape, solid } from "./batches";
import { disposeSiteProps } from "../assets/props";

interface Group {
  root: THREE.Group;
  scope: Scope;
  materials: SiteMaterials;
  building?: string;
  layer?: Shell["layer"];
  floor?: string;
  zone?: string;
  /** Out of sight from outside while the hall is closed. */
  inside: boolean;
  near?: THREE.Group;
  centre?: THREE.Vector3;
  dispose: () => void;
  fade: number;
  lift: number;
}

/** How far each layer travels in the exploded view, in metres. */
const LIFT: Record<Shell["layer"], number> = { floor: 0, walls: 22, frame: 46, services: 64, roof: 78 };
/** Drawn by other parts of the scene because they move. */
const MOVING = new Set(["handling-robot"]);

/** Buildings, grounds and everything standing in them, for any facility. */
export class World {
  readonly root = new THREE.Group();
  readonly sky = createSky();
  readonly sun = new THREE.DirectionalLight();
  /** Shared by things that are not part of a building layer, such as vehicles. */
  readonly common: { scope: Scope; materials: SiteMaterials };
  private groups: Group[] = [];
  private queue: (() => void)[] = [];
  private total = 1;
  private ground: THREE.Group;
  private env?: THREE.WebGLRenderTarget;
  private shadowsDue = false;
  private closed = new Map<string, number>();
  private skipped = "";

  constructor(
    private facility: Facility,
    private gl: THREE.WebGLRenderer,
    private scene: THREE.Scene,
    shadowSize: number,
  ) {
    const scope = createScope();
    this.common = { scope, materials: createSiteMaterials(scope) };
    scene.add(this.root, this.sky.mesh, this.sun, this.sun.target);
    const s = this.sun.shadow;
    this.sun.castShadow = shadowSize > 0;
    s.mapSize.setScalar(Math.max(512, shadowSize));
    s.bias = -0.0006;
    s.normalBias = 0.09;
    s.radius = 2.2;
    Object.assign(s.camera, { left: -205, right: 205, top: 150, bottom: -150, near: 10, far: 720 });
    gl.shadowMap.enabled = shadowSize > 0;
    gl.shadowMap.type = THREE.PCFShadowMap;
    gl.shadowMap.autoUpdate = false;

    // Open country around the site, out to where the haze closes.
    const land = siteBuilder(false);
    land.box("field", 3800, 0.1, 3800, 0, -GROUND_DEPTH - 0.24, 0);
    const ground = solid(land.build(), this.common.materials, false);
    this.root.add(ground);
    this.ground = ground;

    site.uHallBox.value.forEach((v) => v.set(0, 0, 0, 0));
    site.uHallTop.value.forEach((v) => v.set(0, 0));
    facility.buildings.forEach((b, i) => {
      site.uHallBox.value[i].set(b.box[0], b.box[1], b.box[2], b.box[3]);
      site.uHallTop.value[i].set(b.height, 1);
    });
    this.plan();
  }

  /** Order of construction: the site and its buildings first, then what stands inside. */
  private plan() {
    const all = this.facility.buildings.flatMap(shells);
    const outer = all.filter((s) => s.layer === "walls" || s.layer === "roof" || s.layer === "floor");
    const inner = all.filter((s) => !outer.includes(s));
    const sets = new Map<string, SceneObject[]>();
    for (const o of this.facility.objects) {
      const key = [o.zone, o.building ?? "", o.floor ?? ""].join("|");
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key)!.push(o);
    }
    const out = [...sets].filter(([k]) => k.split("|")[1] === "");
    const within = [...sets].filter(([k]) => k.split("|")[1] !== "");
    this.queue = [...outer.map((s) => () => this.shell(s)), ...out.map(([k, v]) => () => this.objects(k, v)), ...inner.map((s) => () => this.shell(s)), ...within.map(([k, v]) => () => this.objects(k, v))];
    this.total = this.queue.length;
  }
  get progress() {
    return 1 - this.queue.length / this.total;
  }
  /** Builds for at most `ms`, so the picture keeps moving while the plant fills up. */
  build(ms: number) {
    if (!this.queue.length) return false;
    const until = performance.now() + ms;
    do this.queue.shift()!();
    while (this.queue.length && performance.now() < until);
    this.shadowsDue = true;
    return true;
  }

  private shell(s: Shell) {
    const scope = createScope({ cut: true });
    const materials = createSiteMaterials(scope);
    const b = siteBuilder(false);
    s.build(b);
    const root = solid(b.build(), materials, s.layer !== "floor" || !!s.floor);
    const office = !!s.floor;
    this.add({ root, scope, materials, building: s.building, layer: s.layer, floor: s.floor, inside: !office && (s.layer === "frame" || s.layer === "services"), dispose: () => root.traverse((m) => m instanceof THREE.Mesh && m.geometry.dispose()), fade: 0, lift: 0 });
  }

  private objects(key: string, list: SceneObject[], index = -1) {
    const [zone, building, floor] = key.split("|");
    const old = index >= 0 ? this.groups[index] : undefined;
    const scope = old?.scope ?? createScope({ cut: !!building });
    const materials = old?.materials ?? createSiteMaterials(scope);
    for (const o of list) this.measure(o);
    const skip = new Set([...this.skipped.split(","), ...list.filter((o) => MOVING.has(o.asset)).map((o) => o.id)]);
    const { group, near, dispose } = batch(list, materials, skip);
    const centre = new THREE.Vector3();
    list.forEach((o) => centre.add(new THREE.Vector3(...o.at)));
    const g: Group = { root: group, scope, materials, building: building || undefined, floor: floor || undefined, zone, inside: !!building && !floor, near, centre: centre.divideScalar(Math.max(1, list.length)), dispose, fade: old?.fade ?? 0, lift: old?.lift ?? 0 };
    if (old) {
      this.root.remove(old.root);
      old.dispose();
      this.groups[index] = g;
      this.root.add(group);
    } else this.add(g);
  }
  private measure(o: SceneObject) {
    const b = shape(o).bounds;
    sizes.set(o.id, { size: b.getSize(new THREE.Vector3()).toArray(), centre: b.getCenter(new THREE.Vector3()).toArray() });
  }
  private add(g: Group) {
    this.groups.push(g);
    this.root.add(g.root);
  }

  /** Redraws the zones whose objects changed, and leaves out the machine shown in detail. */
  refresh(facility: Facility, skip: string[]) {
    const before = this.facility;
    const was = this.skipped.split(",");
    this.skipped = skip.join(",");
    this.facility = facility;
    if (this.queue.length) return;
    const dirty = new Set<string>();
    const keyOf = (o: SceneObject) => [o.zone, o.building ?? "", o.floor ?? ""].join("|");
    const old = new Map(before.objects.map((o) => [o.id, o]));
    for (const o of facility.objects) {
      const p = old.get(o.id);
      if (p !== o) {
        dirty.add(keyOf(o));
        if (p) dirty.add(keyOf(p));
      }
      if (was.includes(o.id) !== skip.includes(o.id)) dirty.add(keyOf(o));
    }
    for (const key of dirty) {
      const i = this.groups.findIndex((g) => !g.layer && [g.zone, g.building ?? "", g.floor ?? ""].join("|") === key);
      if (i >= 0) this.objects(key, facility.objects.filter((o) => keyOf(o) === key), i);
      else this.objects(key, facility.objects.filter((o) => keyOf(o) === key));
    }
    if (dirty.size) this.shadowsDue = true;
  }

  light(name: Light) {
    const l = lights[name];
    this.sky.apply(l);
    this.env?.dispose();
    this.env = skyEnvironment(this.gl, l);
    this.scene.environment = this.env.texture;
    this.scene.environmentIntensity = l.ambient;
    this.sun.color.set(l.sunColour);
    this.sun.intensity = l.sunPower;
    this.sun.position.copy(l.sun).multiplyScalar(360);
    site.uLamps.value = l.lamps;
    site.uNight.value = l.night;
    site.uSky.value.set(l.horizon).lerp(new THREE.Color("#ffffff"), 0.3).multiplyScalar(l.night ? 0.35 : 1);
    this.shadowsDue = true;
    return l;
  }

  hall(x: number, z: number, y = 0): Building | undefined {
    return this.facility.buildings.find((b) => x > b.box[0] && x < b.box[2] && z > b.box[1] && z < b.box[3] && y < b.height);
  }

  /** Moves every group towards where the section state wants it. */
  update(dt: number, eye: THREE.Vector3, state: SectionState, openRoof: boolean, gone: number, hiddenZones: ReadonlySet<string>, instant: boolean) {
    const home = this.hall(eye.x, eye.z, eye.y);
    const rate = instant ? 1 : 1 - Math.exp(-dt * 4.2);
    const floors = this.facility.buildings.flatMap((b) => b.floors ?? []);
    const level = state.floor ? floors.findIndex((f) => f.id === state.floor) : -1;
    const peeled = state.exploded || state.cut !== null || state.hidden.length > 0 || openRoof || !!state.floor || !!state.building;
    this.sealed = !peeled && !home && [...this.closed.values()].every((v) => v > 0.98);
    this.facility.buildings.forEach((b, i) => {
      const roof = this.groups.find((g) => g.building === b.id && g.layer === "roof");
      const shut = roof && !state.exploded ? 1 - roof.fade : roof ? Math.max(0, 1 - roof.lift * 4) : 1;
      this.closed.set(b.id, shut);
      site.uHallTop.value[i].y = shut;
    });
    site.uCut.value.set(state.cut?.axis === "x" ? 1 : 0, 0, state.cut?.axis === "z" ? 1 : 0, state.cut?.at ?? 1e6);

    const sliced = state.cut !== null;
    if (sliced !== this.sliced) {
      this.sliced = sliced;
      // Both faces are drawn while cut, so walls and slabs show as solid where the plane passes.
      for (const m of [this.common.materials, ...this.groups.map((g) => g.materials)]) solidify(m, sliced);
    }

    for (const g of this.groups) {
      let hide = false;
      if (g.layer && !g.floor && state.hidden.includes(g.layer)) hide = true;
      if (g.layer && g.floor && g.layer === "walls" && state.hidden.includes("walls")) hide = true;
      if (openRoof && !g.floor && (g.layer === "roof" || g.layer === "services")) hide = true;
      if (state.building && g.building !== state.building) hide = true;
      if (level >= 0 && g.building && this.facility.buildings.find((b) => b.id === g.building)?.floors) {
        const at = floors.findIndex((f) => f.id === g.floor);
        if (g.layer === "roof" || at > level) hide = true;
      }
      if (g.zone && hiddenZones.has(g.zone)) hide = true;
      const want = hide ? 1 : 0;
      const wasCasting = g.fade < 0.02;
      g.fade += (want - g.fade) * rate;
      if (Math.abs(want - g.fade) < 0.004) g.fade = want;
      const lift = state.exploded ? 1 : 0;
      g.lift += (lift - g.lift) * (instant ? 1 : 1 - Math.exp(-dt * 2.6));
      if (Math.abs(lift - g.lift) < 0.0015) g.lift = lift;

      const at = g.floor ? floors.findIndex((f) => f.id === g.floor) : 0;
      let up = g.floor ? at * 8 : g.layer ? LIFT[g.layer] : 0;
      if (g.layer === "roof" && this.facility.buildings.find((b) => b.id === g.building)?.floors) up = floors.length * 8 + 6;
      const y = up * g.lift;
      if (g.root.position.y !== y) {
        g.root.position.y = y;
        g.scope.uLift.value.y = y;
      }
      g.scope.uFade.value = g.fade;
      const sealed = g.inside && !peeled && !home && (this.closed.get(g.building!) ?? 1) > 0.98;
      g.root.visible = g.fade < 0.995 && gone < 0.995 && !sealed;
      if (g.near && g.centre) g.near.visible = g.centre.distanceToSquared(eye) < 140 * 140;
      // Light follows the move at once; the surface dissolves after it.
      const casts = !hide && g.lift < 0.01;
      if (casts !== (g.root.userData.casts ?? true) || (wasCasting && hide)) {
        if (g.root.userData.casts !== casts) {
          g.root.userData.casts = casts;
          g.root.traverse((m) => {
            if (!(m instanceof THREE.Mesh)) return;
            m.userData.shadow ??= m.castShadow;
            m.castShadow = casts && m.userData.shadow;
          });
          this.shadowsDue = true;
        }
      }
    }
    site.uGone.value = gone;
    this.ground.visible = gone < 0.995;
    this.sky.uniforms.uStudio.value = gone;
    if (this.shadowsDue && this.sun.castShadow) {
      // Interiors cast shadows even while they are not drawn from outside.
      const was = this.groups.map((g) => g.root.visible);
      this.groups.forEach((g) => (g.root.visible = g.fade < 0.995));
      this.gl.shadowMap.needsUpdate = true;
      this.restore = () => this.groups.forEach((g, i) => (g.root.visible = was[i] ?? g.root.visible));
      this.shadowsDue = false;
    }
  }
  private sliced = false;
  private restore: (() => void) | null = null;
  /** Called after drawing: groups shown only for the shadow pass step back. */
  settled() {
    this.restore?.();
    this.restore = null;
  }
  /** True while every hall is shut and the visitor is outside: nothing inside needs to be drawn or moved. */
  sealed = false;

  dispose() {
    this.ground.traverse((m) => m instanceof THREE.Mesh && m.geometry.dispose());
    this.groups.forEach((g) => {
      g.dispose();
      disposeSiteMaterials(g.materials);
    });
    disposeSiteMaterials(this.common.materials);
    disposeShapes();
    disposeSiteProps();
    this.sky.dispose();
    this.env?.dispose();
    this.sun.dispose();
    this.scene.environment = null;
    this.scene.remove(this.root, this.sky.mesh, this.sun, this.sun.target);
  }
}
