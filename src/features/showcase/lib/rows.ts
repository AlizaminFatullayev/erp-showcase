import type { Machine, Rack } from "../data/schema";

/** The part of a machine that lists and the plant view need. Keeps the page small. */
export type MachineRow = Pick<Machine, "id" | "areaId" | "type" | "displayName" | "summary" | "specs" | "transform" | "lodUrl" | "status">;
export const machineRow = ({ id, areaId, type, displayName, summary, specs, transform, lodUrl, status }: Machine): MachineRow => ({ id, areaId, type, displayName, summary, specs, transform, lodUrl, status });

export interface LocationRow {
  code: string;
  bay: number;
  level: number;
  item: { code: string; name: string; qty: number; uom: string; batch?: string } | null;
  counted?: string;
}
export type RackRow = Pick<Rack, "id" | "areaId" | "code" | "bays" | "levels" | "origin" | "rotationY"> & { locations: LocationRow[] };

export const rackRow = ({ id, areaId, code, bays, levels, origin, rotationY, locations }: Rack): RackRow => ({
  id, areaId, code, bays, levels, origin, rotationY,
  locations: locations.map((l) => {
    const i = l.items[0];
    return { code: l.code, bay: l.bay, level: l.level, item: i ? { code: i.itemCode, name: i.name, qty: i.qty, uom: i.uom, batch: i.batch } : null, counted: l.lastCountedAt };
  }),
});

/** Size of a rack in metres. The plan, the 3D scene and the camera all use these. */
export const RACK = { bay: 1.55, depth: 1.15, level: 1.55 };
/** Floor space of each kind of machine: width, depth. */
export const FOOTPRINT: Record<Machine["type"], [number, number]> = { vmc: [4, 2.4], hmc: [4.4, 3], lathe: [3.9, 2.2], "5axis": [4.2, 2.8], press: [3.2, 3], robot: [1.3, 1.3] };
