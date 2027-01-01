import type { Status } from "@/features/facility/types";
import { Layout, range } from "./layout";

const P = Math.PI;
/** Level of the yard below the hall floors. */
const YARD = -1.15;

export function victusObjects() {
  const l = new Layout();
  raw(l);
  cnc(l);
  fabrication(l);
  assembly(l);
  line(l);
  quality(l);
  control(l);
  packaging(l);
  finished(l);
  shipping(l);
  maintenance(l);
  utilities(l);
  offices(l);
  aisles(l);
  grounds(l);
  return l.objects;
}

const person = (l: Layout, x: number, z: number, ry = 0, pose = "stand", role = "operator", y = 0) => l.add("person", x, z, { ry, y, p: { pose, role }, name: role === "office" ? "Office staff" : role === "engineer" ? "Engineer" : "Operator" });

function raw(l: Layout) {
  l.in("raw", "raw-hall");
  // pallet racks north of the main aisle, metal stock south of it
  for (const x of [-98, -91.4, -84.8, -78.2]) l.add("pallet-rack", x, -25, { ry: P / 2, name: "Raw material rack", p: { bays: 14, levels: 6, double: true, fill: 0.82, loads: "p-blanks,p-crate,p-totes,p-plates,p-drums" } });
  for (const x of [-99, -92]) l.add("cantilever", x, 25, { ry: P / 2, name: "Bar stock rack", p: { length: 30 } });
  for (const z of range(10, 42, 2)) for (const x of [-85.4, -83.9]) l.add("rows", x, z, { name: "Steel coils", p: { cols: 1, rows: 1, loads: "coil", fill: 0.92, bare: true } });
  for (const z of [10, 15, 20, 25, 30, 35, 40]) l.add("rows", -77.6, z, { name: "Sheet stacks", p: { cols: 1, rows: 2, gz: 2, loads: "sheet-stack", stack: 2, dy: 0.52, fill: 1 } });
  // receiving lanes behind the docks
  for (const z of [-34, -26, -18, 18, 26, 34]) l.add("rows", -110.5, z, { name: "Receiving lane", p: { cols: 5, rows: 3, loads: "p-crate,p-blanks,p-drums", fill: 0.62 } });
  l.machine("forklift-truck", -106, -9, 0.4, "running", 64).machine("forklift-truck", -95, -25, -P / 2, "running", 71).machine("forklift-truck", -88.6, 30, P / 2, "idle");
  l.machine("rack-section", -106.5, 42.5, P);
  l.add("terminal", -104, 6, { ry: -P / 2, name: "Goods receipt terminal" }).add("workbench", -106, 8.5, { name: "Receiving desk", p: { w: 2.4 } });
  l.add("bayline", -108, 0, { p: { w: 5, d: 4.4, c: "whiteLine" }, name: "Registration point" });
  l.add("sign", -96, 0, { ry: P / 2, name: "Hall sign" });
  person(l, -104.8, 7, -P / 2, "work").add("pallet-truck", -112, 6, { ry: 0.3 });
  person(l, -107, -16, 2, "walk");
  person(l, -113, 24, P / 2);
  person(l, -95.3, -12, 0.2, "walk");
}

