import { z } from "zod";

/**
 * Shape of everything the showcase shows. docs/SCHEMA.md explains each field and where
 * ERPNext keeps it. The file is read on the server only; browsers get types and plain data.
 */
const source = z.enum(["demo", "erpnext"]);
const vec3 = z.tuple([z.number(), z.number(), z.number()]);
const label = z.object({ en: z.string(), az: z.string(), ru: z.string() });
const day = z.iso.date();

export const certificationSchema = z.object({
  standard: z.string(),
  scope: z.string(),
  validUntil: day,
  pdfUrl: z.string().optional(),
  isDemo: z.boolean(),
});

export const areaSchema = z.object({
  /** Same ids as the areas on the home page, so ?area= links work in both places. */
  id: z.string(),
  label,
  kind: z.enum(["receiving", "storage", "machining", "forming", "quality", "shipping"]),
  /** Metres: left, back, width, depth. The origin is the middle of the hall. */
  footprint: z.tuple([z.number(), z.number(), z.number(), z.number()]),
  summary: z.string(),
  /** What a buyer can check here, as label and value. */
  evidence: z.array(z.object({ label: z.string(), value: z.string(), source })),
  cameraStop: z.object({ position: vec3, target: vec3 }),
  machineIds: z.array(z.string()),
  rackIds: z.array(z.string()),
  erpModules: z.array(z.string()).optional(),
});

export const axisSchema = z.object({
  /** Name on the control panel: X, Y, Z, J1. */
  axis: z.string(),
  /** Every node carrying this part id in the model moves together. */
  partId: z.string(),
  /** Which way the part moves inside the model. */
  dof: z.enum(["x", "y", "z", "rx", "ry", "rz"]),
  unit: z.enum(["mm", "deg"]),
  min: z.number(),
  max: z.number(),
  home: z.number(),
  /** Position of the part, in metres or degrees, when the axis reads zero. */
  origin: z.number(),
  /** -1 when the axis counts against the model's direction. */
  sign: z.union([z.literal(1), z.literal(-1)]),
});

export const hotspotSchema = z.object({
  id: z.string(),
  partId: z.string(),
  title: z.string(),
  body: z.string(),
  metric: z.object({ label: z.string(), value: z.string() }).optional(),
  views: z.array(z.enum(["solid", "xray", "section", "envelope"])),
});

export const machineSchema = z.object({
  id: z.string(),
  areaId: z.string(),
  type: z.enum(["vmc", "hmc", "lathe", "5axis", "press", "robot"]),
  displayName: z.string(),
  isConceptModel: z.boolean(),
  modelUrl: z.string(),
  lodUrl: z.string().optional(),
  posterUrl: z.string(),
  /** Page in the Tools section that explains how this kind of machine works. */
  toolSlug: z.string().optional(),
  summary: z.string(),
  transform: z.object({ position: vec3, rotationY: z.number() }),
  specs: z.object({
    axes: z.number().int(),
    /** Largest movement per axis, or for a robot its reach in x. */
    travelMm: z.object({ x: z.number(), y: z.number(), z: z.number() }),
    /** Largest part the machine accepts. This is what "Does my part fit?" compares with. */
    maxPartMm: z.object({ x: z.number(), y: z.number(), z: z.number() }),
    spindleRpm: z.number().optional(),
    toolCapacity: z.number().optional(),
    control: z.string().optional(),
    toleranceMm: z.number().optional(),
    materials: z.array(z.string()),
    tableLoadKg: z.number().optional(),
    forceKn: z.number().optional(),
  }),
  /** Work envelope in model space, in metres, with the text for its width, height and depth. */
  envelope: z.object({ kind: z.enum(["box", "reach"]), centre: vec3, size: vec3, rotationX: z.number(), labels: z.tuple([z.string().nullable(), z.string().nullable(), z.string().nullable()]) }),
  kinematics: z.array(axisSchema).optional(),
  hotspots: z.array(hotspotSchema).max(8),
  status: z.object({ state: z.enum(["running", "setup", "idle", "maintenance"]), workOrder: z.string().optional(), source, updatedAt: z.iso.datetime() }).optional(),
  erp: z.object({ workstation: z.string().optional() }).optional(),
});

export const rackLocationSchema = z.object({
  /** Rack, bay, level: A-04-2. */
  code: z.string(),
  bay: z.number().int(),
  level: z.number().int(),
  erpWarehouse: z.string().optional(),
  items: z.array(z.object({ itemCode: z.string(), name: z.string(), qty: z.number(), uom: z.string(), batch: z.string().optional() })),
  lastCountedAt: day.optional(),
  source,
});

export const rackSchema = z.object({
  id: z.string(),
  areaId: z.string(),
  code: z.string(),
  bays: z.number().int(),
  levels: z.number().int(),
  /** Floor position of the middle of the rack. */
  origin: vec3,
  rotationY: z.number(),
  locations: z.array(rackLocationSchema),
});

const tourStop = z.object({ areaId: z.string(), machineId: z.string().optional(), rack: z.string().optional(), text: z.string(), evidence: z.object({ label: z.string(), value: z.string() }) });

export const facilitySchema = z.object({
  id: z.string(),
  name: z.string(),
  isDemo: z.boolean(),
  source,
  updatedAt: z.iso.datetime(),
  /** Hall size in metres: along x, along z, height. */
  hall: vec3,
  areaM2: z.number(),
  certifications: z.array(certificationSchema),
  areas: z.array(areaSchema),
  tour: z.array(tourStop).min(5).max(7),
});

export const qualitySchema = z.object({
  source,
  equipment: z.array(
    z.object({ id: z.string(), name: z.string(), measures: z.string(), range: z.string(), uncertainty: z.string(), calibratedAt: day, dueAt: day }),
  ),
  firstArticle: z.object({
    report: z.string(),
    part: z.string(),
    revision: z.string(),
    workOrder: z.string(),
    machineId: z.string(),
    inspectedAt: day,
    rows: z.array(z.object({ no: z.number(), characteristic: z.string(), nominal: z.number(), lower: z.number(), upper: z.number(), measured: z.number(), unit: z.string(), instrument: z.string() })),
  }),
  capability: z.object({ characteristic: z.string(), workOrder: z.string(), unit: z.string(), nominal: z.number(), lower: z.number(), upper: z.number(), samples: z.array(z.number()).min(25) }),
});

export const countSchema = z.object({
  id: z.string(),
  date: day,
  location: z.string(),
  itemCode: z.string(),
  uom: z.string(),
  system: z.number(),
  counted: z.number(),
  note: z.string(),
  source,
});

export const plantSchema = z.object({
  facility: facilitySchema,
  machines: z.array(machineSchema),
  racks: z.array(rackSchema),
  quality: qualitySchema,
  counts: z.array(countSchema),
});

export type DataSource = z.infer<typeof source>;
export type Certification = z.infer<typeof certificationSchema>;
export type Area = z.infer<typeof areaSchema>;
export type Axis = z.infer<typeof axisSchema>;
export type Hotspot = z.infer<typeof hotspotSchema>;
export type MachineView = Hotspot["views"][number];
export type Machine = z.infer<typeof machineSchema>;
export type Rack = z.infer<typeof rackSchema>;
export type RackLocation = z.infer<typeof rackLocationSchema>;
export type Facility = z.infer<typeof facilitySchema>;
export type Quality = z.infer<typeof qualitySchema>;
export type StockCount = z.infer<typeof countSchema>;
export type Plant = z.infer<typeof plantSchema>;
