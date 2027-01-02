import { create } from "zustand";
import type { Light } from "../engine/sky";
import type { Facility, Layer, SectionState, Vec3 } from "../types";

export type NavMode = "orbit" | "fly" | "walk";
export type Panel = "zones" | "floors" | "equipment" | "process" | "views" | null;
export type Selection = { kind: "zone" | "equipment" | "object" | "hotspot"; id: string } | null;
/** `spot` places a hotspot in the editor. */
export type Tool = null | "distance" | "area" | "spot";

export const WHOLE: SectionState = { hidden: [], building: null, floor: null, exploded: false, cut: null };

/** Where the camera should go. `n` changes on every request, so the same view can be asked for twice. */
export interface Flight {
  n: number;
  position: Vec3;
  target: Vec3;
  cut?: boolean;
  lens?: number;
  orbit?: boolean;
}

export interface FacilityState {
  facility: Facility;
  ready: number;
  nav: NavMode;
  light: Light;
  technical: boolean;
  overlays: boolean;
  flow: boolean;
  quality: "auto" | "high" | "balanced" | "light";
  panel: Panel;
  selection: Selection;
  hovered: Selection;
  /** Spot the visitor is about to measure from, or null. */
  marker: Vec3 | null;
  section: SectionState;
  flight: Flight | null;
  /** Machine opened for a closer look. */
  inspect: { id: string; isolated: boolean; exploded: number; part: string | null; removed: string[]; fitted: string[]; run: boolean } | null;
  /** Piece under the pointer in the opened machine. */
  hoverPart: string | null;
  /** Counts machines whose shape has arrived, so the interface can follow. */
  opened: number;
  presenting: { id: string; step: number; playing: boolean } | null;
  sim: { on: boolean; playing: boolean; speed: number; stage: number; follow: boolean };
  tool: Tool;
  points: Vec3[];
  search: boolean;
  settings: boolean;
  reduced: boolean;
  editing: boolean;
  /** Opened through a shared link: presentation and exploring only. */
  guest: boolean;
  share: string | null;
  popover: "section" | "layers" | "measure" | null;
}

export const useFacility = create<FacilityState>(() => ({
  facility: null as unknown as Facility,
  ready: 0,
  nav: "orbit",
  light: "day",
  technical: false,
  overlays: false,
  flow: false,
  quality: "auto",
  panel: null,
  selection: null,
  hovered: null,
  marker: null,
  section: WHOLE,
  flight: null,
  inspect: null,
  hoverPart: null,
  opened: 0,
  presenting: null,
  sim: { on: false, playing: false, speed: 1, stage: 0, follow: true },
  tool: null,
  points: [],
  search: false,
  settings: false,
  reduced: false,
  editing: false,
  guest: false,
  share: null,
  popover: null,
}));

const set = useFacility.setState;
const get = useFacility.getState;
let flights = 0;

export const fly = (position: Vec3, target: Vec3, o: { cut?: boolean; orbit?: boolean; lens?: number } = {}) => set({ flight: { n: ++flights, position, target, ...o } });

export const section = (patch: Partial<SectionState>) => set((s) => ({ section: { ...s.section, ...patch } }));
export const toggleLayer = (layer: Layer) => section({ hidden: get().section.hidden.includes(layer) ? get().section.hidden.filter((l) => l !== layer) : [...get().section.hidden, layer] });

/** Cuts the plant open and steps back square to the cut, as a section drawing is read. */
export function showCut(cut: SectionState["cut"], travel = true) {
  section({ cut, exploded: false });
  if (!cut || !travel) return;
  const halls = get().facility.buildings.filter((b) => b.kind === "hall");
  const x0 = Math.min(...halls.map((b) => b.box[0])), x1 = Math.max(...halls.map((b) => b.box[2]));
  const z0 = Math.min(...halls.map((b) => b.box[1])), z1 = Math.max(...halls.map((b) => b.box[3]));
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  set({ nav: "orbit" });
  if (cut.axis === "z") fly([cx - 14, 15, cut.at + (x1 - x0) * 0.98], [cx - 2, 7.5, cut.at], { lens: 30 });
  else fly([cut.at + (z1 - z0) * 1.15, 11, cz + 8], [cut.at, 6.5, cz], { lens: 32 });
}

