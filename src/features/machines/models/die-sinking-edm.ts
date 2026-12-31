import type { BuildFn } from "@/features/factory/core/builder";
import type { MachineModel } from "../types";
import { cabinet, casting, feet } from "./common";
import { ballScrew, rails, servo, track } from "./kit";

/* A graphite electrode carries the shape of the cavity and sinks into hard steel spark by spark.
   Cycle: 0 raise the tank, 3 rough, 11 exchange the electrode, 14 finish, 21 lower the tank, 25 repeat. */
const Z = 0.3;
const column: BuildFn = (b) => {
  b.box("housing", 1.2, 2.3, 0.62, 0, 0.46, -0.78, { ch: 0.06 });
  b.box("cobalt", 1.21, 0.05, 0.63, 0, 2.2, -0.78, { ch: 0.01 });
};
const columnInside: BuildFn = (b) => {
  for (let i = 0; i < 4; i++) b.box("graphite", 0.94, 0.05, 0.5, 0, 0.7 + i * 0.5, -0.78);
  ballScrew(b, "z", 0.8, [0, 2.5, -0.4], { r: 0.03, nut: 0.1 });
  servo(b, "z", [0, 2.5, -0.86], { r: 0.08, len: 0.2, dir: -1 });
};
const headArm: BuildFn = (b) => {
  b.box("housing", 0.7, 0.62, 0.9, 0, 2.1, -0.08, { ch: 0.06 });
  b.box("housingDark", 0.5, 0.02, 0.6, 0, 2.72, -0.06, { ch: 0.005 });
};
/* Quill: the origin is the electrode chuck. */
const quillCover: BuildFn = (b) => b.box("housing", 0.3, 0.7, 0.3, 0, 0.14, 0, { ch: 0.03 });
const quill: BuildFn = (b) => {
  for (const s of [-1, 1]) b.box("silver", 0.04, 0.95, 0.045, s * 0.17, 0.2, -0.1, { ch: 0.005 });
  ballScrew(b, "y", 0.85, [0, 0.78, -0.02], { r: 0.028, nut: -0.2 });
  servo(b, "y", [0, 1.26, -0.02], { r: 0.085, len: 0.22 });
};
const chuck: BuildFn = (b) => {
  b.cyl("steel", 0.12, 0.09, 0, 0.05, 0, { seg: 32 });
  b.box("steelDark", 0.17, 0.05, 0.17, 0, 0, 0, { ch: 0.01 });
  b.cyl("brass", 0.03, 0.04, 0.13, 0.09, 0, { axis: "x", seg: 14 });
};
const electrode = (fine: boolean): BuildFn => (b) => {
  b.box("steel", 0.15, 0.04, 0.15, 0, -0.04, 0, { ch: 0.008 });
  b.box("graphite", 0.28, 0.1, 0.22, 0, -0.14, 0, { ch: 0.01 });
  b.box("graphite", 0.22, 0.12, 0.05, 0, -0.26, 0, { ch: 0.012 });
  for (const s of [-1, 1]) {
    b.box("graphite", 0.05, 0.12, 0.18, s * 0.08, -0.26, 0, { ch: 0.012 });
    if (fine) b.cyl("copper", 0.012, 0.03, s * 0.08, -0.28, 0.06, { seg: 12 });
  }
};
const block: BuildFn = (b) => {
  // four walls and a floor, so the cavity is really open
  const y = 1.0;
  b.box("silver", 0.62, 0.12, 0.5, 0, y, Z, { ch: 0.008 });
  for (const s of [-1, 1]) {
    b.box("silver", 0.17, 0.14, 0.5, s * 0.225, y + 0.12, Z, { ch: 0.008 });
    b.box("silver", 0.28, 0.14, 0.14, 0, y + 0.12, Z + s * 0.18, { ch: 0.008 });
  }
};
const table: BuildFn = (b) => {
  b.box("housingDark", 1.0, 0.3, 0.8, 0, 0.5, Z, { ch: 0.03 });
  b.box("steel", 0.96, 0.09, 0.72, 0, 0.82, Z, { ch: 0.012 });
  for (let i = 0; i < 4; i++) b.box("graphite", 0.96, 0.004, 0.018, 0, 0.91, Z - 0.24 + i * 0.16);
  b.box("steelDark", 0.72, 0.09, 0.56, 0, 0.912, Z, { ch: 0.01 });
};
const tub: BuildFn = (b) => {
  for (const s of [-1, 1]) b.box("glass", 0.02, 0.66, 1.1, s * 0.64, 0, 0);
  for (const s of [-1, 1]) b.box("glass", 1.28, 0.66, 0.02, 0, 0, s * 0.55);
  for (const y of [0, 0.64]) {
    for (const s of [-1, 1]) b.box("steelDark", 0.045, 0.04, 1.14, s * 0.64, y, 0);
    for (const s of [-1, 1]) b.box("steelDark", 1.32, 0.04, 0.045, 0, y, s * 0.55);
  }
};
const flush: BuildFn = (b) => {
  for (const s of [-1, 1]) b.pipe("copper", 0.012, [[s * 0.5, 0.95, Z + 0.4], [s * 0.5, 1.42, Z + 0.4], [s * 0.3, 1.42, Z + 0.22], [s * 0.2, 1.31, Z + 0.1]], { bend: 0.05 });
};
const changer: BuildFn = (b) => {
  b.cyl("steelDark", 0.05, 0.5, 0, 0.02, 0, { seg: 18 });
  b.cyl("housingDark", 0.36, 0.05, 0, 0, 0, { seg: 40 });
  for (let i = 0; i < 6; i++) b.turn([0, 0, 0], [0, (i * Math.PI) / 3, 0], () => b.turn([0.27, 0.0, 0], [0, 0, 0], () => {
    b.box("steel", 0.12, 0.03, 0.12, 0, -0.03, 0);
    b.box("graphite", 0.13 - (i % 3) * 0.025, 0.16, 0.1, 0, -0.19, 0, { ch: 0.008 });
    if (i % 2) b.cyl("copper", 0.03, 0.08, 0, -0.27, 0, { seg: 16 });
  }));
};
const spark: BuildFn = (b) => {
  for (let i = 0; i < 14; i++) b.ball("lampWarm", 0.006, -0.1 + ((i * 7) % 14) * 0.0155, 0.004 * (i % 3), -0.08 + ((i * 5) % 14) * 0.012);
};
const dielectric: BuildFn = (b) => {
  b.box("slateDark", 1.5, 0.66, 0.66, 0, 0.04, -1.55, { ch: 0.03 });
  for (const x of [-0.5, -0.12]) {
    b.cyl("white", 0.15, 0.46, x, 0.72, -1.55, { seg: 28 });
    b.cyl("steelDark", 0.16, 0.03, x, 1.18, -1.55, { seg: 28 });
  }
  b.cyl("cobalt", 0.1, 0.3, 0.42, 0.7, -1.55, { seg: 22 });
  b.pipe("silver", 0.024, [[0.42, 0.98, -1.55], [0.42, 1.2, -1.55], [0.76, 1.2, -1.3], [0.76, 0.6, -0.6], [0.6, 0.6, 0.2]], { flange: "steel" });
};
const NEAR = 1.6;
const sink = (t: number) => track(t, [[0, 0.3], [2.6, 0.18], [3.2, 0.04], [10.6, -0.08], [11, 0.34], [14, 0.34], [14.8, -0.05], [20.6, -0.09], [21.2, 0.34], [25, 0.3]]) + ((t > 3.4 && t < 10.4) || (t > 15 && t < 20.4) ? 0.022 * Math.max(0, Math.sin(t * 5)) ** 6 : 0);
const orbit = (t: number) => (t > 15 && t < 20.4 ? { x: 0.008 * Math.cos(t * 6), z: 0.008 * Math.sin(t * 6) } : { x: 0, z: 0 });
const burning = (t: number) => (t > 3.2 && t < 10.5) || (t > 14.9 && t < 20.5);