function cnc(l: Layout) {
  l.in("cnc", "production");
  const xs = range(-66, -19, 6.7);
  const st = (i: number): Status => (i % 9 === 4 ? "setup" : i % 13 === 7 ? "maintenance" : "running");
  xs.forEach((x, i) => l.machine("cnc-machining-centre", x, -42.4, 0, st(i), 72 + ((i * 7) % 19)));
  xs.forEach((x, i) => l.machine("cnc-turning-centre", x, -32, P, st(i + 3), 69 + ((i * 11) % 23)));
  (["five-axis-machining-centre", "five-axis-machining-centre", "five-axis-machining-centre", "horizontal-machining-centre", "horizontal-machining-centre", "horizontal-machining-centre", "horizontal-machining-centre", "horizontal-machining-centre"] as const).forEach((m, i) => l.machine(m, xs[i], -28, 0, st(i + 5), 74 + ((i * 5) % 17)));
  (["gear-hobbing-machine", "gear-hobbing-machine", "mill-turn-centre", "mill-turn-centre", "cylindrical-grinder", "cylindrical-grinder", "wire-edm-machine", "gear-hobbing-machine"] as const).forEach((m, i) => l.machine(m, xs[i], -9.6, P, st(i + 1), 66 + ((i * 9) % 21)));
  xs.forEach((x, i) => {
    l.add("bayline", x, -41.6, { p: { w: 6.2, d: 5.6 }, name: "Machine bay" }).add("bayline", x, -32.6, { p: { w: 6.2, d: 4.8 }, name: "Machine bay" });
    l.add("bayline", x, -27, { p: { w: 6.2, d: 5.6 }, name: "Machine bay" }).add("bayline", x, -10.6, { p: { w: 6.2, d: 5.4 }, name: "Machine bay" });
    l.add("rows", x + 1.6, -39.6, { ry: 0, name: "Blanks at machine", p: { cols: 1, rows: 1, loads: i % 2 ? "p-blanks" : "p-totes", bare: true, fill: 1 } });
    l.add("rows", x - 1.5, -34.6, { name: "Parts at machine", p: { cols: 1, rows: 1, loads: i % 2 ? "p-totes" : "p-blanks", bare: true, fill: 1 } });
    if (i % 2) l.add("chip-bin", x - 2.5, -39.6, { name: "Chip bin" }).add("chip-bin", x + 2.6, -24.8, { name: "Chip bin" });
    else l.add("tool-cabinet", x - 2.6, -39.4, { ry: P / 2, name: "Tool cabinet" }).add("tool-cabinet", x + 2.7, -13, { ry: -P / 2, name: "Tool cabinet" });
    if (i % 2 === 0) person(l, x + 0.4, -40.3, P, "work");
    if (i % 3 === 1) person(l, x - 0.6, -33.9, 0, "work");
    if (i % 3 === 0) person(l, x + 1.2, -25.5, P, "work", i ? "operator" : "engineer");
    if (i % 4 === 2) person(l, x, -12.6, 0, "work");
  });
  for (const x of [-58, -40, -24]) l.add("rows", x, -16.5, { name: "Work in progress", p: { cols: 5, rows: 1, loads: "p-totes,p-blanks", fill: 0.75 } });
  l.add("lane", -43, -20.5, { p: { w: 54, d: 3.2, edge: "whiteLine", arrows: true }, name: "Transport lane" });
  l.add("sign", -43, -20, { ry: 0, name: "Department sign" }).add("board", -15, -36, { ry: -P / 2, name: "Shift board" });
  person(l, -45, -37, P / 2, "walk");
  person(l, -16.5, -35.4, P / 2, "stand", "engineer");
  person(l, -16.7, -36.6, P / 2, "stand", "operator");
}

function fabrication(l: Layout) {
  l.in("fabrication", "production");
  l.machine("fibre-laser-cutter", -65, 10.5, 0, "running", 81).machine("fibre-laser-cutter", -53.4, 10.5, 0, "running", 76);
  l.machine("cnc-press-brake", -41, 10.2, 0, "running", 69).machine("cnc-press-brake", -33.5, 10.2, 0, "setup", 62);
  l.machine("hydraulic-press", -24, 10.4, 0, "running", 73).machine("hydraulic-press", -17.6, 10.4, 0, "running", 68);
  for (const [i, x] of [-64.5, -54, -43.5, -33].entries()) {
    l.add("weld-cell", x, 27, { name: `Welding cell ${i + 1}` });
    l.machine("handling-robot", x - 1, 27, 0, "running", 77 + i);
    l.add("rows", x + 1, 32, { name: "Frames for welding", p: { cols: 2, rows: 1, loads: "p-plates,p-blanks", fill: 1 } });
  }
  l.machine("gantry-milling-machine", -62, 41, 0, "running", 70).machine("vertical-turning-lathe", -52, 41.5, 0, "running", 66).machine("vertical-turning-lathe", -45, 41.5, 0, "idle");
  for (const x of [-68, -60, -52]) l.add("rows", x, 17, { name: "Cut sheets", p: { cols: 1, rows: 1, loads: "sheet-stack", bare: true, fill: 1 } });
  for (const x of [-36, -30, -24, -18]) l.add("rows", x, 40, { name: "Welded frames", p: { cols: 3, rows: 4, loads: "p-plates,p-crate", fill: 0.7 } });
  for (const x of [-41, -33.5, -24, -17.6]) {
    l.add("rows", x + 1, 15, { name: "Formed parts", p: { cols: 1, rows: 1, loads: "p-plates", bare: true, fill: 1 } });
    person(l, x - 0.4, 12.6, P, "work");
  }
  l.add("rack-section", -19, 28, { ry: P / 2, name: "Die rack" }).add("workbench", -24, 25, { p: { w: 3 }, name: "Bench" }).add("workbench", -24, 30, { p: { w: 3 }, name: "Bench" });
  l.add("sign", -43, 20, { name: "Department sign" });
  l.add("lane", -43, 20.5, { p: { w: 54, d: 3.4, edge: "whiteLine", arrows: true }, name: "Transport lane" });
  person(l, -58.5, 14.8, 0.4, "walk");
  person(l, -62.5, 33, 0.2);
  person(l, -48.6, 38.2, P, "work");
  person(l, -58.6, 37.6, P, "work", "engineer");
  person(l, -24.2, 26, P, "work");
}