/** Travels to a saved view and sets the building up the way the view was composed. */
export function goTo(id: string, extra: { cut?: boolean; orbit?: boolean } = {}, views = get().facility.bookmarks) {
  const v = views.find((b) => b.id === id);
  if (!v) return;
  set({ nav: "orbit", section: { ...WHOLE, ...v.section } });
  fly(v.position, v.target, { ...extra, lens: v.lens });
}

export function selectZone(id: string, travel = true) {
  const z = get().facility.zones.find((x) => x.id === id);
  if (!z) return;
  closeInspect(false);
  set({ selection: { kind: "zone", id } });
  if (travel) goTo(z.view);
}

/** Selects any object and, for equipment, opens it for inspection. */
export function selectObject(id: string, travel = true) {
  const o = get().facility.objects.find((x) => x.id === id);
  if (!o) return;
  if (get().editing || !o.equipment) {
    set({ selection: { kind: "object", id } });
    if (travel && sizes.has(id)) set({ nav: "orbit", section: { ...WHOLE, hidden: ["roof", "services"] }, flight: { n: ++flights, ...equipmentView(id, 1.7) } });
    return;
  }
  set({
    nav: "orbit",
    selection: { kind: "equipment", id },
    inspect: { id, isolated: false, exploded: 0, part: null, removed: [], fitted: [], run: true },
    section: { ...WHOLE, hidden: get().section.hidden.filter((l) => l === "roof" || l === "services") },
  });
  if (travel) set({ flight: { n: ++flights, ...equipmentView(id) } });
}

/** Three-quarter view of a machine from its operator side, clear of its neighbours. */
export function equipmentView(id: string, wide = 1): { position: Vec3; target: Vec3 } {
  const o = get().facility.objects.find((x) => x.id === id)!;
  const box = sizes.get(id) ?? { size: [4, 2.8, 2.6], centre: [0, 1.4, 0] };
  const [w, h, d] = box.size;
  const span = Math.hypot(w, h * 1.3, d);
  const reach = (span * 1.02 + Math.min(1.3, span * 0.55)) * wide;
  const a = (o.ry ?? 0) + 0.52;
  const c = Math.cos(o.ry ?? 0), s = Math.sin(o.ry ?? 0);
  const t: Vec3 = [o.at[0] + box.centre[0] * c + box.centre[2] * s, o.at[1] + box.centre[1] * 0.95, o.at[2] - box.centre[0] * s + box.centre[2] * c];
  return { target: t, position: [t[0] + Math.sin(a) * reach * 0.93, t[1] + reach * 0.34, t[2] + Math.cos(a) * reach * 0.93] };
}
export const figuresOf = (f: Facility) => [...f.figures, ...f.zones.flatMap((z) => z.figures)];

/** Measured size of each piece of equipment, filled when its shape is built. */
export const sizes = new Map<string, { size: Vec3; centre: Vec3 }>();

export function closeInspect(back = true) {
  const i = get().inspect;
  if (!i) return;
  const zone = get().facility.objects.find((o) => o.id === i.id)?.zone;
  set({ inspect: null, selection: null, hoverPart: null });
  if (back && zone && get().facility.zones.some((z) => z.id === zone)) selectZone(zone);
}
export const inspect = (patch: Partial<NonNullable<FacilityState["inspect"]>>) => set((s) => (s.inspect ? { inspect: { ...s.inspect, ...patch } } : {}));

