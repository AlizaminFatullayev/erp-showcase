import type { Builder } from "@/features/factory/core/builder";
import type { Colour } from "@/features/factory/core/palette";
import type { Vec3 } from "@/features/factory/types";

type Axis = "x" | "y" | "z";
const lay: Record<Axis, Vec3> = { x: [0, 0, -Math.PI / 2], y: [0, 0, 0], z: [Math.PI / 2, 0, 0] };

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (v: number) => {
  const c = clamp(v);
  return c * c * (3 - 2 * c);
};
/** Eased value through [second, value] keys. */
export function track(t: number, keys: [number, number][]) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i];
    const [t0, v0] = keys[i - 1];
    if (t <= t1) return v0 + (v1 - v0) * ease((t - t0) / (t1 - t0));
  }
  return keys[keys.length - 1][1];
}
export const between = (t: number, a: number, b: number) => (t >= a && t < b ? 1 : 0);

/** Ground ball screw, centred on `at`, with its nut and end bearings. */
export function ballScrew(b: Builder, axis: Axis, len: number, at: Vec3, o: { r?: number; nut?: number } = {}) {
  const r = o.r ?? 0.032;
  b.turn(at, lay[axis], () => {
    const n = b.detail ? Math.round(len / 0.03) : 1;
    const profile: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const y = -len / 2 + (i / n) * len;
      profile.push([r, y], [r, y + (len / n) * 0.5], [r * 0.8, y + (len / n) * 0.6], [r * 0.8, y + (len / n) * 0.9]);
    }
    b.lathe("silver", profile, 0, 0, 0, b.detail ? 12 : 8);
    for (const s of [-1, 1]) b.cyl("steelDark", r * 2.3, 0.07, 0, (s * len) / 2 - 0.035, 0, { seg: 16 });
    if (o.nut !== undefined) {
      b.cyl("brass", r * 1.9, 0.12, 0, o.nut - 0.06, 0, { seg: 18 });
      b.cyl("brass", r * 2.6, 0.03, 0, o.nut + 0.05, 0, { seg: 18 });
    }
  });
}

/** Servo motor whose shaft end sits at `at` and whose body extends along +axis (or -axis). */
export function servo(b: Builder, axis: Axis, at: Vec3, o: { r?: number; len?: number; dir?: 1 | -1; colour?: Colour } = {}) {
  const r = o.r ?? 0.085;
  const len = o.len ?? 0.3;
  b.turn(at, lay[axis], () => {
    const s = o.dir ?? 1;
    const box = (c: Colour, w: number, h: number, from: number, ch = 0.012) => b.box(c, w, h, w, 0, s > 0 ? from : -from - h, 0, { ch });
    b.cyl("silver", r * 0.24, 0.06, 0, s > 0 ? -0.06 : 0, 0, { seg: 12 });
    box("steel", r * 2.15, 0.03, 0);
    box(o.colour ?? "graphite", r * 1.9, len * 0.68, 0.03);
    for (let i = 0; i < 5; i++) box("charcoal", r * 1.98, 0.012, 0.06 + i * len * 0.11, 0);
    box("steelDark", r * 1.7, len * 0.22, 0.03 + len * 0.7);
    b.box("charcoal", r * 0.8, r * 0.7, r * 0.8, r * 1.1, s > 0 ? len * 0.72 : -len * 0.72 - r * 0.7, 0, { ch: 0.006 });
  });
}

/** Pair of profile rails with their carriages. `span` is the distance between the rails, along `cross`. */
export function rails(b: Builder, axis: "x" | "z", len: number, at: Vec3, span: number, carriage?: { at: number[]; h?: number }) {
  const [x, y, z] = at;
  for (const s of [-span / 2, span / 2]) {
    const px = axis === "x" ? x : x + s;
    const pz = axis === "x" ? z + s : z;
    b.box("silver", axis === "x" ? len : 0.055, 0.055, axis === "x" ? 0.055 : len, px, y, pz, { ch: 0.008 });
    for (const c of carriage?.at ?? [])
      b.box("steel", axis === "x" ? 0.17 : 0.12, carriage?.h ?? 0.07, axis === "x" ? 0.12 : 0.17, axis === "x" ? px + c : px, y + 0.015, axis === "x" ? pz : pz + c, { ch: 0.01 });
  }
}

/** Open ball bearing: two races and the balls between them. */
export function bearing(b: Builder, axis: Axis, r: number, at: Vec3) {
  b.turn(at, lay[axis], () => {
    b.torus("steel", r, r * 0.13, 0, 0, 0, "y");
    b.torus("steel", r * 0.62, r * 0.11, 0, 0, 0, "y");
    const n = b.detail ? 12 : 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      b.ball("brass", r * 0.15, Math.cos(a) * r * 0.81, 0, Math.sin(a) * r * 0.81);
    }
  });
}

