import { seeded } from "@/features/factory/core/builder";
import * as kit from "@/features/factory/objects/equipment";
import { models } from "@/features/machines/models";
import { bake } from "@/features/machines/scene/bake";
import type { MachineSlug } from "@/features/machines/types";
import { extraModels } from "../equipment/extra";
import { plain, type SiteBuilder, type SiteColour } from "../engine/finishes";
import { person, type Pose } from "./people";
import { closeUp } from "./props";
import * as out from "./site";

type P = Record<string, number | string | boolean>;
export interface Asset {
  /** Shape, shared by every object with the same parameters. */
  build: (b: SiteBuilder, p: P) => void;
  /** Goods that differ per object: only `b.inst`. */
  goods?: (b: SiteBuilder, p: P, rnd: () => number) => void;
  /** Flat marks and the like, which cast no shadow. */
  flat?: boolean;
  /** Only worth drawing from nearby. */
  near?: boolean;
}
const n = (p: P, k: string, d: number) => (typeof p[k] === "number" ? (p[k] as number) : d);
const s = (p: P, k: string, d: string) => (typeof p[k] === "string" ? (p[k] as string) : d);

const RACK = { bay: 2.7, level: 1.85, depth: 1.1 };

/** The truck in one piece, for the ones that drive around. */
const forkliftWhole = (b: SiteBuilder) => {
  if (!b.part("forklift.frame")) return kit.forklift(plain(b));
  for (const k of ["cover", "guard", "front", "rear", "mast", "forks"]) b.part(`forklift.${k}`);
};

const machine = (slug: MachineSlug): Asset => ({
  build: (b) => {
    const m = models[slug];
    // The pad keeps its outline readable from the gallery.
    b.box("plinth", m.size[0] + 0.5, 0.025, m.size[2] + 0.5, m.centre[0], 0, m.centre[2]);
    bake(plain(b), m.nodes, 1);
  },
});

