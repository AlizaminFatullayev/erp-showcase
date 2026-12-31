import type { BuildFn } from "@/features/factory/core/builder";
import { controlCabinet, stackLight } from "@/features/factory/objects/equipment";
import type { MachineModel } from "../types";
import { panel, track } from "./kit";

/* Cycle: 0 fast approach, 1.6 pressing, 4 decompress and return, 6.4 unload and load, 9 repeat. */
const ram = (t: number) => track(t, [[0, 0], [1.6, -0.58], [3.2, -0.72], [4, -0.72], [6.2, 0], [9, 0]]);

const base: BuildFn = (b) => {
  b.box("graphite", 2.6, 0.35, 2, 0, 0, 0, { ch: 0.05 });
  for (const z of [-0.62, 0.62]) b.box("steelDark", 1.7, 0.5, 0.1, 0, 0.35, z, { ch: 0.02 });
  for (const x of [-0.8, 0.8]) b.box("steelDark", 0.1, 0.5, 1.3, x, 0.35, 0, { ch: 0.02 });
};
const bolster: BuildFn = (b) => {
  b.box("steel", 1.7, 0.09, 1.34, 0, 0.85, 0, { ch: 0.012 });
  for (const x of [-0.55, 0, 0.55]) b.box("charcoal", 0.035, 0.004, 1.3, x, 0.94, 0);
};
const columns: BuildFn = (b) => {
  for (const x of [-1.02, 1.02])
    for (const z of [-0.72, 0.72]) {
      b.cyl("silver", 0.11, 3.45, x, 0.35, z, { seg: 28 });
      b.cyl("steelDark", 0.19, 0.18, x, 0.35, z, { seg: 6 });
      b.cyl("steelDark", 0.19, 0.18, x, 2.67, z, { seg: 6 });
      b.cyl("steelDark", 0.19, 0.18, x, 3.62, z, { seg: 6 });
    }
};
const crown: BuildFn = (b) => {
  b.box("cobalt", 2.7, 0.75, 2.05, 0, 2.85, 0, { ch: 0.07 });
  b.box("amber", 2.72, 0.09, 0.02, 0, 2.9, 1.03);
  b.box("cobaltDark", 1.1, 0.12, 1.1, 0, 3.6, 0, { ch: 0.03 });
};
const barrel: BuildFn = (b) => {
  b.cyl("steelDark", 0.36, 1.05, 0, 2.86, 0, { seg: 36, open: true });
  b.cyl("steelDark", 0.42, 0.1, 0, 3.86, 0, { seg: 36 });
  b.cyl("steelDark", 0.42, 0.08, 0, 2.8, 0, { seg: 36, open: true });
  for (let i = 0; i < 12; i++) b.cyl("steel", 0.022, 0.05, Math.cos(i * 0.5236) * 0.38, 3.96, Math.sin(i * 0.5236) * 0.38, { seg: 6 });
};
const seals: BuildFn = (b) => {
  for (let i = 0; i < 4; i++) b.torus(i % 2 ? "rubber" : "brass", 0.25, 0.018, 0, 2.84 + i * 0.045, 0, "y");
};
const piston: BuildFn = (b) => {
  b.cyl("silver", 0.23, 1.3, 0, 2.36, 0, { seg: 36 });
  b.cyl("steel", 0.34, 0.16, 0, 3.6, 0, { seg: 36 });
  for (const y of [3.63, 3.7]) b.torus("brass", 0.34, 0.012, 0, y, 0, "y");
};
const slide: BuildFn = (b) => {
  b.box("steelDark", 1.72, 0.38, 1.3, 0, 2.05, 0, { ch: 0.04 });
  for (const x of [-1.02, 1.02]) for (const z of [-0.72, 0.72]) {
    b.cyl("brass", 0.15, 0.34, x, 2.07, z, { seg: 24, open: true });
    b.cyl("steelDark", 0.19, 0.3, x, 2.09, z, { seg: 24 });
    b.box("steelDark", 0.32, 0.22, 0.24, x * 0.84, 2.12, z * 0.88);
  }
  b.cyl("steel", 0.3, 0.06, 0, 2.42, 0, { seg: 32 });
};
const upperDie: BuildFn = (b) => {
  b.box("steel", 1.3, 0.09, 0.95, 0, 1.96, 0, { ch: 0.012 });
  b.box("silver", 0.86, 0.14, 0.56, 0, 1.82, 0, { ch: 0.03 });
  for (const x of [-0.56, 0.56]) for (const z of [-0.38, 0.38]) b.cyl("brass", 0.055, 0.16, x, 1.8, z, { seg: 18 });
};
const lowerDie: BuildFn = (b) => {
  b.box("steel", 1.3, 0.09, 0.95, 0, 0.94, 0, { ch: 0.012 });
  for (const z of [-0.33, 0.33]) b.box("steelDark", 0.94, 0.08, 0.08, 0, 1.03, z, { ch: 0.01 });
  for (const x of [-0.47, 0.47]) b.box("steelDark", 0.08, 0.08, 0.6, x, 1.03, 0, { ch: 0.01 });
  for (const x of [-0.56, 0.56]) for (const z of [-0.38, 0.38]) b.cyl("silver", 0.034, 0.72, x, 1.02, z, { seg: 18 });
};
const formedPart: BuildFn = (b) => {
  b.box("silver", 0.84, 0.02, 0.54, 0, 1.05, 0, { ch: 0.006 });
  for (const z of [-0.29, 0.29]) b.box("silver", 0.96, 0.016, 0.06, 0, 1.11, z);
};
const cushion: BuildFn = (b) => {
  b.cyl("cobalt", 0.2, 0.34, 0, 0.36, 0, { seg: 28 });
  b.box("steel", 0.9, 0.06, 0.6, 0, 0.74, 0, { ch: 0.01 });
  for (let i = 0; i < 6; i++) b.cyl("silver", 0.018, 0.2, -0.35 + (i % 3) * 0.35, 0.78, i < 3 ? -0.2 : 0.2, { seg: 10 });
};
const powerUnit: BuildFn = (b) => {
  // stands behind the frame, as on the shop floor
  b.box("slateDark", 1.9, 0.62, 0.66, 0, 0.08, -1.5, { ch: 0.03 });
  b.cyl("cobalt", 0.19, 0.56, -0.45, 0.94, -1.5, { axis: "x", seg: 26 });
  for (let i = 0; i < 16; i++) b.box("cobaltDark", 0.5, 0.03, 0.014, -0.45, 0.925 + Math.cos(i * 0.3927) * 0.195, -1.5 + Math.sin(i * 0.3927) * 0.195, { rx: i * 0.3927 });
  b.cyl("amber", 0.12, 0.16, -0.09, 0.94, -1.5, { axis: "x", seg: 20 });
  b.cyl("steelDark", 0.13, 0.24, 0.11, 0.94, -1.5, { axis: "x", seg: 20 });
  b.cyl("steel", 0.09, 0.3, 0.7, 0.7, -1.62, { seg: 20 });
  b.box("steelDark", 0.46, 0.22, 0.26, 0.55, 0.7, -1.32, { ch: 0.015 });
  for (let i = 0; i < 3; i++) b.cyl("brass", 0.04, 0.16, 0.4 + i * 0.15, 0.92, -1.32, { seg: 14 });
  // accumulators
  for (const x of [1.12, 1.4]) {
    b.cyl("cobalt", 0.11, 0.86, x, 0.3, -1.5, { seg: 24 });
    b.sphere("cobalt", 0.11, x, 1.16, -1.5);
    b.cyl("steel", 0.04, 0.12, x, 0.18, -1.5, { seg: 12 });
  }
  b.pipe("silver", 0.035, [[0.2, 0.94, -1.4], [0.55, 0.94, -1.2], [0.55, 4.18, -1.2], [0.12, 4.18, -1.2], [0.12, 4.18, 0], [0.12, 3.9, 0]], { flange: "steel" });
  b.pipe("silver", 0.028, [[0.4, 0.8, -1.2], [0.8, 0.8, -1.16], [0.8, 2.94, -1.16], [0.8, 2.94, -0.5], [0.3, 2.94, -0.25]], { flange: "steel" });
};
const curtain: BuildFn = (b) => {
  for (const x of [-1.32, 1.32]) {
    b.box("amber", 0.07, 1.5, 0.07, x, 0.9, 1.0, { ch: 0.01 });
    b.box("charcoal", 0.04, 1.4, 0.012, x, 0.95, 1.04);
  }
};
const beams: BuildFn = (b) => {
  for (let i = 0; i < 9; i++) b.bar("iceLight", 0.0025, [-1.28, 1.02 + i * 0.16, 1.0], [1.28, 1.02 + i * 0.16, 1.0], 4);
};
const control: BuildFn = (b) => {
  stackLight(b, 1.1, 3.6, 0.7);
  b.at(1.75, 0, 0.62, -0.35, () => {
    b.box("graphite", 0.32, 0.04, 0.32, 0, 0, 0);
    b.box("housingDark", 0.09, 1.05, 0.09, 0, 0.04, 0);
    b.turn([0, 1.05, 0.04], [-0.25, 0, 0], () => panel(b, 0.42, 0.5));
  });
  b.at(1.75, 0, -0.55, 0, () => controlCabinet(b, 0, 0, { w: 0.7, h: 1.8 }));
};

