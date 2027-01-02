import type { Builder, BuildFn } from "@/features/factory/core/builder";
import type { Colour } from "@/features/factory/core/palette";
import { stackLight } from "@/features/factory/objects/equipment";
import type { Vec3 } from "@/features/factory/types";
import type { MachineNode } from "../types";
import { panel, switchgear } from "./kit";
import { spindleBearings, spindleBody, spindleMotor, spindleShaft } from "./machining-centre";

/** Pieces that many machines share: covers, doors, cabinets, tanks and spindles. */

export interface Hood {
  /** Machine whose modelled cover fits these measures. */
  of?: string;
  w: number;
  h: number;
  d: number;
  /** Middle of the floor area. */
  x?: number;
  z?: number;
  /** Opening in the front wall: centre, underside, width, height. */
  open: [number, number, number, number];
  /** Height of the coloured skirt under the opening; 0 leaves it out. */
  skirt?: number;
  /** Raised cover over a tall column: centre x and z, width, depth, height. */
  hump?: [number, number, number, number, number];
}

/** Sheet-metal enclosure around a machine, with an opening at the front. */
export const hood = (o: Hood): BuildFn => (b) => {
  if (o.of && b.part(`${o.of}.hood`)) return;
  const { w, h, d, x = 0, z = 0, open: [ox, oy, ow, oh], skirt = 0.3, hump } = o;
  const y = 0.42;
  const front = z + d / 2;
  const top = y + h;
  for (const s of [-1, 1]) {
    b.box("housing", 0.04, h, d, x + (s * w) / 2, y, z, { ch: 0.01 });
    b.box("graphite", 0.05, y - 0.05, d - 0.06, x + (s * w) / 2, 0.05, z);
  }
  b.box("housing", w, h, 0.03, x, y, z - d / 2);
  b.box("housing", w + 0.04, 0.04, d + 0.02, x, top, z, { ch: 0.012 });
  if (hump) b.box("housing", hump[2], hump[4], hump[3], hump[0], top + 0.04, hump[1], { ch: 0.05 });
  const [l, r] = [ox - ow / 2 - (x - w / 2), x + w / 2 - (ox + ow / 2)];
  if (l > 0.03) b.box("housing", l, h, 0.05, x - w / 2 + l / 2, y, front, { ch: 0.012 });
  if (r > 0.03) b.box("housing", r, h, 0.05, x + w / 2 - r / 2, y, front, { ch: 0.012 });
  b.box("housing", ow, top - oy - oh, 0.05, ox, oy + oh, front, { ch: 0.012 });
  b.box("housing", ow, oy - y, 0.05, ox, y, front, { ch: 0.012 });
  if (skirt) b.box("cobalt", w + 0.01, skirt, 0.06, x, y - 0.02, front + 0.004, { ch: 0.012 });
  b.box("graphite", w - 0.04, y - 0.05, 0.05, x, 0.05, front - 0.03);
};

/** One or two sliding leaves with a window, filling the opening of a hood. */
export const doors = (x: number, y: number, w: number, h: number, z: number, leaves = 2, of?: string): BuildFn => (b) => {
  if (of && b.part(`${of}.doors`)) return;
  const lw = w / leaves;
  for (let i = 0; i < leaves; i++) {
    const cx = x - w / 2 + lw * (i + 0.5);
    b.box("glass", lw - 0.12, h - 0.14, 0.014, cx, y + 0.07, z);
    for (const yy of [y, y + h - 0.08]) b.box("steelDark", lw - 0.01, 0.08, 0.036, cx, yy, z, { ch: 0.006 });
    for (const s of [-1, 1]) b.box("steelDark", 0.07, h, 0.036, cx + s * (lw / 2 - 0.04), y, z, { ch: 0.006 });
    const handle = leaves === 1 ? cx + lw / 2 - 0.04 : i === 0 ? cx + lw / 2 - 0.05 : cx - lw / 2 + 0.05;
    b.box("silver", 0.022, Math.min(0.5, h * 0.45), 0.03, handle, y + h * 0.3, z + 0.04, { ch: 0.006 });
  }
};

