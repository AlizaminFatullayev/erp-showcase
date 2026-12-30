"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { MaterialSet } from "../core/materials";
import type { Finish } from "../core/palette";
import { castsShadow, noRaycast } from "../objects/geo";

/** Repeated props with fewer vertices than this in total are cheaper merged than drawn on their own. */
const MERGE_BELOW = 24_000;

/**
 * From a distance a zone is scenery: its equipment is drawn as one mesh per surface
 * finish instead of dozens of selectable parts. The parts take over when the zone opens.
 */
export function ZoneBatch({ zone, materials, close }: { zone: RefObject<THREE.Group | null>; materials: MaterialSet; close: boolean }) {
  const far = useRef<THREE.Group>(null);
  const near = useRef<THREE.Object3D[]>([]);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    const root = zone.current!;
    const holder = far.current!;
    root.updateWorldMatrix(true, true);
    const inverse = root.matrixWorld.clone().invert();
    const merged = new Map<Finish, THREE.BufferGeometry[]>();
    const repeated = new Map<string, { geometry: THREE.BufferGeometry; finish: Finish; matrices: THREE.Matrix4[] }>();
    const found: THREE.Object3D[] = [];

    const visit = (o: THREE.Object3D) => {
      if (o === holder || o.userData.moving) return;
      const finish = o.userData.finish as Finish | undefined;
      if (finish && o instanceof THREE.Mesh) {
        found.push(o);
        const local = inverse.clone().multiply(o.matrixWorld);
        const key = `${o.geometry.uuid}|${finish}`;
        if (!repeated.has(key)) repeated.set(key, { geometry: o.geometry, finish, matrices: [] });
        const list = repeated.get(key)!.matrices;
        if (o instanceof THREE.InstancedMesh)
          for (let i = 0; i < o.count; i++) {
            const m = new THREE.Matrix4();
            o.getMatrixAt(i, m);
            list.push(m.premultiply(local));
          }
        else list.push(local);
      }
      o.children.forEach(visit);
    };
    visit(root);

    const owned: THREE.BufferGeometry[] = [];
    const add = (mesh: THREE.Mesh, finish: Finish) => {
      mesh.castShadow = castsShadow(finish);
      mesh.receiveShadow = finish !== "emit";
      mesh.raycast = noRaycast;
      mesh.matrixAutoUpdate = false;
      holder.add(mesh);
    };
    repeated.forEach(({ geometry, finish, matrices }) => {
      if (matrices.length === 1 || geometry.attributes.position.count * matrices.length < MERGE_BELOW) {
        if (!merged.has(finish)) merged.set(finish, []);
        matrices.forEach((m) => merged.get(finish)!.push(geometry.clone().applyMatrix4(m)));
        return;
      }
      const mesh = new THREE.InstancedMesh(geometry, materials[finish], matrices.length);
      matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.computeBoundingSphere();
      add(mesh, finish);
    });
    merged.forEach((list, finish) => {
      const geometry = mergeGeometries(list)!;
      list.forEach((g) => g.dispose());
      owned.push(geometry);
      add(new THREE.Mesh(geometry, materials[finish]), finish);
    });
    near.current = found;
    return () => {
      found.forEach((o) => (o.visible = true));
      holder.children.forEach((c) => c instanceof THREE.InstancedMesh && c.dispose());
      holder.clear();
      owned.forEach((g) => g.dispose());
    };
  }, [zone, materials]);

  useEffect(() => {
    const show = (parts: boolean) => {
      near.current.forEach((o) => (o.visible = parts));
      far.current!.visible = !parts;
      invalidate();
    };
    if (close) return show(true);
    // Wait until parts have settled back: highlights faded, machines reassembled.
    const settled = near.current[0]?.visible && !far.current!.visible;
    if (!settled) return show(false);
    const id = setTimeout(() => show(false), 1500);
    return () => clearTimeout(id);
  }, [close, zone, materials, invalidate]);

  return <group ref={far} />;
}
