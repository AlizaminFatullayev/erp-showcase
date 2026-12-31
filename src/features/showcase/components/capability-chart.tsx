"use client";

import { useState } from "react";
import type { Content } from "@/content";

interface Props {
  bars: { from: number; to: number; count: number }[];
  /** Mean as a share of the width between the limits. */
  mean: number;
  label: string;
  unit: string;
  text: Content["showcase"]["quality"];
}

const f = (v: number) => v.toFixed(3);

/** Histogram between the two tolerance limits. The table below the chart holds the same data. */
export function CapabilityChart({ bars, mean, label, unit, text }: Props) {
  const [at, setAt] = useState<number | null>(null);
  const top = Math.max(...bars.map((b) => b.count));
  const ticks = [0, Math.ceil(top / 2), top];
  const on = at === null ? null : bars[at];
  return (
    <figure role="img" aria-label={label}>
      <div className="grid grid-cols-[1.6rem_1fr] gap-x-2 pt-8" onPointerLeave={() => setAt(null)}>
        <div className="relative h-64 text-right text-[0.85rem] text-soft tabular-nums">
          {ticks.map((t) => <span key={t} className="absolute right-0 translate-y-1/2" style={{ bottom: `${(t / top) * 100}%` }}>{t}</span>)}
        </div>
        <div className="relative h-64 border-x-2 border-b border-x-amber border-b-edge-strong">
          {ticks.slice(1).map((t) => <span key={t} className="absolute inset-x-0 border-t border-edge" style={{ bottom: `${(t / top) * 100}%` }} />)}
          <div className="absolute inset-0 flex items-end gap-[2px] px-[1px]">
            {bars.map((b, i) => (
              <span key={b.from} className="flex h-full flex-1 items-end" onPointerEnter={() => setAt(i)}>
                <span className={`w-full rounded-t-[4px] transition-colors ${at === i ? "bg-platinum" : "bg-accent"}`} style={{ height: `${(b.count / top) * 100}%` }} />
              </span>
            ))}
          </div>
          <span className="absolute -top-7 bottom-0 border-l border-dashed border-platinum" style={{ left: `${mean * 100}%` }}>
            <span className="absolute top-0 left-2 text-[0.9rem] whitespace-nowrap">{text.mean}</span>
          </span>
          {on && (
            <span className="panel pointer-events-none absolute top-6 z-10 -translate-x-1/2 px-3 py-2 text-[0.9rem] whitespace-nowrap tabular-nums" style={{ left: `${Math.min(80, Math.max(20, ((at! + 0.5) / bars.length) * 100))}%` }}>
              <b className="block">{on.count} {text.parts.toLowerCase()}</b>
              <span className="text-soft">{f(on.from)} {text.between} {f(on.to)} {unit}</span>
            </span>
          )}
        </div>
        <span />
        <div className="mt-2 flex justify-between text-[0.9rem] tabular-nums">
          <span>{f(bars[0].from)}<span className="block text-soft">{text.lower}</span></span>
          <span className="text-right">{f(bars[bars.length - 1].to)}<span className="block text-soft">{text.upper}</span></span>
        </div>
      </div>
    </figure>
  );
}
