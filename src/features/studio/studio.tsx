"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { hotspotElements, partAnchors, stageMotion } from "@/features/factory/core/clock";
import { zones } from "@/features/factory/data/zones";
import type { MachineSlug } from "@/features/machines/types";
import { machineMotion, useMachineStore } from "@/store/machine-store";
import { useFactoryStore } from "@/store/factory-store";

const FactoryCanvas = dynamic(() => import("@/features/factory/components/factory-canvas"), { ssr: false });
const VignetteStage = dynamic(() => import("./vignettes").then((m) => m.VignetteStage), { ssr: false });
const MachineCanvas = dynamic(() => import("@/features/machines/components/machine-canvas"), { ssr: false });
const noop = () => {};
/** render-stills.mjs waits for this attribute. */
const ready = () => {
  document.documentElement.dataset.studio = "ready";
};

/** Bare stage that scripts/render-stills.mjs drives to produce the still images. */
export function Studio({ vignette, machine, embedded }: { vignette?: string; machine?: MachineSlug; embedded: boolean }) {
  useEffect(() => {
    Object.assign(window, { studio: { machineStore: useMachineStore, machineMotion, store: useFactoryStore, stageMotion, hotspotElements, partAnchors, zones } });
    void import("./cine").then((m) => Object.assign(window, { cineShot: m.cineShot, openCine: m.openCine }));
  }, []);
  return (
    <div className="fixed inset-0 z-[90] bg-ink">
      {vignette ? (
        <VignetteStage id={vignette} />
      ) : machine ? (
        <MachineCanvas slug={machine} quality="high" reducedMotion visible fixed inset={0} callouts={false} onReady={ready} onLost={noop} />
      ) : <FactoryCanvas embedded={embedded} quality="high" reducedMotion visible fixed onReady={ready} onLost={noop} />}
    </div>
  );
}
