import type { BuildFn } from "@/features/factory/core/builder";
import { stackLight } from "@/features/factory/objects/equipment";
import type { MachineModel } from "../types";
import { ballScrew, bearing, clamp, panel, servo, switchgear, track } from "./kit";

/** Spindle axis: height and depth. The part turns about x. */
const AY = 1.02;
const AZ = 0.16;
/** Slant bed: origin and angle. Local z runs down the slope towards the part. */
const SLANT = 0.87;
const ORIGIN: [number, number, number] = [0, 1.27, -0.5];
const cos = Math.cos(SLANT);
const sin = Math.sin(SLANT);
/** Spindle axis seen from the slant bed. */
const LY = (AY - ORIGIN[1]) * cos + (AZ - ORIGIN[2]) * sin;
const LZ = -(AY - ORIGIN[1]) * sin + (AZ - ORIGIN[2]) * cos;

/* Cycle: 0 rough, 9 index, 11.5 finish, 17.5 unload, 22 repeat. */

const slantBase: BuildFn = (b) => {
  // profile seen from the side, extruded along x
  b.turn([0.25, 0.38, 0], [0, Math.PI / 2, 0], () =>
    b.prism("housingDark", [[0.75, 0], [-0.2, 0], [-0.2, 0.16], [0.28, 0.72], [0.62, 1.12], [0.75, 1.12]], 2.3),
  );
  for (let i = 0; i < 5; i++) b.box("graphite", 0.28, 0.5, 0.02, -0.65 + i * 0.45, 0.5, -0.76);
  b.box("housingDark", 3.1, 0.32, 1.5, 0, 0.05, -0.05, { ch: 0.04 });
  for (const x of [-1.35, 1.35]) for (const z of [-0.65, 0.55]) b.cyl("steelDark", 0.1, 0.05, x, 0, z, { seg: 14 });
};
const zAxis: BuildFn = (b) => {
  for (const z of [-0.2, 0.2]) b.box("silver", 1.75, 0.055, 0.06, 0.45, 0, z, { ch: 0.008 });
  ballScrew(b, "x", 1.6, [0.45, 0.03, 0], { r: 0.032 });
  servo(b, "x", [1.27, 0.03, 0], { r: 0.085, len: 0.26 });
};
const carriage: BuildFn = (b) => {
  for (const x of [-0.16, 0.16]) for (const z of [-0.2, 0.2]) b.box("steel", 0.16, 0.07, 0.13, x, 0.015, z, { ch: 0.01 });
  b.box("housingDark", 0.5, 0.09, 0.62, 0, 0.085, 0, { ch: 0.015 });
  for (const x of [-0.17, 0.17]) b.box("silver", 0.05, 0.045, 0.6, x, 0.175, 0, { ch: 0.006 });
  ballScrew(b, "z", 0.6, [0, 0.2, 0], { r: 0.024, nut: 0 });
  servo(b, "z", [0, 0.2, -0.32], { r: 0.075, len: 0.22, dir: -1 });
  b.cyl("brass", 0.065, 0.12, 0, 0.03, 0, { axis: "x", seg: 18 });
};
const turretBody: BuildFn = (b) => {
  b.box("steelDark", 0.42, 0.07, 0.34, 0, 0.22, 0, { ch: 0.012 });
  b.box("housing", 0.3, 0.4, 0.34, 0.04, 0.27, 0, { ch: 0.03 });
  b.cyl("steel", 0.15, 0.06, -0.13, LY, 0, { axis: "x", seg: 28 });
};
const turretDrive: BuildFn = (b) => {
  servo(b, "x", [0.2, LY, 0], { r: 0.08, len: 0.24 });
  b.cyl("brass", 0.13, 0.03, -0.02, LY, 0, { axis: "x", seg: 30 });
  for (let i = 0; i < 24; i++) b.box("brass", 0.04, 0.016, 0.016, -0.04, LY - 0.008 + Math.cos((i / 24) * 6.283) * 0.12, Math.sin((i / 24) * 6.283) * 0.12);
};
const STATIONS = 12;
const turretDisc: BuildFn = (b) => {
  b.cyl("steel", 0.215, 0.13, 0, 0, 0, { axis: "x", seg: 12 });
  b.cyl("silver", 0.08, 0.15, -0.005, 0, 0, { axis: "x", seg: 24 });
  for (let i = 0; i < STATIONS; i++)
    b.turn([0, 0, 0], [(i / STATIONS) * Math.PI * 2, 0, 0], () => {
      b.box("steelDark", 0.12, 0.07, 0.07, -0.005, -0.035, 0.225, { ch: 0.008 });
      if (i % 3 === 2) {
        // boring bar, pointing at the chuck
        b.cyl("steel", 0.02, 0.2, -0.14, 0, 0.27, { axis: "x", seg: 12 });
        b.box("brass", 0.02, 0.012, 0.03, -0.235, -0.006, 0.285);
      } else {
        b.box("steelDark", 0.045, 0.045, 0.13, -0.035, -0.022, 0.3, { ch: 0.004 });
        b.box("brass", 0.04, 0.016, 0.04, -0.045, 0.014, 0.355, { ry: 0.6 });
      }
    });
};
const headstock: BuildFn = (b) => {
  b.box("housing", 0.62, 0.64, 0.62, -1.0, AY - 0.36, AZ - 0.02, { ch: 0.05 });
  b.box("housingDark", 0.7, 0.32, 0.8, -1.0, 0.37, AZ - 0.1, { ch: 0.03 });
  b.cyl("steel", 0.21, 0.05, -0.68, AY, AZ, { axis: "x", seg: 32 });
};
const spindleShaft: BuildFn = (b) => {
  b.cyl("silver", 0.085, 0.95, -1.1, 0, 0, { axis: "x", seg: 28 });
  b.cyl("silver", 0.13, 0.06, -0.63, 0, 0, { axis: "x", seg: 28 });
  // driven pulley
  b.cyl("steelDark", 0.17, 0.12, -1.42, 0, 0, { axis: "x", seg: 32 });
  for (const x of [-1.49, -1.35]) b.cyl("steel", 0.185, 0.012, x, 0, 0, { axis: "x", seg: 32 });
  for (let i = 0; i < 6; i++) b.cyl("steel", 0.02, 0.014, -1.5, Math.cos(i * 1.047) * 0.12, Math.sin(i * 1.047) * 0.12, { axis: "x", seg: 6 });
};
const spindleBearings: BuildFn = (b) => {
  for (const x of [-0.76, -0.84, -1.2]) bearing(b, "x", 0.15, [x, AY, AZ]);
};
const chuckCylinder: BuildFn = (b) => {
  b.cyl("cobalt", 0.14, 0.16, -1.6, AY, AZ, { axis: "x", seg: 28 });
  b.cyl("steel", 0.06, 0.08, -1.71, AY, AZ, { axis: "x", seg: 18 });
  b.pipe("copper", 0.014, [[-1.62, AY + 0.14, AZ], [-1.62, AY + 0.34, AZ], [-1.62, AY + 0.34, -0.3], [-1.62, 0.4, -0.3]]);
};
const spindleMotor: BuildFn = (b) => {
  b.cyl("cobalt", 0.19, 0.52, -1.0, 0.56, -0.34, { axis: "x", seg: 28 });
  for (let i = 0; i < 16; i++) b.box("cobaltDark", 0.46, 0.03, 0.014, -1.0, 0.545 + Math.cos((i / 16) * 6.283) * 0.195, -0.34 + Math.sin((i / 16) * 6.283) * 0.195, { rx: (i / 16) * 6.283 });
  b.cyl("charcoal", 0.185, 0.06, -0.71, 0.56, -0.34, { axis: "x", seg: 28 });
  b.cyl("steelDark", 0.1, 0.12, -1.42, 0.56, -0.34, { axis: "x", seg: 24 });
  // poly-V belt, two straight spans
  const [y0, z0, y1, z1] = [AY, AZ, 0.56, -0.34];
  const a = Math.atan2(z1 - z0, y1 - y0);
  for (const s of [-1, 1]) {
    const nz = Math.cos(a) * s, ny = -Math.sin(a) * s;
    b.bar("rubber", 0.02, [-1.42, y0 + ny * 0.175, z0 + nz * 0.175], [-1.42, y1 + ny * 0.105, z1 + nz * 0.105]);
    b.bar("rubber", 0.02, [-1.45, y0 + ny * 0.175, z0 + nz * 0.175], [-1.45, y1 + ny * 0.105, z1 + nz * 0.105]);
    b.bar("rubber", 0.02, [-1.39, y0 + ny * 0.175, z0 + nz * 0.175], [-1.39, y1 + ny * 0.105, z1 + nz * 0.105]);
  }
};
const chuck: BuildFn = (b) => {
  b.cyl("steelDark", 0.2, 0.12, -0.53, 0, 0, { axis: "x", seg: 36 });
  b.cyl("steel", 0.205, 0.02, -0.53, 0, 0, { axis: "x", seg: 36 });
};
const jaw = (i: number): BuildFn => (b) =>
  b.turn([0, 0, 0], [(i * Math.PI * 2) / 3, 0, 0], () => {
    b.box("steel", 0.06, 0.1, 0.055, -0.45, 0.08, 0, { ch: 0.006 });
    b.box("steel", 0.09, 0.045, 0.045, -0.4, 0.092, 0, { ch: 0.006 });
  });
