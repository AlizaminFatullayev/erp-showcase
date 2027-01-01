import { writeFileSync } from "node:fs";
import { victusWorks } from "@/data/facilities/victus-works";
import { assets, seedOf } from "@/features/facility/assets";
import { siteProp } from "@/features/facility/assets/props";
import { shells } from "@/features/facility/engine/buildings";
import { siteBuilder, siteTable, type SiteFinish } from "@/features/facility/engine/finishes";
import { matrixOf, shape } from "@/features/facility/scene/batches";
import { readLibraryFile } from "./library-node";
import type { Built } from "@/features/factory/core/builder";

/** Writes the whole facility as the browser builds it, for light baking and reference pictures in Blender. */
export async function run(out: string) {
  await readLibraryFile("public/models/facility/plant.glb");
  const bytes: Buffer[] = [];
  let at = 0;
  const put = (a: Float32Array) => {
    const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength);
    bytes.push(b);
    at += b.length;
    return [at - b.length, a.length];
  };
  const shapes: { id: string; meshes: { finish: string; pos: number[]; col: number[] }[] }[] = [];
  const places: { shape: string; layer?: string; building?: string; zone?: string; at: number[] }[] = [];
  const seen = new Set<string>();
  const add = (id: string, built: Built<SiteFinish>) => {
    if (seen.has(id)) return;
    seen.add(id);
    shapes.push({ id, meshes: built.meshes.map(({ finish, geometry }) => { const g = geometry.index ? geometry.toNonIndexed() : geometry; const c = g.attributes.color, col = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) col.set([c.getX(i), c.getY(i), c.getZ(i)], i * 3); const p = g.attributes.position, pos = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) pos.set([p.getX(i), p.getY(i), p.getZ(i)], i * 3); return { finish, pos: put(pos), col: put(col) }; }) });
  };
  for (const s of victusWorks.buildings.flatMap(shells)) {
    const id = `shell:${s.building}:${s.layer}:${s.floor ?? ""}`;
    const b = siteBuilder(false);
    s.build(b);
    add(id, b.build());
    places.push({ shape: id, layer: s.layer, building: s.building, at: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] });
  }
  for (const o of victusWorks.objects) {
    const id = `${o.asset}${JSON.stringify(o.params ?? {})}`;
    add(id, shape(o));
    const m = matrixOf(o);
    places.push({ shape: id, building: o.building, zone: o.zone, at: m.toArray() });
    const goods = assets[o.asset].goods;
    if (!goods) continue;
    const b = siteBuilder(false);
    goods(b, o.params ?? {}, seedOf(o.id));
    for (const { prop, matrices } of b.build().instances) {
      add(`prop:${prop}`, siteProp(prop));
      for (const x of matrices) places.push({ shape: `prop:${prop}`, building: o.building, zone: o.zone, at: x.premultiply(m).toArray() });
    }
  }
  writeFileSync(`${out}.bin`, Buffer.concat(bytes));
  writeFileSync(`${out}.json`, JSON.stringify({ palette: siteTable, buildings: victusWorks.buildings, shapes, places }));
  console.log(`${shapes.length} shapes, ${places.length} places, ${(at / 1e6).toFixed(1)} MB`);
}
