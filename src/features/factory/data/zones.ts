import type { CameraView, ModuleSlug, PartConfig, Vec3, ZoneConfig, ZoneId } from "../types";

type Def = Omit<ZoneConfig, "order" | "marker" | "focus" | "inspect" | "parts" | "route"> & {
  marker?: Vec3;
  focus?: Partial<ZoneConfig["focus"]>;
  inspect?: Partial<ZoneConfig["inspect"]>;
  parts: [id: string, module: ModuleSlug][];
};

const rad = Math.PI / 180;

/** Projected half-extents of a box footprint seen from the given angles. */
function frame(target: Vec3, azimuth: number, elevation: number, [w, d]: [number, number], h: number, slack = 1): CameraView {
  const c = Math.cos(azimuth * rad);
  const s = Math.sin(azimuth * rad);
  const e = elevation * rad;
  return {
    target,
    azimuth,
    elevation,
    extent: [((w * c + d * s) / 2) * slack, (((d * c + w * s) * Math.sin(e) + h * Math.cos(e)) / 2) * slack],
  };
}

/**
 * The single source of truth for the factory layout. To add a zone: add an entry
 * here, its words in content/<locale>/factory.ts, and its geometry in scenes/registry.ts.
 * Units are metres; +x is right along the flow of goods, +z is towards the viewer.
 */
const defs: Def[] = [
  {
    id: "factory.raw_materials",
    slug: "warehouse",
    position: [-27, 0, -14],
    size: [17, 15],
    hitHeight: 5.5,
    modules: ["inventory", "supply-chain", "procurement"],
    inspect: { azimuth: 24, elevation: 32 },
    parts: [
      ["racks", "inventory"],
      ["pallets", "inventory"],
      ["incoming", "procurement"],
      ["scan-point", "inventory"],
      ["bins", "inventory"],
      ["transfer", "inventory"],
      ["finished-lane", "supply-chain"],
    ],
  },
  {
    id: "factory.receiving",
    slug: "receiving",
    position: [-27, 0, 8.5],
    size: [17, 24],
    hitHeight: 2.6,
    modules: ["procurement", "quality", "inventory"],
    parts: [
      ["dock", "procurement"],
      ["unloading", "procurement"],
      ["scale", "inventory"],
      ["inspection", "quality"],
      ["quarantine", "quality"],
    ],
  },
  {
    id: "factory.production_line_a",
    slug: "production-line-a",
    position: [-4, 0, -4],
    size: [24, 7],
    hitHeight: 2.8,
    modules: ["manufacturing", "maintenance", "human-resources"],
    explodable: true,
    exploded: frame([-0.5, 2.8, -5.0], 16, 20, [24, 7], 7),
    parts: [
      ["infeed", "manufacturing"],
      ["press", "manufacturing"],
      ["robot", "manufacturing"],
      ["cnc", "manufacturing"],
      ["lathe", "manufacturing"],
      ["terminal", "manufacturing"],
      ["scrap", "manufacturing"],
    ],
  },
  {
    id: "factory.production_line_b",
    slug: "production-line-b",
    position: [-4, 0, 4.5],
    size: [24, 7],
    hitHeight: 2.4,
    modules: ["manufacturing", "quality", "finance"],
    parts: [
      ["mixer", "manufacturing"],
      ["dosing", "inventory"],
      ["oven", "manufacturing"],
      ["checkweigher", "quality"],
      ["buffer", "manufacturing"],
    ],
  },
  {
    id: "factory.assembly",
    slug: "assembly",
    position: [14.5, 0, 0.5],
    size: [10, 15],
    hitHeight: 2.4,
    modules: ["manufacturing", "human-resources", "inventory"],
    parts: [
      ["stations", "manufacturing"],
      ["kitting", "inventory"],
      ["robot-cell", "manufacturing"],
      ["gantry", "manufacturing"],
      ["shift-board", "human-resources"],
    ],
  },
  {
    id: "factory.quality_control",
    slug: "quality-control",
    position: [11, 0, 16],
    size: [15, 10],
    hitHeight: 2.2,
    modules: ["quality", "manufacturing", "supply-chain"],
    parts: [
      ["cmm", "quality"],
      ["bench", "quality"],
      ["tensile", "quality"],
      ["samples", "quality"],
      ["hold", "quality"],
    ],
  },
  {
    id: "factory.finished_goods",
    slug: "finished-goods",
    position: [28, 0, -14],
    size: [15, 15],
    hitHeight: 5.5,
    modules: ["inventory", "sales", "supply-chain"],
    inspect: { azimuth: 26, elevation: 32 },
    parts: [
      ["racks", "inventory"],
      ["reserved", "sales"],
      ["count", "inventory"],
      ["replenish", "supply-chain"],
    ],
  },
  {
    id: "factory.packaging",
    slug: "packaging",
    position: [28, 0, 0.5],
    size: [15, 11],
    hitHeight: 2.6,
    modules: ["manufacturing", "inventory", "sales"],
    parts: [
      ["erector", "manufacturing"],
      ["labeller", "inventory"],
      ["palletiser", "manufacturing"],
      ["wrapper", "sales"],
      ["materials", "inventory"],
    ],
  },
  {
    id: "factory.maintenance",
    slug: "maintenance",
    position: [-7.5, 0, 16],
    size: [16, 10],
    hitHeight: 2.4,
    modules: ["maintenance", "inventory", "finance"],
    explodable: true,
    exploded: frame([-9.2, 1.9, 16.8], 14, 18, [8.4, 3], 4),
    parts: [
      ["machine", "maintenance"],
      ["spares", "inventory"],
      ["workbench", "maintenance"],
      ["hoist", "maintenance"],
      ["board", "maintenance"],
    ],
  },
  {
    id: "factory.shipping",
    slug: "shipping",
    position: [28, 0, 14.5],
    size: [15, 14],
    hitHeight: 2.4,
    modules: ["sales", "supply-chain", "inventory"],
    parts: [
      ["dock", "sales"],
      ["staging", "supply-chain"],
      ["desk", "sales"],
      ["loading", "sales"],
      ["returns", "sales"],
    ],
  },
  {
    id: "factory.office",
    slug: "office",
    position: [-9, 0, -16],
    size: [15, 11],
    hitHeight: 2.8,
    modules: ["finance", "human-resources", "sales"],
    parts: [
      ["accounts", "finance"],
      ["costing", "finance"],
      ["meeting", "sales"],
      ["archive", "finance"],
      ["people", "human-resources"],
    ],
  },
  {
    id: "factory.control_room",
    slug: "control-room",
    position: [8.5, 0, -16],
    size: [17, 11],
    hitHeight: 6.4,
    modules: ["analytics", "manufacturing", "supply-chain"],
    focus: { target: [8.5, 3, -16] },
    inspect: { target: [8.5, 3.6, -16], elevation: 30 },
    parts: [
      ["video-wall", "analytics"],
      ["consoles", "manufacturing"],
      ["planning-table", "manufacturing"],
      ["servers", "analytics"],
    ],
  },
];

