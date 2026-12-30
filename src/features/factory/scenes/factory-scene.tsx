"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { getZone } from "../data/zones";
import { useStage } from "../hooks/use-scope";
import type { ZoneId } from "../types";
import { ExposeInvalidate, FactoryBuilding, FactoryFloor, FactoryRoof, Ground } from "./building";
import { JourneyTrace } from "./journey-trace";
import { zoneScenes } from "./registry";

/** Reflections for painted and bare metal, generated once on the GPU instead of downloaded. */
export function StudioReflections() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = pmrem.fromScene(room, 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.34;
    room.dispose();
    pmrem.dispose();
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [gl, scene]);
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
      <hemisphereLight args={["#dfe9ea", "#2a2c2a", 0.75]} />
      <primitive object={target} position={centre} />
      <directionalLight
        position={[centre[0] - 26, 58, centre[2] + 24]}
        target={target}
        intensity={2.5}
        color="#fff1da"
        castShadow={quality === "high"}
        shadow-mapSize={[map, map]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.06}
      >
        <orthographicCamera attach="shadow-camera" args={[-reach, reach, reach, -reach, 1, 140]} />
      </directionalLight>
      <directionalLight position={[40, 30, -30]} intensity={0.55} color="#a8c6cf" />
    </>
  );
}

/** Composition root of the 3D world: the whole plant, or a single zone for solution pages. */
export function FactoryScene({ only }: { only?: ZoneId }) {
  const ids = only ? [only] : (Object.keys(zoneScenes) as ZoneId[]);
  return (
    <>
      <color attach="background" args={["#090a0b"]} />
      <StudioReflections />
      <Lighting only={only} />
      <ExposeInvalidate />
      {!only && (
        <>
          <Ground />
          <FactoryFloor />
          <FactoryBuilding />
          <FactoryRoof />
          <JourneyTrace />
        </>
      )}
      {ids.map((id) => {
        const Scene = zoneScenes[id];
        return <Scene key={id} />;
      })}
    </>
  );
}