/** Control cabinet: switchgear inside, sheet metal around it, operator panel on the door. */
export function cabinet(x: number, z: number, w: number, h: number, d: number, out: Vec3 = [1, 0, 0], of?: string): MachineNode[] {
  const y = 0.12;
  const far = (k: number): Vec3 => [out[0] * k, out[1] * k, out[2] * k];
  return [
    { sys: "control", inner: true, offset: far(0.9), build: (b) => b.at(x, y + 0.08, z - d / 2 + 0.06, 0, () => switchgear(b, w - 0.12, h - 0.18, 0.24)) },
    {
      sys: "control",
      shell: true,
      offset: far(1.6),
      build: (b) => {
        if (of && b.part(`${of}.cabinet`)) return;
        for (const s of [-1, 1]) b.box("housing", 0.025, h, d, x + (s * w) / 2, y, z);
        for (const s of [-1, 1]) b.box("housing", w, h, 0.025, x, y, z + (s * d) / 2);
        b.box("housing", w + 0.02, 0.035, d + 0.02, x, y + h, z, { ch: 0.01 });
        b.box("graphite", w - 0.02, y - 0.02, d - 0.02, x, 0.02, z);
        for (let i = 0; i < 6; i++) b.box("housingDark", 0.012, 0.018, d * 0.5, x + w / 2 + 0.014, 0.4 + i * 0.045, z);
      },
    },
    {
      sys: "control",
      offset: [out[0] * 1.6, 0, out[2] * 1.6 + 0.4],
      build: (b) => {
        const pw = Math.min(0.54, w * 0.78);
        b.at(x, Math.min(1.12, h - 0.75), z + d / 2 + 0.04, 0, () => panel(b, pw, pw * 1.5));
        stackLight(b, x + w * 0.3, y + h + 0.03, z);
      },
    },
  ];
}

/** Coolant tank with a pump and a filter, standing on the floor. */
export const tank = (x: number, z: number, w: number, d = 0.5): BuildFn => (b) => {
  b.box("slateDark", w, 0.3, d, x, 0.04, z, { ch: 0.02 });
  b.box("steel", w * 0.96, 0.012, d * 0.92, x, 0.34, z);
  for (const [i, k] of [-0.32, -0.12].entries()) {
    b.cyl("cobalt", 0.075, 0.24 - i * 0.04, x + w * k, 0.35, z, { seg: 18 });
    b.cyl("charcoal", 0.076, 0.035, x + w * k, 0.59 - i * 0.04, z, { seg: 18 });
  }
  b.cyl("steel", 0.1, 0.32, x + w * 0.28, 0.35, z, { seg: 22 });
  b.cyl("brass", 0.03, 0.05, x + w * 0.28, 0.67, z, { seg: 12 });
};

/** Work light under the roof. */
export const lampBar = (x: number, y: number, z: number, w: number): BuildFn => (b) => {
  b.box("graphite", w, 0.05, 0.08, x, y, z);
  b.box("lamp", w * 0.95, 0.012, 0.045, x, y - 0.012, z);
};

/** Milling spindle with its nose at the origin and the motor above it. Turn the parent to lay it down. */
export const spindle = (spin: (t: number) => number): MachineNode[] => [
  { sys: "spindle", build: spindleBody },
  { sys: "spindle", build: spindleBearings, inner: true, offset: [0, 0.12, 0] },
  { sys: "spindle", build: spindleShaft, move: (t) => ({ ry: spin(t) }), offset: [0, -0.18, 0] },
  { sys: "spindle", build: spindleMotor, offset: [0, 0.45, 0] },
];

/** Cast housing around a vertical spindle. */
export const headCasting: BuildFn = (b) => {
  b.prism("housing", [[-0.25, 0.1], [0.25, 0.1], [0.25, 0.6], [0.19, 0.7], [-0.19, 0.7], [-0.25, 0.6]], 0.4);
  for (let i = 0; i < 3; i++) b.box("housingDark", 0.28, 0.014, 0.01, 0, 0.3 + i * 0.05, 0.202);
};

