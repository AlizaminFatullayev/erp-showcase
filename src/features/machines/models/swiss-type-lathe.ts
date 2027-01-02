import type { BuildFn } from "@/features/factory/core/builder";
import type { MachineModel } from "../types";
import { cabinet, casting, chuckX, doors, hood, lampBar, motorX, tank } from "./common";
import { ballScrew, bearing, rails, servo, track } from "./kit";

/* The bar moves, the tools stay beside the guide bushing, so long thin parts never bend.
   Cycle: 0 feed and turn, 7 cross-drill, 11 hand over to the second spindle, 14 part off, 16 finish the back, 20 repeat. */
const Y = 1.28;
const Z = 0.2;
const bedPlate: BuildFn = (b) => {
  b.box("housingDark", 2.5, 0.42, 0.9, 0, 0.5, -0.05, { ch: 0.03 });
  rails(b, "x", 0.95, [-0.72, 0.92, Z], 0.34);
  rails(b, "x", 0.8, [0.78, 0.92, Z], 0.34);
};
const headstock: BuildFn = (b) => {
  b.box("housing", 0.5, 0.42, 0.42, -0.72, Y - 0.22, Z, { ch: 0.04 });
  for (const x of [-0.16, 0.16]) for (const z of [-0.17, 0.17]) b.box("steel", 0.13, 0.08, 0.1, -0.72 + x, 0.95, Z + z, { ch: 0.008 });
};
const headInside: BuildFn = (b) => {
  for (const x of [-0.88, -0.6]) bearing(b, "x", 0.11, [x, Y, Z]);
  b.cyl("copper", 0.145, 0.16, -0.74, Y, Z, { axis: "x", seg: 30 });
};
const headShaft: BuildFn = (b) => {
  b.cyl("silver", 0.066, 0.62, -0.72, 0, 0, { axis: "x", seg: 24 });
  b.cyl("steelDark", 0.09, 0.07, -0.42, 0, 0, { axis: "x", seg: 24 });
  for (let i = 0; i < 3; i++) b.turn([-0.38, 0, 0], [(i * Math.PI * 2) / 3, 0, 0], () => b.box("steel", 0.05, 0.03, 0.045, 0, 0.028, 0, { ch: 0.004 }));
};
const barStock: BuildFn = (b) => b.cyl("silver", 0.026, 3.4, -1.55, 0, 0, { axis: "x", seg: 18 });
const bushing: BuildFn = (b) => {
  b.box("housingDark", 0.16, 0.86, 0.72, 0, 0.92, Z - 0.05, { ch: 0.02 });
  b.cyl("steel", 0.12, 0.05, 0.1, Y, Z, { axis: "x", seg: 30 });
  b.cyl("brass", 0.07, 0.07, 0.13, Y, Z, { axis: "x", seg: 24 });
  for (let i = 0; i < 6; i++) b.cyl("steelDark", 0.01, 0.012, 0.13, Y + Math.cos(i * 1.047) * 0.098, Z + Math.sin(i * 1.047) * 0.098, { axis: "x", seg: 6 });
};
const part: BuildFn = (b) => {
  b.cyl("silver", 0.02, 0.1, 0.2, 0, 0, { axis: "x", seg: 18 });
  b.cyl("silver", 0.014, 0.12, 0.31, 0, 0, { axis: "x", seg: 18 });
  b.cyl("silver", 0.02, 0.02, 0.38, 0, 0, { axis: "x", seg: 18 });
  for (let i = 0; i < 6; i++) b.torus("steel", 0.014, 0.0025, 0.29 + i * 0.01, 0, 0, "x");
};
/* Gang of tools behind the bushing; it slides in z and y. */
const gang: BuildFn = (b) => {
  b.box("steelDark", 0.18, 0.62, 0.1, 0.24, 1.18, Z - 0.42, { ch: 0.012 });
  for (let i = 0; i < 5; i++) {
    b.box("steel", 0.12, 0.05, 0.28, 0.22, 1.25 + i * 0.105, Z - 0.26, { ch: 0.006 });
    b.box("brass", 0.03, 0.016, 0.03, 0.19, 1.3 + i * 0.105, Z - 0.115, { ry: 0.6 });
  }
};
const liveTools: BuildFn = (b) => {
  b.box("housingDark", 0.24, 0.32, 0.18, 0.46, 1.42, Z - 0.42, { ch: 0.015 });
  b.cyl("cobalt", 0.065, 0.2, 0.46, 1.74, Z - 0.42, { seg: 22 });
  for (const [i, x] of [0.4, 0.52].entries()) {
    b.cyl("steel", 0.032, 0.12, x, 1.55 - i * 0.1, Z - 0.28, { axis: "z", seg: 18 });
    b.cyl("silver", 0.008, 0.12, x, 1.55 - i * 0.1, Z - 0.17, { axis: "z", seg: 10 });
  }
};
const slide: BuildFn = (b) => {
  b.box("housingDark", 0.62, 1.1, 0.12, 0.34, 0.92, -0.42, { ch: 0.02 });
  for (const x of [0.14, 0.54]) b.box("silver", 0.045, 0.95, 0.045, x, 1.0, -0.34, { ch: 0.006 });
  ballScrew(b, "y", 0.85, [0.34, 1.5, -0.33], { r: 0.022, nut: 0 });
  servo(b, "y", [0.34, 1.96, -0.33], { r: 0.07, len: 0.2 });
};
const sub: BuildFn = (b) => {
  b.box("housing", 0.5, 0.38, 0.4, 0.98, Y - 0.2, Z, { ch: 0.04 });
  b.box("housingDark", 0.46, 0.1, 0.42, 0.98, 0.96, Z, { ch: 0.02 });
};
const feeder: BuildFn = (b) => {
  b.box("housing", 2.1, 0.3, 0.34, -2.72, Y - 0.15, Z, { ch: 0.04 });
  for (const x of [-3.5, -2.0]) {
    b.box("housingDark", 0.14, 1.1, 0.24, x, 0.05, Z, { ch: 0.02 });
    b.box("graphite", 0.3, 0.05, 0.46, x, 0, Z, { ch: 0.01 });
  }
  b.box("cobalt", 2.11, 0.03, 0.345, -2.72, Y + 0.05, Z);
};
const feederInside: BuildFn = (b) => {
  for (let i = 0; i < 6; i++) b.torus("brass", 0.05, 0.014, -3.55 + i * 0.32, Y, Z, "x");
  for (let i = 0; i < 4; i++) b.cyl("silver", 0.026, 1.8, -2.72, Y - 0.08, Z - 0.09 + i * 0.056, { axis: "x", seg: 12 });
  servo(b, "x", [-3.62, Y + 0.02, Z - 0.08], { r: 0.05, len: 0.12, dir: 1 });
};
const spin = (t: number) => (t < 14.6 ? t * 24 : 0);
const feed = (t: number) => track(t, [[0, -0.16], [6.6, 0], [14.6, 0], [15.4, -0.16], [20, -0.16]]);
const tools = (t: number) => ({
  y: track(t, [[0, -0.02], [3, -0.02], [3.6, -0.125], [6.6, -0.125], [7.2, -0.3], [11, -0.3], [12.6, -0.44], [14.6, -0.44], [15.6, -0.02], [20, -0.02]]),
  z: track(t, [[0, -0.04], [0.8, 0.08], [2.8, 0.08], [3.2, 0], [3.8, 0.09], [6.4, 0.09], [6.8, -0.08], [7.6, 0.05], [8.6, 0.08], [9.4, 0.04], [10.4, 0.08], [11, -0.08], [12.8, 0], [14.4, 0.11], [15, -0.08], [20, -0.04]]),
});
const second = (t: number) => track(t, [[0, 0.28], [11, 0.28], [12.4, -0.24], [14.8, -0.24], [16, 0.28], [20, 0.28]]);

