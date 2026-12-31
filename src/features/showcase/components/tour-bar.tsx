"use client";

import { useEffect, useRef } from "react";
import type { Content } from "@/content";
import type { Facility } from "../data/schema";
import { DemoBadge } from "./demo-badge";

interface Props {
  stops: Facility["tour"];
  index: number;
  onGo: (i: number) => void;
  onExit: () => void;
  text: Content["showcase"]["tour"];
  demo: string;
  name: (area: string) => string;
}

/** One stop of the tour: where we are, one sentence and one thing that proves it. */
export function TourBar({ stops, index, onGo, onExit, text, demo, name }: Props) {
  const stop = stops[index];
  const last = index === stops.length - 1;
  const box = useRef<HTMLDivElement>(null);
  const begun = useRef(false);
  useEffect(() => {
    // move the reader to the tour once, when it starts
    if (!begun.current) box.current?.focus({ preventScroll: window.matchMedia("(min-width: 64rem)").matches });
    begun.current = true;
  }, []);
  return (
    <div ref={box} tabIndex={-1} role="group" aria-label={text.label} className="border-b border-edge bg-raised p-5 outline-none lg:p-6">
      <div className="flex items-center justify-between gap-4 text-[0.92rem] text-soft">
        <span className="tabular-nums">{text.stop} {index + 1} {text.of} {stops.length}</span>
        <button type="button" onClick={onExit} className="link -my-2 py-2 hover:text-text">{text.exit}</button>
      </div>
      <div aria-live="polite">
        <h2 className="subtitle mt-2">{name(stop.areaId)}</h2>
        <p className="mt-2 text-[1rem]">{stop.text}</p>
        <p className="mt-4 border-l-2 border-accent pl-3.5">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.92rem] text-soft">{stop.evidence.label} <DemoBadge label={demo} /></span>
          <span className="mt-1 block font-semibold tabular-nums">{stop.evidence.value}</span>
        </p>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <button type="button" disabled={index === 0} onClick={() => onGo(index - 1)} className="btn btn-small btn-secondary disabled:opacity-40">{text.previous}</button>
        <button type="button" onClick={() => (last ? onExit() : onGo(index + 1))} className="btn btn-small btn-primary">{last ? text.finish : text.next}</button>
      </div>
    </div>
  );
}
