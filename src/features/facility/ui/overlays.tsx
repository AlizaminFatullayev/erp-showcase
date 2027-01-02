"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { platform as t } from "@/content/en/platform";
import { useBreakdown } from "../equipment/pieces";
import { anchors, screen, tip, type Anchor } from "../scene/labels";
import { held } from "../scene/rig";
import { measureLine } from "../scene/measure-link";
import { selectZone, useFacility } from "../store";
import { Icon, Source, Value, type IconName } from "./bits";

/** Page element pinned to a point of the scene. */
function Pin({ id, children, className = "", ...a }: { id: string; children: ReactNode; className?: string } & Omit<Anchor, "el">) {
  const el = useRef<HTMLDivElement>(null);
  const { at, rank, reach, seen } = a;
  useEffect(() => {
    anchors.set(id, { el: el.current!, at, rank, reach, seen });
    return () => void anchors.delete(id);
  }, [id, at, rank, reach, seen]);
  return <div ref={el} data-on="false" className={`fx-pin ${className}`}>{children}</div>;
}

export function Overlays() {
  const facility = useFacility((s) => s.facility);
  const figures = useFacility((s) => s.overlays);
  const presenting = useFacility((s) => s.presenting);
  const sim = useFacility((s) => s.sim.on);
  const chosen = useFacility((s) => (s.selection?.kind === "zone" ? s.selection.id : null));
  const [openSpot, setOpenSpot] = useState<string | null>(null);
  const step = presenting ? facility.presentations.find((p) => p.id === presenting.id)?.steps[presenting.step] : undefined;
  return (
    <div className="fx-pins">
      {facility.zones.filter((z) => !z.hidden).map((z) => {
        // While presenting, only the zone being talked about carries a label.
        if (presenting && step?.zone !== z.id) return null;
        const f = z.figures[0];
        const full = figures && !!f;
        return (
          <Pin key={z.id} id={`z.${z.id}`} at={[(z.area[0] + z.area[2]) / 2, z.pin, (z.area[1] + z.area[3]) / 2]} rank={chosen === z.id ? 9 : full ? 5 : 3} reach={900} seen={full ? "always" : "outside"}>
            <button type="button" className="fx-flag" data-full={full} aria-pressed={chosen === z.id} onClick={() => selectZone(z.id)} tabIndex={-1}>
              <b>{z.name}</b>
              {full && (
                <span>
                  {f.label} <Value f={f} />
                  {f.max !== undefined && <i className="fx-bar" aria-hidden><i style={{ width: `${Math.min(100, (f.value / f.max) * 100)}%` }} /></i>}
                  <Source of={f.source} />
                </span>
              )}
            </button>
          </Pin>
        );
      })}
      {!presenting && facility.hotspots.map((h) => (
        <Pin key={h.id} id={`h.${h.id}`} at={h.at} rank={openSpot === h.id ? 8 : 2} reach={34} seen="always" className="fx-spot">
          {openSpot === h.id && <div className="fx-spot-card"><b>{h.title}</b><p>{h.text}</p></div>}
          <button type="button" aria-expanded={openSpot === h.id} aria-label={h.title} onClick={() => setOpenSpot(openSpot === h.id ? null : h.id)}><i aria-hidden /></button>
        </Pin>
      ))}
      {sim && <Pin id="order" at="order" rank={10} reach={700} seen="always"><div className="fx-flag fx-order"><b>{facility.scenario.order}</b><span>{facility.scenario.product}, {facility.scenario.quantity} pieces <Source of="simulated" /></span></div></Pin>}
      <Tip />
      <MeasureLine />
    </div>
  );
}

/** Name of what is under the pointer. */
function Tip() {
  const hovered = useFacility((s) => s.hovered);
  const partId = useFacility((s) => s.hoverPart);
  const facility = useFacility((s) => s.facility);
  const open = useFacility((s) => s.inspect?.id);
  const data = useBreakdown(facility.objects.find((o) => o.id === open)?.equipment);
  const part = partId && data && data !== "failed" ? data.pieces.find((p) => p.id === partId)?.name : null;
  const o = hovered?.kind === "equipment" || hovered?.kind === "object" ? facility.objects.find((x) => x.id === hovered.id) : undefined;
  const name = part ?? o?.name ?? facility.zones.find((z) => hovered?.kind === "zone" && z.id === hovered.id)?.name;
  return (
    <div className="fx-tip" ref={(el) => void (tip.el = el)} data-on={!!name}>
      {name}
    </div>
  );
}

function MeasureLine() {
  const on = useFacility((s) => (s.tool === "spot" ? null : s.tool));
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    measureLine.current = on
      ? () => {
          const el = svg.current;
          if (!el) return;
          const seen = screen.points.filter((p) => p[2]);
          el.querySelector("polyline")!.setAttribute("points", [...seen, ...(on === "area" && seen.length > 2 ? [seen[0]] : [])].map((p) => `${p[0]},${p[1]}`).join(" "));
          el.querySelector("path")!.setAttribute("d", seen.map((p) => `M${p[0] - 6} ${p[1]}h12M${p[0]} ${p[1] - 6}v12`).join(""));
        }
      : null;
    return () => void (measureLine.current = null);
  }, [on]);
  return on ? <svg ref={svg} className="fx-line" aria-hidden><polyline /><path /></svg> : null;
}

/** Short help after choosing to fly or walk, and arrows for fingers. */
export function MoveHelp() {
  const nav = useFacility((s) => s.nav);
  if (nav === "orbit") return null;
  const pad: [string, IconName, string][] = [["KeyA", "previous", t.move.left], ["KeyW", "up", t.move.forward], ["KeyS", "down", t.move.back], ["KeyD", "next", t.move.right]];
  return (
    <>
      <p className="fx-hint" key={nav}><span className="fx-mouse">{t.hint[nav]}</span><span className="fx-touch">{nav === "fly" ? t.hint.flyTouch : t.hint.walkTouch}</span></p>
      <div className="fx-pad">
        {pad.map(([key, icon, label]) => (
          <button key={key} type="button" aria-label={label} onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), held.add(key))} onPointerUp={() => held.delete(key)} onPointerCancel={() => held.delete(key)} onContextMenu={(e) => e.preventDefault()}>
            <Icon name={icon} size={24} />
          </button>
        ))}
      </div>
    </>
  );
}
