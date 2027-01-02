import type { BuildFn } from "@/features/factory/core/builder";
import type { MachineModel } from "../types";
import { cabinet, casting, doors, hood, lampBar, ring, spindle, tank } from "./common";
import { ballScrew, rails, servo, toolHolder, track } from "./kit";
import { magazineDisc } from "./machining-centre";

/* The spindle lies along x and points at a tombstone that carries parts on four sides.
   Cycle: 0 mill, 7 turn the pallet, 9 mill the next side, 16 exchange pallets, 22 repeat. */
const SY = 1.42;
const TX = 0.55;
const column: BuildFn = (b) => {
  b.prism("housingDark", [[-0.45, 0], [0.42, 0], [0.24, 0.5], [0.24, 1.75], [-0.3, 1.75], [-0.45, 0.6]], 0.24, -1.15, 0.62, -0.42);
  b.prism("housingDark", [[-0.45, 0], [0.42, 0], [0.24, 0.5], [0.24, 1.75], [-0.3, 1.75], [-0.45, 0.6]], 0.24, -1.15, 0.62, 0.42);
  b.box("housingDark", 0.54, 0.2, 1.08, -1.18, 2.3, 0, { ch: 0.03 });
  b.box("housingDark", 0.88, 0.16, 1.08, -1.15, 0.6, 0, { ch: 0.02 });
  for (const z of [-0.42, 0.42]) b.box("silver", 0.055, 1.6, 0.06, -0.885, 0.75, z, { ch: 0.008 });
};
const head: BuildFn = (b) => {
  b.box("housing", 0.66, 0.5, 0.5, -0.45, -0.25, 0, { ch: 0.06 });
  b.box("housing", 0.2, 0.62, 0.98, -0.7, -0.31, 0, { ch: 0.03 });
};
const headSlide: BuildFn = (b) => {
  for (const z of [-0.42, 0.42]) for (const y of [-0.26, 0.12]) b.box("steel", 0.08, 0.16, 0.13, -0.82, y, z, { ch: 0.01 });
  b.cyl("brass", 0.06, 0.14, -0.92, 0.18, -0.24, { seg: 18 });
};
const tableBody: BuildFn = (b) => {
  b.box("housingDark", 0.86, 0.16, 0.86, 0, 0.7, 0, { ch: 0.03 });
  b.cyl("steel", 0.36, 0.05, 0, 0.86, 0, { seg: 40 });
  for (const x of [-0.3, 0.3]) for (const z of [-0.32, 0.32]) b.box("steel", 0.17, 0.07, 0.12, x, 0.63, z, { ch: 0.01 });
};
const wormDrive: BuildFn = (b) => {
  ring(b, "brass", 0.31, 0.24, 0.05, 0, 0.76, 0);
  b.cyl("steel", 0.045, 0.5, 0, 0.785, 0.35, { axis: "x", seg: 16 });
  servo(b, "x", [0.3, 0.785, 0.35], { r: 0.06, len: 0.18 });
};
const pallet: BuildFn = (b) => {
  b.box("steel", 0.66, 0.08, 0.66, 0, 0.91, 0, { ch: 0.02 });
  b.box("steelDark", 0.3, 0.82, 0.3, 0, 0.99, 0, { ch: 0.02 });
  b.box("steel", 0.34, 0.03, 0.34, 0, 1.81, 0, { ch: 0.01 });
  for (let f = 0; f < 4; f++)
    b.turn([0, 0, 0], [0, (f * Math.PI) / 2, 0], () => {
      for (const y of [1.08, 1.46]) {
        b.box("silver", 0.06, 0.26, 0.24, 0.182, y, 0, { ch: 0.008 });
        b.cyl("charcoal", 0.05, 0.004, 0.214, y + 0.13, 0, { axis: "x", seg: 22 });
        for (const s of [-1, 1]) b.cyl("charcoal", 0.012, 0.004, 0.214, y + 0.13 + s * 0.09, s * 0.08, { axis: "x", seg: 12 });
        for (const z of [-0.135, 0.135]) b.box("brass", 0.05, 0.05, 0.03, 0.19, y + 0.1, z);
      }
    });
};
const loader: BuildFn = (b) => {
  b.box("housingDark", 0.8, 0.5, 0.9, 2.02, 0.06, 0, { ch: 0.03 });
  b.box("steelDark", 0.7, 0.05, 0.12, 2.02, 0.84, -0.26, { ch: 0.01 });
  b.box("steelDark", 0.7, 0.05, 0.12, 2.02, 0.84, 0.26, { ch: 0.01 });
  b.cyl("steel", 0.3, 0.28, 2.02, 0.56, 0, { seg: 32 });
};
const jets: BuildFn = (b) => {
  for (const s of [-1, 1]) b.pipe("copper", 0.01, [[-0.06, s * 0.14, 0.1], [0.02, s * 0.15, 0.1], [0.1, s * 0.05, 0.02]], { bend: 0.03 });
};
const cut = (t: number) => (t > 0.8 && t < 6.6) || (t > 9.8 && t < 15.6);
const turn = (t: number) => (Math.PI / 2) * track(t, [[7, 0], [8.8, 1], [16, 1], [17.8, 0]]);
const away = (t: number) => track(t, [[0, 0.32], [0.8, 0], [6.6, 0], [7, 0.32], [9, 0.32], [9.8, 0], [15.6, 0], [16, 0.32], [22, 0.32]]);
const spin = (t: number) => (cut(t) ? 26 * t : 0);

