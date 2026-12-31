import type { BuildFn } from "@/features/factory/core/builder";
import type { MachineModel } from "../types";
import { cabinet, feet, tank } from "./common";
import { ballScrew, rails, servo, track } from "./kit";

/* Light from a cabinet travels through a glass fibre to the head and melts a slot in the sheet.
   Cycle: 0 pierce and cut, 17 lift, 18 exchange the tables, 23 repeat. */
const L = 3.0;
const SHEET = 0.94;
const bed: BuildFn = (b) => {
  for (const s of [-1, 1]) {
    b.box("housingDark", L + 0.5, 0.62, 0.26, 0, 0.1, s * 0.98, { ch: 0.03 });
    b.box("silver", L + 0.3, 0.05, 0.06, 0, 1.05, s * 0.98, { ch: 0.008 });
    b.box("housingDark", L + 0.4, 0.33, 0.16, 0, 0.72, s * 0.98, { ch: 0.02 });
  }
  for (const s of [-1, 1]) b.box("housingDark", 0.16, 0.5, 1.8, s * (L / 2 + 0.16), 0.1, 0, { ch: 0.02 });
  feet(b, [-1.6, 0, 1.6], [-0.98, 0.98]);
};
const slats: BuildFn = (b) => {
  for (const s of [-1, 1]) b.box("steelDark", L, 0.12, 0.06, 0, SHEET - 0.18, s * 0.8, { ch: 0.01 });
  for (let i = 0; i < 26; i++) {
    b.box("steel", 0.008, 0.12, 1.56, -1.42 + i * 0.114, SHEET - 0.14, 0);
  }
};
/** Nested parts: position, half size, kind. The head visits them in this order. */
const parts: [number, number, number, "plate" | "ring" | "bracket"][] = [
  [-1.1, -0.42, 0.24, "plate"], [-1.1, 0.4, 0.24, "ring"], [-0.36, 0.4, 0.24, "bracket"], [-0.36, -0.42, 0.24, "ring"],
  [0.38, -0.42, 0.24, "bracket"], [0.38, 0.4, 0.24, "plate"], [1.1, 0.4, 0.24, "ring"], [1.1, -0.42, 0.24, "plate"],
];
const sheet: BuildFn = (b) => b.box("silver", 2.86, 0.008, 1.5, 0, SHEET, 0);
const outline = (i: number): BuildFn => (b) => {
  const [x, z, r, kind] = parts[i];
  const y = SHEET + 0.0085;
  if (kind === "ring") {
    b.torus("graphite", r, 0.005, x, y, z, "y");
    b.torus("graphite", r * 0.55, 0.005, x, y, z, "y");
  } else {
    for (const s of [-1, 1]) {
      b.box("graphite", r * 2, 0.003, 0.009, x, y, z + s * r * 0.9);
      b.box("graphite", 0.009, 0.003, r * 1.8, x + s * r, y, z);
    }
    if (kind === "plate") for (const s of [-1, 1]) for (const q of [-1, 1]) b.torus("graphite", 0.035, 0.004, x + s * r * 0.6, y, z + q * r * 0.52, "y");
    else b.box("graphite", r, 0.003, r * 0.8, x + r * 0.2, y, z);
  }
};
const beam: BuildFn = (b) => {
  b.box("housing", 0.36, 0.26, 2.1, 0, 1.24, 0, { ch: 0.05 });
  for (const s of [-1, 1]) {
    b.box("housingDark", 0.44, 0.2, 0.2, 0, 1.08, s * 0.98, { ch: 0.03 });
    b.box("steel", 0.34, 0.05, 0.12, 0, 1.06, s * 0.98, { ch: 0.008 });
  }
};
const beamInside: BuildFn = (b) => {
  b.box("silver", 0.05, 0.05, 1.8, 0.2, 1.42, 0, { ch: 0.006 });
  b.box("silver", 0.05, 0.05, 1.8, 0.2, 1.26, 0, { ch: 0.006 });
  ballScrew(b, "z", 1.7, [0.1, 1.38, 0], { r: 0.022 });
  servo(b, "z", [0.05, 1.38, 0.86], { r: 0.07, len: 0.16 });
  for (const s of [-1, 1]) servo(b, "y", [-0.1, 1.28, s * 0.98], { r: 0.06, len: 0.2 });
};
/* Head: the origin is the nozzle tip. */
const headCover: BuildFn = (b) => b.box("housing", 0.2, 0.46, 0.22, 0, 0.2, 0, { ch: 0.03 });
const head: BuildFn = (b) => {
  b.cyl("copper", 0.012, 0.05, 0, 0, 0, { seg: 20, top: 0.036 });
  b.cyl("white", 0.04, 0.03, 0, 0.05, 0, { seg: 22 });
  b.cyl("steel", 0.055, 0.12, 0, 0.08, 0, { seg: 26 });
  b.cyl("glass", 0.05, 0.012, 0, 0.21, 0, { seg: 24 });
  b.cyl("steel", 0.062, 0.2, 0, 0.23, 0, { seg: 26 });
  b.cyl("glass", 0.05, 0.02, 0, 0.45, 0, { seg: 24 });
  b.cyl("steelDark", 0.045, 0.16, 0, 0.48, 0, { seg: 22, top: 0.026 });
  b.pipe("amber", 0.014, [[0, 0.62, 0], [0, 0.86, 0], [-0.16, 0.9, 0], [-0.4, 0.8, 0]], { bend: 0.1 });
};
const beamLight: BuildFn = (b) => {
  b.cyl("lamp", 0.002, 0.034, 0, -0.034, 0, { seg: 8, top: 0.004 });
  for (let i = 0; i < 9; i++) b.bar("lampWarm", 0.0016, [0, -0.045, 0], [Math.cos(i * 0.7) * 0.03 * (1 + (i % 3)), -0.12 - (i % 4) * 0.02, Math.sin(i * 0.7) * 0.03 * (1 + (i % 3))], 4);
};
const source: BuildFn = (b) => {
  b.box("steel", 0.7, 1.3, 0.02, -2.42, 0.2, -1.2);
  for (let i = 0; i < 5; i++) {
    b.box("graphite", 0.62, 0.17, 0.42, -2.42, 0.28 + i * 0.22, -0.96, { ch: 0.012 });
    b.torus("amber", 0.07, 0.01, -2.56, 0.37 + i * 0.22, -0.74, "z");
    b.box("iceLight", 0.05, 0.01, 0.006, -2.24, 0.42 + i * 0.22, -0.747);
  }
};
const sourceShell: BuildFn = (b) => {
  for (const s of [-1, 1]) b.box("housing", 0.025, 1.55, 0.8, -2.42 + s * 0.4, 0.1, -0.94);
  for (const s of [-1, 1]) b.box("housing", 0.8, 1.55, 0.025, -2.42, 0.1, -0.94 + s * 0.4);
  b.box("housing", 0.84, 0.035, 0.84, -2.42, 1.65, -0.94, { ch: 0.01 });
  b.box("cobalt", 0.81, 0.05, 0.012, -2.42, 1.3, -0.52);
};
const fibre: BuildFn = (b) => {
  b.pipe("amber", 0.016, [[-2.42, 1.4, -0.9], [-2.42, 1.95, -0.9], [-1.7, 1.95, -1.12], [-0.5, 1.5, -1.12], [-0.5, 1.2, -1.12]], { bend: 0.2 });
  for (let i = 0; i < 22; i++) b.box("graphite", 0.05, 0.09, 0.12, -1.5 + i * 0.075, 1.1, -1.18, { ch: 0.006 });
};
const cover: BuildFn = (b) => {
  const [w, z0, z1, h] = [L + 0.9, -1.36, 1.36, 2.2];
  for (const s of [-1, 1]) {
    b.box("housing", 0.04, h - 1.12, z1 - z0, (s * w) / 2, 1.12, 0, { ch: 0.01 });
    for (const q of [-1, 1]) b.box("housing", 0.04, 1.02, 0.34, (s * w) / 2, 0.1, q * 1.19);
  }
  b.box("housing", w, h - 0.1, 0.03, 0, 0.1, z0);
  b.box("housing", w + 0.04, 0.05, z1 - z0 + 0.04, 0, h, 0, { ch: 0.012 });
  b.box("housing", w, 0.85, 0.05, 0, 0.1, z1, { ch: 0.012 });
  b.box("cobalt", w + 0.01, 0.16, 0.06, 0, 0.16, z1 + 0.004, { ch: 0.01 });
  b.box("housing", w, 0.22, 0.05, 0, h - 0.22, z1, { ch: 0.012 });
  for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) b.box("housing", 0.4, 1.1, 0.05, x, 0.93, z1, { ch: 0.012 });
};
const windows: BuildFn = (b) => {
  for (const s of [-1, 1]) {
    b.box("glass", 1.44, 0.94, 0.014, s * 0.775, 0.99, 1.38);
    for (const y of [0.94, 1.94]) b.box("steelDark", 1.54, 0.06, 0.036, s * 0.775, y, 1.38, { ch: 0.006 });
    for (const x of [0.03, 1.52]) b.box("steelDark", 0.06, 1.06, 0.036, s * x, 0.94, 1.38, { ch: 0.006 });
  }
};
const exchange: BuildFn = (b) => {
  for (const s of [-1, 1]) {
    b.box("housingDark", L, 0.12, 0.1, 3.72, 0.7, s * 0.9, { ch: 0.02 });
    for (const x of [2.4, 3.72, 5.04]) b.box("housingDark", 0.12, 0.68, 0.12, x, 0.04, s * 0.9, { ch: 0.02 });
  }
};
const CUT = 1.95;
const where = (t: number) => {
  const k = Math.min(parts.length - 1, Math.floor(t / CUT));
  const u = (t - k * CUT) / CUT;
  const [x, z, r] = parts[k];
  const n = parts[Math.min(parts.length - 1, k + 1)];
  if (u > 0.86) {
    const m = track(u, [[0.86, 0], [1, 1]]);
    return { x: x + r + (n[0] + n[2] - x - r) * m, z: z + (n[1] - z) * m };
  }
  const a = (u / 0.86) * Math.PI * 2;
  return { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r };
};
const cutting = (t: number) => t < parts.length * CUT && (t % CUT) / CUT < 0.86;
const at = (t: number) => (t < 15.6 ? where(t) : { x: track(t, [[15.6, 1.34], [17.6, -1.5], [22, -1.5], [23, -0.86]]), z: track(t, [[15.6, -0.42], [17, 0], [22, 0], [23, -0.42]]) });
const shuttle = (t: number) => 3.72 * track(t, [[17.6, 0], [20, 1], [20.2, 1], [22.4, 0]]);