function assembly(l: Layout) {
  l.in("assembly", "production");
  for (const [i, x] of [-4, 10, 24, 38].entries()) {
    for (const k of [-4.4, 0, 4.4]) {
      l.add("station", x + k, -44, { name: "Assembly station" });
      l.add("station", x + k, -35.5, { ry: P, name: "Assembly station" });
      person(l, x + k + 0.2, -43.1, P, "work");
      if (k) person(l, x + k - 0.2, -36.4, 0, "work");
      l.add("bin-shelf", x + k, -46.3, { p: { w: 3.6 }, name: "Parts shelf" });
    }
    l.add("bayline", x, -39.8, { p: { w: 13, d: 12.4 }, name: `Assembly cell ${i + 1}` });
    l.add("agv", x, -39.7, { p: { load: "p-totes" }, name: "Transport vehicle" });
    l.add("board", x + 5.4, -40, { ry: -P / 2, name: "Cell board" });
  }
  l.add("sign", 18, -30, { name: "Department sign" });
  for (const x of [-6, 4, 14, 24, 34, 43]) l.add("rows", x, -30, { name: "Kits for the line", p: { cols: 4, rows: 2, loads: "p-totes,p-empty,p-cartons-low", fill: 0.7 } });
  person(l, 2, -33, 1, "walk");
  person(l, 30, -32.7, -1.4, "walk", "engineer");
}

function line(l: Layout) {
  l.in("line", "production");
  for (const z of [-20, -9.5]) {
    for (const [i, x] of range(-6, 42, 8).entries()) {
      if (i === 3) l.machine("conveyor-section", x, z, 0, "running", 83);
      else l.add("conveyor", x, z, { p: { length: 7.9, goods: "drive", gap: 2 }, name: "Line conveyor" });
      const out = z < -15 ? -1 : 1;
      if (i % 2) l.machine("handling-robot", x + 1.5, z + out * 2.1, out > 0 ? P / 2 : -P / 2, "running", 80 + i).add("mesh", x + 1.5, z + out * 4.2, { p: { w: 6 }, name: "Cell guard" });
      else {
        l.add("station", x, z + out * 2, { ry: out > 0 ? P : 0, name: "Line station" });
        person(l, x, z + out * 1.1, out > 0 ? 0 : P, "work");
      }
      l.add("terminal", x - 3, z - out * 1.3, { ry: out > 0 ? P : 0, name: "Work order screen" });
    }
  }
  l.add("lane", 18, -14.8, { p: { w: 54, d: 3.2, edge: "whiteLine", arrows: true }, name: "Line supply lane" });
  l.add("agv", 8, -14.8, { p: { load: "p-totes" }, name: "Transport vehicle" }).add("agv", 30, -14.8, { p: { load: "p-cartons-low" }, name: "Transport vehicle" });
  l.add("sign", 18, -14.8, { name: "Department sign" });
  person(l, 20, -13.1, 1.4, "walk", "engineer");
  person(l, -2, -13, -1.4, "walk");
}

