import type { Bookmark, Facility, Figure, Presentation, Scenario, SceneObject, Zone } from "@/features/facility/types";
import { victusObjects } from "./victus-objects";

/**
 * Demonstration facility: a fictional maker of geared drives. The site name follows the
 * website's working name. Every figure here is invented for the demonstration and marked so.
 */
const objects = victusObjects();

/** Storage places are counted from the racks that actually stand in the hall. */
const places = (zone: string) => {
  let total = 0, used = 0;
  for (const o of objects) {
    if (o.zone !== zone || o.asset !== "pallet-rack") continue;
    const p = o.params as { bays: number; levels: number; double: boolean; fill: number };
    const n = p.bays * 2 * p.levels * (p.double ? 2 : 1);
    total += n;
    used += Math.round(n * p.fill);
  }
  return { total, used };
};
const machines = (zone: string) => objects.filter((o): o is SceneObject & { equipment: NonNullable<SceneObject["equipment"]> } => o.zone === zone && !!o.equipment);
const utilisation = (zone: string) => {
  const list = machines(zone);
  return Math.round(list.reduce((s, o) => s + (o.equipment.utilisation ?? 0), 0) / Math.max(1, list.length));
};
const running = (zone: string) => machines(zone).filter((o) => o.equipment.status === "running").length;

const demo = (id: string, label: string, value: number, unit?: string, max?: number, note?: string): Figure => ({ id, label, value, unit, max, note, source: "demo" });
const rawPlaces = places("raw");
const finPlaces = places("finished");

/* Output follows from the plan: 480 drives a day, 20 shipments of 24. OEE is availability x performance x quality. */
const oee = Math.round(0.89 * 0.94 * 0.987 * 1000) / 10;

