"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useRef, type ComponentRef } from "react";
import { MathUtils, Spherical, Vector3 } from "three";
import { PoseSpring, type Pose } from "@/features/factory/camera/spring";
import { useStage } from "@/features/factory/hooks/use-scope";
import { machineMotion, useMachineStore } from "@/store/machine-store";
import type { Anchors, MachineModel } from "../types";

const FOV = 24;
const POLAR = 1.24;

type Key = "x" | "y" | "z" | "zoom" | "azimuth" | "polar";

function read(eye: Vector3, target: Vector3): Pose<Key> {
  const s = new Spherical().setFromVector3(new Vector3().subVectors(eye, target));
  return { x: target.x, y: target.y, z: target.z, zoom: Math.log(s.radius), azimuth: s.theta, polar: s.phi };
}

/** Frames the machine, moves in on a selected subsystem and answers the HTML camera buttons. */
export function MachineCamera({ model, anchors, inset }: { model: MachineModel; anchors: Anchors; inset: number }) {
  const azimuth = model.azimuth ?? 0.5;
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const { reducedMotion } = useStage();
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const spring = useRef<PoseSpring<Key> | null>(null);
  const goal = useRef<Pose<Key> | null>(null);
  const arrived = useRef(true);
  /** The visitor is turning the machine by hand. */
  const free = useRef(false);
  const system = useMachineStore((s) => s.system);
  const exploded = useMachineStore((s) => s.exploded);
  const command = useMachineStore((s) => s.command);

  // On wide screens the tabs, labels and controls lie over the stage; keep the machine clear of them.
  const top = inset > 0 ? 118 : 0;
  const bottom = inset > 0 ? 178 : 0;
  const side = inset > 0 ? 0.8 : 1;

  /** Distance at which a box of this size fills the free part of the frame. */
  const fit = useCallback(
    (w: number, h: number) => {
      const half = Math.tan(MathUtils.degToRad(FOV / 2));
      const aspect = (size.width * (1 - inset) * side) / size.height;
      return Math.max(w / 2 / (half * aspect), h / 2 / (half * (1 - (top + bottom) / size.height)));
    },
    [size, inset, top, bottom, side],
  );

  const go = useCallback((to: { target?: Vector3; distance?: number; azimuth?: number; polar?: number }) => {
    const c = controls.current;
    if (!c) return;
    const from = goal.current ?? read(camera.position, c.target);
    if (!spring.current) spring.current = new PoseSpring<Key>(from);
    if (free.current) {
      // carry on from wherever the visitor left the machine
      const now = read(camera.position, c.target);
      spring.current.place(now);
      Object.assign(from, now);
      free.current = false;
    }
    goal.current = {
      x: to.target?.x ?? from.x,
      y: to.target?.y ?? from.y,
      z: to.target?.z ?? from.z,
      zoom: to.distance ? Math.log(to.distance) : from.zoom,
      azimuth: to.azimuth ?? from.azimuth,
      polar: to.polar ?? from.polar,
    };
    if (reducedMotion) spring.current.place(goal.current);
    arrived.current = false;
    invalidate();
  }, [camera, invalidate, reducedMotion]);

  const wide = useCallback(() => {
    const [w, h, d] = model.size;
    const grow = exploded ? 1.55 : 1;
    const across = w * Math.cos(azimuth) + d * Math.abs(Math.sin(azimuth));
    return { distance: fit(across * 1.14 * grow, (h + d * 0.35) * 1.16 * grow), target: new Vector3(...model.centre).setY(model.centre[1] * (exploded ? 1.25 : 1)) };
  }, [model, azimuth, fit, exploded]);

  const first = useRef(true);
  useEffect(() => {
    camera.setViewOffset(size.width, size.height, (inset * size.width) / 2, (bottom - top) / 2, size.width, size.height);
    const home = wide();
    const c = controls.current!;
    c.minDistance = home.distance * 0.3;
    c.maxDistance = home.distance * 1.25;
    if (first.current) {
      first.current = false;
      c.target.copy(home.target);
      camera.position.setFromSphericalCoords(home.distance * (reducedMotion ? 1 : 1.06), POLAR, azimuth - (reducedMotion ? 0 : 0.12)).add(home.target);
      go({ ...home, azimuth, polar: POLAR });
      return;
    }
    const a = system ? anchors.get(system) : undefined;
    if (!a) {
      go(home);
      return;
    }
    const p = a.local.clone().applyMatrix4(a.group.matrixWorld);
    // stay close to the machine axis so neighbours remain in view
    p.lerp(home.target, 0.18);
    go({ target: p, distance: MathUtils.clamp(fit(a.size * 1.5, a.size * 1.35), home.distance * 0.46, home.distance * 0.88) });
  }, [system, wide, fit, go, anchors, camera, size, inset, top, bottom, azimuth, reducedMotion]);

  useEffect(() => {
    if (!command || !controls.current) return;
    const c = controls.current;
    // repeated clicks add up, even while the camera is still moving
    const at = (!free.current && goal.current) || read(camera.position, c.target);
    const zoom = (k: number) => go({ distance: MathUtils.clamp(Math.exp(at.zoom) * k, c.minDistance, c.maxDistance) });
    if (command.type === "zoom-in") zoom(0.78);
    if (command.type === "zoom-out") zoom(1.28);
    if (command.type === "left") go({ azimuth: at.azimuth - 0.6 });
    if (command.type === "right") go({ azimuth: at.azimuth + 0.6 });
    if (command.type === "reset") {
      useMachineStore.getState().select(null);
      go({ ...wide(), azimuth, polar: POLAR });
    }
    // Only a new command should move the camera, not a new frame size.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [command]);

  useEffect(() => {
    machineMotion.invalidate = invalidate;
    return () => {
      machineMotion.invalidate = () => {};
    };
  }, [invalidate]);

  useFrame((_, delta) => {
    const c = controls.current;
    const s = spring.current;
    if (!c || !s || !goal.current || free.current || arrived.current) return;
    arrived.current = s.step(goal.current, 0.4, Math.min(delta, 0.05));
    const { x, y, z, zoom, polar, azimuth } = s.now;
    c.target.set(x, y, z);
    camera.position.setFromSphericalCoords(Math.exp(zoom), polar, azimuth).add(c.target);
    camera.lookAt(c.target);
    if (!arrived.current) invalidate();
  }, -0.5);

  useFrame(() => {
    // Shifting the target by dragging is off, so only the floor needs guarding.
    if (camera.position.y < 0.25) camera.position.y = 0.25;
  });

  return <OrbitControls ref={controls} onStart={() => { free.current = true; }} makeDefault enableDamping dampingFactor={0.07} rotateSpeed={0.6} enableZoom={false} enablePan={false} minPolarAngle={0.35} maxPolarAngle={1.5} />;
}
