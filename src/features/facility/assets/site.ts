import { seeded } from "@/features/factory/core/builder";
import { truck } from "@/features/factory/objects/equipment";
import { plain, type SiteBuilder, type SiteColour } from "../engine/finishes";

/** What stands outside: planting, vehicles, fences and infrastructure. */

export function tree(b: SiteBuilder, variant: number) {
  if (b.part(`tree.${variant}`)) return;
  const r = seeded(variant * 97 + 13);
  const h = 6 + r() * 3.5;
  b.cyl("bark", 0.17, h * 0.5, 0, 0, 0, { top: 0.1, seg: 7 });
  for (let i = 0; i < 4; i++) {
    const a = r() * 6.28;
    b.bar("bark", 0.05, [0, h * 0.38, 0], [Math.cos(a) * 1.1, h * 0.62, Math.sin(a) * 1.1], 5);
  }
  const n = 15;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r();
    const k = (i + 0.5) / n;
    const rad = Math.sin(k * 2.7 + 0.25) * h * 0.25;
    const s = h * (0.105 + 0.07 * r()) * (1.15 - k * 0.45);
    b.ball(r() > 0.5 ? "leaf" : "leafDark", s, Math.cos(a) * rad, h * (0.42 + k * 0.52), Math.sin(a) * rad);
  }
}

export function hedge(b: SiteBuilder, len: number) {
  if (b.part("hedge", { at: [-len / 2 + 1, 0, 0] })) {
    for (let x = -len / 2 + 3; x < len / 2; x += 2) b.part("hedge", { at: [x, 0, 0], ry: x % 4 > 1 ? Math.PI : 0 });
    return;
  }
  const r = seeded(Math.round(len * 10));
  for (let x = -len / 2 + 0.5; x < len / 2; x += 0.8) b.ball(r() > 0.5 ? "leaf" : "leafDark", 0.55 + r() * 0.12, x, 0.48, (r() - 0.5) * 0.12);
}

export function car(b: SiteBuilder, colour: SiteColour, kind = "sedan") {
  if (b.part(`car.${kind}.paint`, { tint: colour }) && b.part(`car.${kind}.rest`)) return;
  // faces +x
  b.prism(colour, [[-2.15, 0.28], [2.15, 0.28], [2.2, 0.62], [2.05, 0.8], [1.15, 0.94], [-1.75, 0.98], [-2.18, 0.86]], 1.74);
  b.prism("trim", [[1.1, 0.93], [0.45, 1.4], [-0.95, 1.44], [-1.7, 0.96]], 1.5);
  b.prism(colour, [[0.5, 1.37], [-0.95, 1.42], [-0.95, 1.47], [0.42, 1.43]], 1.42);
  for (const x of [-1.35, 1.35]) for (const z of [-0.8, 0.8]) {
    b.cyl("rubber", 0.33, 0.22, x, 0.33, z, { axis: "z", seg: 14 });
    b.cyl("steel", 0.19, 0.235, x, 0.33, z, { axis: "z", seg: 10 });
  }
  for (const z of [-0.62, 0.62]) {
    b.box("white", 0.05, 0.12, 0.34, 2.14, 0.62, z);
    b.box("signRed", 0.05, 0.13, 0.3, -2.16, 0.7, z);
  }
}

/** Trailer doors at the origin, cab towards +z. */
export const lorry = (b: SiteBuilder) => void (b.part("lorry") || truck(plain(b)));

export function lampPost(b: SiteBuilder) {
  b.cyl("galvanised", 0.11, 9, 0, 0, 0, { top: 0.06, seg: 8 });
  b.bar("galvanised", 0.05, [0, 8.9, 0], [1.6, 9.3, 0], 6);
  b.box("graphite", 0.9, 0.1, 0.32, 1.9, 9.26, 0);
  b.box("highbay", 0.8, 0.02, 0.26, 1.9, 9.24, 0);
  b.cyl("plinth", 0.3, 0.3, 0, 0, 0, { seg: 8 });
}