export const assets: Record<string, Asset> = {
  ...Object.fromEntries((Object.keys(models) as MachineSlug[]).map((k) => [k, machine(k)])),
  ...Object.fromEntries(Object.entries(extraModels).map(([k, m]) => [k, { build: (b: SiteBuilder) => bake(plain(b), m.nodes, 1) } satisfies Asset])),

  /** Distant stand-in for the real machine, whose own files load when it is opened. */
  "mekanika-evo": {
    build: (b) => {
      for (const x of [-0.385, 0.385]) b.box("steel", 0.06, 0.06, 0.77, x, 0.07, 0);
      for (const z of [-0.33, 0, 0.33]) b.box("steel", 0.71, 0.03, 0.06, 0, 0.08, z);
      for (const x of [-0.385, 0.385]) for (const z of [-0.35, 0.35]) b.cyl("rubber", 0.02, 0.07, x, 0, z, { seg: 10 });
      for (const x of [-0.42, 0.42]) b.box("charcoal", 0.006, 0.36, 0.2, x, 0.05, 0.05);
      b.box("steel", 0.83, 0.06, 0.06, 0, 0.33, 0.05);
      b.box("charcoal", 0.16, 0.16, 0.01, 0.06, 0.28, 0.1);
      b.box("housingDark", 0.16, 0.24, 0.05, 0.06, 0.28, 0.13);
      b.cyl("charcoal", 0.04, 0.26, 0.06, 0.14, 0.19, { seg: 16 });
      for (const x of [-0.45, 0.45]) b.box("charcoal", 0.06, 0.06, 0.08, x, 0.3, 0.05);
    },
  },
  "service-table": {
    build: (b, p) => {
      const [w, d] = [n(p, "w", 3), n(p, "d", 1.6)];
      b.box("slateDark", w, 0.05, d, 0, 0.79, 0, { ch: 0.01 });
      b.box("slate", w - 0.1, 0.01, d - 0.1, 0, 0.84, 0);
      for (const x of [-w / 2 + 0.1, 0, w / 2 - 0.1]) for (const z of [-d / 2 + 0.1, d / 2 - 0.1]) b.box("cobalt", 0.07, 0.79, 0.07, x, 0, z);
      for (const z of [-d / 2 + 0.1, d / 2 - 0.1]) b.box("cobalt", w - 0.2, 0.05, 0.05, 0, 0.2, z);
    },
  },

  /* storage */
  "pallet-rack": {
    build: (b, p) => {
      const bays = n(p, "bays", 8);
      const levels = n(p, "levels", 5);
      const w = bays * RACK.bay;
      const rows = p.double ? [-0.72, 0.72] : [0];
      const top = RACK.level * levels - 0.5;
      for (const r of rows) {
        for (let i = 0; i <= bays; i++) {
          const x = -w / 2 + i * RACK.bay;
          for (const z of [-0.5, 0.5]) b.box("blue", 0.1, top, 0.08, x, 0, r + z);
          for (let y = 0.3; y < top - 0.9; y += 1.85) b.bar("blue", 0.02, [x, y, r - 0.5], [x, y + 1.8, r + 0.5], 4);
        }
        for (let l = 1; l < levels; l++) for (const z of [-0.5, 0.5]) b.box("amber", w, 0.12, 0.05, 0, l * RACK.level - 0.12, r + z);
      }
      const e = p.double ? 1.35 : 0.68;
      for (const x of [-w / 2 - 0.15, w / 2 + 0.15]) b.box("yellow", 0.09, 0.4, e * 2, x, 0, 0);
    },
    goods: (b, p, rnd) => {
      const bays = n(p, "bays", 8);
      const levels = n(p, "levels", 5);
      const kinds = s(p, "loads", "p-wrapped,p-cartons").split(",");
      for (const r of p.double ? [-0.72, 0.72] : [0])
        for (let l = 0; l < levels; l++)
          for (let i = 0; i < bays; i++)
            for (const k of [-0.64, 0.64]) if (rnd() < n(p, "fill", 0.84)) b.inst(kinds[Math.floor(rnd() * kinds.length)], (-bays / 2 + i + 0.5) * RACK.bay + k, l * RACK.level, r + (rnd() - 0.5) * 0.05);
    },
  },
  cantilever: {
    build: (b, p) => {
      const len = n(p, "length", 12);
      for (let x = -len / 2; x <= len / 2; x += 2) {
        b.box("blue", 0.24, 5.2, 0.3, x, 0, 0);
        b.box("blue", 0.2, 0.2, 2.6, x, 0, 0);
        for (let l = 0; l < 5; l++) for (const k of [-0.7, 0.7]) b.box("amber", 0.1, 0.13, 1.2, x, 0.75 + l * 0.95, k);
      }
      b.box("blue", len, 0.1, 0.1, 0, 4.9, 0);
      b.box("blue", len, 0.1, 0.1, 0, 2.4, 0);
    },
    goods: (b, p, rnd) => {
      const len = n(p, "length", 12);
      for (let x = -len / 2 + 3; x < len / 2; x += 6) for (let l = 0; l < 5; l++) for (const k of [-0.98, -0.4, 0.4, 0.98]) if (rnd() < 0.85) b.inst(rnd() > 0.4 ? "bar-bundle" : "tube-bundle", x, 0.88 + l * 0.95, k);
    },
  },
  rows: {
    // goods standing on the floor in lanes: cols along x, rows along z
    build: (b, p) => {
      const [c, r] = [n(p, "cols", 2), n(p, "rows", 5)];
      const [gx, gz] = [n(p, "gx", 1.4), n(p, "gz", 1.25)];
      if (!p.bare) plainLines(b, c * gx + 0.3, r * gz + 0.3, "whiteLine");
    },
    goods: (b, p, rnd) => {
      const [c, r] = [n(p, "cols", 2), n(p, "rows", 5)];
      const [gx, gz] = [n(p, "gx", 1.4), n(p, "gz", 1.25)];
      const kinds = s(p, "loads", "p-wrapped").split(",");
      for (let i = 0; i < c; i++) for (let k = 0; k < r; k++) {
        if (rnd() > n(p, "fill", 0.85)) continue;
        const kind = kinds[Math.floor(rnd() * kinds.length)];
        const [x, z] = [(i - (c - 1) / 2) * gx, (k - (r - 1) / 2) * gz];
        for (let l = 0; l < n(p, "stack", 1); l++) b.inst(closeUp(kind), x, l * n(p, "dy", 1), z, (rnd() - 0.5) * 0.05);
      }
    },
  },
  shelving: {
    build: (b, p) => kit.shelving(plain(b), n(p, "w", 4), n(p, "levels", 4), { contents: "files", depth: 0.5, seed: 5 }),
    near: true,
  },
  "bin-shelf": {
    build: (b, p) => {
      const w = n(p, "w", 4);
      for (let i = 0; i <= w; i += 2) for (const z of [-0.25, 0.25]) b.box("galvanised", 0.05, 2.3, 0.05, -w / 2 + i, 0, z);
      for (let l = 0; l < 5; l++) b.box("galvanised", w, 0.03, 0.55, 0, 0.12 + l * 0.46, 0);
    },
    goods: (b, p, rnd) => {
      const w = n(p, "w", 4);
      for (let l = 0; l < 5; l++) for (let x = -w / 2 + 0.22; x < w / 2; x += 0.4) if (rnd() < 0.9) b.inst("bin", x, 0.15 + l * 0.46, 0);
    },
  },
  "stacker-crane": {
    // runs along x in a high-bay aisle
    build: (b, p) => {
      const h = n(p, "height", 17);
      b.box("amber", 3.4, 0.42, 0.5, 0, 0.1, 0, { ch: 0.04 });
      for (const x of [-1.25, 1.25]) b.box("amber", 0.3, h, 0.4, x, 0.5, 0);
      b.box("amber", 3.1, 0.35, 0.45, 0, h + 0.4, 0);
      const y = n(p, "at", 7);
      b.box("graphite", 2.2, 0.16, 1.1, 0, y, 0);
      b.box("housing", 0.7, 2, 0.9, 1.75, y - 0.4, 0, { ch: 0.05 });
      b.box("clear", 0.72, 0.8, 0.7, 1.75, y + 0.6, 0);
      b.box("slate", 0.9, 1.9, 0.6, -2, 0.5, 0);
      for (let i = 0; i < h; i += 0.5) b.box("steel", 0.03, 0.03, 0.3, -1.45, 0.6 + i, 0);
    },
    goods: (b, p) => b.inst("p-wrapped+", 0, n(p, "at", 7) + 0.16, 0),
  },
  rail: { build: (b, p) => (b.box("steel", n(p, "length", 40), 0.07, 0.09, 0, 0, 0), void b.box("steel", n(p, "length", 40), 0.1, 0.1, 0, n(p, "height", 18), 0)) },

  /* movement of goods */
  "forklift-loaded": { build: (b) => forkliftWhole(b), goods: (b) => b.inst("p-cartons+", 1.5, 0.12, 0, Math.PI / 2, 0.95) },
  agv: { build: (b) => agv(b), goods: (b, p) => p.load && b.inst(String(p.load), 0, 0.34, 0) },
  "pallet-truck": {
    build: (b) => {
      if (b.part("pallet-jack")) return;
      for (const z of [-0.2, 0.2]) b.box("amber", 1.15, 0.07, 0.16, 0.3, 0.08, z);
      b.box("amber", 0.25, 0.5, 0.5, -0.42, 0.08, 0, { ch: 0.05 });
      b.bar("charcoal", 0.025, [-0.5, 0.5, 0], [-0.95, 1.15, 0]);
      b.box("charcoal", 0.05, 0.05, 0.4, -0.97, 1.14, 0);
    },
    near: true,
  },
  "chip-bin": {
    build: (b) => {
      // Tipping skip: pressed ribs, rolled rim, fork pockets, swarf inside
      b.prism("blue", [[-0.55, 0.24], [0.42, 0.24], [0.74, 0.92], [-0.6, 0.92]], 0.86);
      b.box("steel", 1.22, 0.03, 0.78, 0.07, 0.895, 0);
      for (const z of [-0.45, 0.45]) b.box("blue", 1.42, 0.05, 0.05, 0.07, 0.9, z);
      b.box("blue", 0.05, 0.05, 0.9, -0.62, 0.9, 0);
      b.box("blue", 0.05, 0.05, 0.9, 0.76, 0.9, 0);
      for (const z of [-0.44, 0.44]) for (const x of [-0.4, 0, 0.36]) b.box("blue", 0.05, 0.62, 0.03, x, 0.27, z);
      for (const z of [-0.25, 0.25]) b.box("charcoal", 1.05, 0.09, 0.2, -0.05, 0.15, z);
      b.bar("steelDark", 0.018, [-0.62, 0.75, -0.3], [-0.78, 1.02, -0.3]);
      b.bar("steelDark", 0.018, [-0.62, 0.75, 0.3], [-0.78, 1.02, 0.3]);
      b.bar("steelDark", 0.018, [-0.78, 1.02, -0.3], [-0.78, 1.02, 0.3]);
      for (const x of [-0.35, 0.35]) for (const z of [-0.35, 0.35]) b.cyl("rubber", 0.1, 0.06, x, 0.1, z, { axis: "z", seg: 10 });
    },
    near: true,
  },

  /* production */
  conveyor: {
    build: (b, p) => kit.conveyor(plain(b), n(p, "length", 8), { rollers: !!p.rollers, width: n(p, "width", 0.8) }),
  },
  station: {
    // one post of the assembly line: bench, screen, tools on a rail, parts
    build: (b) => {
      kit.workbench(plain(b), 2.2, { pegboard: true, top: "housing" });
      b.box("tray", 2.6, 0.08, 0.1, 0, 2.5, 0.25);
      for (const x of [-1.2, 1.2]) b.box("graphite", 0.07, 2.5, 0.07, x, 0, 0.25);
      for (const x of [-0.4, 0.5]) {
        b.box("charcoal", 0.012, 0.9, 0.012, x, 1.6, 0.25);
        b.box("cobalt", 0.07, 0.24, 0.07, x, 1.38, 0.25, { ch: 0.01 });
      }
      b.box("charcoal", 0.5, 0.32, 0.03, 0.8, 1.45, -0.2, { rx: -0.15 });
      b.box("screenLine", 0.3, 0.015, 0.032, 0.75, 1.64, -0.21, { rx: -0.15 });
      b.box("rubber", 2.2, 0.02, 1, 0, 0, 0.95);
    },
    goods: (b) => {
      b.inst("drive", 0, 0.9, 0.05);
      for (const x of [-0.85, -0.5]) b.inst("bin", x, 0.9, -0.12, 0, 0.7);
    },
  },
  "weld-cell": {
    build: (b) => {
      const [w, d] = [7, 5];
      b.box("plinth", w, 0.03, d, 0, 0, 0);
      for (const z of [-d / 2, d / 2]) for (let i = 0; i < 4; i++) if (z < 0 || i !== 1) weldPanel(b, -w / 2 + (i + 0.5) * (w / 4), z, w / 4, 0);
      for (const x of [-w / 2, w / 2]) for (let i = 0; i < 3; i++) weldPanel(b, x, -d / 2 + (i + 0.5) * (d / 3), d / 3, Math.PI / 2);
      // positioner with a frame
      b.at(1.3, 0, 0, 0, () => {
        for (const z of [-1.5, 1.5]) b.box("slate", 0.7, 1, 0.5, 0, 0, z, { ch: 0.04 });
        for (const x of [-0.5, 0.5]) b.box("steel", 0.1, 0.1, 2.4, x, 0.95, 0);
        for (const z of [-0.9, 0, 0.9]) b.box("steel", 1.1, 0.08, 0.1, 0, 0.97, z);
      });
      kit.controlCabinet(plain(b), -2.9, -1.9, { ry: Math.PI / 2 });
      b.cyl("slateDark", 0.2, 1.3, -2.8, 0, 1.8, { seg: 12 });
      b.box("housing", 2.8, 0.35, 1.8, 1.2, 3.2, 0, { ch: 0.05 });
      b.cyl("duct", 0.2, 5, 1.2, 3.5, 0, { seg: 12 });
    },
  },
  "tool-cabinet": {
    build: (b) => {
      b.box("slate", 1, 1.05, 0.6, 0, 0.08, 0, { ch: 0.02 });
      for (let i = 0; i < 5; i++) b.box("steel", 0.8, 0.02, 0.03, 0, 0.25 + i * 0.18, 0.31);
      b.box("wood", 1.04, 0.05, 0.64, 0, 1.13, 0);
      b.box("housing", 1, 0.9, 0.05, 0, 1.18, -0.28);
      for (let i = 0; i < 7; i++) b.box(i % 3 ? "steel" : "red", 0.03, 0.25 + (i % 3) * 0.1, 0.03, -0.4 + i * 0.13, 1.5, -0.24);
    },
    near: true,
  },
  terminal: { build: (b) => kit.terminal(plain(b), 0, 0), near: true },
  cabinet: { build: (b, p) => kit.controlCabinet(plain(b), 0, 0, { w: n(p, "w", 1), h: n(p, "h", 2) }) },
  workbench: { build: (b, p) => kit.workbench(plain(b), n(p, "w", 2), { pegboard: true }), near: true },
  mesh: { build: (b, p) => kit.meshPanel(plain(b), n(p, "w", 3), 2.1, "amber") },
  glazing: { build: (b, p) => kit.glazing(plain(b), n(p, "w", 6), n(p, "h", 3.2)) },
  board: {
    build: (b) => {
      b.box("graphite", 2.6, 1.5, 0.08, 0, 1, 0, { ch: 0.02 });
      b.box("white", 2.45, 1.35, 0.01, 0, 1.07, 0.045);
      for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) b.box((i + k) % 4 === 0 ? "amber" : (i * k) % 3 ? "slate" : "ice", 0.36, 0.3, 0.005, -0.95 + i * 0.47, 1.15 + k * 0.4, 0.053);
      for (const x of [-1.1, 1.1]) b.box("graphite", 0.07, 1.1, 0.5, x, 0, 0);
    },
    near: true,
  },

  /* quality */
  cmm: { build: (b) => cmm(b) },
  "lab-bench": {
    build: (b, p) => {
      const w = n(p, "w", 3.6);
      b.box("housing", w, 0.05, 0.8, 0, 0.86, 0, { ch: 0.01 });
      for (let i = 0; i < 3; i++) b.box("white", w / 3 - 0.05, 0.8, 0.7, -w / 3 + (i * w) / 3, 0.06, 0, { ch: 0.01 });
      b.box("charcoal", 0.55, 0.36, 0.03, -w * 0.32, 1.08, -0.15);
      b.box("screen", 0.5, 0.31, 0.01, -w * 0.32, 1.105, -0.13);
      b.box("screenLine", 0.3, 0.02, 0.012, -w * 0.32, 1.3, -0.128);
      // microscope
      b.box("charcoal", 0.24, 0.05, 0.3, 0, 0.91, 0);
      b.box("housing", 0.07, 0.4, 0.07, 0, 0.95, -0.1);
      b.cyl("housing", 0.05, 0.26, 0, 1.1, 0.04, { seg: 12 });
      b.bar("charcoal", 0.03, [0, 1.34, 0.04], [0, 1.44, 0.16]);
      // hardness tester
      b.box("slate", 0.3, 0.75, 0.42, w * 0.33, 0.91, 0, { ch: 0.03 });
      b.cyl("steel", 0.1, 0.08, w * 0.33, 1.05, 0.26, { seg: 14 });
      b.cyl("white", 0.1, 0.02, w * 0.33, 1.52, 0.215, { axis: "z", seg: 18 });
    },
    near: true,
  },
  "granite-table": {
    build: (b) => {
      b.box("graphite", 2, 0.28, 1.2, 0, 0.62, 0, { ch: 0.02 });
      for (const x of [-0.8, 0.8]) for (const z of [-0.45, 0.45]) b.box("slate", 0.1, 0.62, 0.1, x, 0, z);
      b.box("steel", 0.2, 0.05, 0.2, 0.55, 0.9, 0.1);
      b.box("steel", 0.04, 0.7, 0.04, 0.55, 0.95, 0.1);
      b.box("steelDark", 0.14, 0.1, 0.06, 0.48, 1.3, 0.1);
    },
    goods: (b) => b.inst("part", -0.3, 0.9, 0),
  },

  /* utilities */
  receiver: {
    build: (b) => {
      b.lathe("blue", [[0.1, 0.55], [0.75, 0.85], [0.75, 3.1], [0.1, 3.4]], 0, 0, 0, 24);
      for (let i = 0; i < 3; i++) b.box("steelDark", 0.1, 0.9, 0.1, Math.cos(i * 2.1) * 0.6, 0, Math.sin(i * 2.1) * 0.6);
      b.pipe("galvanised", 0.07, [[0.7, 2.6, 0], [1.2, 2.6, 0], [1.2, 5.3, 0]], { flange: "steelDark" });
      b.cyl("white", 0.09, 0.04, 0, 2.2, 0.77, { axis: "z", seg: 14 });
    },
  },
  chiller: {
    build: (b) => {
      b.box("girder", 5, 0.2, 1.8, 0, 0, 0);
      for (const y of [0.75, 1.55]) {
        b.cyl(y > 1 ? "slate" : "slateDark", 0.4, 4.2, 0, y, y > 1 ? -0.4 : 0.35, { axis: "x", seg: 24 });
        for (const x of [-2.15, 2.15]) b.cyl("steelDark", 0.45, 0.14, x, y, y > 1 ? -0.4 : 0.35, { axis: "x", seg: 24 });
      }
      b.cyl("housing", 0.34, 1.6, -0.5, 2.15, 0.1, { axis: "x", seg: 20 });
      b.box("housing", 0.9, 1.7, 0.5, 1.6, 0.2, 0.95, { ch: 0.03 });
      b.box("screen", 0.4, 0.28, 0.01, 1.6, 1.35, 1.21);
      for (const s of [-0.25, 0.25]) b.pipe("blue", 0.14, [[-2.2, 1 + s, 0.35], [-2.9, 1 + s, 0.35 + s], [-2.9, 4.8, 0.35 + s]], { flange: "steelDark" });
    },
  },
  "pump-skid": {
    build: (b, p) => {
      for (let i = 0; i < n(p, "count", 3); i++) {
        b.at(i * 1.3, 0, 0, 0, () => {
          b.box("plinth", 0.9, 0.15, 1.9, 0, 0, 0);
          b.cyl("cobalt", 0.21, 0.7, 0, 0.55, 0.35, { axis: "z", seg: 18 });
          b.cyl("slate", 0.3, 0.26, 0, 0.55, -0.4, { axis: "z", seg: 18 });
          b.pipe("galvanised", 0.09, [[0, 0.8, -0.4], [0, 2.1, -0.4], [0, 2.1, -1.2]], { flange: "steelDark" });
          b.torus("signRed", 0.13, 0.02, 0, 1.5, -0.22, "z");
        });
      }
      const w = n(p, "count", 3) * 1.3;
      b.cyl("galvanised", 0.15, w + 1, w / 2 - 0.65, 2.1, -1.2, { axis: "x", seg: 14 });
    },
  },
  switchgear: {
    build: (b, p) => {
      for (let i = 0; i < n(p, "count", 6); i++) b.at(i * 0.82, 0, 0, 0, () => {
        if (b.part("switchgear")) return;
        b.box("charcoal", 0.8, 0.1, 0.9, 0, 0, 0);
        b.box("housing", 0.79, 2.15, 0.9, 0, 0.1, 0, { ch: 0.012 });
        b.box("graphite", 0.5, 0.28, 0.01, 0, 1.7, 0.455);
        b.box("greenLight", 0.04, 0.04, 0.02, -0.22, 1.5, 0.455);
        b.box("amberLight", 0.04, 0.04, 0.02, -0.12, 1.5, 0.455);
        b.box("steelDark", 0.05, 0.3, 0.03, 0.28, 1, 0.465);
      });
    },
  },
  boiler: {
    build: (b) => {
      if (b.part("boiler")) return void b.cyl("duct", 0.32, 6, -1.6, 2.2, 0, { seg: 24 });
      b.box("girder", 4.6, 0.25, 1.5, 0, 0, 0);
      b.cyl("housing", 1, 4, 0, 1.3, 0, { axis: "x", seg: 32 });
      b.cyl("slateDark", 1.02, 0.25, 2, 1.3, 0, { axis: "x", seg: 32 });
      b.cyl("red", 0.35, 0.7, 2.4, 1.2, 0, { axis: "x", seg: 20 });
      b.cyl("duct", 0.32, 6, -1.6, 2.2, 0, { seg: 18 });
      b.pipe("galvanised", 0.12, [[0.4, 2.2, 0], [0.4, 3.4, 0], [0.4, 3.4, 2]], { flange: "steelDark" });
    },
  },

  /* offices */
  desks: {
    build: (b, p) => {
      for (let i = 0; i < n(p, "count", 4); i++) for (const k of [0, 1]) b.at((i - (n(p, "count", 4) - 1) / 2) * 1.75, 0, k ? 0.42 : -0.42, k ? 0 : Math.PI, () => kit.desk(plain(b), 2));
      b.box("slate", n(p, "count", 4) * 1.75, 0.45, 0.04, 0, 0.72, 0);
    },
  },
  "meeting-table": {
    build: (b, p) => {
      const w = n(p, "w", 4.8);
      b.box("timber", w, 0.06, 1.5, 0, 0.72, 0, { ch: 0.02 });
      for (const x of [-w / 3, w / 3]) b.box("graphite", 0.5, 0.72, 0.6, x, 0, 0);
      for (let i = 0; i < Math.floor(w / 0.9); i++) for (const k of [-1, 1]) kit.officeChair(plain(b), -w / 2 + 0.6 + i * 0.9, k * 1.1, k > 0 ? 0 : Math.PI);
      b.box("charcoal", 2.4, 1.35, 0.06, 0, 1.05, -2.6, { ch: 0.02 });
      b.box("screen", 2.3, 1.25, 0.01, 0, 1.1, -2.56);
      for (let i = 0; i < 4; i++) b.box("screenLine", 0.9 - i * 0.16, 0.03, 0.012, -0.5, 1.5 + i * 0.16, -2.555);
    },
  },
  reception: {
    build: (b) => {
      b.box("timber", 5, 1.1, 0.5, 0, 0, 0, { ch: 0.02 });
      b.box("render", 5.3, 0.06, 0.8, 0, 1.1, 0.05);
      b.box("render", 6, 3, 0.15, 0, 0, -2.4);
      b.prism("trim", [[-0.9, 2.4], [-0.5, 2.4], [0, 1.45], [0.5, 2.4], [0.9, 2.4], [0.2, 1], [-0.2, 1]], 0.06, 0, 0, -2.3);
      for (const x of [-4.6, 4.6]) for (let i = 0; i < 2; i++) {
        b.box("slate", 1.9, 0.42, 0.85, x, 0, 3.4 + i * 2.2, { ch: 0.06 });
        b.box("slate", 1.9, 0.5, 0.2, x, 0.35, 3.4 + i * 2.2 + (i ? 0.4 : -0.4), { ch: 0.05 });
      }
    },
  },
  videowall: {
    build: (b) => {
      b.box("charcoal", 7.4, 2.5, 0.16, 0, 0.9, 0);
      for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) {
        const [x, y] = [-2.7 + i * 1.8, 1 + k * 1.15];
        b.box("screen", 1.76, 1.1, 0.01, x, y, 0.09);
        for (let j = 0; j < 4; j++) b.box((i + j) % 5 === 1 ? "amberLight" : "screenLine", 0.3 + ((i * 3 + j * 5 + k) % 4) * 0.28, 0.035, 0.012, x - 0.25, y + 0.2 + j * 0.2, 0.095);
      }
    },
  },
  servers: {
    build: (b) => {
      for (let i = 0; i < 4; i++) {
        b.box("charcoal", 0.7, 2.05, 1, i * 0.74, 0, 0, { ch: 0.01 });
        for (let k = 0; k < 9; k++) b.box(k % 4 ? "greenLight" : "iceLight", 0.06, 0.015, 0.01, i * 0.74 - 0.2, 0.3 + k * 0.19, 0.505);
      }
    },
    near: true,
  },
  partition: { build: (b, p) => kit.glazing(plain(b), n(p, "w", 6), n(p, "h", 2.9)) },
  planter: {
    build: (b) => {
      b.box("render", 0.55, 0.55, 0.55, 0, 0, 0, { ch: 0.03 });
      b.box("soil", 0.47, 0.02, 0.47, 0, 0.54, 0);
      if (b.part("topiary", { at: [0, 0.45, 0] })) return;
      for (let i = 0; i < 6; i++) b.ball(i % 2 ? "leaf" : "leafDark", 0.24, Math.cos(i * 1.05) * 0.2, 0.85 + (i % 3) * 0.25, Math.sin(i * 1.05) * 0.2);
    },
    near: true,
  },
  mezzanine: { build: (b, p) => mezzanine(b, n(p, "w", 22), n(p, "d", 13), n(p, "h", 4.8)) },

  /* marks on the floor */
  lane: {
    flat: true,
    build: (b, p) => {
      const [w, d] = [n(p, "w", 40), n(p, "d", 5)];
      const c = s(p, "edge", "yellow") as SiteColour;
      for (const k of [-d / 2, d / 2]) b.box(c, w, 0.008, 0.12, 0, 0.002, k);
      if (p.arrows) for (let x = -w / 2 + 6; x < w / 2; x += 18) b.turn([x, 0.006, d / 4], [-Math.PI / 2, 0, 0], () => b.prism("whiteLine", [[-0.9, -0.1], [0.3, -0.1], [0.3, -0.35], [1, 0], [0.3, 0.35], [0.3, 0.1], [-0.9, 0.1]], 0.004));
    },
  },
  walkway: {
    flat: true,
    build: (b, p) => {
      const [w, d] = [n(p, "w", 20), n(p, "d", 1.2)];
      b.box("walkway", w, 0.006, d, 0, 0.001, 0);
      for (const k of [-d / 2, d / 2]) b.box("whiteLine", w, 0.008, 0.08, 0, 0.002, k);
    },
  },
  zebra: { flat: true, build: (b, p) => { for (let i = 0; i < n(p, "count", 7); i++) b.box("whiteLine", 0.45, 0.01, n(p, "d", 4), (i - (n(p, "count", 7) - 1) / 2) * 0.9, 0.004, 0); } },
  bayline: { flat: true, build: (b, p) => plainLines(b, n(p, "w", 6), n(p, "d", 5), s(p, "c", "yellow") as SiteColour) },
  hatch: { flat: true, build: (b, p) => { const w = n(p, "w", 3); for (let x = -w / 2; x < w / 2; x += 0.5) b.box("yellow", 0.16, 0.008, n(p, "d", 1.6), x + 0.2, 0.002, 0, { ry: 0.6 }); } },
  sign: {
    // hanging department sign, readable from the main aisle
    build: (b) => {
      // Plain aisle sign: direction arrow on a blue field, no lettering
      b.box("galvanised", 3.2, 0.9, 0.05, 0, 6.3, 0);
      b.box("white", 3.12, 0.82, 0.06, 0, 6.34, 0);
      b.box("signBlue", 0.82, 0.82, 0.064, -1.15, 6.34, 0);
      b.prism("white", [[-0.06, -0.24], [0.06, -0.24], [0.06, 0.02], [0.2, 0.02], [0, 0.26], [-0.2, 0.02], [-0.06, 0.02]], 0.068, -1.15, 6.75, 0);
      for (const x of [-1.4, 1.4]) b.box("galvanised", 0.02, 4, 0.02, x, 7.3, 0);
    },
  },

  /* people */
  person: { build: (b, p) => person(b, s(p, "role", "operator") as "operator", s(p, "pose", "stand") as Pose), near: true },

  /* outside */
  tree: { build: (b, p) => out.tree(b, n(p, "v", 1)) },
  hedge: { build: (b, p) => out.hedge(b, n(p, "length", 10)) },
  car: { build: (b, p) => out.car(b, s(p, "c", "carWhite") as SiteColour, s(p, "kind", "sedan")) },
  truck: { build: out.lorry },
  "lamp-post": { build: out.lampPost },
  fence: { build: (b, p) => out.fence(b, n(p, "length", 30)) },
  gatehouse: { build: out.gatehouse },
  silo: { build: (b, p) => out.silo(b, n(p, "h", 12)) },
  "cooling-tower": { build: out.coolingTower },
  transformer: { build: out.transformer },
  tank: { build: (b, p) => out.tankVertical(b, n(p, "r", 2.2), n(p, "h", 6)) },
  "pipe-bridge": { build: (b, p) => out.pipeBridge(b, n(p, "length", 40), n(p, "y", 5.2)) },
  pylon: { build: out.pylon },
  neighbour: { build: (b, p) => out.neighbour(b, n(p, "w", 60), n(p, "h", 10), n(p, "d", 40), n(p, "kind", 0)) },
  pad: { flat: true, build: (b, p) => out.pad(b, s(p, "c", "yard") as SiteColour, n(p, "w", 20), n(p, "d", 20), n(p, "y", 0), s(p, "kerbs", "")) },
  manhole: { flat: true, build: (b, p) => out.manhole(b, !!p.gully) },
  wood: {
    // trees seen from a distance: n of them over w by d metres
    build: (b, p) => void b.box("soil", n(p, "w", 60), 0.02, n(p, "d", 20), 0, -0.05, 0),
    goods: (b, p, rnd) => {
      const [w, d] = [n(p, "w", 60), n(p, "d", 20)];
      for (let i = 0; i < n(p, "n", 40); i++) b.inst(`tree-${1 + Math.floor(rnd() * 5)}`, (rnd() - 0.5) * w, 0, (rnd() - 0.5) * d, rnd() * 6.28, 0.8 + rnd() * 0.7);
    },
  },
  kerb: { flat: true, build: (b, p) => void b.box("kerb", n(p, "w", 20), 0.16, 0.25, 0, 0, 0) },
  dashes: { flat: true, build: (b, p) => { for (let x = -n(p, "w", 40) / 2 + 2; x < n(p, "w", 40) / 2; x += 6) b.box("whiteLine", 3, 0.01, 0.15, x, 0.03, 0); } },
  "parking-lines": { flat: true, build: (b, p) => { const c = n(p, "count", 12); for (let i = 0; i <= c; i++) b.box("whiteLine", 0.1, 0.01, 5, (i - c / 2) * 2.7, 0.03, 0); } },
  bridge: {
    // glazed link between the offices and the plant, along z
    build: (b, p) => {
      const len = n(p, "length", 14);
      b.box("render", 3.4, 0.35, len, 0, -0.35, 0);
      b.box("render", 3.4, 0.25, len, 0, 3, 0);
      for (const x of [-1.6, 1.6]) {
        b.box("clear", 0.05, 3, len, x, 0, 0);
        for (let z = -len / 2; z <= len / 2; z += 2) b.box("trim", 0.1, 3, 0.1, x, 0, z);
      }
      for (const z of [-len / 4, len / 4]) b.box("girder", 2.6, 4.2, 0.35, 0, -4.5, z);
    },
  },
  terrace: {
    // raised forecourt with steps along the south edge; its top is level with the halls
    build: (b, p) => {
      const [w, d] = [n(p, "w", 50), n(p, "d", 12)];
      b.box("paving", w, 1.2, d, 0, -1.2, 0);
      for (let i = 0; i < 6; i++) b.box("paving", n(p, "steps", 18), 1.15 - (i + 1) * 0.165, 0.34, 0, -1.15, d / 2 + 0.17 + i * 0.34);
      for (const x of [-1, 1]) b.box("render", 0.3, 0.5, 2.4, (x * n(p, "steps", 18)) / 2, -0.6, d / 2 + 1.1);
    },
  },
  canopy: {
    build: (b, p) => {
      const w = n(p, "w", 12);
      b.box("trim", w, 0.3, 5, 0, 3.6, 2.2);
      for (const x of [-w / 2 + 0.5, w / 2 - 0.5]) b.cyl("galvanised", 0.12, 3.6, x, 0, 4.2, { seg: 12 });
      b.box("highbay", w - 2, 0.03, 0.2, 0, 3.58, 2);
    },
  },
};

