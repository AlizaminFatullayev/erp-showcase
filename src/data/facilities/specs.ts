import type { EquipmentInfo, Status } from "@/features/facility/types";

/**
 * Demonstration specifications, apart from entries with `real`. They describe a believable size class, not a real product:
 * no manufacturer is named and none of these figures may be quoted as a technical claim.
 */
interface Spec {
  tag: string;
  name: string;
  modelName: string;
  description: string;
  capacity: string;
  specs: [label: string, value: string][];
  processes: string[];
  /** Set for a machine shown from its maker's own published files. */
  real?: { manufacturer: string; cad: string; docs: EquipmentInfo["docs"] };
  /** Page in Tools that shows the inside of this type. */
  tools?: boolean;
}

export const specs: Record<string, Spec> = {
  "cnc-machining-centre": { tag: "VMC", name: "Vertical machining centre", modelName: "Concept VMC-850", description: "Mills housings and flanges from aluminium and steel blanks in one clamping.", capacity: "22 housings per hour", specs: [["Travel X / Y / Z", "850 / 510 / 560 mm"], ["Spindle", "12,000 rpm, 15 kW"], ["Tool places", "24"], ["Table load", "600 kg"]], processes: ["Milling", "Drilling", "Tapping"], tools: true },
  "cnc-turning-centre": { tag: "TRN", name: "CNC turning centre", modelName: "Concept TC-300", description: "Turns shafts and bearing seats from bar stock.", capacity: "34 shafts per hour", specs: [["Turning diameter", "300 mm"], ["Turning length", "620 mm"], ["Spindle", "4,000 rpm, 18 kW"], ["Turret", "12 stations"]], processes: ["Turning", "Boring", "Threading"], tools: true },
  "five-axis-machining-centre": { tag: "5AX", name: "Five-axis machining centre", modelName: "Concept 5X-600", description: "Finishes impellers and curved parts without a second fixture.", capacity: "4 impellers per hour", specs: [["Table", "600 mm"], ["Tilt", "-120 to +30 degrees"], ["Spindle", "18,000 rpm, 25 kW"], ["Tool places", "60"]], processes: ["Five-axis milling"], tools: true },
  "horizontal-machining-centre": { tag: "HMC", name: "Horizontal machining centre", modelName: "Concept HMC-500", description: "Cuts four sides of a housing while the next pallet is loaded.", capacity: "30 housings per hour", specs: [["Pallet", "2 of 500 x 500 mm"], ["Travel X / Y / Z", "730 / 730 / 800 mm"], ["Spindle", "12,000 rpm, 30 kW"]], processes: ["Milling", "Drilling"], tools: true },
  "mill-turn-centre": { tag: "MTC", name: "Mill-turn centre", modelName: "Concept MT-420", description: "Turns and mills a part completely, passing it from one spindle to the other.", capacity: "12 parts per hour", specs: [["Turning diameter", "420 mm"], ["Spindles", "2"], ["Milling head", "B axis, 20 kW"]], processes: ["Turning", "Milling"], tools: true },
  "cylindrical-grinder": { tag: "GRD", name: "Cylindrical grinder", modelName: "Concept CG-1000", description: "Brings bearing seats to final size.", capacity: "18 shafts per hour", specs: [["Grinding length", "1,000 mm"], ["Wheel", "500 mm"], ["Centre height", "180 mm"]], processes: ["Grinding"], tools: true },
  "gear-hobbing-machine": { tag: "HOB", name: "Gear hobbing machine", modelName: "Concept GH-320", description: "Cuts spur and helical gears for the geared drives.", capacity: "26 gears per hour", specs: [["Gear diameter", "320 mm"], ["Module", "up to 6"], ["Hob speed", "1,000 rpm"]], processes: ["Gear cutting"], tools: true },
  "wire-edm-machine": { tag: "EDM", name: "Wire EDM machine", modelName: "Concept WE-400", description: "Cuts hardened tooling with a thin wire and electric sparks.", capacity: "Tooling on request", specs: [["Travel X / Y", "400 / 300 mm"], ["Cutting height", "250 mm"]], processes: ["Wire erosion"], tools: true },
  "vertical-turning-lathe": { tag: "VTL", name: "Vertical turning lathe", modelName: "Concept VT-1200", description: "Turns large rings and covers lying flat on the table.", capacity: "6 rings per hour", specs: [["Turning diameter", "1,200 mm"], ["Table load", "4,000 kg"], ["Table drive", "45 kW"]], processes: ["Turning"], tools: true },
  "gantry-milling-machine": { tag: "GMM", name: "Gantry milling machine", modelName: "Concept GM-3000", description: "Machines welded frames in one piece.", capacity: "3 frames per shift", specs: [["Table", "3,000 x 1,500 mm"], ["Spindle", "8,000 rpm, 37 kW"], ["Table load", "10,000 kg"]], processes: ["Milling", "Drilling"], tools: true },
  "fibre-laser-cutter": { tag: "LAS", name: "Fibre laser cutter", modelName: "Concept FL-3015", description: "Cuts sheet steel, with a second table ready outside.", capacity: "140 m of cut per hour", specs: [["Sheet", "3,000 x 1,500 mm"], ["Laser power", "6 kW"], ["Steel", "up to 20 mm"]], processes: ["Laser cutting"], tools: true },
  "cnc-press-brake": { tag: "PBR", name: "Press brake", modelName: "Concept PB-170", description: "Bends cut sheets into brackets and covers.", capacity: "90 bends per hour", specs: [["Force", "1,700 kN"], ["Bending length", "3,100 mm"], ["Back gauge", "5 axes"]], processes: ["Bending"], tools: true },
  "hydraulic-press": { tag: "PRS", name: "Hydraulic press", modelName: "Concept HP-400", description: "Draws and straightens covers from cut blanks.", capacity: "240 strokes per hour", specs: [["Force", "4,000 kN"], ["Stroke", "700 mm"], ["Table", "1,400 x 1,200 mm"]], processes: ["Pressing"], tools: true },
  "handling-robot": { tag: "ROB", name: "Industrial robot", modelName: "Concept R6-60", description: "Six-axis arm that moves parts between belt and fixture.", capacity: "8 picks per minute", specs: [["Payload", "60 kg"], ["Reach", "2.2 m"], ["Axes", "6"]], processes: ["Handling", "Welding"], tools: true },
  "geared-motor": { tag: "DRV", name: "Geared drive on test stand", modelName: "Concept GD-40", description: "The plant's own product, open for service on the test stand.", capacity: "Service unit", specs: [["Rated power", "4 kW"], ["Output speed", "40 rpm"], ["Stages", "2"]], processes: ["Repair", "Testing"], tools: true },
  "forklift-truck": { tag: "FLT", name: "Counterbalance forklift", modelName: "Concept E-20", description: "Moves pallets between dock, rack and line.", capacity: "28 pallets per hour", specs: [["Load", "2,000 kg"], ["Lift height", "4.5 m"], ["Battery", "48 V"]], processes: ["Receiving", "Put-away", "Loading"] },
  "screw-compressor": { tag: "CMP", name: "Screw compressor", modelName: "Concept SC-90", description: "Feeds the compressed-air network of the halls.", capacity: "16 m³ of air per minute", specs: [["Motor", "90 kW"], ["Pressure", "7.5 bar"], ["Heat recovery", "Yes"]], processes: ["Compressed air"] },
  "packaging-machine": { tag: "PKG", name: "Case packing machine", modelName: "Concept CP-12", description: "Erects, fills and seals cartons.", capacity: "7 cases per minute", specs: [["Case size", "up to 620 x 500 x 440 mm"], ["Recipes", "40"]], processes: ["Packing"] },
  "conveyor-section": { tag: "CNV", name: "Belt conveyor", modelName: "Concept BC-800", description: "Carries assemblies through the line.", capacity: "12 m per minute", specs: [["Belt width", "800 mm"], ["Section", "6 m"], ["Load", "60 kg per metre"]], processes: ["Transport"] },
  "mekanika-evo": {
    tag: "EVO", name: "Mekanika EVO-S milling machine", modelName: "EVO-S V1.0", description: "A real three-axis CNC milling machine, shown from the maker's open design files. Every screw, nut and wheel can be taken off and fitted again.", capacity: "630 x 630 mm milling area",
    specs: [["Dimensions", "850 x 850 x 650 mm"], ["Weight", "37 kg"], ["Milling surface", "630 x 630 mm"], ["Travel speed", "up to 20,000 mm/min"], ["Spindle", "1.4 kW, 3,000 to 25,000 rpm"], ["Collet", "ER16, 1 to 11 mm"], ["X and Y drive", "GT2 belt, NEMA 23 motors"], ["Z drive", "T8 screw, anti-backlash nut"]],
    processes: ["Training", "Small-part milling"],
    real: { manufacturer: "Mekanika SRL", cad: "/cad/mekanika-evo", docs: [{ kind: "specification", title: "Design files and parts list", href: "https://github.com/mekanika-dev/evo" }, { kind: "manual", title: "Assembly guide by the maker", href: "https://support.mekanika.io/products/evo-cnc/assembly-guide" }, { kind: "manual", title: "Maintenance guide by the maker", href: "https://support.mekanika.io/products/evo-cnc/maintenance" }] },
  },
  "rack-section": { tag: "RCK", name: "Adjustable pallet rack", modelName: "Concept PR-27", description: "Standard rack bay used across both warehouses.", capacity: "4 pallets per level", specs: [["Bay width", "2,700 mm"], ["Beam load", "3,000 kg per pair"], ["Level pitch", "50 mm"]], processes: ["Storage"] },
};

export function equipment(model: string, no: number, status: Status = "running", utilisation?: number): { name: string; info: EquipmentInfo } {
  const s = specs[model];
  const tag = `${s.tag}-${String(no).padStart(2, "0")}`;
  return {
    name: s.name,
    info: {
      model,
      tag,
      origin: s.real ? "manufacturer" : "concept",
      ...(s.real ? { cad: s.real.cad } : {}),
      manufacturer: s.real?.manufacturer ?? "None. Concept model",
      modelName: s.modelName,
      description: s.description,
      specs: s.specs.map(([label, value]) => ({ label, value })),
      capacity: s.capacity,
      status,
      utilisation: status === "running" ? utilisation : status === "setup" ? Math.round((utilisation ?? 60) * 0.5) : 0,
      processes: s.processes,
      docs: s.real ? s.real.docs : s.tools ? [{ kind: "link", title: `How this type works inside`, href: `/tools/${model}` }] : [],
    },
  };
}
