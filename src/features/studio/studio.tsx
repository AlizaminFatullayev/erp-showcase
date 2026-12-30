"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { hotspotElements, partAnchors, stageMotion } from "@/features/factory/core/clock";
import { zones } from "@/features/factory/data/zones";
import { useFactoryStore } from "@/store/factory-store";

const FactoryCanvas = dynamic(() => import("@/features/factory/components/factory-canvas"), { ssr: false });
const VignetteStage = dynamic(() => import("./vignettes").then((m) => m.VignetteStage), { ssr: false });
const noop = () => {};

/** Bare stage that scripts/render-stills.mjs drives to produce the still images. */
export function Studio({ vignette, embedded }: { vignette?: string; embedded: boolean }) {
  useEffect(() => {
    Object.assign(window, { studio: { store: useFactoryStore, stageMotion, hotspotElements, partAnchors, zones } });
  }, []);
  return (
    <div className="fixed inset-0 z-[90] bg-ink">
      {vignette ? <VignetteStage id={vignette} /> : <FactoryCanvas embedded={embedded} quality="high" reducedMotion visible onReady={noop} onLost={noop} />}
    </div>
  );
}