/** Turned solid with sharp shoulders: [radius, height] corners from bottom to top. */
export function turned(b: Builder, colour: Colour, corners: [number, number][], x = 0, y = 0, z = 0, seg = 48) {
  for (let i = 1; i < corners.length; i++) if (corners[i][0] !== corners[i - 1][0] || corners[i][1] !== corners[i - 1][1]) b.lathe(colour, [corners[i - 1], corners[i]], x, y, z, b.detail ? seg : 20);
}

/** Flat ring with square edges. */
export const ring = (b: Builder, colour: Colour, ro: number, ri: number, h: number, x = 0, y = 0, z = 0, seg = 48) =>
  turned(b, colour, [[ri, 0], [ro, 0], [ro, h], [ri, h], [ri, 0]], x, y, z, seg);

/** Spur gear with its axis along y. */
export function gear(b: Builder, colour: Colour, r: number, h: number, teeth: number, at: Vec3, twist = 0) {
  const n = b.detail ? teeth : Math.round(teeth / 2);
  b.cyl(colour, r, h, at[0], at[1], at[2], { seg: b.detail ? 48 : 20 });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    b.turn([at[0] + Math.cos(a) * r, at[1], at[2] + Math.sin(a) * r], [0, -a, 0], () => b.box(colour, r * 0.16, h, (Math.PI * r) / teeth, r * 0.04, 0, 0, { rx: twist }));
  }
}

/** Chuck whose face looks along +x, axis through the origin. */
export function chuckX(b: Builder, r: number, jaws = 3, grip = 0.45) {
  b.cyl("steelDark", r, r * 0.6, -r * 0.3, 0, 0, { axis: "x", seg: 36 });
  b.cyl("steel", r * 1.02, r * 0.08, -r * 0.3, 0, 0, { axis: "x", seg: 36 });
  for (let i = 0; i < jaws; i++)
    b.turn([0, 0, 0], [(i / jaws) * Math.PI * 2, 0, 0], () => {
      b.box("steel", r * 0.3, r * (0.95 - grip), r * 0.28, r * 0.13, r * grip, 0, { ch: 0.006 });
      b.box("steel", r * 0.4, r * 0.24, r * 0.22, r * 0.42, r * grip, 0, { ch: 0.005 });
    });
}

/** Belt-free drive: motor with cooling ribs, axis along x, centred on `at`. */
export function motorX(b: Builder, r: number, len: number, at: Vec3) {
  const [x, y, z] = at;
  b.cyl("cobalt", r, len, x, y, z, { axis: "x", seg: 28 });
  const n = b.detail ? 18 : 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    b.box("cobaltDark", len * 0.88, r * 0.14, 0.012, x, y + Math.cos(a) * r * 1.03 - r * 0.07, z + Math.sin(a) * r * 1.03, { rx: a });
  }
  for (const s of [-1, 1]) b.cyl("charcoal", r * 0.97, 0.04, x + (s * (len + 0.04)) / 2, y, z, { axis: "x", seg: 28 });
}

/** Levelling feet under a bed. */
export const feet = (b: Builder, xs: number[], zs: number[]) => {
  for (const x of xs) for (const z of zs) {
    b.cyl("steelDark", 0.09, 0.04, x, 0, z, { seg: 14 });
    b.cyl("steel", 0.03, 0.12, x, 0.02, z, { seg: 6 });
  }
};

/** Machine base with ribs and a chip slope. */
export const casting = (w: number, h: number, d: number, x = 0, z = 0): BuildFn => (b) => {
  b.box("housingDark", w, h, d, x, 0.06, z, { ch: 0.04 });
  const n = Math.max(3, Math.round(w / 0.55));
  for (let i = 0; i < n; i++) b.box("graphite", (w / n) * 0.6, h * 0.5, 0.02, x - w / 2 + (w / n) * (i + 0.5), 0.06 + h * 0.25, z + d / 2 + 0.004);
  feet(b, [x - w / 2 + 0.15, x + w / 2 - 0.15], [z - d / 2 + 0.15, z + d / 2 - 0.15]);
};

