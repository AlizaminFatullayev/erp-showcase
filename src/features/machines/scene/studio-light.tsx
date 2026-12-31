"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { hallEnvironment } from "@/features/factory/core/environment";
import type { Quality } from "@/features/factory/types";

/** Dark hall reflections with a cool key, a white edge light and a warm kicker. */
export function Studio({ quality, reach }: { quality: Quality; reach: number }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const target = hallEnvironment(gl);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.72;
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [gl, scene]);
  return (
    <>
      <color attach="background" args={["#09090a"]} />
      <hemisphereLight args={["#e3e7eb", "#131416", 0.5]} />
      <directionalLight position={[3.5, 8, 6]} intensity={2.1} color="#fbfaf7" castShadow={quality === "high"} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02}>
        <orthographicCamera attach="shadow-camera" args={[-reach, reach, reach, -reach, 0.5, 24]} />
      </directionalLight>
      <directionalLight position={[-7, 4, -6]} intensity={2.1} color="#e2e9f2" />
      <directionalLight position={[8, 2.5, -3]} intensity={1.1} color="#f3dcc0" />
    </>
  );
}
