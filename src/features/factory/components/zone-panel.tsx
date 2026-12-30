"use client";

import Link from "next/link";
import { AnimatePresence, m } from "motion/react";
import { useFactoryStore } from "@/store/factory-store";
import { getZone, zones } from "../data/zones";
import { useReducedMotion } from "../hooks/use-device";
import { useFactoryText } from "../hooks/use-factory-text";

/** Index of all areas. Each entry drives exactly the same state as a click in the scene. */
export function ZoneIndex({ className = "" }: { className?: string }) {
  const { ui, zones: text } = useFactoryText();
  const selected = useFactoryStore((s) => s.selected);
  const hovered = useFactoryStore((s) => s.hovered);
  const { select, hover } = useFactoryStore.getState();
  return (
    <nav aria-label={ui.zones} className={className}>
      <ul className="flex gap-2 lg:block">
        {zones.map((z) => {
          const on = selected === z.id;
          return (
            <li key={z.id} className="shrink-0 lg:border-b lg:border-edge/80">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => select(on ? null : z.id)}
                onPointerEnter={(e) => e.pointerType === "mouse" && hover(z.id)}
                onPointerLeave={() => hover(null)}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && hover(z.id)}
                onBlur={() => hover(null)}
                className={`flex min-h-11 items-center rounded-[2px] border px-4 text-left text-[0.95rem] whitespace-nowrap transition-colors lg:min-h-[2.35rem] lg:[@media(max-height:820px)]:min-h-[2rem] lg:w-full lg:border-0 lg:px-0 lg:py-1 ${
                  on ? "border-accent text-accent" : hovered === z.id ? "border-edge-strong text-text" : "border-edge-strong text-soft max-lg:bg-ink/85"
                }`}
              >
                <span aria-hidden className={`mr-0 hidden h-3.5 bg-accent transition-all duration-300 lg:block ${on ? "mr-2.5 w-1" : "w-0"}`} />
                {text[z.id].name}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** What the selected area does and which ERP modules work there. */
export function ZoneSummary() {
  const { ui, zones: text, modules } = useFactoryText();
  const selected = useFactoryStore((s) => s.selected);
  const { inspect, select } = useFactoryStore.getState();
  const still = useReducedMotion();
  const zone = selected && getZone(selected);
  const t = selected && text[selected];

  return (
    <div aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        {zone && t && (
          <m.div
            key={zone.id}
            initial={still ? false : { opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={still ? undefined : { opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.35, ease: [0.22, 0.7, 0.2, 1] }}
            className="panel pointer-events-auto p-5 lg:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <h3 className="subtitle">{t.name}</h3>
              <p className="pt-0.5 text-sm whitespace-nowrap text-muted tabular-nums">
                {zone.order} {ui.of} {zones.length}
              </p>
            </div>
            <p className="mt-2 text-[0.95rem] leading-snug text-soft max-lg:line-clamp-2">{t.description}</p>
            <h4 className="mt-5 text-sm text-muted max-lg:hidden">{ui.functions}</h4>
            <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[0.95rem] max-lg:hidden">
              {t.features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <h4 className="mt-5 text-sm text-muted max-lg:hidden">{ui.modules}</h4>
            <ul className="mt-1 text-[0.95rem] max-lg:hidden">
              {zone.modules.map((slug) => (
                <li key={slug}>
                  <Link href={`/solutions/${slug}`} className="link inline-block py-1">
                    {modules[slug].name}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex gap-2.5 lg:mt-6">
              <button type="button" id="inspect-area" onClick={() => inspect(zone.id)} className="btn btn-small btn-primary flex-1">
                {ui.inspect} {t.name}
              </button>
              <button type="button" onClick={() => select(null)} aria-label={ui.overviewLong} title={ui.overviewLong} className="btn btn-small btn-secondary !px-3">
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
