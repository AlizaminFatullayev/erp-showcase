"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { BuildFn } from "../core/builder";
import { useFactoryStore } from "@/store/factory-store";
import { building } from "../data/zones";
import { MaterialsCtx, useScope, useStage } from "../hooks/use-scope";
import { truck } from "../objects/equipment";
import { Geo, noRaycast } from "../objects/geo";
import { stageMotion } from "../core/clock";

const { minX, maxX, minZ, maxZ, height: H } = building;
const W = maxX - minX;
const D = maxZ - minZ;

/** Slab, walkways and floor markings between the zones. */
export function FactoryFloor() {
  const ref = useRef<THREE.Group>(null);
  const materials = useScope(ref, null);
  return (
    <group ref={ref}>
      <MaterialsCtx value={materials}>
        <Geo build={floorBuild} />
      </MaterialsCtx>
    </group>
  );
}

const floorBuild: BuildFn = (b) => {
  b.box("concrete", W + 1.2, 0.6, D + 1.2, 0, -0.64, 0);
  // saw-cut joints
  for (let x = minX + 6; x < maxX; x += 6) b.box("concreteDark", 0.04, 0.01, D, x, -0.038, 0);
  for (let z = minZ + 5.5; z < maxZ; z += 5.5) b.box("concreteDark", W, 0.01, 0.04, 0, -0.038, z);
  // main aisles
  const aisle = (w: number, d: number, x: number, z: number) => {
    const along = w > d;
    b.box("line", along ? w : 0.08, 0.01, along ? 0.08 : d, along ? x : x - w / 2, -0.034, along ? z - d / 2 : z);
    b.box("line", along ? w : 0.08, 0.01, along ? 0.08 : d, along ? x : x + w / 2, -0.034, along ? z + d / 2 : z);
  };
  aisle(56, 1.6, 9, -8.95);
  aisle(1.3, 42, -17.25, 0);
  aisle(34, 1.6, 2, 9.4);
  // zebra crossing
  for (let i = 0; i < 7; i++) b.box("line", 0.4, 0.01, 1.5, -15 + i * 0.75, -0.034, 9.4);
};

/** Columns, rear walls, services: the parts of the shell that stay in place. */
export function FactoryBuilding() {
  const ref = useRef<THREE.Group>(null);
  const materials = useScope(ref, null);
  return (
    <group ref={ref}>
      <MaterialsCtx value={materials}>
        <Geo build={shellBuild} />
        <Geo build={yardBuild} />
      </MaterialsCtx>
    </group>
  );
}

const bays = 6;
const bayW = W / bays;

