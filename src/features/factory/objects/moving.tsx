"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, type ReactNode } from "react";
import { Group, InstancedMesh, Matrix4, Quaternion, Vector3 } from "three";
import type { BuildFn } from "../core/builder";
import { factoryClock } from "../core/clock";
import { useMaterials, useStage } from "../hooks/use-scope";
import type { Vec3 } from "../types";
import { forklift } from "./equipment";
import { Geo, noRaycast } from "./geo";
import { getProp } from "./props";

/** Runs with machine time. Only called on frames that are being drawn anyway. */
export function useMachine(fn: (t: number) => void) {
  useFrame(() => fn(factoryClock.t));
}

const armBase: BuildFn = (b) => {
  b.cyl("graphite", 0.52, 0.12, 0, 0, 0);
  b.cyl("charcoal", 0.4, 0.4, 0, 0.12, 0);
};
const armTurret: BuildFn = (b) => {
  b.cyl("amber", 0.38, 0.35, 0, 0, 0);
  b.box("amber", 0.5, 0.6, 0.52, 0.05, 0.25, 0, { ch: 0.09 });
  b.cyl("graphite", 0.25, 0.66, 0.1, 0.62, 0, { axis: "z" });
};
const armLower: BuildFn = (b) => {
  b.box("amber", 0.3, 1.5, 0.28, 0, 0, 0, { ch: 0.07 });
  b.cyl("graphite", 0.21, 0.46, 0, 1.5, 0, { axis: "z" });
  b.bar("charcoal", 0.035, [-0.17, 0.2, 0.1], [-0.17, 1.4, 0.1]);
};
const armUpper: BuildFn = (b) => {
  b.box("amber", 0.34, 0.3, 0.3, 0, -0.15, 0, { ch: 0.06 });
  b.cyl("amber", 0.13, 1.25, 0.65, 0, 0, { axis: "x" });
  b.cyl("graphite", 0.15, 0.2, 1.3, 0, 0, { axis: "x" });
};
const armTool: BuildFn = (b) => {
  b.cyl("steel", 0.08, 0.2, 0, -0.2, 0);
  b.box("steelDark", 0.42, 0.06, 0.3, 0, -0.26, 0);
  for (const x of [-0.17, 0.17]) b.box("steelDark", 0.04, 0.2, 0.22, x, -0.45, 0);
};

