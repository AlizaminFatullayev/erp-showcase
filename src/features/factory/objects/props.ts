import * as THREE from "three";
import { Builder, seeded, type Built } from "../core/builder";

/** Small repeated objects, always drawn with GPU instancing. */
const defs: Record<string, (b: Builder) => void> = {
  pallet: (b) => pallet(b),
  "pallet-cartons": (b) => {
    pallet(b);
    const r = seeded(7);
    for (let l = 0; l < 3; l++)
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++)
          b.box(r() > 0.5 ? "carton" : "cartonLight", 0.55, 0.37, 0.46, -0.29 + i * 0.58, 0.15 + l * 0.38, -0.24 + j * 0.48, { ch: 0.012 });
  },
  "pallet-low": (b) => {
    pallet(b);
    for (let i = 0; i < 2; i++) b.box("cartonLight", 0.56, 0.42, 0.94, -0.29 + i * 0.58, 0.15, 0, { ch: 0.012 });
  },
  "pallet-sacks": (b) => {
    pallet(b);
    for (let l = 0; l < 5; l++)
      for (let i = 0; i < 2; i++)
        b.box("housing", 0.56, 0.18, 0.92, -0.29 + i * 0.58, 0.15 + l * 0.19, (l % 2) * 0.03, { ch: 0.06 });
  },
  "pallet-wrapped": (b) => {
    pallet(b);
    b.box("film", 1.14, 1.25, 0.96, 0, 0.15, 0, { ch: 0.05 });
    b.box("white", 0.22, 0.16, 0.01, 0.2, 0.9, 0.49);
    b.box("steelDark", 1.16, 0.03, 0.98, 0, 0.55, 0);
    b.box("steelDark", 1.16, 0.03, 0.98, 0, 1.05, 0);
  },
  "pallet-totes": (b) => {
    pallet(b);
    for (let l = 0; l < 3; l++)
      for (let i = 0; i < 2; i++) b.box(l % 2 ? "slate" : "slateDark", 0.56, 0.28, 0.9, -0.29 + i * 0.58, 0.15 + l * 0.3, 0, { ch: 0.03 });
  },
  carton: (b) => {
    b.box("carton", 0.5, 0.36, 0.42, 0, 0, 0, { ch: 0.012 });
    b.box("cartonLight", 0.502, 0.05, 0.06, 0, 0.314, 0);
  },
  billet: (b) => b.box("steel", 0.55, 0.16, 0.34, 0, 0, 0, { ch: 0.02 }),
  housing: (b) => {
    b.box("steelDark", 0.5, 0.12, 0.4, 0, 0, 0, { ch: 0.02 });
    b.cyl("silver", 0.15, 0.2, 0, 0.12, 0);
  },
  jar: (b) => {
    b.cyl("white", 0.13, 0.26, 0, 0, 0);
    b.cyl("cobalt", 0.135, 0.06, 0, 0.26, 0);
  },
  drum: (b) => {
    b.cyl("blue", 0.29, 0.86, 0, 0, 0);
    b.torus("steelDark", 0.29, 0.015, 0, 0.29, 0, "y");
    b.torus("steelDark", 0.29, 0.015, 0, 0.58, 0, "y");
    b.cyl("steelDark", 0.27, 0.01, 0, 0.86, 0);
  },
  bin: (b) => {
    b.box("slate", 0.34, 0.04, 0.46, 0, 0, 0);
    b.box("slate", 0.03, 0.2, 0.46, -0.155, 0.02, 0);
    b.box("slate", 0.03, 0.2, 0.46, 0.155, 0.02, 0);
    b.box("slate", 0.34, 0.2, 0.03, 0, 0.02, -0.215);
    b.box("slate", 0.34, 0.1, 0.03, 0, 0.02, 0.215);
    b.box("steelDark", 0.26, 0.09, 0.36, 0, 0.04, 0);
  },
  coil: (b) => {
    b.cyl("steel", 0.55, 0.7, 0, 0.55, 0, { axis: "z" });
    b.cyl("charcoal", 0.24, 0.71, 0, 0.55, 0, { axis: "z" });
    b.box("woodDark", 1.1, 0.1, 0.8, 0, 0, 0);
  },
  stool: (b) => {
    b.cyl("charcoal", 0.2, 0.07, 0, 0.55, 0);
    b.cyl("steelDark", 0.03, 0.5, 0, 0.05, 0);
    b.cyl("steelDark", 0.22, 0.04, 0, 0, 0, { seg: 8 });
  },
  column: (b) => {
    // H-section, one metre tall: scaled to height by the caller
    b.box("steelDark", 0.36, 1, 0.05, 0, 0, -0.16);
    b.box("steelDark", 0.36, 1, 0.05, 0, 0, 0.16);
    b.box("steelDark", 0.05, 1, 0.3, 0, 0, 0);
  },
  // Showcase racks: one metre long pieces, stretched by whoever places them.
  "rack-post": (b) => b.box("blue", 0.09, 1, 0.09),
  "rack-beam": (b) => b.box("amber", 1, 0.12, 0.05),
  "rack-deck": (b) => b.box("steelDark", 1, 0.03, 1.02),
  "load-bars": (b) => {
    pallet(b);
    for (let l = 0; l < 4; l++) for (let i = 0; i < 6; i++) b.cyl(i % 5 ? "steel" : "silver", 0.07, 1.1, 0, 0.23 + l * 0.14, -0.36 + i * 0.144, { axis: "x", seg: 8 });
    for (const x of [-0.35, 0.35]) b.box("charcoal", 0.03, 0.58, 0.88, x, 0.15, 0);
  },
  "load-plates": (b) => {
    pallet(b);
    for (let l = 0; l < 6; l++) b.box(l % 2 ? "steel" : "steelDark", 1.1, 0.05, 0.86, (l % 3) * 0.02, 0.15 + l * 0.075, 0);
  },
  bollard: (b) => {
    b.cyl("amber", 0.09, 1, 0, 0, 0);
    b.cyl("charcoal", 0.092, 0.14, 0, 0.6, 0);
    b.cyl("charcoal", 0.092, 0.14, 0, 0.25, 0);
  },
};

function pallet(b: Builder) {
  for (let i = 0; i < 5; i++) b.box("wood", 1.2, 0.025, 0.15, 0, 0.12, -0.42 + i * 0.21);
  for (let i = 0; i < 3; i++) b.box("woodDark", 0.1, 0.1, 1, -0.54 + i * 0.54, 0.02, 0);
}

const cache = new Map<string, Built>();

export function getProp(name: string, detail: boolean): Built {
  const key = `${name}:${detail}`;
  let built = cache.get(key);
  if (!built) {
    const def = defs[name];
    if (!def) throw new Error(`Unknown factory prop "${name}"`);
    const b = new Builder(detail);
    def(b);
    built = b.build();
    cache.set(key, built);
  }
  return built;
}

export const propBounds = (detail: boolean) => (name: string): THREE.Box3 => getProp(name, detail).bounds;

/** Called when the last stage unmounts. */
export function disposeProps() {
  cache.forEach((p) => p.meshes.forEach((m) => m.geometry.dispose()));
  cache.clear();
}
