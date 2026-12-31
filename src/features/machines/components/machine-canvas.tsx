"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PCFShadowMap, type Scene, type WebGLRenderer } from "three";
import { Boot, Machinery, Pace } from "@/features/factory/components/frame-loop";
import { tiers } from "@/features/factory/core/tiers";
import { StageCtx } from "@/features/factory/hooks/use-scope";
import { disposeProps } from "@/features/factory/objects/props";
import { RenderEffects } from "@/features/factory/scenes/render-effects";
import type { Quality } from "@/features/factory/types";
import { machineMotion, useMachineStore } from "@/store/machine-store";
import { models } from "../models";
import { Callouts } from "../scene/callouts";
import { MachineCamera } from "../scene/machine-camera";
import { Plinth } from "../scene/plinth";
import { Studio } from "../scene/studio-light";
import { Subject } from "../scene/subject";
import type { Anchors, MachineModel, MachineSlug } from "../types";

/** Tells the page which step of the working cycle is running. */
function StepReporter({ model }: { model: MachineModel }) {
  useFrame(() => {
    const t = machineMotion.t % model.cycle;
    let i = 0;
    while (i + 1 < model.steps.length && model.steps[i + 1].at <= t) i++;
    useMachineStore.getState().setStep(i);
  });
  return null;
}

export interface MachineCanvasProps {
  slug: MachineSlug;
  quality: Quality;
  reducedMotion: boolean;
  visible: boolean;
  /** Always draw the full picture. For rendering stills. */
  fixed?: boolean;
  /** Share of the width covered by the panel on the right. */
  inset: number;
  callouts: boolean;
  onReady: () => void;
  onLost: () => void;
}

export default function MachineCanvas({ slug, quality, reducedMotion, visible, fixed, inset, callouts, onReady, onLost }: MachineCanvasProps) {
  const model = models[slug];
  const steps = tiers(quality);
  const [tier, setTier] = useState(0);
  const [live, setLive] = useState(false);
  const start = useCallback(() => {
    setLive(true);
    onReady();
  }, [onReady]);
  const [anchors] = useState<Anchors>(() => new Map());
  const stage = useMemo(() => ({ quality, reducedMotion }), [quality, reducedMotion]);
  const playing = useMachineStore((s) => s.playing);
  const pointer = useMachineStore((s) => s.hovered !== null);
  const step = steps[tier];
  const rich = quality === "high";

  useEffect(() => () => disposeProps(), []);

  return (
    <Canvas
      frameloop={live ? "demand" : "never"}
      dpr={[Math.min(1, step.dpr), step.dpr]}
      shadows={quality === "high" ? { type: PCFShadowMap } : false}
      gl={{ antialias: !rich, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 24, near: 0.1, far: 120, position: [8, 5, 14] }}
      // The orbit controls claim every touch; vertical swipes belong to the page.
      className="touch-pan-y!"
      style={{ cursor: pointer ? "pointer" : "grab" }}
      aria-hidden
      tabIndex={-1}
      onCreated={({ gl, scene }: { gl: WebGLRenderer; scene: Scene }) => {
        scene.userData.composed = rich;
        gl.toneMappingExposure = 1.1;
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onLost();
        });
      }}
      onPointerMissed={() => useMachineStore.getState().select(null)}
    >
      <StageCtx value={stage}>
        <Studio quality={quality} reach={Math.max(...model.size)} />
        <Plinth radius={Math.hypot(model.size[0], model.size[2]) / 2} />
        <Subject model={model} anchors={anchors} />
        <MachineCamera model={model} anchors={anchors} inset={inset} />
        {callouts && <Callouts anchors={anchors} inset={inset} />}
        <StepReporter model={model} />
        {rich && <RenderEffects mirrorScale={step.mirror} bloom={step.bloom ? 0.12 : 0} threshold={1.7} samples={step.samples} />}
        <Machinery clock={machineMotion} running={live && visible && playing} />
        <Boot built tier={tier} last={steps.length - 1} fixed={fixed} onTier={setTier} onReady={start} />
        {live && !fixed && <Pace tier={tier} last={steps.length - 1} onTier={setTier} />}
      </StageCtx>
    </Canvas>
  );
}
