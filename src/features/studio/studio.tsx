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

/** Bare stage that scripts/render-stills.mjs drives to produce the still images. */
export function Studio({ vignette, machine, embedded }: { vignette?: string; machine?: MachineSlug; embedded: boolean }) {
  useEffect(() => {
    Object.assign(window, { studio: { machineStore: useMachineStore, machineMotion, store: useFactoryStore, stageMotion, hotspotElements, partAnchors, zones } });
  }, []);
  return (
    <div className="fixed inset-0 z-[90] bg-ink">
      {vignette ? (
        <VignetteStage id={vignette} />
      ) : machine ? (
        <MachineCanvas slug={machine} quality="high" reducedMotion visible inset={0} callouts={false} onReady={noop} onLost={noop} />
      ) : <FactoryCanvas embedded={embedded} quality="high" reducedMotion visible onReady={noop} onLost={noop} />}
    </div>
  );
}
