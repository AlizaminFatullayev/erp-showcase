import type { Builder } from "../core/builder";
import { seeded } from "../core/builder";

/**
 * Static equipment, drawn into a Builder around a local origin at floor level.
 * Moving equipment lives in objects/moving.tsx.
 */

export function storageRack(
  b: Builder,
  o: { bays: number; levels: number; loads: string[]; seed?: number; fill?: number; bayWidth?: number; levelHeight?: number },
) {
  const bw = o.bayWidth ?? 2.7;
  const lh = o.levelHeight ?? 1.65;
  const depth = 1.1;
  const w = bw * o.bays;
  const rnd = seeded(o.seed ?? 11);
  for (let i = 0; i <= o.bays; i++) {
    const x = -w / 2 + i * bw;
    const top = lh * (o.levels - 1) + 1.4;
    for (const z of [-depth / 2, depth / 2]) {
      b.box("blue", 0.1, top, 0.09, x, 0, z);
      b.box("amber", 0.2, 0.3, 0.16, x, 0, z);
    }
    for (let y = 0.3, k = 0; y < top - 0.7; y += 0.8, k++)
      b.bar("blue", 0.018, [x, y, k % 2 ? depth / 2 : -depth / 2], [x, y + 0.8, k % 2 ? -depth / 2 : depth / 2], 4);
  }
  for (let l = 0; l < o.levels; l++) {
    const y = l * lh;
    if (l > 0) {
      for (const z of [-depth / 2, depth / 2]) b.box("amber", w, 0.13, 0.06, 0, y - 0.13, z);
      if (b.detail) for (let i = 0; i < o.bays * 3; i++) b.box("steel", 0.05, 0.03, depth, -w / 2 + (i + 0.5) * (bw / 3), y - 0.03, 0);
    }
    for (let i = 0; i < o.bays; i++)
      for (const side of [-1, 1]) {
        if (rnd() > (o.fill ?? 0.86)) continue;
        const load = o.loads[Math.floor(rnd() * o.loads.length)];
        b.inst(load, -w / 2 + (i + 0.5) * bw + side * 0.64, y, (rnd() - 0.5) * 0.06, rnd() > 0.5 ? Math.PI : 0, [0.96, 1, 1]);
      }
  }
}

export function conveyor(b: Builder, length: number, o: { width?: number; height?: number; rollers?: boolean } = {}) {
  const w = o.width ?? 0.8;
  const h = o.height ?? 0.85;
  for (const z of [-w / 2 - 0.04, w / 2 + 0.04]) {
    b.box("housingDark", length, 0.18, 0.07, 0, h - 0.14, z, { ch: 0.012 });
    b.box("steel", length, 0.03, 0.03, 0, h + 0.17, z);
  }
  if (o.rollers) {
    const n = Math.floor(length / (b.detail ? 0.2 : 0.4));
    for (let i = 0; i < n; i++) b.cyl("steel", 0.045, w, -length / 2 + (i + 0.5) * (length / n), h - 0.03, 0, { axis: "z", seg: 8 });
  } else {
    b.box("rubber", length - 0.06, 0.05, w, 0, h - 0.03, 0);
    for (const x of [-length / 2 + 0.05, length / 2 - 0.05]) b.cyl("steelDark", 0.07, w, x, h - 0.05, 0, { axis: "z", seg: 12 });
  }
  const legs = Math.max(2, Math.round(length / 2.2) + 1);
  for (let i = 0; i < legs; i++) {
    const x = -length / 2 + 0.2 + (i * (length - 0.4)) / (legs - 1);
    for (const z of [-w / 2, w / 2]) {
      b.box("graphite", 0.07, h - 0.1, 0.07, x, 0, z);
      b.box("steelDark", 0.16, 0.02, 0.16, x, 0, z);
      if (b.detail) b.box("steel", 0.04, 0.16, 0.03, x, h, z);
    }
    b.box("graphite", 0.05, 0.05, w, x, 0.25, 0);
  }
  b.box("green", 0.34, 0.24, 0.22, length / 2 - 0.6, h - 0.42, w / 2 + 0.16, { ch: 0.03 });
}

