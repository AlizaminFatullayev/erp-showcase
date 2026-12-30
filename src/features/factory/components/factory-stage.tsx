"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { useFactoryStore } from "@/store/factory-store";
import stills from "../data/stills.json";
import { getZone } from "../data/zones";
import { useDevice, useReducedMotion } from "../hooks/use-device";
import { useFactoryText } from "../hooks/use-factory-text";
import type { ZoneId } from "../types";
import { PartHotspots, ZoneHotspots, type StillPositions } from "./hotspots";

// Three.js is only requested by pages that mount a stage, and only in the browser.
const FactoryCanvas = dynamic(() => import("./factory-canvas"), { ssr: false });

const positions = stills as unknown as StillPositions;

export const zoneStill = (id: ZoneId) => `/images/zones/${getZone(id).slug}.webp`;

/**
 * Shows the pre-rendered still first, fades to the live scene when its first frame
 * is ready, and stays on the still with working hotspots if WebGL is unavailable.
 */
export function FactoryStage({ only }: { only?: ZoneId }) {
  const { ui } = useFactoryText();
  const device = useDevice();
  const reducedMotion = useReducedMotion();
  const frame = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(!only);
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);
  const [lost, setLost] = useState(false);
  const [idle, setIdle] = useState(false);

  const selected = useFactoryStore((s) => s.selected);
  const inspecting = useFactoryStore((s) => s.inspecting);
  const phase = useFactoryStore((s) => s.phase);

  const flat = device !== null && (!device.webgl || lost);
  const onReady = useCallback(() => setReady(true), []);
  const onLost = useCallback(() => setLost(true), []);

  // Let the page paint and become responsive before parsing the 3D bundle.
  useEffect(() => {
    const start = () => setIdle(true);
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(start, 300);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    const el = frame.current!;
    const seen = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    const approach = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "400px" });
    seen.observe(el);
    approach.observe(el);
    const onTab = () => setVisible(!document.hidden && el.getBoundingClientRect().bottom > 0 && el.getBoundingClientRect().top < innerHeight);
    document.addEventListener("visibilitychange", onTab);
    return () => {
      seen.disconnect();
      approach.disconnect();
      document.removeEventListener("visibilitychange", onTab);
    };
  }, []);

  const showZone = only ?? (inspecting ? selected : null);

  return (
    <div ref={frame} role="group" aria-label={ui.canvasLabel} className="absolute inset-0 overflow-hidden bg-ink">
      {flat ? (
        <Still zone={showZone} hotspots={phase !== "journey"} />
      ) : (
        <>
          {device && idle && near && (
            <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}>
              <FactoryCanvas only={only} embedded={!!only} quality={device.quality} reducedMotion={reducedMotion} visible={visible} onReady={onReady} onLost={onLost} />
            </div>
          )}
          <div aria-hidden className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-0" : "opacity-100"}`}>
            {only ? (
              <Image src={zoneStill(only)} alt="" fill sizes="100vw" className="object-contain" />
            ) : (
              <picture>
                <source media="(max-width: 767px)" srcSet="/images/hero-tall.webp" />
                {/* Art-directed and already sized; next/image would preload both crops. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/hero-wide.webp" alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover" />
              </picture>
            )}
          </div>
          {ready && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {showZone ? <PartHotspots zone={showZone} /> : phase !== "journey" && <ZoneHotspots />}
            </div>
          )}
          <p role="status" className="sr-only">
            {ready ? "" : ui.loading}
          </p>
        </>
      )}
    </div>
  );
}

function Still({ zone, hotspots }: { zone: ZoneId | null; hotspots: boolean }) {
  const { ui, zones } = useFactoryText();
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="relative aspect-video w-full max-w-[calc(100svh*16/9)]">
        <Image
          src={zone ? zoneStill(zone) : "/images/factory-overview.webp"}
          alt={zone ? zones[zone].name : ui.stillAlt}
          fill
          sizes="100vw"
          className="object-contain"
        />
        {zone ? <PartHotspots zone={zone} still={positions} /> : hotspots && <ZoneHotspots still={positions} />}
      </div>
    </div>
  );
}
