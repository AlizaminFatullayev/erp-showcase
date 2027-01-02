"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { platform as t } from "@/content/en/platform";
import { nudge } from "../scene/rig";
import { present, reset, section, showCut, toggleLayer, useFacility, WHOLE, type FacilityState } from "../store";
import type { Layer } from "../types";
import { Icon, IconButton, Switch, type IconName } from "./bits";
import { showBuilding } from "./navigator";

type Pop = NonNullable<FacilityState["popover"]>;

export function Toolbar() {
  const nav = useFacility((s) => s.nav);
  const pop = useFacility((s) => s.popover);
  const first = useFacility((s) => s.facility.presentations[0]);
  const cutaway = useFacility((s) => s.section.exploded || s.section.cut !== null || s.section.hidden.length > 0 || s.section.building !== null);
  const layered = useFacility((s) => s.overlays || s.flow || s.technical || s.light !== "day");
  const tool = useFacility((s) => s.tool);
  const item = (icon: IconName, label: string, on: boolean, go: () => void, extra = {}) => (
    <button type="button" className="fx-tool" aria-pressed={on} onClick={go} {...extra}>
      <Icon name={icon} />
      <span>{label}</span>
    </button>
  );
  const toggle = (p: Pop) => useFacility.setState(p === "measure" ? { popover: pop === p ? null : p, tool: pop === p ? null : (tool ?? "distance"), points: [], inspect: useFacility.getState().inspect } : { popover: pop === p ? null : p, tool: null, points: [] });
  return (
    <div className="fx-toolbar" role="toolbar" aria-label="Scene tools">
      <div>
        {item("orbit", t.toolbar.orbit, nav === "orbit", () => useFacility.setState({ nav: "orbit" }))}
        {item("fly", t.toolbar.fly, nav === "fly", () => useFacility.setState({ nav: "fly" }))}
        {item("walk", t.toolbar.walk, nav === "walk", () => useFacility.setState({ nav: "walk" }))}
      </div>
      <div>
        {item("section", t.toolbar.section, cutaway || pop === "section", () => toggle("section"), { "aria-expanded": pop === "section" })}
        {item("layers", t.toolbar.layers, layered || pop === "layers", () => toggle("layers"), { "aria-expanded": pop === "layers" })}
        {item("measure", t.toolbar.measure, !!tool, () => toggle("measure"), { "aria-expanded": pop === "measure" })}
      </div>
      <div>
        <IconButton icon="minus" label={t.toolbar.zoomOut} onClick={() => nudge.zoom(-1)} />
        <IconButton icon="plus" label={t.toolbar.zoomIn} onClick={() => nudge.zoom(1)} />
        {item("reset", t.toolbar.reset, false, () => reset())}
      </div>
      {first && <div>{item("present", t.toolbar.present, false, () => present(first.id))}</div>}
      {pop === "section" && <SectionPanel />}
      {pop === "layers" && <LayersPanel />}
      {pop === "measure" && <MeasurePanel />}
    </div>
  );
}

function Popover({ title, children, onClose }: { title: string; children: ReactNode; onClose?: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.querySelector<HTMLElement>("button:not(.fx-icon), input, select")?.focus({ preventScroll: true }), []);
  return (
    <div ref={ref} className="fx-popover" role="dialog" aria-label={title}>
      <header>
        <h2>{title}</h2>
        <IconButton icon="close" label={t.zone.close} onClick={() => (onClose ? onClose() : useFacility.setState({ popover: null }))} />
      </header>
      {children}
    </div>
  );
}

const LAYERS: Exclude<Layer, "floor">[] = ["roof", "services", "frame", "walls"];

