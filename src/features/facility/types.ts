/**
 * A facility is data. Nothing in scene/ or ui/ knows which company it draws: it reads
 * one `Facility`, so another company or site is another file in src/data/facilities.
 * Positions are metres: x to the east, y up, z to the south. Rotations are radians about y.
 */
export type Vec3 = readonly [x: number, y: number, z: number];

/** Where a number comes from. Shown beside every figure. */
export type DataSource = "live" | "demo" | "simulated";

/** Architectural layers that can be hidden or pulled apart. */
export type Layer = "roof" | "services" | "frame" | "walls" | "floor";

export type Side = "n" | "s" | "e" | "w";

export interface Opening {
  kind: "dock" | "gate" | "door" | "void";
  /** Distance from the west or north end of the wall to the middle of the opening. */
  at: number;
  w: number;
  h: number;
  /** Height of the sill. */
  y?: number;
  closed?: boolean;
}

export interface Wall {
  openings?: Opening[];
  /** Height of the glazed band under the eaves; 0 or absent for none. */
  ribbon?: number;
  /** Inner walls between halls are plain panels. */
  inner?: boolean;
}

export interface Building {
  id: string;
  name: string;
  kind: "hall" | "office";
  /** West, north, east and south edges. */
  box: readonly [x0: number, z0: number, x1: number, z1: number];
  height: number;
  /** Distance between frames along x, and the truss span along z. */
  bay: readonly [number, number];
  walls: Partial<Record<Side, Wall>>;
  roof: { skylights?: boolean; units?: number; solar?: boolean };
  /** Overhead travelling cranes: middle of the runway, its length along x, and the span along z. */
  cranes?: { id: string; at: readonly [x: number, z: number]; length: number; span: number; y: number; load: string }[];
  /** Office buildings only. Lowest first. */
  floors?: Floor[];
}

export interface Floor {
  id: string;
  name: string;
  /** Height of the finished floor. */
  y: number;
  height: number;
  summary: string;
}

export interface Figure {
  id: string;
  label: string;
  value: number;
  unit?: string;
  /** Full scale, when the figure is drawn as a bar. */
  max?: number;
  source: DataSource;
  note?: string;
}

export interface Doc {
  kind: "manual" | "specification" | "image" | "link" | "company";
  title: string;
  href: string;
}

export interface Zone {
  id: string;
  /** Short code used on signs and in search. */
  code: string;
  name: string;
  building: string;
  /** Floor area the zone covers. */
  area: readonly [x0: number, z0: number, x1: number, z1: number];
  /** Height of the selectable volume. */
  height: number;
  /** Height of the label above the floor. */
  pin: number;
  summary: string;
  detail: string;
  facts: { label: string; value: string }[];
  figures: Figure[];
  docs: Doc[];
  /** Bookmark the camera moves to. */
  view: string;
  hidden?: boolean;
}

export type Status = "running" | "setup" | "idle" | "maintenance";

export interface EquipmentInfo {
  /** Who stands behind the shape and the figures: nobody real, or the maker's published files. */
  origin: "concept" | "manufacturer";
  /** Folder under public/ with a machine converted from CAD (docs/CAD-IMPORT.md). */
  cad?: string;
  /** Key of an explorable model in equipment/models.ts. */
  model: string;
  /** Plant number on the machine. */
  tag: string;
  manufacturer: string;
  modelName: string;
  description: string;
  specs: { label: string; value: string }[];
  capacity: string;
  status: Status;
  utilisation?: number;
  processes: string[];
  docs: Doc[];
}

export interface SceneObject {
  id: string;
  /** Key in the asset registry. */
  asset: string;
  name: string;
  at: Vec3;
  ry?: number;
  scale?: number;
  zone: string;
  building?: string;
  floor?: string;
  params?: Record<string, number | string | boolean>;
  equipment?: EquipmentInfo;
  hidden?: boolean;
}

export interface Hotspot {
  id: string;
  title: string;
  text: string;
  at: Vec3;
  zone?: string;
}

/** What is open or hidden while a view is shown. */
export interface SectionState {
  /** Layers out of sight. */
  hidden: Layer[];
  /** One building alone, or all of them. */
  building: string | null;
  /** Office floors above this one are lifted away. */
  floor: string | null;
  exploded: boolean;
  /** Vertical cut through the site: position along the axis, or none. */
  cut: { axis: "x" | "z"; at: number } | null;
}

export interface Bookmark {
  id: string;
  name: string;
  position: Vec3;
  target: Vec3;
  section?: Partial<SectionState>;
  zone?: string;
  /** Vertical field of view in degrees. Without it: 30 outside, 40 in a hall. */
  lens?: number;
}

export interface Step {
  id: string;
  title: string;
  text: string;
  /** Bookmark to travel to. */
  view: string;
  zone?: string;
  equipment?: string;
  /** Ids of zone or facility figures. */
  figures?: string[];
  /** Seconds before the next step when playing by itself. */
  seconds: number;
  transition: "glide" | "cut";
  /** Starts the production run at a stage when the step opens. */
  stage?: string;
  orbit?: boolean;
}

export interface Presentation {
  id: string;
  name: string;
  steps: Step[];
}

export interface Stage {
  id: string;
  name: string;
  text: string;
  /** Seconds the stage takes at normal speed. */
  seconds: number;
  zone: string;
  /** Where the material is, in words. */
  location: string;
  operation: string;
  quality: "Not inspected" | "In inspection" | "Released";
  finished: string;
  view: string;
}

/** One carrier moving along a path during part of a stage. */
export interface Move {
  actor: "truck-in" | "forklift-in" | "agv" | "load" | "forklift-out" | "truck-out" | "crane";
  stage: string;
  /** Share of the stage, 0 to 1. */
  from: number;
  to: number;
  path: Vec3[];
  reverse?: boolean;
}

export interface Scenario {
  id: string;
  name: string;
  order: string;
  product: string;
  quantity: number;
  stages: Stage[];
  /** Carriers, in the order they act. */
  moves: Move[];
  /** Places the load rests, by stage share; between them it rides its carrier. */
  load: { stage: string; at: number; on: Move["actor"] | Vec3; form: LoadForm }[];
  /** Cameras that accompany the stages. */
  views: Bookmark[];
  /** Line drawn on the floor from first to last stage. */
  route: Vec3[];
}
export type LoadForm = "bars" | "blanks" | "parts" | "assemblies" | "cartons" | "wrapped" | "none";

/** Vehicle that runs a loop by itself, so the plant is never frozen. */
export interface Traffic {
  id: string;
  asset: string;
  params?: SceneObject["params"];
  path: Vec3[];
  /** Metres per second. */
  speed: number;
  phase: number;
}

export interface DataConnection {
  id: string;
  name: string;
  source: DataSource;
  /** What it would feed. */
  feeds: string[];
  state: "not connected" | "connected";
  updated?: string;
}

export interface Facility {
  schema: 1;
  id: string;
  company: string;
  name: string;
  location: string;
  isDemo: boolean;
  summary: string;
  buildings: Building[];
  /** Folder under public/ with light baked for these buildings (art/README.md). */
  light?: string;
  zones: Zone[];
  objects: SceneObject[];
  traffic: Traffic[];
  hotspots: Hotspot[];
  bookmarks: Bookmark[];
  presentations: Presentation[];
  scenario: Scenario;
  figures: Figure[];
  connections: DataConnection[];
  docs: Doc[];
  /** View shown first. */
  home: string;
}
