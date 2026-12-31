import { Builder, type BuildFn } from "@/features/factory/core/builder";
import { controlCabinet, dockDoor, forklift, meshPanel, shelving, terminal, truck, workbench } from "@/features/factory/objects/equipment";
import type { Facility } from "../data/schema";
import { RACK, type RackRow } from "../lib/rows";

/** Which load stands for an item. Bars, plates, cartons or a wrapped pallet. */
const load = (item: string) => (/-R\d+$/.test(item) ? "load-bars" : /-P\d+$/.test(item) ? "load-plates" : item === "DP-422" ? "pallet-totes" : item === "DP-210" ? "pallet-wrapped" : "pallet-cartons");

const cmm: BuildFn = (b) => {
  b.box("graphite", 3, 0.55, 2.2, 0, 0, 0, { ch: 0.05 });
  b.box("charcoal", 2.8, 0.28, 2, 0, 0.55, 0, { ch: 0.04 });
  b.box("silver", 0.5, 0.2, 0.32, 0.1, 0.83, 0.2, { ch: 0.02 });
  for (const x of [-1.35, 1.35]) b.box("housing", 0.22, 1.55, 0.35, x, 0.83, 0, { ch: 0.04 });
  b.box("housing", 2.95, 0.34, 0.4, 0, 2.3, 0, { ch: 0.05 });
  b.box("cobalt", 0.4, 0.62, 0.5, 0.1, 2.2, 0.02, { ch: 0.05 });
  b.box("silver", 0.13, 1.0, 0.13, 0.1, 1.5, 0.2);
  b.bar("steel", 0.015, [0.1, 1.5, 0.2], [0.1, 1.08, 0.2]);
  terminal(b, 2.4, 0.5);
};

const hall = ([w, d]: Facility["hall"]): BuildFn => (b) => {
  const x = w / 2, z = d / 2;
  b.box("asphalt", w + 160, 0.05, d + 160, 0, -0.32, 0);
  b.box("concrete", w + 0.6, 0.24, d + 0.6, 0, -0.27, 0);
  // walls are cut low so every area stays visible from above
  b.box("wall", w + 0.6, 1.5, 0.3, 0, 0, -z - 0.15);
  for (const s of [-1, 1]) b.box("wall", 0.3, 1.5, d, s * (x + 0.15), 0, 0);
  const gaps = [-25.5, -20.5, 20.5, 25.5];
  let from = -x;
  for (const g of [...gaps, x + 1.7]) {
    const to = Math.min(x, g - 1.7);
    b.box("wall", to - from, 0.6, 0.3, (from + to) / 2, 0, z + 0.15);
    from = g + 1.7;
  }
  for (let i = 0; i <= 10; i++) b.inst("column", -x + i * 6, 0, -z, 0, [1, 4.4, 1]);
  for (const s of [-1, 1]) for (let i = 1; i <= 5; i++) b.inst("column", s * x, 0, -z + i * 6, Math.PI / 2, [1, 4.4, 1]);
  // traffic lanes with painted edges
  for (const [cx, cz, lw, ld] of [[0, 2, w - 2, 2.6], [-14, -8, 1.2, 17], [14, -8, 1.2, 17], [1, 11, 1.2, 11.6], [15, 11, 2.4, 11.6], [-15, 11, 2.4, 11.6]]) {
    b.box("concreteDark", lw, 0.012, ld, cx, 0, cz);
    const along = lw > ld;
    for (const s of [-1, 1]) b.box("line", along ? lw : 0.07, 0.014, along ? 0.07 : ld, along ? cx : cx + s * (lw / 2 - 0.1), 0, along ? cz + s * (ld / 2 - 0.1) : cz);
  }
  gaps.forEach((g, i) => b.at(g, 0, z, 0, () => dockDoor(b, i % 2 === 0)));
};

