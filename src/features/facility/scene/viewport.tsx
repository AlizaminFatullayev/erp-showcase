"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Pipeline } from "../engine/pipeline";
import { site } from "../engine/site-materials";
import { loadLight, loadSurfaces } from "../engine/surfaces";
import { loadLibrary } from "../assets/library";
import { lights } from "../engine/sky";
import * as store from "../store";
import { useFacility } from "../store";
import type { Facility } from "../types";
import { Living } from "./living";
import { Labels, MeasureProjector } from "./labels";
import { measureLine } from "./measure-link";
import { Picker } from "./picker";
import { CameraRig, rig, still } from "./rig";
import { Simulation } from "./simulation";
import { InspectedMachine, open } from "./subject";
import { World } from "./world";

export interface Tier {
  dpr: number;
  samples: number;
  ao: boolean;
  bloom: boolean;
  mirror: boolean;
}
const TIERS: Tier[] = [
  { dpr: 1.5, samples: 4, ao: true, bloom: true, mirror: true },
  { dpr: 1.25, samples: 4, ao: true, bloom: true, mirror: true },
  { dpr: 1, samples: 4, ao: true, bloom: true, mirror: true },
  { dpr: 1, samples: 2, ao: false, bloom: true, mirror: false },
  { dpr: 0.8, samples: 2, ao: false, bloom: false, mirror: false },
  { dpr: 0.65, samples: 0, ao: false, bloom: false, mirror: false },
];
const startTier = (q: string, small: boolean) => (q === "high" ? 0 : q === "balanced" ? 2 : q === "light" ? 4 : small ? 3 : 1);

export const stats = { fps: 0, calls: 0, triangles: 0, textures: 0, geometries: 0, tier: 0, built: 0 };

