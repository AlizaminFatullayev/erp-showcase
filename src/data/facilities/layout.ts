import type { SceneObject, Status, Vec3 } from "@/features/facility/types";
import { equipment } from "./specs";

/** Writes scene objects with stable, readable ids: zone, kind, running number. */
export class Layout {
  readonly objects: SceneObject[] = [];
  private zone = "site";
  private building?: string;
  private floor?: string;
  private base = 0;
  private counts = new Map<string, number>();
  private tags = new Map<string, number>();

  /** Everything added afterwards belongs here. `y` is the floor level. */
  in(zone: string, building?: string, floor?: string, y = 0) {
    Object.assign(this, { zone, building, floor, base: y });
    return this;
  }

  add(asset: string, x: number, z: number, o: { ry?: number; y?: number; name?: string; p?: SceneObject["params"]; scale?: number } = {}) {
    const key = `${this.zone}.${asset}`;
    const no = (this.counts.get(key) ?? 0) + 1;
    this.counts.set(key, no);
    this.objects.push({
      id: `${key}.${String(no).padStart(2, "0")}`,
      asset,
      name: o.name ?? title(asset),
      at: [x, this.base + (o.y ?? 0), z],
      ...(o.ry ? { ry: o.ry } : {}),
      ...(o.scale ? { scale: o.scale } : {}),
      zone: this.zone,
      ...(this.building ? { building: this.building } : {}),
      ...(this.floor ? { floor: this.floor } : {}),
      ...(o.p ? { params: o.p } : {}),
    });
    return this;
  }

  /** A machine with a plant number, a data sheet and an inside. */
  machine(model: string, x: number, z: number, ry = 0, status: Status = "running", utilisation = 78) {
    const no = (this.tags.get(model) ?? 0) + 1;
    this.tags.set(model, no);
    const { name, info } = equipment(model, no, status, utilisation);
    this.objects.push({ id: info.tag.toLowerCase(), asset: model, name: `${name} ${info.tag}`, at: [x, this.base, z] as Vec3, ...(ry ? { ry } : {}), zone: this.zone, ...(this.building ? { building: this.building } : {}), equipment: info });
    return this;
  }

  each(list: readonly number[], fn: (v: number, i: number) => void) {
    list.forEach(fn);
    return this;
  }
}

const title = (s: string) => (s[0].toUpperCase() + s.slice(1)).replace(/-/g, " ");

/** Evenly spaced numbers, both ends included. */
export const range = (from: number, to: number, step: number) => {
  const out: number[] = [];
  for (let v = from; step > 0 ? v <= to + 1e-6 : v >= to - 1e-6; v += step) out.push(Math.round(v * 1000) / 1000);
  return out;
};
