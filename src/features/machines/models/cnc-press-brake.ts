import type { BuildFn } from "@/features/factory/core/builder";
import type { MachineModel } from "../types";
import { stackLight } from "@/features/factory/objects/equipment";
import { cabinet, motorX } from "./common";
import { ballScrew, panel, rails, servo, track } from "./kit";

/* A long punch presses sheet into a V-shaped die. Depth sets the angle, the back gauge sets the length.
   Cycle: 0 set the gauge, 3 close, 5 bend, 9 open, 11 second bend, 18 remove, 21 repeat. */
const W = 3.2;
const DIE = 1.02;
const frames: BuildFn = (b) => {
  for (const s of [-1, 1]) {
    // throat behind the tools, as in a real C-frame
    b.box("housing", 0.09, 2.7, 0.62, s * (W / 2 - 0.02), 0.06, -0.72, { ch: 0.02 });
    b.box("housing", 0.09, 0.92, 0.9, s * (W / 2 - 0.02), 0.06, 0.0, { ch: 0.02 });
    b.box("housing", 0.09, 0.96, 0.9, s * (W / 2 - 0.02), 1.8, 0.0, { ch: 0.02 });
  }
  b.box("housingDark", W - 0.1, 0.24, 0.3, 0, 0.1, -0.8, { ch: 0.03 });
  b.box("housingDark", W - 0.1, 0.24, 0.3, 0, 2.46, -0.62, { ch: 0.03 });
};
const bed: BuildFn = (b) => {
  b.box("housing", W - 0.12, 0.78, 0.14, 0, 0.1, 0.06, { ch: 0.02 });
  b.box("cobalt", W - 0.11, 0.2, 0.15, 0, 0.14, 0.062, { ch: 0.012 });
  b.box("steel", W - 0.3, 0.05, 0.18, 0, 0.88, 0.06, { ch: 0.01 });
};
const crowning: BuildFn = (b) => {
  for (let i = 0; i < 13; i++) b.prism("brass", [[-0.1, 0], [0.1, 0], [0.1, 0.03], [-0.1, 0.012]], 0.1, -1.38 + i * 0.23, 0.895, 0.06);
  servo(b, "x", [-1.5, 0.8, 0.06], { r: 0.045, len: 0.1, dir: 1 });
};
const seg = (i: number, n: number) => -1.36 + ((i + 0.5) * 2.72) / n;
const lower: BuildFn = (b) => {
  const n = 7, w = 2.72 / n - 0.008;
  for (let i = 0; i < n; i++) b.turn([seg(i, n), 0.93, 0.06], [0, Math.PI / 2, 0], () => b.prism("steel", [[-0.055, 0], [0.055, 0], [0.055, 0.09], [0.034, 0.09], [0, 0.05], [-0.034, 0.09], [-0.055, 0.09]], w));
};
/* Ram: heights are those of the open press. */
const ram: BuildFn = (b) => {
  b.box("housing", W - 0.24, 0.86, 0.12, 0, 1.5, 0.06, { ch: 0.02 });
  b.box("cobalt", W - 0.23, 0.05, 0.125, 0, 2.2, 0.06);
};
const clamps: BuildFn = (b) => {
  b.box("steelDark", W - 0.4, 0.05, 0.13, 0, 1.45, 0.06, { ch: 0.008 });
  for (let i = 0; i < 14; i++) b.box("brass", 0.1, 0.06, 0.03, seg(i, 14), 1.44, 0.135, { ch: 0.006 });
};
const punches: BuildFn = (b) => {
  const n = 7, w = 2.72 / n - 0.008;
  for (let i = 0; i < n; i++) b.turn([seg(i, n), 1.23, 0.06], [0, Math.PI / 2, 0], () => b.prism("silver", [[0, 0], [0.012, 0.016], [0.034, 0.1], [0.034, 0.22], [-0.024, 0.22], [-0.024, 0.13], [-0.05, 0.09]], w));
};
const cylinders: BuildFn = (b) => {
  for (const s of [-1, 1]) {
    b.cyl("cobalt", 0.16, 0.52, s * 1.1, 2.52, 0.06, { seg: 34 });
    b.cyl("steelDark", 0.175, 0.05, s * 1.1, 2.5, 0.06, { seg: 34 });
    b.cyl("steelDark", 0.175, 0.05, s * 1.1, 3.02, 0.06, { seg: 34 });
    b.box("steelDark", 0.22, 0.2, 0.2, s * 1.1, 3.07, 0.06, { ch: 0.015 });
    b.cyl("brass", 0.03, 0.12, s * 1.1, 3.27, 0.06, { seg: 14 });
  }
  b.pipe("silver", 0.022, [[-1.0, 3.17, 0.06], [-0.4, 3.17, 0.06], [-0.4, 3.17, -0.4], [-0.2, 2.96, -0.5]], { flange: "steel" });
  b.pipe("silver", 0.022, [[1.0, 3.17, 0.06], [0.4, 3.17, 0.06], [0.4, 3.17, -0.4], [0.3, 2.96, -0.5]], { flange: "steel" });
};
const rods: BuildFn = (b) => { for (const s of [-1, 1]) b.cyl("silver", 0.085, 0.5, s * 1.1, 2.34, 0.06, { seg: 26 }); };
const pump: BuildFn = (b) => {
  b.box("slateDark", 1.3, 0.24, 0.42, 0, 2.72, -0.6, { ch: 0.03 });
  motorX(b, 0.12, 0.34, [-0.3, 3.08, -0.6]);
  b.cyl("steelDark", 0.09, 0.16, 0.0, 3.08, -0.6, { axis: "x", seg: 20 });
  b.cyl("white", 0.055, 0.18, 0.4, 2.96, -0.6, { seg: 18 });
};
const scales: BuildFn = (b) => {
  for (const s of [-1, 1]) {
    b.box("steelDark", 0.05, 1.0, 0.05, s * 1.44, 1.2, 0.22, { ch: 0.006 });
    b.box("silver", 0.02, 0.92, 0.012, s * 1.44, 1.24, 0.25);
  }
};
const gaugeRails: BuildFn = (b) => {
  for (const s of [-1, 1]) {
    rails(b, "z", 0.8, [s * 1.0, 0.84, -0.42], 0.12);
    ballScrew(b, "z", 0.74, [s * 1.0, 0.88, -0.42], { r: 0.018 });
  }
  servo(b, "z", [1.0, 0.88, -0.78], { r: 0.05, len: 0.12, dir: -1 });
  b.cyl("steel", 0.018, 2.0, 0, 0.88, -0.78, { axis: "x", seg: 14 });
};
const gauge: BuildFn = (b) => {
  b.box("steel", 2.3, 0.08, 0.07, 0, 0.93, -0.3, { ch: 0.01 });
  for (const x of [-0.5, 0.5]) {
    b.box("steelDark", 0.12, 0.13, 0.12, x, 1.0, -0.3, { ch: 0.012 });
    b.box("brass", 0.05, 0.035, 0.16, x, DIE + 0.004, -0.18, { ch: 0.006 });
  }
};
const supports: BuildFn = (b) => {
  for (const s of [-1, 1]) {
    b.box("housingDark", 0.09, 0.09, 0.62, s * 0.72, 0.9, 0.44, { ch: 0.015 });
    b.box("steel", 0.07, 0.014, 0.6, s * 0.72, 0.992, 0.44);
    b.bar("steelDark", 0.02, [s * 0.72, 0.9, 0.7], [s * 0.72, 0.5, 0.14]);
  }
};
const flap = (side: 1 | -1, len: number): BuildFn => (b) => b.box("silver", 1.5, 0.005, len, 0, 0, (side * len) / 2);
const lip: BuildFn = (b) => b.box("silver", 1.5, 0.09, 0.005, 0, 0.0, 0.42);
const guard: BuildFn = (b) => {
  for (const s of [-1, 1]) {
    b.box("steelDark", 0.05, 0.05, 0.3, s * 1.5, 1.3, 0.2, { ch: 0.008 });
    b.box("amber", 0.07, 0.16, 0.06, s * 1.5, 1.16, 0.32, { ch: 0.01 });
  }
};
const lightLine: BuildFn = (b) => b.bar("iceLight", 0.003, [-1.46, 1.21, 0.3], [1.46, 1.21, 0.3], 5);
const pedal: BuildFn = (b) => {
  b.box("amber", 0.34, 0.05, 0.26, 0, 0.0, 0, { ch: 0.012 });
  b.box("charcoal", 0.24, 0.03, 0.18, 0, 0.05, 0.01, { rx: 0.2 });
  b.pipe("rubber", 0.012, [[0, 0.04, -0.12], [0.1, 0.02, -0.4], [0.5, 0.02, -0.7]], { bend: 0.1 });
};
const pendant: BuildFn = (b) => {
  b.bar("steelDark", 0.03, [1.55, 2.5, 0.2], [1.9, 2.5, 0.6], 12);
  b.cyl("steelDark", 0.03, 0.62, 1.9, 1.9, 0.6, { seg: 14 });
  b.turn([1.9, 1.2, 0.66], [-0.08, -0.35, 0], () => panel(b, 0.46, 0.68));
  stackLight(b, 1.5, 2.76, -0.6);
};
const stroke = (t: number) => -track(t, [[0, 0], [3, 0], [4.6, 0.15], [5, 0.155], [7.4, 0.2], [8, 0.2], [9.4, 0], [12.4, 0], [13.6, 0.15], [15.8, 0.2], [16.4, 0.2], [17.6, 0], [21, 0]]);
/** How far the sheet is folded, from the depth of the punch. */
const fold = (t: number) => ((-stroke(t) - 0.155) / 0.045 > 0 ? Math.min(1, (-stroke(t) - 0.155) / 0.045) : 0) * 0.78;
const lifted = (t: number) => track(t, [[9.2, 0], [9.6, 0.02], [18, 0.02], [20.2, 0.02], [21, 0]]);
const pull = (t: number) => track(t, [[9.4, 0], [11.4, 0.16], [17.6, 0.16], [20, 1.0], [20.6, 1.0], [20.7, 0]]);

