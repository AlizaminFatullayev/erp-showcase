import type { BuildFn } from "@/features/factory/core/builder";
import type { MachineModel } from "../types";
import { cabinet, casting, doors, hood, lampBar, motorX, tank } from "./common";
import { ballScrew, bearing, rails, servo, track } from "./kit";

/* A hardened shaft turns slowly between centres while a wide wheel takes off microns.
   Cycle: 0 rough, 8 measure, 11 finish, 17 dress the wheel, 22 repeat. */
const Y = 1.18;
const Z = 0.42;
const R = 0.42;
const tableBase: BuildFn = (b) => {
  rails(b, "x", 2.4, [0, 0.62, Z], 0.42);
  ballScrew(b, "x", 1.9, [0, 0.63, Z], { r: 0.028, nut: 0 });
  servo(b, "x", [1.1, 0.63, Z], { r: 0.08, len: 0.2 });
};
const table: BuildFn = (b) => {
  b.box("steelDark", 2.2, 0.1, 0.56, 0, 0.7, Z, { ch: 0.02 });
  b.box("steel", 2.1, 0.06, 0.34, 0, 0.8, Z, { ch: 0.012 });
  for (const x of [-0.9, 0.9]) b.cyl("steelDark", 0.03, 0.03, x, 0.86, Z + 0.12, { seg: 6 });
};
const workhead: BuildFn = (b) => {
  b.box("housing", 0.42, 0.5, 0.42, -0.86, 0.87, Z, { ch: 0.05 });
  b.cyl("steel", 0.15, 0.05, -0.63, Y, Z, { axis: "x", seg: 32 });
};
const workInside: BuildFn = (b) => {
  motorX(b, 0.13, 0.18, [-0.9, Y, Z]);
  bearing(b, "x", 0.11, [-0.72, Y, Z]);
};
const driver: BuildFn = (b) => {
  b.cyl("steelDark", 0.12, 0.03, -0.59, 0, 0, { axis: "x", seg: 28 });
  b.cyl("steel", 0.014, 0.12, -0.52, 0.085, 0, { axis: "x", seg: 10 });
  b.box("brass", 0.03, 0.12, 0.04, -0.48, 0.0, 0);
};
const shaft: BuildFn = (b) => {
  for (const [x, l, r] of [[-0.38, 0.24, 0.045], [-0.16, 0.2, 0.062], [0.06, 0.24, 0.078], [0.28, 0.2, 0.062], [0.47, 0.18, 0.042]] as const) b.cyl("silver", r, l, x, 0, 0, { axis: "x", seg: 36 });
  b.cyl("steelDark", 0.05, 0.012, -0.262, 0, 0, { axis: "x", seg: 24 });
};
const centres: BuildFn = (b) => {
  b.turn([-0.5, Y, Z], [0, 0, -Math.PI / 2], () => b.cyl("steel", 0.032, 0.09, 0, -0.08, 0, { seg: 18, top: 0.003 }));
  b.turn([0.56, Y, Z], [0, 0, Math.PI / 2], () => b.cyl("steel", 0.032, 0.09, 0, -0.08, 0, { seg: 18, top: 0.003 }));
};
const tailstock: BuildFn = (b) => {
  b.box("housing", 0.3, 0.46, 0.34, 0.86, 0.87, Z, { ch: 0.05 });
  b.cyl("steelDark", 0.05, 0.08, 1.04, Y, Z, { axis: "x", seg: 18 });
};
const quill: BuildFn = (b) => {
  b.cyl("silver", 0.045, 0.36, 0.78, Y, Z, { axis: "x", seg: 22 });
  for (let i = 0; i < 8; i++) b.torus("steelDark", 0.055, 0.008, 0.8 + i * 0.022, Y, Z, "x");
  b.cyl("brass", 0.065, 0.03, 0.77, Y, Z, { axis: "x", seg: 22 });
};
/* Wheelhead: the origin is the wheel axis. */
const wheel: BuildFn = (b) => {
  b.cyl("white", R, 0.17, 0, 0, 0, { axis: "x", seg: 64 });
  for (const s of [-1, 1]) {
    b.cyl("steelDark", R * 0.46, 0.04, s * 0.09, 0, 0, { axis: "x", seg: 36 });
    for (let i = 0; i < 8; i++) b.cyl("steel", 0.013, 0.02, s * 0.115, Math.cos(i * 0.785) * R * 0.38, Math.sin(i * 0.785) * R * 0.38, { axis: "x", seg: 6 });
  }
  b.cyl("silver", 0.055, 0.86, 0.2, 0, 0, { axis: "x", seg: 24 });
};
const wheelGuard: BuildFn = (b) => {
  // closed around the back of the wheel, open towards the work
  for (let i = 0; i < 11; i++) {
    const a = 0.62 + (i / 10) * 3.9;
    b.box("housing", 0.32, 0.03, 0.21, 0, Math.sin(a) * 0.49 - 0.015, Math.cos(a) * 0.49, { rx: Math.PI / 2 - a });
  }
  for (const s of [-1, 1]) b.box("housing", 0.02, 0.62, 0.46, s * 0.155, -0.18, -0.3);
};
const wheelhead: BuildFn = (b) => {
  b.box("housing", 0.6, 0.46, 0.5, 0.5, -0.3, -0.05, { ch: 0.05 });
  b.box("housingDark", 1.3, 0.2, 0.9, 0.2, -0.62, -0.3, { ch: 0.03 });
};
const wheelDrive: BuildFn = (b) => {
  for (const x of [0.28, 0.38, 0.68]) bearing(b, "x", 0.12, [x, 0, 0]);
  motorX(b, 0.17, 0.44, [0.42, 0.02, -0.52]);
  b.cyl("steelDark", 0.11, 0.08, 0.76, 0.02, -0.52, { axis: "x", seg: 24 });
  b.cyl("steelDark", 0.14, 0.08, 0.76, 0, 0, { axis: "x", seg: 24 });
  for (const s of [-1, 1]) b.bar("rubber", 0.018, [0.76, s * 0.135, 0], [0.76, 0.02 + s * 0.108, -0.52]);
};
const infeed: BuildFn = (b) => {
  rails(b, "z", 1.2, [0.2, 0.46, -0.62], 0.8);
  ballScrew(b, "z", 1.1, [0.2, 0.48, -0.62], { r: 0.03 });
  servo(b, "z", [0.2, 0.48, -1.12], { r: 0.085, len: 0.2, dir: -1 });
};
const gauge: BuildFn = (b) => {
  b.box("steelDark", 0.07, 0.07, 0.26, 0.06, 0.02, 0.2, { ch: 0.01 });
  for (const s of [-1, 1]) {
    b.box("steel", 0.03, 0.016, 0.2, 0.06, s * 0.095 - 0.008, 0.04);
    b.sphere("brass", 0.012, 0.06, s * 0.088, -0.05);
  }
};
const dresser: BuildFn = (b) => {
  b.box("housingDark", 0.2, 0.2, 0.2, 1.02, 0.86, Z - 0.2, { ch: 0.02 });
  b.cyl("steel", 0.02, 0.12, 0.88, 1.0, Z - 0.24, { axis: "x", seg: 12 });
  b.cyl("brass", 0.055, 0.02, 0.82, 1.0, Z - 0.24, { axis: "x", seg: 28 });
};
const TOUCH = Z - 0.078 - R;
const infeedAt = (t: number) => track(t, [[0, -0.12], [0.8, 0], [7.6, 0.004], [8.2, -0.24], [10.6, -0.24], [11.4, 0], [16.6, 0.002], [17.2, -0.2], [18.4, -0.06], [21, -0.06], [22, -0.12]]);
const tableAt = (t: number) => (t < 7.6 ? 0.1 * Math.sin(t * 1.65) : t < 17 ? (t > 11 ? 0.03 * Math.sin((t - 11) * 3) : track(t, [[7.6, 0], [8.4, 0]])) : track(t, [[17, 0], [18.4, -0.78], [19.6, -0.9], [20.8, -0.78], [22, 0]]));