const inside: BuildFn = (b) => {
  // receiving
  b.at(-26.6, 0, 7.2, 0, () => workbench(b, 2.6, { top: "steel" }));
  terminal(b, -24.4, 7.2);
  b.box("steel", 1.5, 0.08, 1.3, -21.4, 0, 7.4);
  b.inst("load-bars", -21.4, 0.08, 7.4);
  for (let i = 0; i < 4; i++) b.inst(i % 2 ? "load-plates" : "load-bars", -27.4 + i * 1.7, 0, 10.6);
  b.at(-20.2, 0, 11.2, 0, () => forklift(b, "load-plates"));
  // in front of the raw material racks
  for (let i = 0; i < 5; i++) b.inst(i % 3 ? "pallet-low" : "load-plates", -27 + i * 1.6, 0, -1.4);
  terminal(b, -16.6, -2.4, -0.4);
  // machine cell
  for (const x of [-4.2, 4.2]) controlCabinet(b, x, -14.6, { w: 1.4, h: 1.7 });
  for (const x of [-10.6, 10.6]) b.at(x, 0, -5, 0, () => workbench(b, 2.2, { pegboard: true }));
  b.at(0, 0, -5.6, 0, () => shelving(b, 2.6, 4, { contents: "bins", seed: 4 }));
  for (const x of [-11.6, 11.6]) b.inst("pallet-totes", x, 0, -9.4);
  // forming cell: guard around the robot, sheet and finished stacks
  for (const x of [-5.4, -2]) b.at(x, 0, 12, 0, () => meshPanel(b, 3.2, 1.8));
  b.at(-0.5, 0, 10.4, Math.PI / 2, () => meshPanel(b, 3.2, 1.8));
  b.inst("load-plates", -11.8, 0, 8);
  b.inst("load-plates", -11.8, 0, 9.6);
  b.inst("pallet-totes", -2.6, 0, 7);
  controlCabinet(b, -11.8, 14.6, { w: 1.4 });
  // laboratory
  b.at(5.4, 0, 8.4, 0, () => cmm(b));
  b.at(6.6, 0, 14.4, 0, () => workbench(b, 4.2, { top: "housing", pegboard: true }));
  b.at(11.6, 0, 9.4, -Math.PI / 2, () => shelving(b, 3.4, 4, { contents: "boxes", seed: 12 }));
  b.box("housing", 0.8, 0.45, 0.5, 5.6, 0.9, 14.4, { ch: 0.04 });
  b.box("screen", 0.5, 0.3, 0.02, 7.6, 1.0, 14.35);
  // finished goods lane and shipping
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) if (i + j !== 4) b.inst(i % 2 ? "pallet-cartons" : "pallet-wrapped", 17 + i * 1.7, 0, -6.6 + j * 1.7);
  b.at(24.4, 0, -4.6, Math.PI, () => forklift(b, "pallet-wrapped"));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== 2 || j) b.inst("pallet-wrapped", 18.4 + i * 1.5, 0, 7 + j * 1.6);
  b.at(26.4, 0, 6.8, 0, () => workbench(b, 2.4, { top: "steel" }));
  terminal(b, 24.2, 6.8);
  b.at(25.5, 0, 18.7, 0, () => truck(b));
};

const rack = (r: RackRow): BuildFn => (b) =>
  b.at(r.origin[0], 0, r.origin[2], r.rotationY, () => {
    const w = r.bays * RACK.bay;
    const top = (r.levels - 1) * RACK.level + 1.2;
    for (let i = 0; i <= r.bays; i++) for (const z of [-1, 1]) b.inst("rack-post", -w / 2 + i * RACK.bay, 0, (z * RACK.depth) / 2, 0, [1, top, 1]);
    for (let l = 1; l < r.levels; l++) {
      for (const z of [-1, 1]) b.inst("rack-beam", 0, l * RACK.level - 0.15, (z * RACK.depth) / 2, 0, [w, 1, 1]);
      b.inst("rack-deck", 0, l * RACK.level - 0.04, 0, 0, [w, 1, 1]);
    }
    for (const l of r.locations) if (l.item) b.inst(load(l.item.code), -w / 2 + (l.bay - 0.5) * RACK.bay, (l.level - 1) * RACK.level, 0);
  });

/** Everything that stands still, written into one builder: one mesh per finish, one instanced mesh per repeated object. */
export function buildPlant(facility: Facility, racks: RackRow[], detail: boolean) {
  const b = new Builder(detail);
  hall(facility.hall)(b);
  inside(b);
  racks.forEach((r) => rack(r)(b));
  return b.build();
}

/** Stand-in shown until the model has arrived: a closed block with a window. */
export const placeholder = (w: number, h: number, d: number) => {
  const b = new Builder(false);
  b.box("housing", w, h, d, 0, 0.1, 0);
  b.box("graphite", w * 0.98, 0.3, d * 1.01, 0, 0, 0);
  b.box("cobaltDark", w * 0.42, h * 0.42, 0.04, -w * 0.08, h * 0.42, d / 2);
  return b.build();
};
