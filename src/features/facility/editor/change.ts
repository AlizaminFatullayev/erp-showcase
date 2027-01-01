import { useFacility } from "../store";
import { emptyPatch, savePersonal, usePersonal, type Patch } from "../store/personal";
import { eye } from "../scene/rig";
import type { Bookmark, Hotspot, Presentation } from "../types";

type Three = [number, number, number];
const patch = (): Patch => usePersonal.getState().patch ?? emptyPatch(useFacility.getState().facility.id);

/** Every edit goes through here: it changes the patch, never the facility. */
export const changeObject = (id: string, c: Patch["objects"][string]) => {
  const p = patch(), was = p.objects[id];
  const equipment = c.equipment ? { equipment: { ...was?.equipment, ...c.equipment } } : {};
  savePersonal({ ...p, objects: { ...p.objects, [id]: { ...was, ...c, ...equipment } } });
};
export const changeZone = (id: string, c: Patch["zones"][string]) => {
  const p = patch();
  savePersonal({ ...p, zones: { ...p.zones, [id]: { ...p.zones[id], ...c } } });
};
const without = <T,>(r: Record<string, T>, id: string) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== id));
export const restoreObject = (id: string) => savePersonal({ ...patch(), objects: without(patch().objects, id) });
export const restoreZone = (id: string) => savePersonal({ ...patch(), zones: without(patch().zones, id) });

type Lists = { bookmarks: Bookmark; hotspots: Hotspot; presentations: Presentation };
const plain = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
/** Adds an entry, or replaces the one with its id. Entries of the original facility are copied first. */
export function put<K extends keyof Lists>(list: K, item: Lists[K]) {
  const p = patch();
  const own = p[list] as { id: string }[];
  const next = own.some((x) => x.id === item.id) ? own.map((x) => (x.id === item.id ? plain(item) : x)) : [...own, plain(item)];
  savePersonal({ ...p, [list]: next } as Patch);
}
export function drop<K extends keyof Lists>(list: K, id: string, original: boolean) {
  const p = patch();
  savePersonal({ ...p, [list]: (p[list] as { id: string }[]).filter((x) => x.id !== id), removed: original ? [...p.removed, id] : p.removed } as Patch);
}
export const countChanges = (p: Patch | null) => (p ? Object.keys(p.objects).length + Object.keys(p.zones).length + p.hotspots.length + p.bookmarks.length + p.presentations.length + p.removed.length : 0);

const round = (v: { x: number; y: number; z: number }): Three => [v.x, v.y, v.z].map((n) => Math.round(n * 100) / 100) as Three;
export const cameraNow = () => ({ position: round(eye.position), target: round(eye.target), section: useFacility.getState().section });