export const swissTypeLathe: MachineModel = {
  slug: "swiss-type-lathe",
  systems: ["feeder", "headstock", "bushing", "tools", "subspindle", "structure", "coolant", "control", "enclosure"],
  cycle: 20,
  steps: [{ at: 0, sys: "headstock" }, { at: 7, sys: "tools" }, { at: 11, sys: "subspindle" }, { at: 14.6, sys: "feeder" }],
  size: [5.7, 2.4, 1.9],
  centre: [-0.85, 1.12, 0],
  azimuth: -0.36,
  nodes: [
    { sys: "structure", build: casting(2.5, 0.46, 1.3) },
    { sys: "structure", build: bedPlate, offset: [0, 0.12, 0] },
    { sys: "headstock", inner: true, offset: [0, 0.2, 0.3], build: (b) => {
      ballScrew(b, "x", 0.85, [-0.72, 0.96, Z], { r: 0.022 });
      servo(b, "x", [-1.16, 0.96, Z], { r: 0.06, len: 0.14, dir: -1 });
    } },
    { sys: "headstock", offset: [-0.35, 0.35, 0], move: (t) => ({ x: feed(t) }), children: [
      { sys: "headstock", build: headstock, shell: true, offset: [0, 0, 0.8] },
      { sys: "headstock", build: headInside, inner: true },
      { sys: "headstock", build: headShaft, at: [0, Y, Z], move: (t) => ({ rx: spin(t) }) },
      { sys: "feeder", build: barStock, at: [0, Y, Z], move: (t) => ({ rx: spin(t) }) },
    ] },
    { sys: "bushing", build: bushing, offset: [0, 0.35, 0] },
    { sys: "bushing", build: part, at: [0, Y, Z], offset: [0.2, 0.35, 0], move: (t) => ({ rx: spin(t), x: feed(t), s: t < 14.5 ? 1 : 0 }) },
    { sys: "tools", build: slide, offset: [0.2, 0.4, -0.7] },
    { sys: "tools", part: "turret", offset: [0.2, 0.6, -0.3], move: tools, children: [{ sys: "tools", build: gang }, { sys: "tools", build: liveTools, offset: [0.2, 0.1, 0] }] },
    { sys: "subspindle", part: "carriage", offset: [0.6, 0.25, 0], move: (t) => ({ x: second(t) }), children: [
      { sys: "subspindle", build: sub, shell: true, offset: [0, 0, 0.8] },
      { sys: "subspindle", inner: true, build: (b) => motorX(b, 0.12, 0.28, [1.02, Y, Z]) },
      { sys: "subspindle", at: [0.7, Y, Z], rot: [0, Math.PI, 0], move: (t) => ({ rx: t > 11 ? -t * 24 : 0 }), build: (b) => chuckX(b, 0.09, 3, 0.2) },
      { sys: "subspindle", at: [0.36, Y, Z], build: part, move: (t) => ({ s: t >= 14.5 && t < 19 ? 1 : 0, rx: t * 24 }) },
    ] },
    { sys: "feeder", build: feeder, shell: true, offset: [-0.7, 0, 0.5] },
    { sys: "feeder", build: feederInside, inner: true, offset: [-0.7, 0, 0] },
    { sys: "coolant", build: tank(0, -0.98, 1.6, 0.4), inner: true, offset: [0, 0, -1] },
    { sys: "coolant", offset: [0, 0.4, 0.3], build: (b) => {
      for (const s of [-1, 1]) b.pipe("copper", 0.01, [[0.12, 1.72, Z + s * 0.12], [0.24, 1.7, Z + s * 0.12], [0.24, Y + 0.1, Z + s * 0.03]], { bend: 0.04 });
    } },
    { sys: "enclosure", build: lampBar(0.2, 2.1, 0.5, 1.2), offset: [0, 1.2, 0.4] },
    { sys: "enclosure", shell: true, offset: [0, 1.6, 0], build: hood({ of: "swiss-type-lathe", w: 2.75, h: 1.75, d: 1.5, open: [0.15, 0.95, 1.5, 0.95], skirt: 0.26 }) },
    { sys: "enclosure", shell: true, offset: [0, 0, 1.4], build: doors(0.15, 0.95, 1.5, 0.95, 0.77, 1, "swiss-type-lathe") },
    ...cabinet(1.72, 0, 0.62, 1.85, 1.2, [1, 0, 0], "swiss-type-lathe"),
  ],
};
