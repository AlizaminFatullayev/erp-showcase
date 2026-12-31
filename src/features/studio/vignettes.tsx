"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import type { BuildFn } from "@/features/factory/core/builder";
import { createMaterialSet, createUniforms } from "@/features/factory/core/materials";
import { MaterialsCtx, StageCtx } from "@/features/factory/hooks/use-scope";
import { conveyor, controlCabinet, stackLight, storageRack, workbench } from "@/features/factory/objects/equipment";
import { Geo } from "@/features/factory/objects/geo";
import { StudioReflections } from "@/features/factory/scenes/factory-scene";
import { RenderEffects } from "@/features/factory/scenes/render-effects";
import { mntHoist } from "@/features/factory/scenes/support";
import { gearedMotor } from "@/features/machines/models/geared-motor";
import { hydraulicPress } from "@/features/machines/models/hydraulic-press";
import { bake } from "@/features/machines/scene/bake";

/** Product close-ups for the industry pages, built from the same kit as the factory. */
interface Vignette {
  build: BuildFn;
  camera: [number, number, number];
  target: [number, number, number];
  fov?: number;
}

const food: BuildFn = (b) => {
  conveyor(b, 9, { width: 1.1 });
  for (let i = 0; i < 17; i++) for (const z of [-0.2, 0.2]) b.inst("jar", -4.2 + i * 0.5 + (z > 0 ? 0.24 : 0), 0.87, z, 0, 1.25);
  for (const [x, r] of [[-3.1, 1.15], [-0.3, 1.15], [2.6, 1.15]] as const) {
    b.cyl("silver", r, 2.4, x, 1.2, -2.6);
    b.cyl("steel", 0.25, 0.7, x, 0.5, -2.6, { top: r });
    b.cyl("steel", r, 0.4, x, 3.6, -2.6, { top: 0.35 });
    b.torus("steelDark", r + 0.01, 0.04, x, 1.3, -2.6, "y");
    b.torus("steelDark", r + 0.01, 0.04, x, 3.5, -2.6, "y");
    b.box("cobalt", 0.45, 0.6, 0.45, x, 3.95, -2.6, { ch: 0.05 });
    b.bar("silver", 0.06, [x, 0.55, -2.6], [x, 0.55, -1.2], 10);
    b.bar("silver", 0.06, [x, 0.55, -1.2], [x, 2.0, -1.2], 10);
    b.cyl("steelDark", 0.2, 0.05, x + 0.6, 2.2, -1.62, { axis: "z" });
  }
  // filling head
  for (const x of [-1.1, 1.1]) b.box("steelDark", 0.12, 2.3, 0.12, x, 0, -0.85);
  b.box("housing", 2.5, 0.5, 0.7, 0, 1.75, -0.45, { ch: 0.05 });
  for (let i = 0; i < 6; i++) b.cyl("silver", 0.045, 0.34, -0.85 + i * 0.34, 1.42, -0.18, { seg: 10 });
  b.box("screen", 0.5, 0.26, 0.02, 0.7, 1.86, -0.09);
  b.box("iceLight", 0.2, 0.04, 0.02, 0.62, 2.0, -0.075);
};
const furniture: BuildFn = (b) => {
  for (let s = 0; s < 2; s++) for (let i = 0; i < 16; i++) b.box(i % 4 === 3 ? "cartonLight" : "wood", 2.5, 0.055, 1.25, -2.5, 0.2 + i * 0.06, -1.6 + s * 1.5, { ry: (i % 3) * 0.006 });
  for (let s = 0; s < 2; s++) for (const x of [-3.4, -1.6]) b.box("woodDark", 0.12, 0.2, 1.25, x, 0, -1.6 + s * 1.5);
  // cabinet carcass
  b.at(0.7, 0, -0.9, -0.12, () => {
    for (const x of [-0.8, 0, 0.8]) b.box("wood", 0.05, 2.2, 0.62, x, 0.1, 0);
    for (const y of [0.1, 0.75, 1.4, 2.27]) b.box("cartonLight", 1.65, 0.05, 0.62, 0, y, 0);
    b.box("woodDark", 1.6, 2.2, 0.02, 0, 0.1, -0.31);
    b.box("wood", 0.76, 0.6, 0.04, 0.41, 0.15, 0.33);
    b.box("wood", 0.76, 0.6, 0.04, 0.41, 0.78, 0.33);
    for (const y of [0.62, 1.25]) b.box("steelDark", 0.25, 0.02, 0.03, 0.41, y, 0.37);
    b.at(-0.8, 0, 0.32, -1.05, () => b.box("wood", 0.78, 2.15, 0.04, 0.39, 0.12, 0));
  });
  // chair
  b.at(2.9, 0, 0.5, -0.6, () => {
    for (const x of [-0.24, 0.24]) {
      b.bar("wood", 0.028, [x, 0, 0.24], [x * 0.95, 0.46, 0.2], 8);
      b.bar("wood", 0.028, [x, 0, -0.26], [x * 0.9, 0.95, -0.27], 8);
    }
    b.box("clothGreen", 0.54, 0.08, 0.5, 0, 0.44, 0, { ch: 0.03 });
    b.box("wood", 0.5, 0.2, 0.03, 0, 0.72, -0.27, { rx: -0.08, ch: 0.01 });
  });
  b.at(1.1, 0, 1.35, 0, () => {
    workbench(b, 2.2);
    for (let i = 0; i < 4; i++) b.box("cartonLight", 0.6, 0.04, 0.4, -0.5, 0.9 + i * 0.045, 0);
    b.box("amber", 0.32, 0.16, 0.16, 0.45, 0.9, 0, { ch: 0.03, ry: 0.5 });
  });
};
const textile: BuildFn = (b) => {
  const colours = ["cloth", "clothBlue", "clothGreen", "housing", "brick"] as const;
  for (let l = 0; l < 4; l++) for (let i = 0; i < 5; i++) {
    const y = 0.5 + l * 0.72;
    b.cyl(colours[(l * 2 + i) % 5], 0.27, 1.7, -3 + i * 0.68, y, -1.8, { axis: "z", seg: 28 });
    b.cyl("carton", 0.07, 1.78, -3 + i * 0.68, y, -1.8, { axis: "z", seg: 14 });
  }
  for (const x of [-3.42, 0.14]) for (const z of [-2.5, -1.1]) b.box("steelDark", 0.08, 3.1, 0.08, x, 0, z);
  for (let l = 0; l < 4; l++) for (const z of [-2.5, -1.1]) b.box("steelDark", 3.6, 0.06, 0.06, -1.64, 0.17 + l * 0.72, z);
  // cutting table with a spread of fabric
  b.box("housing", 6.4, 0.1, 1.9, 0.9, 0.82, 1, { ch: 0.02 });
  for (const x of [-2, 0.9, 3.8]) for (const z of [0.3, 1.7]) b.box("graphite", 0.1, 0.82, 0.1, x, 0, z);
  for (let i = 0; i < 7; i++) b.box("clothBlue", 4.6, 0.018, 1.6, 0.5, 0.92 + i * 0.022, 1);
  for (const [x, z, w, d, r] of [[-1.2, 0.7, 0.8, 0.45, 0.1], [-0.2, 1.25, 0.9, 0.4, -0.15], [0.9, 0.7, 0.6, 0.6, 0.3], [1.8, 1.3, 0.9, 0.35, 0.05]] as const) b.box("white", w, 0.006, d, x, 1.078, z, { ry: r });
  b.at(2.9, 0, 1, 0, () => {
    b.box("steelDark", 0.18, 0.9, 2.1, 0, 0.95, 0, { ch: 0.03 });
    b.box("housing", 0.5, 0.35, 0.4, -0.1, 1.2, -0.2, { ch: 0.05 });
    b.box("iceLight", 0.02, 0.04, 0.2, -0.36, 1.36, -0.2);
  });
  b.at(4.6, 0, 1, 0, () => b.cyl("clothBlue", 0.36, 1.7, 0, 1.0, 0, { axis: "z", seg: 30 }).cyl("carton", 0.08, 1.9, 0, 1.0, 0, { axis: "z" }));
};
const metal: BuildFn = (b) => {
  for (let i = 0; i < 3; i++) b.inst("coil", -3.1 + i * 1.25, 0, 0.7, 0, 1.12);
  for (let i = 0; i < 2; i++) b.inst("coil", -2.45 + i * 1.25, 1.02, 0.7, 0, 1.12);
  b.at(1.7, 0, -1.5, 0, () => {
    bake(b, hydraulicPress.nodes, 1.2);
  });
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) {
    const x = 0.9 + r * 0.21 + i * 0.42;
    const y = 0.1 + r * 0.36;
    b.box("steelDark", 0.32, 0.03, 3.4, x, y, 1.9);
    b.box("steelDark", 0.32, 0.03, 3.4, x, y + 0.3, 1.9);
    b.box("steel", 0.03, 0.3, 3.4, x, y, 1.9);
  }
  for (const z of [0.7, 3]) b.box("woodDark", 2.4, 0.1, 0.12, 1.7, 0, z);
  controlCabinet(b, 4.1, -1.6);
};
const construction: BuildFn = (b) => {
  const pallet = (x: number, z: number, rows: number) =>
    b.at(x, 0, z, 0, () => {
      b.inst("pallet", 0, 0, 0, 0, [1.1, 1, 1.05]);
      for (let l = 0; l < rows; l++) for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) b.box("brick", 0.235, 0.115, 0.23, -0.49 + i * 0.245, 0.15 + l * 0.125, -0.37 + j * 0.245, { ch: 0.008 });
    });
  pallet(-2.3, 0.9, 8);
  pallet(-0.8, 1.0, 8);
  pallet(-2.3, -0.5, 9);
  pallet(-0.8, -0.5, 5);
  for (let i = 0; i < 3; i++) b.inst("pallet-sacks", 1 + i * 1.45, 0, i % 2 ? 0.5 : 0.8, 0, 1.12);
  for (let i = 0; i < 2; i++) b.inst("pallet-sacks", 1.7 + i * 1.45, 0, -0.9, 0, 1.12);
  for (let i = 0; i < 4; i++) {
    const x = -5 + i * 3.4;
    b.cyl("silver", 1.45, 6, x, 2.2, -5, { seg: 32 });
    b.cyl("steel", 0.3, 1.5, x, 0.7, -5, { top: 1.45, seg: 32 });
    for (let k = 0; k < 4; k++) b.torus("steelDark", 1.46, 0.035, x, 2.5 + k * 1.5, -5, "y");
    for (const dx of [-1.05, 1.05]) for (const dz of [-1.05, 1.05]) b.box("steelDark", 0.14, 2.6, 0.14, x + dx, 0, -5 + dz);
  }
};
const packaging: BuildFn = (b) => {
  // injection moulding machine
  b.box("graphite", 6.2, 0.75, 1.3, 0.3, 0, -1.4, { ch: 0.05 });
  b.box("housing", 2.6, 1.3, 1.35, -1.4, 0.75, -1.4, { ch: 0.06 });
  b.box("glass", 1.6, 0.75, 0.03, -1.4, 1.05, -0.71);
  b.box("cobalt", 0.35, 1.1, 1.1, 0.35, 0.8, -1.4, { ch: 0.04 });
  b.cyl("steelDark", 0.24, 1.7, 1.4, 1.35, -1.4, { axis: "x" });
  for (let i = 0; i < 4; i++) b.cyl("copper", 0.27, 0.2, 0.85 + i * 0.36, 1.35, -1.4, { axis: "x" });
  b.box("housing", 1.1, 0.9, 1, 2.75, 0.85, -1.4, { ch: 0.05 });
  b.cyl("steel", 0.12, 0.6, 2.0, 1.55, -1.4, { top: 0.55 });
  b.cyl("steel", 0.55, 0.45, 2.0, 2.15, -1.4);
  b.box("charcoal", 0.6, 0.6, 0.06, 0.2, 1.6, -0.66, { ch: 0.02 });
  b.box("screen", 0.52, 0.42, 0.02, 0.2, 1.73, -0.625);
  b.box("iceLight", 0.2, 0.04, 0.02, 0.1, 2.0, -0.61);
  stackLight(b, -2.4, 2.05, -1.2);
  // film rolls
  const rolls = [["film", 0.5], ["clothGreen", 0.42], ["white", 0.5], ["film", 0.36], ["ice", 0.3]] as const;
  rolls.forEach(([c, r], i) => {
    const x = -2.7 + i * 1.08;
    b.cyl(c, r, 0.85, x, r, 0.95, { axis: "z", seg: 36 });
    b.cyl("carton", 0.1, 0.9, x, r, 0.95, { axis: "z", seg: 18 });
  });
  // granulate container
  b.at(3.1, 0, 0.75, 0.2, () => {
    b.inst("pallet", 0, 0, 0);
    b.box("carton", 1.1, 0.95, 0.95, 0, 0.15, 0, { ch: 0.03 });
    b.box("clothGreen", 1.0, 0.05, 0.85, 0, 1.07, 0);
  });
};
const electronics: BuildFn = (b) => {
  // drawn at about ten times life size
  b.box("graphite", 9, 0.2, 5.4, 0, 0, 0, { ch: 0.06 });
  for (const z of [-2.2, 2.2]) b.box("steel", 9, 0.25, 0.2, 0, 0.2, z, { ch: 0.03 });
  const pcb = (x: number, seed: number) =>
    b.at(x, 0.36, 0, 0, () => {
      b.box("board", 3.7, 0.09, 3.5, 0, 0, 0);
      b.box("charcoal", 1.05, 0.14, 1.05, -0.5, 0.09, -0.3, { ch: 0.03 });
      for (let i = 0; i < 12; i++) for (const s of [-1, 1]) {
        b.box("silver", 0.035, 0.05, 0.13, -0.95 + i * 0.082, 0.09, -0.3 + s * 0.58);
        b.box("silver", 0.13, 0.05, 0.035, -0.5 + s * 0.58, 0.09, -0.75 + i * 0.082);
      }
      for (let i = 0; i < 4; i++) {
        b.cyl("steelDark", 0.17, 0.42, 1.25, 0.09, -1.25 + i * 0.45);
        b.cyl("silver", 0.165, 0.01, 1.25, 0.51, -1.25 + i * 0.45);
      }
      for (let i = 0; i < 26; i++) b.box(i % 3 ? "charcoal" : "cartonLight", 0.17, 0.07, 0.09, -1.55 + ((i * 7 + seed) % 13) * 0.24, 0.09, 0.65 + (i % 4) * 0.25);
      for (let i = 0; i < 3; i++) b.box("charcoal", 0.5, 0.11, 0.3, -1.2 + i * 0.75, 0.09, -1.4, { ch: 0.015 });
      b.box("housing", 0.4, 0.4, 1.4, 1.55, 0.09, 0.9, { ch: 0.03 });
      for (let i = 0; i < 9; i++) b.box("copper", 0.12, 0.005, 0.02, -1.6, 0.092, -1 + i * 0.14);
      b.box("iceLight", 0.09, 0.05, 0.06, 0.55, 0.09, -0.75);
    });
  pcb(-2.05, 1);
  pcb(2.05, 5);
  for (let i = 0; i < 4; i++)
    b.at(-3.3 + i * 2.2, 0, -4, 0, () => {
      b.cyl(i % 2 ? "white" : "clothBlue", 1.0, 0.09, 0, 1.15, -0.2, { axis: "z", seg: 40 });
      b.cyl("charcoal", 0.75, 0.3, 0, 1.15, 0, { axis: "z", seg: 36 });
      b.cyl(i % 2 ? "white" : "clothBlue", 1.0, 0.05, 0, 1.15, 0.2, { axis: "z", seg: 40 });
      b.cyl("graphite", 0.25, 0.5, 0, 1.15, 0.05, { axis: "z" });
    });
  // placement nozzle
  b.box("housing", 0.9, 1.2, 0.9, 1.4, 2.0, -0.1, { ch: 0.08 });
  for (let i = 0; i < 3; i++) b.cyl("silver", 0.07, 0.7, 1.12 + i * 0.28, 1.35, -0.1, { seg: 14 });
  b.box("steelDark", 9, 0.35, 0.5, 0, 2.7, -0.75, { ch: 0.05 });
};
const equipment: BuildFn = (b) => {
  bake(b, gearedMotor.nodes);
  b.at(-2.6, 0, -0.9, 0, () => mntHoist(b));
  b.at(0.4, 0, -3.3, 0, () => storageRack(b, { bays: 3, levels: 2, loads: ["pallet-low", "pallet-totes"], seed: 3 }));
  b.box("red", 1, 0.95, 0.6, 3.1, 0.12, -0.6, { ch: 0.03 });
  for (let i = 0; i < 5; i++) b.box("steel", 0.8, 0.02, 0.03, 3.1, 0.26 + i * 0.17, -0.29);
};

