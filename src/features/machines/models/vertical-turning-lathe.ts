import type { BuildFn } from "@/features/factory/core/builder";
import type { MachineModel } from "../types";
import { cabinet, casting, doors, gear, hood, lampBar, tank, turned } from "./common";
import { ballScrew, bearing, servo, track } from "./kit";

/* A lathe stood on end: gravity seats heavy rings and flanges on the table.
   Cycle: 0 face, 6 turn outside, 12 index the turret, 14 bore, 21 lift away, 24 repeat. */
const column: BuildFn = (b) => {
  b.box("housingDark", 2.3, 2.5, 0.5, 0, 0.4, -0.95, { ch: 0.05 });
  for (let i = 0; i < 3; i++) for (const x of [-0.72, 0, 0.72]) b.box("graphite", 0.5, 0.42, 0.02, x, 0.7 + i * 0.66, -1.205);
  b.box("housingDark", 2.4, 0.56, 0.3, 0, 2.26, -0.6, { ch: 0.04 });
  for (const y of [2.34, 2.68]) b.box("silver", 2.2, 0.06, 0.06, 0, y, -0.43, { ch: 0.008 });
};
const crossDrive: BuildFn = (b) => {
  ballScrew(b, "x", 1.9, [0, 2.54, -0.4], { r: 0.034 });
  servo(b, "x", [1.0, 2.54, -0.4], { r: 0.1, len: 0.26 });
};
const tableBase: BuildFn = (b) => {
  b.cyl("housingDark", 0.82, 0.28, 0, 0.42, 0.12, { seg: 44 });
  b.cyl("steelDark", 0.72, 0.05, 0, 0.7, 0.12, { seg: 44 });
};
const tableDrive: BuildFn = (b) => {
  gear(b, "brass", 0.56, 0.08, 48, [0, 0.46, 0.12]);
  gear(b, "steel", 0.13, 0.12, 14, [-0.72, 0.44, 0.12]);
  bearing(b, "y", 0.66, [0, 0.66, 0.12]);
  b.cyl("cobalt", 0.2, 0.6, -1.0, 0.62, -0.42, { seg: 28 });
  b.cyl("charcoal", 0.19, 0.06, -1.0, 1.22, -0.42, { seg: 28 });
};
/* From here the origin is the centre of the table surface. */
const table: BuildFn = (b) => {
  turned(b, "steel", [[0, -0.14], [0.66, -0.14], [0.7, -0.1], [0.7, 0], [0, 0]]);
  for (let i = 0; i < 4; i++) b.turn([0, 0, 0], [0, (i * Math.PI) / 2, 0], () => {
    for (const z of [-0.035, 0.035]) b.box("steelDark", 0.46, 0.012, 0.02, 0.44, 0, z);
    b.box("steelDark", 0.2, 0.1, 0.16, 0.6, 0.0, 0, { ch: 0.012 });
    b.box("steel", 0.09, 0.09, 0.12, 0.56, 0.1, 0, { ch: 0.01 });
    b.box("silver", 0.14, 0.02, 0.03, 0.62, 0.105, 0);
  });
};
const flange: BuildFn = (b) => {
  turned(b, "silver", [[0.24, 0.05], [0.51, 0.05], [0.51, 0.17], [0.4, 0.17], [0.4, 0.42], [0.35, 0.46], [0.35, 0.52], [0.24, 0.52], [0.24, 0.05]], 0, 0, 0, 64);
  for (let i = 0; i < 12; i++) b.cyl("charcoal", 0.022, 0.003, Math.cos(i * 0.5236) * 0.455, 0.1705, Math.sin(i * 0.5236) * 0.455, { seg: 14 });
};
const saddle: BuildFn = (b) => {
  b.box("housingDark", 0.62, 0.56, 0.16, 0, 2.24, -0.31, { ch: 0.03 });
  for (const x of [-0.2, 0.2]) for (const y of [2.3, 2.62]) b.box("steel", 0.15, 0.1, 0.08, x, y, -0.4, { ch: 0.01 });
};
/* Ram: the origin is the turret axis. */
const ramCover: BuildFn = (b) => b.box("housing", 0.4, 1.3, 0.36, 0, 0.24, 0, { ch: 0.03 });
const ramInside: BuildFn = (b) => {
  for (const x of [-0.14, 0.14]) b.box("silver", 0.045, 1.25, 0.045, x, 0.26, -0.2, { ch: 0.006 });
  ballScrew(b, "y", 1.1, [0, 0.9, -0.06], { r: 0.03 });
  servo(b, "y", [0, 1.56, -0.06], { r: 0.095, len: 0.28 });
};
const turretBody: BuildFn = (b) => {
  b.box("steelDark", 0.42, 0.26, 0.4, 0, 0.12, 0, { ch: 0.03 });
  b.cyl("brass", 0.15, 0.06, 0, 0.06, 0, { seg: 30 });
};
const turretDisc: BuildFn = (b) => {
  b.cyl("steel", 0.23, 0.16, 0, -0.12, 0, { seg: 6 });
  for (let i = 0; i < 6; i++) b.turn([0, 0, 0], [0, (i * Math.PI) / 3 + Math.PI / 6, 0], () => {
    b.box("steelDark", 0.09, 0.13, 0.12, 0.23, -0.11, 0, { ch: 0.01 });
    if (i % 2) {
      b.cyl("steel", 0.028, 0.34, 0.23, -0.44, 0, { seg: 14 });
      b.box("brass", 0.05, 0.02, 0.03, 0.25, -0.44, 0);
    } else {
      b.box("steelDark", 0.05, 0.24, 0.05, 0.23, -0.34, 0, { ch: 0.005 });
      b.box("brass", 0.05, 0.03, 0.045, 0.245, -0.355, 0);
    }
  });
};
const spin = (t: number) => t * 5.2;
const across = (t: number) => track(t, [[0, 0.3], [0.8, 0.28], [5.4, 0.02], [6, 0.34], [11.4, 0.34], [12, 0.6], [14, 0.02], [20.8, 0.02], [21.4, 0.3], [24, 0.3]]);
const lift = (t: number) => track(t, [[0, 0.28], [0.8, 0.0], [5.4, 0.0], [6, 0.05], [11.4, -0.24], [12, 0.36], [14, 0.12], [20.2, -0.2], [21, 0.4], [24, 0.28]]);