export const horizontalMachiningCentre: MachineModel = {
  slug: "horizontal-machining-centre",
  systems: ["spindle", "axes", "pallet", "toolchanger", "structure", "coolant", "control", "enclosure"],
  cycle: 22,
  steps: [{ at: 0, sys: "spindle" }, { at: 7, sys: "pallet" }, { at: 9, sys: "spindle" }, { at: 16, sys: "pallet" }],
  size: [5.2, 2.9, 2.7],
  centre: [0.45, 1.35, 0],
  azimuth: 0.42,
  nodes: [
    { sys: "structure", build: casting(3.1, 0.44, 1.6, -0.1) },
    { sys: "axes", offset: [0, 0.12, 0], build: (b) => {
      rails(b, "x", 1.6, [0.7, 0.56, 0], 0.64);
      ballScrew(b, "x", 1.5, [0.7, 0.58, 0], { r: 0.034 });
      servo(b, "x", [1.46, 0.58, 0], { r: 0.085, len: 0.22 });
      rails(b, "z", 1.5, [-1.15, 0.54, 0], 0.6);
    } },
    { sys: "structure", build: column, offset: [-0.7, 0.1, 0], move: (t) => ({ z: cut(t) ? 0.06 * Math.sin(t * 2.1) : 0 }), children: [
      { sys: "axes", offset: [0, 0.4, -0.5], build: (b) => {
        ballScrew(b, "y", 1.5, [-0.92, 1.5, -0.24], { r: 0.032 });
        servo(b, "y", [-0.92, 2.5, -0.24], { r: 0.085, len: 0.26 });
      } },
      { sys: "structure", part: "head", build: headSlide, inner: true, at: [0, SY, 0], offset: [0.1, 0.35, 0], move: (t) => ({ y: cut(t) ? 0.17 * Math.sin(t * 1.05) : 0 }), children: [
        { sys: "spindle", build: head, shell: true, offset: [0, 0, 0.9] },
        { sys: "spindle", at: [-0.02, 0, 0], rot: [0, 0, Math.PI / 2], children: spindle(spin) },
        { sys: "spindle", at: [-0.02, 0, 0], rot: [0, 0, Math.PI / 2], move: (t) => ({ ry: spin(t) }), build: (b) => toolHolder(b, "face", 0.2) },
        { sys: "coolant", build: jets, offset: [0.2, 0, 0.2] },
      ] },
    ] },
    { sys: "axes", part: "table", build: tableBody, at: [TX, 0, 0], offset: [0.3, 0.15, 0], move: (t) => ({ x: away(t) }), children: [
      { sys: "pallet", build: wormDrive, inner: true, offset: [0, 0, 0.6] },
      { sys: "pallet", build: pallet, offset: [0, 0.4, 0], move: (t) => ({ ry: turn(t) }) },
    ] },
    { sys: "pallet", build: loader, offset: [0.8, 0, 0] },
    { sys: "pallet", build: pallet, at: [2.02, 0, 0], offset: [0.8, 0.4, 0], move: (t) => ({ ry: Math.PI * track(t, [[17, 0], [20, 1]]), y: 0.05 * track(t, [[16.5, 0], [17, 1], [20, 1], [20.5, 0]]) }) },
    { sys: "toolchanger", build: magazineDisc, at: [-0.15, 1.75, -0.86], rot: [0, Math.PI / 2, 0], offset: [0, 0.5, -1], move: (t) => ({ rx: (Math.PI / 4) * track(t, [[7, 0], [8.5, 1], [18, 1], [20, 0]]) }) },
    { sys: "toolchanger", inner: true, offset: [0, 0.5, -1.2], build: (b) => {
      b.box("housingDark", 0.2, 1.35, 0.12, -0.15, 0.5, -1.02, { ch: 0.02 });
      servo(b, "z", [-0.15, 1.75, -1.06], { r: 0.07, len: 0.12, dir: -1 });
    } },
    { sys: "coolant", build: tank(-0.2, -1.42, 1.7, 0.42), inner: true, offset: [0, 0, -1.2] },
    { sys: "enclosure", build: lampBar(0.2, 2.42, 0.8, 1.5), offset: [0, 1.5, 0.5] },
    { sys: "enclosure", shell: true, offset: [0, 1.9, 0], build: hood({ of: "horizontal-machining-centre", x: -0.2, w: 3.3, h: 2.1, d: 2.3, open: [0.35, 0.95, 1.6, 1.25], hump: [-1.0, -0.2, 1.1, 1.5, 0.4] }) },
    { sys: "enclosure", shell: true, offset: [0, 0, 1.6], build: doors(0.35, 0.95, 1.6, 1.25, 1.17, 2, "horizontal-machining-centre") },
    { sys: "enclosure", shell: true, offset: [1, 1.2, 0], build: (b) => {
      for (const z of [-0.7, 0.7]) b.box("glass", 1.05, 1.3, 0.015, 2.0, 0.85, z);
      for (const z of [-0.7, 0.7]) b.box("housing", 1.05, 0.7, 0.03, 2.0, 0.12, z);
      b.box("glass", 0.015, 1.3, 1.4, 2.52, 0.85, 0);
      b.box("housing", 0.03, 0.7, 1.4, 2.52, 0.12, 0);
      for (const z of [-0.7, 0.7]) b.box("steelDark", 0.05, 2.06, 0.05, 2.52, 0.12, z);
      b.box("steelDark", 1.05, 0.05, 1.45, 2.0, 2.16, 0, { ch: 0.01 });
    } },
    ...cabinet(-1.45, 1.42, 0.7, 1.9, 0.5, [-0.7, 0, 0.6], "horizontal-machining-centre"),
  ],
};
