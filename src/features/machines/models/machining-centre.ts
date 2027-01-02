import type { BuildFn } from "@/features/factory/core/builder";
import { stackLight } from "@/features/factory/objects/equipment";
import type { MachineModel } from "../types";
import { ballScrew, bearing, between, clamp, panel, rails, servo, switchgear, toolHolder, track } from "./kit";

/** Centre line of the spindle. */
const CX = -0.3;
const CZ = 0.12;
/** Height of the spindle nose while cutting and while a tool is exchanged. */
const CUT = 1.41;
const SWAP = 1.6;

/* Cycle: 0 mill, 9 retract and exchange, 14.5 drill, 21.5 exchange back, 26 repeat. */
const S1 = 10;
const S2 = 22;
const swap = (t: number) => (t < 18 ? t - S1 : t - S2);

const bed: BuildFn = (b) => {
  b.box("housingDark", 2.6, 0.22, 1.9, CX, 0.04, 0, { ch: 0.04 });
  for (const x of [-0.62, 0.62]) b.box("housingDark", 0.3, 0.4, 1.86, CX + x, 0.22, 0, { ch: 0.03 });
  b.box("housingDark", 1.5, 0.3, 0.16, CX, 0.24, 0.84, { ch: 0.02 });
  for (const z of [-0.35, 0.35]) b.box("graphite", 0.96, 0.18, 0.05, CX, 0.24, z);
  for (const x of [-1.1, 1.1]) for (const z of [-0.8, 0.8]) {
    b.cyl("steelDark", 0.1, 0.04, CX + x, 0, z, { seg: 14 });
    b.cyl("steel", 0.03, 0.12, CX + x, 0.02, z, { seg: 6 });
  }
};
const column: BuildFn = (b) => {
  b.prism("housingDark", [[-0.62, 0], [0.62, 0], [0.46, 0.55], [0.46, 1.85], [-0.46, 1.85], [-0.46, 0.55]], 0.42, CX, 0.6, -0.72);
  for (const x of [-0.24, 0.24]) b.box("housingDark", 0.1, 1.7, 0.06, CX + x, 0.72, -0.49, { ch: 0.01 });
  for (let i = 0; i < 4; i++) b.box("graphite", 0.7, 0.24, 0.02, CX, 0.85 + i * 0.36, -0.94);
  for (const x of [-0.24, 0.24]) b.box("silver", 0.06, 1.55, 0.055, CX + x, 0.82, -0.435, { ch: 0.008 });
};
const yAxis: BuildFn = (b) => {
  rails(b, "z", 1.5, [CX, 0.62, 0.05], 1.24);
  ballScrew(b, "z", 1.35, [CX, 0.6, 0.02], { r: 0.035, nut: 0.1 });
  servo(b, "z", [CX, 0.6, 0.72], { r: 0.09, len: 0.26 });
};
const zAxis: BuildFn = (b) => {
  ballScrew(b, "y", 1.45, [CX, 1.6, -0.43], { r: 0.034 });
  servo(b, "y", [CX, 2.36, -0.43], { r: 0.095, len: 0.32 });
  b.box("steelDark", 0.32, 0.05, 0.24, CX, 2.31, -0.45, { ch: 0.01 });
};
const saddle: BuildFn = (b) => {
  b.box("housingDark", 1.44, 0.13, 0.62, CX, 0.7, CZ, { ch: 0.02 });
  for (const x of [-0.62, 0.62]) for (const z of [-0.2, 0.2]) b.box("steel", 0.13, 0.07, 0.17, CX + x, 0.64, CZ + z, { ch: 0.01 });
};
const xAxis: BuildFn = (b) => {
  rails(b, "x", 1.5, [CX, 0.83, CZ], 0.44);
  ballScrew(b, "x", 1.4, [CX, 0.87, CZ], { r: 0.03, nut: 0 });
  servo(b, "x", [CX + 0.72, 0.87, CZ], { r: 0.08, len: 0.24 });
};
const table: BuildFn = (b) => {
  for (const x of [-0.3, 0.3]) for (const z of [-0.22, 0.22]) b.box("steel", 0.17, 0.06, 0.12, CX + x, 0.85, CZ + z, { ch: 0.01 });
  // slab built as strips so the T-slots are real gaps
  b.box("steel", 1.2, 0.05, 0.62, CX, 0.91, CZ, { ch: 0.01 });
  for (let i = 0; i < 5; i++) b.box("steel", 1.2, 0.05, 0.098, CX, 0.958, CZ - 0.248 + i * 0.124, { ch: 0.006 });
};
const fixture: BuildFn = (b) => {
  b.box("cobalt", 0.72, 0.07, 0.4, CX, 1.008, CZ, { ch: 0.015 });
  for (const z of [-0.165, 0.165]) b.box("cobalt", 0.56, 0.13, 0.07, CX, 1.07, CZ + z, { ch: 0.012 });
  for (const z of [-0.12, 0.12]) b.box("steel", 0.5, 0.09, 0.022, CX, 1.09, CZ + z);
  b.cyl("silver", 0.018, 0.22, CX, 1.12, CZ + 0.28, { axis: "z", seg: 10 });
  b.cyl("steelDark", 0.035, 0.04, CX, 1.12, CZ + 0.39, { axis: "z", seg: 6 });
  for (const x of [-0.31, 0.31]) b.cyl("steelDark", 0.028, 0.03, CX + x, 1.078, CZ, { seg: 6 });
};
const workpiece: BuildFn = (b) => {
  const w = 0.46, d = 0.216, y = 1.1;
  b.box("silver", w, 0.09, d, CX, y, CZ);
  for (const z of [-0.09, 0.09]) b.box("silver", w, 0.055, 0.036, CX, y + 0.09, CZ + z);
  for (const x of [-0.185, 0.185]) b.box("silver", 0.09, 0.055, d - 0.072, CX + x, y + 0.09, CZ);
  b.cyl("silver", 0.034, 0.045, CX, y + 0.09, CZ, { seg: 20 });
  for (const x of [-0.185, 0.185]) for (const z of [-0.06, 0.06]) b.cyl("charcoal", 0.013, 0.002, CX + x, y + 0.1445, CZ + z, { seg: 14 });
};
/* Head: the origin is the spindle nose. */
const head: BuildFn = (b) => {
  b.prism("housing", [[-0.27, 0.1], [0.27, 0.1], [0.27, 0.62], [0.2, 0.72], [-0.2, 0.72], [-0.27, 0.62]], 0.36, 0, 0, 0.0);
  b.box("housing", 0.56, 0.5, 0.2, 0, 0.14, -0.27, { ch: 0.02 });
  for (let i = 0; i < 3; i++) b.box("housingDark", 0.3, 0.014, 0.01, 0, 0.3 + i * 0.05, 0.182);
};
const headSlide: BuildFn = (b) => {
  for (const x of [-0.24, 0.24]) for (const y of [0.16, 0.46]) b.box("steel", 0.13, 0.17, 0.08, x, y, -0.41, { ch: 0.01 });
  b.box("steelDark", 0.2, 0.18, 0.1, 0, 0.3, -0.42, { ch: 0.01 });
  b.cyl("brass", 0.062, 0.14, 0, 0.32, -0.55, { seg: 18 });
};
export const spindleBody: BuildFn = (b) => {
  b.cyl("steel", 0.115, 0.1, 0, 0.02, 0, { seg: 28, top: 0.135 });
  b.cyl("steelDark", 0.09, 0.03, 0, -0.005, 0, { seg: 28 });
  for (let i = 0; i < 8; i++) b.cyl("steelDark", 0.009, 0.012, Math.cos(i * 0.785) * 0.102, 0.012, Math.sin(i * 0.785) * 0.102, { seg: 6 });
};
export const spindleShaft: BuildFn = (b) => {
  b.cyl("silver", 0.05, 0.6, 0, 0.02, 0, { seg: 24 });
  b.cyl("silver", 0.064, 0.06, 0, 0.04, 0, { seg: 24 });
  b.cyl("steel", 0.06, 0.05, 0, 0.36, 0, { seg: 20 });
  for (let i = 0; i < 9; i++) b.torus("steelDark", 0.028, 0.006, 0, 0.42 + i * 0.022, 0, "y");
  b.box("brass", 0.014, 0.03, 0.03, 0.055, 0.0, 0);
  b.box("brass", 0.014, 0.03, 0.03, -0.055, 0.0, 0);
};
export const spindleBearings: BuildFn = (b) => {
  for (const y of [0.14, 0.2, 0.31, 0.56]) bearing(b, "y", 0.095, [0, y, 0]);
  for (const a of [0, 1, 2, 3]) b.bar("copper", 0.007, [Math.cos(a * 1.57) * 0.115, 0.12, Math.sin(a * 1.57) * 0.115], [Math.cos(a * 1.57) * 0.115, 0.58, Math.sin(a * 1.57) * 0.115]);
};
export const spindleMotor: BuildFn = (b) => {
  b.cyl("steel", 0.14, 0.03, 0, 0.72, 0, { seg: 28 });
  b.cyl("cobalt", 0.125, 0.3, 0, 0.75, 0, { seg: 28 });
  for (let i = 0; i < 18; i++) b.box("cobaltDark", 0.014, 0.26, 0.03, Math.cos((i / 18) * 6.283) * 0.128, 0.77, Math.sin((i / 18) * 6.283) * 0.128, { ry: -(i / 18) * 6.283 + Math.PI / 2 });
  b.cyl("charcoal", 0.122, 0.05, 0, 1.05, 0, { seg: 28 });
  b.box("graphite", 0.1, 0.12, 0.08, 0.16, 0.86, 0, { ch: 0.01 });
};
const drawbar: BuildFn = (b) => {
  b.cyl("steelDark", 0.05, 0.06, 0, 0.64, 0, { seg: 16 });
};
/* Tool magazine: the disc turns about x, the ready position is at the bottom. */
const MAG: [number, number, number] = [-1.3, 1.95, CZ];
const magazineFrame: BuildFn = (b) => {
  b.box("housingDark", 0.12, 0.62, 0.3, -1.5, 1.66, -0.35, { ch: 0.02 });
  b.box("housingDark", 0.12, 0.2, 0.6, -1.5, 1.86, -0.12, { ch: 0.02 });
  servo(b, "x", [-1.5, 1.95, CZ], { r: 0.07, len: 0.16, dir: -1 });
  b.box("housingDark", 0.5, 0.16, 0.2, -0.94, 1.9, -0.28, { ch: 0.02 });
  b.cyl("steelDark", 0.06, 0.26, -0.81, 1.68, CZ, { seg: 18 });
  b.box("housingDark", 0.16, 0.12, 0.5, -0.81, 1.92, -0.08, { ch: 0.02 });
};
const POTS = 16;
export const magazineDisc: BuildFn = (b) => {
  b.cyl("graphite", 0.27, 0.04, 0, 0, 0, { axis: "x", seg: 36 });
  b.cyl("steel", 0.09, 0.1, -0.02, 0, 0, { axis: "x", seg: 24 });
  b.torus("steel", 0.27, 0.012, 0.02, 0, 0, "x");
  for (let i = 0; i < POTS; i++)
    b.turn([0, 0, 0], [(i / POTS) * Math.PI * 2, 0, 0], () => {
      b.cyl("housing", 0.045, 0.1, 0, -0.35, 0, { seg: 14 });
      if (i === 0) return;
      b.at(0, -0.35, 0, 0, () => toolHolder(b, (["mill", "drill", "face", "drill"] as const)[i % 4], 0.13 + (i % 3) * 0.02));
    });
};
const readyTool = (kind: "mill" | "drill"): BuildFn => (b) => b.at(0, -0.35, 0, 0, () => toolHolder(b, kind));
const swapArm: BuildFn = (b) => {
  b.box("steelDark", 0.9, 0.05, 0.11, 0, 0, 0, { ch: 0.012 });
  b.cyl("steel", 0.075, 0.09, 0, -0.02, 0, { seg: 20 });
  for (const s of [-1, 1]) {
    b.box("steel", 0.1, 0.05, 0.03, s * 0.47, 0, 0.055, { ch: 0.006 });
    b.box("steel", 0.1, 0.05, 0.03, s * 0.47, 0, -0.055, { ch: 0.006 });
  }
};
const armTool = (kind: "mill" | "drill"): BuildFn => (b) => toolHolder(b, kind);

