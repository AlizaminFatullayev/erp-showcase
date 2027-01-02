import type { BuildFn } from "@/features/factory/core/builder";
import type { MachineModel } from "../types";
import { cabinet, casting, doors, headCasting, hood, lampBar, ring, spindle, tank, turned } from "./common";
import { ballScrew, bearing, rails, servo, toolHolder, track } from "./kit";
import { magazineDisc } from "./machining-centre";

/* The part tilts with the cradle (A) and turns with the table (C), so one clamping reaches five sides.
   Cycle: 0 rough from above, 6 tilt, 8 finish the blades, 18 return, 21 repeat. */
const PIVOT: [number, number, number] = [0, 1.14, 0.12];
const portal: BuildFn = (b) => {
  for (const x of [-1.02, 1.02]) b.box("housingDark", 0.24, 1.5, 1.4, x, 0.46, -0.12, { ch: 0.04 });
  b.box("housingDark", 2.3, 0.42, 0.44, 0, 1.92, -0.5, { ch: 0.04 });
  b.box("housingDark", 2.0, 1.5, 0.2, 0, 0.46, -0.78, { ch: 0.03 });
  for (let i = 0; i < 4; i++) b.box("graphite", 0.36, 0.26, 0.02, -0.72 + i * 0.48, 2.0, -0.275);
};
const beamAxis: BuildFn = (b) => {
  for (const y of [1.98, 2.24]) b.box("silver", 2.1, 0.055, 0.055, 0, y, -0.26, { ch: 0.008 });
  ballScrew(b, "x", 1.9, [0, 2.14, -0.24], { r: 0.03 });
  servo(b, "x", [1.0, 2.14, -0.24], { r: 0.08, len: 0.22 });
};
const saddle: BuildFn = (b) => {
  b.box("housingDark", 0.62, 0.56, 0.1, 0, 1.86, -0.17, { ch: 0.02 });
  for (const x of [-0.2, 0.2]) b.box("silver", 0.05, 0.85, 0.045, x, 1.72, -0.1, { ch: 0.006 });
  ballScrew(b, "y", 0.8, [0, 2.2, -0.08], { r: 0.026 });
  servo(b, "y", [0, 2.62, -0.08], { r: 0.08, len: 0.24 });
};
const bearings: BuildFn = (b) => {
  for (const s of [-1, 1]) {
    b.box("housingDark", 0.24, 0.62, 0.62, s * 0.76, 0.46, PIVOT[2], { ch: 0.04 });
    b.cyl("housingDark", 0.31, 0.22, s * 0.76, PIVOT[1], PIVOT[2], { axis: "x", seg: 36 });
  }
};
const tiltDrive: BuildFn = (b) => {
  for (const s of [-1, 1]) bearing(b, "x", 0.2, [s * 0.68, PIVOT[1], PIVOT[2]]);
  b.cyl("brass", 0.24, 0.06, 0.78, PIVOT[1], PIVOT[2], { axis: "x", seg: 36 });
  b.cyl("cobalt", 0.13, 0.16, 0.92, PIVOT[1], PIVOT[2], { axis: "x", seg: 28 });
};
/* From here the origin is the tilt axis. */
const cradle: BuildFn = (b) => {
  for (const s of [-1, 1]) {
    b.cyl("steel", 0.17, 0.1, s * 0.6, 0, 0, { axis: "x", seg: 30 });
    b.box("housing", 0.1, 0.4, 0.4, s * 0.52, -0.33, 0, { ch: 0.03 });
  }
  b.box("housing", 1.12, 0.12, 0.52, 0, -0.42, 0, { ch: 0.03 });
};
const tableDrive: BuildFn = (b) => {
  ring(b, "copper", 0.21, 0.13, 0.09, 0, -0.3, 0);
  bearing(b, "y", 0.25, [0, -0.2, 0]);
};
const table: BuildFn = (b) => {
  b.cyl("steel", 0.33, 0.055, 0, -0.18, 0, { seg: 48 });
  for (let i = 0; i < 8; i++) b.box("graphite", 0.2, 0.004, 0.018, Math.cos(i * 0.785) * 0.22, -0.1255, Math.sin(i * 0.785) * 0.22, { ry: -i * 0.785 });
  b.cyl("steelDark", 0.13, 0.05, 0, -0.125, 0, { seg: 32 });
};
const impeller: BuildFn = (b) => {
  turned(b, "silver", [[0, 0], [0.22, 0], [0.22, 0.025], [0.13, 0.06], [0.075, 0.12], [0.055, 0.19], [0, 0.19]], 0, -0.075, 0);
  for (let i = 0; i < 9; i++)
    b.turn([0, -0.05, 0], [0, (i / 9) * Math.PI * 2, 0], () => {
      for (let k = 0; k < 6; k++) b.box("silver", 0.038, 0.105 - k * 0.012, 0.007, 0.07 + k * 0.028, 0.005 + (5 - k) * 0.012, k * k * 0.0035, { ry: -k * 0.16, rz: -0.12 });
    });
};
const tilt = (t: number) => track(t, [[6, 0], [8, 0.62], [12, 0.62], [13.5, 0.95], [18, 0.95], [20, 0]]);
const turn = (t: number) => (t < 6 ? 0 : t < 18 ? ((t - 6) * Math.PI) / 3 : Math.PI * 4 * track(t, [[18, 1], [20.5, 1.5]]));
const headAt = (t: number) => ({
  x: t < 6 ? 0.12 * Math.sin(t * 2.1) : 0,
  y: track(t, [[0, 0.18], [0.7, 0], [5.4, 0], [6, 0.24], [8, 0.24], [8.8, 0.02], [12, 0.02], [13.5, 0.05], [17.4, 0.05], [18, 0.24], [21, 0.18]]),
  z: track(t, [[6, 0], [8, 0.16], [12, 0.16], [13.5, 0.2], [18, 0.2], [20, 0]]),
});
const spin = (t: number) => (t > 0.6 && t < 5.6) || (t > 8.4 && t < 17.8) ? t * 28 : 0;

