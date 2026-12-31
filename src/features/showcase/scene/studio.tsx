"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { hallEnvironment } from "@/features/factory/core/environment";

/** Reflections and light. Shadows are drawn once and again only when `stamp` changes, because nothing moves by itself. */
export function Studio({ background, reach, mapSize = 2048, stamp, intensity = 1 }: { background: string; reach: number; mapSize?: number; stamp: unknown; intensity?: number }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const target = hallEnvironment(gl);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.85;
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [gl, scene]);
  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [gl, stamp, invalidate]);
  return (
    <>
      <color attach="background" args={[background]} />
      <hemisphereLight args={["#e9edf1", "#1f2124", 0.7 * intensity]} />
      <directionalLight position={[reach * 0.55, reach * 1.2, reach * 0.7]} intensity={2.6 * intensity} color="#fff8ee" castShadow shadow-mapSize={[mapSize, mapSize]} shadow-bias={-0.0006} shadow-normalBias={reach * 0.002}>
        <orthographicCamera attach="shadow-camera" args={[-reach, reach, reach, -reach, 0.1, reach * 3.4]} />
      </directionalLight>
      <directionalLight position={[-reach, reach * 0.6, -reach]} intensity={0.9 * intensity} color="#d5dee8" />
    </>
  );
}
