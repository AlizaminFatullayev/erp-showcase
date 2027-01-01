import type { Building, Layer, Opening, Side, Wall } from "../types";
import { siteBuilder, type SiteBuilder } from "./finishes";

/** One layer of one building, or one office floor. Coordinates are those of the site. */
export interface Shell {
  building: string;
  layer: Layer;
  floor?: string;
  build: (b: SiteBuilder) => void;
}

const T = 0.3;
/** Hall floors sit this far above the yard, level with the bed of a trailer. */
export const GROUND_DEPTH = 1.15;

/** Everything a building consists of, drawn from its description alone. */
export function shells(building: Building): Shell[] {
  return building.kind === "office" ? office(building) : hall(building);
}

/* ------------------------------------------------------------------ halls */

function hall(o: Building): Shell[] {
  const [x0, z0, x1, z1] = o.box;
  const [w, d, cx, cz, H] = [x1 - x0, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2, o.height];
  const part = (layer: Layer, build: Shell["build"]): Shell => ({ building: o.id, layer, build });
  const spans = Math.max(1, Math.round(d / o.bay[1]));
  const span = d / spans;
  const frames = Math.max(1, Math.round(w / o.bay[0]));
  const bay = w / frames;

  return [
    part("floor", (b) => {
      b.box("slab", w, 0.3, d, cx, -0.3, cz);
      // The halls stand at trailer height above the yard.
      b.box("plinth", w + 0.34, GROUND_DEPTH, d + 0.34, cx, -GROUND_DEPTH - 0.02, cz);
    }),
    part("walls", (b) => {
      for (const side of ["n", "s", "e", "w"] as Side[]) {
        const wall = o.walls[side];
        if (wall) drawWall(b, o, side, wall);
      }
    }),
    part("frame", (b) => {
      // Columns, base plates and bracing
      for (let i = 0; i <= frames; i++)
        for (let k = 0; k <= spans; k++) {
          const x = x0 + i * bay;
          const z = z0 + k * span;
          const edge = (v: number, a: number, c: number) => (v <= a + 0.01 ? a + 0.5 : v >= c - 0.01 ? c - 0.5 : v);
          column(b, edge(x, x0, x1), edge(z, z0, z1), H - 1.9);
        }
      for (let i = 0; i <= frames; i++) {
        const x = Math.min(x1 - 0.5, Math.max(x0 + 0.5, x0 + i * bay));
        for (let k = 0; k < spans; k++) truss(b, x, z0 + k * span, span, H - 0.35);
      }
      // Purlins and eaves ties
      const n = Math.round(d / 3);
      for (let i = 1; i < n; i++) b.box("girder", w - 1, 0.2, 0.09, cx, H - 0.34, z0 + (i * d) / n);
      for (let k = 0; k <= spans; k++) {
        const z = Math.min(z1 - 0.5, Math.max(z0 + 0.5, z0 + k * span));
        b.box("girder", w - 1, 0.28, 0.16, cx, H - 2.1, z);
        for (const i of [0, frames - 1]) {
          const a = x0 + i * bay + 0.5;
          b.bar("galvanised", 0.045, [a, 0.6, z], [a + bay - 1, H - 2.2, z]);
          b.bar("galvanised", 0.045, [a + bay - 1, 0.6, z], [a, H - 2.2, z]);
        }
      }
      o.cranes?.forEach((c) => crane(b, c));
    }),
    part("services", (b) => {
      const y = H - 2.6;
      // High-bay lamps in rows every 8 m: the shader lights the hall from the same rows.
      for (let z = z0 + 4; z < z1; z += 8)
        for (let x = x0 + 3; x < x1; x += 6) {
          b.box("graphite", 1.7, 0.1, 0.34, x, y + 0.03, z);
          b.box("highbay", 1.6, 0.03, 0.28, x, y, z);
          for (const s of [-0.7, 0.7]) b.box("galvanised", 0.015, 1.9, 0.015, x + s, y + 0.1, z);
        }
      // Cable trays either side of each column line, sprinkler mains and branches, spiral ducts
      for (let k = 0; k < spans; k++) {
        const z = z0 + k * span;
        b.box("tray", w - 3, 0.05, 0.6, cx, H - 2.5, z + 1.6);
        for (const s of [-0.3, 0.3]) b.box("tray", w - 3, 0.12, 0.02, cx, H - 2.5, z + 1.6 + s);
        for (let i = 0; i < 3; i++) b.cyl(i === 1 ? "copper" : "charcoal", 0.035, w - 3, cx, H - 2.41, z + 1.42 + i * 0.16, { axis: "x", seg: 6 });
        b.cyl("sprinkler", 0.08, w - 2, cx, H - 2.3, z + span - 2.4, { axis: "x", seg: 10 });
        for (let x = x0 + 3; x < x1 - 1; x += 6) b.cyl("sprinkler", 0.03, span - 3, x + 1.4, H - 2.25, z + span / 2, { axis: "z", seg: 6 });
      }
      for (let k = 0; k < spans; k++) {
        const z = z0 + k * span + span * 0.56;
        const r = H > 12 ? 0.62 : 0.4;
        b.cyl("duct", r, w - 8, cx, H - 2.7 + r * 0.4, z, { axis: "x", seg: 20 });
        for (let x = x0 + 5; x < x1 - 4; x += 3) b.cyl("galvanised", r + 0.025, 0.05, x, H - 2.7 + r * 0.4, z, { axis: "x", seg: 20 });
        for (let x = x0 + 8; x < x1 - 4; x += 12) {
          b.cyl("duct", r * 0.45, 1.1, x, H - 4.1, z, { seg: 14 });
          b.cyl("duct", r * 0.45, 0.35, x, H - 4.4, z, { seg: 14, top: r * 0.45 });
          b.cyl("charcoal", r * 0.75, 0.03, x, H - 4.42, z, { seg: 14 });
        }
      }
      // Fire doors, exit signs and hose cabinets along the long walls
      for (const [side, z, s] of [["n", z0 + 0.62, 1], ["s", z1 - 0.62, -1]] as const) {
        if (!o.walls[side]) continue;
        for (let x = x0 + 9; x < x1 - 4; x += 24) {
          b.box("signRed", 0.75, 0.85, 0.24, x, 0.9, z);
          b.box("whiteLine", 0.5, 0.18, 0.01, x, 1.4, z + s * 0.125);
          b.cyl("signRed", 0.085, 0.5, x + 0.75, 0.35, z, { seg: 10 });
          b.box("signRed", 0.5, 0.5, 0.03, x, 2.5, z - s * 0.1);
        }
      }
    }),
    part("roof", (b) => roof(b, o, spans, span)),
  ];
}