const coolant: BuildFn = (b) => {
  b.box("slateDark", 1.5, 0.2, 0.34, CX - 0.1, 0.02, -1.12, { ch: 0.02 });
  b.cyl("cobalt", 0.075, 0.24, CX - 0.6, 0.22, -1.12, { seg: 18 });
  b.cyl("charcoal", 0.075, 0.04, CX - 0.6, 0.46, -1.12, { seg: 18 });
  b.cyl("cobalt", 0.06, 0.2, CX - 0.35, 0.22, -1.12, { seg: 18 });
  b.cyl("steel", 0.08, 0.22, CX + 0.35, 0.22, -1.12, { seg: 18 });
  b.pipe("copper", 0.018, [[CX - 0.6, 0.36, -1.03], [CX - 0.6, 0.62, -1.03], [CX - 0.72, 0.62, -1.03], [CX - 0.72, 2.2, -1.03], [CX - 0.36, 2.2, -1.03]]);
};
const chips: BuildFn = (b) => {
  // auger along the front trough, then an inclined conveyor to the bin side
  b.turn([CX, 0.33, 0.62], [0, 0, 0], () => {
    b.cyl("steel", 0.025, 1.9, -0.1, 0, 0, { axis: "x", seg: 12 });
    for (let i = 0; i < 26; i++) b.cyl("steel", 0.075, 0.01, -1.0 + i * 0.07, 0, 0, { axis: "x", seg: 14 });
  });
  b.turn([-1.72, 0.36, 0.62], [0, 0, -0.62], () => {
    b.box("housingDark", 0.72, 0.13, 0.3, -0.2, -0.06, 0, { ch: 0.015 });
    for (let i = 0; i < 9; i++) b.box("steel", 0.02, 0.03, 0.24, -0.5 + i * 0.075, 0.07, 0);
  });
  b.box("housingDark", 0.24, 0.3, 0.34, -2.1, 0.5, 0.62, { ch: 0.02 });
};
const nozzles: BuildFn = (b) => {
  b.torus("copper", 0.15, 0.012, 0, 0.09, 0, "y");
  for (const a of [0.7, 2.44, 3.9, 5.5]) {
    const c = Math.cos(a), s = Math.sin(a);
    b.pipe("amber", 0.01, [[c * 0.15, 0.09, s * 0.15], [c * 0.17, 0.0, s * 0.17], [c * 0.09, -0.08, s * 0.09]], { bend: 0.03 });
  }
};
const jets: BuildFn = (b) => {
  for (const a of [0.7, 2.44, 3.9, 5.5]) b.bar("iceLight", 0.0035, [Math.cos(a) * 0.09, -0.08, Math.sin(a) * 0.09], [0, -0.165, 0], 5);
};
const cabinetInside: BuildFn = (b) => {
  b.turn([1.42, 0.68, -0.72], [0, 0, 0], () => switchgear(b, 0.56, 1.7, 0.24));
  b.pipe("charcoal", 0.03, [[1.2, 2.2, -0.4], [0.9, 2.2, -0.4], [0.9, 2.42, -0.4], [0.3, 2.42, -0.4]]);
};
const cabinetShell: BuildFn = (b) => {
  if (b.part("cnc-machining-centre.cabinet")) return;
  b.box("housing", 0.03, 1.95, 1.7, 1.77, 0.55, -0.1);
  b.box("housing", 0.03, 1.95, 1.7, 1.08, 0.55, -0.1);
  b.box("housing", 0.72, 0.04, 1.7, 1.42, 2.46, -0.1, { ch: 0.01 });
  b.box("housing", 0.72, 1.95, 0.03, 1.42, 0.55, -0.94);
  b.box("housing", 0.72, 1.95, 0.03, 1.42, 0.55, 0.74);
  b.box("graphite", 0.7, 0.5, 1.66, 1.42, 0.05, -0.1, { ch: 0.03 });
  for (let i = 0; i < 6; i++) b.box("housingDark", 0.012, 0.022, 0.5, 1.79, 0.8 + i * 0.05, -0.2);
  b.box("cobalt", 0.72, 0.05, 0.01, 1.42, 1.12, 0.758);
};
const hmi: BuildFn = (b) => {
  b.at(1.42, 1.3, 0.79, 0, () => panel(b, 0.54, 0.86));
  stackLight(b, 1.62, 2.5, 0.4);
};
const enclosure: BuildFn = (b) => {
  if (b.part("cnc-machining-centre.hood")) return;
  // side walls
  for (const x of [-1.76, 1.04]) {
    b.box("housing", 0.04, 1.95, 1.9, x, 0.55, 0.03, { ch: 0.01 });
    b.box("graphite", 0.05, 0.5, 1.9, x, 0.05, 0.03);
  }
  b.box("housing", 2.76, 1.95, 0.03, -0.36, 0.55, -0.98);
  // roof with a raised hood over the column
  b.box("housing", 2.84, 0.04, 0.66, -0.36, 2.48, 0.67, { ch: 0.01 });
  for (const [x, w] of [[-1.29, 0.96], [0.68, 0.74]] as const) b.box("housing", w, 0.04, 1.34, x, 2.48, -0.31);
  for (const x of [-0.8, 0.3]) b.box("housing", 0.03, 0.42, 1.32, x, 2.5, -0.31);
  for (const z of [-0.96, 0.34]) b.box("housing", 1.1, 0.42, 0.03, -0.25, 2.5, z);
  b.box("housing", 1.13, 0.03, 1.33, -0.25, 2.92, -0.31, { ch: 0.01 });
  // front frame
  b.box("housing", 0.52, 1.95, 0.05, -1.5, 0.55, 0.97, { ch: 0.015 });
  b.box("housing", 0.42, 1.95, 0.05, 0.83, 0.55, 0.97, { ch: 0.015 });
  b.box("housing", 1.9, 0.3, 0.05, -0.31, 2.2, 0.97, { ch: 0.015 });
  b.box("cobalt", 2.8, 0.42, 0.06, -0.36, 0.55, 0.97, { ch: 0.015 });
  b.box("graphite", 2.8, 0.5, 0.05, -0.36, 0.05, 0.95);
  b.box("cobalt", 0.52, 0.06, 0.012, -1.5, 1.9, 1.0);
};
const doors: BuildFn = (b) => {
  if (b.part("cnc-machining-centre.doors")) return;
  for (const s of [-1, 1]) {
    const x = -0.31 + s * 0.475;
    b.box("glass", 0.8, 1.08, 0.014, x, 1.05, 0.99);
    for (const y of [0.98, 2.13]) b.box("steelDark", 0.94, 0.06, 0.035, x, y, 0.99);
    for (const dx of [-0.44, 0.44]) b.box("steelDark", 0.055, 1.2, 0.035, x + dx, 0.98, 0.99);
    b.box("silver", 0.025, 0.5, 0.03, -0.31 + s * 0.05, 1.35, 1.035);
  }
};
const workLight: BuildFn = (b) => {
  b.box("graphite", 1.3, 0.06, 0.09, CX, 2.38, 0.78);
  b.box("lamp", 1.24, 0.012, 0.05, CX, 2.37, 0.78);
};