function SectionPanel() {
  const s = useFacility((x) => x.section);
  const buildings = useFacility((x) => x.facility.buildings);
  const xs = buildings.flatMap((b) => [b.box[0], b.box[2]]), zs = buildings.flatMap((b) => [b.box[1], b.box[3]]);
  const range = (axis: "x" | "z") => (axis === "x" ? [Math.min(...xs), Math.max(...xs)] : [Math.min(...zs), Math.max(...zs)]);
  return (
    <Popover title={t.section.title}>
      <fieldset>
        <legend>{t.section.show}</legend>
        {LAYERS.map((l) => <Switch key={l} label={t.section[l]} on={!s.hidden.includes(l)} set={() => toggleLayer(l)} />)}
      </fieldset>
      <Switch label={t.section.explode} on={s.exploded} set={(exploded) => (exploded && useFacility.setState({ selection: null, inspect: null }), section({ exploded, cut: null, floor: null }))} />
      <fieldset>
        <legend>{t.section.cut}</legend>
        <div className="fx-segment">
          {([null, "x", "z"] as const).map((axis) => (
            <button key={axis ?? "off"} type="button" aria-pressed={(s.cut?.axis ?? null) === axis} onClick={() => showCut(axis ? { axis, at: (range(axis)[0] + range(axis)[1]) / 2 - (axis === "z" ? 9 : 0) } : null)}>
              {axis === null ? t.section.cutOff : axis === "x" ? t.section.cutX : t.section.cutZ}
            </button>
          ))}
        </div>
        {s.cut && <input type="range" aria-label={t.section.position} min={range(s.cut.axis)[0]} max={range(s.cut.axis)[1]} step={0.5} value={s.cut.at} onChange={(e) => section({ cut: { axis: s.cut!.axis, at: Number(e.target.value) } })} />}
      </fieldset>
      <label className="fx-select">
        <span>{t.section.only}</span>
        <select value={s.building ?? ""} onChange={(e) => showBuilding(buildings.find((b) => b.id === e.target.value) ?? null)}>
          <option value="">{t.section.all}</option>
          {buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </label>
      <button type="button" className="fx-button" onClick={() => section(WHOLE)}>{t.section.restore}</button>
    </Popover>
  );
}

function LayersPanel() {
  const overlays = useFacility((s) => s.overlays);
  const flow = useFacility((s) => s.flow);
  const technical = useFacility((s) => s.technical);
  const light = useFacility((s) => s.light);
  return (
    <Popover title={t.layers.title}>
      <Switch label={t.layers.figures} on={overlays} set={(v) => useFacility.setState({ overlays: v })} />
      <Switch label={t.layers.flow} on={flow} set={(v) => (v && !useFacility.getState().section.hidden.includes("roof") && section({ hidden: ["roof", "services"] }), useFacility.setState({ flow: v }))} />
      <Switch label={t.layers.technical} on={technical} set={(v) => useFacility.setState({ technical: v })} />
      <Switch label={t.layers.evening} on={light === "evening"} set={(v) => useFacility.setState({ light: v ? "evening" : "day" })} />
    </Popover>
  );
}

function MeasurePanel() {
  const tool = useFacility((s) => s.tool) ?? "distance";
  const points = useFacility((s) => s.points);
  const metres = (v: number) => `${v.toFixed(v < 10 ? 2 : 1)} m`;
  const gap = (i: number, k: number) => Math.hypot(...[0, 1, 2].map((a) => points[i][a] - points[k][a]));
  const [a, b] = points;
  // Newell's rule: area of a flat outline in any direction.
  const n = [0, 0, 0];
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length];
    n[0] += (p[1] - q[1]) * (p[2] + q[2]);
    n[1] += (p[2] - q[2]) * (p[0] + q[0]);
    n[2] += (p[0] - q[0]) * (p[1] + q[1]);
  });
  const done = () => useFacility.setState({ popover: null, tool: null, points: [] });
  return (
    <Popover title={t.measure.title} onClose={done}>
      <div className="fx-segment">
        {(["distance", "area"] as const).map((k) => <button key={k} type="button" aria-pressed={tool === k} onClick={() => useFacility.setState({ tool: k, points: [] })}>{t.measure[k]}</button>)}
      </div>
      <div role="status" className="fx-measured">
        {tool === "distance" ? (
          b ? (
            <dl className="fx-facts">
              <div><dt>{t.measure.result}</dt><dd><strong>{metres(gap(0, 1))}</strong></dd></div>
              <div><dt>{t.measure.level}</dt><dd>{metres(Math.hypot(a[0] - b[0], a[2] - b[2]))}</dd></div>
              <div><dt>{t.measure.rise}</dt><dd>{metres(Math.abs(a[1] - b[1]))}</dd></div>
            </dl>
          ) : (
            <p>{a ? t.measure.secondPoint : t.measure.firstPoint}</p>
          )
        ) : points.length >= 3 ? (
          <dl className="fx-facts">
            <div><dt>{t.measure.area}</dt><dd><strong>{(Math.hypot(...n) / 2).toLocaleString("en-GB", { maximumFractionDigits: 1 })} m²</strong></dd></div>
            <div><dt>{t.measure.perimeter}</dt><dd>{metres(points.reduce((s, _, i) => s + gap(i, (i + 1) % points.length), 0))}</dd></div>
          </dl>
        ) : (
          <p>{t.measure.areaHint}</p>
        )}
      </div>
      <p className="fx-note">{t.measure.note}</p>
      <div className="fx-row">
        <button type="button" className="fx-button" disabled={!points.length} onClick={() => useFacility.setState({ points: [] })}>{t.measure.clear}</button>
        <button type="button" className="fx-button" onClick={done}>{t.measure.done}</button>
      </div>
    </Popover>
  );
}
