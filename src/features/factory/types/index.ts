/** Structured identifiers for every selectable factory area. */
export type ZoneId =
  | "factory.raw_materials"
  | "factory.receiving"
  | "factory.production_line_a"
  | "factory.production_line_b"
  | "factory.assembly"
  | "factory.quality_control"
  | "factory.finished_goods"
  | "factory.packaging"
  | "factory.maintenance"
  | "factory.shipping"
  | "factory.office"
  | "factory.control_room";

export type ModuleSlug =
  | "manufacturing"
  | "inventory"
  | "procurement"
  | "finance"
  | "sales"
  | "supply-chain"
  | "quality"
  | "maintenance"
  | "human-resources"
  | "analytics";

export type Vec3 = [number, number, number];

/** Orbit-style camera description: angles in degrees around a target. */
export interface CameraView {
  target: Vec3;
  /** 0 looks from +z; positive values swing the camera towards +x. */
  azimuth: number;
  /** Degrees above the horizon. */
  elevation: number;
  /** Half-width and half-height (metres, as seen from this angle) that must stay in frame. */
  extent: [number, number];
}

export interface PartConfig {
  /** Unique within the zone; matches the <Part id> in the zone scene. */
  id: string;
  module: ModuleSlug;
}

/** Everything about a zone except its words (content/) and its geometry (scenes/). */
export interface ZoneConfig {
  id: ZoneId;
  slug: string;
  order: number;
  position: Vec3;
  /** Footprint, width (x) by depth (z). */
  size: [number, number];
  /** Height of the pointer target in the overview. */
  hitHeight: number;
  /** Where the hotspot marker floats in the overview. */
  marker: Vec3;
  focus: CameraView;
  inspect: CameraView;
  modules: ModuleSlug[];
  parts: PartConfig[];
  /** The machinery in this zone can be pulled apart into an exploded view. */
  explodable?: boolean;
  /** Closer view used while the machinery is pulled apart. */
  exploded?: CameraView;
  route: string;
}

export type Quality = "high" | "low";
export type StagePhase = "hero" | "explore" | "journey";
