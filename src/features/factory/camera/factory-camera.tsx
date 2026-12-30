"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, type ComponentRef } from "react";
import { MathUtils, PerspectiveCamera, Spherical, Vector3 } from "three";
import { stageMotion } from "../core/clock";
import { useFactoryStore } from "@/store/factory-store";
import { building, getZone, heroView, journeyStops, overviewView, yardView } from "../data/zones";
import { useStage } from "../hooks/use-scope";
import type { CameraView } from "../types";
import { PoseSpring, type Pose as SpringPose } from "./spring";

type Controls = ComponentRef<typeof OrbitControls>;

/** `zoom` is the logarithm of the distance, so moving in and out feels even. The shifts are the share of the frame the subject is moved by, to clear overlaid panels. */
type Key = "x" | "y" | "z" | "azimuth" | "elevation" | "zoom" | "shiftX" | "shiftY";
type Pose = SpringPose<Key>;

const mix = (a: Pose, b: Pose, k: number) => Object.fromEntries((Object.keys(a) as Key[]).map((key) => [key, a[key] + (b[key] - a[key]) * k])) as Pose;

const FOV = 26;
const LIMITS = { minPolar: 0.42, maxPolar: 1.36, swing: 1.15 };
let fine: boolean | null = null;
const finePointer = () => (fine ??= window.matchMedia("(pointer: fine)").matches);

/** Response in seconds: flights between areas, and views tied to the scroll position. */
const FLIGHT = 0.37;
const SCROLL = 0.2;

/**
 * The only thing that moves the camera. Every state of the store maps to one view and
 * scrolling blends between views, so the camera always has exactly one goal. A spring
 * carries it there along an arc around the target, which stays above the plant and
 * therefore never passes through it. The visitor can take over at any moment.
 */
