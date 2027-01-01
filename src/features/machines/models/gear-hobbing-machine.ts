import type { BuildFn } from "@/features/factory/core/builder";
import type { MachineModel } from "../types";
import { cabinet, casting, doors, gear, hood, lampBar, motorX, ring, tank } from "./common";
import { ballScrew, bearing, servo, track } from "./kit";

/* The hob is a worm with cutting edges. It and the blank turn in a fixed ratio, so teeth appear on their own.
   Cycle: 0 approach, 3 hob down the face, 15 retract, 17 exchange the gear, 22 repeat. */
const TX = -0.42;
const Z = 0.12;
const TILT = 0.16;
const column: BuildFn = (b) => {
  b.box("housingDark", 0.62, 2.0, 1.0, 0.95, 0.5, -0.02, { ch: 0.05 });
  for (const z of [-0.36, 0.42]) b.box("silver", 0.06, 1.7, 0.07, 0.61, 0.62, z, { ch: 0.008 });
  for (let i = 0; i < 4; i++) b.box("graphite", 0.02, 0.3, 0.7, 1.262, 0.7 + i * 0.42, 0);
};
const columnDrive: BuildFn = (b) => {
  ballScrew(b, "y", 1.6, [0.6, 1.5, 0.03], { r: 0.034 });
  servo(b, "y", [0.62, 2.5, 0.03], { r: 0.095, len: 0.24 });
};
const support: BuildFn = (b) => {
  b.box("housingDark", 0.42, 2.0, 0.6, -1.24, 0.5, Z, { ch: 0.05 });
  for (const s of [-1, 1]) b.box("silver", 0.05, 1.0, 0.05, -1.01, 1.4, Z + s * 0.18, { ch: 0.006 });
};
const tailArm: BuildFn = (b) => {
  b.box("housing", 0.76, 0.18, 0.3, -0.72, 1.86, Z, { ch: 0.04 });
  b.cyl("steel", 0.07, 0.2, TX, 1.68, Z, { seg: 24 });
  b.cyl("silver", 0.05, 0.08, TX, 1.6, Z, { seg: 20, top: 0.06 });
};
const tableBody: BuildFn = (b) => {
  b.cyl("housingDark", 0.5, 0.34, TX, 0.46, Z, { seg: 44 });
  b.cyl("steel", 0.42, 0.04, TX, 0.8, Z, { seg: 44 });
};
const tableDrive: BuildFn = (b) => {
  gear(b, "brass", 0.38, 0.09, 44, [TX, 0.52, Z]);
  b.cyl("steel", 0.06, 0.56, TX, 0.565, Z + 0.45, { axis: "x", seg: 18 });
  bearing(b, "y", 0.4, [TX, 0.72, Z]);
  servo(b, "x", [TX + 0.34, 0.565, Z + 0.45], { r: 0.07, len: 0.2 });
};
const arbor: BuildFn = (b) => {
  b.cyl("steelDark", 0.2, 0.12, 0, 0.84, 0, { seg: 32 });
  b.cyl("steel", 0.13, 0.16, 0, 0.96, 0, { seg: 28 });
  b.cyl("silver", 0.055, 0.6, 0, 1.0, 0, { seg: 22 });
  b.cyl("steelDark", 0.1, 0.05, 0, 1.38, 0, { seg: 26 });
};
const R = 0.3;
const blank: BuildFn = (b) => {
  ring(b, "silver", R - 0.025, 0.055, 0.26, 0, 1.12, 0, 56);
  for (let i = 0; i < 8; i++) b.cyl("charcoal", 0.026, 0.003, Math.cos(i * 0.785) * 0.17, 1.38, Math.sin(i * 0.785) * 0.17, { seg: 16 });
};
/** Teeth already cut above the hob: a band that grows as the hob travels down. */
const TEETH = 36;
const teeth = (i: number): BuildFn => (b) => {
  for (let k = 0; k < TEETH; k++) {
    const a = (k / TEETH) * Math.PI * 2 + i * 0.022;
    b.box("silver", 0.05, 0.0433, 0.026, Math.cos(a) * (R - 0.004), 1.12 + i * 0.0433, Math.sin(a) * (R - 0.004), { ry: -a });
  }
};
/* Hob head: the origin is the hob axis, which lies along z and leans by the lead angle. */
const headBody: BuildFn = (b) => {
  b.box("housing", 0.2, 0.62, 0.92, 0.42, -0.31, 0, { ch: 0.05 });
  b.cyl("housingDark", 0.32, 0.12, 0.3, 0, 0, { axis: "x", seg: 40 });
  for (const s of [-1, 1]) b.box("housing", 0.36, 0.26, 0.12, 0.08, -0.13, s * 0.3, { ch: 0.03 });
};
const hob: BuildFn = (b) => {
  b.cyl("steelDark", 0.036, 0.66, 0, 0, 0, { axis: "z", seg: 20 });
  b.cyl("brass", 0.085, 0.34, 0, 0, 0, { axis: "z", seg: 28 });
  // cutting teeth on a helix, divided by gashes
  for (let g = 0; g < 12; g++) for (let i = 0; i < 9; i++) {
    const a = (g / 12) * Math.PI * 2;
    b.turn([0, 0, -0.15 + (i + g / 12) * 0.034], [0, 0, a], () => b.box("brass", 0.024, 0.034, 0.016, 0, 0.082, 0));
  }
};
const headInside: BuildFn = (b) => {
  for (const s of [-1, 1]) bearing(b, "z", 0.09, [0, 0, s * 0.3]);
  b.turn([0.06, 0.0, -0.52], [0, Math.PI / 2, 0], () => motorX(b, 0.12, 0.26, [0, 0, 0]));
};
const loader: BuildFn = (b) => {
  b.cyl("silver", 0.05, 0.7, 0, 0.12, 0, { seg: 24 });
  for (const s of [-1, 1]) {
    b.box("housing", 0.09, 0.07, 0.5, 0, 0.76, s * 0.26, { ch: 0.02 });
    for (const x of [-1, 1]) b.box("steel", 0.05, 0.08, 0.32, x * 0.2, 0.765, s * 0.62, { ch: 0.01, ry: x * s * 0.3 });
  }
};
const gone = (t: number) => t > 18.4 && t < 21.4;
const down = (t: number) => track(t, [[0, 0.24], [2.6, 0.2], [15, -0.2], [16, -0.2], [18, 0.24], [22, 0.24]]);
const infeed = (t: number) => track(t, [[0, 0.2], [2.6, 0], [15, 0], [16, 0.22], [22, 0.2]]);

