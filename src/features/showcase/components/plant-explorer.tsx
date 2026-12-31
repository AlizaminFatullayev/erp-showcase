"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useDevice, useReducedMotion } from "@/features/factory/hooks/use-device";
import { usePlantStore } from "@/store/plant-store";
import type { Facility } from "../data/schema";
import type { MachineRow, RackRow } from "../lib/rows";
import { readUrl, writeUrl, type PlantIndex } from "../lib/selection";
import { CameraButtons } from "./camera-buttons";
import { DemoBadge } from "./demo-badge";
import { FloorPlan } from "./floor-plan";
import { Inspector, type PlantText } from "./inspector";
import { TourBar } from "./tour-bar";

/** Three.js is only fetched when this is rendered, which takes a click or a link with ?view=3d. */
const PlantCanvas = dynamic(() => import("../scene/plant-canvas"), { ssr: false });

/** A 3D failure of any kind leaves the visitor with the floor plan. */
export class Fallback extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch() {
    this.props.onError();
  }
  render = () => (this.state.failed ? null : this.props.children);
}

function usePlantUrl(index: PlantIndex) {
  useEffect(() => {
    const store = usePlantStore;
    let applying = false;
    const read = () => {
      applying = true;
      store.getState().restore(readUrl(window.location.search, index));
      applying = false;
    };
    read();
    const stop = store.subscribe((s, was) => {
      if (applying || (s.area === was.area && s.machine === was.machine && s.rack === was.rack && s.view === was.view && s.tour === was.tour)) return;
      // Opening 3D is a step Back can undo. Looking around inside it is not.
      if (s.view === "3d" && was.view === "plan") window.history.pushState(null, "", writeUrl(s));
      else window.history.replaceState(null, "", writeUrl(s));
    });
    window.addEventListener("popstate", read);
    return () => {
      stop();
      window.removeEventListener("popstate", read);
    };
  }, [index]);
}

export function PlantExplorer({ facility, machines, racks, text }: { facility: Facility; machines: MachineRow[]; racks: RackRow[]; text: PlantText }) {
  const index = useMemo(() => ({ areas: facility.areas, machines, racks, stops: facility.tour.length }), [facility, machines, racks]);
  usePlantUrl(index);
  const device = useDevice();
  const reducedMotion = useReducedMotion();
  const view = usePlantStore((s) => s.view);
  const tour = usePlantStore((s) => s.tour);
  const selected = usePlantStore((s) => s.area !== null);
  const { setView, goTo } = usePlantStore.getState();
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const t = text.plan;

  const wants3d = view === "3d" && !failed && !!device?.webgl;
  const unavailable = view === "3d" && (failed || device?.webgl === false);
  const ready = wants3d && progress >= 1;
  const [shown, setShown] = useState(false);
  if (!wants3d && (shown || progress > 0)) {
    setShown(false);
    setProgress(0);
  }
  const onProgress = useCallback((p: number) => {
    setProgress((was) => Math.max(was, p));
    if (p >= 1) setShown(true);
  }, []);
  const onError = useCallback(() => setFailed(true), []);

  const stop = useCallback((i: number) => {
    const s = facility.tour[i];
    goTo(i, { area: s.areaId, machine: s.machineId ?? null, rack: s.rack ?? null });
  }, [facility, goTo]);

  // A link can name only the stop; fill in the place that belongs to it.
  useEffect(() => {
    if (tour === null) return;
    const s = usePlantStore.getState();
    if (!s.area) stop(tour);
  }, [tour, stop]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const s = usePlantStore.getState();
      if (s.tour !== null) s.endTour();
      else if (s.area && stage.current?.closest("section")?.contains(document.activeElement)) s.select({});
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="border-y border-edge bg-ink lg:grid lg:grid-cols-[minmax(0,1fr)_25rem]">
      <div ref={stage} className="relative h-[min(74svh,30rem)] overflow-hidden lg:h-[min(80svh,46rem)]">
        <div className={`absolute inset-0 px-1 pt-16 pb-16 transition-opacity duration-500 lg:px-6 lg:pt-20 lg:pb-20 ${ready ? "pointer-events-none invisible opacity-0" : ""}`}>
          <FloorPlan facility={facility} machines={machines} racks={racks} label={t.label} unit={t.metres} />
        </div>

        {wants3d && (
          <div data-ready={ready} className={`absolute inset-0 transition-opacity duration-500 ${ready ? "" : "opacity-0"}`} role="img" aria-label={t.canvasLabel}>
            <Fallback onError={onError}>
              <PlantCanvas facility={facility} machines={machines} racks={racks} quality={device.quality} reducedMotion={reducedMotion} onProgress={onProgress} onLost={onError} />
            </Fallback>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-3 p-3 lg:p-5">
          <div className="pointer-events-auto flex flex-wrap gap-2">
            {wants3d ? (
              <button type="button" className="btn btn-small btn-secondary" onClick={() => setView("plan")}>{ready ? t.leave3d : t.skip3d}</button>
            ) : (
              <button type="button" className="btn btn-small btn-primary" disabled={unavailable} hidden={unavailable} onClick={() => setView("3d")}>{t.explore}</button>
            )}
            {tour === null && <button type="button" className="btn btn-small btn-secondary" onClick={() => stop(0)}>{t.startTour}</button>}
          </div>
          <DemoBadge label={text.demo} className="bg-ink/80" />
        </div>

        {wants3d && !ready && (
          <div role="status" className="panel absolute top-1/2 left-1/2 w-64 -translate-1/2 p-4">
            <p className="text-[0.95rem]">{t.loading}</p>
            <div className="mt-3 h-[3px] bg-edge"><div className="h-full origin-left bg-accent transition-transform duration-300" style={{ transform: `scaleX(${Math.max(0.06, progress)})` }} /></div>
          </div>
        )}
        {unavailable && <p role="status" className="panel absolute top-16 left-3 max-w-[44ch] p-4 text-[0.95rem] lg:left-5">{t.failed}</p>}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-end gap-3 p-3 lg:p-5">
          {ready && <CameraButtons text={t} onCommand={usePlantStore.getState().send} className="pointer-events-auto" />}
        </div>
      </div>

      <div
        className={`scrollbar-thin border-edge bg-ground max-lg:border-t lg:h-[min(80svh,46rem)] lg:overflow-y-auto lg:border-l ${selected && tour === null ? "max-lg:sticky max-lg:bottom-0 max-lg:z-20 max-lg:max-h-[46svh] max-lg:overflow-y-auto max-lg:shadow-[0_-18px_40px_rgb(0_0_0/.55)]" : ""}`}
        role="region"
        aria-label={text.inspector.label}
        tabIndex={0}
      >
        {tour !== null && <TourBar stops={facility.tour} index={tour} onGo={stop} onExit={usePlantStore.getState().endTour} text={text.tour} demo={text.demo} name={(id) => facility.areas.find((a) => a.id === id)!.label.en} />}
        <Inspector facility={facility} machines={machines} racks={racks} text={text} />
      </div>
    </div>
  );
}
