"use client";

import { usePlantStore } from "@/store/plant-store";
import type { Facility } from "../data/schema";
import { FOOTPRINT, RACK, type MachineRow, type RackRow } from "../lib/rows";
import { rackOf } from "../lib/selection";

interface Props {
  facility: Facility;
  machines: MachineRow[];
  racks: RackRow[];
  label: string;
  unit: string;
}

const code = (name: string) => name.split(" ")[0];

/**
 * The plant drawn to scale from the same data as the 3D scene, one SVG unit per metre.
 * It works without WebGL and is what the server sends. Keyboard and screen reader users
 * get the same choices from the list of areas next to it.
 */
export function FloorPlan({ facility, machines, racks, label, unit }: Props) {
  const area = usePlantStore((s) => s.area);
  const machine = usePlantStore((s) => s.machine);
  const rack = usePlantStore((s) => s.rack);
  const hovered = usePlantStore((s) => s.hovered);
  const tour = usePlantStore((s) => s.tour);
  const { select, hover } = usePlantStore.getState();
  const [w, d] = facility.hall;
  const picked = rackOf(racks, rack);
  const over = (key: string) => ({ onPointerEnter: () => hover(key), onPointerLeave: () => hover(null) });

  const stops = facility.tour.map((s) => {
    const a = facility.areas.find((x) => x.id === s.areaId)!;
    return [a.footprint[0] + a.footprint[2] / 2, a.footprint[1] + a.footprint[3] / 2] as const;
  });

  return (
    <svg viewBox={`${-w / 2 - 4.2} ${-d / 2 - 2} ${w + 6} ${d + 6}`} role="img" aria-label={label} className="plan size-full touch-manipulation select-none">
      <defs>
        <pattern id="plan-grid" width="6" height="6" x={-w / 2} y={-d / 2} patternUnits="userSpaceOnUse">
          <path d="M6 0H0V6" fill="none" className="stroke-edge" strokeWidth=".05" />
        </pattern>
      </defs>
      <rect x={-w / 2} y={-d / 2} width={w} height={d} fill="url(#plan-grid)" onClick={() => select({})} />
      {facility.areas.map((a) => {
        const [x, z, aw, ad] = a.footprint;
        const on = area === a.id;
        const near = hovered === a.id;
        return (
          <g key={a.id} className="cursor-pointer" onClick={() => select({ area: a.id })} {...over(a.id)}>
            <rect
              x={x} y={z} width={aw} height={ad} strokeWidth={on ? 0.22 : 0.09}
              className={`transition-colors duration-200 ${on ? "fill-accent/14 stroke-accent" : near ? "fill-raised stroke-steel" : "fill-ground stroke-edge-strong"}`}
            />
            <text x={x + 0.8} y={z + ad - 0.9} className={`plan-area ${on || near ? "fill-text" : "fill-soft"}`}>{a.label.en}</text>
          </g>
        );
      })}

      {racks.map((r) => {
        const [x, , z] = r.origin;
        const width = r.bays * RACK.bay;
        const on = picked?.id === r.id;
        const near = hovered === r.id;
        return (
          <g key={r.id} className="cursor-pointer" onClick={() => select({ area: r.areaId, rack: r.id })} {...over(r.id)}>
            <rect x={x - width / 2 - 0.2} y={z - RACK.depth / 2 - 0.5} width={width + 0.4} height={RACK.depth + 1} fill="transparent" />
            {Array.from({ length: r.bays }, (_, i) => {
              const bay = r.locations.filter((l) => l.bay === i + 1);
              const full = bay.filter((l) => l.item).length / r.levels;
              const here = bay.some((l) => l.code === rack);
              return (
                <rect
                  key={i} x={x - width / 2 + i * RACK.bay + 0.06} y={z - RACK.depth / 2} width={RACK.bay - 0.12} height={RACK.depth} strokeWidth={on || near ? 0.12 : 0.05}
                  className={`${here ? "fill-accent" : "fill-steel"} ${on || near ? "stroke-accent" : "stroke-ink"}`} fillOpacity={here ? 1 : 0.18 + full * 0.5}
                />
              );
            })}
            <text x={x - width / 2 + 0.06} y={z + RACK.depth / 2 + 1.35} className="plan-code fill-soft">{r.code}</text>
          </g>
        );
      })}

      {machines.map((m) => {
        const [x, , z] = m.transform.position;
        const [mw, md] = FOOTPRINT[m.type];
        const on = machine === m.id;
        const near = hovered === m.id;
        return (
          <g key={m.id} className="cursor-pointer" onClick={() => select({ area: m.areaId, machine: m.id })} {...over(m.id)}>
            <rect x={x - mw / 2 - 0.4} y={z - md / 2 - 0.4} width={mw + 0.8} height={md + 2.6} fill="transparent" />
            <rect x={x - mw / 2} y={z - md / 2} width={mw} height={md} rx=".12" strokeWidth=".1" className={on ? "fill-accent stroke-accent" : near ? "fill-cobalt stroke-accent" : "fill-cobalt stroke-steel"} />
            <path d={`M${x - mw * 0.28} ${z + md / 2}h${mw * 0.56}`} strokeWidth=".22" className={on ? "stroke-ink" : "stroke-platinum"} />
            <text x={x} y={z + md / 2 + 1.45} textAnchor="middle" className={`plan-code plan-machine ${on || near ? "fill-text" : "fill-soft"}`}>{code(m.displayName)}</text>
          </g>
        );
      })}

      {tour !== null && (
        <g aria-hidden className="pointer-events-none">
          <polyline points={stops.map((p) => p.join()).join(" ")} fill="none" strokeWidth=".16" strokeDasharray=".5 .5" className="stroke-accent" />
          {stops.map(([x, z], i) => (
            <g key={i}>
              <circle cx={x} cy={z} r="1.15" strokeWidth=".12" className={i === tour ? "fill-accent stroke-accent" : "fill-ink stroke-accent"} />
              <text x={x} y={z + 0.48} textAnchor="middle" className={`plan-stop ${i === tour ? "fill-ink" : "fill-accent"}`}>{i + 1}</text>
            </g>
          ))}
        </g>
      )}

      <g aria-hidden className="stroke-steel" strokeWidth=".07" fill="none">
        <rect x={-w / 2} y={-d / 2} width={w} height={d} strokeWidth=".3" />
        <path d={`M${-w / 2} ${d / 2 + 1}v1.2M${w / 2} ${d / 2 + 1}v1.2M${-w / 2} ${d / 2 + 1.6}h${w}`} />
        <path d={`M${-w / 2 - 2.2} ${-d / 2}h1.2M${-w / 2 - 2.2} ${d / 2}h1.2M${-w / 2 - 1.6} ${-d / 2}v${d}`} />
        {/* dock doors */}
        {[-25.5, -20.5, 20.5, 25.5].map((x) => <path key={x} d={`M${x - 1.6} ${d / 2}h3.2`} strokeWidth=".55" className="stroke-platinum" />)}
      </g>
      <text aria-hidden x="0" y={d / 2 + 3.3} textAnchor="middle" className="plan-code fill-soft">{w} {unit}</text>
      <text aria-hidden x={-w / 2 - 2.2} y="0" textAnchor="middle" transform={`rotate(-90 ${-w / 2 - 2.2} 0)`} className="plan-code fill-soft">{d} {unit}</text>
    </svg>
  );
}
