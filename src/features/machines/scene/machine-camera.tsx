"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useCallback, useEffect, useRef, type ComponentRef } from "react";
import { MathUtils, Spherical, Vector3 } from "three";
import { useStage } from "@/features/factory/hooks/use-scope";
import { machineMotion, useMachineStore } from "@/store/machine-store";
import type { Anchors, MachineModel } from "../types";

const FOV = 24;
const POLAR = 1.24;

/** Frames the machine, moves in on a selected subsystem and answers the HTML camera buttons. */
export function MachineCamera({ model, anchors, inset }: { model: MachineModel; anchors: Anchors; inset: number }) {
  const azimuth = model.azimuth ?? 0.5;
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const { reducedMotion } = useStage();
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const tween = useRef<gsap.core.Tween | null>(null);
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

  const go = useCallback(
    (to: { target?: Vector3; distance?: number; azimuth?: number; polar?: number }, duration: number) => {
      const c = controls.current;
      if (!c) return;
      tween.current?.kill();
      const s = new Spherical().setFromVector3(new Vector3().subVectors(camera.position, c.target));
      const v = { x: c.target.x, y: c.target.y, z: c.target.z, r: s.radius, a: s.theta, p: s.phi };
      const apply = () => {
        c.target.set(v.x, v.y, v.z);
        camera.position.setFromSphericalCoords(v.r, v.p, v.a).add(c.target);
        camera.lookAt(c.target);
        invalidate();
      };
      c.enabled = false;
      const done = () => {
        apply();
        c.enabled = true;
      };
      tween.current = gsap.to(v, {
        x: to.target?.x ?? v.x,
        y: to.target?.y ?? v.y,
        z: to.target?.z ?? v.z,
        r: to.distance ?? v.r,
        a: to.azimuth ?? v.a,
        p: to.polar ?? v.p,
        duration: reducedMotion ? 0 : duration,
        ease: "power3.inOut",
        onUpdate: apply,
        onComplete: done,
        onInterrupt: () => {
          c.enabled = true;
        },
      });
    },
    [camera, invalidate, reducedMotion],
  );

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
      camera.position.setFromSphericalCoords(home.distance * (reducedMotion ? 1 : 1.18), POLAR, azimuth - (reducedMotion ? 0 : 0.5)).add(home.target);
      go({ ...home, azimuth, polar: POLAR }, 2.6);
      return;
    }
    const a = system ? anchors.get(system) : undefined;
    if (!a) {
      go({ ...home }, 1.3);
      return;
    }
    const p = a.local.clone().applyMatrix4(a.group.matrixWorld);
    // stay close to the machine axis so neighbours remain in view
    p.lerp(home.target, 0.18);
    go({ target: p, distance: MathUtils.clamp(fit(a.size * 1.5, a.size * 1.35), home.distance * 0.46, home.distance * 0.88) }, 1.4);
  }, [system, wide, fit, go, anchors, camera, size, inset, top, bottom, azimuth, reducedMotion]);

  useEffect(() => {
    if (!command || !controls.current) return;
    const c = controls.current;
    const s = new Spherical().setFromVector3(new Vector3().subVectors(camera.position, c.target));
    const zoom = (k: number) => go({ distance: MathUtils.clamp(s.radius * k, c.minDistance, c.maxDistance) }, 0.5);
    if (command.type === "zoom-in") zoom(0.78);
    if (command.type === "zoom-out") zoom(1.28);
    if (command.type === "left") go({ azimuth: s.theta - 0.6 }, 0.7);
    if (command.type === "right") go({ azimuth: s.theta + 0.6 }, 0.7);
    if (command.type === "reset") {
      useMachineStore.getState().select(null);
      go({ ...wide(), azimuth, polar: POLAR }, 1.1);
    }
    // Only a new command should move the camera, not a new frame size.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [command]);

  useEffect(() => {
    machineMotion.invalidate = invalidate;
    return () => {
      tween.current?.kill();
      machineMotion.invalidate = () => {};
    };
  }, [invalidate]);

  useFrame(() => {
    // Shifting the target by dragging is off, so only the floor needs guarding.
    if (camera.position.y < 0.25) camera.position.y = 0.25;
  });

  return <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={0.07} rotateSpeed={0.6} enableZoom={false} enablePan={false} minPolarAngle={0.35} maxPolarAngle={1.5} />;
}