const holes: [number, number][] = [[-0.185, -0.06], [0.185, -0.06], [0.185, 0.06], [-0.185, 0.06]];
const hole = (t: number) => clamp(Math.floor((t - 15) / 1.5), 0, 3);
const drillKeys = (axis: 0 | 1): [number, number][] => [
  [13.5, 0],
  [15, -holes[0][axis]],
  ...holes.flatMap((h, i): [number, number][] => [[15.1 + i * 1.5, -h[axis]], [16.1 + i * 1.5, -h[axis]]]),
  [22, 0],
];
const tableX = (t: number) => (t < 9 ? 0.09 * Math.sin(t * 2.094) : track(t, drillKeys(0)));
const saddleZ = (t: number) => (t < 9 ? 0.028 * Math.sin(t * 1.396) : track(t, drillKeys(1)));
const headY = (t: number) => {
  if (t < 14.6) return track(t, [[0, SWAP], [0.6, CUT], [9, CUT], [9.8, SWAP], [14.6, SWAP]]);
  if (t < 21) {
    const u = (t - 15 - hole(t) * 1.5) / 1.1;
    return CUT + 0.05 - 0.085 * Math.sin(clamp(u) * Math.PI);
  }
  return track(t, [[21, CUT + 0.05], [21.8, SWAP], [26, SWAP]]);
};
const spin = (t: number) => 24 * (clamp(t, 0, 9.4) + clamp(t - 14.1, 0, 7.3));
const armTurn = (t: number) => {
  const u = swap(t);
  return track(u, [[0, Math.PI / 2], [0.6, 0], [1.2, 0], [2.4, -Math.PI], [3.0, -Math.PI], [3.7, -Math.PI * 1.5]]);
};
const armDrop = (t: number) => track(swap(t), [[0.65, 0], [1.15, -0.14], [2.45, -0.14], [2.95, 0]]);
const carrying = (t: number) => between(swap(t), 0.65, 2.95);
const millIn = (t: number) => (t < S1 + 0.65 || t >= S2 + 2.95 ? 1 : 0);
const drillIn = (t: number) => (t >= S1 + 2.95 && t < S2 + 0.65 ? 1 : 0);