export function FactoryCameraController({ embedded = false }: { embedded?: boolean }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const { reducedMotion, only } = useStage();
  const controls = useRef<Controls>(null);
  const spring = useRef<PoseSpring<Key> | null>(null);
  /** Following a view, holding a view asked for with the buttons, or in the visitor's hands. */
  const mode = useRef<"follow" | "hold" | "free">("follow");
  const held = useRef<Pose | null>(null);
  const settled = useRef(false);
  const seen = useRef({ hero: -1, journey: -1 });

  const phase = useFactoryStore((s) => s.phase);
  const selected = useFactoryStore((s) => s.selected);
  const inspecting = useFactoryStore((s) => s.inspecting);
  const command = useFactoryStore((s) => s.command);
  const exploded = useFactoryStore((s) => s.exploded);

  /** Fits a view into the part of the frame the panels leave free. */
  const frame = useCallback(
    (view: CameraView, shiftX: number, shiftY: number, room = 1, cropped = false): Pose => {
      const half = Math.tan(MathUtils.degToRad(FOV / 2));
      const fitWidth = view.extent[0] / (half * (size.width / size.height) * (1 - 2 * Math.abs(shiftX)));
      const fitHeight = view.extent[1] / (half * (1 - 2 * Math.abs(shiftY)));
      return {
        x: view.target[0],
        y: view.target[1],
        z: view.target[2],
        azimuth: MathUtils.degToRad(view.azimuth),
        elevation: MathUtils.degToRad(view.elevation),
        zoom: Math.log(Math.max(fitWidth * (size.width < 768 && cropped ? 0.8 : 1), fitHeight) * room),
        shiftX,
        shiftY,
      };
    },
    [size],
  );

  /** The goal for the current state, as a function of the scroll position where that matters. */
  const goal = useMemo<() => Pose>(() => {
    const wide = size.width >= 1024;
    const fixed = (pose: Pose) => () => pose;
    if (inspecting && selected) {
      const zone = getZone(selected);
      const view = (exploded && zone.exploded) || zone.inspect;
      return fixed(embedded ? frame(view, 0, 0, 1.02) : frame(view, wide ? -0.13 : 0, wide ? 0 : -0.17, 1.08));
    }
    if (phase === "journey") {
      const stops = journeyStops.map((stop, i) => {
        const base = getZone(stop.zone).focus;
        return frame(i === 0 ? yardView : { ...base, azimuth: base.azimuth + (i % 2 ? 6 : -8) }, wide ? 0.17 : 0, wide ? 0 : -0.2);
      });
      return () => {
        const at = MathUtils.clamp(stageMotion.journey, 0, stops.length - 1);
        const i = Math.min(Math.floor(at), stops.length - 2);
        // rest at each stop, travel in between
        return mix(stops[i], stops[i + 1], MathUtils.smootherstep(at - i, 0.18, 0.82));
      };
    }
    if (selected) return fixed(frame(getZone(selected).focus, 0, wide ? 0 : -0.14));
    const hero = frame(heroView, wide ? 0.09 : 0, wide ? 0.13 : 0.2, 1, true);
    const overview = frame(overviewView, 0, wide ? 0.02 : -0.12, wide ? 1.12 : 1.02, true);
    if (only) return fixed(overview);
    return () => mix(hero, overview, MathUtils.smoothstep(stageMotion.hero, 0.08, 0.92));
  }, [size, phase, selected, inspecting, exploded, embedded, only, frame]);

  /** The visitor takes hold: from here they can look around the current view, not leave it. */
  const grab = useCallback(() => {
    const c = controls.current!;
    const home = goal();
    const distance = Math.exp(home.zoom);
    c.minAzimuthAngle = home.azimuth - LIMITS.swing;
    c.maxAzimuthAngle = home.azimuth + LIMITS.swing;
    c.minDistance = distance * 0.42;
    c.maxDistance = distance * 1.4;
    mode.current = "free";
  }, [goal]);

  /** What the camera shows now, after the visitor may have moved it. */
  const read = useCallback((): Partial<Pose> => {
    const target = controls.current!.target;
    const s = new Spherical().setFromVector3(new Vector3().subVectors(camera.position, target));
    return { x: target.x, y: target.y, z: target.z, azimuth: s.theta, elevation: Math.PI / 2 - s.phi, zoom: Math.log(s.radius) };
  }, [camera]);

  const release = useCallback(
    (to: "follow" | "hold") => {
      if (mode.current === "free" && spring.current) spring.current.place(read());
      mode.current = to;
      const c = controls.current;
      if (c) {
        // the limits are for the visitor's hands; flights pass through any angle
        c.minAzimuthAngle = c.minDistance = -Infinity;
        c.maxAzimuthAngle = c.maxDistance = Infinity;
      }
      settled.current = false;
      invalidate();
    },
    [read, invalidate],
  );

  // A new state always takes the camera back.
  useEffect(() => {
    const home = goal();
    if (!spring.current) {
      // Start exactly where the still picture was taken, so the fade to the live scene shows no jump.
      camera.fov = FOV;
      camera.near = 1;
      camera.far = 500;
      spring.current = new PoseSpring<Key>(home);
    }
    release("follow");
    const c = controls.current;
    if (!c) return;
    c.enabled = phase !== "hero" || !!only || !!selected;
    // Vertical swipes keep scrolling the page unless the scene is open full screen.
    c.domElement!.style.touchAction = inspecting && !embedded ? "none" : "pan-y";
  }, [goal, release, camera, only, reducedMotion, phase, selected, inspecting, embedded]);

  // Buttons in the HTML overlay.
  useEffect(() => {
    if (!command || !spring.current) return;
    if (command.type === "reset") return release("follow");
    const home = goal();
    const from = { ...(mode.current === "hold" ? held.current! : spring.current.now), ...(mode.current === "free" ? read() : {}) };
    if (command.type === "zoom-in") from.zoom = Math.max(home.zoom + Math.log(0.45), from.zoom - 0.29);
    if (command.type === "zoom-out") from.zoom = Math.min(home.zoom + Math.log(1.35), from.zoom + 0.26);
    if (command.type === "left") from.azimuth = Math.max(home.azimuth - LIMITS.swing, from.azimuth - 0.35);
    if (command.type === "right") from.azimuth = Math.min(home.azimuth + LIMITS.swing, from.azimuth + 0.35);
    held.current = from;
    release("hold");
    // Only a new command should trigger this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [command]);

  useEffect(() => () => camera.clearViewOffset(), [camera]);

  useFrame(({ pointer }, delta) => {
    const s = spring.current;
    if (!s) return;
    // Scrolling on takes the camera back from the visitor.
    const at = seen.current;
    if (Math.abs(stageMotion.journey - at.journey) > 0.03 || Math.abs(stageMotion.hero - at.hero) > 0.01) {
      at.journey = stageMotion.journey;
      at.hero = stageMotion.hero;
      if (!inspecting && !(selected && phase !== "journey")) release("follow");
    }
    if (mode.current === "free") return;
    const scrolled = !inspecting && !selected;
    const to = { ...(mode.current === "hold" ? held.current! : goal()) };
    if (scrolled && phase === "hero" && !reducedMotion && finePointer()) {
      // the plant turns very slightly with the pointer
      const k = 1 - stageMotion.hero;
      to.azimuth -= pointer.x * 0.035 * k;
      to.elevation += pointer.y * 0.018 * k;
    }
    if (reducedMotion) {
      s.place(to);
      settled.current = true;
    } else settled.current = s.step(to, scrolled && mode.current === "follow" ? SCROLL : FLIGHT, Math.min(delta, 0.05));

    const p = s.now;
    camera.position.setFromSphericalCoords(Math.exp(p.zoom), Math.PI / 2 - p.elevation, p.azimuth);
    camera.position.x += p.x;
    camera.position.y += p.y;
    camera.position.z += p.z;
    camera.lookAt(p.x, p.y, p.z);
    const v = camera.view;
    const ox = -p.shiftX * size.width;
    const oy = -p.shiftY * size.height;
    if (!v || v.offsetX !== ox || v.offsetY !== oy || v.fullWidth !== size.width || v.fullHeight !== size.height)
      camera.setViewOffset(size.width, size.height, ox, oy, size.width, size.height);
    controls.current?.target.set(p.x, p.y, p.z);
    if (!settled.current) invalidate();
  }, -0.5);

  // Keep the pan target over the plant, or over the zone being inspected.
  const clampTarget = useCallback(() => {
    const c = controls.current;
    if (!c || mode.current !== "free") return;
    const h = goal();
    const span = inspecting || selected ? 7 : 40;
    c.target.x = MathUtils.clamp(c.target.x, Math.max(building.minX, h.x - span), Math.min(building.maxX, h.x + span));
    c.target.z = MathUtils.clamp(c.target.z, Math.max(building.minZ, h.z - span), Math.min(building.maxZ + 6, h.z + span));
    c.target.y = MathUtils.clamp(c.target.y, 0, 6);
  }, [goal, inspecting, selected]);
  useFrame(clampTarget);

  return (
    <OrbitControls
      ref={controls}
      onStart={grab}
      makeDefault
      enableDamping
      dampingFactor={0.06}
      rotateSpeed={0.55}
      panSpeed={0.6}
      zoomSpeed={0.7}
      minPolarAngle={LIMITS.minPolar}
      maxPolarAngle={LIMITS.maxPolar}
      // The wheel belongs to the page unless the scene is open full screen.
      enableZoom={inspecting && !embedded}
      enablePan={!embedded || inspecting}
      enabled={false}
    />
  );
}
