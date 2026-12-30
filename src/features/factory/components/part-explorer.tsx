"use client";

import Link from "next/link";
import { useFactoryStore } from "@/store/factory-store";
import { machineAt } from "@/features/machines/data";
import { getZone } from "../data/zones";
import { useFactoryText } from "../hooks/use-factory-text";
import type { ZoneId } from "../types";

/** Equipment list of one area. The open entry and the highlighted object are the same state. */
export function PartExplorer({ zone }: { zone: ZoneId }) {
  const { ui, zones, modules } = useFactoryText();
  const part = useFactoryStore((s) => s.part);
  const { selectPart, hoverPart } = useFactoryStore.getState();
  const t = zones[zone];
  return (
    <ul aria-label={ui.equipment} className="border-t border-edge">
      {getZone(zone).parts.map((p) => {
        const item = t.parts[p.id];
        const open = part === p.id;
        const panel = `part-${p.id}`;
        const machine = machineAt(zone, p.id);
        return (
          <li key={p.id} className="border-b border-edge">
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panel}
              onClick={() => selectPart(open ? null : p.id)}
              onPointerEnter={(e) => e.pointerType === "mouse" && hoverPart(p.id)}
              onPointerLeave={() => hoverPart(null)}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && hoverPart(p.id)}
              onBlur={() => hoverPart(null)}
              className="group flex min-h-[3.4rem] w-full items-center justify-between gap-4 py-2.5 text-left"
            >
              <span>
                <span className={`block leading-snug font-semibold transition-colors ${open ? "text-accent" : "group-hover:text-accent"}`}>{item.name}</span>
                <span className="block text-sm leading-snug text-soft">{item.erp}</span>
              </span>
              <svg viewBox="0 0 24 24" className={`size-4 shrink-0 text-muted transition-transform duration-300 ${open ? "rotate-45" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M12 4v16M4 12h16" />
              </svg>
            </button>
            <div id={panel} hidden={!open} className="pb-5">
              <p className="text-[0.95rem] leading-normal text-soft">{item.text}</p>
              <ul className="mt-3 space-y-1 text-[0.95rem]">
                {item.features.map((f) => (
                  <li key={f} className="flex gap-2.5">
                    <span aria-hidden className="mt-[0.62em] h-px w-3 shrink-0 bg-accent" />
                    {f}
                  </li>
                ))}
              </ul>
              {machine && (
                <Link href={`/tools/${machine}`} className="btn btn-small btn-primary mt-4 mb-1 flex w-full">
                  {ui.seeInside}
                </Link>
              )}
              <Link href={`/solutions/${p.module}`} className="link mt-3 inline-block py-1 text-[0.95rem]">
                {modules[p.module].name}
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function ExplodeToggle() {
  const { ui } = useFactoryText();
  const exploded = useFactoryStore((s) => s.exploded);
  const { setExploded } = useFactoryStore.getState();
  return (
    <button type="button" aria-pressed={exploded} onClick={() => setExploded(!exploded)} className={`btn btn-small pointer-events-auto ${exploded ? "btn-primary" : "btn-secondary !bg-ground/90"}`}>
      {exploded ? ui.assemble : ui.explode}
    </button>
  );
}
