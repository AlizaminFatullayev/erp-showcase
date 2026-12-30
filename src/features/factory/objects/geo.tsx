"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { InstancedMesh, Matrix4 } from "three";
import { Builder, type BuildFn } from "../core/builder";
import type { Finish } from "../core/palette";
import { useMaterials, useStage } from "../hooks/use-scope";
import { getProp, propBounds } from "./props";

/** Runs a build function once and owns the resulting geometry. */
export function useBuilt(build: BuildFn) {
  const { quality } = useStage();
  const detail = quality === "high";
  // Build functions are module-level or depend only on quality, so once is enough.
  const built = useMemo(() => {
    const b = new Builder(detail);
    build(b);
    return b.build(propBounds(detail));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail]);
  useEffect(() => () => built.meshes.forEach((m) => m.geometry.dispose()), [built]);
  return built;
}

export function Meshes({ built, shadows = true }: { built: ReturnType<typeof useBuilt>; shadows?: boolean }) {
  const materials = useMaterials();
  return (
    <>
      {built.meshes.map((m) => (
        <mesh
          key={m.finish}
          geometry={m.geometry}
          material={materials[m.finish]}
          castShadow={shadows && castsShadow(m.finish)}
          receiveShadow={m.finish !== "emit"}
          raycast={noRaycast}
          userData={finishTag[m.finish]}
        />
      ))}
      {built.instances.map((i) => (
        <PropInstances key={i.prop} prop={i.prop} matrices={i.matrices} shadows={shadows} />
      ))}
    </>
  );
}

export function Geo({ build, shadows }: { build: BuildFn; shadows?: boolean }) {
  return <Meshes built={useBuilt(build)} shadows={shadows} />;
}

function PropInstances({ prop, matrices, shadows }: { prop: string; matrices: Matrix4[]; shadows: boolean }) {
  const { quality } = useStage();
  const built = getProp(prop, quality === "high");
  return built.meshes.map((m) => (
    <Instances key={m.finish} geometry={m.geometry} finish={m.finish} matrices={matrices} shadows={shadows} />
  ));
}

function Instances({
  geometry,
  finish,
  matrices,
  shadows,
}: {
  geometry: ReturnType<typeof useBuilt>["meshes"][number]["geometry"];
  finish: Finish;
  matrices: Matrix4[];
  shadows: boolean;
}) {
  const ref = useRef<InstancedMesh>(null);
  const materials = useMaterials();
  useLayoutEffect(() => {
    const mesh = ref.current!;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [matrices]);
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, materials[finish], matrices.length]}
      castShadow={shadows && castsShadow(finish)}
      receiveShadow={finish !== "emit"}
      raycast={noRaycast}
      userData={finishTag[finish]}
    />
  );
}

/** Lets the overview find out which material a mesh belongs to when it merges a zone. */
const finishTag = Object.fromEntries((["paint", "gloss", "metal", "chrome", "glass", "emit"] as const).map((finish) => [finish, { finish }])) as Record<Finish, { finish: Finish }>;

export const castsShadow = (f: Finish) => f !== "glass" && f !== "emit";

/** Pointer events go to simple hit volumes, never to detailed geometry. */
export const noRaycast = () => null;
