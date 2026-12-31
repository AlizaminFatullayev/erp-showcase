"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { Content } from "@/content";
import { usePlantStore } from "@/store/plant-store";
import type { Facility } from "../data/schema";
import { date, mm, tolerance, travel } from "../lib/format";
import type { MachineRow, RackRow } from "../lib/rows";
import { locationOf, rackOf } from "../lib/selection";
import { DemoBadge } from "./demo-badge";
import { RackElevation } from "./rack-elevation";

type Text = Content["showcase"];

export interface PlantText {
  inspector: Text["inspector"];
  plan: Text["plan"];
  tour: Text["tour"];
  types: Text["types"];
  states: Text["states"];
  spec: Text["machine"]["spec"];
  demo: string;
}

const row = "flex min-h-11 w-full items-center justify-between gap-4 border-b border-edge py-2 text-left transition-colors hover:text-accent";

function Facts({ rows }: { rows: [string, string | undefined][] }) {
  return (
    <dl className="mt-4 border-t border-edge text-[0.97rem]">
      {rows.map(([k, v]) => v && (
        <div key={k} className="grid grid-cols-[9.5rem_1fr] gap-3 border-b border-edge py-2">
          <dt className="text-soft">{k}</dt>
          <dd className="tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Everything about the current selection, as plain HTML. Works the same with and without 3D. */
export function Inspector({ facility, machines, racks, text }: { facility: Facility; machines: MachineRow[]; racks: RackRow[]; text: PlantText }) {
  const s = usePlantStore();
  const t = text.inspector;
  const machine = machines.find((m) => m.id === s.machine);
  const rack = rackOf(racks, s.rack);
  const location = locationOf(racks, s.rack);
  const area = facility.areas.find((a) => a.id === (machine?.areaId ?? rack?.areaId ?? s.area));
  // The button that was pressed is gone after a selection, so the keyboard continues from here.
  const box = useRef<HTMLDivElement>(null);
  const place = `${s.area}|${s.machine}|${s.rack}`;
  const last = useRef(place);
  useEffect(() => {
    if (last.current !== place && (!document.activeElement || document.activeElement === document.body)) box.current?.focus({ preventScroll: true });
    last.current = place;
  }, [place]);
  const over = (key: string) => ({ onPointerEnter: () => s.hover(key), onPointerLeave: () => s.hover(null), onFocus: () => s.hover(key), onBlur: () => s.hover(null) });

  if (!area)
    return (
      <div ref={box} tabIndex={-1} className="p-5 outline-none lg:p-6">
        <h2 className="subtitle">{text.plan.areas}</h2>
        <p className="mt-1 text-[0.97rem] text-soft">{text.plan.hint}</p>
        <ul className="mt-4 border-t border-edge">
          {facility.areas.map((a) => (
            <li key={a.id}>
              <button type="button" className={row} onClick={() => s.select({ area: a.id })} {...over(a.id)}>
                <span className="font-semibold">{a.label.en}</span>
                <span className="text-[0.92rem] text-soft tabular-nums">{a.footprint[2] * a.footprint[3]} m²</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );

  const up = machine || rack ? { label: area.label.en, go: () => s.select({ area: area.id }) } : { label: t.back, go: () => s.select({}) };
  return (
    <div ref={box} tabIndex={-1} className="p-5 outline-none lg:p-6">
      <div className="flex items-start justify-between gap-4">
        <button type="button" onClick={up.go} className="link -my-2 py-2 text-[0.92rem] text-soft hover:text-text">{up.label}</button>
        <button type="button" onClick={() => s.select({})} aria-label={t.close} className="-m-2.5 grid size-11 place-items-center text-soft hover:text-text">
          <svg viewBox="0 0 24 24" className="size-5" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M5 5l14 14M19 5L5 19" /></svg>
        </button>
      </div>

      <div aria-live="polite">
        {machine ? (
          <>
            <h2 className="subtitle mt-2">{machine.displayName}</h2>
            <p className="mt-2 text-[0.97rem] text-soft">{machine.summary}</p>
            <Facts
              rows={[
                [text.spec.type, text.types[machine.type]],
                [machine.type === "robot" ? text.spec.reach : machine.type === "press" ? text.spec.stroke : text.spec.travel, travel(machine)],
                [text.spec.largest, mm(machine.specs.maxPartMm.x, machine.specs.maxPartMm.y, machine.specs.maxPartMm.z)],
                [text.spec.tolerance, tolerance(machine.specs.toleranceMm)],
                [text.spec.materials, machine.specs.materials.join(", ")],
              ]}
            />
            {machine.status && (
              <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-[0.97rem]">
                <span>{text.states[machine.status.state]}{machine.status.workOrder && `, ${machine.status.workOrder}`}</span>
                <DemoBadge label={text.demo} />
              </p>
            )}
            <Link href={`/showcase/machine/${machine.id}`} className="btn btn-small btn-primary mt-5 w-full">{t.openMachine}</Link>
          </>
        ) : rack ? (
          <>
            <h2 className="subtitle mt-2">{location ? `${t.location} ${location.code}` : `${t.rack} ${rack.code}`}</h2>
            {location ? (
              location.item ? (
                <Facts
                  rows={[
                    [location.item.code, location.item.name],
                    [t.quantity, `${location.item.qty} ${location.item.uom}`],
                    [t.batch, location.item.batch],
                    [t.counted, location.counted && date(location.counted)],
                  ]}
                />
              ) : <p className="mt-2 text-soft">{t.empty}</p>
            ) : <p className="mt-1 text-[0.97rem] text-soft">{rack.locations.filter((l) => l.item).length} / {rack.locations.length} {t.occupied}. {t.chooseLocation}</p>}
            <RackElevation rack={rack} selected={location?.code ?? null} onSelect={(c) => s.select({ area: area.id, rack: c })} text={t} className="mt-5" />
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link href={`/showcase/warehouse?q=${location?.code ?? rack.code}`} className="btn btn-small btn-secondary">{t.openRack}</Link>
              <DemoBadge label={text.demo} />
            </div>
          </>
        ) : (
          <>
            <h2 className="subtitle mt-2">{area.label.en}</h2>
            <p className="mt-2 text-[0.97rem] text-soft">{area.summary}</p>
            <h3 className="mt-5 flex flex-wrap items-center gap-3 text-[0.97rem] font-semibold">{t.evidence} <DemoBadge label={text.demo} /></h3>
            <Facts rows={area.evidence.map((e) => [e.label, e.value])} />
          </>
        )}
      </div>

      {!machine && !rack && (
        <>
          {area.machineIds.length > 0 && (
            <>
              <h3 className="mt-6 font-semibold">{t.machines}</h3>
              <ul className="mt-2 border-t border-edge">
                {machines.filter((m) => m.areaId === area.id).map((m) => (
                  <li key={m.id}><button type="button" className={row} onClick={() => s.select({ area: area.id, machine: m.id })} {...over(m.id)}>{m.displayName}</button></li>
                ))}
              </ul>
            </>
          )}
          {area.rackIds.length > 0 && (
            <>
              <h3 className="mt-6 font-semibold">{t.racks}</h3>
              <ul className="mt-2 border-t border-edge">
                {racks.filter((r) => r.areaId === area.id).map((r) => (
                  <li key={r.id}>
                    <button type="button" className={row} onClick={() => s.select({ area: area.id, rack: r.id })} {...over(r.id)}>
                      <span>{t.rack} {r.code}</span>
                      <span className="text-[0.92rem] text-soft tabular-nums">{r.locations.filter((l) => l.item).length} / {r.locations.length} {t.occupied}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {area.kind === "quality" && <Link href="/showcase/quality" className="btn btn-small btn-primary mt-5 w-full">{t.openQuality}</Link>}
        </>
      )}
    </div>
  );
}