export function stackLight(b: Builder, x: number, y: number, z: number, on: "greenLight" | "amberLight" | "limeLight" = "greenLight") {
  b.cyl("steelDark", 0.025, 0.4, x, y, z, { seg: 6 });
  b.cyl(on === "greenLight" || on === "limeLight" ? on : "greenDark", 0.055, 0.12, x, y + 0.4, z, { seg: 10 });
  b.cyl(on === "amberLight" ? on : "amberDark", 0.055, 0.12, x, y + 0.53, z, { seg: 10 });
  b.cyl("red", 0.055, 0.12, x, y + 0.66, z, { seg: 10 });
}

/** Operator panel on an arm, facing +z. */
export function terminal(b: Builder, x: number, z: number, ry = 0) {
  b.at(x, 0, z, ry, () => {
    b.box("steelDark", 0.5, 0.03, 0.4, 0, 0, 0);
    b.box("graphite", 0.1, 1.15, 0.1, 0, 0, 0);
    b.box("charcoal", 0.72, 0.5, 0.08, 0, 1.1, 0.02, { rx: -0.25, ch: 0.02 });
    b.box("screen", 0.62, 0.4, 0.01, 0, 1.15, 0.075, { rx: -0.25 });
    b.box("screenLine", 0.3, 0.025, 0.012, -0.12, 1.42, 0.045, { rx: -0.25 });
    b.box("screenLine", 0.44, 0.02, 0.012, -0.05, 1.34, 0.062, { rx: -0.25 });
    b.box("limeLight", 0.2, 0.04, 0.012, -0.17, 1.24, 0.085, { rx: -0.25 });
    b.box("housingDark", 0.5, 0.03, 0.2, 0, 1.0, 0.18);
  });
}

export function controlCabinet(b: Builder, x: number, z: number, o: { w?: number; h?: number; ry?: number } = {}) {
  const w = o.w ?? 1;
  const h = o.h ?? 1.9;
  b.at(x, 0, z, o.ry ?? 0, () => {
    b.box("charcoal", w, 0.1, 0.5, 0, 0, 0);
    b.box("housing", w, h - 0.1, 0.5, 0, 0.1, 0, { ch: 0.025 });
    b.box("steelDark", 0.012, h - 0.25, 0.01, 0, 0.17, 0.252);
    b.box("steelDark", 0.03, 0.18, 0.03, 0.07, h * 0.5, 0.26);
    b.box("screen", 0.26, 0.18, 0.01, -w / 4, h - 0.55, 0.254);
    b.box("greenLight", 0.05, 0.05, 0.02, w / 4 - 0.06, h - 0.45, 0.254);
    b.box("amberLight", 0.05, 0.05, 0.02, w / 4 + 0.06, h - 0.45, 0.254);
    for (let i = 0; i < 4; i++) b.box("housingDark", w * 0.3, 0.02, 0.01, w / 4, 0.3 + i * 0.06, 0.254);
  });
}

/** Four-post hydraulic press without its moving ram. */
export function pressFrame(b: Builder) {
  b.box("graphite", 2.6, 0.35, 2, 0, 0, 0, { ch: 0.05 });
  b.box("steelDark", 1.7, 0.5, 1.3, 0, 0.35, 0, { ch: 0.04 });
  b.box("steel", 1.5, 0.08, 1.1, 0, 0.85, 0);
  for (const x of [-1.02, 1.02])
    for (const z of [-0.72, 0.72]) {
      b.cyl("silver", 0.11, 2.75, x, 0.35, z);
      b.cyl("steelDark", 0.19, 0.18, x, 0.35, z, { seg: 6 });
      b.cyl("steelDark", 0.19, 0.18, x, 3.62, z, { seg: 6 });
    }
  b.box("green", 2.7, 0.75, 2.05, 0, 2.85, 0, { ch: 0.07 });
  b.box("greenDark", 1.5, 0.35, 1.3, 0, 3.6, 0, { ch: 0.05 });
  b.cyl("steelDark", 0.32, 0.6, 0.3, 3.95, 0, {});
  b.cyl("housingDark", 0.2, 0.75, -0.45, 4.15, 0, { axis: "x" });
  b.bar("copper", 0.035, [0.3, 4.4, 0.32], [1.2, 4.1, 0.5]);
  b.bar("copper", 0.035, [1.2, 4.1, 0.5], [1.25, 2.95, 1.05]);
  b.box("amber", 2.72, 0.09, 0.02, 0, 2.9, 1.03);
  stackLight(b, 1.1, 3.6, 0.7);
}

