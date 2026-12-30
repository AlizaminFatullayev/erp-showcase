"use client";

import { LazyMotion, domAnimation } from "motion/react";
import { useEffect } from "react";
import { useFactoryStore } from "@/store/factory-store";
import { getZone } from "../data/zones";
import { FactoryTextProvider, type FactoryText } from "../hooks/use-factory-text";
import type { ZoneId } from "../types";
import { CameraControls } from "./camera-controls";
import { FactoryStage } from "./factory-stage";
import { ExplodeToggle, PartExplorer } from "./part-explorer";

/** One area of the factory, embedded in a page. */
export function ZoneExperience({ zone, text }: { zone: ZoneId; text: FactoryText }) {
  useEffect(() => {
    useFactoryStore.setState({ selected: zone, inspecting: true, phase: "explore" });
    return () => useFactoryStore.getState().reset();
  }, [zone]);
  const config = getZone(zone);
  return (
    <FactoryTextProvider value={text}>
      <LazyMotion features={domAnimation} strict>
        <div className="grid border border-edge lg:grid-cols-[1fr_24rem]">
          <div className="relative h-[62svh] min-h-[22rem] lg:h-[40rem]">
            <FactoryStage only={zone} />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-2.5 p-3 sm:p-4">
              <CameraControls />
              {config.explodable && <ExplodeToggle />}
            </div>
          </div>
          <div className="scrollbar-thin border-edge bg-ground p-5 max-lg:border-t lg:h-[40rem] lg:overflow-y-auto lg:border-l lg:p-6">
            <h3 className="subtitle">{text.zones[zone].name}</h3>
            <p className="mt-2 mb-5 text-[0.97rem] text-soft">{text.zones[zone].description}</p>
            <PartExplorer zone={zone} />
          </div>
        </div>
      </LazyMotion>
    </FactoryTextProvider>
  );
}
