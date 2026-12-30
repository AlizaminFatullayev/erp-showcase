"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useFactoryStore } from "@/store/factory-store";
import { getZone, zones } from "../data/zones";
import { useFactoryText } from "../hooks/use-factory-text";
import type { ZoneId } from "../types";
import { CameraControls } from "./camera-controls";
import { ExplodeToggle, PartExplorer } from "./part-explorer";

/** Holds the page still without letting it shift by the width of the scrollbar. */
function lockPageScroll() {
  const { style, clientWidth } = document.documentElement;
  const bar = window.innerWidth - clientWidth;
  style.overflow = "hidden";
  style.paddingRight = `${bar}px`;
  return () => {
    style.overflow = "";
    style.paddingRight = "";
  };
}

/** Full-screen interface around a single area. The page behind it is inert until it closes. */
export function InspectionOverlay({ zone: id }: { zone: ZoneId }) {
  const { ui, zones: text } = useFactoryText();
  const zone = getZone(id);
  const t = text[id];
  const { exitInspect, inspect, select } = useFactoryStore.getState();
  const heading = useRef<HTMLHeadingElement>(null);
  const step = (by: number) => inspect(zones[(zone.order - 1 + by + zones.length) % zones.length].id);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [id]);

  useEffect(() => {
    const behind = document.querySelectorAll<HTMLElement>("[data-behind-inspection]");
    behind.forEach((el) => (el.inert = true));
    const release = lockPageScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const s = useFactoryStore.getState();
      if (s.part) s.selectPart(null);
      else exitInspect();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      behind.forEach((el) => (el.inert = false));
      release();
      window.removeEventListener("keydown", onKey);
      requestAnimationFrame(() => document.getElementById("inspect-area")?.focus({ preventScroll: true }));
    };
  }, [exitInspect]);

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="inspection-title" className="pointer-events-none absolute inset-0 z-20 flex flex-col">
      <div className="flex items-center justify-between gap-4 p-3 sm:p-5">
        <div className="flex items-center gap-4">
          <button type="button" onClick={exitInspect} className="btn btn-small btn-primary pointer-events-auto">
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
              <path d="M20 12H5M11 5l-7 7 7 7" />
            </svg>
            {ui.back}
          </button>
          <nav aria-label="Breadcrumb" className="pointer-events-auto max-md:hidden">
            <ol className="flex items-center gap-2.5 text-[0.95rem]">
              <li>
                <button type="button" onClick={() => select(null)} className="py-2 text-soft hover:text-text">
                  {ui.overview}
                </button>
              </li>
              <li aria-hidden className="text-muted">/</li>
              <li aria-current="page">{t.name}</li>
            </ol>
          </nav>
        </div>
        <div className="panel pointer-events-auto flex">
          {([[-1, ui.previous, "M15 5l-7 7 7 7"], [1, ui.next, "M9 5l7 7-7 7"]] as const).map(([by, label, d]) => (
            <button key={by} type="button" aria-label={label} title={label} onClick={() => step(by)} className="grid size-11 place-items-center text-soft hover:bg-raised hover:text-text">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <path d={d} />
              </svg>
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col justify-end lg:flex-row lg:items-stretch lg:justify-between">
        <div className="flex flex-wrap items-end gap-2.5 p-3 sm:p-5 max-lg:justify-between">
          <CameraControls />
          {zone.explodable && <ExplodeToggle />}
        </div>
        <section className="scrollbar-thin pointer-events-auto h-[43svh] overflow-y-auto border-t border-edge bg-ground/95 p-5 lg:mr-5 lg:mb-5 lg:h-auto lg:w-[24rem] lg:rounded-[3px] lg:border lg:p-6">
          <h2 ref={heading} id="inspection-title" tabIndex={-1} className="subtitle outline-none">
            {t.name}
          </h2>
          <p className="mt-2 text-[0.97rem] leading-normal text-soft">{t.description}</p>
          <p className="note mt-3 mb-4">{ui.choosePart}</p>
          <PartExplorer zone={id} />
          <Link href="/contact" className="btn btn-small btn-secondary mt-5 w-full">
            {ui.consult}
          </Link>
        </section>
      </div>
    </div>
  );
}