function quality(l: Layout) {
  l.in("quality", "production");
  const [x0, x1, z0, z1] = [-10, 14, 23, 46];
  for (const x of range(x0 + 3, x1 - 3, 6)) for (const z of [z0, z1]) l.add("glazing", x, z, { p: { w: 6, h: 3.6 }, name: "Laboratory glazing" });
  for (const z of range(z0 + 2.875, z1, 5.75)) for (const x of [x0, x1]) if (!(x === x1 && z > 27 && z < 33)) l.add("glazing", x, z, { ry: P / 2, p: { w: 5.75, h: 3.6 }, name: "Laboratory glazing" });
  l.add("pad", 2, 34.5, { p: { w: 23.8, d: 22.8, c: "slabLab", y: 0 }, name: "Laboratory floor" });
  l.add("cmm", -5, 40, { name: "Coordinate measuring machine 1" }).add("cmm", 2, 40, { name: "Coordinate measuring machine 2" });
  for (const x of [-6.5, -2, 2.5]) l.add("lab-bench", x, 25, { ry: 0, name: "Measuring bench" });
  l.add("lab-bench", -9, 31, { ry: P / 2, name: "Hardness bench" }).add("lab-bench", -9, 35.5, { ry: P / 2, name: "Microscopy bench" });
  for (const x of [-4, 0, 4]) l.add("granite-table", x, 32, { name: "Surface plate" });
  for (const z of [37, 41]) l.add("desks", 10, z, { p: { count: 2 }, name: "Quality desks" });
  l.add("cabinet", 7.5, 25, { name: "Gauge cabinet" }).add("cabinet", 8.7, 25, { name: "Gauge cabinet" }).add("cabinet", 9.9, 25, { name: "Sample cabinet" });
  l.add("rows", 11.5, 30, { name: "Parts for inspection", p: { cols: 2, rows: 2, loads: "p-totes", fill: 1 } });
  person(l, -5, 36.9, 0, "work", "engineer");
  person(l, 3, 36.9, 0.2, "stand", "engineer");
  person(l, -2, 26.1, P, "work", "engineer");
  person(l, 0.2, 33.4, P, "work", "engineer");
  l.add("sign", 2, 21.5, { name: "Department sign" });
}

function control(l: Layout) {
  l.in("line", "production");
  l.add("mezzanine", 2, 12.4, { p: { w: 23, d: 13, h: 4.8 }, name: "Control gallery" });
  l.add("videowall", 2, 6.6, { y: 4.8, name: "Production wall" });
  for (const z of [11, 14.6]) for (const x of [-4, 6]) l.add("desks", x, z, { y: 4.8, p: { count: 4 }, name: "Control desks" });
  person(l, 0, 16.8, P, "stand", "office", 4.8);
  person(l, 1.2, 16.9, P + 0.3, "stand", "engineer", 4.8);
  for (const x of [-7, -2.5, 2, 6.5, 11]) for (const z of [8.5, 12.5, 16]) l.add("bin-shelf", x, z, { p: { w: 4 }, name: "Kitting shelf" });
  person(l, 0, 10.6, 1, "walk");
}

function packaging(l: Layout) {
  l.in("packaging", "production");
  for (const [i, z] of [10.5, 19, 27.5].entries()) {
    l.add("conveyor", 20.3, z, { p: { length: 5, goods: "drive", gap: 1.7 }, name: "Infeed conveyor" });
    l.machine("packaging-machine", 25.6, z, 0, "running", 74 + i * 4);
    l.add("conveyor", 32.4, z, { p: { length: 8, goods: "box", gap: 1.5, rollers: true }, name: "Outfeed conveyor" });
    l.machine("handling-robot", 38.6, z + 0.2, 0, "running", 79).add("rows", 41.4, z, { name: "Palletising place", p: { cols: 1, rows: 1, loads: "p-cartons", fill: 1 } });
    l.add("mesh", 39.5, z - 2.5, { p: { w: 6 }, name: "Cell guard" }).add("mesh", 39.5, z + 2.9, { p: { w: 6 }, name: "Cell guard" });
    person(l, 22.6, z + 1.5, P, "work");
  }
  for (const x of [22, 29]) l.add("rows", x, 36, { name: "Packed pallets", p: { cols: 4, rows: 3, loads: "p-cartons,p-wrapped", fill: 0.85 } });
  for (const x of [22, 29, 36, 42]) l.add("rows", x, 43, { name: "Carton blanks", p: { cols: 3, rows: 2, loads: "p-cartons-low", fill: 0.9 } });
  for (const x of [36, 42]) l.add("rows", x, 36, { name: "Wrapped pallets", p: { cols: 3, rows: 3, loads: "p-wrapped", fill: 0.9 } });
  l.add("lane", 32, 32, { p: { w: 28, d: 3, edge: "whiteLine", arrows: true }, name: "Outbound lane" });
  l.add("sign", 32, 23.3, { name: "Department sign" }).machine("forklift-truck", 45, 32, 0, "running", 58);
  person(l, 33, 34, 1.2, "walk");
}

