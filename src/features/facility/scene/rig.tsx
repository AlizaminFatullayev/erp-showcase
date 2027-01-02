"use client";

import { useFrame, useThree } from "@react-three/fiber";
import CameraControls from "camera-controls";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { smooth } from "../engine/path";
import { useFacility, WHOLE, type NavMode } from "../store";
import type { Facility } from "../types";
import { freeSpot, solids, type Solid } from "./solids";
import type { World } from "./world";

CameraControls.install({ THREE });

/** What the camera is doing, for other parts of the scene to read while drawing. */
export const rig = { travelling: false, openRoof: false, moved: 0, curtain: 0, pointer: false, snap: false };
/** Live position and target, for saving views. */
export const eye = { position: new THREE.Vector3(), target: new THREE.Vector3() };
/** Spot a walking visitor clicked on. */
export const walkTo: { at: THREE.Vector3 | null } = { at: null };

/** Part of the window covered by panels, in pixels. The picture is centred in what remains. */
export const covered = { left: 0, right: 0, bottom: 0 };

/** Puts the camera somewhere and keeps it there. Development only, for pictures compared with Blender. */
export const still: { at: { p: number[]; t: number[]; fov: number } | null } = { at: null };

/** Movement keys held down, on the keyboard or on the screen. */
export const held = new Set<string>();
/** Moves closer (positive) or away. Set while the camera stands. */
export const nudge: { zoom: (way: 1 | -1) => void } = { zoom: () => {} };

const YARD = -1.15;
const EYE = 1.68;
/** Fields of view of a camera with interchangeable lenses: longer outside, wider in a hall. */
const LENS = { yard: 30, hall: 40, walk: 48 };

interface Trip {
  t: number;
  time: number;
  p0: THREE.Vector3; p1: THREE.Vector3;
  t0: THREE.Vector3; t1: THREE.Vector3;
  over: number;
  cut: boolean;
  orbit: boolean;
  lens: [number, number];
}