export const dieSinkingEdm: MachineModel = {
  slug: "die-sinking-edm",
  systems: ["electrode", "quill", "workpiece", "tank", "changer", "dielectric", "structure", "control"],
  cycle: 25,
  steps: [{ at: 0, sys: "tank" }, { at: 3, sys: "electrode" }, { at: 11, sys: "changer" }, { at: 14, sys: "quill" }],
  size: [3.5, 3.2, 2.9],
  centre: [0.25, 1.45, -0.2],
  nodes: [
    { sys: "structure", build: casting(1.7, 0.4, 1.9) },
    { sys: "structure", build: column, shell: true, offset: [0, 0, -1.1] },
    { sys: "structure", build: columnInside, inner: true, offset: [0, 0.2, -0.7] },
    { sys: "quill", build: headArm, shell: true, offset: [0, 0.8, 0] },
    { sys: "quill", part: "head", at: [0, NEAR, Z], offset: [0, 0.5, 0.2], move: (t) => ({ y: sink(t), ...orbit(t) }), children: [
      { sys: "quill", build: quillCover, shell: true, offset: [0, 0, 0.6] },
      { sys: "quill", build: quill, inner: true },
      { sys: "electrode", build: chuck, offset: [0, -0.1, 0] },
      { sys: "electrode", build: electrode(false), offset: [0, -0.3, 0], move: (t) => ({ s: t < 12.4 || t > 23.5 ? 1 : 0 }) },
      { sys: "electrode", build: electrode(true), offset: [0, -0.3, 0], move: (t) => ({ s: t < 12.4 || t > 23.5 ? 0 : 1 }) },
      { sys: "electrode", build: spark, at: [0, -0.27, 0], move: (t) => ({ s: burning(t) ? 0.7 + 0.5 * Math.abs(Math.sin(t * 41)) : 0, ry: Math.floor(t * 9) * 1.3 }) },
    ] },
    { sys: "workpiece", build: table, offset: [0, 0.05, 0.3] },
    { sys: "workpiece", build: block, offset: [0, 0.35, 0.3] },
    { sys: "tank", build: tub, shell: true, at: [0, 0.86, Z], offset: [0, 0, 1], move: (t) => ({ y: track(t, [[0, -0.6], [2.6, 0], [21.4, 0], [24.4, -0.6]]) }) },
    { sys: "tank", build: (b) => b.box("glass", 1.24, 0.5, 1.06, 0, 0, 0), at: [0, 0.88, Z], offset: [0, 0, 1], move: (t) => ({ s: t > 2.4 && t < 21.6 ? 1 : 0 }) },
    { sys: "dielectric", build: flush, offset: [0, 0.2, 0.4] },
    { sys: "changer", build: changer, at: [-0.78, 2.04, 0.12], offset: [-0.7, 0.2, 0.2], move: (t) => ({ ry: (Math.PI / 3) * track(t, [[11, 0], [12.4, 1], [22, 1], [23.6, 0]]) }) },
    { sys: "changer", inner: true, offset: [-0.7, 0.3, 0], build: (b) => {
      b.box("housingDark", 0.5, 0.12, 0.2, -0.6, 2.54, -0.1, { ch: 0.02 });
      servo(b, "y", [-0.78, 2.66, 0.12], { r: 0.06, len: 0.14 });
    } },
    { sys: "structure", inner: true, offset: [0, 0.2, -0.4], build: (b) => rails(b, "z", 0.8, [0, 2.06, -0.2], 0.4) },
    { sys: "dielectric", build: dielectric, offset: [0, 0, -1] },
    { sys: "control", build: (b) => feet(b, [1.3, 1.75], [-0.6, 0.4]) },
    ...cabinet(1.52, -0.1, 0.74, 2.0, 1.2),
  ],
};
