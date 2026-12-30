import type { BuildFn, Builder } from "@/features/factory/core/builder";
import type { MachineModel } from "../types";
import { bearing } from "./kit";

/** Shaft height. */
const Y = 1.35;
const TAU = Math.PI * 2;

const stand: BuildFn = (b) => {
  for (const x of [-1.15, 1.15]) for (const z of [-0.5, 0.5]) b.box("graphite", 0.1, 0.68, 0.1, x, 0, z);
  for (const z of [-0.5, 0.5]) b.box("graphite", 2.4, 0.08, 0.08, 0, 0.18, z);
  b.box("steelDark", 3.1, 0.08, 1.2, 0.1, 0.66, 0, { ch: 0.015 });
};
const feet: BuildFn = (b) => {
  for (const z of [-0.32, 0.32]) b.box("cobaltDark", 0.9, 0.16, 0.14, -0.95, 0.74, z, { ch: 0.02 });
};
const frame: BuildFn = (b) => {
  b.cyl("cobalt", 0.48, 1.2, -0.95, Y, 0, { axis: "x", seg: 40, open: true });
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU;
    b.box("cobaltDark", 1.1, 0.09, 0.025, -0.95, Y - 0.045 + Math.cos(a) * 0.51, Math.sin(a) * 0.51, { rx: a });
  }
  b.box("cobalt", 0.45, 0.22, 0.4, -0.95, Y + 0.45, 0, { ch: 0.03 });
  for (const x of [-0.36, -1.54]) b.cyl("cobalt", 0.5, 0.06, x, Y, 0, { axis: "x", seg: 40 });
};
const stator: BuildFn = (b) => {
  b.cyl("steelDark", 0.45, 0.72, -0.95, Y, 0, { axis: "x", seg: 40, open: true });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    b.box("steel", 0.72, 0.1, 0.045, -0.95, Y - 0.05 + Math.cos(a) * 0.37, Math.sin(a) * 0.37, { rx: a });
    // end turns of the winding
    for (const s of [-1, 1]) {
      const a2 = a + (TAU / 24) * 3;
      const p = (q: number, r: number, x: number): [number, number, number] => [x, Y + Math.cos(q) * r, Math.sin(q) * r];
      b.bar("copper", 0.016, p(a, 0.385, -0.95 + s * 0.36), p((a + a2) / 2, 0.4, -0.95 + s * 0.47), 6);
      b.bar("copper", 0.016, p((a + a2) / 2, 0.4, -0.95 + s * 0.47), p(a2, 0.385, -0.95 + s * 0.36), 6);
    }
    b.box("copper", 0.74, 0.07, 0.03, -0.95, Y - 0.035 + Math.cos(a + TAU / 48) * 0.375, Math.sin(a + TAU / 48) * 0.375, { rx: a + TAU / 48 });
  }
};
const rotor: BuildFn = (b) => {
  b.cyl("steel", 0.29, 0.7, 0, 0, 0, { axis: "x", seg: 40 });
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * TAU;
    b.box("brass", 0.72, 0.02, 0.03, 0, -0.01 + Math.cos(a) * 0.29, Math.sin(a) * 0.29, { rx: a, ry: 0.12 });
  }
  for (const s of [-1, 1]) b.cyl("brass", 0.3, 0.04, s * 0.37, 0, 0, { axis: "x", seg: 40 });
  b.cyl("silver", 0.085, 1.9, 0.1, 0, 0, { axis: "x", seg: 28 });
};
const fan: BuildFn = (b) => {
  b.cyl("graphite", 0.13, 0.12, -0.72, 0, 0, { axis: "x", seg: 24 });
  for (let i = 0; i < 9; i++) b.turn([-0.72, 0, 0], [(i / 9) * TAU, 0, 0], () => b.box("graphite", 0.1, 0.27, 0.02, 0, 0.1, 0, { ry: 0.6 }));
};
const cowl: BuildFn = (b) => {
  b.cyl("steelDark", 0.47, 0.3, -1.72, Y, 0, { axis: "x", seg: 40, open: true });
  for (let i = 0; i < 6; i++) b.torus("charcoal", 0.07 + i * 0.075, 0.012, -1.87, Y, 0, "x");
  for (let i = 0; i < 4; i++) b.bar("charcoal", 0.01, [-1.87, Y, 0], [-1.87, Y + Math.cos(i * 1.5708) * 0.46, Math.sin(i * 1.5708) * 0.46]);
};
const bearings: BuildFn = (b) => {
  bearing(b, "x", 0.17, [-1.5, Y, 0]);
  bearing(b, "x", 0.17, [-0.4, Y, 0]);
  bearing(b, "x", 0.15, [0.36, Y, 0]);
  bearing(b, "x", 0.24, [1.42, Y, 0]);
  bearing(b, "x", 0.14, [0.36, Y - 0.36, 0]);
  bearing(b, "x", 0.14, [1.42, Y - 0.36, 0]);
};
/** Spur gear about x at the origin. */
function gear(b: Builder, r: number, w: number, teeth: number, x = 0) {
  b.cyl("steel", r - 0.02, w, x, 0, 0, { axis: "x", seg: 40 });
  b.cyl("steelDark", r * 0.42, w + 0.06, x, 0, 0, { axis: "x", seg: 24 });
  const pitch = TAU / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * pitch;
    b.box("steel", w, 0.036, r * pitch * 0.5, x, -0.026 + Math.cos(a) * r, Math.sin(a) * r, { rx: a });
    b.box("steel", w, 0.028, r * pitch * 0.32, x, 0.006 + Math.cos(a) * r, Math.sin(a) * r, { rx: a });
  }
}
const pinion: BuildFn = (b) => {
  gear(b, 0.12, 0.2, 12, 0.62);
  b.cyl("silver", 0.07, 0.66, 0.46, 0, 0, { axis: "x", seg: 24 });
};
const layshaft: BuildFn = (b) => {
  gear(b, 0.24, 0.18, 24, 0.62);
  gear(b, 0.12, 0.26, 12, 1.06);
  b.cyl("silver", 0.06, 1.2, 0.9, 0, 0, { axis: "x", seg: 24 });
};
const wheel: BuildFn = (b) => {
  gear(b, 0.24, 0.24, 24, 1.06);
  b.cyl("silver", 0.13, 1.1, 1.62, 0, 0, { axis: "x", seg: 28 });
  b.box("steelDark", 0.35, 0.04, 0.05, 1.95, 0.115, 0);
};
const gearCase: BuildFn = (b) => {
  // open box: walls only, so the train can be seen when the shell dissolves
  for (const z of [-0.5, 0.5]) b.box("housing", 1.2, 1.12, 0.06, 0.88, 0.74, z, { ch: 0.02 });
  for (const x of [0.3, 1.46]) b.box("housing", 0.06, 1.12, 1.0, x, 0.74, 0, { ch: 0.02 });
  b.box("housing", 1.2, 0.05, 1.0, 0.88, 0.74, 0);
  b.cyl("housingDark", 0.36, 0.1, 1.54, Y, 0, { axis: "x", seg: 32 });
  b.cyl("housingDark", 0.32, 0.08, 0.24, Y, 0, { axis: "x", seg: 32 });
  for (let i = 0; i < 8; i++) b.cyl("steelDark", 0.03, 0.05, 1.6, Y + Math.sin(i * 0.785) * 0.3, Math.cos(i * 0.785) * 0.3, { axis: "x", seg: 6 });
  for (let i = 0; i < 4; i++) b.box("housing", 0.05, 0.9, 0.05, 0.5 + i * 0.25, 0.8, 0.54);
};
const lid: BuildFn = (b) => {
  b.box("housing", 1.24, 0.07, 1.08, 0.88, 1.86, 0, { ch: 0.02 });
  b.torus("steelDark", 0.07, 0.018, 0.88, 1.99, 0, "z");
  for (const x of [0.38, 0.88, 1.38]) for (const z of [-0.47, 0.47]) b.cyl("steelDark", 0.028, 0.03, x, 1.93, z, { seg: 6 });
};
const oil: BuildFn = (b) => {
  b.box("glass", 1.08, 0.2, 0.92, 0.88, 0.8, 0);
  b.cyl("copper", 0.24, 0.05, 1.62, Y, 0, { axis: "x", seg: 28 });
};