export const cncPressBrake: MachineModel = {
  slug: "cnc-press-brake",
  systems: ["ram", "tooling", "hydraulics", "backgauge", "crowning", "sheet", "safety", "structure", "control"],
  cycle: 21,
  steps: [{ at: 0, sys: "backgauge" }, { at: 3, sys: "ram" }, { at: 9, sys: "sheet" }, { at: 11.6, sys: "tooling" }],
  size: [5.0, 3.5, 2.6],
  centre: [0.35, 1.6, 0],
  azimuth: 0.4,
  nodes: [
    { sys: "structure", build: frames, shell: true, offset: [0, 0, -0.9] },
    { sys: "structure", build: bed, shell: true, offset: [0, 0, 0.5] },
    { sys: "crowning", build: crowning, inner: true, offset: [0, 0.1, 0.2] },
    { sys: "tooling", build: lower, offset: [0, 0.25, 0.2] },
    { sys: "ram", part: "ram", offset: [0, 0.6, 0.2], move: (t) => ({ y: stroke(t) }), children: [
      { sys: "ram", build: ram, shell: true, offset: [0, 0, 0.4] },
      { sys: "ram", build: rods },
      { sys: "tooling", build: clamps, offset: [0, -0.1, 0] },
      { sys: "tooling", build: punches, offset: [0, -0.25, 0] },
      { sys: "safety", build: guard, offset: [0, -0.1, 0.3] },
      { sys: "safety", build: lightLine, offset: [0, -0.1, 0.3] },
    ] },
    { sys: "ram", build: scales, inner: true, offset: [0, 0.3, 0.5] },
    { sys: "hydraulics", build: cylinders, offset: [0, 1.1, 0.2] },
    { sys: "hydraulics", build: pump, offset: [0, 1.1, -0.6] },
    { sys: "backgauge", build: gaugeRails, offset: [0, 0.1, -0.8] },
    { sys: "backgauge", build: gauge, offset: [0, 0.35, -0.6], move: (t) => ({ z: track(t, [[0, -0.16], [2, 0], [9.6, 0], [11, 0.06], [18, 0.06], [21, -0.16]]) }) },
    { sys: "sheet", at: [0, DIE + 0.003, 0.06], offset: [0, 0.5, 0.6], move: (t) => ({ z: pull(t), y: lifted(t) - 0.03 * fold(t) }), children: [
      { sys: "sheet", build: flap(1, 0.42), move: (t) => ({ rx: -fold(t) }), children: [{ sys: "sheet", build: lip, move: (t) => ({ s: t > 16.2 && t < 20.6 ? 1 : 0 }) }] },
      { sys: "sheet", build: flap(-1, 0.2), move: (t) => ({ rx: fold(t) }) },
    ] },
    { sys: "sheet", build: supports, offset: [0, 0.1, 0.8] },
    { sys: "safety", build: pedal, at: [0.3, 0, 1.0], offset: [0, 0, 0.6] },
    { sys: "control", build: pendant, offset: [0.7, 0, 0.4] },
    ...cabinet(2.15, -0.55, 0.62, 1.8, 0.7).slice(0, 2),
  ],
};
