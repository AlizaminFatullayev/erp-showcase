import type { BuildFn } from "@/features/factory/core/builder";
import type { MachineModel } from "../types";
import { cabinet, casting, doors, hood, lampBar } from "./common";
import { ballScrew, rails, servo, track } from "./kit";

/* A brass wire never touches the part. Sparks across a gap of hundredths of a millimetre cut it under water.
   Cycle: 0 fill, 3 thread the wire, 6 cut the contour, 20 drain, 24 repeat. */
const WX = 0;
const WZ = 0.25;
const TOP = 1.46;
const LOW = 1.0;
const frame: BuildFn = (b) => {
  b.box("housingDark", 1.7, 1.9, 0.42, 0, 0.46, -0.72, { ch: 0.05 });
  for (let i = 0; i < 3; i++) b.box("graphite", 0.42, 0.5, 0.02, -0.52 + i * 0.52, 0.8, -0.94);
};
const tub: BuildFn = (b) => {
  for (const s of [-1, 1]) b.box("steelDark", 0.03, 0.82, 1.24, s * 0.74, 0.78, 0.22);
  for (const z of [-0.4, 0.84]) b.box("glass", 1.48, 0.82, 0.02, 0, 0.78, z);
  b.box("steelDark", 1.5, 0.04, 1.26, 0, 0.75, 0.22);
};
const water: BuildFn = (b) => b.box("glass", 1.43, 0.56, 1.19, 0, 0, 0);
const tableFrame: BuildFn = (b) => {
  for (const s of [-1, 1]) {
    b.box("steel", 0.12, 0.08, 1.0, s * 0.5, 1.06, 0.24, { ch: 0.01 });
    for (const z of [-0.18, 0.66]) b.box("steelDark", 0.09, 0.28, 0.09, s * 0.5, 0.79, z);
  }
  b.box("steel", 1.1, 0.08, 0.11, 0, 1.06, 0.72, { ch: 0.01 });
};
/* The die plate; its middle is where the contour is cut. */
const plate: BuildFn = (b) => {
  const [w, d, h, hole] = [0.86, 0.72, 0.13, 0.2];
  for (const s of [-1, 1]) {
    b.box("silver", (w - hole * 2) / 2, h, d, s * (hole + (w - hole * 2) / 4), 1.14, 0.25, { ch: 0.006 });
    b.box("silver", hole * 2, h, (d - hole * 2) / 2, 0, 1.14, 0.25 + s * (hole + (d - hole * 2) / 4), { ch: 0.006 });
    for (const z of [-0.02, 0.52]) b.cyl("charcoal", 0.022, 0.003, s * 0.36, 1.27, z, { seg: 16 });
  }
};
const slug: BuildFn = (b) => {
  b.cyl("silver", 0.13, 0.13, 0, 1.14, 0.25, { seg: 40 });
  for (let i = 0; i < 6; i++) b.turn([0, 1.14, 0.25], [0, (i * Math.PI) / 3, 0], () => b.box("silver", 0.08, 0.13, 0.07, 0.15, 0, 0, { ch: 0.01 }));
};
const upperHead: BuildFn = (b) => {
  b.box("housing", 0.36, 0.86, 0.34, WX, TOP + 0.16, WZ - 0.05, { ch: 0.04 });
  b.box("housing", 0.32, 0.3, 0.6, WX, TOP + 0.6, WZ - 0.45, { ch: 0.03 });
};
const guides: BuildFn = (b) => {
  b.cyl("steel", 0.075, 0.12, WX, TOP + 0.04, WZ, { seg: 26 });
  b.cyl("white", 0.05, 0.05, WX, TOP - 0.01, WZ, { seg: 24, top: 0.066 });
  b.cyl("brass", 0.022, 0.03, WX, TOP - 0.035, WZ, { seg: 16 });
};
const lowerArm: BuildFn = (b) => {
  b.box("steel", 0.14, 0.12, 0.86, WX, LOW - 0.18, WZ - 0.42, { ch: 0.02 });
  b.cyl("steel", 0.075, 0.12, WX, LOW - 0.1, WZ, { seg: 26 });
  b.cyl("white", 0.066, 0.05, WX, LOW + 0.02, WZ, { seg: 24, top: 0.05 });
  b.cyl("steelDark", 0.05, 0.03, WX, LOW - 0.12, WZ - 0.0, { axis: "x", seg: 20 });
};
const wirePath: BuildFn = (b) => {
  const r = 0.0035;
  b.bar("amberLight", r, [WX, LOW - 0.1, WZ], [WX, TOP + 0.55, WZ]);
  b.bar("brass", r, [WX, TOP + 0.55, WZ], [WX - 0.14, TOP + 0.74, WZ + 0.02]);
  b.bar("brass", r, [WX - 0.14, TOP + 0.74, WZ + 0.02], [WX - 0.44, TOP + 0.72, WZ - 0.32]);
  b.bar("brass", r, [WX, LOW - 0.1, WZ], [WX, LOW - 0.12, -0.5]);
};
const rollers: BuildFn = (b) => {
  for (const [x, y, rr] of [[-0.03, 0.56, 0.032], [-0.14, 0.7, 0.045], [0.08, 0.7, 0.04]] as const) {
    b.cyl("steel", rr, 0.03, WX + x, TOP + y, WZ + 0.02, { axis: "z", seg: 24 });
    b.cyl("brass", rr * 0.4, 0.05, WX + x, TOP + y, WZ + 0.02, { axis: "z", seg: 14 });
  }
};
const spool: BuildFn = (b) => {
  b.cyl("brass", 0.13, 0.13, 0, 0, 0, { axis: "z", seg: 36 });
  for (const s of [-1, 1]) b.cyl("steelDark", 0.18, 0.014, 0, 0, s * 0.07, { axis: "z", seg: 36 });
  for (let i = 0; i < 5; i++) b.cyl("charcoal", 0.022, 0.016, Math.cos(i * 1.257) * 0.09, Math.sin(i * 1.257) * 0.09, 0.0775, { axis: "z", seg: 14 });
};
const spark: BuildFn = (b) => {
  for (let i = 0; i < 6; i++) b.ball("lampWarm", 0.006 + (i % 3) * 0.002, 0.006 * ((i % 3) - 1), 0.012 + i * 0.022, 0.006 * ((i % 2) * 2 - 1));
};
const takeUp: BuildFn = (b) => {
  b.box("housingDark", 0.3, 0.34, 0.24, WX, 0.72, -0.5, { ch: 0.03 });
  for (const s of [-1, 1]) b.cyl("steel", 0.06, 0.05, WX + s * 0.062, 0.93, -0.36, { axis: "x", seg: 24 });
  b.box("graphite", 0.34, 0.4, 0.3, -1.08, 0.04, -0.6, { ch: 0.02 });
};
const dielectric: BuildFn = (b) => {
  b.box("slateDark", 1.0, 0.86, 0.62, -0.6, 0.04, -1.38, { ch: 0.03 });
  for (const x of [-0.84, -0.42]) {
    b.cyl("white", 0.16, 0.52, x, 0.92, -1.38, { seg: 30 });
    b.cyl("steelDark", 0.17, 0.03, x, 1.44, -1.38, { seg: 30 });
  }
  b.cyl("cobalt", 0.17, 1.1, 0.32, 0.06, -1.38, { seg: 28 });
  b.sphere("cobalt", 0.17, 0.32, 1.16, -1.38, 0.6);
  b.pipe("silver", 0.026, [[0.32, 1.26, -1.38], [0.32, 1.42, -1.38], [0.62, 1.42, -1.1], [0.62, 0.9, -1.0], [0.62, 0.9, -0.42]], { flange: "steel" });
};
/** Closed contour with six lobes, followed once during the cut. */
const path = (t: number) => {
  const a = Math.min(1, Math.max(0, (t - 7) / 12.5)) * Math.PI * 2;
  const r = 0.155 + 0.022 * Math.cos(a * 6);
  const on = track(t, [[6, 0], [7, 1], [19.5, 1], [20.4, 0]]);
  return { x: Math.cos(a) * r * on, z: Math.sin(a) * r * on };
};
const wired = (t: number) => (t > 5 && t < 20.6 ? 1 : 0);