function column(b: SiteBuilder, x: number, z: number, h: number) {
  for (const s of [-1, 1]) b.box("girder", 0.42, h, 0.06, x, 0.03, z + s * 0.19);
  b.box("girder", 0.05, h, 0.34, x, 0.03, z);
  b.box("steelDark", 0.72, 0.05, 0.72, x, 0, z);
  for (const i of [-1, 1]) for (const k of [-1, 1]) b.cyl("steel", 0.03, 0.09, x + i * 0.28, 0.04, z + k * 0.28, { seg: 6 });
  // impact guard
  b.box("yellow", 0.62, 1.1, 0.04, x, 0.02, z - 0.34);
  b.box("yellow", 0.62, 1.1, 0.04, x, 0.02, z + 0.34);
  for (const s of [-1, 1]) b.box("charcoal", 0.625, 0.16, 0.042, x, 0.5, z + s * 0.34);
}

/** Lattice girder across one span, from z to z + span, hanging from height `y`. */
function truss(b: SiteBuilder, x: number, z: number, span: number, y: number) {
  const depth = 1.55;
  const n = Math.round(span / 2.4);
  const step = (span - 1) / n;
  const a = z + 0.5;
  b.box("girder", 0.2, 0.16, span - 1, x, y - 0.16, z + span / 2);
  b.box("girder", 0.18, 0.14, span - 1, x, y - depth, z + span / 2);
  for (let i = 0; i < n; i++) {
    const [p, q] = i % 2 ? [y - 0.1, y - depth + 0.08] : [y - depth + 0.08, y - 0.1];
    b.bar("girder", 0.055, [x, p, a + i * step], [x, q, a + (i + 1) * step], 4);
    b.box("steelDark", 0.03, 0.3, 0.34, x, i % 2 ? y - 0.3 : y - depth, a + i * step);
  }
}

