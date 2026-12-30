"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useCallback, useEffect, useRef, type ComponentRef } from "react";
import { MathUtils, PerspectiveCamera, Spherical, Vector3 } from "three";
import { useFactoryStore } from "@/store/factory-store";
import { building, getZone, heroView, journeyStops, overviewView, yardView } from "../data/zones";
import { useStage } from "../hooks/use-scope";
import type { CameraView } from "../types";

type Controls = ComponentRef<typeof OrbitControls>;

interface Pose {
  x: number;
  y: number;
  z: number;
  azimuth: number;
  elevation: number;
  distance: number;
  /** Share of the frame the subject is moved by, to clear overlaid panels. */
  shiftX: number;
  shiftY: number;
}

const FOV = 26;
const LIMITS = { minPolar: 0.42, maxPolar: 1.36, swing: 1.15 };

/**
 * The only thing that moves the camera. Every state of the store maps to one view;
 * GSAP eases between views along an arc around the target, which stays above the
 * plant and therefore never passes through it. In between, OrbitControls lets the
 * visitor look around inside fixed limits.
 */
export function FactoryCameraController({ embedded = false }: { embedded?: boolean }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const { reducedMotion, only } = useStage();
  const controls = useRef<Controls>(null);
  const pose = useRef<Pose | null>(null);
  const tween = useRef<gsap.core.Tween | null>(null);

  const phase = useFactoryStore((s) => s.phase);
  const selected = useFactoryStore((s) => s.selected);
  const inspecting = useFactoryStore((s) => s.inspecting);
  const step = useFactoryStore((s) => s.journeyStep);
  const command = useFactoryStore((s) => s.command);
  const exploded = useFactoryStore((s) => s.exploded);

  const resolve = useCallback((): Pose => {
    const aspect = size.width / size.height;
    const wide = size.width >= 1024;
    const phone = size.width < 768;
    let view: CameraView = overviewView;
    let shiftX = 0;
    let shiftY = 0;
    let room = 1;

    if (inspecting && selected) {
      const zone = getZone(selected);
      view = (exploded && zone.exploded) || zone.inspect;
      if (!embedded) {
        shiftX = wide ? -0.13 : 0;
        shiftY = wide ? 0 : -0.17;
        room = 1.08;
      } else room = 1.02;
    } else if (phase === "journey") {
      const stop = journeyStops[step];
      const base = getZone(stop.zone).focus;
      view = step === 0 ? yardView : { ...base, azimuth: base.azimuth + (step % 2 ? 6 : -8) };
      shiftX = wide ? 0.17 : 0;
      shiftY = wide ? 0 : -0.2;
    } else if (selected) {
      view = getZone(selected).focus;
      shiftY = wide ? 0 : -0.14;
    } else if (phase === "hero") {
      view = heroView;
      shiftX = wide ? 0.09 : 0;
      shiftY = wide ? 0.13 : 0.2;
    } else {
      room = wide ? 1.12 : 1.02;
      shiftY = wide ? 0.02 : -0.12;
    }

    // Fit both extents into the part of the frame the panels leave free.
    const half = Math.tan(MathUtils.degToRad(FOV / 2));
    const free = [1 - 2 * Math.abs(shiftX), 1 - 2 * Math.abs(shiftY)];
    const fitWidth = view.extent[0] / (half * aspect * free[0]);
    const fitHeight = view.extent[1] / (half * free[1]);
    const cropped = phase !== "journey" && !selected;
    const distance = Math.max(fitWidth * (phone && cropped ? 0.8 : 1), fitHeight) * room;
    return {
      x: view.target[0],
      y: view.target[1],
      z: view.target[2],
      azimuth: MathUtils.degToRad(view.azimuth),
      elevation: MathUtils.degToRad(view.elevation),
      distance,
      shiftX,
      shiftY,
    };
  }, [size, phase, selected, inspecting, step, exploded, embedded]);

  const apply = useCallback(() => {
    const p = pose.current!;
    const polar = Math.PI / 2 - p.elevation;
    camera.position.setFromSphericalCoords(p.distance, polar, p.azimuth);
    camera.position.x += p.x;
    camera.position.y += p.y;
    camera.position.z += p.z;
    camera.lookAt(p.x, p.y, p.z);
    camera.setViewOffset(size.width, size.height, -p.shiftX * size.width, -p.shiftY * size.height, size.width, size.height);
    controls.current?.target.set(p.x, p.y, p.z);
    invalidate();
  }, [camera, invalidate, size]);

  /** Reads the pose back after the visitor has moved the camera by hand. */
  const capture = useCallback(() => {
    const p = pose.current;
    const c = controls.current;
    if (!p || !c || tween.current?.isActive()) return;
    const s = new Spherical().setFromVector3(new Vector3().subVectors(camera.position, c.target));
    Object.assign(p, { x: c.target.x, y: c.target.y, z: c.target.z, azimuth: s.theta, elevation: Math.PI / 2 - s.phi, distance: s.radius });
  }, [camera]);

  const go = useCallback(
    (to: Partial<Pose>, duration: number) => {
      capture();
      tween.current?.kill();
      if (controls.current) controls.current.enabled = false;
      const done = () => {
        apply();
        if (controls.current) controls.current.enabled = useFactoryStore.getState().phase !== "hero" || !!only;
      };
      tween.current = gsap.to(pose.current!, {
        ...to,
        duration: reducedMotion ? 0 : duration,
        ease: "power3.inOut",
        overwrite: true,
        onUpdate: apply,
        onComplete: done,
      });
    },
    [apply, capture, only, reducedMotion],
  );

  // Move to the view the state asks for.
  useEffect(() => {
    const target = resolve();
    if (!pose.current) {
      camera.fov = FOV;
      camera.near = 1;
      camera.far = 500;
      pose.current = only || reducedMotion ? target : { ...target, azimuth: target.azimuth + 0.22, distance: target.distance * 1.12 };
      apply();
    }
    go(target, inspecting ? 1.5 : 1.35);
  }, [resolve, go, apply, camera, only, reducedMotion, inspecting]);

  // Buttons in the HTML overlay.
  useEffect(() => {
    if (!command || !pose.current) return;
    capture();
    const p = pose.current;
    const home = resolve();
    if (command.type === "reset") return go(home, 1.1);
    if (command.type === "zoom-in") return go({ distance: Math.max(home.distance * 0.45, p.distance * 0.75) }, 0.5);
    if (command.type === "zoom-out") return go({ distance: Math.min(home.distance * 1.35, p.distance * 1.3) }, 0.5);
    const turn = command.type === "left" ? -0.35 : 0.35;
    go({ azimuth: MathUtils.clamp(p.azimuth + turn, home.azimuth - LIMITS.swing, home.azimuth + LIMITS.swing) }, 0.6);
    // Only a new command should trigger this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [command]);

  useEffect(
    () => () => {
      tween.current?.kill();
      camera.clearViewOffset();
    },
    [camera],
  );

  const home = useRef<Pose | null>(null);
  useEffect(() => {
    home.current = resolve();
    const c = controls.current;
    if (!c) return;
    c.minAzimuthAngle = home.current.azimuth - LIMITS.swing;
    c.maxAzimuthAngle = home.current.azimuth + LIMITS.swing;
    c.minDistance = home.current.distance * 0.42;
    c.maxDistance = home.current.distance * 1.4;
    // Vertical swipes keep scrolling the page unless the scene is open full screen.
    c.domElement!.style.touchAction = inspecting && !embedded ? "none" : "pan-y";
  }, [resolve, inspecting, embedded]);

  // Keep the pan target over the plant, or over the zone being inspected.
  const clampTarget = useCallback(() => {
    const c = controls.current;
    if (!c || tween.current?.isActive() || !home.current) return;
    const h = home.current;
    const span = inspecting || selected ? 7 : 40;
    c.target.x = MathUtils.clamp(c.target.x, Math.max(building.minX, h.x - span), Math.min(building.maxX, h.x + span));
    c.target.z = MathUtils.clamp(c.target.z, Math.max(building.minZ, h.z - span), Math.min(building.maxZ + 6, h.z + span));
    c.target.y = MathUtils.clamp(c.target.y, 0, 6);
  }, [inspecting, selected]);
  useFrame(clampTarget);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.09}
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