export const cylindricalGrinder: MachineModel = {
  slug: "cylindrical-grinder",
  systems: ["wheel", "wheelhead", "workhead", "tailstock", "table", "measuring", "structure", "coolant", "control", "enclosure"],
  cycle: 22,
  steps: [{ at: 0, sys: "wheel" }, { at: 8, sys: "measuring" }, { at: 11, sys: "wheelhead" }, { at: 17, sys: "wheel" }],
  size: [4.0, 2.4, 2.5],
  centre: [0.3, 1.15, 0],
  nodes: [
    { sys: "structure", build: casting(2.9, 0.4, 2.1) },
    { sys: "structure", build: (b) => b.box("housingDark", 2.7, 0.16, 0.66, 0, 0.46, Z, { ch: 0.03 }) },
    { sys: "table", build: tableBase, offset: [0, 0.12, 0] },
    { sys: "table", part: "table", build: table, offset: [0, 0.25, 0.1], move: (t) => ({ x: tableAt(t) }), children: [
      { sys: "workhead", build: workhead, shell: true, offset: [-0.5, 0.1, 0.5] },
      { sys: "workhead", build: workInside, inner: true, offset: [-0.5, 0.2, 0] },
      { sys: "workhead", build: driver, at: [0, Y, Z], offset: [-0.2, 0.2, 0], move: (t) => ({ rx: t * 3.4 }) },
      { sys: "tailstock", build: centres, offset: [0, 0.2, 0] },
      { sys: "table", build: shaft, at: [0, Y, Z], offset: [0, 0.35, 0], move: (t) => ({ rx: t * 3.4 }) },
      { sys: "tailstock", build: tailstock, shell: true, offset: [0.5, 0.1, 0.4] },
      { sys: "tailstock", build: quill, inner: true, offset: [0.4, 0.2, 0] },
      { sys: "wheel", build: dresser, offset: [0.6, 0.4, 0] },
    ] },
    { sys: "measuring", build: gauge, at: [0, Y, Z], offset: [0, 0.2, 0.6], move: (t) => ({ z: track(t, [[0, 0.34], [8, 0.34], [9, 0], [16.6, 0], [17.4, 0.34]]) }) },
    { sys: "wheelhead", build: infeed, inner: true, offset: [0, 0.1, -0.5] },
    { sys: "wheelhead", part: "head", at: [0, Y, TOUCH], offset: [0, 0.35, -0.7], move: (t) => ({ z: infeedAt(t) }), children: [
      { sys: "wheel", build: wheel, move: (t) => ({ rx: t * 19 }) },
      { sys: "wheel", build: wheelGuard, shell: true, offset: [0, 0.5, -0.2] },
      { sys: "wheelhead", build: wheelhead, shell: true, offset: [0.5, 0, 0] },
      { sys: "wheelhead", build: wheelDrive, inner: true, offset: [0.4, 0, 0] },
      { sys: "coolant", offset: [0, 0.3, 0.2], build: (b) => {
        b.pipe("copper", 0.016, [[-0.3, -0.1, -0.5], [-0.3, 0.6, -0.5], [-0.3, 0.6, 0.3], [0, 0.6, 0.3], [0, 0.34, 0.4]]);
        b.box("copper", 0.17, 0.05, 0.03, 0, 0.28, 0.42, { rx: -0.3 });
      } },
    ] },
    { sys: "coolant", build: tank(-0.4, -1.5, 1.5, 0.56), inner: true, offset: [0, 0, -1] },
    { sys: "coolant", inner: true, offset: [0.4, 0, -1], build: (b) => {
      b.box("housingDark", 0.7, 0.66, 0.56, 0.9, 0.04, -1.5, { ch: 0.03 });
      b.cyl("steel", 0.18, 0.5, 0.9, 0.78, -1.5, { axis: "x", seg: 28 });
      b.cyl("white", 0.11, 0.54, 0.9, 1.02, -1.62, { axis: "x", seg: 24 });
    } },
    { sys: "enclosure", build: lampBar(0, 2.02, 0.7, 1.8), offset: [0, 1.4, 0.4] },
    { sys: "enclosure", shell: true, offset: [0, 1.7, 0], build: hood({ of: "cylindrical-grinder", w: 3.1, h: 1.68, d: 2.3, open: [-0.05, 0.86, 2.1, 0.95] }) },
    { sys: "enclosure", shell: true, offset: [0, 0, 1.5], build: doors(-0.05, 0.86, 2.1, 0.95, 1.17, 2, "cylindrical-grinder") },
    ...cabinet(1.98, 0, 0.7, 1.85, 1.5, [1, 0, 0], "cylindrical-grinder"),
  ],
};
