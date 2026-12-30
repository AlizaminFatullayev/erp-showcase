"use client";

import { type ThreeEvent } from "@react-three/fiber";
import { useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import { Vector3, type Group } from "three";
import { useFactoryStore } from "@/store/factory-store";
import { partAnchors } from "../core/clock";
import type { BuildFn } from "../core/builder";
import { MaterialsCtx, useScope, ZoneCtx } from "../hooks/use-scope";
import { Meshes, useBuilt } from "../objects/geo";
import type { Vec3 } from "../types";

const noop: BuildFn = () => {};

interface PartProps {
  id: string;
  build?: BuildFn;
  position?: Vec3;
  rotation?: number;
  /** Moving equipment, drawn with this part's materials. */
  children?: ReactNode;
}

/**
 * A selectable sub-component of a zone. In the overview it behaves as scenery;
 * in the inspection scene it can be hovered, focused and selected.
 */
export function Part({ id, build = noop, position = [0, 0, 0], rotation = 0, children }: PartProps) {
  const zone = useContext(ZoneCtx)!;
  const ref = useRef<Group>(null);
  const materials = useScope(ref, zone, id);
  const built = useBuilt(build);
  const live = useFactoryStore((s) => s.inspecting && s.selected === zone);
  const { selectPart, hoverPart } = useFactoryStore.getState();

  const hit = useMemo(() => {
    const size = built.bounds.getSize(new Vector3());
    const centre = built.bounds.getCenter(new Vector3());
    return { size, centre };
  }, [built]);

  useEffect(() => {
    const g = ref.current!;
    g.updateWorldMatrix(true, false);
    const p = new Vector3(hit.centre.x, built.bounds.max.y + 0.35, hit.centre.z).applyMatrix4(g.matrixWorld);
    const key = `${zone}/${id}`;
    partAnchors.set(key, p);
    return () => {
      partAnchors.delete(key);
    };
  }, [zone, id, hit, built]);

  return (
    <group ref={ref} position={position} rotation-y={rotation}>
      <MaterialsCtx value={materials}>
        <Meshes built={built} />
        {children}
      </MaterialsCtx>
      {live && (
        <mesh
          visible={false}
          position={hit.centre}
          onPointerOver={(e) => {
            e.stopPropagation();
            hoverPart(id);
          }}
          onPointerOut={() => hoverPart(null)}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            if (e.delta > 6) return;
            e.stopPropagation();
            selectPart(id);
          }}
        >
          <boxGeometry args={[hit.size.x + 0.2, hit.size.y + 0.2, hit.size.z + 0.2]} />
        </mesh>
      )}
    </group>
  );
}