/** Every camera movement: saved views, orbiting, flying and walking. */
export function CameraRig({ world, facility }: { world: World; facility: Facility }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const nav = useFacility((s) => s.nav);
  const flight = useFacility((s) => s.flight);
  const floor = useFacility((s) => s.section.floor);
  const trip = useRef<Trip | null>(null);
  const spin = useRef(false);
  const roamed = useRef(false);
  const free = useRef({ yaw: 0, pitch: 0, v: new THREE.Vector3(), drag: false, x: 0, y: 0, ground: 0 });
  const first = useRef(true);
  const blocks = useRef<Solid[] | null>(null);
  const shift = useRef({ x: 0, y: 0, w: 0, h: 0 });

  const controls = useMemo(() => {
    const c = new CameraControls(camera, gl.domElement);
    c.smoothTime = 0.28;
    c.draggingSmoothTime = 0.11;
    c.minDistance = 1.6;
    c.maxDistance = 460;
    c.maxPolarAngle = Math.PI * 0.497;
    c.dollyToCursor = true;
    c.dollySpeed = 0.7;
    c.truckSpeed = 1.6;
    c.restThreshold = 0.002;
    c.setBoundary(new THREE.Box3(new THREE.Vector3(-230, -1, -170), new THREE.Vector3(230, 90, 190)));
    return c;
  }, [camera, gl]);

  useEffect(() => {
    const stop = () => {
      spin.current = false;
      const now = trip.current;
      if (!now || now.cut || now.t < 0.02) return;
      // A hand on the scene ends the journey where it is.
      trip.current = null;
      rig.travelling = false;
      void controls.setLookAt(...camera.position.toArray(), ...eye.target.toArray(), false);
    };
    controls.addEventListener("controlstart", stop);
    nudge.zoom = (way) => {
      if (controls.enabled && !trip.current) void controls.dolly(way * controls.distance * 0.25, true);
      else free.current.v.addScaledVector(camera.getWorldDirection(new THREE.Vector3()), way * 6);
    };
    return () => {
      controls.removeEventListener("controlstart", stop);
      controls.dispose();
    };
  }, [controls, camera]);

  /* A new destination */
  useEffect(() => {
    if (!flight) return;
    const { reduced } = useFacility.getState();
    const p1 = new THREE.Vector3(...flight.position);
    const t1 = new THREE.Vector3(...flight.target);
    // Upright and narrow windows need more distance for the same composition.
    const inHall = !!world.hall(p1.x, p1.z, p1.y);
    const lens = flight.lens ?? (inHall ? LENS.hall : LENS.yard);
    const aspect = camera.aspect;
    if (aspect < 1.45) p1.sub(t1).multiplyScalar(Math.min(1.9, 1 + (1.45 - aspect) * 0.95)).add(t1);
    const inside = world.hall(p1.x, p1.z, p1.y);
    if (aspect < 1.45 && world.hall(flight.position[0], flight.position[2], flight.position[1]) && !inside) p1.set(...flight.position);
    spin.current = false;
    if (first.current || rig.snap) {
      first.current = rig.snap = false;
      trip.current = null;
      rig.travelling = false;
      camera.position.copy(p1);
      camera.lookAt(t1);
      camera.fov = lens;
      camera.updateProjectionMatrix();
      void controls.setLookAt(...p1.toArray(), ...t1.toArray(), false);
      eye.target.copy(t1);
      spin.current = !!flight.orbit && !reduced;
      return;
    }
    const p0 = camera.position.clone();
    const t0 = eye.target.clone();
    const a = world.hall(p0.x, p0.z, p0.y);
    const b = world.hall(p1.x, p1.z, p1.y);
    const far = p0.distanceTo(p1);
    const over = a !== b ? Math.max(a?.height ?? 0, b?.height ?? 0, 14) + 12 : 0;
    trip.current = { t: 0, time: reduced || flight.cut ? 0.7 : THREE.MathUtils.clamp(1.3 + far / 62 + (over ? 0.9 : 0), 1.5, 4.8), p0, p1, t0, t1, over, cut: reduced || !!flight.cut, orbit: !!flight.orbit && !reduced, lens: [camera.fov, lens] };
    rig.travelling = true;
    controls.enabled = true;
  }, [flight, controls, camera, world]);

  /* Flying and walking */
  useEffect(() => {
    const f = free.current;
    const el = gl.domElement;
    controls.enabled = nav === "orbit";
    if (nav === "orbit") {
      // Only after flying or walking: a saved view already knows what it looks at.
      if (!roamed.current) return;
      roamed.current = false;
      const ahead = camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(14).add(camera.position);
      if (!trip.current) void controls.setLookAt(...camera.position.toArray(), ahead.x, Math.max(0, ahead.y), ahead.z, false);
      return;
    }
    roamed.current = true;
    trip.current = null;
    spin.current = false;
    rig.travelling = false;
    const e = new THREE.Euler().setFromQuaternion(camera.quaternion, "YXZ");
    f.yaw = e.y;
    f.pitch = e.x;
    f.v.set(0, 0, 0);
    if (nav === "walk") {
      blocks.current = solids(useFacility.getState().facility);
      useFacility.setState((s) => ({ section: { ...WHOLE, floor: s.section.floor }, inspect: null }));
      const in_ = world.hall(camera.position.x, camera.position.z, camera.position.y);
      const at = in_ ? camera.position : (() => {
        const s = useFacility.getState();
        const z = s.selection?.kind === "zone" ? s.facility.zones.find((q) => q.id === s.selection!.id) : undefined;
        const v = s.facility.bookmarks.find((q) => q.id === (z?.view ?? "main-hall")) ?? s.facility.bookmarks[0];
        return new THREE.Vector3(...v.position);
      })();
      const level = floorLevel(useFacility.getState().facility, useFacility.getState().section.floor) ?? 0;
      const [x, z] = freeSpot(blocks.current, at.x, at.z, level);
      const look = new THREE.Vector3(...(useFacility.getState().flight?.target ?? [0, 1, 0]));
      if (!in_) f.yaw = Math.atan2(-(look.x - x), -(look.z - z));
      f.pitch = -0.04;
      f.ground = level;
      const t0 = camera.position.clone();
      const to = new THREE.Vector3(x, level + EYE, z);
      const far = t0.distanceTo(to);
      const target = new THREE.Vector3(x - Math.sin(f.yaw) * 8, level + EYE - 0.3, z - Math.cos(f.yaw) * 8);
      const reduced = useFacility.getState().reduced;
      trip.current = { t: 0, time: reduced ? 0.6 : THREE.MathUtils.clamp(0.9 + far / 60, 1, 4), p0: t0, p1: to, t0: eye.target.clone(), t1: target, over: in_ ? 0 : 26, cut: reduced, orbit: false, lens: [camera.fov, LENS.walk] };
      rig.travelling = true;
    }
    const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(t.tagName));
    const down = (ev: KeyboardEvent) => {
      if (typing(ev.target) || ev.metaKey || ev.ctrlKey) return;
      if (/^(Key[WASDQE]|Arrow\w+|Shift\w+|Space)$/.test(ev.code)) {
        held.add(ev.code);
        walkTo.at = null;
        if (ev.code !== "ShiftLeft" && ev.code !== "ShiftRight") ev.preventDefault();
      }
    };
    const up = (ev: KeyboardEvent) => held.delete(ev.code);
    const blur = () => held.clear();
    const pd = (ev: PointerEvent) => {
      f.drag = true;
      f.x = ev.clientX;
      f.y = ev.clientY;
      el.setPointerCapture(ev.pointerId);
    };
    const pm = (ev: PointerEvent) => {
      if (!f.drag) return;
      const k = 0.0032;
      f.yaw += (ev.clientX - f.x) * k;
      f.pitch = THREE.MathUtils.clamp(f.pitch + (ev.clientY - f.y) * k, -1.35, 1.2);
      f.x = ev.clientX;
      f.y = ev.clientY;
    };
    const pu = () => (f.drag = false);
    const wheel = (ev: WheelEvent) => {
      ev.preventDefault();
      const d = camera.getWorldDirection(new THREE.Vector3());
      if (nav === "walk") d.setY(0).normalize();
      f.v.addScaledVector(d, -Math.sign(ev.deltaY) * (nav === "walk" ? 1.4 : 7));
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    el.addEventListener("pointerdown", pd);
    el.addEventListener("pointermove", pm);
    el.addEventListener("pointerup", pu);
    el.addEventListener("pointercancel", pu);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      held.clear();
      walkTo.at = null;
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      el.removeEventListener("pointerdown", pd);
      el.removeEventListener("pointermove", pm);
      el.removeEventListener("pointerup", pu);
      el.removeEventListener("pointercancel", pu);
      el.removeEventListener("wheel", wheel);
    };
  }, [nav, controls, camera, gl, world]);

  useEffect(() => {
    if (useFacility.getState().nav === "walk") free.current.ground = floorLevel(facility, floor) ?? 0;
  }, [floor, facility]);

  const tmp = useMemo(() => ({ look: new THREE.Vector3(), d: new THREE.Vector3(), r: new THREE.Vector3(), want: new THREE.Vector3() }), []);

  useFrame((_, raw) => {
    if (still.at) {
      const { p, t, fov } = still.at;
      camera.position.set(p[0], p[1], p[2]);
      eye.target.set(t[0], t[1], t[2]);
      camera.lookAt(eye.target);
      camera.fov = fov;
      camera.near = 0.15;
      camera.clearViewOffset();
      camera.updateProjectionMatrix();
      return;
    }
    const dt = Math.min(raw, 0.05);
    const was = camera.position.clone();
    const go = trip.current;
    if (go) {
      // Long frames while the plant is still being built must not swallow the journey.
      go.t = Math.min(1, go.t + dt / go.time);
      const turn = go.cut ? (go.t >= 0.5 ? 1 : 0) : smooth(go.t);
      const fov = go.lens[0] + (go.lens[1] - go.lens[0]) * turn;
      if (Math.abs(camera.fov - fov) > 0.01) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      if (go.cut) {
        rig.curtain = 1 - Math.abs(go.t * 2 - 1);
        if (go.t >= 0.5) {
          camera.position.copy(go.p1);
          eye.target.copy(go.t1);
        }
      } else {
        const k = smooth(go.t);
        if (go.over) {
          const flat = smooth((go.t - 0.12) / 0.76);
          camera.position.lerpVectors(go.p0, go.p1, flat);
          const top = Math.max(go.over, go.p0.y, go.p1.y);
          const rise = smooth(go.t / 0.42), fall = smooth((go.t - 0.56) / 0.44);
          camera.position.y = go.p0.y + (top - go.p0.y) * rise - (top - go.p1.y) * fall;
        } else camera.position.lerpVectors(go.p0, go.p1, k);
        eye.target.lerpVectors(go.t0, go.t1, go.over ? smooth(go.t / 0.86) : smooth(go.t / 0.94));
      }
      rig.openRoof = !go.cut && go.over > 0 && go.t > 0.02 && go.t < 0.86;
      camera.lookAt(eye.target);
      if (go.t >= 1) {
        trip.current = null;
        rig.travelling = false;
        rig.openRoof = false;
        rig.curtain = 0;
        spin.current = go.orbit;
        if (nav === "orbit") void controls.setLookAt(...go.p1.toArray(), ...go.t1.toArray(), false);
      }
    } else if (nav === "orbit") {
      rig.openRoof = false;
      if (spin.current) void controls.rotate(dt * 0.022, 0, false);
      controls.update(dt);
      controls.getTarget(eye.target);
      const low = camera.position.y;
      const ground = world.hall(camera.position.x, camera.position.z, low) ? 0.3 : YARD + 0.5;
      if (low < ground) camera.position.y = ground;
    } else roam(nav, dt);

    // Depth precision follows the distance to what is being looked at.
    const near = THREE.MathUtils.clamp(camera.position.distanceTo(eye.target) * 0.02, 0.06, THREE.MathUtils.clamp(camera.position.y * 0.1, 1.2, 6));
    const n = nav === "orbit" ? near : 0.12;
    if (Math.abs(camera.near - n) > n * 0.1) {
      camera.near = n;
      camera.far = 1900;
      camera.updateProjectionMatrix();
    }
    const { clientWidth: w, clientHeight: h } = gl.domElement;
    const o = shift.current;
    const ease = useFacility.getState().reduced || !o.w ? 1 : 1 - Math.exp(-dt * 7);
    const x = (covered.right - covered.left) / 2, y = covered.bottom / 2;
    if (Math.abs(x - o.x) > 0.2 || Math.abs(y - o.y) > 0.2 || w !== o.w || h !== o.h) {
      Object.assign(o, { x: o.x + (x - o.x) * ease, y: o.y + (y - o.y) * ease, w, h });
      camera.setViewOffset(w, h, o.x, o.y, w, h);
    }
    eye.position.copy(camera.position);
    rig.moved = was.distanceTo(camera.position) / Math.max(dt, 0.001);
  }, -2);

  function roam(mode: NavMode, dt: number) {
    const f = free.current;
    const on = (...c: string[]) => c.some((x) => held.has(x));
    camera.rotation.set(f.pitch, f.yaw, 0, "YXZ");
    const { d, r, want, look } = tmp;
    camera.getWorldDirection(d);
    look.copy(d);
    if (mode === "walk") d.setY(0).normalize();
    r.set(Math.cos(f.yaw), 0, -Math.sin(f.yaw));
    want.set(0, 0, 0);
    if (on("KeyW", "ArrowUp")) want.add(d);
    if (on("KeyS", "ArrowDown")) want.sub(d);
    if (on("KeyD", "ArrowRight")) want.add(r);
    if (on("KeyA", "ArrowLeft")) want.sub(r);
    if (mode === "fly") {
      if (on("KeyE", "Space")) want.y += 1;
      if (on("KeyQ")) want.y -= 1;
    }
    const fast = on("ShiftLeft", "ShiftRight");
    let speed = mode === "walk" ? (fast ? 6 : 2.6) : (fast ? 46 : 16) * THREE.MathUtils.clamp(camera.position.y / 20, 0.35, 2);
    if (mode === "walk" && walkTo.at) {
      want.set(walkTo.at.x - camera.position.x, 0, walkTo.at.z - camera.position.z);
      const left = want.length();
      if (left < 0.25) walkTo.at = null;
      speed = Math.min(5, 1 + left);
    }
    if (want.lengthSq() > 0) want.normalize().multiplyScalar(speed);
    f.v.lerp(want, 1 - Math.exp(-dt * (mode === "walk" ? 9 : 3.4)));
    const p = camera.position;
    if (mode === "fly") {
      p.addScaledVector(f.v, dt);
      p.set(THREE.MathUtils.clamp(p.x, -240, 240), THREE.MathUtils.clamp(p.y, world.hall(p.x, p.z) ? 0.6 : YARD + 0.8, 160), THREE.MathUtils.clamp(p.z, -190, 230));
    } else {
      const step = (x: number, z: number) => {
        const foot = p.y - EYE;
        return blocks.current!.some((s) => foot + 1.6 > s.y0 && foot + 0.35 < s.y1 && x > s.x0 - 0.34 && x < s.x1 + 0.34 && z > s.z0 - 0.34 && z < s.z1 + 0.34);
      };
      const nx = p.x + f.v.x * dt, nz = p.z + f.v.z * dt;
      const stuck = step(p.x, p.z);
      if (stuck || !step(nx, p.z)) p.x = THREE.MathUtils.clamp(nx, -180, 180);
      else if (walkTo.at) walkTo.at = null;
      if (stuck || !step(p.x, nz)) p.z = THREE.MathUtils.clamp(nz, -108, 126);
      else if (walkTo.at) walkTo.at = null;
      const hall = world.hall(p.x, p.z);
      const ground = hall?.floors ? f.ground : hall || onTerrace(p.x, p.z) ? 0 : YARD;
      p.y += (ground + EYE - p.y) * (1 - Math.exp(-dt * 7));
    }
    eye.target.copy(p).addScaledVector(look, 10);
  }

  function onTerrace(x: number, z: number) {
    return facility.objects.some((o) => o.asset === "terrace" && Math.abs(x - o.at[0]) < Number(o.params?.w ?? 50) / 2 && Math.abs(z - o.at[2]) < Number(o.params?.d ?? 12) / 2 + 0.3);
  }
  return null;
}

const floorLevel = (f: Facility, id: string | null) => f.buildings.flatMap((b) => b.floors ?? []).find((x) => x.id === id)?.y;