function plainLines(b: SiteBuilder, w: number, d: number, c: SiteColour, t = 0.09) {
  for (const z of [-d / 2, d / 2]) b.box(c, w, 0.008, t, 0, 0.002, z);
  for (const x of [-w / 2, w / 2]) b.box(c, t, 0.008, d, x, 0.002, 0);
}

function weldPanel(b: SiteBuilder, x: number, z: number, w: number, ry: number) {
  b.at(x, 0, z, ry, () => {
    b.box("amberDark", w - 0.08, 1.9, 0.02, 0, 0.25, 0);
    for (const k of [-w / 2, w / 2]) b.box("graphite", 0.07, 2.2, 0.07, k, 0, 0);
    b.box("graphite", w, 0.05, 0.05, 0, 2.16, 0);
  });
}

export function agv(b: SiteBuilder) {
  b.box("housing", 1.7, 0.22, 1.05, 0, 0.08, 0, { ch: 0.06 });
  b.box("graphite", 1.72, 0.06, 1.07, 0, 0.05, 0);
  b.box("charcoal", 1.35, 0.04, 0.95, 0, 0.3, 0);
  for (const x of [-0.862, 0.862]) b.box("iceLight", 0.01, 0.03, 0.8, x, 0.2, 0);
  for (const x of [-0.55, 0.55]) for (const z of [-0.45, 0.45]) b.cyl("rubber", 0.09, 0.08, x, 0.09, z, { axis: "z", seg: 10 });
  b.cyl("amberLight", 0.05, 0.05, 0.7, 0.3, 0.42, { seg: 8 });
}