function finished(l: Layout) {
  l.in("finished", "high-bay");
  const rows = [52.2, 58.6, 65, 71.4, 77.8, 84.2, 90.6];
  for (const x of rows) for (const z of [-26, 26]) l.add("pallet-rack", x, z, { ry: P / 2, name: "High-bay rack", p: { bays: 14, levels: 9, double: true, fill: 0.8, loads: "p-wrapped,p-cartons,p-wrapped-low,p-cartons-low" } });
  rows.slice(0, -1).forEach((x, i) => {
    for (const z of [-26, 26]) l.add("rail", x + 3.2, z, { ry: P / 2, p: { length: 40, height: 17.6 }, name: "Crane rail" });
    l.add("stacker-crane", x + 3.2, i % 2 ? -14 - i * 3 : -38 + i * 4, { ry: P / 2, p: { height: 16.6, at: [3.6, 9.2, 12.8][i % 3] }, name: "Stacker crane" });
    l.add("stacker-crane", x + 3.2, i % 2 ? 34 - i * 2 : 14 + i * 3, { ry: P / 2, p: { height: 16.6, at: [11, 5.4, 7.3][i % 3] }, name: "Stacker crane" });
    for (const z of [-5, 5]) l.add("conveyor", x + 3.2, z, { ry: P / 2, p: { length: 2.4, rollers: true, width: 1.1, goods: "", gap: 2 }, name: "Transfer station" });
  });
  l.add("sign", 72, 0, { ry: P / 2, name: "Hall sign" });
  person(l, 68, 3.4, 1.5, "walk");
}

function shipping(l: Layout) {
  l.in("shipping", "dispatch");
  for (const z of range(-38, 42, 8)) l.add("rows", 110, z, { name: "Loading lane", p: { cols: 7, rows: 3, loads: "p-wrapped,p-cartons,p-wrapped-low", fill: z % 3 === 0 ? 0.45 : 0.85 } });
  l.machine("forklift-truck", 102, -18, P / 2, "running", 72).machine("forklift-truck", 102.5, 22, -P / 2, "running", 66);
  l.add("lane", 100.3, 0, { ry: P / 2, p: { w: 92, d: 3.6, edge: "whiteLine", arrows: true }, name: "Dispatch lane" });
  l.add("desks", 98, -43, { p: { count: 2 }, name: "Dispatch office" }).add("terminal", 104, 2, { ry: -P / 2, name: "Loading terminal" });
  person(l, 103.2, 2, P / 2, "work");
  person(l, 106, -25.8, 1, "walk");
  person(l, 115, 14, P / 2);
  l.add("sign", 105, 2, { ry: P / 2, name: "Hall sign" });
  l.in("shipping", undefined, undefined, YARD);
  for (const z of [-38, -30, -14, 2, 10, 26, 34]) l.add("truck", 120.9, z, { ry: P / 2, name: "Trailer at dock" });
  l.add("truck", 152, 52, { ry: P * 0.5, name: "Waiting trailer" }).add("truck", 152, 46, { ry: P * 0.5, name: "Waiting trailer" });
  l.in("raw", undefined, undefined, YARD);
  for (const z of [-26, 18, 34]) l.add("truck", -120.9, z, { ry: -P / 2, name: "Trailer at dock" });
}

function maintenance(l: Layout) {
  l.in("maintenance", "service");
  l.machine("geared-motor", -62, -58, 0, "maintenance").add("bayline", -62, -58, { p: { w: 6, d: 4 }, name: "Service bay" });
  for (const x of [-69, -65]) l.add("workbench", x, -70.5, { p: { w: 3 }, name: "Workshop bench" });
  for (const x of [-60, -55, -50]) l.add("bin-shelf", x, -71, { p: { w: 4.6 }, name: "Spare parts shelf" });
  for (const x of [-52, -46, -41]) l.add("bin-shelf", x, -66, { p: { w: 4 }, name: "Spare parts shelf" });
  l.add("tool-cabinet", -58.6, -56, { ry: 0.3, name: "Tool cabinet" }).add("tool-cabinet", -67, -56, { ry: P / 2, name: "Tool cabinet" }).add("cabinet", -39, -70, { name: "Spare drive cabinet" });
  l.add("rows", -45, -55, { name: "Machines awaiting service", p: { cols: 3, rows: 2, gx: 2, gz: 2, loads: "p-crate,p-drums", fill: 0.8 } });
  l.add("service-table", -54, -53.4, { p: { w: 4.4, d: 1.9 }, name: "Service table" });
  l.in("maintenance", "service", undefined, 0.85).machine("mekanika-evo", -54, -53.4, 0, "idle", 0).in("maintenance", "service");
  person(l, -62.5, -55.8, P, "work");
  person(l, -66, -69.2, P, "work");
  person(l, -50, -63, 1.1, "walk", "engineer");
}

