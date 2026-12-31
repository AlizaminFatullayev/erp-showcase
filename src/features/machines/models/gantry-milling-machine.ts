import type { BuildFn } from "@/features/factory/core/builder";
import type { MachineModel } from "../types";
import { cabinet, feet, headCasting, spindle, tank } from "./common";
import { ballScrew, rails, servo, toolHolder, track } from "./kit";
import { magazineDisc } from "./machining-centre";

/* A fixed portal over a travelling table, for moulds and frames too heavy to turn over.
   Cycle: 0 face the top, 8 change to a finishing cutter, 11 follow the cavity, 21 travel back, 24 repeat. */
const bed: BuildFn = (b) => {
  b.box("housingDark", 1.9, 0.42, 5.4, 0, 0.06, 0.1, { ch: 0.05 });
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.box("graphite", 0.02, 0.22, 0.36, s * 0.955, 0.15, -2.2 + i * 0.57);
  for (const s of [-1, 1]) b.box("steelDark", 0.24, 0.14, 5.0, s * 0.62, 0.48, 0.1, { ch: 0.02 });
  feet(b, [-0.8, 0.8], [-2.4, -0.8, 0.9, 2.5]);
};
const columns: BuildFn = (b) => {
  for (const s of [-1, 1]) {
    b.prism("housing", [[-0.62, 0], [0.5, 0], [0.32, 1.2], [0.32, 3.1], [-0.42, 3.1], [-0.42, 1.2]].map(([a, y]) => [a * 0.62, y]), 0.92, s * 1.58, 0.06, -0.45);
    b.box("cobalt", 0.5, 0.05, 0.935, s * 1.55, 2.2, -0.45, { ch: 0.01 });
  }
  b.box("housing", 3.6, 0.3, 0.7, 0, 3.16, -0.5, { ch: 0.05 });
};
const beam: BuildFn = (b) => {
  b.box("housingDark", 3.9, 0.66, 0.42, 0, 2.18, 0.22, { ch: 0.05 });
  for (let i = 0; i < 7; i++) b.box("graphite", 0.34, 0.2, 0.02, -1.5 + i * 0.5, 2.41, 0.435);
  for (const y of [2.24, 2.72]) b.box("silver", 3.6, 0.07, 0.07, 0, y, 0.46, { ch: 0.01 });
};
const beamDrive: BuildFn = (b) => {
  ballScrew(b, "x", 3.4, [0, 2.6, 0.5], { r: 0.036 });
  servo(b, "x", [1.74, 2.6, 0.5], { r: 0.11, len: 0.3 });
};
const saddle: BuildFn = (b) => {
  b.box("housingDark", 0.86, 0.8, 0.14, 0, 2.1, 0.6, { ch: 0.03 });
  for (const x of [-0.3, 0.3]) for (const y of [2.22, 2.7]) b.box("steel", 0.2, 0.12, 0.09, x, y, 0.5, { ch: 0.01 });
};
/* Ram: the origin is the spindle nose. */
const ramCover: BuildFn = (b) => {
  b.box("housing", 0.52, 1.35, 0.5, 0, 0.68, 0, { ch: 0.04 });
  b.box("cobalt", 0.525, 0.04, 0.505, 0, 1.7, 0);
};
const ramInside: BuildFn = (b) => {
  for (const x of [-0.21, 0.21]) b.box("silver", 0.05, 1.5, 0.05, x, 0.5, -0.28, { ch: 0.006 });
  ballScrew(b, "y", 1.3, [0, 1.5, -0.24], { r: 0.03 });
  servo(b, "y", [0, 2.18, -0.24], { r: 0.1, len: 0.3 });
  for (const s of [-1, 1]) b.cyl("steel", 0.045, 0.9, s * 0.18, 1.1, 0.08, { seg: 16 });
};
const table: BuildFn = (b) => {
  b.box("steelDark", 1.7, 0.12, 3.3, 0, 0.7, 0, { ch: 0.02 });
  for (let i = 0; i < 9; i++) b.box("steel", 0.17, 0.06, 3.3, -0.76 + i * 0.19, 0.82, 0, { ch: 0.006 });
  for (const s of [-1, 1]) for (const z of [-1.2, 0, 1.2]) b.box("steel", 0.18, 0.08, 0.26, s * 0.62, 0.62, z, { ch: 0.01 });
};
const mould: BuildFn = (b) => {
  b.box("steel", 1.24, 0.2, 1.7, 0, 0.88, 0, { ch: 0.02 });
  // cavity: a stepped frame around a domed core
  for (const s of [-1, 1]) {
    b.box("silver", 0.22, 0.26, 1.7, s * 0.51, 1.08, 0, { ch: 0.01 });
    b.box("silver", 0.8, 0.26, 0.24, 0, 1.08, s * 0.73, { ch: 0.01 });
    b.box("silver", 0.07, 0.14, 1.22, s * 0.365, 1.08, 0);
  }
  b.sphere("silver", 0.27, 0, 1.08, -0.18, 0.55);
  b.sphere("silver", 0.2, 0, 1.08, 0.3, 0.5);
  for (const s of [-1, 1]) for (const z of [-0.95, 0.95]) {
    b.box("steelDark", 0.09, 0.1, 0.24, s * 0.42, 0.98, z, { ch: 0.01 });
    b.cyl("steel", 0.025, 0.2, s * 0.42, 0.88, z * 1.06, { seg: 8 });
  }
};
const chips: BuildFn = (b) => {
  for (const s of [-1, 1]) {
    b.box("slateDark", 0.26, 0.2, 5.0, s * 1.12, 0.05, 0.1, { ch: 0.02 });
    for (let i = 0; i < 40; i++) b.cyl("steel", 0.07, 0.012, s * 1.12, 0.24, -2.3 + i * 0.122, { axis: "z", seg: 10 });
  }
};
const guard: BuildFn = (b) => {
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) b.box("steelDark", 0.05, 1.1, 0.05, s * 1.42, 0.06, 0.55 + i * 0.75);
    b.box("glass", 0.014, 0.66, 2.2, s * 1.42, 0.46, 1.67);
    b.box("housing", 0.03, 0.4, 2.25, s * 1.42, 0.06, 1.67);
    b.box("steelDark", 0.05, 0.05, 2.3, s * 1.42, 1.13, 1.67);
  }
};
const drop = (t: number) => track(t, [[0, 0.3], [0.8, 0], [7.4, 0], [8, 0.62], [11, 0.62], [11.8, -0.03], [20.4, -0.03], [21, 0.4], [24, 0.3]]) - (t > 12 && t < 20 ? 0.05 * (1 + Math.sin(t * 2.4)) : 0);
const across = (t: number) => (t < 8 ? 0.42 * Math.sin(t * 1.55) : t < 11 ? track(t, [[8, -0.05], [9, -0.6], [10, -0.6], [11, 0]]) : 0.2 * Math.sin((t - 11) * 1.4));
const along = (t: number) => track(t, [[0, 0.75], [8, -0.45], [11, 0.4], [20.6, -0.2], [23.6, 0.75]]);
const spin = (t: number) => (t < 7.6 || (t > 11.4 && t < 20.8) ? t * 22 : 0);