function cmm(b: SiteBuilder) {
  if (b.part("cmm")) return;
  for (const x of [-1.3, 1.3]) for (const z of [-1.6, 1.6]) b.box("slate", 0.4, 0.55, 0.4, x, 0, z);
  b.box("graphite", 3.1, 0.42, 4.2, 0, 0.5, 0, { ch: 0.03 });
  for (const s of [-1, 1]) b.box("housing", 0.3, 1.9, 0.7, s * 1.32, 0.92, -0.4, { ch: 0.05 });
  b.box("housing", 3.3, 0.45, 0.6, 0, 2.8, -0.4, { ch: 0.06 });
  b.box("white", 0.5, 1.7, 0.5, 0.35, 2.2, -0.4, { ch: 0.05 });
  b.box("steel", 0.14, 0.9, 0.14, 0.35, 1.5, -0.4);
  b.cyl("charcoal", 0.05, 0.16, 0.35, 1.36, -0.4, { seg: 12 });
  b.cyl("steel", 0.008, 0.14, 0.35, 1.22, -0.4, { seg: 6 });
  b.ball("red", 0.018, 0.35, 1.22, -0.4);
  b.box("steelDark", 0.6, 0.12, 0.5, 0.3, 0.92, -0.4, { ch: 0.02 });
  b.cyl("silver", 0.15, 0.18, 0.3, 1.04, -0.4, { seg: 24 });
}

