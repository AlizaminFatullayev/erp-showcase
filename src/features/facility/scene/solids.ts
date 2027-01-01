import * as THREE from "three";
import { assets } from "../assets";
import type { Building, Facility, Side } from "../types";
import { matrixOf, shape } from "./batches";

/** Everything a person on foot would bump into, as boxes aligned with the site axes. */
export interface Solid {
  x0: number; z0: number; x1: number; z1: number; y0: number; y1: number;
}

const PASS = new Set(["mezzanine", "sign", "bridge", "canopy", "terrace", "pipe-bridge", "person", "lamp-post"]);

export function solids(facility: Facility): Solid[] {
  const list: Solid[] = [];
  for (const b of facility.buildings) walls(b, list);
  const box = new THREE.Box3();
  const m = new THREE.Matrix4();
  for (const o of facility.objects) {
    const def = assets[o.asset];
    if (o.hidden || !def || def.flat || PASS.has(o.asset)) continue;
    box.copy(shape(o).bounds);
    if (box.isEmpty()) {
      if (o.asset !== "rows") continue;
      const p = o.params ?? {};
      const [w, d] = [Number(p.cols ?? 1) * Number(p.gx ?? 1.4), Number(p.rows ?? 1) * Number(p.gz ?? 1.25)];
      box.set(new THREE.Vector3(-w / 2, 0, -d / 2), new THREE.Vector3(w / 2, 1.4, d / 2));
    } else if (o.asset === "rows") box.max.y = 1.4;
    box.applyMatrix4(matrixOf(o, m));
    list.push({ x0: box.min.x, z0: box.min.z, x1: box.max.x, z1: box.max.z, y0: box.min.y, y1: box.max.y });
  }
  return list;
}

function walls(b: Building, list: Solid[]) {
  const [x0, z0, x1, z1] = b.box;
  const y1 = b.floors ? 99 : b.height;
  const put = (side: Side, a: number, c: number) => {
    if (c - a < 0.05) return;
    const t = 0.25;
    if (side === "n" || side === "s") {
      const z = side === "n" ? z0 : z1;
      list.push({ x0: x0 + a, x1: x0 + c, z0: z - t, z1: z + t, y0: -2, y1 });
    } else {
      const x = side === "w" ? x0 : x1;
      list.push({ x0: x - t, x1: x + t, z0: z0 + a, z1: z0 + c, y0: -2, y1 });
    }
  };
  for (const side of ["n", "s", "e", "w"] as Side[]) {
    const len = side === "n" || side === "s" ? x1 - x0 : z1 - z0;
    if (b.floors) {
      // the offices are entered through the middle of the south front
      if (side === "s") {
        put(side, 0, len / 2 - 2);
        put(side, len / 2 + 2, len);
      } else put(side, 0, len);
      continue;
    }
    const wall = b.walls[side];
    if (!wall) continue;
    let u = 0;
    for (const q of [...(wall.openings ?? [])].sort((a, c) => a.at - c.at)) {
      if (q.closed || q.y || q.kind === "void") continue;
      put(side, u, q.at - q.w / 2);
      u = q.at + q.w / 2;
    }
    put(side, u, len);
  }
}

/** Free spot nearest to a point, searched in widening rings. */
export function freeSpot(list: Solid[], x: number, z: number, y = 0, r = 0.5): [number, number] {
  const hit = (px: number, pz: number) => list.some((s) => y + 1.5 > s.y0 && y + 0.3 < s.y1 && px > s.x0 - r && px < s.x1 + r && pz > s.z0 - r && pz < s.z1 + r);
  for (let k = 0; k < 60; k++) {
    const rad = k * 0.5;
    for (let i = 0; i < Math.max(1, k * 5); i++) {
      const a = (i / Math.max(1, k * 5)) * Math.PI * 2;
      const [px, pz] = [x + Math.cos(a) * rad, z + Math.sin(a) * rad];
      if (!hit(px, pz)) return [px, pz];
    }
  }
  return [x, z];
}