/** Double-girder travelling crane with hoist, hook and load. */
function crane(b: SiteBuilder, c: NonNullable<Building["cranes"]>[number]) {
  const [x, z] = c.at;
  for (const s of [-1, 1]) {
    const zz = z + (s * c.span) / 2;
    b.box("girder", c.length, 0.5, 0.18, x, c.y - 0.72, zz);
    b.box("girder", c.length, 0.06, 0.42, x, c.y - 0.24, zz);
    b.box("steel", c.length, 0.07, 0.06, x, c.y - 0.18, zz);
    for (let i = 0; i <= Math.round(c.length / 12); i++) b.box("girder", 0.35, 0.4, 0.5, x - c.length / 2 + i * 12, c.y - 1.1, zz + s * 0.2);
  }
  const cx = x - c.length * 0.18;
  for (const s of [-0.75, 0.75]) {
    b.box("amber", 0.34, 0.85, c.span - 0.5, cx + s, c.y + 0.16, z, { ch: 0.02 });
  }
  for (const s of [-1, 1]) {
    b.box("amberDark", 2.7, 0.34, 0.3, cx, c.y - 0.08, z + s * (c.span / 2));
    for (const k of [-1.1, 1.1]) b.cyl("steelDark", 0.17, 0.12, cx + k, c.y + 0.02, z + s * (c.span / 2), { axis: "z", seg: 12 });
  }
  const hz = z + c.span * 0.14;
  b.box("graphite", 1.9, 0.5, 1.3, cx, c.y + 1.02, hz, { ch: 0.05 });
  b.cyl("cobalt", 0.3, 1.1, cx, c.y + 1.75, hz, { axis: "x", seg: 16 });
  const hook = 5.2;
  for (const s of [-0.12, 0.12]) b.box("steelDark", 0.02, c.y - hook, 0.02, cx + s, hook, hz);
  b.box("amber", 0.42, 0.5, 0.3, cx, hook - 0.45, hz, { ch: 0.05 });
  b.torus("steelDark", 0.13, 0.035, cx, hook - 0.62, hz, "z");
  b.box("whiteLine", 2.2, 0.42, 0.02, cx - 0.93, c.y + 0.42, z - 4);
  b.box("charcoal", 0.02, 0.5, 1.5, cx - 0.93, c.y + 0.34, z + 4);
  // pendant and power line
  b.box("charcoal", 0.03, c.y - 1.6, 0.03, cx + 1, 1.5, hz + 1);
  b.box("amber", 0.12, 0.36, 0.1, cx + 1, 1.2, hz + 1);
}

function roof(b: SiteBuilder, o: Building, spans: number, span: number) {
  const [x0, z0, x1, z1] = o.box;
  const [w, d, cx, cz, H] = [x1 - x0, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2, o.height];
  const sky = o.roof.skylights;
  for (let k = 0; k < spans; k++) {
    const a = z0 + k * span;
    const mid = a + span / 2;
    const m = sky ? 2.2 : 0;
    // Deck on both sides of the skylight, slightly raised towards it
    for (const s of [-1, 1]) {
      const wd = (span - m * 2) / 2;
      b.box("roof", w, 0.16, wd, cx, H, mid + s * (m + wd / 2));
    }
    if (!sky) continue;
    const l = w - 8;
    for (const s of [-1, 1]) b.box("roof", 4, 0.16, m * 2, cx + s * (w / 2 - 2), H, mid);
    b.box("skylight", l, 0.02, m * 2 - 0.2, cx, H - 0.06, mid);
    for (const s of [-1, 1]) {
      b.box("render", l, 0.45, 0.14, cx, H + 0.1, mid + s * m);
      b.box("window", l, 0.06, 2.45, cx, H + 0.86, mid + s * m * 0.52, { rx: s * 0.38 });
      for (let x = x0 + 4; x <= x1 - 4 + 0.01; x += 3) b.box("trim", 0.09, 0.1, 2.5, x, H + 0.86, mid + s * m * 0.52, { rx: s * 0.38 });
    }
    b.box("trim", l, 0.14, 0.3, cx, H + 1.3, mid);
    for (const s of [-1, 1]) b.at(cx + (s * l) / 2, H + 0.1, mid, Math.PI / 2, () => b.prism("render", [[-m, 0], [m, 0], [0, 1.25]], 0.14));
  }
  // Parapet with capping
  for (const [side, px, pz, len, along] of [["n", cx, z0, w, true], ["s", cx, z1, w, true], ["w", x0, cz, d, false], ["e", x1, cz, d, false]] as const) {
    if (!o.walls[side]) continue;
    const [bw, bd] = along ? [len + T, T] : [T, len + T];
    b.box("panelDark", bw, 1.1, bd, px, H - 0.05, pz);
    b.box("trim", bw + 0.14, 0.09, bd + 0.14, px, H + 1.05, pz);
  }
  // Plant on the roof
  const units = o.roof.units ?? 0;
  for (let i = 0; i < units; i++) {
    const x = x0 + ((i + 0.5) * w) / units;
    const z = z0 + span * ((i * 7) % spans) + (sky ? span * 0.2 : span * 0.5);
    b.at(x, H + 0.16, z, 0, () => rooftopUnit(b, i));
  }
  for (let i = 0; i < Math.round(w / 14); i++) {
    const x = x0 + 7 + i * 14;
    const z = z0 + span * (i % spans) + span * 0.86;
    b.cyl("galvanised", 0.45, 0.7, x, H + 0.1, z, { seg: 16 });
    b.cyl("galvanised", 0.75, 0.25, x, H + 0.85, z, { seg: 16, top: 0.45 });
  }
  if (o.roof.solar)
    for (let x = x0 + 5; x < x1 - 4; x += 4.4)
      for (let z = z0 + 5; z < z1 - 5; z += 3.1) {
        if (Math.abs(z - cz) < 2.5) continue;
        b.box("solar", 4, 0.05, 2, x + 1, H + 0.5, z, { rx: 0.2 });
        b.box("galvanised", 4.02, 0.03, 0.04, x + 1, H + 0.68, z - 0.98);
      }
  // Walkway, ladder hoops
  b.box("galvanised", w - 6, 0.05, 0.8, cx, H + 0.24, z1 - 3.4);
}

