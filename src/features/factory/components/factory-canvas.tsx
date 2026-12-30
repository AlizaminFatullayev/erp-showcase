"use client";

import { Canvas } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { PCFShadowMap, type WebGLRenderer } from "three";
import { useFactoryStore } from "@/store/factory-store";
import { FactoryCameraController } from "../camera/factory-camera";
import { factoryClock } from "../core/clock";
import { StageCtx } from "../hooks/use-scope";
import { HotspotProjector } from "../interactions/hotspot-projector";
import { disposeProps } from "../objects/props";
import { RenderEffects } from "../scenes/render-effects";
import { FactoryScene } from "../scenes/factory-scene";
import type { Quality, ZoneId } from "../types";
import { Machinery, Ready, ResolutionGuard } from "./frame-loop";

export interface FactoryCanvasProps {
  only?: ZoneId;
  embedded?: boolean;
  quality: Quality;
  reducedMotion: boolean;
  visible: boolean;
  onReady: () => void;
  onLost: () => void;
}

export default function FactoryCanvas({ only, embedded, quality, reducedMotion, visible, onReady, onLost }: FactoryCanvasProps) {
  const [slow, setSlow] = useState(false);
  const stage = useMemo(() => ({ quality, reducedMotion, only }), [quality, reducedMotion, only]);
  const pointer = useFactoryStore((s) => s.hovered !== null || s.hoveredPart !== null);
  const [guard] = useState(() => () => setSlow(true));

  useEffect(() => () => disposeProps(), []);

  const rich = quality === "high" && !slow;
  const maxDpr = slow ? 1 : quality === "high" ? 1.75 : 1.4;

  return (
    <Canvas
      frameloop="demand"
      dpr={[1, maxDpr]}
      shadows={quality === "high" ? { type: PCFShadowMap } : false}
      gl={{ antialias: true, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 26, near: 1, far: 500, position: [60, 60, 90] }}
      style={{ cursor: pointer ? "pointer" : "grab" }}
      aria-hidden
      tabIndex={-1}
      onCreated={({ gl }: { gl: WebGLRenderer }) => {
        gl.toneMappingExposure = 1.12;
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onLost();
        });
      }}
      onPointerMissed={() => {
        const s = useFactoryStore.getState();
        if (s.inspecting) s.selectPart(null);
      }}
    >
      <StageCtx value={stage}>
        <FactoryScene only={only} />
        <FactoryCameraController embedded={embedded} />
        <HotspotProjector />
        <Machinery clock={factoryClock} running={visible && !reducedMotion} quality={quality} />
        {rich && <RenderEffects />}
        <ResolutionGuard onSlow={guard} />
        <Ready onReady={onReady} />
      </StageCtx>
    </Canvas>
  );
}
