"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { hallEnvironment } from "../core/environment";
import { world } from "../core/world";
import { getZone } from "../data/zones";
import { useStage } from "../hooks/use-scope";
import type { ZoneId } from "../types";
import { ExposeInvalidate, FactoryBuilding, FactoryRoof, Ground } from "./building";
import { JourneyTrace } from "./journey-trace";
import { zoneScenes } from "./registry";

/** Reflections for painted and bare metal, generated once on the GPU instead of downloaded. */
export function StudioReflections({ intensity = 0.62 }: { intensity?: number }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const target = hallEnvironment(gl);
    scene.environment = target.texture;
    scene.environmentIntensity = intensity;
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [gl, scene, intensity]);
  return null;
}

function Lighting({ only }: { only?: ZoneId }) {
  const { quality } = useStage();
  const centre = only ? getZone(only).position : ([0, 0, 0] as const);
  const reach = only ? 15 : 50;
  const map = quality === "high" ? 2048 : 1024;
  const target = useMemo(() => new THREE.Object3D(), []);
  return (
    <>
      <hemisphereLight args={["#c4dcf2", "#1b2229", 0.55]} />
      <primitive object={target} position={centre} />
      <directionalLight
        position={[centre[0] - 26, 58, centre[2] + 24]}
        target={target}
        intensity={2.1}
        color="#e8f1ff"
        castShadow={quality === "high"}
        shadow-mapSize={[map, map]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.06}
      >
        <orthographicCamera attach="shadow-camera" args={[-reach, reach, reach, -reach, 1, 140]} />
      </directionalLight>
      <directionalLight position={[40, 30, -30]} intensity={0.8} color="#7fb4e6" />
    </>
  );
}

/** Lamp pools are part of the surface shader; this switches them on for the whole hall. */
function Pools() {
  const { quality } = useStage();
  useEffect(() => {
    world.uPools.value = quality === "high" ? 1 : 0;
    return () => {
      world.uPools.value = 0;
    };
  }, [quality]);
  return null;
}

/** Composition root of the 3D world: the whole plant, or a single zone for solution pages. */
export function FactoryScene({ only, onBuilt }: { only?: ZoneId; onBuilt?: () => void }) {
  const ids = useMemo(() => (only ? [only] : (Object.keys(zoneScenes) as ZoneId[])), [only]);
  const [count, setCount] = useState(0);
  // One zone at a time, so building the plant never holds up scrolling or clicks.
  useEffect(() => {
    if (count === ids.length) {
      onBuilt?.();
      return;
    }
    const id = setTimeout(() => setCount(count + 1), 0);
    return () => clearTimeout(id);
  }, [count, ids, onBuilt]);
  return (
    <>
      <color attach="background" args={["#090a0b"]} />
      <StudioReflections />
      <Lighting only={only} />
      <ExposeInvalidate />
      {!only && (
        <>
          <Ground />
          <FactoryBuilding />
          <FactoryRoof />
          <JourneyTrace />
          <Pools />
        </>
      )}
      {ids.slice(0, count).map((id) => {
        const Scene = zoneScenes[id];
        return <Scene key={id} />;
      })}
    </>
  );
}