export function fence(b: SiteBuilder, len: number) {
  const n = Math.round(len / 2.5);
  for (let i = 0; i <= n; i++) b.box("trim", 0.07, 2.2, 0.07, -len / 2 + (i * len) / n, 0, 0);
  for (const y of [0.15, 0.75, 1.35, 1.95]) b.box("trim", len, 0.035, 0.03, 0, y, 0);
  for (let x = -len / 2; x < len / 2; x += 0.5) b.box("trim", 0.025, 1.85, 0.02, x, 0.15, 0);
}

export function gatehouse(b: SiteBuilder) {
  b.box("panelDark", 5, 0.9, 3.4, 0, 0.12, 0);
  b.box("clear", 4.9, 1.7, 3.3, 0, 1, 0);
  for (const x of [-2.45, 0, 2.45]) for (const z of [-1.65, 1.65]) b.box("trim", 0.1, 1.8, 0.1, x, 1, z);
  b.box("render", 7.5, 0.3, 5.4, 0.6, 2.8, 0);
  b.box("trim", 7.6, 0.1, 5.5, 0.6, 3.08, 0);
  b.box("paving", 8, 0.12, 6, 0, 0, 0);
  b.box("graphite", 1.6, 0.75, 0.6, 0.4, 0.9, 0.3);
  for (const s of [-1, 1]) {
    b.box("housing", 0.4, 1.1, 0.4, 0.5, 0.12, s * 4.2);
    b.box("white", 0.12, 0.12, 6, 0.5, 1, s * 7.2);
    for (let i = 0; i < 4; i++) b.box("signRed", 0.125, 0.125, 0.6, 0.5, 0.998, s * (5 + i * 1.5));
  }
}

export function silo(b: SiteBuilder, h = 12) {
  b.lathe("galvanised", [[0.3, 2.2], [1.9, 4.4], [1.9, h], [1.3, h + 0.8], [0.3, h + 1.1]], 0, 0, 0, 28);
  for (let y = 5; y < h; y += 1.6) b.torus("steel", 1.91, 0.03, 0, y, 0, "y");
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283;
    b.box("girder", 0.2, 4.6, 0.2, Math.cos(a) * 1.75, 0, Math.sin(a) * 1.75);
  }
  for (const s of [-0.24, 0.24]) b.box("yellow", 0.05, h + 0.6, 0.05, s, 0.4, 2.1);
  for (let y = 0.6; y < h; y += 0.45) b.box("yellow", 0.46, 0.03, 0.03, 0, y, 2.1);
  b.box("plinth", 4.6, 0.25, 4.6, 0, 0, 0);
}

export function coolingTower(b: SiteBuilder) {
  b.box("plinth", 5, 0.3, 4.4, 0, 0, 0);
  b.box("housing", 4.4, 3.2, 3.8, 0, 0.9, 0, { ch: 0.06 });
  for (const z of [-1.93, 1.93]) for (let i = 0; i < 9; i++) b.box("housingDark", 3.9, 0.1, 0.1, 0, 1.2 + i * 0.28, z, { rx: 0.5 });
  for (const x of [-1.9, 1.9]) for (const z of [-1.6, 1.6]) b.box("girder", 0.2, 0.7, 0.2, x, 0.3, z);
  b.lathe("housing", [[1.55, 4.1], [1.35, 4.5], [1.45, 5.2], [1.38, 5.2], [1.28, 4.5]], 0, 0, 0, 28);
  for (let i = 0; i < 6; i++) b.box("steelDark", 2.5, 0.03, 0.26, 0, 4.7, 0, { ry: (i * Math.PI) / 6, rx: 0.15 });
  b.cyl("steelDark", 0.25, 0.3, 0, 4.6, 0, { seg: 12 });
  b.pipe("blue", 0.16, [[2.6, 0.5, 1], [3.4, 0.5, 1], [3.4, 3.4, 1], [2.1, 3.4, 1]], { flange: "steelDark" });
}