export const gearHobbingMachine: MachineModel = {
  slug: "gear-hobbing-machine",
  systems: ["hob", "hobhead", "worktable", "workpiece", "steady", "axes", "structure", "coolant", "control", "enclosure"],
  cycle: 22,
  steps: [{ at: 0, sys: "hobhead" }, { at: 3, sys: "hob" }, { at: 15, sys: "axes" }, { at: 17, sys: "workpiece" }],
  size: [4.0, 3.0, 2.2],
  centre: [0.25, 1.4, 0],
  nodes: [
    { sys: "structure", build: casting(2.9, 0.42, 1.6) },
    { sys: "structure", build: column, offset: [0.6, 0, -0.4] },
    { sys: "axes", build: columnDrive, offset: [0.4, 0.5, 0] },
    { sys: "steady", build: support, offset: [-0.6, 0, -0.2] },
    { sys: "steady", build: tailArm, offset: [-0.4, 0.5, 0], move: (t) => ({ y: track(t, [[0, 0], [16, 0], [17, 0.36], [21, 0.36], [22, 0]]) }) },
    { sys: "worktable", build: tableBody, shell: true, offset: [0, 0, 0.5] },
    { sys: "worktable", build: tableDrive, inner: true, offset: [0, 0.05, 0.5] },
    { sys: "worktable", at: [TX, 0, Z], build: arbor, offset: [0, 0.2, 0.3], move: (t) => ({ ry: t * 1.1 }), children: [
      { sys: "workpiece", build: blank, offset: [0, 0.3, 0], move: (t) => ({ s: gone(t) ? 0 : 1 }) },
      ...[0, 1, 2, 3, 4, 5].map((i) => ({ sys: "workpiece", build: teeth(i), offset: [0, 0.3, 0] as [number, number, number], move: (t: number) => ({ s: t > 14.6 - i * 2 && t < 18.4 ? 1 : 0 }) })),
    ] },
    { sys: "hobhead", part: "head", at: [0.02, 1.25, Z], offset: [0.5, 0.2, 0], move: (t) => ({ y: down(t), x: infeed(t) }), children: [
      { sys: "hobhead", inner: true, build: (b) => { for (const z of [-0.48, 0.3]) for (const y of [-0.26, 0.14]) b.box("steel", 0.09, 0.16, 0.14, 0.54, y, z, { ch: 0.01 }); } },
      { sys: "hobhead", rot: [TILT, 0, 0], children: [
        { sys: "hobhead", build: headBody, shell: true, offset: [0.4, 0, 0] },
        { sys: "hobhead", build: headInside, inner: true, offset: [0, 0.2, 0] },
        { sys: "hob", build: hob, offset: [-0.2, 0.25, 0], move: (t) => ({ rz: t < 16 ? -t * 13 : 0 }) },
        { sys: "coolant", offset: [0, 0.3, 0.2], build: (b) => { for (const z of [-0.08, 0.08]) b.pipe("copper", 0.012, [[0.3, 0.3, z], [0.02, 0.32, z], [-0.06, 0.14, z]], { bend: 0.05 }); } },
      ] },
    ] },
    { sys: "workpiece", build: loader, at: [TX, 0, 0.92], offset: [0, 0, 0.6], move: (t) => ({ y: 0.44 * track(t, [[16.4, 0], [17.2, 1], [21, 1], [21.8, 0]]), ry: Math.PI * track(t, [[17.2, 0], [19.4, 0.5], [21.6, 0]]) - Math.PI / 2 }) },
    { sys: "coolant", build: tank(-0.1, -1.1, 1.8, 0.44), inner: true, offset: [0, 0, -1] },
    { sys: "enclosure", build: lampBar(-0.3, 2.62, 0.6, 1.4), offset: [0, 1.5, 0.4] },
    { sys: "enclosure", shell: true, offset: [0, 2, 0], build: hood({ of: "gear-hobbing-machine", w: 3.05, h: 2.36, d: 2.5, z: 0.1, open: [-0.35, 0.85, 1.7, 1.5] }) },
    { sys: "enclosure", shell: true, offset: [0, 0, 1.6], build: doors(-0.35, 0.85, 1.7, 1.5, 1.37, 2, "gear-hobbing-machine") },
    ...cabinet(1.95, 0.1, 0.7, 2.05, 1.4, [1, 0, 0], "gear-hobbing-machine"),
  ],
};