function utilities(l: Layout) {
  l.in("utilities", "energy");
  for (const x of [-31, -25.5, -20]) l.machine("screw-compressor", x, -66, 0, x === -20 ? "idle" : "running", 82);
  for (const x of [-32, -29, -26]) l.add("receiver", x, -56, { name: "Air receiver" });
  l.add("chiller", -11, -66, { name: "Chiller 1" }).add("chiller", -3.5, -66, { name: "Chiller 2" }).add("pump-skid", -14, -56, { p: { count: 5 }, name: "Cooling water pumps" });
  l.add("boiler", 5, -65, { name: "Hot water boiler" }).add("boiler", 5, -58, { name: "Hot water boiler" });
  l.add("switchgear", 13, -69.8, { p: { count: 11 }, name: "Main switchboard" }).add("switchgear", 21.6, -58, { ry: P, p: { count: 10 }, name: "Distribution board" });
  person(l, 17, -66, P, "stand", "engineer");
  person(l, -23, -63.2, P, "work");
  l.in("utilities", undefined, undefined, YARD);
  for (const x of [-30, -22, -14]) l.add("cooling-tower", x, -84, { ry: 0, name: "Cooling tower" });
  for (const x of [2, 9, 16]) l.add("transformer", x, -82, { name: "Transformer" });
  for (const x of [-60, -53, -46]) l.add("tank", x, -86, { p: { r: 2.6, h: 8 }, name: "Process water tank" });
  for (const x of [32, 38, 44]) l.add("silo", x, -62, { p: { h: 13 }, name: "Silo" });
  l.add("pipe-bridge", -18, -77, { p: { length: 92, y: 5.4 }, name: "Pipe bridge" });
  l.add("fence", 9, -87, { p: { length: 26 }, name: "Substation fence" });
}

function offices(l: Layout) {
  const z = 72;
  l.in("administration", "offices", "o-0", 0);
  l.add("reception", -40, 72, { name: "Reception" }).add("planter", -50, 79.5).add("planter", -30, 79.5).add("planter", -47, 66).add("planter", -60, 79);
  l.add("meeting-table", -56, 69, { p: { w: 6 }, name: "Visitor meeting room" }).add("partition", -56, 74, { p: { w: 14 }, name: "Glass partition" }).add("partition", -49, 69, { ry: P / 2, p: { w: 10 }, name: "Glass partition" });
  l.add("geared-motor", -28, 75, { ry: -0.5, name: "Product on display" });
  person(l, -40.5, 70.9, 0, "stand", "office");
  person(l, -34, 76, -2, "walk", "office");
  person(l, -33, 76.4, -2, "walk", "office");
  person(l, -26.4, 77.2, 3.6, "stand", "office");
  for (const [i, y] of [4, 8].entries()) {
    l.in("administration", "offices", `o-${i + 1}`, y);
    for (const x of [-58, -49, -40, -31]) for (const k of [67, 76.5]) l.add("desks", x, k, { p: { count: 4 }, name: i ? "Engineering desks" : "Office desks" });
    for (const x of [-58, -40]) person(l, x + 3.9, 71.6, x, "walk", "office");
    l.add("planter", -62.6, z).add("planter", -26, 79.6);
    if (i) l.add("servers", -24, 75, { ry: -P / 2, name: "Server racks" });
  }
  l.in("administration", "offices", "o-3", 12);
  l.add("meeting-table", -54, 73, { p: { w: 9 }, name: "Board room" }).add("partition", -46, z, { ry: P / 2, p: { w: 18 }, name: "Glass partition" });
  l.add("videowall", -34, 64, { name: "Presentation wall" }).add("meeting-table", -34, 74, { p: { w: 6 }, name: "Project room" }).add("planter", -62, 80).add("planter", -45, 80);
  person(l, -51, 76, P, "stand", "office");
  l.in("administration");
  l.add("bridge", -40, 55.4, { y: 4, p: { length: 13.2 }, name: "Link bridge" });
  l.add("terrace", -40, 87.5, { p: { w: 50, d: 11, steps: 16 }, name: "Forecourt" }).add("canopy", -40, 82.2, { p: { w: 12 }, name: "Entrance canopy" });
  for (const x of [-56, -50, -30, -24]) l.add("planter", x, 90, { scale: 1.6 });
  person(l, -41, 88, P, "walk", "office");
  person(l, -37, 90, 0, "walk", "office");
}