const zones: Zone[] = [
  { id: "raw", code: "Z01", name: "Raw material warehouse", building: "raw-hall", area: [-119, -47, -73, 47], height: 15, pin: 17, view: "raw", summary: "Steel, castings and bought-in parts arrive here and wait for release.", detail: "Six docks on the west side feed a receiving strip. Pallet goods stand north of the main aisle; bars, coils and sheets stand south of it, close to cutting and turning.", facts: [{ label: "Floor area", value: "4,600 m²" }, { label: "Docks", value: "6" }, { label: "Clear height", value: "13 m" }], figures: [demo("raw.fill", "Pallet places in use", rawPlaces.used, "places", rawPlaces.total), demo("raw.cover", "Stock cover", 11, "days", 30), demo("raw.receipts", "Receipts today", 14, "trucks", 20)], docs: [{ kind: "link", title: "Rack map and stock by location", href: "/showcase/warehouse" }] },
  { id: "cnc", code: "Z02", name: "CNC machining", building: "production", area: [-71, -47, -14, -4], height: 9, pin: 12, view: "cnc", summary: "Four rows of machining centres, lathes, grinders and gear cutters.", detail: "Housings are milled in the north rows, shafts turned opposite them. Gears and ground parts come from the south row. Driverless vehicles run in the lane between.", facts: [{ label: "Machines", value: String(machines("cnc").length) }, { label: "Running now", value: String(running("cnc")) }, { label: "Shifts", value: "3" }], figures: [demo("cnc.use", "Machine utilisation", utilisation("cnc"), "%", 100), demo("cnc.orders", "Orders in work", 9, "orders", 14), demo("cnc.scrap", "Scrap rate", 1.1, "%", 5)], docs: [{ kind: "link", title: "All machine types, opened up", href: "/tools" }] },
  { id: "fabrication", code: "Z03", name: "Metal fabrication", building: "production", area: [-71, 5, -14, 47], height: 11, pin: 13, view: "fabrication", summary: "Laser cutting, bending, pressing and robot welding under one crane.", detail: "Sheets enter from the raw material hall, pass the lasers and press brakes, and leave the welding cells as frames and covers. Large frames are milled in one piece on the gantry machine.", facts: [{ label: "Machines", value: String(machines("fabrication").length) }, { label: "Crane", value: "10 t" }, { label: "Welding cells", value: "4" }], figures: [demo("fab.use", "Machine utilisation", utilisation("fabrication"), "%", 100), demo("fab.sheets", "Sheets cut today", 86, "sheets", 120)], docs: [{ kind: "link", title: "Inside a fibre laser cutter", href: "/tools/fibre-laser-cutter" }] },
  { id: "assembly", code: "Z04", name: "Assembly", building: "production", area: [-11, -47, 47, -27], height: 8, pin: 11, view: "assembly", summary: "Four cells build gear sets and motors by hand.", detail: "Each cell has six stations with tools on rails. Parts come in kits, so nobody searches for a screw, and every tightening is recorded against the serial number.", facts: [{ label: "Cells", value: "4" }, { label: "Stations", value: "24" }, { label: "People per shift", value: "20" }], figures: [demo("asm.out", "Units assembled today", 312, "units", 480), demo("asm.first", "First-time right", 98.2, "%", 100)], docs: [] },
  { id: "line", code: "Z05", name: "Production line", building: "production", area: [-11, -26, 47, -4], height: 8, pin: 11, view: "line", summary: "Two mixed lines join housings, gear sets and motors.", detail: "Robots place the heavy parts, people do the fine work. A control gallery above the kitting area watches both lines.", facts: [{ label: "Lines", value: "2" }, { label: "Robots", value: String(machines("line").filter((o) => o.asset === "handling-robot").length) }, { label: "Cycle time", value: "108 s" }], figures: [demo("line.oee", "Equipment effectiveness", oee, "%", 100, "Availability 89% x performance 94% x quality 98.7%"), demo("line.out", "Units today", 318, "units", 480), demo("line.rate", "Current rate", 33, "units/h", 40)], docs: [{ kind: "link", title: "Inside a handling robot", href: "/tools/handling-robot" }] },
  { id: "quality", code: "Z06", name: "Quality laboratory", building: "production", area: [-10, 23, 14, 46], height: 4, pin: 8, view: "quality", summary: "An enclosed, climate-controlled room for measuring and release.", detail: "Two coordinate measuring machines check first parts and samples. Nothing moves to packaging before the release is recorded.", facts: [{ label: "Room temperature", value: "20 °C ± 0.5" }, { label: "Measuring machines", value: "2" }, { label: "Floor area", value: "550 m²" }], figures: [demo("qc.pass", "Released at first inspection", 98.7, "%", 100), demo("qc.open", "Inspections waiting", 3, "lots", 12)], docs: [{ kind: "link", title: "Inspection evidence, sample report", href: "/showcase/quality" }] },
  { id: "packaging", code: "Z07", name: "Packaging", building: "production", area: [18, 5, 47, 47], height: 8, pin: 11, view: "packaging", summary: "Three lines pack, close and palletise finished drives.", detail: "Machines erect the cartons and lower the drives in. Robots stack the cases, and wrapped pallets leave through the east gate.", facts: [{ label: "Lines", value: "3" }, { label: "Palletising robots", value: "3" }], figures: [demo("pkg.cases", "Cases packed today", 296, "cases", 480), demo("pkg.use", "Line utilisation", utilisation("packaging"), "%", 100)], docs: [] },
  { id: "finished", code: "Z08", name: "Finished goods warehouse", building: "high-bay", area: [49, -47, 95, 47], height: 21, pin: 24, view: "finished", summary: "A high-bay store with automatic cranes in every aisle.", detail: "Seven double rows, nine levels high. Cranes store and fetch pallets without people in the aisles, and the system keeps each batch traceable.", facts: [{ label: "Levels", value: "9" }, { label: "Stacker cranes", value: "12" }, { label: "Building height", value: "22 m" }], figures: [demo("fin.fill", "Pallet places in use", finPlaces.used, "places", finPlaces.total), demo("fin.moves", "Pallet moves per hour", 164, "moves", 220)], docs: [{ kind: "link", title: "Rack map and stock by location", href: "/showcase/warehouse" }] },
  { id: "shipping", code: "Z09", name: "Shipping and logistics", building: "dispatch", area: [97, -47, 119, 47], height: 8, pin: 12, view: "shipping", summary: "Ten docks, each with its own loading lane.", detail: "Orders are staged in the sequence of the route, so the first stop is loaded last.", facts: [{ label: "Docks", value: "10" }, { label: "Lanes", value: "10" }], figures: [demo("shp.today", "Shipments today", 13, "trucks", 20), demo("shp.time", "On-time dispatch", 97.5, "%", 100)], docs: [] },
  { id: "maintenance", code: "Z10", name: "Maintenance", building: "service", area: [-71, -71, -37, -49], height: 7, pin: 11, view: "maintenance", summary: "Workshop, spare parts and the test stand for geared drives.", detail: "Planned work is done here so the lines keep running. Spare parts carry the number of the machine they belong to.", facts: [{ label: "Spare part places", value: "1,150" }, { label: "Floor area", value: "860 m²" }], figures: [demo("mnt.plan", "Planned work share", 84, "%", 100), demo("mnt.open", "Open work orders", 7, "orders", 20)], docs: [{ kind: "link", title: "Inside a geared motor", href: "/tools/geared-motor" }] },
  { id: "utilities", code: "Z11", name: "Technical utilities", building: "energy", area: [-35, -71, 23, -49], height: 7, pin: 11, view: "utilities", summary: "Compressed air, cooling, heat and electricity for the whole site.", detail: "Three compressors, two chillers and two boilers feed the halls through the pipe bridge. Transformers and cooling towers stand outside to the north.", facts: [{ label: "Compressors", value: "3" }, { label: "Chillers", value: "2" }, { label: "Transformers", value: "3" }], figures: [demo("utl.load", "Electrical load", 2.4, "MW", 4), demo("utl.air", "Network pressure", 7.4, "bar", 8)], docs: [] },
  { id: "administration", code: "Z12", name: "Administration", building: "offices", area: [-65, 62, -15, 82], height: 16, pin: 20, view: "administration", summary: "Reception, offices, engineering and the board room on four floors.", detail: "A glazed bridge links the first floor with the production hall, so engineers reach the machines in two minutes.", facts: [{ label: "Floors", value: "4" }, { label: "Workplaces", value: "64" }], figures: [demo("adm.orders", "Open customer orders", 42, "orders", 60)], docs: [{ kind: "company", title: "About the company", href: "/company" }] },
];