export const verticalTurningLathe: MachineModel = {
  slug: "vertical-turning-lathe",
  systems: ["table", "chuck", "ram", "turret", "structure", "coolant", "control", "enclosure"],
  cycle: 24,
  steps: [{ at: 0, sys: "table" }, { at: 6, sys: "ram" }, { at: 12, sys: "turret" }, { at: 14, sys: "turret" }],
  size: [3.8, 3.6, 2.6],
  centre: [0.25, 1.65, 0],
  nodes: [
    { sys: "structure", build: casting(2.5, 0.36, 2.2) },
    { sys: "structure", build: column, offset: [0, 0.2, -1.4] },
    { sys: "ram", build: crossDrive, offset: [0, 0.7, -0.6] },
    { sys: "table", build: tableBase, shell: true, offset: [0, 0, 0.4] },
    { sys: "table", build: tableDrive, inner: true, offset: [0, 0.1, 0.4] },
    { sys: "table", build: table, at: [0, 0.89, 0.12], offset: [0, 0.35, 0.4], move: (t) => ({ ry: spin(t) }), children: [{ sys: "chuck", build: flange, offset: [0, 0.35, 0] }] },
    { sys: "ram", part: "carriage", build: saddle, offset: [0, 0.8, 0.1], move: (t) => ({ x: across(t) }), children: [
      { sys: "ram", part: "ram", at: [0, 1.8, 0.12], offset: [0, 0, 0.2], move: (t) => ({ y: lift(t) }), children: [
        { sys: "ram", build: ramCover, shell: true, offset: [0, 0, 0.8] },
        { sys: "ram", build: ramInside, inner: true },
        { sys: "turret", build: turretBody, offset: [0, -0.1, 0] },
        { sys: "turret", build: turretDisc, offset: [0, -0.3, 0], move: (t) => ({ ry: (Math.PI / 3) * track(t, [[12, 0], [13.2, 1], [22, 1], [23.4, 0]]) }) },
      ] },
    ] },
    { sys: "coolant", build: tank(0, -1.55, 1.8, 0.5), inner: true, offset: [0, 0, -1.3] },
    { sys: "coolant", offset: [-0.9, 0, 0.6], build: (b) => {
      b.box("housingDark", 0.5, 0.14, 1.5, -1.5, 0.1, 0.2, { ch: 0.02 });
      for (let i = 0; i < 12; i++) b.box("steel", 0.4, 0.02, 0.025, -1.5, 0.245, -0.45 + i * 0.12);
    } },
    { sys: "enclosure", build: lampBar(0, 2.66, 0.9, 1.6), offset: [0, 1.7, 0.6] },
    { sys: "enclosure", shell: true, offset: [0, 2.2, 0], build: hood({ of: "vertical-turning-lathe", w: 2.7, h: 2.75, d: 2.5, open: [0, 0.8, 1.7, 1.7], hump: [0.2, 0, 1.5, 0.9, 0.62] }) },
    { sys: "enclosure", shell: true, offset: [0, 0, 1.8], build: doors(0, 0.8, 1.7, 1.7, 1.27, 2, "vertical-turning-lathe") },
    ...cabinet(1.8, 0.1, 0.72, 2.1, 1.6, [1, 0, 0], "vertical-turning-lathe"),
  ],
};