function aisles(l: Layout) {
  l.in("aisles", "production");
  l.add("lane", -12, 0, { p: { w: 118, d: 6, arrows: true }, name: "Main aisle" }).add("walkway", -12, 4, { p: { w: 118 }, name: "Main walkway" });
  l.add("lane", -12, -24, { ry: P / 2, p: { w: 41, d: 2.6 }, name: "Cross aisle" }).add("lane", -12, 26, { ry: P / 2, p: { w: 40, d: 2.6 }, name: "Cross aisle" }).add("lane", 16, 26, { ry: P / 2, p: { w: 40, d: 2.6 }, name: "Cross aisle" });
  for (const x of [-12, 16]) l.add("zebra", x, 4, { p: { d: 1.2, count: 3 }, name: "Crossing" });
  l.add("hatch", -70.5, 0, { ry: P / 2, p: { w: 6, d: 1.6 }, name: "Gate area" }).add("hatch", 46.5, 0, { ry: P / 2, p: { w: 6, d: 1.6 }, name: "Gate area" });
  for (const [x, r, role] of [[-60, 1.57, "operator"], [-37, -1.57, "engineer"], [-35.8, -1.57, "office"], [8, 1.57, "operator"], [33, -1.5, "operator"], [34, -1.5, "operator"]] as const) person(l, x, 4, r, "walk", role);
  l.in("aisles", "raw-hall").add("lane", -96, 0, { p: { w: 46, d: 6, arrows: true }, name: "Main aisle" });
  l.in("aisles", "high-bay").add("lane", 72, 0, { p: { w: 46, d: 6, arrows: true }, name: "Main aisle" });
}

