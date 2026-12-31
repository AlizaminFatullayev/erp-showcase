import type { Area } from "../data/schema";
import type { MachineRow, RackRow } from "./rows";

/** What the visitor is looking at in the plant. `rack` holds a rack id or a location code. */
export interface Selection {
  area: string | null;
  machine: string | null;
  rack: string | null;
}
export interface PlantState extends Selection {
  view: "plan" | "3d";
  /** Index of the tour stop, or null when no tour is running. */
  tour: number | null;
}
export const nothing: Selection = { area: null, machine: null, rack: null };

export interface PlantIndex {
  areas: Area[];
  machines: MachineRow[];
  racks: RackRow[];
  stops: number;
}

export const rackOf = (racks: RackRow[], rack: string | null) => (rack ? racks.find((r) => r.id === rack || rack.startsWith(`${r.code}-`)) : undefined);
export const locationOf = (racks: RackRow[], rack: string | null) => rackOf(racks, rack)?.locations.find((l) => l.code === rack);

/** Reads ?area=&machine=&rack=&view= and drops anything the plant does not have. */
export function readUrl(search: string, index: PlantIndex): PlantState {
  const q = new URLSearchParams(search);
  const machine = index.machines.find((m) => m.id === q.get("machine"));
  const wanted = q.get("rack");
  const rack = index.racks.find((r) => r.id === wanted?.toLowerCase()) ?? undefined;
  const code = rack ? rack.id : locationOf(index.racks, wanted?.toUpperCase() ?? null)?.code;
  const area = machine?.areaId ?? rackOf(index.racks, code ?? null)?.areaId ?? index.areas.find((a) => a.id === q.get("area"))?.id;
  const view = q.get("view") ?? "";
  const stop = Number(/^tour-(\d+)$/.exec(view)?.[1] ?? 0);
  return {
    area: area ?? null,
    machine: machine?.id ?? null,
    rack: machine ? null : (code ?? null),
    view: view === "3d" || stop ? "3d" : "plan",
    tour: stop >= 1 && stop <= index.stops ? stop - 1 : null,
  };
}

export function writeUrl(state: PlantState): string {
  const url = new URL(window.location.href);
  const put = (key: string, value: string | null) => (value ? url.searchParams.set(key, value) : url.searchParams.delete(key));
  // The machine or rack already implies its area.
  put("area", state.machine || state.rack ? null : state.area);
  put("machine", state.machine);
  put("rack", state.rack);
  put("view", state.tour !== null ? `tour-${state.tour + 1}` : state.view === "3d" ? "3d" : null);
  return url.pathname + url.search + url.hash;
}
