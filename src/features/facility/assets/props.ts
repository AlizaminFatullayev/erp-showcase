import type { Built } from "@/features/factory/core/builder";
import { siteBuilder, type SiteBuilder, type SiteColour, type SiteFinish } from "../engine/finishes";

/** Small goods that repeat by the thousand. Kept to a few dozen triangles each. */
const pallet = (b: SiteBuilder) => {
  b.box("wood", 1.2, 0.03, 1, 0, 0.11, 0);
  for (const x of [-0.53, 0, 0.53]) b.box("woodDark", 0.12, 0.1, 1, x, 0.01, 0);
};
const block = (c: SiteColour, h: number, label = true) => (b: SiteBuilder) => {
  pallet(b);
  b.box(c, 1.14, h, 0.94, 0, 0.14, 0);
  if (label) b.box("white", 0.24, 0.17, 0.97, 0.3, 0.14 + h * 0.62, 0);
};
const stacked = (a: SiteColour, c: SiteColour, rows: number, h: number) => (b: SiteBuilder) => {
  pallet(b);
  for (let i = 0; i < rows; i++) b.box(i % 2 ? a : c, 1.14 - (i % 2) * 0.03, h / rows - 0.012, 0.94 - (i % 2) * 0.03, 0, 0.14 + (i * h) / rows, 0);
  // Joints between the cartons of a layer
  b.box("woodDark", 0.008, h - 0.02, 0.943, 0, 0.145, 0);
  b.box("woodDark", 1.143, h - 0.02, 0.008, 0, 0.145, 0);
};

const defs: Record<string, (b: SiteBuilder) => void> = {
  "p-empty": pallet,
  "p-wrapped": block("film", 1.35),
  "p-wrapped-low": block("film", 0.95),
  "p-cartons": stacked("carton", "cartonLight", 4, 1.3),
  "p-cartons-low": stacked("cartonLight", "carton", 3, 0.95),
  "p-crate": (b) => {
    pallet(b);
    b.box("wood", 1.12, 0.9, 0.92, 0, 0.14, 0);
    for (const x of [-0.5, 0, 0.5]) b.box("woodDark", 0.09, 0.92, 0.96, x, 0.14, 0);
  },
  "p-totes": (b) => {
    pallet(b);
    for (let l = 0; l < 3; l++) for (const x of [-0.29, 0.29]) for (const z of [-0.24, 0.24]) {
      // Stacking containers: drawn-in walls between a foot rim and a top rim
      b.box("slate", 0.53, 0.28, 0.44, x, 0.145 + l * 0.29, z);
      b.box("slate", 0.57, 0.05, 0.47, x, 0.375 + l * 0.29, z);
      b.box("charcoal", 0.13, 0.035, 0.475, x, 0.325 + l * 0.29, z);
    }
  },
  "p-blanks": (b) => {
    pallet(b);
    for (let l = 0; l < 3; l++) for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) b.box((i + l + k) % 4 ? "steel" : "silver", 0.32, 0.17, 0.4, -0.37 + i * 0.37, 0.145 + l * 0.19, -0.23 + k * 0.46);
  },
  "p-plates": (b) => {
    pallet(b);
    for (let l = 0; l < 6; l++) b.box(l % 2 ? "steel" : "steelDark", 1.12, 0.05, 0.88, (l % 3) * 0.02, 0.15 + l * 0.07, 0);
  },
  "p-drums": (b) => {
    pallet(b);
    for (const x of [-0.29, 0.29]) for (const z of [-0.24, 0.24]) b.cyl("blue", 0.24, 0.85, x, 0.14, z, { seg: 10 });
  },
  "bar-bundle": (b) => {
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) b.cyl((i + k) % 3 ? "steel" : "steelDark", 0.055, 5.8, 0, 0.06 + k * 0.1, -0.18 + i * 0.12 + (k % 2) * 0.05, { axis: "x", seg: 6 });
    for (const x of [-2, 2]) b.box("charcoal", 0.05, 0.34, 0.52, x, 0, 0);
  },
  "tube-bundle": (b) => {
    for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) b.box((i + k) % 2 ? "galvanised" : "steel", 5.8, 0.12, 0.12, 0, 0.01 + k * 0.13, -0.14 + i * 0.14);
  },
  coil: (b) => {
    b.cyl("steel", 0.62, 1.05, 0, 0.66, 0, { axis: "z", seg: 20 });
    b.cyl("charcoal", 0.26, 1.06, 0, 0.66, 0, { axis: "z", seg: 14 });
    for (const z of [-0.3, 0.3]) b.torus("charcoal", 0.625, 0.01, 0, 0.66, z, "z");
    for (const x of [-0.42, 0.42]) b.box("woodDark", 0.16, 0.2, 1.05, x, 0, 0);
  },
  "sheet-stack": (b) => {
    for (const x of [-1, 0, 1]) b.box("woodDark", 0.12, 0.12, 1.5, x, 0, 0);
    for (let i = 0; i < 5; i++) b.box(i % 2 ? "steel" : "galvanised", 3, 0.07, 1.5, (i % 3) * 0.015, 0.12 + i * 0.075, 0);
  },
  part: (b) => {
    b.box("steelDark", 0.5, 0.12, 0.4, 0, 0, 0, { ch: 0.02 });
    b.cyl("silver", 0.15, 0.2, 0, 0.12, 0, { seg: 16 });
  },
  drive: (b) => {
    if (b.part("product")) return;
    b.box("graphite", 0.72, 0.08, 0.46, 0, 0, 0);
    b.box("housing", 0.36, 0.42, 0.4, 0.14, 0.08, 0, { ch: 0.04 });
    b.cyl("cobalt", 0.17, 0.36, -0.2, 0.28, 0, { axis: "x", seg: 16 });
    b.cyl("silver", 0.045, 0.16, 0.38, 0.26, 0, { axis: "x", seg: 10 });
  },
  box: (b) => {
    b.box("carton", 0.62, 0.48, 0.5, 0, 0, 0);
    b.box("cartonLight", 0.625, 0.49, 0.07, 0, 0, 0);
    b.box("white", 0.16, 0.12, 0.51, 0.16, 0.24, 0);
  },
  bin: (b) => {
    b.box("slate", 0.34, 0.2, 0.46, 0, 0, 0);
    b.box("steelDark", 0.28, 0.01, 0.38, 0, 0.196, 0);
  },
};

/** Closer versions of goods that stand on the floor, where people walk past them. */
const CLOSE: Record<string, string> = { "p-empty": "pallet", "p-wrapped": "pallet.wrapped", "p-wrapped-low": "pallet.wrapped.low", "p-cartons": "pallet.cartons", "p-cartons-low": "pallet.cartons.low", "p-drums": "pallet.drums" };
for (const [name, part] of Object.entries(CLOSE)) defs[`${name}+`] = (b) => void (b.part(part) || defs[name](b));
export const closeUp = (name: string) => (name in CLOSE ? `${name}+` : name);
for (let v = 1; v <= 5; v++) defs[`tree-${v}`] = (b) => void (b.part(`tree.${v}.far`) || b.ball("leaf", 2.6, 0, 4.6, 0));

const cache = new Map<string, Built<SiteFinish>>();
export function siteProp(name: string): Built<SiteFinish> {
  let p = cache.get(name);
  if (!p) {
    const def = defs[name];
    if (!def) throw new Error(`Unknown prop "${name}"`);
    const b = siteBuilder(false);
    def(b);
    cache.set(name, (p = b.build()));
  }
  return p;
}
export function disposeSiteProps() {
  cache.forEach((p) => p.meshes.forEach((m) => m.geometry.dispose()));
  cache.clear();
}
