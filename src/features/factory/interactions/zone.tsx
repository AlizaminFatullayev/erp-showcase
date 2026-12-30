"use client";

import type { ThreeEvent } from "@react-three/fiber";
import { useRef, type ReactNode } from "react";
import type { Group } from "three";
import { useFactoryStore } from "@/store/factory-store";
import type { BuildFn } from "../core/builder";
import { getZone } from "../data/zones";
import { MaterialsCtx, useScope, useStage, ZoneCtx } from "../hooks/use-scope";
import { Geo } from "../objects/geo";
import { ZoneBatch } from "../scenes/zone-batch";
import type { ZoneId } from "../types";

/** Shell shared by every factory area: placement, look, and the overview's pointer target. */
export function Zone({ id, base, children }: { id: ZoneId; base: BuildFn; children: ReactNode }) {
  const zone = getZone(id);
  const ref = useRef<Group>(null);
  const materials = useScope(ref, id);
  const { only } = useStage();
  const overview = useFactoryStore((s) => !s.inspecting && s.phase !== "journey") && !only;
  const close = useFactoryStore((s) => s.inspecting && s.selected === id);
  const { hover, select } = useFactoryStore.getState();

  return (
    <group ref={ref} position={zone.position}>
      <ZoneCtx value={id}>
        <MaterialsCtx value={materials}>
          <Geo build={base} />
          {children}
        </MaterialsCtx>
      </ZoneCtx>
      {!only && <ZoneBatch zone={ref} materials={materials} close={close} />}
      {overview && (
        <mesh
          visible={false}
          position-y={zone.hitHeight / 2}
          onPointerOver={(e) => {
            e.stopPropagation();
            hover(id);
          }}
          onPointerOut={() => {
            if (useFactoryStore.getState().hovered === id) hover(null);
          }}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            if (e.delta > 6) return;
            e.stopPropagation();
            select(id);
            if (useFactoryStore.getState().phase === "hero")
              document.getElementById("explore")?.scrollIntoView({ behavior: "smooth" });
          }}
        >
          <boxGeometry args={[zone.size[0], zone.hitHeight, zone.size[1]]} />
        </mesh>
      )}
    </group>
  );
}