export const gantryMillingMachine: MachineModel = {
  slug: "gantry-milling-machine",
  systems: ["spindle", "ram", "crossbeam", "table", "toolchanger", "structure", "coolant", "control"],
  cycle: 24,
  steps: [{ at: 0, sys: "spindle" }, { at: 8, sys: "toolchanger" }, { at: 11, sys: "ram" }, { at: 21, sys: "table" }],
  size: [5.0, 3.7, 4.6],
  centre: [0.25, 1.7, 0.1],
  azimuth: 0.6,
  nodes: [
    { sys: "structure", build: bed },
    { sys: "structure", build: columns, shell: true, offset: [0, 0.4, -1.8] },
    { sys: "crossbeam", build: beam, offset: [0, 0.5, -0.5] },
    { sys: "crossbeam", build: beamDrive, inner: true, offset: [0, 0.75, -0.2] },
    { sys: "table", inner: true, offset: [0, 0.1, 0], build: (b) => {
      rails(b, "z", 4.9, [0, 0.6, 0.1], 1.24);
      ballScrew(b, "z", 4.6, [0, 0.6, 0.1], { r: 0.04 });
      servo(b, "z", [0, 0.6, 2.42], { r: 0.11, len: 0.3 });
    } },
    { sys: "table", part: "table", build: table, offset: [0, 0.35, 0], move: (t) => ({ z: along(t) }), children: [{ sys: "table", build: mould, offset: [0, 0.35, 0] }] },
    { sys: "crossbeam", part: "saddle", build: saddle, offset: [0, 0.7, 0.4], move: (t) => ({ x: across(t) }), children: [
      { sys: "ram", part: "head", at: [0, 1.56, 0.98], offset: [0, 0.1, 0.5], move: (t) => ({ y: drop(t) }), children: [
        { sys: "ram", build: ramCover, shell: true, offset: [0, 0, 0.9] },
        { sys: "ram", build: ramInside, inner: true, offset: [0, 0.3, 0] },
        { sys: "spindle", build: headCasting, shell: true, offset: [0, 0, 0.9] },
        ...spindle(spin),
        { sys: "spindle", build: (b) => toolHolder(b, "face"), move: (t) => ({ ry: spin(t), s: t < 9.5 || t > 22 ? 1 : 0 }), offset: [0, -0.3, 0] },
        { sys: "spindle", build: (b) => toolHolder(b, "mill", 0.2), move: (t) => ({ ry: spin(t), s: t < 9.5 || t > 22 ? 0 : 1 }), offset: [0, -0.3, 0] },
      ] },
    ] },
    { sys: "toolchanger", build: magazineDisc, at: [-2.15, 2.2, 0.75], rot: [0, 0, 0], offset: [-0.8, 0.2, 0], move: (t) => ({ rx: (Math.PI / 4) * track(t, [[8, 0], [9.5, 1], [21, 1], [23, 0]]) }) },
    { sys: "toolchanger", offset: [-0.9, 0, 0], build: (b) => {
      b.box("housingDark", 0.16, 2.3, 0.3, -2.36, 0.04, 0.75, { ch: 0.02 });
      b.box("graphite", 0.5, 0.05, 0.6, -2.3, 0, 0.75);
      servo(b, "x", [-2.42, 2.2, 0.75], { r: 0.07, len: 0.16, dir: -1 });
    } },
    { sys: "coolant", build: chips, offset: [0, 0, 0.6] },
    { sys: "coolant", build: tank(-1.9, -1.7, 1.1, 0.7), inner: true, offset: [-0.8, 0, -0.8] },
    { sys: "structure", build: guard, shell: true, offset: [0, 0, 1.2] },
    ...cabinet(2.35, 0.2, 0.75, 2.0, 1.3),
  ],
};