export const fibreLaserCutter: MachineModel = {
  slug: "fibre-laser-cutter",
  systems: ["head", "source", "gantry", "sheet", "shuttle", "extraction", "structure", "control", "enclosure"],
  cycle: 23,
  steps: [{ at: 0, sys: "head" }, { at: 5.85, sys: "gantry" }, { at: 11.7, sys: "sheet" }, { at: 17.6, sys: "shuttle" }],
  size: [7.4, 2.4, 3.0],
  centre: [1.2, 1.05, 0],
  azimuth: 0.36,
  nodes: [
    { sys: "structure", build: bed },
    { sys: "shuttle", build: slats, offset: [0, 0.2, 0], move: (t) => ({ x: shuttle(t) }), children: [
      { sys: "sheet", build: sheet, offset: [0, 0.25, 0] },
      ...parts.map((_, i) => ({ sys: "sheet", build: outline(i), offset: [0, 0.25, 0] as [number, number, number], move: (t: number) => ({ s: t > (i + 0.86) * CUT ? 1 : 0 }) })),
    ] },
    { sys: "shuttle", build: slats, at: [3.72, -0.14, 0], offset: [0.8, 0, 0], move: (t) => ({ x: -shuttle(t), y: 0.14 * track(t, [[17.6, 0], [17.9, -1], [19.7, -1], [20, 1], [20.2, 1], [20.5, -1], [22.1, -1], [22.4, 0]]) }), children: [{ sys: "sheet", build: sheet }] },
    { sys: "shuttle", build: exchange, offset: [0.8, 0, 0] },
    { sys: "gantry", part: "saddle", build: beam, shell: true, offset: [0, 0.6, 0], move: (t) => ({ x: at(t).x - 0.32 }) },
    { sys: "gantry", part: "saddle", build: beamInside, inner: true, offset: [0, 0.6, 0], move: (t) => ({ x: at(t).x - 0.32 }) },
    { sys: "head", part: "saddle", offset: [0, 0.6, 0], move: (t) => ({ x: at(t).x }), children: [
      { sys: "head", part: "head", at: [0, SHEET + 0.042, 0], offset: [0.3, 0, 0], move: (t) => ({ z: at(t).z, y: cutting(t) ? 0 : 0.07 }), children: [
        { sys: "head", build: headCover, shell: true, offset: [0.3, 0, 0] },
        { sys: "head", build: head },
        { sys: "head", build: beamLight, move: (t) => ({ s: cutting(t) ? 1 : 0, ry: Math.floor(t * 20) * 1.1 }) },
      ] },
    ] },
    { sys: "source", build: source, inner: true, offset: [-0.7, 0, 0] },
    { sys: "source", build: sourceShell, shell: true, offset: [-1.5, 0, 0] },
    { sys: "source", build: fibre, offset: [0, 0.7, -0.6] },
    { sys: "extraction", offset: [0, -0.02, 0], build: (b) => {
      for (let i = 0; i < 5; i++) b.prism("slateDark", [[-0.28, 0], [0.28, 0], [0.12, -0.3], [-0.12, -0.3]], 1.6, -1.24 + i * 0.62, 0.62, 0);
      b.pipe("steel", 0.1, [[-1.3, 0.24, 0], [1.3, 0.24, 0], [1.3, 0.24, -1.7], [0.2, 0.24, -1.7]], { bend: 0.2 });
    } },
    { sys: "extraction", inner: true, offset: [0, 0, -1], build: (b) => {
      b.box("housingDark", 0.9, 1.5, 0.7, -0.4, 0.04, -1.86, { ch: 0.03 });
      for (let i = 0; i < 3; i++) b.cyl("white", 0.1, 0.5, -0.66 + i * 0.26, 0.8, -1.48, { seg: 20 });
      b.cyl("cobalt", 0.16, 0.24, -0.4, 1.54, -1.86, { seg: 26 });
    } },
    { sys: "source", inner: true, build: tank(-2.42, -1.8, 0.8, 0.6), offset: [-0.7, 0, -0.5] },
    { sys: "gantry", inner: true, offset: [0, 0.1, 0], build: (b) => rails(b, "x", L, [0, 1.02, 0], 1.84) },
    { sys: "enclosure", build: cover, shell: true, offset: [0, 1.8, 0] },
    { sys: "enclosure", build: windows, shell: true, offset: [0, 0, 1.5] },
    ...cabinet(-2.42, 0.9, 0.72, 1.8, 0.8, [-0.8, 0, 0.4]),
  ],
};