export const wireEdmMachine: MachineModel = {
  slug: "wire-edm-machine",
  systems: ["wire", "guides", "workpiece", "tank", "axes", "dielectric", "structure", "control", "enclosure"],
  cycle: 24,
  steps: [{ at: 0, sys: "tank" }, { at: 3, sys: "wire" }, { at: 6, sys: "guides" }, { at: 20, sys: "dielectric" }],
  size: [3.4, 2.8, 2.7],
  centre: [0.2, 1.3, -0.1],
  nodes: [
    { sys: "structure", build: casting(2.0, 0.4, 1.9) },
    { sys: "structure", build: frame, offset: [0, 0, -1.1] },
    { sys: "tank", build: tub, shell: true, offset: [0, 0, 0.8] },
    { sys: "tank", build: water, at: [0, 0.8, 0.22], offset: [0, 0, 0.8], move: (t) => ({ y: track(t, [[0, -0.54], [3, 0], [20.4, 0], [23.6, -0.54]]), s: t > 0.3 && t < 23.3 ? 1 : 0 }) },
    { sys: "workpiece", build: tableFrame, offset: [0, 0.1, 0.3] },
    { sys: "workpiece", build: plate, offset: [0, 0.4, 0.3] },
    { sys: "workpiece", build: slug, offset: [0, 0.62, 0.3] },
    { sys: "axes", inner: true, offset: [0, 0.4, -0.5], build: (b) => {
      rails(b, "x", 1.4, [0, 2.38, -0.72], 0.26);
      ballScrew(b, "x", 1.2, [0, 2.42, -0.72], { r: 0.024, nut: 0 });
      servo(b, "x", [0.68, 2.42, -0.72], { r: 0.065, len: 0.18 });
      ballScrew(b, "z", 0.8, [0.36, 0.6, -0.1], { r: 0.024, nut: 0 });
    } },
    { sys: "guides", part: "head", move: path, children: [
      { sys: "guides", build: upperHead, shell: true, offset: [0, 0.7, 0] },
      { sys: "guides", build: guides, offset: [0, 0.35, 0] },
      { sys: "guides", build: lowerArm, offset: [0, -0.1, 0] },
      { sys: "wire", build: rollers, inner: true, offset: [0, 0.6, 0.2] },
      { sys: "wire", build: wirePath, move: (t) => ({ s: wired(t) }) },
      { sys: "wire", build: spark, at: [WX, 1.14, WZ], move: (t) => ({ s: t > 7 && t < 19.5 ? 0.6 + 0.6 * Math.abs(Math.sin(t * 37)) : 0, ry: t * 11 }) },
    ] },
    { sys: "wire", build: spool, at: [-0.46, 2.18, -0.06], offset: [-0.5, 0.5, 0], move: (t) => ({ rz: t * 1.4 }) },
    { sys: "wire", build: takeUp, inner: true, offset: [-0.3, 0, -0.6] },
    { sys: "dielectric", build: dielectric, offset: [0, 0, -1] },
    { sys: "enclosure", build: lampBar(0, 2.5, 0.7, 1.4), offset: [0, 1.5, 0.4] },
    { sys: "enclosure", shell: true, offset: [0, 1.9, 0], build: hood({ of: "wire-edm-machine", w: 2.2, h: 2.2, d: 2.0, open: [0, 0.8, 1.6, 1.45] }) },
    { sys: "enclosure", shell: true, offset: [0, 0, 1.5], build: doors(0, 0.8, 1.6, 1.45, 1.02, 2, "wire-edm-machine") },
    ...cabinet(1.55, 0, 0.72, 2.0, 1.6, [1, 0, 0], "wire-edm-machine"),
  ],
};