function rooftopUnit(b: SiteBuilder, i: number) {
  b.box("steelDark", 5, 0.2, 2.5, 0, 0, 0);
  b.box("housing", 4.8, 1.7, 2.3, 0, 0.2, 0, { ch: 0.05 });
  for (let k = 0; k < 7; k++) b.box("housingDark", 1.5, 0.05, 0.03, -1.4, 0.55 + k * 0.17, 1.16);
  for (const x of [0.5, 1.7]) {
    b.cyl("charcoal", 0.48, 0.16, x, 1.9, 0, { seg: 20 });
    b.cyl("steelDark", 0.4, 0.02, x, 2.06, 0, { seg: 20 });
  }
  b.box("duct", 1, 0.9, 1, i % 2 ? 2.9 : -2.9, 0.1, 0);
  b.cyl("duct", 0.24, 3.5, 0, 0.4, 2.1, { axis: "x", seg: 12 });
}

/** One wall: panels around the openings, plinth, glazed band, gutters and gates. */
function drawWall(b: SiteBuilder, o: Building, side: Side, wall: Wall) {
  const [x0, z0, x1, z1] = o.box;
  const along = side === "n" || side === "s";
  const len = along ? x1 - x0 : z1 - z0;
  const out = side === "s" || side === "e" ? 1 : -1;
  const H = o.height;
  // Local frame: u along the wall from its west or north end, v outwards.
  const at = { n: [x0, z0], s: [x0, z1], w: [x0, z0], e: [x1, z0] }[side];
  const rect = (c: Parameters<SiteBuilder["box"]>[0], u0: number, u1: number, y0: number, y1: number, t = T, v = 0) => {
    if (u1 - u0 < 0.01 || y1 - y0 < 0.01) return;
    const u = (u0 + u1) / 2;
    const x = along ? at[0] + u : at[0] + v * out;
    const z = along ? at[1] + v * out : at[1] + u;
    b.box(c, along ? u1 - u0 : t, y1 - y0, along ? t : u1 - u0, x, y0, z);
  };
  const ribbon = wall.ribbon ?? 0;
  const top = H - (ribbon ? ribbon + 1.1 : 0);
  const skin = wall.inner ? "panelInner" : "panelLight";
  const list = [...(wall.openings ?? [])].sort((a, c) => a.at - c.at);
  let u = 0;
  const solid = (a: number, c: number, y0: number, y1: number) => {
    const p = wall.inner ? 0.3 : 1.2;
    if (y0 < p) rect("plinth", a, c, y0, Math.min(p, y1), T + 0.04);
    rect(skin, a, c, Math.max(p, y0), y1);
  };
  for (const q of list) {
    const [a, c] = [q.at - q.w / 2, q.at + q.w / 2];
    solid(u, a, 0, top);
    if (q.y) solid(a, c, 0, q.y);
    solid(a, c, (q.y ?? 0) + q.h, top);
    opening(b, rect, q, !!wall.inner);
    u = c;
  }
  solid(u, len, 0, top);
  if (ribbon) {
    rect("window", 0, len, top, top + ribbon, 0.16);
    for (let k = 0; k <= Math.round(len / 2); k++) rect("trim", Math.max(0, (k * len) / Math.round(len / 2) - 0.05), Math.min(len, (k * len) / Math.round(len / 2) + 0.05), top, top + ribbon, 0.24);
    rect("trim", 0, len, top - 0.08, top + 0.02, 0.36);
    rect(skin, 0, len, top + ribbon, H);
  }
  if (wall.inner) return;
  // Anthracite base band and downpipes give the long elevation its rhythm
  for (let k = 0; k <= Math.round(len / 12); k++) {
    const p = Math.min(len - 0.4, Math.max(0.4, k * 12));
    if (list.some((q) => Math.abs(q.at - p) < q.w / 2 + 0.3)) continue;
    rect("trim", p - 0.08, p + 0.08, 0, H - 0.4, 0.16, T / 2 + 0.1);
  }
  for (const c of [0, len]) rect("panelDark", Math.max(0, c - 0.6), Math.min(len, c + 0.6), 1.2, H, T + 0.06);
}