/** Six-axis arm working between two sides of its base. */
export function RobotArm({
  position = [0, 0, 0],
  rotation = 0,
  scale = 1,
  phase = 0,
  sweep = 1.15,
}: {
  position?: Vec3;
  rotation?: number;
  scale?: number;
  phase?: number;
  sweep?: number;
}) {
  const turret = useRef<Group>(null);
  const lower = useRef<Group>(null);
  const upper = useRef<Group>(null);
  const tool = useRef<Group>(null);

  useMachine((t) => {
    const c = ((t * 0.17 + phase) % 1) * 2;
    const side = c < 1 ? smooth(c) : 1 - smooth(c - 1);
    const within = c % 1;
    const dip = Math.max(0, 1 - Math.abs(within < 0.5 ? within : within - 1) / 0.16);
    const reach = smooth(dip);
    turret.current!.rotation.y = (side - 0.5) * 2 * sweep;
    const a = -0.35 - reach * 0.42;
    const b = 0.18 - reach * 0.2;
    lower.current!.rotation.z = a;
    upper.current!.rotation.z = b;
    tool.current!.rotation.z = -a - b;
  });

  return (
    <group position={position} rotation-y={rotation} scale={scale}>
      <Geo build={armBase} />
      <group ref={turret} position-y={0.52}>
        <Geo build={armTurret} />
        <group ref={lower} position={[0.1, 0.62, 0]}>
          <Geo build={armLower} />
          <group ref={upper} position-y={1.5}>
            <Geo build={armUpper} />
            <group ref={tool} position-x={1.42}>
              <Geo build={armTool} />
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

const smooth = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * c * (c * (c * 6 - 15) + 10);
};

/** Goods travelling along +x between two points, spaced evenly. */
export function ConveyorItems({
  prop,
  from,
  to,
  y,
  z = 0,
  gap = 1.6,
  speed = 0.45,
  scale = 1,
}: {
  prop: string;
  from: number;
  to: number;
  y: number;
  z?: number;
  gap?: number;
  speed?: number;
  scale?: number;
}) {
  const { quality } = useStage();
  const materials = useMaterials();
  const built = getProp(prop, quality === "high");
  const count = Math.floor((to - from) / gap);
  const refs = useRef<(InstancedMesh | null)[]>([]);
  const tmp = useMemo(() => ({ m: new Matrix4(), p: new Vector3(), q: new Quaternion(), s: new Vector3() }), []);

  useMachine((t) => {
    const span = count * gap;
    for (let i = 0; i < count; i++) {
      const d = (i * gap + t * speed) % span;
      // ease in and out of the ends so nothing pops
      const s = scale * Math.min(1, d / 0.35, (span - d) / 0.35);
      tmp.m.compose(tmp.p.set(from + d, y, z), tmp.q, tmp.s.setScalar(Math.max(0.001, s)));
      refs.current.forEach((mesh) => mesh?.setMatrixAt(i, tmp.m));
    }
    refs.current.forEach((mesh) => {
      if (mesh) mesh.instanceMatrix.needsUpdate = true;
    });
  });

  return built.meshes.map((m, i) => (
    <instancedMesh
      key={m.finish}
      ref={(el) => {
        refs.current[i] = el;
      }}
      args={[m.geometry, materials[m.finish], count]}
      castShadow
      receiveShadow
      frustumCulled={false}
      raycast={noRaycast}
    />
  ));
}

/** Slides its children up and down, dwelling at the bottom of the stroke. */
export function Stroke({ travel, period = 4, phase = 0, children }: { travel: number; period?: number; phase?: number; children: ReactNode }) {
  const ref = useRef<Group>(null);
  useMachine((t) => {
    const c = (t / period + phase) % 1;
    ref.current!.position.y = -travel * smooth(c < 0.35 ? c / 0.2 : 1 - (c - 0.45) / 0.35);
  });
  return <group ref={ref}>{children}</group>;
}

export function Spin({ axis = "y", speed = 1, position, children }: { axis?: "x" | "y" | "z"; speed?: number; position?: Vec3; children: ReactNode }) {
  const ref = useRef<Group>(null);
  useMachine((t) => {
    ref.current!.rotation[axis] = t * speed;
  });
  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  );
}

/** Slides its children back and forth along an axis. */
export function Shuttle({ axis, travel, period, phase = 0, children }: { axis: "x" | "z"; travel: number; period: number; phase?: number; children: ReactNode }) {
  const ref = useRef<Group>(null);
  useMachine((t) => {
    ref.current!.position[axis] = Math.sin((t / period + phase) * Math.PI * 2) * travel;
  });
  return <group ref={ref}>{children}</group>;
}

const loadedTruck: BuildFn = (b) => forklift(b, "pallet-cartons");
const sackTruck: BuildFn = (b) => forklift(b, "pallet-sacks");

/** A forklift running out and reversing back along +x. */
export function Forklift({ position, rotation = 0, travel = 4, period = 14, phase = 0, load = "cartons" }: { position: Vec3; rotation?: number; travel?: number; period?: number; phase?: number; load?: "cartons" | "sacks" }) {
  const ref = useRef<Group>(null);
  useMachine((t) => {
    const c = (t / period + phase) % 1;
    const k = c < 0.4 ? smooth(c / 0.4) : c < 0.5 ? 1 : c < 0.9 ? 1 - smooth((c - 0.5) / 0.4) : 0;
    ref.current!.position.x = k * travel;
  });
  return (
    <group position={position} rotation-y={rotation}>
      <group ref={ref}>
        <Geo build={load === "sacks" ? sackTruck : loadedTruck} />
      </group>
    </group>
  );
}
