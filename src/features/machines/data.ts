import type { MachineSlug } from "./types";

/**
 * Machines that also stand in the factory on the home page, without pulling in geometry.
 * The models themselves are in models/.
 */
export const machineOnFloor: Partial<Record<MachineSlug, { zone: string; area: string; part: string }>> = {
  "cnc-machining-centre": { zone: "factory.production_line_a", area: "production-line-a", part: "cnc" },
  "cnc-turning-centre": { zone: "factory.production_line_a", area: "production-line-a", part: "lathe" },
  "hydraulic-press": { zone: "factory.production_line_a", area: "production-line-a", part: "press" },
  "handling-robot": { zone: "factory.production_line_a", area: "production-line-a", part: "robot" },
  "geared-motor": { zone: "factory.maintenance", area: "maintenance", part: "machine" },
};

/** The machine that can be opened from a given piece of factory equipment, if there is one. */
export const machineAt = (zone: string, part: string) =>
  (Object.keys(machineOnFloor) as MachineSlug[]).find((s) => machineOnFloor[s]?.zone === zone && machineOnFloor[s]?.part === part);