type Rect = (c: Parameters<SiteBuilder["box"]>[0], u0: number, u1: number, y0: number, y1: number, t?: number, v?: number) => void;

function opening(b: SiteBuilder, rect: Rect, q: Opening, inner: boolean) {
  const [a, c] = [q.at - q.w / 2, q.at + q.w / 2];
  const y0 = q.y ?? 0;
  const y1 = y0 + q.h;
  if (q.kind === "void") return;
  const frame = (w: number, t: number) => {
    rect("trim", a - w, a, 0, y1 + w, t);
    rect("trim", c, c + w, 0, y1 + w, t);
    rect("trim", a, c, y1, y1 + w, t);
  };
  if (q.kind === "door") {
    frame(0.08, 0.4);
    rect("signBlue", a, c, y0, y1, 0.08);
    rect("exit", a + 0.2, c - 0.2, y1 + 0.25, y1 + 0.5, 0.06, -0.2);
    return;
  }
  if (q.kind === "gate") {
    frame(0.22, 0.5);
    for (const [s, e] of [[a - 0.22, a], [c, c + 0.22]]) for (let k = 0; k < 4; k++) rect("yellow", s - 0.01, e + 0.01, 0.1 + k * 0.5, 0.35 + k * 0.5, 0.52);
    if (q.closed) for (let k = 0; k < q.h / 0.6; k++) rect("housingDark", a, c, y0 + k * 0.6, y0 + k * 0.6 + 0.57, 0.1);
    else rect("housingDark", a, c, y1 - 0.5, y1, 0.3, inner ? 0 : -0.3);
    return;
  }
  // Loading dock: shelter, leveller, buffers, lights and number
  frame(0.14, 0.42);
  rect("charcoal", a - 0.55, a - 0.05, -0.1, y1 + 0.5, 0.75, 0.45);
  rect("charcoal", c + 0.05, c + 0.55, -0.1, y1 + 0.5, 0.75, 0.45);
  rect("charcoal", a - 0.55, c + 0.55, y1 - 0.1, y1 + 0.55, 0.8, 0.45);
  for (const s of [a - 0.35, c + 0.15]) rect("yellow", s, s + 0.2, 0.1, y1, 0.02, 0.84);
  for (const s of [a + 0.1, c - 0.4]) rect("rubber", s, s + 0.3, -0.7, -0.1, 0.3, 0.3);
  rect("steel", a + 0.3, c - 0.3, 0.005, 0.03, 2.2, -1.2);
  for (const s of [a + 0.2, c - 0.3]) rect("yellow", s, s + 0.1, 0.005, 0.035, 2.2, -1.2);
  if (q.closed) for (let k = 0; k < Math.round(q.h / 0.55); k++) rect("housing", a, c, y0 + k * 0.55, y0 + k * 0.55 + 0.53, 0.09);
  else rect("housing", a, c, y1 - 0.35, y1, 0.4, -0.2);
  rect("signBlue", q.at - 0.5, q.at + 0.5, y1 + 0.9, y1 + 1.8, 0.06, 0.2);
  rect(q.closed ? "signRed" : "exit", c + 0.7, c + 0.9, 2, 2.4, 0.1, 0.25);
}

