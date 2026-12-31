"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { Built } from "@/features/factory/core/builder";
import { noRaycast } from "@/features/factory/objects/geo";
import type { HoloMaterials } from "@/three/materials/hologram";

/** The same geometry again, drawn as light: silhouettes, raster and every hard edge. */
export function HoloMeshes({ built, materials }: { built: Built; materials: HoloMaterials }) {
  const edges = useMemo(() => built.meshes.filter((m) => m.finish !== "emit").map((m) => new THREE.EdgesGeometry(m.geometry, 34)), [built]);
  useEffect(() => () => edges.forEach((g) => g.dispose()), [edges]);
  return (
    <>
      {built.meshes.map((m) => (
        <mesh key={m.finish} geometry={m.geometry} material={materials.faces} raycast={noRaycast} renderOrder={3} />
      ))}
      {edges.map((g, i) => (
        <lineSegments key={i} geometry={g} material={materials.lines} raycast={noRaycast} renderOrder={4} />
      ))}
    </>
  );
}