/** Draws the finished picture, and lowers or raises its cost to hold a steady pace. */
function Output({ world, small, setDpr }: { world: World; small: boolean; setDpr: (v: number) => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const live = useThree((s) => s.viewport.dpr);
  const quality = useFacility((s) => s.quality);
  const light = useFacility((s) => s.light);
  const technical = useFacility((s) => s.technical);
  const [auto, setAuto] = useState({ q: quality, tier: startTier(quality, small) });
  if (auto.q !== quality) setAuto({ q: quality, tier: startTier(quality, small) });
  const index = auto.tier;
  const tier = TIERS[index];
  const { samples, ao, bloom, mirror } = tier;
  const pipe = useMemo(() => new Pipeline({ samples, ao, bloom, mirror }), [samples, ao, bloom, mirror]);
  const pace = useRef({ n: 0, sum: 0, fine: 0 });

  const dpr = Math.min(tier.dpr, typeof window === "undefined" ? 1 : window.devicePixelRatio * (tier.dpr > 1 ? 1 : tier.dpr));
  useEffect(() => setDpr(dpr), [setDpr, dpr]);
  useEffect(() => {
    pipe.setSize(Math.floor(size.width * live), Math.floor(size.height * live));
  }, [pipe, size, live]);
  useEffect(() => () => pipe.dispose(), [pipe]);
  useEffect(() => {
    const l = world.light(light);
    pipe.setLight(l.horizon, l.sunColour, l.sun, l.haze, l.exposure);
  }, [world, pipe, light]);

  const lines = useRef(0);
  const exposure = useRef(1);
  useFrame((_, dt) => {
    pipe.density = lights[light].haze * (1 - world.common.scope.uFade.value);
    pipe.black = rig.curtain;
    const indoors = world.hall(camera.position.x, camera.position.z, camera.position.y) ? lights[light].indoors : lights[light].exposure;
    exposure.current += (indoors - exposure.current) * (still.at ? 1 : 1 - Math.exp(-dt * 2.2));
    pipe.exposure = exposure.current;
    lines.current += ((technical ? 1 : 0) - lines.current) * (1 - Math.exp(-dt * 5));
    pipe.technical = lines.current;
    gl.info.autoReset = false;
    gl.info.reset();
    pipe.render(gl, scene, camera);
    world.settled();
    stats.calls = gl.info.render.calls;
    stats.triangles = gl.info.render.triangles;
    stats.geometries = gl.info.memory.geometries;
    stats.textures = gl.info.memory.textures;
    stats.tier = index;
    // Pace: judged once the plant stands, over half-second windows.
    const p = pace.current;
    if (world.progress < 1 || dt > 0.5) return;
    p.n++;
    p.sum += dt;
    if (p.sum < 0.7) return;
    const fps = p.n / p.sum;
    stats.fps = Math.round(fps);
    p.n = p.sum = 0;
    if (quality !== "auto") return;
    if (fps < 42 && index < TIERS.length - 1) setAuto({ q: quality, tier: index + 1 });
  }, 1);
  return null;
}

function Plant({ facility, small, setDpr }: { facility: Facility; small: boolean; setDpr: (v: number) => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const [world, setWorld] = useState<World | null>(null);
  const gone = useRef(0);
  const began = useRef(0);
  useEffect(() => {
    began.current = performance.now();
    stats.built = 0;
    let w: World | undefined, gone = false;
    const plan = useFacility.getState().facility;
    void Promise.allSettled([loadSurfaces(), loadLibrary(), loadLight(plan.light)]).then(() => {
      if (gone) return;
      w = new World(useFacility.getState().facility, gl, scene, small ? 1024 : 4096);
      setWorld(w);
      if (new URLSearchParams(location.search).has("debug")) debugHandle(w, camera);
    });
    // The world owns GPU resources, so it lives and dies with this effect.
    return () => {
      gone = true;
      w?.dispose();
    };
  }, [gl, scene, camera, small]);

  const inspected = useFacility((s) => s.inspect?.id ?? null);
  const machine = inspected ? facility.objects.find((o) => o.id === inspected) : undefined;
  useEffect(() => {
    world?.refresh(facility, open.subject && inspected ? [inspected] : []);
    // Opening a machine redraws its zone by itself, once the detailed shape is there.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world, facility]);

  useFrame(({ camera }, dt) => {
    if (!world) return;
    const s = useFacility.getState();
    if (world.build(rig.travelling ? 5 : 14) || s.ready < 1) {
      const p = world.progress;
      if (p === 1 && !stats.built) stats.built = Math.round(performance.now() - began.current);
      if (p === 1 || p - s.ready > 0.04) useFacility.setState({ ready: p });
    }
    const want = s.inspect?.isolated ? 1 : 0;
    gone.current += (want - gone.current) * (s.reduced ? 1 : 1 - Math.exp(-dt * 4));
    if (Math.abs(want - gone.current) < 0.004) gone.current = want;
    world.common.scope.uFade.value = gone.current;
    // With the roof open, the chosen zone stays clear and the rest steps back.
    const z = s.selection?.kind === "zone" && s.section.hidden.includes("roof") ? s.facility.zones.find((q) => q.id === s.selection!.id) : undefined;
    if (z) site.uFocusBox.value.set(...z.area);
    site.uFocusOn.value += ((z ? 1 : 0) - site.uFocusOn.value) * (1 - Math.exp(-dt * 5));
    const hidden = new Set(s.facility.zones.filter((z) => z.hidden).map((z) => z.id));
    world.update(dt, camera.position, s.section, rig.openRoof, gone.current, hidden, s.reduced);
  }, -1.5);

  if (!world) return null;
  return (
    <>
      <CameraRig world={world} facility={facility} />
      {machine?.equipment && <InspectedMachine key={machine.id} world={world} object={machine} />}
      <Living world={world} facility={facility} />
      <Simulation world={world} facility={facility} />
      <Picker world={world} facility={facility} />
      <Labels world={world} />
      <MeasureProjector draw={measureLine} />
      <Output world={world} small={small} setDpr={setDpr} />
    </>
  );
}

/** For ?debug=1 and the render checks: lands on a view without travelling. */
function debugHandle(world: World, camera: THREE.Camera) {
  const w = window as unknown as Record<string, unknown>;
  if (new URLSearchParams(location.search).get("debug") === "light") useFacility.setState({ quality: "light" });
  w.facility = { store: useFacility, stats, rig, still, ...store, world, project: (p: [number, number, number]) => { const v = new THREE.Vector3(...p).project(camera); return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight]; } };
}

export default function Viewport({ small }: { small: boolean }) {
  const facility = useFacility((s) => s.facility);
  // Held here because the canvas applies its own value again whenever it updates.
  const [dpr, setDpr] = useState(1);
  return (
    <Canvas
      flat
      dpr={dpr}
      camera={{ fov: 30, near: 0.5, far: 1900, position: [-212, 92, 196] }}
      gl={{ alpha: false, antialias: false, powerPreference: "high-performance", stencil: false, depth: false }}
      style={{ touchAction: "none" }}
      aria-hidden
    >
      <Plant facility={facility} small={small} setDpr={setDpr} />
    </Canvas>
  );
}