export const vignettes: Record<string, Vignette> = {
  "food-beverage": { build: food, camera: [3.4, 3.1, 6.6], target: [-0.2, 1.35, -0.8], fov: 36 },
  furniture: { build: furniture, camera: [3.6, 3.1, 7.6], target: [0.1, 0.8, -0.3], fov: 34 },
  textile: { build: textile, camera: [4.4, 3.6, 7.2], target: [0.2, 1.1, -0.2], fov: 38 },
  "metal-processing": { build: metal, camera: [-1.4, 3.3, 9.2], target: [0.4, 1.5, 0], fov: 37 },
  "construction-materials": { build: construction, camera: [2.6, 2.8, 7.6], target: [0.2, 1.5, -1], fov: 40 },
  packaging: { build: packaging, camera: [2.4, 2.9, 7.4], target: [0.2, 0.95, -0.4], fov: 35 },
  electronics: { build: electronics, camera: [3.8, 4.6, 6.8], target: [0.1, 0.9, -0.9], fov: 38 },
  "industrial-equipment": { build: equipment, camera: [2.3, 2.6, 6.2], target: [0.1, 1.35, -0.3], fov: 38 },
};

const floor: BuildFn = (b) => {
  b.box("concreteDark", 60, 0.1, 60, 0, -0.11, 0);
};

