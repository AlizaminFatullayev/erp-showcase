"use client";

import { Canvas } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PCFShadowMap, type Scene, type WebGLRenderer } from "three";
import { useFactoryStore } from "@/store/factory-store";
import { FactoryCameraController } from "../camera/factory-camera";
import { factoryClock } from "../core/clock";
import { tiers } from "../core/tiers";
import { StageCtx } from "../hooks/use-scope";
import { HotspotProjector } from "../interactions/hotspot-projector";
import { disposeProps } from "../objects/props";
import { RenderEffects } from "../scenes/render-effects";
import { FactoryScene } from "../scenes/factory-scene";
import type { Quality, ZoneId } from "../types";
import { Boot, Machinery, Pace, Shadows } from "./frame-loop";

export interface FactoryCanvasProps {
  only?: ZoneId;
  embedded?: boolean;
  quality: Quality;
  reducedMotion: boolean;
  visible: boolean;
  /** Always draw the full picture. For rendering stills. */
  fixed?: boolean;
  onReady: () => void;
  onLost: () => void;
}

export default function FactoryCanvas({ only, embedded, quality, reducedMotion, visible, fixed, onReady, onLost }: FactoryCanvasProps) {
  const steps = tiers(quality);
  const [tier, setTier] = useState(0);
  const [built, setBuilt] = useState(false);
  const [live, setLive] = useState(false);
  const stage = useMemo(() => ({ quality, reducedMotion, only }), [quality, reducedMotion, only]);
  const pointer = useFactoryStore((s) => s.hovered !== null || s.hoveredPart !== null);
  const inspecting = useFactoryStore((s) => (s.inspecting ? s.selected : null));
  const onBuilt = useCallback(() => setBuilt(true), []);
  const start = useCallback(() => {
    setLive(true);
    onReady();
  }, [onReady]);

  useEffect(() => () => disposeProps(), []);

  const step = steps[tier];
  const rich = quality === "high";

  return (
    <Canvas
      frameloop={live ? "demand" : "never"}
      dpr={[Math.min(1, step.dpr), step.dpr]}
      shadows={quality === "high" ? { type: PCFShadowMap } : false}
      gl={{ antialias: !rich, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 26, near: 1, far: 500, position: [60, 60, 90] }}
      style={{ cursor: pointer ? "pointer" : "grab" }}
      aria-hidden
      tabIndex={-1}
      onCreated={({ gl, scene }: { gl: WebGLRenderer; scene: Scene }) => {
        scene.userData.composed = rich;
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
        <FactoryScene only={only} onBuilt={onBuilt} />
        <FactoryCameraController embedded={embedded} />
        <HotspotProjector />
        <Machinery clock={factoryClock} running={live && visible && !reducedMotion} />
        {rich && <RenderEffects mirrorScale={step.mirror} bloom={step.bloom ? 0.14 : 0} samples={step.samples} />}
        {rich && built && <Shadows live={step.liveShadows || !!inspecting || !!only} stamp={inspecting ?? ""} />}
        <Boot built={built} tier={tier} last={steps.length - 1} fixed={fixed} onTier={setTier} onReady={start} />
        {live && !fixed && <Pace tier={tier} last={steps.length - 1} onTier={setTier} />}
      </StageCtx>
    </Canvas>
  );
}