export const machiningCentre: MachineModel = {
  slug: "cnc-machining-centre",
  systems: ["spindle", "axes", "toolchanger", "workholding", "structure", "coolant", "control", "enclosure"],
  cycle: 26,
  steps: [
    { at: 0, sys: "spindle" },
    { at: 9, sys: "toolchanger" },
    { at: 14.5, sys: "axes" },
    { at: 21.5, sys: "toolchanger" },
  ],
  size: [4.0, 2.95, 2.3],
  centre: [-0.15, 1.42, 0],
  nodes: [
    { sys: "structure", build: bed, offset: [0, 0, 0] },
    { sys: "structure", build: column, offset: [0, 0.1, -1.5] },
    { sys: "axes", build: yAxis, offset: [0, 0.16, 0] },
    { sys: "axes", build: zAxis, offset: [0, 0.55, -0.95] },
    {
      sys: "axes",
      part: "saddle",
      build: saddle,
      offset: [0, 0.32, 0.25],
      move: (t) => ({ z: saddleZ(t) }),
      children: [
        { sys: "axes", build: xAxis, offset: [0, 0.14, 0] },
        {
          sys: "workholding",
          part: "table",
          build: table,
          offset: [0, 0.3, 0],
          move: (t) => ({ x: tableX(t) }),
          children: [
            { sys: "workholding", build: fixture, offset: [0, 0.16, 0] },
            { sys: "workholding", build: workpiece, offset: [0, 0.34, 0] },
          ],
        },
      ],
    },
    {
      sys: "structure",
      part: "head",
      build: headSlide,
      at: [CX, 0, CZ],
      offset: [0, 1.15, 0],
      move: (t) => ({ y: headY(t) }),
      inner: true,
      children: [
        { sys: "spindle", build: head, shell: true, offset: [0, 0, 0.75] },
        { sys: "spindle", build: spindleBody },
        { sys: "spindle", build: spindleBearings, inner: true, offset: [0, 0.12, 0] },
        { sys: "spindle", build: spindleShaft, move: (t) => ({ ry: spin(t) }), offset: [0, -0.18, 0] },
        { sys: "spindle", build: drawbar, inner: true, offset: [0, 0.3, 0] },
        { sys: "spindle", build: spindleMotor, offset: [0, 0.5, 0] },
        { sys: "coolant", build: nozzles, offset: [0, -0.1, 0] },
        { sys: "coolant", build: jets, move: (t) => ({ s: between(t, 0.7, 9) || between(t, 15, 21) }), offset: [0, -0.1, 0] },
        { sys: "toolchanger", build: armTool("mill"), move: (t) => ({ ry: spin(t), s: millIn(t) }), offset: [0, -0.4, 0] },
        { sys: "toolchanger", build: armTool("drill"), move: (t) => ({ ry: spin(t), s: drillIn(t) }), offset: [0, -0.4, 0] },
      ],
    },
    { sys: "toolchanger", build: magazineFrame, offset: [-0.75, 0.75, 0], inner: true },
    {
      sys: "toolchanger",
      build: magazineDisc,
      at: MAG,
      offset: [-0.75, 0.75, 0],
      move: (t) => ({ rx: ((Math.PI * 2) / POTS) * 4 * (track(t, [[2, 0], [4, 1]]) - track(t, [[5, 0], [7, 1]])) }),
      children: [
        { sys: "toolchanger", build: readyTool("drill"), move: (t) => ({ s: millIn(t) }) },
        { sys: "toolchanger", build: readyTool("mill"), move: (t) => ({ s: drillIn(t) }) },
      ],
    },
    {
      sys: "toolchanger",
      build: swapArm,
      at: [CX - 0.5, SWAP - 0.045, CZ],
      offset: [-0.4, 0.75, 0.5],
      move: (t) => ({ ry: armTurn(t), y: armDrop(t) }),
      children: [
        { sys: "toolchanger", build: armTool("drill"), at: [-0.5, 0.045, 0], move: (t) => ({ s: t < 18 ? carrying(t) : 0 }) },
        { sys: "toolchanger", build: armTool("mill"), at: [0.5, 0.045, 0], move: (t) => ({ s: t < 18 ? carrying(t) : 0 }) },
        { sys: "toolchanger", build: armTool("mill"), at: [-0.5, 0.045, 0], move: (t) => ({ s: t > 18 ? carrying(t) : 0 }) },
        { sys: "toolchanger", build: armTool("drill"), at: [0.5, 0.045, 0], move: (t) => ({ s: t > 18 ? carrying(t) : 0 }) },
      ],
    },
    { sys: "coolant", build: coolant, offset: [0, 0, -1.7], inner: true },
    { sys: "coolant", build: chips, offset: [-1.1, 0, 0.5] },
    { sys: "enclosure", build: workLight, offset: [0, 1.9, 0.6] },
    { sys: "enclosure", build: enclosure, shell: true, offset: [0, 2.1, 0] },
    { sys: "enclosure", build: doors, shell: true, offset: [0, 0, 1.9] },
    { sys: "control", build: cabinetInside, inner: true, offset: [1.1, 0, 0] },
    { sys: "control", build: cabinetShell, shell: true, offset: [1.9, 0, 0] },
    { sys: "control", build: hmi, offset: [1.9, 0, 0.5] },
  ],
};
