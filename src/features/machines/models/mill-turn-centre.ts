import type { BuildFn } from "@/features/factory/core/builder";
import type { MachineModel } from "../types";
import { cabinet, casting, chuckX, doors, hood, lampBar, motorX, spindle, tank } from "./common";
import { ballScrew, bearing, rails, servo, toolHolder, track } from "./kit";
import { magazineDisc } from "./machining-centre";

/* Two spindles and a tilting milling head: a part goes in as bar and comes out finished.
   Cycle: 0 turn, 7 mill with the head upright, 13 drill at an angle, 17 pass to the second spindle, 24 repeat. */
const Y = 1.2;
const Z = 0.25;
const slantBed: BuildFn = (b) => {
  b.box("housingDark", 3.7, 0.3, 1.1, 0, 0.46, 0, { ch: 0.04 });
  b.box("housingDark", 3.7, 1.5, 0.36, 0, 0.7, -0.62, { ch: 0.04 });
  for (let i = 0; i < 6; i++) b.box("graphite", 0.4, 0.5, 0.02, -1.5 + i * 0.6, 1.0, -0.81);
  for (const y of [1.5, 2.06]) b.box("silver", 3.3, 0.06, 0.06, 0, y, -0.42, { ch: 0.008 });
  rails(b, "x", 1.5, [1.0, 0.76, Z], 0.4);
};
const drive: BuildFn = (b) => {
  ballScrew(b, "x", 3.1, [0, 1.8, -0.4], { r: 0.034 });
  servo(b, "x", [1.6, 1.8, -0.4], { r: 0.09, len: 0.24 });
};
const mainHead: BuildFn = (b) => {
  b.box("housing", 0.7, 0.66, 0.62, -1.42, Y - 0.34, Z, { ch: 0.06 });
  b.cyl("steel", 0.23, 0.06, -1.05, Y, Z, { axis: "x", seg: 36 });
};
const mainInside: BuildFn = (b) => {
  motorX(b, 0.2, 0.36, [-1.46, Y, Z]);
  for (const x of [-1.72, -1.16]) bearing(b, "x", 0.18, [x, Y, Z]);
};
const shaft: BuildFn = (b) => {
  b.cyl("silver", 0.12, 0.34, 0.15, 0, 0, { axis: "x", seg: 36 });
  b.cyl("silver", 0.16, 0.1, 0.36, 0, 0, { axis: "x", seg: 40 });
  b.cyl("silver", 0.085, 0.34, 0.58, 0, 0, { axis: "x", seg: 32 });
  b.cyl("steelDark", 0.075, 0.02, 0.43, 0, 0, { axis: "x", seg: 24 });
  for (let i = 0; i < 6; i++) b.turn([0, 0, 0], [(i * Math.PI) / 3, 0, 0], () => {
    b.cyl("charcoal", 0.016, 0.004, 0.411, 0.125, 0, { axis: "x", seg: 14 });
    if (i % 2 === 0) b.box("steelDark", 0.18, 0.004, 0.035, 0.6, 0.083, 0);
  });
};
const subHead: BuildFn = (b) => {
  b.box("housing", 0.6, 0.6, 0.56, 1.5, Y - 0.3, Z, { ch: 0.05 });
  b.box("housingDark", 0.62, 0.12, 0.6, 1.5, 0.8, Z, { ch: 0.02 });
};
/* Milling head: the origin is the tilt axis. */
const saddle: BuildFn = (b) => {
  b.box("housingDark", 0.62, 0.86, 0.14, 0, 1.38, -0.33, { ch: 0.03 });
  for (const x of [-0.22, 0.22]) b.box("silver", 0.05, 1.05, 0.05, x, 1.38, -0.24, { ch: 0.006 });
  ballScrew(b, "y", 0.95, [0, 1.95, -0.23], { r: 0.026 });
  servo(b, "y", [0, 2.46, -0.23], { r: 0.08, len: 0.2 });
};
const arm: BuildFn = (b) => {
  b.box("housing", 0.5, 0.56, 0.34, 0, -0.28, -0.26, { ch: 0.05 });
  b.cyl("steel", 0.22, 0.06, 0, 0, -0.08, { axis: "z", seg: 36 });
};
const tiltGear: BuildFn = (b) => {
  b.cyl("brass", 0.17, 0.05, 0, 0, -0.2, { axis: "z", seg: 36 });
  bearing(b, "z", 0.2, [0, 0, -0.12]);
};
const nose: BuildFn = (b) => {
  b.box("housing", 0.3, 0.6, 0.32, 0, -0.2, 0.1, { ch: 0.05 });
  b.cyl("housing", 0.15, 0.08, 0, 0.4, 0.1, { seg: 28 });
};
const lower: BuildFn = (b) => {
  b.box("housingDark", 0.36, 0.24, 0.34, 0.2, 0.8, Z + 0.24, { ch: 0.03 });
  b.cyl("steel", 0.17, 0.12, 0, 0.94, Z + 0.3, { axis: "x", seg: 10 });
  for (let i = 0; i < 10; i++) b.turn([0, 0.94, Z + 0.3], [(i / 10) * Math.PI * 2, 0, 0], () => {
    b.box("steelDark", 0.06, 0.08, 0.04, 0, 0.16, 0, { ch: 0.004 });
    b.box("brass", 0.03, 0.02, 0.025, -0.02, 0.24, 0);
  });
};
const spin = (t: number) => (t < 7 ? t * 15 : 105 + (t > 7.5 && t < 16.8 ? Math.floor((t - 7) / 2) * 1.0472 : 0));
const live = (t: number) => (t > 7.4 && t < 16.8 ? t * 28 : 0);
const headX = (t: number) => track(t, [[0, -0.12], [0.8, -0.2], [6.2, -0.72], [7, -0.3], [8, -0.32], [12.6, -0.18], [13.4, 0.1], [16.6, 0.1], [17.4, 0.3], [23, 0.3], [24, -0.12]]);
const headY = (t: number) => track(t, [[0, 0.24], [0.8, 0], [6.4, 0], [7, 0.24], [8, -0.03], [12.6, -0.03], [13.2, 0.25], [14, 0.1], [16.4, 0.05], [17, 0.42], [23, 0.42], [24, 0.24]]);
const tilt = (t: number) => track(t, [[0, 0], [12.8, 0], [13.8, 0.7], [16.8, 0.7], [18, 0], [24, 0]]);
const subX = (t: number) => track(t, [[0, 0], [17.4, 0], [19.2, -0.62], [21, -0.62], [22.6, 0], [24, 0]]);