const open = { hidden: ["roof" as const, "services" as const], exploded: false, cut: null, building: null, floor: null };
const shut = { hidden: [], exploded: false, cut: null, building: null, floor: null };

const bookmarks: Bookmark[] = [
  { id: "overview", name: "Architectural overview", position: [212, 42, 176], target: [22, 0, 2], lens: 29, section: shut },
  { id: "approach", name: "Exterior approach", position: [-104, 2.1, 100.5], target: [-30, 8.6, 74], lens: 32, section: shut },
  { id: "entrance", name: "Entrance", position: [-12, 1.9, 104], target: [-44, 7.4, 78], lens: 42, section: shut, zone: "administration" },
  { id: "main-hall", name: "Main production hall", position: [-70.6, 4.3, -19], target: [-20, 2.4, -22.4], lens: 42, section: shut },
  { id: "open-plan", name: "Plant with the roof open", position: [148, 96, 128], target: [-6, -6, -4], lens: 34, section: open },
  { id: "cross-section", name: "Long section", position: [50, 4.4, 62], target: [30, 9.6, -4], lens: 44, section: { ...shut, cut: { axis: "z", at: -4 } } },
  { id: "raw", name: "Raw material warehouse", position: [-116, 3.4, 20], target: [-92, 5, -12], section: shut, zone: "raw" },
  { id: "cnc", name: "CNC machining", position: [-13.5, 1.9, -21.6], target: [-60, 2.1, -27.4], lens: 38, section: shut, zone: "cnc" },
  { id: "close-up", name: "Machinery close-up", position: [-20.2, 1.65, -24.5], target: [-26.6, 1.5, -28.6], lens: 40, section: shut, zone: "cnc" },
  { id: "detail", name: "Technical detail", position: [0.4, 1.9, -15.6], target: [3.4, 1.35, -19.2], lens: 30, section: shut, zone: "line" },
  { id: "fabrication", name: "Metal fabrication", position: [-69.5, 4.4, 20.4], target: [-42, 1.6, 15.5], section: shut, zone: "fabrication" },
  { id: "assembly", name: "Assembly cells", position: [-12.5, 3.1, -31.5], target: [14, 1.3, -41], section: shut, zone: "assembly" },
  { id: "line", name: "Production line", position: [-12, 4, -9], target: [30, 1.3, -22], lens: 38, section: shut, zone: "line" },
  { id: "quality", name: "Quality laboratory", position: [7.4, 1.9, 46.4], target: [-4, 1.4, 36], section: shut, zone: "quality" },
  { id: "packaging", name: "Packaging lines", position: [17.5, 4.2, 34], target: [34, 1.5, 17], section: shut, zone: "packaging" },
  { id: "finished", name: "Warehouse interior", position: [93.6, 3, 3], target: [62, 8, -9], section: shut, zone: "finished" },
  { id: "shipping", name: "Loading dock", position: [99.6, 2.8, 45.6], target: [112, 1.4, 16], section: shut, zone: "shipping" },
  { id: "dock-yard", name: "Dispatch yard", position: [150, 2.4, 64], target: [125, 5, 8], lens: 34, section: shut, zone: "shipping" },
  { id: "maintenance", name: "Workshop", position: [-38.5, 3, -50], target: [-60, 1.4, -62], section: shut, zone: "maintenance" },
  { id: "utilities", name: "Utility hall", position: [12, 2.8, -51], target: [-12, 1.6, -66], section: shut, zone: "utilities" },
  { id: "administration", name: "Office building", position: [14, 9, 128], target: [-40, 7, 72], section: shut, zone: "administration" },
  { id: "structure", name: "Structural layers", position: [240, 104, 236], target: [-4, 30, 0], lens: 34, section: { ...shut, exploded: true } },
];

