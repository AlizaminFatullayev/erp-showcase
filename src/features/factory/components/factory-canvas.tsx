"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { PCFShadowMap, type WebGLRenderer } from "three";
import { useFactoryStore } from "@/store/factory-store";
import { FactoryCameraController } from "../camera/factory-camera";
import { factoryClock } from "../core/clock";
import { StageCtx } from "../hooks/use-scope";
import { HotspotProjector } from "../interactions/hotspot-projector";
import { disposeProps } from "../objects/props";
import { FactoryScene } from "../scenes/factory-scene";
import type { Quality, ZoneId } from "../types";

const IDLE_AFTER = 14_000;

/**
 * The canvas renders on demand. This loop asks for frames only while machinery
 * should move: stage on screen, tab visible, visitor active, motion allowed.
 */
function Machinery({ running, quality }: { running: boolean; quality: Quality }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!running) return;
    const frame = quality === "high" ? 1000 / 40 : 1000 / 26;
    let raf = 0;
    let last = performance.now();
    let active = last;
    const wake = () => {
      const now = performance.now();
      if (now - active > IDLE_AFTER) {
        last = now;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(loop);
      }
      active = now;
    };
    const loop = (now: number) => {
      if (now - active > IDLE_AFTER) return;
      raf = requestAnimationFrame(loop);
      const dt = now - last;
      if (dt < frame - 2) return;
      last = now;
      factoryClock.t += Math.min(dt, 100) / 1000;
      invalidate();
    };
    raf = requestAnimationFrame(loop);
    const events = ["pointermove", "pointerdown", "keydown", "scroll", "touchmove"] as const;
    events.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    return () => {
      cancelAnimationFrame(raf);
      events.forEach((e) => window.removeEventListener(e, wake));
    };
  }, [running, quality, invalidate]);
  return null;
}

/** Drops resolution once if the device cannot keep up while something is moving. */
function ResolutionGuard({ onSlow }: { onSlow: () => void }) {
  const last = useRef(0);
  const slow = useRef(0);
  useFrame(() => {
    const now = performance.now();
    const gap = now - last.current;
    last.current = now;
    if (gap > 400 || slow.current < 0) return;
    slow.current = gap > 55 ? slow.current + 1 : Math.max(0, slow.current - 1);
    if (slow.current > 40) {
      slow.current = -1;
      onSlow();
    }
  });
  return null;
}

/** Reports the first frame that has actually been drawn. */
function Ready({ onReady }: { onReady: () => void }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidate();
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(onReady);
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [invalidate, onReady]);
  return null;
}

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
        <Machinery running={visible && !reducedMotion} quality={quality} />
        <ResolutionGuard onSlow={guard} />
        <Ready onReady={onReady} />
      </StageCtx>
    </Canvas>
  );
}