// Whole turns per cycle on every shaft, so the loop closes without a jump.
const W = (TAU * 20) / 16;
const R1 = 0.5;
const R2 = 0.5;

export const gearedMotor: MachineModel = {
  slug: "geared-motor",
  systems: ["stator", "rotor", "gears", "bearings", "cooling", "lubrication", "housing"],
  cycle: 16,
  steps: [
    { at: 0, sys: "stator" },
    { at: 4, sys: "rotor" },
    { at: 8, sys: "gears" },
    { at: 12, sys: "cooling" },
  ],
  size: [4.3, 2.2, 1.6],
  centre: [0.1, 1.15, 0],
  nodes: [
    { sys: "housing", build: stand },
    { sys: "housing", build: feet, offset: [-0.35, 0, 0] },
    { sys: "stator", build: stator, inner: true, offset: [-0.35, 0, 0.0] },
    {
      sys: "rotor",
      build: rotor,
      at: [-0.95, Y, 0],
      inner: true,
      offset: [-0.35, 0.95, 0],
      move: (t) => ({ rx: t * W }),
      children: [{ sys: "cooling", build: fan, offset: [-0.45, 0, 0] }],
    },
    { sys: "gears", build: pinion, at: [0, Y, 0], inner: true, offset: [0.05, 0.95, 0], move: (t) => ({ rx: t * W }) },
    { sys: "gears", build: layshaft, at: [0, Y - 0.36, 0], inner: true, offset: [0.15, 0.95, 0.0], move: (t) => ({ rx: -t * W * R1 + Math.PI / 24 }) },
    { sys: "gears", build: wheel, at: [0, Y, 0], offset: [0.75, 0.95, 0], move: (t) => ({ rx: t * W * R1 * R2 + Math.PI / 24 }) },
    { sys: "bearings", build: bearings, inner: true, offset: [0, 0, 0.95] },
    { sys: "lubrication", build: oil, inner: true, offset: [0.35, 0, 0] },
    { sys: "housing", build: frame, shell: true, offset: [-0.35, 0, -1.1] },
    { sys: "cooling", build: cowl, shell: true, offset: [-1.5, 0, 0] },
    { sys: "housing", build: gearCase, shell: true, offset: [0.35, 0, -1.1] },
    { sys: "housing", build: lid, shell: true, offset: [0.35, 1.5, 0] },
  ],
};
