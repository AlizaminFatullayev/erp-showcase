"use client";

import { useCallback } from "react";
import { useFactoryStore } from "@/store/factory-store";
import { hotspotElements } from "../core/clock";
import { getZone, zones } from "../data/zones";
import { useFactoryText } from "../hooks/use-factory-text";
import type { ZoneId } from "../types";

/** Where hotspots sit on a still image, in percent. Used when there is no canvas to project them. */
export type StillPositions = Record<string, [number, number]>;

function Hotspot({
  id,
  name,
  role,
  active,
  hovered,
  still,
  onSelect,
  onHover,
}: {
  id: string;
  name: string;
  role: string;
  active: boolean;
  hovered: boolean;
  still?: [number, number];
  onSelect: () => void;
  onHover: (on: boolean) => void;
}) {
  const register = useCallback(
    (el: HTMLButtonElement | null) => {
      if (!el || still) return;
      hotspotElements.set(id, el);
      return () => {
        hotspotElements.delete(id);
      };
    },
    [id, still],
  );
  const open = hovered || active;
  return (
    // The same choice exists as a labelled control in the area list, so this one stays out of the tab order.
    <button
      ref={register}
      type="button"
      tabIndex={-1}
      aria-hidden
      onClick={onSelect}
      onPointerEnter={(e) => e.pointerType === "mouse" && onHover(true)}
      onPointerLeave={() => onHover(false)}
      style={still ? { left: `${still[0]}%`, top: `${still[1]}%` } : { left: 0, top: 0, visibility: "hidden" }}
      className={`group pointer-events-auto absolute ${open ? "z-10" : ""}`}
    >
      <span className="absolute -top-[1.375rem] -left-[1.375rem] grid size-11 place-items-center">
        <span
          className={`block rounded-full border-2 transition-all duration-200 ${
            open ? "size-5 border-accent bg-accent shadow-[inset_0_0_0_3px_#090a0b]" : "size-3 border-ink bg-accent"
          }`}
        />
      </span>
      <span
        className={`absolute top-0 left-6 -translate-y-1/2 rounded-[2px] border border-edge-strong bg-ink/95 px-3 py-2 text-left whitespace-nowrap transition-opacity duration-150 group-data-[side=left]:right-6 group-data-[side=left]:left-auto ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <span className="block text-[0.95rem] leading-tight font-semibold">{name}</span>
        <span className="mt-0.5 block text-[0.8rem] leading-tight text-soft">{role}</span>
      </span>
    </button>
  );
}

export function ZoneHotspots({ still }: { still?: StillPositions }) {
  const { zones: text } = useFactoryText();
  const selected = useFactoryStore((s) => s.selected);
  const hovered = useFactoryStore((s) => s.hovered);
  const { select, hover } = useFactoryStore.getState();
  return zones.map((z) => (
    <Hotspot
      key={z.id}
      id={z.id}
      name={text[z.id].name}
      role={text[z.id].role}
      active={selected === z.id}
      hovered={hovered === z.id}
      still={still?.[z.id]}
      onHover={(on) => hover(on ? z.id : null)}
      onSelect={() => {
        const hero = useFactoryStore.getState().phase === "hero";
        select(z.id);
        if (hero) document.getElementById("explore")?.scrollIntoView({ behavior: "smooth" });
      }}
    />
  ));
}

export function PartHotspots({ zone, still }: { zone: ZoneId; still?: StillPositions }) {
  const { zones: text } = useFactoryText();
  const part = useFactoryStore((s) => s.part);
  const hovered = useFactoryStore((s) => s.hoveredPart);
  const { selectPart, hoverPart } = useFactoryStore.getState();
  return getZone(zone).parts.map((p) => {
    const t = text[zone].parts[p.id];
    const id = `${zone}/${p.id}`;
    if (still && !still[id]) return null;
    return (
      <Hotspot
        key={id}
        id={id}
        name={t.name}
        role={t.erp}
        active={part === p.id}
        hovered={hovered === p.id}
        still={still?.[id]}
        onHover={(on) => hoverPart(on ? p.id : null)}
        onSelect={() => selectPart(p.id)}
      />
    );
  });
}