export function transformer(b: SiteBuilder) {
  b.box("plinth", 5, 0.25, 3.6, 0, 0, 0);
  b.box("slate", 2.8, 2, 1.3, 0, 0.5, 0, { ch: 0.05 });
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) b.box("slateDark", 0.07, 1.6, 0.6, -1.2 + i * 0.22, 0.65, s * 1);
  b.cyl("slate", 0.32, 2, 0.1, 3, -0.3, { axis: "x", seg: 18 });
  for (let i = 0; i < 3; i++) {
    const x = -0.8 + i * 0.7;
    b.cyl("brass", 0.07, 0.9, x, 2.5, 0.35, { seg: 10 });
    for (let k = 0; k < 5; k++) b.cyl("woodDark", 0.15, 0.06, x, 2.58 + k * 0.15, 0.35, { seg: 12 });
  }
  for (const x of [-1, 1]) b.cyl("steelDark", 0.2, 0.2, x, 0.38, 0, { axis: "z", seg: 12 });
}

/** Vertical stock tank with ladder and ring main. */
export function tankVertical(b: SiteBuilder, r = 2.2, h = 6) {
  b.cyl("plinth", r + 0.5, 0.3, 0, 0, 0, { seg: 32 });
  b.lathe("housing", [[r, 0.3], [r, h], [r * 0.7, h + 0.5], [0.2, h + 0.75]], 0, 0, 0, 36);
  for (let y = 1.6; y < h; y += 1.5) b.torus("housingDark", r + 0.005, 0.02, 0, y, 0, "y");
  for (const s of [-0.22, 0.22]) b.box("yellow", 0.045, h + 0.8, 0.045, s, 0.3, r + 0.2);
  for (let y = 0.5; y < h; y += 0.4) b.box("yellow", 0.44, 0.03, 0.03, 0, y, r + 0.2);
  b.torus("yellow", r - 0.1, 0.025, 0, h + 1.1, 0, "y");
  for (let i = 0; i < 12; i++) b.cyl("yellow", 0.02, 1, Math.cos(i * 0.5236) * (r - 0.1), h + 0.1, Math.sin(i * 0.5236) * (r - 0.1), { seg: 5 });
}

/** Steel trestles carrying a bundle of insulated pipes along x. */
export function pipeBridge(b: SiteBuilder, len: number, y = 5.2) {
  for (let x = -len / 2 + 1; x <= len / 2 - 0.9; x += 8) {
    for (const z of [-1.1, 1.1]) b.box("girder", 0.24, y + 0.6, 0.24, x, 0, z);
    for (const h of [y - 0.15, y + 0.75]) b.box("girder", 0.18, 0.18, 2.6, x, h, 0);
  }
  for (const [z, r, c] of [[-0.8, 0.2, "galvanised"], [-0.3, 0.14, "blue"], [0.1, 0.14, "slate"], [0.55, 0.22, "galvanised"]] as const) b.cyl(c, r, len, 0, y + 0.03 + r, z, { axis: "x", seg: 12 });
  for (const [z, r] of [[-0.6, 0.1], [0.2, 0.16]] as const) b.cyl("duct", r, len, 0, y + 0.93 + r, z, { axis: "x", seg: 10 });
  b.box("tray", len, 0.06, 0.5, 0, y + 0.95, 0.85);
}

export function pylon(b: SiteBuilder) {
  b.box("trim", 2.2, 7, 0.5, 0, 0, 0, { ch: 0.04 });
  b.box("housing", 1.7, 0.08, 0.52, 0, 5.4, 0);
  for (let i = 0; i < 3; i++) b.box("highbay", 1.2 - i * 0.2, 0.07, 0.52, -0.2 - i * 0.1, 4.6 - i * 0.35, 0);
  b.prism("white", [[-0.55, 6.6], [-0.3, 6.6], [0, 6], [0.3, 6.6], [0.55, 6.6], [0.12, 5.72], [-0.12, 5.72]], 0.53);
}

