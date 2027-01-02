import { create } from "zustand";
import { z } from "zod";
import type { Bookmark, Facility, Hotspot, Presentation, SceneObject, Zone } from "../types";

/**
 * What one person changed about a facility, kept apart from the facility itself.
 * The original file is never touched: removing the patch restores it completely.
 */
const vec = z.tuple([z.number(), z.number(), z.number()]).readonly();
const doc = z.object({ kind: z.enum(["manual", "specification", "image", "link", "company"]), title: z.string(), href: z.string().regex(/^(https?:\/\/|\/(?!\/))/, "Links start with https:// or /") });
const sectionState = z.object({
  hidden: z.array(z.enum(["roof", "services", "frame", "walls", "floor"])),
  building: z.string().nullable(),
  floor: z.string().nullable(),
  exploded: z.boolean(),
  cut: z.object({ axis: z.enum(["x", "z"]), at: z.number() }).nullable(),
});
export const bookmarkSchema = z.object({ id: z.string(), name: z.string().max(80), position: vec, target: vec, section: sectionState.partial().optional(), zone: z.string().optional(), lens: z.number().min(10).max(75).optional() });
export const presentationSchema = z.object({
  id: z.string(),
  name: z.string().max(80),
  steps: z.array(z.object({
    id: z.string(), title: z.string().max(120), text: z.string().max(600), view: z.string(), zone: z.string().optional(), equipment: z.string().optional(),
    figures: z.array(z.string()).optional(), seconds: z.number().min(2).max(600), transition: z.enum(["glide", "cut"]), stage: z.string().optional(), orbit: z.boolean().optional(),
  })).max(60),
});
const objectPatch = z.object({ name: z.string(), at: vec, ry: z.number(), scale: z.number().positive().max(20), zone: z.string(), hidden: z.boolean(), equipment: z.object({ manufacturer: z.string(), modelName: z.string(), description: z.string(), capacity: z.string(), status: z.enum(["running", "setup", "idle", "maintenance"]), specs: z.array(z.object({ label: z.string(), value: z.string() })), docs: z.array(doc) }).partial() }).partial();
const zonePatch = z.object({ name: z.string(), summary: z.string(), detail: z.string(), hidden: z.boolean(), docs: z.array(doc) }).partial();
export const patchSchema = z.object({
  format: z.literal("facility-patch/1"),
  facility: z.string(),
  objects: z.record(z.string(), objectPatch),
  zones: z.record(z.string(), zonePatch),
  hotspots: z.array(z.object({ id: z.string(), title: z.string(), text: z.string(), at: vec, zone: z.string().optional() })),
  bookmarks: z.array(bookmarkSchema),
  presentations: z.array(presentationSchema),
  /** Identifiers of original views and presentations that were removed. */
  removed: z.array(z.string()),
});
export type Patch = z.infer<typeof patchSchema>;

export const emptyPatch = (facility: string): Patch => ({ format: "facility-patch/1", facility, objects: {}, zones: {}, hotspots: [], bookmarks: [], presentations: [], removed: [] });

/** Later entries replace earlier ones with the same id. */
const merge = <T extends { id: string }>(base: T[], own: T[], removed: string[]) => {
  const by = new Map(own.map((x) => [x.id, x]));
  const out = base.filter((x) => !removed.includes(x.id)).map((x) => by.get(x.id) ?? x);
  return [...out, ...own.filter((x) => !base.some((b) => b.id === x.id))];
};

/** Changed objects keep their identity while their change stays the same, so only what was edited is drawn again. */
const made = new WeakMap<object, { from: SceneObject; to: SceneObject }>();

export function applyPatch(base: Facility, p: Patch): Facility {
  return {
    ...base,
    objects: base.objects.map((o): SceneObject => {
      const q = p.objects[o.id];
      if (!q) return o;
      const known = made.get(q);
      if (known?.from === o) return known.to;
      const { equipment, ...rest } = q;
      const to: SceneObject = { ...o, ...rest, ...(o.equipment && equipment ? { equipment: { ...o.equipment, ...equipment } } : {}) };
      made.set(q, { from: o, to });
      return to;
    }),
    zones: base.zones.map((z): Zone => (p.zones[z.id] ? { ...z, ...p.zones[z.id] } : z)),
    hotspots: merge<Hotspot>(base.hotspots, p.hotspots, p.removed),
    bookmarks: merge<Bookmark>(base.bookmarks, p.bookmarks as Bookmark[], p.removed),
    presentations: merge<Presentation>(base.presentations, p.presentations as Presentation[], p.removed),
  };
}

interface Personal {
  patch: Patch | null;
  past: Patch[];
  /** False when the browser refuses storage, as in some private windows. */
  kept: boolean;
}
export const usePersonal = create<Personal>(() => ({ patch: null, past: [], kept: true }));

const key = (id: string) => `facility:${id}`;
export function loadPersonal(facility: string): Patch {
  let patch = emptyPatch(facility);
  try {
    const raw = localStorage.getItem(key(facility));
    const read = raw ? patchSchema.safeParse(JSON.parse(raw)) : null;
    if (read?.success && read.data.facility === facility) patch = read.data;
  } catch {
    usePersonal.setState({ kept: false });
  }
  usePersonal.setState({ patch, past: [] });
  return patch;
}
export function savePersonal(next: Patch, remember = true) {
  const { patch, past } = usePersonal.getState();
  let kept = true;
  try {
    localStorage.setItem(key(next.facility), JSON.stringify(next));
  } catch {
    kept = false;
  }
  usePersonal.setState({ patch: next, kept, past: remember && patch ? [...past.slice(-49), patch] : past });
}
export function undo() {
  const { past } = usePersonal.getState();
  const last = past[past.length - 1];
  if (!last) return;
  savePersonal(last, false);
  usePersonal.setState({ past: past.slice(0, -1) });
}
export const newId = (kind: string) => `${kind}-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