const jawMove = (i: number) => (t: number) => {
  const open = track(t, [[18.6, 0], [19.4, 1], [20.6, 1], [21.4, 0]]) * 0.022;
  const a = (i * Math.PI * 2) / 3;
  return { y: Math.cos(a) * open, z: Math.sin(a) * open };
};
const workpiece: BuildFn = (b) => {
  b.cyl("silver", 0.088, 0.3, -0.33, 0, 0, { axis: "x", seg: 32 });
  b.cyl("silver", 0.072, 0.24, -0.06, 0, 0, { axis: "x", seg: 32 });
  b.cyl("silver", 0.055, 0.2, 0.16, 0, 0, { axis: "x", seg: 32 });
  b.cyl("steelDark", 0.05, 0.02, 0.05, 0, 0, { axis: "x", seg: 24 });
  for (let i = 0; i < 9; i++) b.torus("steel", 0.055, 0.004, 0.13 + i * 0.013, 0, 0, "x");
  b.box("steelDark", 0.12, 0.012, 0.02, -0.06, 0.066, 0);
};
const tailstock: BuildFn = (b) => {
  // stands on the lower pair of ways
  b.box("housing", 0.36, 0.42, 0.34, 0.98, AY - 0.24, AZ, { ch: 0.03 });
  b.box("housingDark", 0.42, 0.42, 0.3, 0.98, 0.4, AZ + 0.02, { ch: 0.02 });
  b.cyl("silver", 0.05, 0.42, 0.68, AY, AZ, { axis: "x", seg: 22 });
  b.cyl("cobalt", 0.07, 0.16, 1.22, AY, AZ, { axis: "x", seg: 20 });
};
const liveCentre: BuildFn = (b) => {
  b.cyl("steelDark", 0.045, 0.1, 0.43, AY, AZ, { axis: "x", seg: 22 });
  b.turn([0.32, AY, AZ], [0, 0, Math.PI / 2], () => b.cyl("silver", 0.036, 0.09, 0, -0.045, 0, { seg: 20, top: 0.002 }));
};
const coolant: BuildFn = (b) => {
  b.box("slateDark", 1.6, 0.26, 0.4, 0.4, 0.04, -1.02, { ch: 0.02 });
  for (const x of [0, 0.26]) {
    b.cyl("cobalt", 0.075, 0.22, x, 0.3, -1.02, { seg: 18 });
    b.cyl("charcoal", 0.075, 0.04, x, 0.52, -1.02, { seg: 18 });
  }
  b.pipe("copper", 0.018, [[0, 0.44, -0.94], [0, 1.9, -0.94], [0, 1.9, -0.5]]);
};
const chips: BuildFn = (b) => {
  b.box("housingDark", 2.4, 0.08, 0.36, 0.35, 0.4, 0.48, { ch: 0.01 });
  for (let i = 0; i < 26; i++) b.box("steel", 0.02, 0.025, 0.3, -0.75 + i * 0.09, 0.48, 0.48);
  b.turn([1.72, 0.66, 0.48], [0, 0, 0.72], () => {
    b.box("housingDark", 0.75, 0.12, 0.36, 0, -0.06, 0, { ch: 0.012 });
    for (let i = 0; i < 8; i++) b.box("steel", 0.02, 0.025, 0.3, -0.3 + i * 0.09, 0.06, 0);
  });
  b.box("housingDark", 0.24, 0.32, 0.38, 2.06, 0.72, 0.48, { ch: 0.02 });
};
const jet: BuildFn = (b) => {
  b.pipe("amber", 0.01, [[0, LY + 0.2, 0], [-0.08, LY + 0.24, 0.12], [-0.06, LY + 0.12, 0.28]], { bend: 0.04 });
};
const controlInside: BuildFn = (b) => {
  b.turn([1.1, 0.75, -0.9], [0, Math.PI, 0], () => switchgear(b, 0.95, 1.2, 0.2));
};
const controlShell: BuildFn = (b) => {
  b.box("housing", 1.1, 1.4, 0.03, 1.1, 0.66, -1.18, { ch: 0.01 });
  for (const x of [0.55, 1.65]) b.box("housing", 0.03, 1.4, 0.4, x, 0.66, -0.98);
  b.box("housing", 1.1, 0.03, 0.4, 1.1, 2.05, -0.98);
};
const hmi: BuildFn = (b) => {
  b.turn([1.2, 1.0, 0.9], [0, 0, 0], () => panel(b, 0.5, 0.8));
  stackLight(b, 1.35, 2.14, -0.3);
};
const enclosure: BuildFn = (b) => {
  if (b.part("cnc-turning-centre.hood")) return;
  b.box("housing", 1.02, 1.7, 0.05, -1.17, 0.42, 0.83, { ch: 0.015 });
  b.box("housing", 0.96, 1.7, 0.05, 1.2, 0.42, 0.83, { ch: 0.015 });
  b.box("housing", 1.38, 0.42, 0.05, 0.03, 0.42, 0.83, { ch: 0.015 });
  b.box("housing", 1.38, 0.2, 0.05, 0.03, 1.92, 0.83, { ch: 0.015 });
  b.box("cobalt", 1.02, 0.06, 0.012, -1.17, 1.5, 0.86);
  b.box("cobalt", 3.36, 0.3, 0.06, 0, 0.1, 0.8, { ch: 0.015 });
  for (const x of [-1.68, 1.68]) {
    b.box("housing", 0.04, 1.7, 1.55, x, 0.42, 0.06, { ch: 0.01 });
    b.box("graphite", 0.05, 0.36, 1.5, x, 0.06, 0.03);
  }
  b.box("housing", 3.36, 0.04, 1.1, 0, 2.1, 0.29, { ch: 0.01 });
  b.turn([0, 1.93, -0.5], [-0.62, 0, 0], () => b.box("housing", 3.36, 0.04, 0.62, 0, 0, 0));
  b.box("housing", 3.36, 1.3, 0.03, 0, 0.42, -0.76);
};
const door: BuildFn = (b) => {
  if (b.part("cnc-turning-centre.doors")) return;
  b.box("glass", 1.12, 0.86, 0.014, 0.03, 0.95, 0.88);
  for (const y of [0.82, 1.82]) b.box("steelDark", 1.36, 0.12, 0.04, 0.03, y, 0.88, { ch: 0.008 });
  for (const x of [-0.6, 0.66]) b.box("steelDark", 0.12, 1.1, 0.04, x, 0.83, 0.88, { ch: 0.008 });
  b.box("silver", 0.03, 0.55, 0.035, 0.66, 1.1, 0.925);
};
const workLight: BuildFn = (b) => {
  b.box("graphite", 1.5, 0.05, 0.08, 0.1, 2.02, 0.62);
  b.box("lamp", 1.42, 0.012, 0.045, 0.1, 2.012, 0.62);
};

