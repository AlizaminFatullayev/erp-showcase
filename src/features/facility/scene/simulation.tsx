"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { closeUp, siteProp } from "../assets/props";
import { Path } from "../engine/path";
import { clock, goTo, runLength, stageStarts, useFacility } from "../store";
import type { Facility, LoadForm, Move, Vec3 } from "../types";
import { shape } from "./batches";
import type { World } from "./world";

type Actor = Exclude<Move["actor"], "load" | "crane">;
const LOOK: Record<Actor, string> = { "truck-in": "truck", "truck-out": "truck", "forklift-in": "forklift-truck", "forklift-out": "forklift-truck", agv: "agv" };
/** Where goods ride on each carrier. */
const SEAT: Record<Actor, { at: Vec3; ry: number }> = {
  "truck-in": { at: [-6, 1.15, 0], ry: 0 },
  "truck-out": { at: [-6, 1.15, 0], ry: 0 },
  "forklift-in": { at: [1.5, 0.12, 0], ry: Math.PI / 2 },
  "forklift-out": { at: [1.5, 0.12, 0], ry: Math.PI / 2 },
  agv: { at: [0, 0.34, 0], ry: 0 },
};
const PROP: Record<Exclude<LoadForm, "none">, string> = { bars: "bar-bundle", blanks: "p-blanks", parts: "p-totes", assemblies: "p-empty", cartons: "p-cartons", wrapped: "p-wrapped" };
/** Single pieces on a belt. */
const LOOSE: Partial<Record<LoadForm, string>> = { assemblies: "drive", cartons: "box" };

/** Where the order is right now, for its label. */
export const order = { at: new THREE.Vector3(), shown: false };