const shellBuild: BuildFn = (b) => {
  // frame
  for (let i = 0; i <= bays; i++) {
    b.inst("column", minX + i * bayW, 0, minZ, 0, [1.25, H, 1.25]);
    if (i === 0 || i === bays) for (const z of [-7.3, 7.3]) b.inst("column", minX + i * bayW, 0, z, Math.PI / 2, [1.25, i === 0 ? H : 1.1, 1.25]);
    b.inst("column", minX + i * bayW, 0, maxZ, 0, [1.25, 1.1, 1.25]);
  }
  // rear wall: low masonry, clerestory glazing, cladding
  const wall = (len: number) => {
    b.box("concreteDark", len, 1.3, 0.3, 0, 0, -0.25);
    b.box("wall", len, 2.6, 0.16, 0, 1.3, -0.25);
    b.box("glass", len, 2.4, 0.05, 0, 3.9, -0.25);
    b.box("wall", len, 2.7, 0.16, 0, 6.3, -0.25);
    for (let x = -len / 2; x <= len / 2; x += 1.5) b.box("steelDark", 0.06, 2.4, 0.1, x, 3.9, -0.22);
    b.box("steelDark", len, 0.08, 0.12, 0, 5.05, -0.22);
    for (let x = -len / 2 + 0.3; x < len / 2; x += b.detail ? 0.6 : 1.8) {
      b.box("graphite", 0.05, 2.6, 0.04, x, 1.3, -0.15);
      b.box("graphite", 0.05, 2.7, 0.04, x, 6.3, -0.15);
    }
    b.box("steelDark", len, 0.22, 0.4, 0, H, -0.2);
  };
  b.at(0, 0, minZ, 0, () => wall(W));
  b.at(minX, 0, 0, Math.PI / 2, () => wall(D));
  // cut parapets towards the viewer
  b.box("concreteDark", W, 0.9, 0.24, 0, -0.04, maxZ + 0.2);
  b.box("steelDark", W, 0.06, 0.32, 0, 0.86, maxZ + 0.2);
  b.box("concreteDark", 0.24, 0.9, D, maxX + 0.2, -0.04, 0);
  b.box("steelDark", 0.32, 0.06, D, maxX + 0.2, 0.86, 0);
  // services along the rear walls
  b.cyl("steel", 0.42, W - 4, 0, 7.6, minZ + 0.8, { axis: "x" });
  for (let i = 0; i < 9; i++) {
    b.cyl("steelDark", 0.45, 0.1, minX + 5 + i * 7.6, 7.6, minZ + 0.8, { axis: "x" });
    b.box("steel", 0.5, 0.5, 0.3, minX + 8 + i * 7.6, 6.8, minZ + 0.85);
  }
  b.cyl("steel", 0.42, D - 5, minX + 0.8, 7.6, 0, { axis: "z" });
  for (const [c, y, r] of [["steel", 6.1, 0.1], ["cobalt", 5.8, 0.08], ["amber", 5.55, 0.06]] as const) {
    b.cyl(c, r, W - 2, 0, y, minZ + 0.35, { axis: "x", seg: 8 });
    b.cyl(c, r, D - 2, minX + 0.35, y, 0, { axis: "z", seg: 8 });
  }
  b.box("steelDark", W - 3, 0.08, 0.4, 0, 5.2, minZ + 0.5);
  // tubes under the cable tray, broken at every column
  const tubes = (len: number, n: number) => {
    const s = len / n;
    for (let i = 0; i < n; i++) {
      const x = -len / 2 + (i + 0.5) * s;
      b.box("graphite", s - 1.6, 0.12, 0.2, x, 4.98, 0.62);
      b.box("lamp", s - 1.8, 0.05, 0.1, x, 4.93, 0.64);
    }
  };
  b.at(0, 0, minZ, 0, () => tubes(W - 2, bays * 2));
  b.at(minX, 0, 0, Math.PI / 2, () => tubes(D - 2, 6));
  // process pipework: polished headers with drops to floor level
  for (const [y, r, dz] of [[6.75, 0.19, 0.5], [6.25, 0.14, 0.55]] as const) {
    for (let i = 0; i < bays; i++) {
      const x = minX + i * bayW;
      b.pipe("silver", r, [[x + 0.4, y, minZ + dz], [x + bayW - 0.4, y, minZ + dz]], { flange: "steel" });
    }
  }
};

const yardBuild: BuildFn = (b) => {
  // silos beside the raw material store
  for (let i = 0; i < 3; i++) {
    const z = -17 + i * 4.6;
    b.cyl("silver", 1.9, 8.6, minX - 3.6, 2.2, z, { seg: 28 });
    b.cyl("steel", 0.35, 1.7, minX - 3.6, 0.6, z, { top: 1.9, seg: 28 });
    b.cyl("steel", 1.95, 1, minX - 3.6, 10.8, z, { top: 0.4, seg: 28 });
    for (let k = 0; k < 4; k++) b.torus("steelDark", 1.92, 0.04, minX - 3.6, 3 + k * 2.2, z, "y");
    for (const [x, dz] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) b.box("steelDark", 0.16, 3, 0.16, minX - 3.6 + x, 0, z + dz);
  }
  b.box("steelDark", 0.7, 0.08, 13, minX - 3.6, 11.9, -12.4);
  // trucks on the docks
  b.at(-32.2, 0, maxZ + 0.7, 0, () => truck(b));
  b.at(28, 0, maxZ + 0.7, 0, () => truck(b));
  // lane markings
  for (const x of [-34.2, -30.2, -24.8, 21.6, 25.8, 30.2, 34.4]) b.box("line", 0.1, 0.01, 12, x, -0.52, maxZ + 7.2);
  for (let i = 0; i < 12; i++) b.box("line", 2.4, 0.01, 0.12, -33 + i * 6, -0.52, maxZ + 16.5);
  for (const x of [-20, 0, 17]) {
    b.cyl("steelDark", 0.09, 6.5, x, -0.5, maxZ + 5, { seg: 8 });
    b.box("steelDark", 0.12, 0.1, 1.5, x, 6, maxZ + 4.4);
    b.box("lamp", 0.3, 0.05, 0.7, x, 5.95, maxZ + 3.9);
  }
};