const spin = (t: number) => ((Math.PI * 2 * 55) / 16.6) * (clamp(t, 0, 17.6) - 0.5 * clamp(t - 9.2, 0, 2));
/** Carriage along the part: three roughing cuts, one finishing cut. */
const zPos = (t: number) => track(t, [
  [0, 0.62], [0.6, 0.42], [2.9, -0.02], [3.1, 0.42], [5.4, -0.02], [5.6, 0.42], [8.1, 0.12],
  [9, 0.72], [11.4, 0.72], [12, 0.42], [17, -0.06], [17.8, 0.72], [22, 0.62],
]);
/** Cross slide: how far down the slope the tool stands. */
const CONTACT = LZ - 0.375;
const xPos = (t: number) => CONTACT - track(t, [
  [0, 0.2], [0.6, 0.102], [2.9, 0.102], [3.0, 0.13], [3.1, 0.092], [5.4, 0.092], [5.5, 0.13], [5.6, 0.058], [8.1, 0.058],
  [8.6, 0.3], [11.6, 0.3], [12, 0.056], [13.7, 0.056], [13.9, 0.073], [15.3, 0.073], [15.5, 0.09], [17, 0.09], [17.4, 0.3], [22, 0.2],
]);
const index = (t: number) => (Math.PI * 2 * 3) / STATIONS * (track(t, [[9.3, 0], [10.8, 1]]) - track(t, [[18.4, 0], [20, 1]]));
const tail = (t: number) => ({ x: track(t, [[18, 0], [19, 0.28], [20.8, 0.28], [21.8, 0]]) });