/** Neighbouring buildings. Four kinds, detailed for a view from a few hundred metres. */
export function neighbour(b: SiteBuilder, w: number, h: number, d: number, kind = 0) {
  const wall = (["panelLight", "render", "housingDark", "panelInner"] as const)[kind % 4];
  const roof = (["roof", "panelDark", "roof", "roof"] as const)[kind % 4];
  if (kind % 4 === 1) {
    // Older works with a saw-tooth roof, glazed to the north
    const n = Math.round(w / 11);
    b.box(wall, w, h, d, 0, 0, 0);
    for (let i = 0; i < n; i++) b.at(-w / 2 + ((i + 0.5) * w) / n, h, 0, 0, () => {
      b.prism(roof, [[-w / n / 2, 0], [w / n / 2, 0], [-w / n / 2, 4.2]], d + 0.4);
      b.box("window", 0.1, 3, d * 0.94, -w / n / 2 - 0.02, 0.7, 0);
    });
  } else if (kind % 4 === 2) {
    // Low gable with dark cladding
    b.box(wall, w, h, d, 0, 0, 0);
    b.turn([0, h, 0], [0, Math.PI / 2, 0], () => b.prism(roof, [[-d / 2 - 0.5, 0], [d / 2 + 0.5, 0], [0, d * 0.09]], w + 0.8));
    for (let x = -w / 2 + 6; x < w / 2; x += 6) b.box("opal", 1.2, 0.06, d * 0.3, x, h + d * 0.045, d * 0.24, { rx: 0.18 });
  } else {
    b.box(wall, w, h + 0.9, d, 0, 0, 0);
    b.box(roof, w - 0.7, 0.1, d - 0.7, 0, h + 0.84, 0);
    b.box("panelDark", w + 0.15, 0.2, d + 0.15, 0, h + 0.85, 0);
    for (let z = -d / 2 + 10; z < d / 2 - 4; z += 14) for (let x = -w / 2 + 10; x < w / 2 - 6; x += 12) b.box("opal", 4, 0.5, 2, x, h + 0.9, z);
    for (let i = 0; i < w / 26; i++) b.box("housing", 4.4, 1.9, 2.4, -w / 2 + 14 + i * 24, h + 0.9, (i % 2 ? 1 : -1) * d * 0.2);
  }
  b.box("concrete", w + 0.2, 1.1, d + 0.2, 0, 0, 0);
  for (const s of [-1, 1]) {
    b.box("window", w * 0.94, 1.3, 0.1, 0, h - 2.6, (s * d) / 2);
    for (let x = -w * 0.47; x <= w * 0.47; x += 2) b.box("trim", 0.1, 1.3, 0.2, x, h - 2.6, (s * d) / 2);
    for (let x = -w / 2 + 9; x < w / 2 - 6; x += kind % 2 ? 22 : 9) {
      b.box("housingDark", 3.4, 3.6, 0.16, x, 0.9, (s * d) / 2);
      b.box("charcoal", 4, 0.5, 0.9, x, 4.6, (s * d) / 2 + s * 0.4);
    }
  }
  b.box("window", 14, 6.4, 6, -w / 2 + 9, 0.6, d / 2 + 2.5);
  b.box("render", 14.6, 0.5, 6.6, -w / 2 + 9, 7, d / 2 + 2.5);
  b.box("render", 14.6, 0.9, 6.3, -w / 2 + 9, 3.2, d / 2 + 2.5);
  b.box("yard", w + 24, 0.14, d + 44, 0, -0.14, 0);
}

/** Paved area with a raised kerb on the sides named, gullies and repair patches. */
export function pad(b: SiteBuilder, colour: SiteColour, w: number, d: number, y: number, kerbs: string) {
  b.box(colour, w, 0.12, d, 0, -0.1 + y, 0);
  for (const [k, x, z, kw, kd] of [["n", 0, -d / 2, w, 0.18], ["s", 0, d / 2, w, 0.18], ["w", -w / 2, 0, 0.18, d], ["e", w / 2, 0, 0.18, d]] as const) if (kerbs.includes(k)) b.box("kerb", kw, 0.17, kd, x, y - 0.02, z);
}

/** Steel cover or gully grate set into the paving. */
export function manhole(b: SiteBuilder, gully: boolean) {
  if (gully) {
    b.box("concrete", 0.7, 0.012, 0.7, 0, 0.02, 0);
    for (let i = 0; i < 7; i++) b.box("charcoal", 0.5, 0.014, 0.035, 0, 0.022, -0.21 + i * 0.07);
  } else {
    b.cyl("concrete", 0.5, 0.012, 0, 0.02, 0, { seg: 24 });
    b.cyl("steelDark", 0.33, 0.016, 0, 0.02, 0, { seg: 24 });
  }
}