const presentations: Presentation[] = [
  {
    id: "company",
    name: "Company presentation",
    steps: [
      { id: "welcome", title: "Welcome", text: "One site, one flow: steel arrives in the west, finished drives leave in the east.", view: "overview", seconds: 12, transition: "glide", orbit: true },
      { id: "facility", title: "The facility", text: "Seven connected buildings. With the roof open, every department is in view.", view: "open-plan", seconds: 12, transition: "glide", figures: ["site.area", "site.people"] },
      { id: "capacity", title: "Production capacity", text: "Two lines are planned for 480 geared drives a day.", view: "main-hall", seconds: 12, transition: "glide", figures: ["line.out", "line.oee", "line.rate"] },
      { id: "materials", title: "Raw material warehouse", text: "Material is registered at the dock and stored next to the machines that need it.", view: "raw", zone: "raw", seconds: 12, transition: "glide", figures: ["raw.fill", "raw.cover"] },
      { id: "operations", title: "Manufacturing operations", text: "Sheets are cut, bent and welded in one hall, without transport between sites.", view: "fabrication", zone: "fabrication", seconds: 12, transition: "glide", figures: ["fab.use", "fab.sheets"] },
      { id: "cnc", title: "CNC department", text: "Thirty-two machines mill housings, turn shafts and cut gears.", view: "cnc", zone: "cnc", seconds: 12, transition: "glide", figures: ["cnc.use", "cnc.scrap"] },
      { id: "assembly", title: "Assembly process", text: "Kits arrive complete, and every tightening is recorded with the serial number.", view: "assembly", zone: "assembly", seconds: 12, transition: "glide", figures: ["asm.out", "asm.first"] },
      { id: "quality", title: "Quality control", text: "First parts and samples are measured here before anything is packed.", view: "quality", zone: "quality", seconds: 12, transition: "glide", figures: ["qc.pass"] },
      { id: "warehouse", title: "Finished goods warehouse", text: "Automatic cranes keep every batch traceable on nine levels.", view: "finished", zone: "finished", seconds: 12, transition: "glide", figures: ["fin.fill", "fin.moves"] },
      { id: "logistics", title: "Logistics and shipping", text: "Ten docks load in route order, so the first stop is loaded last.", view: "dock-yard", zone: "shipping", seconds: 12, transition: "glide", figures: ["shp.today", "shp.time"] },
      { id: "summary", title: "Summary", text: "From bar stock to shipped drive under one roof. Choose any area to look closer.", view: "overview", seconds: 14, transition: "glide", figures: ["site.area", "line.out", "shp.time"], orbit: true },
    ],
  },
];