export function forklift(b: Builder, load?: string) {
  // drives towards +x
  b.box("amber", 1.5, 0.55, 1.05, -0.25, 0.32, 0, { ch: 0.08 });
  b.box("graphite", 0.55, 0.85, 1.08, -0.95, 0.25, 0, { ch: 0.12 });
  b.box("charcoal", 0.5, 0.12, 0.5, -0.35, 0.87, 0, { ch: 0.03 });
  b.box("charcoal", 0.12, 0.5, 0.5, -0.62, 0.95, 0, { ch: 0.03 });
  for (const z of [-0.45, 0.45]) {
    b.bar("graphite", 0.035, [0.4, 0.85, z], [0.2, 2.05, z]);
    b.bar("graphite", 0.035, [-0.95, 1.05, z], [-0.75, 2.05, z]);
    b.cyl("rubber", 0.33, 0.24, 0.35, 0.33, z * 1.06, { axis: "z", seg: 16 });
    b.cyl("steel", 0.15, 0.26, 0.35, 0.33, z * 1.06, { axis: "z", seg: 10 });
    b.cyl("rubber", 0.25, 0.2, -0.85, 0.25, z, { axis: "z", seg: 14 });
  }
  b.box("graphite", 1.0, 0.05, 1.0, -0.27, 2.03, 0);
  b.bar("charcoal", 0.02, [0.18, 0.85, 0], [0.0, 1.2, 0]);
  b.torus("charcoal", 0.15, 0.018, -0.02, 1.22, 0, "x");
  for (const z of [-0.3, 0.3]) {
    b.box("steelDark", 0.12, 2.2, 0.09, 0.78, 0.1, z);
    b.box("steel", 1.1, 0.05, 0.13, 1.38, 0.1, z * 0.8);
  }
  b.box("steelDark", 0.08, 0.35, 0.8, 0.87, 0.12, 0);
  b.box("steelDark", 0.1, 0.08, 0.7, 0.78, 2.2, 0);
  b.cyl("amberLight", 0.06, 0.09, -0.7, 2.08, 0.3, { seg: 8 });
  if (load) b.inst(load, 1.5, 0.12, 0, Math.PI / 2, 0.95);
}

/** Semi-trailer reversed to a dock: rear doors at the origin, cab towards +z. */
export function truck(b: Builder) {
  b.box("housing", 2.5, 2.7, 10, 0, 1.15, 5.1, { ch: 0.05 });
  for (let i = 0; i < 9; i++) for (const x of [-1.26, 1.26]) b.box("housingDark", 0.02, 2.4, 0.04, x, 1.3, 0.9 + i * 1.08);
  b.box("greenDark", 2.52, 0.45, 9.2, 0, 1.6, 5.1);
  b.box("charcoal", 1.2, 0.2, 9.6, 0, 0.95, 5.1);
  for (const z of [1.6, 2.7, 3.8]) for (const x of [-1, 1]) wheel(b, x, z);
  b.box("green", 2.4, 1.0, 2.3, 0, 0.55, 12.1, { ch: 0.1 });
  b.box("green", 2.4, 1.55, 1.9, 0, 1.5, 12.2, { ch: 0.14 });
  b.box("charcoal", 2.1, 0.75, 0.05, 0, 2.05, 13.16);
  for (const x of [-1.21, 1.21]) b.box("charcoal", 0.02, 0.65, 0.9, x, 2.1, 12.5);
  b.box("charcoal", 2.2, 0.35, 0.1, 0, 0.55, 13.28, { ch: 0.03 });
  for (const x of [-0.9, 0.9]) b.box("lamp", 0.35, 0.14, 0.03, x, 0.98, 13.26);
  b.box("charcoal", 0.9, 0.5, 3.2, 0, 0.55, 10.6);
  for (const z of [10.7, 12.6]) for (const x of [-1, 1]) wheel(b, x, z);
}