function grounds(l: Layout) {
  l.in("site", undefined, undefined, YARD);
  const pad = (x: number, z: number, w: number, d: number, c = "yard", y = 0, kerbs = "") => l.add("pad", x, z, { p: { w, d, c, y, ...(kerbs ? { kerbs } : {}) }, name: "Paving" });
  pad(-147, 2, 54, 130, "yard", 0, "ns");
  pad(147, 2, 54, 130, "yard", 0, "ns");
  pad(0, 98, 348, 9, "road", 0.01, "n");
  pad(0, -98, 348, 9, "road", 0.01, "ns");
  for (const x of [-170, 170]) l.add("pad", x, 0, { ry: P / 2, p: { w: 205, d: 9, c: "road", y: 0.02 }, name: "Ring road" });
  pad(58, 74, 104, 32, "road", 0, "nsew");
  pad(20, 118, 11, 34, "road", 0.02);
  pad(0, 140, 1900, 12, "road", 0.03);
  pad(-4, -84, 130, 24, "yard", -0.01);
  l.add("dashes", 0, 140, { p: { w: 900 }, name: "Road marking" }).add("dashes", 0, 98, { p: { w: 330 }, name: "Road marking" });
  for (const z of [64, 79]) {
    l.add("parking-lines", 58, z, { p: { count: 34 }, name: "Parking bays" });
    for (let i = 0; i < 34; i++) {
      if ((i * 7 + z) % 11 < 3) continue;
      l.add("car", 58 + (i - 16.5) * 2.7, z, { ry: i % 3 ? P / 2 : -P / 2, p: { c: ["carWhite", "carSilver", "carBlack", "carBlue", "carWhite", "carRed", "carSilver"][(i * 5 + z) % 7], kind: ["sedan", "estate", "suv"][(i * 3 + z) % 3] }, name: "Car" });
    }
  }
  for (const z of range(-38, 42, 8)) l.add("lane", 138, z + 4, { p: { w: 26, d: 0.01, edge: "whiteLine" }, name: "Dock marking" });
  for (const z of [-30, -22, -14, 22, 30, 38]) l.add("lane", -138, z, { p: { w: 26, d: 0.01, edge: "whiteLine" }, name: "Dock marking" });
  l.add("gatehouse", 29.5, 112, { name: "Gatehouse" }).add("pylon", 4, 124, { name: "Company sign" });
  l.add("truck", 20, 104, { ry: 0, name: "Arriving trailer" }).add("truck", -160, 60, { ry: P, name: "Waiting trailer" }).add("truck", -154, 60, { ry: P, name: "Waiting trailer" });
  for (const x of range(-160, 160, 32)) l.add("lamp-post", x, 104.5, { ry: P / 2 }).add("lamp-post", x + 16, -91.5, { ry: P / 2 });
  for (const z of range(-50, 60, 27)) l.add("lamp-post", 163, z, { ry: P }).add("lamp-post", -163, z);
  for (const x of [-140, -96, -52, 64, 108, 152]) l.add("fence", x, 128, { p: { length: 44 } });
  l.add("fence", -14, 128, { p: { length: 30 } }).add("fence", 34, 128, { p: { length: 15 } });
  for (const x of range(-154, 154, 44)) l.add("fence", x, -110, { p: { length: 44 } });
  for (const x of [-182, 182]) for (const z of range(-88, 106, 44)) l.add("fence", x, z, { ry: P / 2, p: { length: 44 } });
  for (const x of range(-150, 150, 50)) l.add("manhole", x, 95.6, { name: "Manhole" }).add("manhole", x + 21, 102, { p: { gully: true }, name: "Gully" });
  for (const x of [-136, 136]) for (const z of range(-50, 52, 17)) l.add("manhole", x, z, { p: { gully: true }, name: "Gully" });
  // planting, in drifts rather than rows
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647), (s - 1) / 2147483646);
  const grove = (x0: number, x1: number, z0: number, z1: number, count: number) => {
    for (let i = 0; i < count; i++) l.add("tree", x0 + rnd() * (x1 - x0), z0 + rnd() * (z1 - z0), { ry: rnd() * 6, scale: 0.75 + rnd() * 0.55, p: { v: 1 + Math.floor(rnd() * 5) }, name: "Tree" });
  };
  grove(-160, -84, 106, 126, 20);
  grove(42, 165, 107, 125, 24);
  grove(-118, -78, 60, 88, 11);
  grove(-12, 2, 60, 88, 5);
  for (const [x, z, w, d, n, r] of [
    [0, -128, 380, 22, 110, 0], [-204, 10, 24, 230, 70, 0], [204, 10, 24, 230, 70, 0], [-120, 172, 190, 26, 60, 0], [170, 174, 240, 30, 74, 0],
    [-420, -60, 30, 330, 80, 0.12], [-250, -330, 340, 34, 90, -0.06], [180, -340, 420, 30, 100, 0.05], [450, -40, 34, 380, 90, -0.1],
    [-470, 330, 360, 60, 110, 0.2], [420, 330, 320, 50, 90, -0.16], [-700, -260, 260, 90, 120, 0.3], [20, -560, 560, 70, 150, 0.04], [620, -380, 300, 80, 110, -0.3], [-380, -600, 380, 90, 130, 0.1], [760, 60, 120, 420, 120, 0],
  ] as const) l.add("wood", x, z, { ry: r, p: { w, d, n }, name: "Trees" });
  for (const x of [20, 46, 72, 98]) l.add("hedge", x, 71.5, { p: { length: 18 } });
  for (const [x, z, w, h, d, r, kind] of [
    [-320, 30, 84, 11, 58, 0.1, 0], [-310, -150, 96, 8, 44, 0.04, 2], [-130, -228, 110, 12, 62, 0, 3], [50, -236, 92, 8, 54, 0.05, 1], [250, -210, 120, 14, 66, 0, 0], [330, 0, 78, 9, 96, 0, 2],
    [340, 190, 110, 12, 60, 0, 3], [130, 262, 100, 9, 52, 0, 2], [-70, 250, 110, 12, 54, 0, 0], [-290, 240, 100, 9, 56, 0, 1], [-560, -60, 130, 14, 70, 0.1, 3], [-500, -240, 90, 9, 50, 0.2, 2], [540, 150, 140, 14, 84, 0, 0],
    [-60, -430, 160, 15, 84, 0, 3], [170, -450, 90, 9, 48, 0.1, 1], [330, -430, 150, 13, 74, 0, 0], [-300, -470, 120, 10, 60, -0.1, 2], [560, -190, 120, 11, 70, 0.1, 3],
  ] as const) l.add("neighbour", x, z, { ry: r, p: { w, h, d, kind }, name: "Neighbouring building" });
}
