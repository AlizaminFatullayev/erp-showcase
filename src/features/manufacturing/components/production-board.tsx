"use client";

import { useState } from "react";
import type { Content } from "@/content";
import { orders, shift, stations, type OrderState } from "../data/demo-shift";

const span = shift.end - shift.start;
const x = (h: number) => `${((h - shift.start) / span) * 100}%`;

const mark: Record<OrderState, string> = {
  done: "bg-steel/45 text-text",
  running: "bg-moss text-ink",
  stopped: "bg-amber text-ink",
  planned: "border border-steel text-text",
};
const dot: Record<OrderState, string> = {
  done: "bg-steel/60",
  running: "bg-moss",
  stopped: "bg-amber rotate-45",
  planned: "border border-steel",
};

/** A small working model of the planner's screen: one selection, four linked views. */
export function ProductionBoard({ text }: { text: Content["home"]["intelligence"]["board"] }) {
  const [id, setId] = useState("WO-0586");
  const order = orders.find((o) => o.id === id)!;
  const state = Object.fromEntries(orders.map((o) => [o.id, o.state])) as Record<string, OrderState>;

  return (
    <section aria-label={text.label} className="border border-edge bg-ground">
      <p className="border-b border-edge px-4 py-3 text-sm text-soft sm:px-6">{text.hint}</p>
      <div className="grid lg:grid-cols-[1.7fr_1fr]">
        <div className="min-w-0 border-edge lg:border-r">
          <div className="p-4 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-semibold">{text.schedule}</h3>
              <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[0.8rem] text-soft">
                {(Object.keys(mark) as OrderState[]).map((s) => (
                  <li key={s} className="flex items-center gap-2">
                    <span aria-hidden className={`size-2.5 ${dot[s]}`} />
                    {text.states[s]}
                  </li>
                ))}
              </ul>
            </div>
            <div className="scrollbar-thin mt-5 overflow-x-auto" tabIndex={0} role="group" aria-label={text.schedule}>
              <div className="relative min-w-[38rem] pl-32">
                <div aria-hidden className="relative h-6 text-[0.75rem] text-muted tabular-nums">
                  {Array.from({ length: span + 1 }, (_, i) => (
                    <span key={i} className={`absolute ${i === span ? "-translate-x-full" : i ? "-translate-x-1/2" : ""}`} style={{ left: x(shift.start + i) }}>
                      {String(shift.start + i).padStart(2, "0")}:00
                    </span>
                  ))}
                </div>
                {stations.map((st) => (
                  <div key={st.name} className="relative h-11 border-t border-edge">
                    <span className="absolute top-1/2 -left-32 -translate-y-1/2 text-[0.88rem] text-soft">{st.name}</span>
                    {st.slots.map((s) => (
                      <button
                        key={s.order}
                        type="button"
                        aria-pressed={s.order === id}
                        aria-label={`${s.order}, ${st.name}, ${text.states[state[s.order]]}`}
                        onClick={() => setId(s.order)}
                        style={{ left: x(s.from), width: `calc(${((s.to - s.from) / span) * 100}% - 2px)` }}
                        className={`absolute inset-y-1.5 overflow-hidden rounded-[2px] px-2 text-left text-[0.8rem] font-semibold whitespace-nowrap tabular-nums transition-opacity ${mark[state[s.order]]} ${
                          s.order === id ? "outline-2 outline-offset-1 outline-accent" : "opacity-55 hover:opacity-100"
                        }`}
                      >
                        {s.to - s.from > 0.9 ? s.order : ""}
                      </button>
                    ))}
                  </div>
                ))}
                <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 left-32">
                  <div className="absolute top-6 bottom-0 w-px bg-accent" style={{ left: x(shift.now) }}>
                    <span className="absolute -bottom-0 left-1.5 text-[0.72rem] whitespace-nowrap text-accent">{text.now}</span>
                  </div>
                </div>
                <div className="h-5" />
              </div>
            </div>
          </div>
          <div className="scrollbar-thin overflow-x-auto border-t border-edge px-4 py-3 sm:px-6">
            <table className="w-full min-w-[30rem] text-left text-[0.92rem]">
              <thead className="text-[0.8rem] text-muted">
                <tr>
                  {[text.order, text.product, text.progress, text.status].map((h) => (
                    <th key={h} scope="col" className="py-2 pr-4 font-normal">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className={`border-t border-edge ${o.id === id ? "text-text" : "text-soft"}`}>
                    <td className="py-1 pr-4">
                      <button type="button" aria-pressed={o.id === id} onClick={() => setId(o.id)} className={`min-h-9 tabular-nums ${o.id === id ? "font-semibold text-accent" : "link"}`}>
                        {o.id}
                      </button>
                    </td>
                    <td className="pr-4">{o.product}</td>
                    <td className="pr-4 tabular-nums">
                      {o.completed} / {o.quantity} {text.pieces}
                    </td>
                    <td>
                      <span className="flex items-center gap-2">
                        <span aria-hidden className={`size-2.5 shrink-0 ${dot[o.state]}`} />
                        {text.states[o.state]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="min-w-0 divide-y divide-edge max-lg:border-t max-lg:border-edge">
          <div className="p-4 sm:p-6">
            <h3 className="font-semibold">{text.load}</h3>
            <ul className="mt-4 space-y-2.5">
              {stations.map((s) => (
                <li key={s.name} className="grid grid-cols-[8rem_1fr_3rem] items-center gap-3 text-[0.88rem]">
                  <span className="text-soft">{s.name}</span>
                  <span aria-hidden className="relative h-2.5 bg-raised">
                    <span className={`absolute inset-y-0 left-0 rounded-r-[3px] ${s.load > 100 ? "bg-amber" : "bg-steel"}`} style={{ width: `${s.load / 1.2}%` }} />
                    <span className="absolute -inset-y-1 w-px bg-text" style={{ left: `${100 / 1.2}%` }} />
                  </span>
                  <span className="text-right tabular-nums">{s.load}%</span>
                </li>
              ))}
            </ul>
            <p className="note mt-3 !text-[0.8rem]">{text.loadNote}</p>
          </div>
          <div aria-live="polite" className="p-4 sm:p-6">
            <h3 className="font-semibold">
              {text.materials} <span className="text-accent tabular-nums">{id}</span>
            </h3>
            <ul className="mt-3 text-[0.9rem]">
              {order.materials.map((m) => {
                const ok = m.available >= m.required;
                return (
                  <li key={m.name} className="flex items-baseline justify-between gap-3 border-t border-edge py-2 first:border-0">
                    <span>
                      {m.name}
                      <span className="block text-[0.82rem] text-soft tabular-nums">
                        {m.required} {m.unit} {text.required}, {m.available} {text.available}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span aria-hidden className={`size-2.5 ${ok ? "bg-moss" : "rotate-45 bg-amber"}`} />
                      {ok ? text.covered : `${text.short} ${m.required - m.available} ${m.unit}`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          {order.variance.length > 0 && (
            <div className="p-4 sm:p-6">
              <h3 className="font-semibold">
                {text.cost} <span className="text-accent tabular-nums">{id}</span>
              </h3>
              <ul className="mt-4 space-y-2.5">
                {order.variance.map((v) => (
                  <li key={v.name} className="grid grid-cols-[5rem_1fr_3.5rem] items-center gap-3 text-[0.88rem]">
                    <span className="text-soft">{v.name}</span>
                    <span aria-hidden className="relative h-2.5">
                      <span
                        className={`absolute inset-y-0 ${v.value > 0 ? "rounded-r-[3px] bg-amber" : "rounded-l-[3px] bg-signal"}`}
                        style={{ left: v.value > 0 ? "50%" : `${50 + v.value * 6}%`, width: `${Math.abs(v.value) * 6}%` }}
                      />
                      <span className="absolute -inset-y-1 left-1/2 w-px bg-steel" />
                    </span>
                    <span className="text-right tabular-nums">{v.value > 0 ? "+" : "−"}{Math.abs(v.value).toFixed(1)}%</span>
                  </li>
                ))}
              </ul>
              <p className="note mt-3 !text-[0.8rem]">{text.costNote}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