function wheel(b: Builder, x: number, z: number) {
  b.cyl("rubber", 0.48, 0.36, x, 0.48, z, { axis: "x", seg: 18 });
  b.cyl("steel", 0.24, 0.38, x, 0.48, z, { axis: "x", seg: 10 });
}

/** Sectional dock door in the front parapet, seen from inside. */
export function dockDoor(b: Builder, open: boolean) {
  b.box("steelDark", 0.18, 3.4, 0.25, -1.6, 0, 0);
  b.box("steelDark", 0.18, 3.4, 0.25, 1.6, 0, 0);
  b.box("steelDark", 3.4, 0.3, 0.3, 0, 3.3, 0);
  if (open) b.box("housing", 3, 0.35, 0.08, 0, 2.95, 0);
  else for (let i = 0; i < 6; i++) b.box("housing", 3, 0.53, 0.07, 0, i * 0.55, 0, { ch: 0.02 });
  b.box("steel", 2.2, 0.06, 1.8, 0, 0.01, -1);
  b.box("amber", 0.1, 0.07, 1.8, -1.12, 0.01, -1);
  b.box("amber", 0.1, 0.07, 1.8, 1.12, 0.01, -1);
  for (const x of [-1.55, 1.55]) b.inst("bollard", x, 0, -0.55);
  b.box(open ? "greenLight" : "amberLight", 0.14, 0.14, 0.05, 1.9, 2.4, -0.1);
}

export function workbench(b: Builder, w = 1.8, o: { pegboard?: boolean; top?: "wood" | "steel" | "housing" } = {}) {
  b.box(o.top ?? "wood", w, 0.06, 0.75, 0, 0.84, 0, { ch: 0.012 });
  for (const x of [-w / 2 + 0.06, w / 2 - 0.06])
    for (const z of [-0.32, 0.32]) b.box("graphite", 0.06, 0.84, 0.06, x, 0, z);
  b.box("graphite", w - 0.1, 0.03, 0.6, 0, 0.22, 0);
  if (o.pegboard) {
    b.box("graphite", 0.05, 1.3, 0.05, -w / 2 + 0.06, 0.9, -0.35);
    b.box("graphite", 0.05, 1.3, 0.05, w / 2 - 0.06, 0.9, -0.35);
    b.box("housingDark", w - 0.15, 0.6, 0.03, 0, 1.4, -0.35);
    b.box("lamp", w - 0.4, 0.03, 0.1, 0, 2.14, -0.18);
    b.box("graphite", w, 0.05, 0.3, 0, 2.17, -0.2);
    for (let i = 0; i < 6; i++) b.box(i % 3 ? "steel" : "red", 0.035, 0.2 + (i % 3) * 0.08, 0.03, -w / 2 + 0.3 + i * ((w - 0.6) / 5), 1.52, -0.32);
  }
}

export function shelving(b: Builder, w: number, levels: number, o: { contents: "bins" | "boxes" | "files"; depth?: number; seed?: number }) {
  const d = o.depth ?? 0.5;
  const lh = 0.46;
  const h = levels * lh + 0.1;
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) b.box("steelDark", 0.05, h, 0.05, x, 0, z);
  const r = seeded(o.seed ?? 5);
  for (let l = 0; l < levels; l++) {
    const y = 0.1 + l * lh;
    b.box("steel", w, 0.025, d, 0, y, 0);
    const n = Math.floor(w / 0.38);
    for (let i = 0; i < n; i++) {
      if (r() > 0.88) continue;
      const x = -w / 2 + 0.2 + i * ((w - 0.4) / Math.max(1, n - 1));
      if (o.contents === "bins") b.inst("bin", x, y + 0.025, 0, 0, [0.95, 1, d / 0.5]);
      else if (o.contents === "boxes") b.box(r() > 0.5 ? "carton" : "cartonLight", 0.3, 0.2 + r() * 0.12, d * 0.8, x, y + 0.025, 0, { ch: 0.01 });
      else for (let k = 0; k < 4; k++) b.box(k % 3 === 0 ? "green" : k % 3 === 1 ? "housing" : "graphite", 0.07, 0.31, d * 0.75, x - 0.13 + k * 0.085, y + 0.025, 0);
    }
  }
}

