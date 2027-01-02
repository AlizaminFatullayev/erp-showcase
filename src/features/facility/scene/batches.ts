import * as THREE from "three";
import type { Built } from "@/features/factory/core/builder";
import { assetKey, assets, seedOf } from "../assets";
import { siteProp } from "../assets/props";
import { siteBuilder, type SiteFinish } from "../engine/finishes";
import type { SiteMaterials } from "../engine/site-materials";
import type { SceneObject } from "../types";

const shapes = new Map<string, Built<SiteFinish>>();

/** Shape of an asset for its parameters. Built once, whatever the number of objects. */
export function shape(o: Pick<SceneObject, "asset" | "params">): Built<SiteFinish> {
  const key = assetKey(o.asset, o.params);
  let s = shapes.get(key);
  if (!s) {
    const def = assets[o.asset];
    if (!def) throw new Error(`Unknown asset "${o.asset}"`);
    const b = siteBuilder(false);
    def.build(b, o.params ?? {});
    shapes.set(key, (s = b.build()));
  }
  return s;
}
export function disposeShapes() {
  shapes.forEach((s) => s.meshes.forEach((m) => m.geometry.dispose()));
  shapes.clear();
}

export const matrixOf = (o: SceneObject, out = new THREE.Matrix4()) =>
  out.makeRotationY(o.ry ?? 0).scale(new THREE.Vector3().setScalar(o.scale ?? 1)).setPosition(o.at[0], o.at[1], o.at[2]);

const NO_RAY = () => {};
/** Light passes through these. */
const CLEAR = new Set<SiteFinish>(["glass", "emit", "lamp", "opal", "skylight", "window"]);

/**
 * Draws a list of objects with one call per shape and finish, however many there are.
 * `skip` leaves out objects that are drawn elsewhere, such as the machine being inspected.
 */
export function batch(objects: SceneObject[], materials: SiteMaterials, skip: ReadonlySet<string>) {
  const group = new THREE.Group();
  const near = new THREE.Group();
  group.add(near);
  const kinds = new Map<string, SceneObject[]>();
  const goods = new Map<string, THREE.Matrix4[]>();
  for (const o of objects) {
    if (o.hidden || skip.has(o.id)) continue;
    const key = assetKey(o.asset, o.params);
    if (!kinds.has(key)) kinds.set(key, []);
    kinds.get(key)!.push(o);
    const def = assets[o.asset];
    if (def?.goods) {
      const b = siteBuilder(false);
      def.goods(b, o.params ?? {}, seedOf(o.id));
      const m = matrixOf(o);
      for (const { prop, matrices } of b.build().instances) {
        if (!goods.has(prop)) goods.set(prop, []);
        goods.get(prop)!.push(...matrices.map((x) => x.premultiply(m)));
      }
    }
  }
  const put = (geometry: THREE.BufferGeometry, finish: SiteFinish, matrices: THREE.Matrix4[], to: THREE.Group, shadow: boolean) => {
    const mesh = new THREE.InstancedMesh(geometry, materials[finish], matrices.length);
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.computeBoundingSphere();
    mesh.castShadow = shadow && !CLEAR.has(finish);
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    if (finish === "glass") mesh.renderOrder = 2;
    to.add(mesh);
  };
  kinds.forEach((list) => {
    const def = assets[list[0].asset];
    const matrices = list.map((o) => matrixOf(o));
    for (const m of shape(list[0]).meshes) put(m.geometry, m.finish, matrices, def.near ? near : group, !def.flat);
  });
  goods.forEach((matrices, prop) => {
    for (const m of siteProp(prop).meshes) put(m.geometry, m.finish, matrices, prop === "bin" || prop === "drive" ? near : group, true);
  });
  return { group, near, dispose: () => group.traverse((m) => m instanceof THREE.InstancedMesh && m.dispose()) };
}

export const unpickable = (o: THREE.Object3D) => o.traverse((c) => void (c.raycast = NO_RAY));

/** Merged, static geometry: one mesh per finish. */
export function solid(built: Built<SiteFinish>, materials: SiteMaterials, shadow = true) {
  const g = new THREE.Group();
  for (const { finish, geometry } of built.meshes) {
    const mesh = new THREE.Mesh(geometry, materials[finish]);
    mesh.castShadow = shadow && !CLEAR.has(finish);
    mesh.receiveShadow = true;
    if (finish === "glass") mesh.renderOrder = 2;
    g.add(mesh);
  }
  return g;
}