/** Draws one production run. Everything follows from `clock.sim`, so any moment can be shown at once. */
function run(world: World, facility: Facility) {
  const { scenario } = facility;
  const starts = stageStarts(facility);
  const index = new Map(scenario.stages.map((s, i) => [s.id, i]));
  const time = (stage: string, share: number) => starts[index.get(stage)!] + scenario.stages[index.get(stage)!].seconds * share;
  const moves = scenario.moves.map((m) => ({ ...m, a: time(m.stage, m.from), b: time(m.stage, m.to), line: new Path(m.path) }));
  const loads = scenario.load.map((l) => ({ ...l, t: time(l.stage, l.at) })).sort((a, b) => a.t - b.t);
  const group = new THREE.Group();
  const solid = (meshes: ReturnType<typeof shape>["meshes"]) => {
    const g = new THREE.Group();
    for (const { geometry, finish } of meshes) {
      const m = new THREE.Mesh(geometry, world.common.materials[finish]);
      m.receiveShadow = true;
      m.raycast = () => {};
      g.add(m);
    }
    g.visible = false;
    group.add(g);
    return g;
  };
  const actors = new Map<Actor, THREE.Group>();
  for (const m of moves) if (m.actor !== "load" && m.actor !== "crane" && !actors.has(m.actor)) actors.set(m.actor, solid(shape({ asset: LOOK[m.actor] }).meshes));
  const forms = new Map<LoadForm, THREE.Group>();
  const trains = new Map<LoadForm, THREE.Group[]>();
  for (const l of loads) {
    if (l.form === "none") continue;
    if (!forms.has(l.form)) {
      const g = solid(siteProp(closeUp(PROP[l.form])).meshes);
      // Finished drives stand upright on their pallet.
      if (l.form === "assemblies") for (const x of [-0.3, 0.3]) for (const z of [-0.25, 0.25]) for (const { geometry, finish } of siteProp("drive").meshes) {
        const m = new THREE.Mesh(geometry, world.common.materials[finish]);
        m.position.set(x, 0.15, z);
        m.scale.setScalar(0.75);
        m.raycast = () => {};
        g.add(m);
      }
      forms.set(l.form, g);
    }
    if (l.on === "load" && !trains.has(l.form)) trains.set(l.form, Array.from({ length: 6 }, () => solid(siteProp(LOOSE[l.form] ?? "box").meshes)));
  }

  /* Route on the floor: what is done is bright, what is ahead is faint. */
  const line = new Path(scenario.route);
  const steps = Math.ceil(line.length / 1.2);
  const pos: number[] = [], along: number[] = [], faces: number[] = [];
  const marks: THREE.Vector3[] = [];
  for (let i = 0; i <= steps; i++) {
    const d = (i / steps) * line.length;
    const { p, ry } = line.sample(d, 0.9);
    const [nx, nz] = [Math.sin(ry) * 0.17, Math.cos(ry) * 0.17];
    marks.push(new THREE.Vector3(...p));
    pos.push(p[0] + nx, p[1] + 0.035, p[2] + nz, p[0] - nx, p[1] + 0.035, p[2] - nz);
    along.push(d, 0, d, 1);
    if (i < steps) faces.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const ribbon = new THREE.BufferGeometry();
  ribbon.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  ribbon.setAttribute("uv", new THREE.Float32BufferAttribute(along, 2));
  ribbon.setIndex(faces);
  const flow = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    uniforms: { uT: { value: 0 }, uDone: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform float uT, uDone;
      void main(){
        float done = step(vUv.x, uDone);
        float q = fract(vUv.x / 2.4 - uT * .55);
        float w = fwidth(vUv.x) / 2.4;
        float dash = mix(smoothstep(.0, w + .02, q) * smoothstep(.62 + w, .6, q), .6, clamp(w * 1.6, 0., 1.));
        float edge = smoothstep(0., .12, vUv.y) * smoothstep(1., .88, vUv.y);
        vec3 c = mix(vec3(.5, .55, .6), vec3(1.05, .5, .12), done);
        gl_FragColor = vec4(c, edge * mix(dash * .38, .55 + dash * .4, done));
      }`,
  });
  const route = new THREE.Mesh(ribbon, flow);
  route.frustumCulled = false;
  route.renderOrder = 1;
  route.raycast = () => {};
  group.add(route);

  const done = { d: 0 };
  const at = new THREE.Vector3();
  const place = (g: THREE.Group, p: readonly number[], ry: number) => {
    g.visible = true;
    g.position.set(p[0], p[1], p[2]);
    g.rotation.y = ry;
  };
  return {
    group,
    step(t: number, wall: number, showRoute: boolean) {
      for (const [name, g] of actors) {
        const mine = moves.filter((m) => m.actor === name);
        const now = mine.findLast((m) => m.a <= t) ?? mine[0];
        const last = mine[mine.length - 1];
        g.visible = t > mine[0].a - 2.5 && t < last.b + 5 && !(name === "truck-out" && t >= last.b);
        // The truck that will be loaded waits at its dock through the whole stage.
        if (name === "truck-out" && t > starts[index.get(last.stage)!] - 4 && t < last.b) g.visible = true;
        if (!g.visible) continue;
        const k = THREE.MathUtils.clamp((t - now.a) / Math.max(0.01, now.b - now.a), 0, 1);
        // Carriers pull away and stop gently.
        const e = k * k * (3 - 2 * k);
        const s = now.line.sample(e * now.line.length, name.startsWith("truck") ? 3.2 : 1.1);
        place(g, s.p, s.ry + (now.reverse ? Math.PI : 0));
      }
      const l = loads.findLast((x) => x.t <= t) ?? loads[0];
      forms.forEach((g) => (g.visible = false));
      trains.forEach((list) => list.forEach((g) => (g.visible = false)));
      if (l.form !== "none") {
        const g = forms.get(l.form)!;
        if (typeof l.on !== "string") {
          place(g, l.on, 0);
          at.set(...l.on);
        }
        else if (l.on === "load") {
          const m = moves.findLast((x) => x.actor === "load" && x.a <= t + 0.01) ?? moves.find((x) => x.actor === "load")!;
          const k = THREE.MathUtils.clamp((t - m.a) / (m.b - m.a), 0, 1);
          trains.get(l.form)!.forEach((car, n) => {
            const d = k * (m.line.length + 5) - n * 1.5;
            if (d < 0 || d > m.line.length) return;
            place(car, m.line.sample(d).p, 0);
          });
          at.set(...m.line.sample(k * m.line.length).p);
        } else {
          const carrier = actors.get(l.on as Actor)!, seat = SEAT[l.on as Actor];
          const c = Math.cos(carrier.rotation.y), s = Math.sin(carrier.rotation.y);
          const p: Vec3 = [carrier.position.x + seat.at[0] * c + seat.at[2] * s, carrier.position.y + seat.at[1], carrier.position.z - seat.at[0] * s + seat.at[2] * c];
          // Inside a closed trailer there is nothing to see.
          if (!(l.on as string).startsWith("truck")) place(g, p, carrier.rotation.y + seat.ry);
          at.set(...p);
        }
      }
      order.at.copy(at);
      order.shown = true;
      // Progress along the route only ever moves with time, whichever way the visitor jumps.
      let best = 1e9;
      const from = (starts.findLastIndex((x) => x <= t) / scenario.stages.length) * 0.55 * steps;
      marks.forEach((m, i) => {
        if (i < from) return;
        const q = Math.hypot(m.x - at.x, m.z - at.z);
        if (q < best - 0.01) {
          best = q;
          done.d = (i / steps) * line.length;
        }
      });
      flow.uniforms.uDone.value = done.d;
      flow.uniforms.uT.value = wall;
      route.visible = showRoute;
    },
    dispose() {
      ribbon.dispose();
      flow.dispose();
    },
  };
}

export function Simulation({ world, facility }: { world: World; facility: Facility }) {
  const scene = useThree((s) => s.scene);
  const on = useFacility((s) => s.sim.on || s.flow);
  const live = useRef<ReturnType<typeof run> | null>(null);
  const stage = useFacility((s) => s.sim.stage);
  const running = useFacility((s) => s.sim.on);
  const follow = useFacility((s) => s.sim.follow);

  useEffect(() => {
    if (!on) return;
    const r = run(world, facility);
    scene.add(r.group);
    live.current = r;
    return () => {
      scene.remove(r.group);
      r.dispose();
      live.current = null;
      order.shown = false;
    };
  }, [on, world, facility, scene]);

  // The camera goes along from stage to stage, unless the visitor chose to look around alone.
  useEffect(() => {
    const s = useFacility.getState();
    if (!running || !follow || s.presenting || s.editing) return;
    goTo(facility.scenario.stages[stage].view, {}, facility.scenario.views);
  }, [running, follow, stage, facility]);

  useFrame((_, raw) => {
    const r = live.current;
    if (!r) return;
    const s = useFacility.getState();
    const dt = Math.min(raw, 0.1);
    if (s.sim.on && s.sim.playing) {
      const end = runLength(facility);
      clock.sim = Math.min(end, clock.sim + dt * s.sim.speed);
      const starts = stageStarts(facility);
      const now = Math.max(0, starts.findLastIndex((x) => x <= clock.sim));
      if (now !== s.sim.stage || clock.sim >= end) useFacility.setState((q) => ({ sim: { ...q.sim, stage: now, playing: clock.sim < end } }));
    }
    r.group.visible = !s.inspect?.isolated && !s.section.exploded;
    r.step(clock.sim, clock.ambient, s.flow);
  }, -0.8);
  return null;
}