export const turningCentre: MachineModel = {
  slug: "cnc-turning-centre",
  systems: ["spindle", "chuck", "turret", "axes", "tailstock", "structure", "coolant", "control", "enclosure"],
  cycle: 22,
  steps: [
    { at: 0, sys: "axes" },
    { at: 9, sys: "turret" },
    { at: 11.5, sys: "axes" },
    { at: 17.5, sys: "chuck" },
  ],
  size: [3.9, 2.4, 2.1],
  centre: [0.1, 1.12, 0],
  azimuth: -0.42,
  nodes: [
    { sys: "structure", build: slantBase },
    { sys: "structure", build: headstock, shell: true, offset: [-0.35, 0, 0.9] },
    { sys: "spindle", build: spindleBearings, inner: true, offset: [-0.35, 0.35, 0] },
    { sys: "spindle", build: spindleMotor, inner: true, offset: [-0.6, 0, -0.95] },
    { sys: "chuck", build: chuckCylinder, inner: true, offset: [-1.15, 0, 0] },
    {
      sys: "spindle",
      build: spindleShaft,
      at: [0, AY, AZ],
      offset: [-0.55, 0, 0],
      move: (t) => ({ rx: spin(t) }),
      children: [
        {
          sys: "chuck",
          build: chuck,
          offset: [0.45, 0, 0],
          children: [0, 1, 2].map((i) => ({ sys: "chuck", build: jaw(i), move: jawMove(i), offset: [0.14, 0, 0] as [number, number, number] })),
        },
      ],
    },
    { sys: "chuck", build: workpiece, at: [0, AY, AZ], move: (t) => ({ rx: spin(t), x: track(t, [[19.4, 0], [19.9, 0.1], [20.2, 0.1], [20.6, 0]]) }), offset: [0.2, 0, 0] },
    {
      sys: "axes",
      build: zAxis,
      at: ORIGIN,
      rot: [SLANT, 0, 0],
      offset: [0, 0.18, -0.1],
      children: [
        {
          sys: "axes",
          part: "carriage",
          build: carriage,
          offset: [0, 0.16, 0],
          move: (t) => ({ x: zPos(t) }),
          children: [
            {
              sys: "turret",
              part: "turret",
              build: turretBody,
              shell: true,
              offset: [0.1, 0.32, 0],
              move: (t) => ({ z: xPos(t) }),
              children: [
                { sys: "turret", build: turretDrive, inner: true, offset: [0.18, 0, 0] },
                { sys: "turret", build: turretDisc, at: [-0.225, LY, 0], move: (t) => ({ rx: index(t) }), offset: [-0.18, 0, 0] },
                { sys: "coolant", build: jet },
              ],
            },
          ],
        },
      ],
    },
    { sys: "tailstock", build: tailstock, offset: [0.7, 0, 0], move: tail },
    { sys: "tailstock", build: liveCentre, offset: [0.55, 0, 0], move: tail },
    { sys: "coolant", build: coolant, inner: true, offset: [0, 0, -1.1] },
    { sys: "coolant", build: chips, offset: [0.6, 0, 0.9] },
    { sys: "enclosure", build: workLight, offset: [0, 1.2, 0.5] },
    { sys: "enclosure", build: enclosure, shell: true, offset: [0, 1.7, 0] },
    { sys: "enclosure", build: door, shell: true, offset: [0, 0, 1.6], move: (t) => ({ x: track(t, [[18.2, 0], [19.2, -0.95], [20.4, -0.95], [21.4, 0]]) }) },
    { sys: "control", build: controlInside, inner: true, offset: [0.5, 0, -1.5] },
    { sys: "control", build: controlShell, shell: true, offset: [0.5, 0, -2.2] },
    { sys: "control", build: hmi, offset: [1.4, 0, 0.9] },
  ],
};