const scenario: Scenario = {
  id: "drive-order",
  name: "One order, from steel to truck",
  order: "PO-2406",
  product: "Geared drive GD-40",
  quantity: 24,
  stages: [
    { id: "arrival", name: "Raw material arrives", text: "A truck backs onto dock 2 and the first pallet of castings is unloaded.", seconds: 10, zone: "raw", location: "Dock 2, west yard", operation: "Unload", quality: "Not inspected", finished: "0 of 24", view: "sim.arrival" },
    { id: "register", name: "Material is registered", text: "The pallet is scanned at the registration point and gets a batch number.", seconds: 7, zone: "raw", location: "Registration point", operation: "Goods receipt", quality: "Not inspected", finished: "0 of 24", view: "sim.register" },
    { id: "transfer", name: "Transfer to production", text: "A driverless vehicle takes the pallet down the main aisle to the machining rows.", seconds: 12, zone: "cnc", location: "Main aisle", operation: "Internal transport", quality: "Not inspected", finished: "0 of 24", view: "sim.transfer" },
    { id: "machining", name: "CNC machining", text: "Housings are milled and drilled, 24 pieces in one batch.", seconds: 11, zone: "cnc", location: "Machine row 3", operation: "Milling and drilling", quality: "Not inspected", finished: "0 of 24", view: "sim.machining" },
    { id: "assembly", name: "Parts move to assembly", text: "Machined housings meet gear sets and motors on the line.", seconds: 12, zone: "line", location: "Production line 1", operation: "Assembly", quality: "Not inspected", finished: "24 assembled", view: "sim.assembly" },
    { id: "inspection", name: "Quality inspection", text: "A sample is measured and the lot is released.", seconds: 10, zone: "quality", location: "Quality laboratory", operation: "Final inspection", quality: "In inspection", finished: "24 assembled", view: "sim.inspection" },
    { id: "packing", name: "Packaging", text: "Drives are packed in cartons and stacked on one pallet.", seconds: 10, zone: "packaging", location: "Packaging line 3", operation: "Packing and palletising", quality: "Released", finished: "24 of 24", view: "sim.packing" },
    { id: "storage", name: "Into the warehouse", text: "The wrapped pallet is booked into the finished goods store.", seconds: 10, zone: "finished", location: "High-bay transfer point", operation: "Put-away", quality: "Released", finished: "24 of 24", view: "sim.storage" },
    { id: "shipping", name: "Shipping", text: "The pallet is loaded at dock 6 and the truck leaves the yard.", seconds: 13, zone: "shipping", location: "Dock 6, east yard", operation: "Loading", quality: "Released", finished: "24 shipped", view: "sim.shipping" },
  ],
  moves: [
    { actor: "truck-in", stage: "arrival", from: 0, to: 0.55, path: [[-158, -1.15, -40], [-150, -1.15, -34], [-120.9, -1.15, -34]], reverse: true },
    { actor: "forklift-in", stage: "arrival", from: 0.58, to: 0.98, path: [[-122.5, 0, -34], [-116, 0, -34], [-115.5, 0, -14]] },
    { actor: "forklift-in", stage: "register", from: 0, to: 0.45, path: [[-115.5, 0, -14], [-115, 0, -3], [-110.5, 0, 0]] },
    { actor: "forklift-in", stage: "register", from: 0.6, to: 0.85, path: [[-110.5, 0, 0], [-113.5, 0, 0]], reverse: true },
    { actor: "agv", stage: "register", from: 0.55, to: 0.95, path: [[-98, 0, -1.3], [-108, 0, -0.2]], reverse: true },
    { actor: "agv", stage: "transfer", from: 0.04, to: 0.96, path: [[-108, 0, -0.2], [-100, 0, -1.4], [-12.4, 0, -1.4], [-12, 0, -4], [-12, 0, -20], [-14, 0, -20.6], [-22, 0, -21.6]] },
    { actor: "agv", stage: "assembly", from: 0.02, to: 0.4, path: [[-22, 0, -21.6], [-14, 0, -20.6], [-12.2, 0, -19], [-11.8, 0, -16], [-8, 0, -14.8], [-7, 0, -14.8]] },
    // On the belts the goods travel by themselves.
    { actor: "load", stage: "assembly", from: 0.42, to: 1, path: [[-9, 0.87, -20], [43, 0.87, -20]] },
    { actor: "load", stage: "packing", from: 0.32, to: 0.9, path: [[18.4, 0.87, 27.5], [37, 0.87, 27.5]] },
    { actor: "agv", stage: "inspection", from: 0, to: 0.48, path: [[42, 0, -14.8], [46, 0, -12], [46, 0, -3], [44, 0, 1.4], [18, 0, 1.4], [16, 0, 4], [16, 0, 28], [14, 0, 30], [9, 0, 30]] },
    { actor: "agv", stage: "packing", from: 0, to: 0.3, path: [[9, 0, 30], [14.5, 0, 30], [17, 0, 28.6], [17.4, 0, 27.5]] },
    { actor: "forklift-out", stage: "storage", from: 0, to: 0.18, path: [[45, 0, 32], [43.5, 0, 30], [43, 0, 27.5]] },
    { actor: "forklift-out", stage: "storage", from: 0.24, to: 0.9, path: [[43, 0, 27.5], [45, 0, 22], [45, 0, 6], [48, 0, 1.4], [60, 0, 1.2], [93, 0, 1.2]] },
    { actor: "forklift-out", stage: "shipping", from: 0, to: 0.5, path: [[93, 0, 1.2], [98, 0, 1.2], [100.5, 0, 0], [101, 0, -4], [104, 0, -6], [122.5, 0, -6]] },
    { actor: "forklift-out", stage: "shipping", from: 0.56, to: 0.72, path: [[122.5, 0, -6], [108, 0, -6]], reverse: true },
    { actor: "truck-out", stage: "shipping", from: 0.74, to: 1, path: [[120.9, -1.15, -6], [146, -1.15, -6], [158, -1.15, 2], [168, -1.15, 30], [170, -1.15, 80]] },
  ],
  load: [
    { stage: "arrival", at: 0, on: [-122.5, 0, -34], form: "blanks" },
    { stage: "arrival", at: 0.58, on: "forklift-in", form: "blanks" },
    { stage: "register", at: 0.5, on: [-108.9, 0.34, 0], form: "blanks" },
    { stage: "register", at: 0.95, on: "agv", form: "blanks" },
    { stage: "machining", at: 0, on: [-22, 0.34, -21.6], form: "blanks" },
    { stage: "machining", at: 0.55, on: [-22, 0.34, -21.6], form: "parts" },
    { stage: "assembly", at: 0, on: "agv", form: "parts" },
    { stage: "assembly", at: 0.42, on: "load", form: "assemblies" },
    { stage: "inspection", at: 0, on: "agv", form: "assemblies" },
    { stage: "packing", at: 0.32, on: "load", form: "cartons" },
    { stage: "packing", at: 0.9, on: [44.5, 0, 27.5], form: "wrapped" },
    { stage: "storage", at: 0.2, on: "forklift-out", form: "wrapped" },
    { stage: "shipping", at: 0.53, on: "truck-out", form: "wrapped" },
  ],
  views: [
    { id: "sim.arrival", name: "Arrival", position: [-150, 12, -8], target: [-120, 1, -32], section: shut },
    { id: "sim.register", name: "Registration", position: [-119, 5.4, 9], target: [-109, 0.8, -3], section: shut },
    { id: "sim.transfer", name: "Transfer", position: [-74, 6.5, 4.4], target: [-52, 1, -3], section: shut },
    { id: "sim.machining", name: "Machining", position: [-15, 4.6, -15], target: [-25, 1.3, -25], section: shut },
    { id: "sim.assembly", name: "Line", position: [-10.5, 5.2, -13], target: [8, 1.1, -20], section: shut },
    { id: "sim.inspection", name: "Inspection", position: [18, 7, 22], target: [3, 0.9, 35], section: shut },
    { id: "sim.packing", name: "Packing", position: [17.5, 5.4, 35], target: [31, 1.2, 27], section: shut },
    { id: "sim.storage", name: "Storage", position: [50, 6.5, 4.6], target: [72, 3, -2], section: shut },
    { id: "sim.shipping", name: "Shipping", position: [158, 11, 24], target: [123, 1, -6], section: shut },
  ],
  route: [[-122, 0, -34], [-115.6, 0, -34], [-115.4, 0, -4], [-110, 0, -0.4], [-100, 0, -1.4], [-12.4, 0, -1.4], [-12, 0, -4], [-12, 0, -14], [-8, 0, -14.8], [42, 0, -14.8], [46, 0, -12], [46, 0, -3], [44, 0, 1.4], [18, 0, 1.4], [16, 0, 4], [16, 0, 27], [18, 0, 30.2], [42, 0, 30.2], [45, 0, 27], [45, 0, 6], [48, 0, 1.4], [98, 0, 1.2], [101, 0, -3], [104, 0, -6], [122, 0, -6]],
};