/** Taper holder with a cutter, hanging from its gauge line at the origin. */
export function toolHolder(b: Builder, kind: "mill" | "drill" | "face", len = 0.16) {
  b.cyl("steelDark", 0.05, 0.03, 0, -0.03, 0, { seg: 18 });
  b.cyl("steel", 0.036, 0.07, 0, -0.1, 0, { seg: 16, top: 0.044 });
  b.cyl("steel", 0.02, 0.1, 0, 0, 0, { seg: 14, top: 0.012 });
  if (kind === "face") {
    b.cyl("cobaltDark", 0.075, 0.05, 0, -0.15, 0, { seg: 20 });
    for (let i = 0; i < 6; i++) b.box("brass", 0.02, 0.03, 0.02, Math.cos(i * 1.047) * 0.075, -0.16, Math.sin(i * 1.047) * 0.075, { ry: -i * 1.047 });
    return;
  }
  const r = kind === "mill" ? 0.02 : 0.013;
  b.cyl("silver", r * 0.72, len - 0.08, 0, -len - 0.02, 0, { seg: 10 });
  // helical flutes
  const turns = kind === "mill" ? 9 : 12;
  for (let f = 0; f < 2; f++)
    for (let i = 0; i < turns; i++) {
      const a = (i / turns) * Math.PI * 2.4 + f * Math.PI;
      b.box("silver", r * 0.9, (len - 0.08) / turns, r * 0.9, Math.cos(a) * r * 0.62, -len - 0.02 + (i / turns) * (len - 0.08), Math.sin(a) * r * 0.62, { ry: -a });
    }
  if (kind === "drill") b.cyl("brass", 0.002, 0.022, 0, -len - 0.042, 0, { top: r * 0.9, seg: 10 });
}

/** Rows of drives, breakers and cable duct on a mounting plate. */
export function switchgear(b: Builder, w: number, h: number, d: number) {
  b.box("steel", w, h, 0.02, 0, 0, 0);
  const rows = 4;
  for (let r = 0; r < rows; r++) {
    const y = 0.05 + (r * (h - 0.06)) / rows;
    const rh = (h - 0.1) / rows - 0.07;
    b.box("slate", w * 0.94, 0.045, d * 0.35, 0, y - 0.03, d * 0.18);
    const n = r === 0 ? 3 : 6;
    for (let i = 0; i < n; i++) {
      const cw = (w * 0.9) / n;
      b.box(r === 1 && i > 3 ? "graphite" : r % 2 ? "housing" : "charcoal", cw * 0.84, rh, d * (0.5 + ((i * 7 + r * 3) % 4) * 0.09), -w * 0.45 + (i + 0.5) * cw, y + 0.03, d * 0.3, { ch: 0.006 });
      b.box(i % 3 === 0 ? "greenLight" : "iceLight", cw * 0.18, 0.012, 0.006, -w * 0.45 + (i + 0.5) * cw, y + rh * 0.8, d * 0.72);
    }
  }
  b.pipe("copper", 0.008, [[-w * 0.42, h * 0.1, d * 0.5], [-w * 0.42, h * 0.55, d * 0.6], [w * 0.1, h * 0.55, d * 0.6]]);
}

/** Operator panel: screen, keys, overrides and emergency stop, facing +z. */
export function panel(b: Builder, w: number, h: number) {
  if (b.part("panel", { scale: [w / 0.54, h / 0.86, 1] })) return;
  b.box("charcoal", w, h, 0.06, 0, 0, 0, { ch: 0.012 });
  b.box("screen", w * 0.84, h * 0.46, 0.006, 0, h * 0.47, 0.032);
  for (let i = 0; i < 5; i++) b.box(i === 1 ? "amberLight" : "screenLine", w * (0.2 + ((i * 5) % 4) * 0.11), 0.008, 0.004, -w * 0.2, h * 0.56 + i * h * 0.07, 0.037);
  b.torus("iceLight", h * 0.09, 0.004, w * 0.24, h * 0.7, 0.036, "z");
  for (let i = 0; i < 10; i++) b.box(i === 9 ? "greenLight" : "housingDark", w * 0.09, h * 0.055, 0.012, -w * 0.36 + (i % 5) * w * 0.115, h * 0.26 + Math.floor(i / 5) * h * 0.085, 0.034);
  b.cyl("steelDark", h * 0.055, 0.03, -w * 0.26, h * 0.13, 0.04, { axis: "z", seg: 14 });
  b.cyl("steelDark", h * 0.055, 0.03, 0, h * 0.13, 0.04, { axis: "z", seg: 14 });
  b.cyl("amber", h * 0.075, 0.012, w * 0.3, h * 0.16, 0.036, { axis: "z", seg: 18 });
  b.cyl("red", h * 0.05, 0.04, w * 0.3, h * 0.16, 0.05, { axis: "z", seg: 18 });
}