export const hydraulicPress: MachineModel = {
  slug: "hydraulic-press",
  systems: ["cylinder", "hydraulics", "slide", "tooling", "cushion", "structure", "guarding", "control"],
  cycle: 9,
  steps: [
    { at: 0, sys: "slide" },
    { at: 1.6, sys: "cylinder" },
    { at: 4, sys: "hydraulics" },
    { at: 6.2, sys: "tooling" },
  ],
  size: [3.9, 4.3, 3.0],
  centre: [0.1, 2.0, -0.2],
  nodes: [
    { sys: "structure", build: base, shell: true },
    { sys: "structure", build: columns, offset: [0, 0, 0] },
    { sys: "structure", build: crown, shell: true, offset: [0, 1.1, 0] },
    { sys: "tooling", build: bolster, offset: [0, 0.35, 0] },
    { sys: "cushion", build: cushion, inner: true, offset: [0, 0.02, 0], move: (t) => ({ y: track(t, [[1.6, 0], [3.2, -0.08], [4.2, -0.08], [6, 0]]) }) },
    { sys: "tooling", build: lowerDie, offset: [0, 0.5, 0] },
    { sys: "tooling", build: formedPart, offset: [0, 0.68, 0], move: (t) => ({ s: t > 1.8 && t < 7.4 ? 1 : 0.98, z: track(t, [[6.4, 0], [7.3, 1.6], [7.45, 1.6], [7.5, -0], [9, 0]]) * (t < 7.45 ? 1 : 0) }) },
    { sys: "cylinder", build: barrel, shell: true, offset: [0, 1.9, 0] },
    { sys: "cylinder", build: seals, inner: true, offset: [0, 1.75, 0] },
    { sys: "cylinder", part: "ram", build: piston, offset: [0, 0.95, 0], move: (t) => ({ y: ram(t) }) },
    { sys: "slide", part: "ram", build: slide, offset: [0, 0.7, 0], move: (t) => ({ y: ram(t) }) },
    { sys: "tooling", part: "ram", build: upperDie, offset: [0, 0.6, 0], move: (t) => ({ y: ram(t) }) },
    { sys: "hydraulics", build: powerUnit, offset: [0, 0, -1] },
    { sys: "guarding", build: curtain, offset: [0, 0, 0.7] },
    { sys: "guarding", build: beams, offset: [0, 0, 0.7] },
    { sys: "control", build: control, offset: [0.8, 0, 0] },
  ],
};