function Aim({ target }: { target: [number, number, number] }) {
  const { camera, invalidate } = useThree();
  useEffect(() => {
    camera.lookAt(...target);
    invalidate();
  }, [camera, invalidate, target]);
  return null;
}

export function VignetteStage({ id }: { id: string }) {
  const v = vignettes[id];
  const materials = useMemo(() => createMaterialSet(createUniforms()), []);
  const stage = useMemo(() => ({ quality: "high" as const, reducedMotion: true }), []);
  return (
    <Canvas frameloop="demand" shadows dpr={1} camera={{ position: v.camera, fov: v.fov ?? 34 }}>
      <color attach="background" args={["#0c0e0f"]} />
      <fog attach="fog" args={["#0c0e0f", 9, 24]} />
      <StageCtx value={stage}>
        <StudioReflections intensity={0.95} />
        <RenderEffects mirror={0} />
        <hemisphereLight args={["#c4dcf2", "#1b2229", 0.6]} />
        <spotLight position={[-6, 9, 6]} angle={0.62} penumbra={0.8} intensity={560} color="#fff0dc" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0003} shadow-normalBias={0.03} />
        <directionalLight position={[8, 5, -7]} intensity={2.4} color="#7fb8ee" />
        <MaterialsCtx value={materials}>
          <Geo build={floor} />
          <Geo build={v.build} />
        </MaterialsCtx>
        <Aim target={v.target} />
      </StageCtx>
    </Canvas>
  );
}