export function desk(b: Builder, screens = 2) {
  // user sits at +z
  b.box("housing", 1.6, 0.04, 0.75, 0, 0.72, 0, { ch: 0.01 });
  for (const x of [-0.74, 0.74]) b.box("graphite", 0.05, 0.72, 0.65, x, 0, 0);
  for (let i = 0; i < screens; i++) {
    const x = (i - (screens - 1) / 2) * 0.62;
    b.box("charcoal", 0.58, 0.36, 0.04, x, 0.92, -0.16, { ch: 0.01 });
    b.box("screen", 0.53, 0.31, 0.01, x, 0.945, -0.136);
    b.box("screenLine", 0.3, 0.02, 0.012, x - 0.08, 1.18, -0.134);
    b.box("screenLine", 0.2, 0.02, 0.012, x - 0.13, 1.11, -0.134);
    b.box("steelDark", 0.06, 0.2, 0.06, x, 0.75, -0.2);
  }
  b.box("charcoal", 0.45, 0.02, 0.15, 0, 0.76, 0.12);
  officeChair(b, 0.05, 0.75);
}

export function officeChair(b: Builder, x: number, z: number, ry = 0) {
  b.at(x, 0, z, ry, () => {
    b.cyl("steelDark", 0.28, 0.05, 0, 0, 0, { seg: 5 });
    b.cyl("steelDark", 0.03, 0.4, 0, 0.04, 0, { seg: 6 });
    b.box("charcoal", 0.48, 0.08, 0.46, 0, 0.44, 0, { ch: 0.03 });
    b.box("charcoal", 0.44, 0.55, 0.07, 0, 0.6, 0.23, { ch: 0.03 });
  });
}

/** Framed glazing panel along x. */
export function glazing(b: Builder, w: number, h: number) {
  b.box("glass", w, h, 0.03, 0, 0, 0);
  b.box("steelDark", w, 0.07, 0.07, 0, 0, 0);
  b.box("steelDark", w, 0.07, 0.07, 0, h - 0.07, 0);
  const n = Math.max(1, Math.round(w / 1.8));
  for (let i = 0; i <= n; i++) b.box("steelDark", 0.05, h, 0.06, -w / 2 + (i * w) / n, 0, 0);
}

/** Wire mesh cage panel along x. */
export function meshPanel(b: Builder, w: number, h = 1.9, colour: "amber" | "red" | "steel" = "amber") {
  b.box(colour, 0.06, h, 0.06, -w / 2, 0, 0);
  b.box(colour, 0.06, h, 0.06, w / 2, 0, 0);
  b.box(colour, w, 0.05, 0.05, 0, h - 0.05, 0);
  b.box(colour, w, 0.05, 0.05, 0, 0.12, 0);
  const step = b.detail ? 0.16 : 0.4;
  for (let x = -w / 2 + step; x < w / 2; x += step) b.box("steelDark", 0.012, h - 0.2, 0.012, x, 0.15, 0);
  for (let y = 0.5; y < h - 0.1; y += 0.42) b.box("steelDark", w, 0.012, 0.012, 0, y, 0);
}

/** Painted floor rectangle outline. */
export function floorLines(b: Builder, w: number, d: number, colour: "line" | "amber" | "lime" = "line", t = 0.08) {
  b.box(colour, w, 0.012, t, 0, 0.004, -d / 2);
  b.box(colour, w, 0.012, t, 0, 0.004, d / 2);
  b.box(colour, t, 0.012, d, -w / 2, 0.004, 0);
  b.box(colour, t, 0.012, d, w / 2, 0.004, 0);
}