export const millTurnCentre: MachineModel = {
  slug: "mill-turn-centre",
  systems: ["mainspindle", "subspindle", "spindle", "axes", "turret", "toolchanger", "structure", "coolant", "control", "enclosure"],
  cycle: 24,
  steps: [{ at: 0, sys: "mainspindle" }, { at: 7, sys: "spindle" }, { at: 13, sys: "axes" }, { at: 17, sys: "subspindle" }],
  size: [5.2, 2.8, 2.3],
  centre: [0.35, 1.35, 0],
  azimuth: 0.34,
  nodes: [
    { sys: "structure", build: casting(3.9, 0.42, 1.7) },
    { sys: "structure", build: slantBed, offset: [0, 0.1, -0.9] },
    { sys: "axes", build: drive, offset: [0, 0.4, -0.5] },
    { sys: "mainspindle", build: mainHead, shell: true, offset: [-0.5, 0, 0.9] },
    { sys: "mainspindle", build: mainInside, inner: true, offset: [-0.5, 0.2, 0] },
    { sys: "mainspindle", at: [-0.92, Y, Z], offset: [-0.2, 0, 0], move: (t) => ({ rx: spin(t) }), build: (b) => chuckX(b, 0.23, 3, 0.52), children: [{ sys: "mainspindle", build: shaft, offset: [0.4, 0, 0], move: (t) => ({ s: t < 20 ? 1 : 0 }) }] },
    { sys: "subspindle", part: "carriage", offset: [0.6, 0, 0], move: (t) => ({ x: subX(t) }), children: [
      { sys: "subspindle", build: subHead, shell: true, offset: [0, 0, 0.9] },
      { sys: "subspindle", inner: true, build: (b) => motorX(b, 0.17, 0.32, [1.52, Y, Z]) },
      { sys: "subspindle", at: [1.1, Y, Z], rot: [0, Math.PI, 0], build: (b) => chuckX(b, 0.19, 3, 0.45) },
      { sys: "subspindle", at: [0.46, Y, Z], build: shaft, move: (t) => ({ s: t >= 20 && t < 23.6 ? 1 : 0 }) },
    ] },
    { sys: "axes", part: "saddle", build: saddle, offset: [0, 0.5, -0.2], move: (t) => ({ x: headX(t) }), children: [
      { sys: "spindle", part: "head", at: [0, 1.62, 0.14], move: (t) => ({ y: headY(t) }), offset: [0, 0.2, 0.3], children: [
        { sys: "spindle", build: arm, shell: true, offset: [0, 0, -0.1] },
        { sys: "spindle", build: tiltGear, inner: true },
        { sys: "spindle", at: [0, 0, 0.01], move: (t) => ({ rz: tilt(t) }), children: [
          { sys: "spindle", build: nose, shell: true, offset: [0, 0, 0.6] },
          { sys: "spindle", at: [0, -0.2, 0.1], rot: [0, 0, 0], children: spindle(live).slice(0, 3) },
          { sys: "spindle", at: [0, -0.2, 0.1], build: (b) => toolHolder(b, "mill", 0.17), move: (t) => ({ ry: live(t) }), offset: [0, -0.2, 0] },
        ] },
      ] },
    ] },
    { sys: "turret", part: "turret", build: lower, offset: [0.2, -0.05, 0.8], move: (t) => ({ x: track(t, [[0, 0.1], [6.4, -0.4], [7.2, 0.25], [23, 0.25], [24, 0.1]]) }) },
    { sys: "toolchanger", build: magazineDisc, at: [-1.92, 2.0, -0.3], offset: [-0.7, 0.6, 0], move: (t) => ({ rx: (Math.PI / 4) * track(t, [[2, 0], [4, 1], [18, 1], [21, 0]]) }) },
    { sys: "coolant", build: tank(0, -1.12, 2.4, 0.42), inner: true, offset: [0, 0, -1.1] },
    { sys: "coolant", offset: [0.8, 0, 0.5], build: (b) => {
      b.box("housingDark", 3.0, 0.08, 0.34, 0.2, 0.62, 0.62, { ch: 0.01 });
      for (let i = 0; i < 30; i++) b.box("steel", 0.02, 0.022, 0.28, -1.2 + i * 0.096, 0.7, 0.62);
    } },
    { sys: "enclosure", build: lampBar(0.2, 2.44, 0.7, 2.2), offset: [0, 1.4, 0.5] },
    { sys: "enclosure", shell: true, offset: [0, 1.9, 0], build: hood({ of: "mill-turn-centre", w: 4.2, h: 2.1, d: 2.0, open: [0.15, 0.85, 2.3, 1.3], hump: [-0.2, -0.2, 2.0, 0.9, 0.36] }) },
    { sys: "enclosure", shell: true, offset: [0, 0, 1.6], build: doors(0.15, 0.85, 2.3, 1.3, 1.02, 2, "mill-turn-centre") },
    ...cabinet(2.48, 0, 0.7, 2.0, 1.5, [1, 0, 0], "mill-turn-centre"),
  ],
};