export const fiveAxisMachiningCentre: MachineModel = {
  slug: "five-axis-machining-centre",
  systems: ["spindle", "axes", "trunnion", "workpiece", "toolchanger", "structure", "coolant", "control", "enclosure"],
  cycle: 21,
  steps: [{ at: 0, sys: "spindle" }, { at: 6, sys: "trunnion" }, { at: 8, sys: "workpiece" }, { at: 18, sys: "axes" }],
  size: [3.9, 3.0, 2.5],
  centre: [0.25, 1.45, 0],
  nodes: [
    { sys: "structure", build: casting(2.5, 0.4, 1.9) },
    { sys: "structure", build: portal, offset: [0, 0.1, -1.2] },
    { sys: "axes", build: beamAxis, offset: [0, 0.6, -0.4] },
    { sys: "axes", part: "saddle", build: saddle, offset: [0, 0.75, 0.1], move: (t) => ({ x: headAt(t).x }), children: [
      { sys: "axes", part: "head", at: [0, 1.4, 0.12], move: (t) => ({ y: headAt(t).y, z: headAt(t).z }), children: [
        { sys: "spindle", build: headCasting, shell: true, offset: [0, 0, 0.8] },
        ...spindle(spin),
        { sys: "spindle", build: (b) => toolHolder(b, "mill", 0.2), move: (t) => ({ ry: spin(t) }), offset: [0, -0.3, 0] },
        { sys: "coolant", build: (b) => {
          b.torus("copper", 0.15, 0.011, 0, 0.09, 0, "y");
          for (const a of [0.7, 2.44, 3.9, 5.5]) b.pipe("copper", 0.009, [[Math.cos(a) * 0.15, 0.09, Math.sin(a) * 0.15], [Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17], [Math.cos(a) * 0.09, -0.08, Math.sin(a) * 0.09]], { bend: 0.03 });
        } },
      ] },
    ] },
    { sys: "trunnion", build: bearings, shell: true, offset: [0, 0.1, 0.5] },
    { sys: "trunnion", build: tiltDrive, inner: true, offset: [0.5, 0.1, 0.5] },
    { sys: "trunnion", build: cradle, at: PIVOT, offset: [0, 0.2, 0.5], move: (t) => ({ rx: tilt(t) }), children: [
      { sys: "trunnion", build: tableDrive, inner: true, offset: [0, 0.1, 0] },
      { sys: "trunnion", build: table, move: (t) => ({ ry: turn(t) }), offset: [0, 0.22, 0], children: [{ sys: "workpiece", build: impeller, offset: [0, 0.2, 0] }] },
    ] },
    { sys: "toolchanger", build: magazineDisc, at: [-1.5, 1.95, -0.2], offset: [-0.7, 0.6, 0], move: (t) => ({ rx: (Math.PI / 4) * track(t, [[2, 0], [4, 1], [18, 1], [20, 0]]) }) },
    { sys: "toolchanger", inner: true, offset: [-1, 0.6, 0], build: (b) => {
      b.box("housingDark", 0.1, 1.5, 0.3, -1.64, 0.46, -0.2, { ch: 0.02 });
      servo(b, "x", [-1.6, 1.95, -0.2], { r: 0.07, len: 0.14, dir: -1 });
    } },
    { sys: "coolant", build: tank(0, -1.4, 1.8, 0.44), inner: true, offset: [0, 0, -1.3] },
    { sys: "axes", inner: true, offset: [0, 0.6, -0.4], build: (b) => rails(b, "x", 1.0, [0, 2.36, -0.5], 0.2) },
    { sys: "enclosure", build: lampBar(0, 2.62, 0.85, 1.5), offset: [0, 1.6, 0.5] },
    { sys: "enclosure", shell: true, offset: [0, 2, 0], build: hood({ of: "five-axis-machining-centre", x: -0.25, w: 3.1, h: 2.4, d: 2.3, open: [-0.1, 0.85, 1.9, 1.45], hump: [0, -0.3, 1.5, 1.0, 0.2] }) },
    { sys: "enclosure", shell: true, offset: [0, 0, 1.7], build: doors(-0.1, 0.85, 1.9, 1.45, 1.17, 2, "five-axis-machining-centre") },
    ...cabinet(1.72, 0.1, 0.72, 2.2, 1.7, [1, 0, 0], "five-axis-machining-centre"),
  ],
};