/** Roof truss over the rear bays only, so nothing crosses the view of the machines. */
const TRUSS = 17;
const truss = (b: Parameters<BuildFn>[0]) => {
  const mid = minZ + TRUSS / 2;
  b.box("steelDark", 0.18, 0.16, TRUSS, 0, 0, mid);
  b.box("steelDark", 0.18, 0.16, TRUSS, 0, 1.5, mid);
  const n = 6;
  const s = TRUSS / n;
  for (let i = 0; i < n; i++) {
    const z = minZ + i * s;
    b.bar("steelDark", 0.06, [0, i % 2 ? 1.55 : 0.1, z], [0, i % 2 ? 0.1 : 1.55, z + s], 5);
    b.box("steelDark", 0.08, 1.4, 0.08, 0, 0.1, z);
  }
};

const roofBuild: BuildFn = (b) => {
  for (let i = 0; i <= bays; i += 2) b.at(minX + i * bayW, H + 0.2, 0, 0, () => truss(b));
  for (const z of [-20, -13, -5.2]) b.box("steelDark", W, 0.16, 0.12, 0, H + 1.85, z);
  // roof deck is cut back to the rear bays
  const cut = 9.5;
  for (let i = 0; i < bays; i++) {
    const x = minX + (i + 0.5) * bayW;
    b.box("graphite", bayW - 0.5, 0.14, cut * 0.42, x, H + 2.05, minZ + cut * 0.21, { ch: 0.02 });
    b.box("glass", bayW - 0.5, 0.06, cut * 0.2, x, H + 2.08, minZ + cut * 0.53);
    b.box("graphite", bayW - 0.5, 0.14, cut * 0.34, x, H + 2.05, minZ + cut * 0.81, { ch: 0.02 });
    b.box("housingDark", 1.8, 0.9, 1.5, x + 2, H + 2.2, minZ + 2, { ch: 0.06 });
    b.cyl("steelDark", 0.5, 0.12, x + 2, H + 3.1, minZ + 2);
  }
  // high-bay lamps
  for (let i = 0; i < bays; i++)
    for (const z of [-14, -6]) {
      const x = minX + (i + 0.5) * bayW;
      b.bar("steelDark", 0.02, [x, H - 0.4, z], [x, H + 1.8, z], 4);
      b.cyl("graphite", 0.5, 0.3, x, H - 0.75, z, { top: 0.18 });
      b.cyl("lamp", 0.42, 0.03, x, H - 0.79, z);
    }
};

/** Trusses and cut-back deck. Lifts away as the visitor scrolls from the hero into the plant. */
export function FactoryRoof() {
  const outer = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const materials = useScope(inner, null);
  const last = useRef(-1);

  useFrame(() => {
    const k = stageMotion.roof;
    if (k === last.current || !outer.current) return;
    last.current = k;
    outer.current.position.y = k * k * 16;
    outer.current.visible = k < 0.98;
  });

  return (
    <group ref={outer}>
      <group ref={inner}>
        <MaterialsCtx value={materials}>
          <Geo build={roofBuild} shadows={false} />
        </MaterialsCtx>
      </group>
    </group>
  );
}

/** Yard surface that falls off into the page background. */
export function Ground() {
  const { quality } = useStage();
  const geometry = useMemo(() => {
    const g = new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2);
    return g;
  }, []);
  const material = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: "#131718", roughness: 0.95, transparent: true });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vG;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvG = position.xz;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vG;")
        .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.a *= smoothstep(1.0, 0.42, length(vG));");
    };
    return m;
  }, []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  const inspecting = useFactoryStore((s) => s.inspecting);
  return (
    <mesh visible={!inspecting} geometry={geometry} material={material} position-y={-0.56} scale={[88, 1, 74]} receiveShadow={quality === "high"} raycast={noRaycast} renderOrder={-1} />
  );
}

/** Keeps `invalidate` reachable from scroll handlers that live outside the canvas. */
export function ExposeInvalidate() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    stageMotion.invalidate = invalidate;
    return () => {
      stageMotion.invalidate = () => {};
    };
  }, [invalidate]);
  return null;
}