/* ---------------------------------------------------------------- offices */

function office(o: Building): Shell[] {
  const [x0, z0, x1, z1] = o.box;
  const [w, d, cx, cz] = [x1 - x0, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2];
  const floors = o.floors ?? [];
  const list: Shell[] = [];
  floors.forEach((f, i) => {
    const part = (layer: Layer, build: Shell["build"]) => list.push({ building: o.id, layer, floor: f.id, build });
    const ground = i === 0;
    part("floor", (b) => {
      b.box("render", w, 0.34, d, cx, f.y - 0.36, cz);
      b.box(ground ? "paving" : "carpet", w - 0.5, 0.02, d - 0.5, cx, f.y - 0.02, cz);
    });
    part("frame", (b) => {
      for (let x = x0 + 4; x < x1; x += 8) for (const z of [z0 + 1, cz, z1 - 1]) b.cyl("render", 0.24, f.height - 0.36, x, f.y, z, { seg: 16 });
      // Stair and lift core
      const k = x1 - 5;
      b.box("render", 7, f.height - 0.36, 0.2, k, f.y, z0 + 7.4);
      b.box("render", 0.2, f.height - 0.36, 7, k - 3.5, f.y, z0 + 3.8);
      for (const s of [-1.7, 0.3]) {
        b.box("steel", 1.1, 2.2, 0.06, k + s, f.y, z0 + 7.53);
        b.box("trim", 1.3, 0.1, 0.1, k + s, f.y + 2.2, z0 + 7.53);
      }
      for (let s = 0; s < 12; s++) b.box("render", 1.4, 0.16, 0.3, k + 2.2, f.y + (s * f.height) / 12, z0 + 6.6 - s * 0.42);
    });
    part("walls", (b) => {
      const h = f.height;
      const glaze = (along: boolean, px: number, pz: number, len: number) => {
        const [gw, gd] = along ? [len, 0.05] : [0.05, len];
        b.box("clear", gw, h - 0.9, gd, px, f.y + 0.1, pz);
        b.box("panelDark", along ? len + 0.1 : 0.34, 0.8, along ? 0.34 : len + 0.1, px, f.y + h - 0.8, pz);
        b.box("trim", along ? len : 0.16, 0.1, along ? 0.16 : len, px, f.y, pz);
        const n = Math.round(len / 1.6);
        for (let j = 0; j <= n; j++) {
          const u = -len / 2 + (j * len) / n;
          b.box("trim", along ? 0.06 : 0.22, h - 0.8, along ? 0.22 : 0.06, px + (along ? u : 0), f.y, pz + (along ? 0 : u));
        }
      };
      glaze(true, cx, z1, w);
      glaze(true, cx, z0, w);
      glaze(false, x0, cz, d);
      glaze(false, x1, cz, d);
      if (!ground) for (let j = 0; j < 3; j++) b.box("galvanised", w + 0.6, 0.04, 0.3, cx, f.y + h - 1 - j * 0.34, z1 + 0.5);
    });
  });
  const last = floors[floors.length - 1];
  const H = last ? last.y + last.height : o.height;
  list.push({
    building: o.id,
    layer: "roof",
    build: (b) => {
      b.box("render", w, 0.34, d, cx, H - 0.36, cz);
      b.box("roof", w - 0.6, 0.06, d - 0.6, cx, H - 0.02, cz);
      for (const s of [-1, 1]) {
        b.box("panelDark", w + 0.3, 0.9, 0.3, cx, H - 0.1, cz + (s * d) / 2);
        b.box("panelDark", 0.3, 0.9, d + 0.3, cx + (s * w) / 2, H - 0.1, cz);
      }
      b.at(cx - w * 0.22, H, cz, 0, () => rooftopUnit(b, 0));
      b.at(cx + w * 0.05, H, cz + 3, 0, () => rooftopUnit(b, 1));
      b.box("housing", 8, 2.6, 6, x1 - 6, H, z0 + 5);
      for (let j = 0; j < 9; j++) b.box("housingDark", 7.6, 0.1, 0.06, x1 - 6, H + 0.4 + j * 0.22, z0 + 8.03);
    },
  });
  return list;
}