function mezzanine(b: SiteBuilder, w: number, d: number, h: number) {
  b.box("girder", w, 0.3, d, 0, h - 0.32, 0);
  b.box("carpet", w - 0.1, 0.03, d - 0.1, 0, h - 0.02, 0);
  for (let x = -w / 2 + 0.3; x <= w / 2; x += (w - 0.6) / 3) for (const z of [-d / 2 + 0.3, d / 2 - 0.3]) {
    b.box("girder", 0.28, h - 0.3, 0.28, x, 0, z);
    b.box("yellow", 0.34, 1, 0.34, x, 0.02, z);
  }
  for (const y of [h + 0.5, h + 1.05]) {
    for (const z of [-d / 2, d / 2]) b.box("yellow", w, 0.05, 0.05, 0, y, z);
    for (const x of [-w / 2, w / 2]) b.box("yellow", 0.05, 0.05, d, x, y, 0);
  }
  for (let x = -w / 2; x <= w / 2 + 0.01; x += w / 12) for (const z of [-d / 2, d / 2]) b.box("yellow", 0.05, 1.1, 0.05, x, h, z);
  const steps = Math.round(h / 0.2);
  for (let i = 0; i < steps; i++) b.box("galvanised", 0.3, 0.04, 1.3, w / 2 + 0.2 + (steps - i) * 0.27, (i * h) / steps + 0.1, d / 2 - 1);
  for (const z of [d / 2 - 1.7, d / 2 - 0.3]) {
    b.bar("girder", 0.08, [w / 2 + 0.2 + steps * 0.27, 0.05, z], [w / 2, h - 0.1, z], 4);
    b.bar("yellow", 0.03, [w / 2 + 0.2 + steps * 0.27, 1.05, z], [w / 2, h + 1.05, z], 6);
  }
}

/** Everything one object is made of, for its shape alone. */
export const assetKey = (asset: string, params?: P) => (params ? `${asset}|${JSON.stringify(params)}` : asset);
/** Same goods in the same rack on every visit. */
export const seedOf = (id: string) => {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return seeded((Math.abs(h) % 2147483000) + 1);
};