export const zones: ZoneConfig[] = defs.map((d, i) => {
  const parts: PartConfig[] = d.parts.map(([id, module]) => ({ id, module }));
  return {
    ...d,
    order: i + 1,
    parts,
    route: `/solutions/${d.modules[0]}`,
    marker: d.marker ?? [d.position[0], d.hitHeight + 1.2, d.position[2]],
    focus: { ...frame([d.position[0], 1, d.position[2]], 26, 38, d.size, d.hitHeight, 1.75), ...d.focus },
    inspect: {
      ...frame([d.position[0], d.hitHeight * 0.32, d.position[2]], d.inspect?.azimuth ?? 22, d.inspect?.elevation ?? 29, d.size, d.hitHeight, 1.02),
      ...d.inspect,
    },
  };
});

const byId = new Map(zones.map((z) => [z.id, z]));
const bySlug = new Map(zones.map((z) => [z.slug, z]));

export const getZone = (id: ZoneId): ZoneConfig => byId.get(id)!;
export const getZoneBySlug = (slug: string | null) => (slug ? bySlug.get(slug) : undefined);

/** Zones where a module is at work, most relevant first. */
export const zonesForModule = (slug: ModuleSlug) =>
  zones
    .filter((z) => z.modules.includes(slug))
    .sort((a, b) => a.modules.indexOf(slug) - b.modules.indexOf(slug));

export const overviewView = frame([0, 1, 1], 25, 38, [74, 46], 9);
export const heroView: CameraView = { target: [2.5, 1.2, -1.5], azimuth: 27, elevation: 21, extent: [25, 13] };
export const yardView = frame([-28, 1, 24], 38, 30, [26, 24], 5, 1.1);

/** Building shell, shared by the scene and the HTML floor plan. */
export const building = { minX: -36, maxX: 36, minZ: -22, maxZ: 22, height: 9 };

/** The ten steps of the material journey, each anchored to a real place on the floor. */
export const journeyStops: { zone: ZoneId; at: [number, number] }[] = [
  { zone: "factory.receiving", at: [-27, 27] },
  { zone: "factory.receiving", at: [-27, 8.5] },
  { zone: "factory.raw_materials", at: [-24, -8] },
  { zone: "factory.control_room", at: [4, -9.4] },
  { zone: "factory.production_line_a", at: [-4, -0.2] },
  { zone: "factory.quality_control", at: [11, 11.6] },
  { zone: "factory.packaging", at: [21.5, 0.5] },
  { zone: "factory.finished_goods", at: [28, -8] },
  { zone: "factory.shipping", at: [28, 19] },
  { zone: "factory.office", at: [-9, -9.6] },
];
