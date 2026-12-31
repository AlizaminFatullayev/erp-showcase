"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useRef, type ComponentRef } from "react";
import { MathUtils, Spherical, Vector3 } from "three";
import { PoseSpring, type Pose } from "@/features/factory/camera/spring";
import type { CameraCommand } from "@/store/factory-store";

export interface View {
  target: [number, number, number];
  distance: number;
  azimuth: number;
  polar: number;
}
type Key = "x" | "y" | "z" | "zoom" | "azimuth" | "polar";

const toPose = (v: View): Pose<Key> => ({ x: v.target[0], y: v.target[1], z: v.target[2], zoom: Math.log(v.distance), azimuth: v.azimuth, polar: v.polar });

export function viewFrom(position: readonly number[], target: readonly number[]): View {
  const s = new Spherical().setFromVector3(new Vector3(position[0] - target[0], position[1] - target[1], position[2] - target[2]));
  return { target: [target[0], target[1], target[2]], distance: s.radius, azimuth: s.theta, polar: s.phi };
}

interface Props {
  /** Where the camera should be. A new object starts a flight, or a cut with reduced motion. */
  view: View;
  command: { type: CameraCommand; n: number } | null;
  reducedMotion: boolean;
  near: number;
  far: number;
  maxPolar?: number;
  /** Lets the page read the present camera, for example to share it. */
  onRead?: (read: () => View) => void;
}

/** Camera for the showcase: flies to a view, can be turned by hand and by buttons, and rests when nothing changes. */
export function Orbit({ view, command, reducedMotion, near, far, maxPolar = 1.45, onRead }: Props) {
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const spring = useRef<PoseSpring<Key> | null>(null);
  const goal = useRef<Pose<Key>>(toPose(view));
  const moving = useRef(false);
  const byHand = useRef(false);

  const read = useCallback((): View => {
    const t = controls.current?.target ?? new Vector3(...view.target);
    return viewFrom(camera.position.toArray(), t.toArray());
  }, [camera, view]);
  useEffect(() => onRead?.(read), [onRead, read]);

  const apply = useCallback((p: Pose<Key>) => {
    const c = controls.current;
    if (!c) return;
    c.target.set(p.x, p.y, p.z);
    camera.position.setFromSphericalCoords(Math.exp(p.zoom), p.polar, p.azimuth).add(c.target);
    camera.lookAt(c.target);
  }, [camera]);

  const go = useCallback((to: Pose<Key>) => {
    if (!spring.current) spring.current = new PoseSpring<Key>(to);
    else if (byHand.current) spring.current.place(toPose(read()));
    byHand.current = false;
    // take the short way round
    const turn = Math.PI * 2;
    to.azimuth += Math.round((spring.current.now.azimuth - to.azimuth) / turn) * turn;
    goal.current = to;
    if (reducedMotion) spring.current.place(to);
    moving.current = true;
    invalidate();
  }, [read, reducedMotion, invalidate]);

  useEffect(() => go(toPose(view)), [view, go]);

  useEffect(() => {
    if (!command) return;
    const at = byHand.current ? toPose(read()) : { ...goal.current };
    if (command.type === "left") at.azimuth -= 0.6;
    if (command.type === "right") at.azimuth += 0.6;
    if (command.type === "zoom-in" || command.type === "zoom-out") at.zoom = MathUtils.clamp(at.zoom + (command.type === "zoom-in" ? -0.28 : 0.28), Math.log(near), Math.log(far));
    go(command.type === "reset" ? toPose(view) : at);
    // Only a new command may move the camera.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [command]);

  useFrame((_, delta) => {
    if (!moving.current || byHand.current || !spring.current) return;
    const done = spring.current.step(goal.current, 0.42, Math.min(delta, 0.05));
    apply(spring.current.now);
    moving.current = !done;
    if (!done) invalidate();
  }, -0.5);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableZoom={false}
      enablePan={false}
      enableDamping={!reducedMotion}
      dampingFactor={0.08}
      rotateSpeed={0.6}
      minPolarAngle={0.25}
      maxPolarAngle={maxPolar}
      onStart={() => {
        byHand.current = true;
      }}
    />
  );
}