/** Takes pieces off in the given order, or puts them back. */
export const takeOff = (ids: string[]) => set((s) => (s.inspect ? { inspect: { ...s.inspect, run: false, removed: [...s.inspect.removed, ...ids.filter((k) => !s.inspect!.removed.includes(k))] } } : {}));
/** `fresh` marks the pieces as new ones, for the work list. */
export const refit = (ids: string[], fresh: string | null = null) =>
  set((s) => (s.inspect ? { inspect: { ...s.inspect, removed: s.inspect.removed.filter((k) => !ids.includes(k)), fitted: fresh && !s.inspect.fitted.includes(fresh) ? [...s.inspect.fitted, fresh] : s.inspect.fitted } } : {}));

export function reset() {
  set({ inspect: null, selection: null, tool: null, points: [], nav: "orbit", panel: null, technical: false });
  stopSimulation();
  goTo(get().facility.home);
}

/** The office building with one floor in view, or all of them. */
export function showFloor(id: string | null) {
  const { facility } = get();
  const b = facility.buildings.find((x) => x.floors?.some((f) => f.id === id)) ?? facility.buildings.find((x) => x.floors);
  if (!b) return;
  closeInspect(false);
  const f = b.floors?.find((x) => x.id === id);
  section({ floor: f ? f.id : null, hidden: [], exploded: false, cut: null, building: null });
  const [x0, z0, x1, z1] = b.box;
  const y = f ? f.y + 1 : 6;
  const back = f ? 1 : 1.35;
  fly([(x0 + x1) / 2 + 12 * back, y + 27 * back, z1 + 27 * back], [(x0 + x1) / 2, y, (z0 + z1) / 2 + 2]);
  const zone = facility.zones.find((z) => z.building === b.id);
  if (zone) set({ selection: { kind: "zone", id: zone.id } });
}

/* ------------------------------------------------------------ production run */

/** Position on the time line, in seconds. Kept outside React: it changes on every frame. */
export const clock = { sim: 0, ambient: 0 };
export const stageStarts = (f: Facility) => {
  let t = 0;
  return f.scenario.stages.map((s) => ((t += s.seconds), t - s.seconds));
};
export const runLength = (f: Facility) => f.scenario.stages.reduce((s, x) => s + x.seconds, 0);

export function startSimulation() {
  closeInspect(false);
  clock.sim = clock.sim >= runLength(get().facility) - 0.01 ? 0 : clock.sim;
  set((s) => ({ selection: null, panel: "process", flow: true, sim: { ...s.sim, on: true, playing: true } }));
}
export function stopSimulation() {
  clock.sim = 0;
  set((s) => ({ flow: false, sim: { ...s.sim, on: false, playing: false, stage: 0 } }));
}
export function toStage(i: number) {
  const starts = stageStarts(get().facility);
  const k = Math.max(0, Math.min(starts.length - 1, i));
  clock.sim = starts[k] + 0.001;
  set((s) => ({ sim: { ...s.sim, on: true, stage: k }, flow: true }));
}
export const sim = (patch: Partial<FacilityState["sim"]>) => set((s) => ({ sim: { ...s.sim, ...patch } }));

/* ------------------------------------------------------------- presentation */

export function present(id: string, step = 0, playing = false) {
  const p = get().facility.presentations.find((x) => x.id === id);
  const s = p?.steps[step];
  if (!p || !s) return;
  set({ inspect: null, panel: null, search: false, settings: false, popover: null, share: null, tool: null, points: [], technical: false, overlays: false, presenting: { id, step, playing }, selection: s.zone ? { kind: "zone", id: s.zone } : null });
  if (s.equipment) selectObject(s.equipment);
  else goTo(s.view, { cut: s.transition === "cut", orbit: s.orbit });
  if (s.stage) {
    toStage(get().facility.scenario.stages.findIndex((x) => x.id === s.stage));
    sim({ playing: true, follow: false });
  } else if (get().sim.on) stopSimulation();
}
export function endPresentation() {
  set({ presenting: null, selection: null });
  if (document.fullscreenElement) void document.exitFullscreen();
}