export const victusWorks: Facility = {
  schema: 1,
  id: "victus-works",
  company: "VICTUS",
  name: "Demonstration works",
  location: "Fictional site",
  isDemo: true,
  summary: "A fictional plant for geared drives, built to show how a real facility can be presented.",
  home: "overview",
  light: "/models/facility/victus",
  buildings: [
    { id: "raw-hall", name: "Raw material hall", kind: "hall", box: [-120, -48, -72, 48], height: 16, bay: [8, 24], roof: { skylights: true, units: 2 }, walls: { w: { openings: [14, 22, 30, 66, 74, 82].map((at) => ({ kind: "dock" as const, at, w: 3.2, h: 3.4, closed: at === 30 || at === 74 })), ribbon: 1.8 }, n: { ribbon: 1.8, openings: [{ kind: "door", at: 6, w: 1.2, h: 2.2 }] }, s: { ribbon: 1.8, openings: [{ kind: "gate", at: 30, w: 5, h: 5, closed: true }, { kind: "door", at: 42, w: 1.2, h: 2.2 }] }, e: { inner: true, openings: [{ kind: "gate", at: 48, w: 7, h: 6 }, { kind: "gate", at: 68.5, w: 5, h: 5 }] } } },
    { id: "production", name: "Production hall", kind: "hall", box: [-72, -48, 48, 48], height: 14, bay: [12, 24], roof: { skylights: true, units: 7 }, cranes: [{ id: "crane-1", at: [-43, 35.5], length: 54, span: 22, y: 9, load: "10 t" }], walls: { n: { ribbon: 1.6, openings: [{ kind: "gate", at: 20, w: 4, h: 4, closed: true }, { kind: "gate", at: 60, w: 4, h: 4, closed: true }] }, s: { ribbon: 2.4, openings: [{ kind: "void", at: 32, w: 3.2, h: 3, y: 4 }, { kind: "door", at: 62, w: 1.2, h: 2.2 }, { kind: "gate", at: 84, w: 5, h: 5, closed: true }, { kind: "door", at: 110, w: 1.2, h: 2.2 }] } } },
    { id: "high-bay", name: "High-bay warehouse", kind: "hall", box: [48, -48, 96, 48], height: 22, bay: [12, 24], roof: { solar: true, units: 0 }, walls: { w: { inner: true, openings: [{ kind: "gate", at: 48, w: 7, h: 6 }, { kind: "gate", at: 80, w: 4, h: 4.5, closed: true }] }, n: {}, s: { openings: [{ kind: "door", at: 6, w: 1.2, h: 2.2 }] }, e: { inner: true, openings: [{ kind: "gate", at: 18, w: 5, h: 5, closed: true }, { kind: "gate", at: 48, w: 7, h: 6 }, { kind: "gate", at: 78, w: 5, h: 5, closed: true }] } } },
    { id: "dispatch", name: "Dispatch hall", kind: "hall", box: [96, -48, 120, 48], height: 9.5, bay: [12, 24], roof: { units: 2 }, walls: { n: { ribbon: 1.2 }, s: { ribbon: 1.2, openings: [{ kind: "door", at: 6, w: 1.2, h: 2.2 }] }, e: { openings: [10, 18, 26, 34, 42, 50, 58, 66, 74, 82].map((at) => ({ kind: "dock" as const, at, w: 3.2, h: 3.4, closed: at === 26 || at === 66 })), ribbon: 1.2 } } },
    { id: "service", name: "Maintenance workshop", kind: "hall", box: [-72, -72, -36, -48], height: 9, bay: [9, 24], roof: { skylights: true, units: 1 }, walls: { n: { ribbon: 1.4 }, w: { ribbon: 1.4, openings: [{ kind: "gate", at: 12, w: 4.4, h: 4.4, closed: true }] } } },
    { id: "energy", name: "Utility hall", kind: "hall", box: [-36, -72, 24, -48], height: 9, bay: [10, 24], roof: { units: 4 }, walls: { n: { openings: [{ kind: "gate", at: 10, w: 4, h: 4, closed: true }, { kind: "gate", at: 40, w: 4, h: 4, closed: true }] }, w: { inner: true, openings: [{ kind: "door", at: 12, w: 1.2, h: 2.2 }] }, e: { ribbon: 1.4 } } },
    {
      id: "offices", name: "Administration building", kind: "office", box: [-65, 62, -15, 82], height: 16, bay: [8, 10], roof: {}, walls: {},
      floors: [
        { id: "o-0", name: "Ground floor", y: 0, height: 4, summary: "Reception, visitor rooms and the product display." },
        { id: "o-1", name: "First floor", y: 4, height: 4, summary: "Sales, purchasing and finance. The bridge to production starts here." },
        { id: "o-2", name: "Second floor", y: 8, height: 4, summary: "Engineering, work planning and the server room." },
        { id: "o-3", name: "Third floor", y: 12, height: 4, summary: "Board room and project rooms." },
      ],
    },
  ],
  zones,
  objects,
  traffic: [
    { id: "agv-loop-1", asset: "agv", params: { load: "p-blanks" }, speed: 1.3, phase: 0.1, path: [[-100, 0, 1.6], [-13.4, 0, 1.6], [-10.6, 0, 1.6], [44, 0, 1.6], [45, 0, 0], [44, 0, -1.6], [-100, 0, -1.6], [-101, 0, 0]] },
    { id: "agv-loop-2", asset: "agv", params: { load: "p-cartons" }, speed: 1.3, phase: 0.62, path: [[-100, 0, 1.6], [44, 0, 1.6], [45, 0, 0], [44, 0, -1.6], [-100, 0, -1.6], [-101, 0, 0]] },
    { id: "agv-loop-3", asset: "agv", params: { load: "p-totes" }, speed: 1.1, phase: 0.3, path: [[-68, 0, -20], [-17, 0, -20], [-16, 0, -20.6], [-17, 0, -21.3], [-68, 0, -21.3], [-69, 0, -20.6]] },
    { id: "agv-loop-4", asset: "agv", params: { load: "p-wrapped" }, speed: 1.3, phase: 0.5, path: [[52, 0, 1.6], [98, 0, 1.6], [100, 0, 3], [100.2, 0, 38], [101, 0, 39], [101.6, 0, 38], [101.6, 0, -1], [99, 0, -1.6], [52, 0, -1.6], [51, 0, 0]] },
    { id: "lift-loop-1", asset: "forklift-loaded", speed: 2, phase: 0.2, path: [[-102.6, 0, -40], [-102.6, 0, 40], [-103.6, 0, 41], [-104.4, 0, 40], [-104.4, 0, 12], [-103.8, 0, -12], [-104.2, 0, -40], [-103.4, 0, -41]] },
    { id: "lift-loop-2", asset: "forklift-loaded", speed: 1.8, phase: 0.7, path: [[-68, 0, 19.7], [-17, 0, 19.7], [-16, 0, 20.5], [-17, 0, 21.3], [-68, 0, 21.3], [-69, 0, 20.5]] },
  ],
  hotspots: [
    { id: "hs-dock", title: "Receiving docks", text: "Each dock has a leveller and a light that tells the driver when to pull away.", at: [-119, 4.6, -18], zone: "raw" },
    { id: "hs-gallery", title: "Control gallery", text: "Planners see both lines and the order board from here.", at: [2, 7.4, 12], zone: "line" },
    { id: "hs-crane", title: "Travelling crane", text: "Lifts frames of up to ten tonnes between press, welding and milling.", at: [-52, 10.6, 38], zone: "fabrication" },
    { id: "hs-bridge", title: "Link bridge", text: "Covered way from the offices into the production hall.", at: [-40, 8, 55], zone: "administration" },
    { id: "hs-solar", title: "Solar roof", text: "Panels cover the roof of the high-bay warehouse.", at: [72, 24, 20], zone: "finished" },
  ],
  bookmarks,
  presentations,
  scenario,
  figures: [demo("site.area", "Floor area under roof", 29300, "m²"), demo("site.people", "People on site", 260, "people"), demo("site.orders", "Production orders in work", 23, "orders", 40)],
  connections: [
    { id: "erp", name: "ERP system", source: "demo", feeds: ["Orders", "Stock", "Shipments"], state: "not connected" },
    { id: "mes", name: "Machine data", source: "demo", feeds: ["Status", "Utilisation"], state: "not connected" },
    { id: "run", name: "Production run", source: "simulated", feeds: ["Stage", "Material position", "Inspection state"], state: "connected" },
  ],
  docs: [{ kind: "company", title: "Company", href: "/company" }, { kind: "link", title: "ERP modules for each department", href: "/solutions" }, { kind: "specification", title: "Plant showcase for buyers", href: "/showcase" }],
};
