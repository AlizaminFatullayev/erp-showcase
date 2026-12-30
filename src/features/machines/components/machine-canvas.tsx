"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { PCFShadowMap, type WebGLRenderer } from "three";
import { Machinery, Ready, ResolutionGuard } from "@/features/factory/components/frame-loop";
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
  /** Share of the width covered by the panel on the right. */
  inset: number;
  callouts: boolean;
  onReady: () => void;
  onLost: () => void;
}

export default function MachineCanvas({ slug, quality, reducedMotion, visible, inset, callouts, onReady, onLost }: MachineCanvasProps) {
  const model = models[slug];
  const [slow, setSlow] = useState(false);
  const [guard] = useState(() => () => setSlow(true));
  const [anchors] = useState<Anchors>(() => new Map());
  const stage = useMemo(() => ({ quality, reducedMotion }), [quality, reducedMotion]);
  const playing = useMachineStore((s) => s.playing);
  const pointer = useMachineStore((s) => s.hovered !== null);
  const rich = quality === "high" && !slow;

  useEffect(() => () => disposeProps(), []);

  return (
    <Canvas
      frameloop="demand"
      dpr={[1, slow ? 1 : quality === "high" ? 1.75 : 1.5]}
      shadows={quality === "high" ? { type: PCFShadowMap } : false}
      gl={{ antialias: true, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 24, near: 0.1, far: 120, position: [8, 5, 14] }}
      style={{ cursor: pointer ? "pointer" : "grab", touchAction: "pan-y" }}
      aria-hidden
      tabIndex={-1}
      onCreated={({ gl }: { gl: WebGLRenderer }) => {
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
        {rich && <RenderEffects mirror={0} mirrorScale={0.5} bloom={0.36} threshold={1.7} />}
        <Machinery clock={machineMotion} running={visible && playing} quality={quality} idleAfter={40_000} />
        <ResolutionGuard onSlow={guard} />
        <Ready onReady={onReady} />
      </StageCtx>
    </Canvas>
  );
}
