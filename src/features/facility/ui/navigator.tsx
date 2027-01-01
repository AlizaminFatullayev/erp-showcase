"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { platform as t } from "@/content/en/platform";
import { eye } from "../scene/rig";
import { fly, goTo, present, reset, section, selectObject, selectZone, showFloor, sim, startSimulation, stopSimulation, toStage, useFacility, WHOLE, type Panel } from "../store";
import { emptyPatch, newId, savePersonal, usePersonal } from "../store/personal";
import type { Building, SceneObject } from "../types";
import { Group, Icon, IconButton, Switch, type IconName } from "./bits";

const tabs: { id: Exclude<Panel, null>; icon: IconName }[] = [
  { id: "zones", icon: "zones" },
  { id: "floors", icon: "floors" },
  { id: "equipment", icon: "equipment" },
  { id: "process", icon: "process" },
  { id: "views", icon: "views" },
];

export function Navigator() {
  const panel = useFacility((s) => s.panel);
  return (
    <>
      <nav className="fx-rail" aria-label="Facility">
        <button type="button" onClick={() => reset()} className="fx-tab">
          <Icon name="facility" />
          {t.nav.overview}
        </button>
        {tabs.map((x) => (
          <button key={x.id} type="button" className="fx-tab" aria-expanded={panel === x.id} onClick={() => useFacility.setState({ panel: panel === x.id ? null : x.id })}>
            <Icon name={x.icon} />
            {t.nav[x.id]}
          </button>
        ))}
      </nav>
      <aside className="fx-drawer" data-open={panel !== null} aria-hidden={panel === null} inert={panel === null}>
        {panel && (
          <>
            <header>
              <h2>{t.panels[panel]}</h2>
              <IconButton icon="close" label={t.nav.collapse} onClick={() => useFacility.setState({ panel: null })} />
            </header>
            <div className="fx-scroll">{panel === "zones" ? <Zones /> : panel === "floors" ? <Floors /> : panel === "equipment" ? <Equipment /> : panel === "process" ? <Process /> : <Views />}</div>
          </>
        )}
      </aside>
    </>
  );
}

function Zones() {
  const zones = useFacility((s) => s.facility.zones);
  const chosen = useFacility((s) => (s.selection?.kind === "zone" ? s.selection.id : null));
  return (
    <ul className="fx-list">
      {zones.filter((z) => !z.hidden).map((z) => (
        <li key={z.id}>
          <button type="button" aria-current={chosen === z.id} onClick={() => selectZone(z.id)} onPointerEnter={() => useFacility.setState({ hovered: { kind: "zone", id: z.id } })} onPointerLeave={() => useFacility.setState({ hovered: null })}>
            <span>{z.name}</span>
            <small>{z.code}</small>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Looks at one building with its roof off, from a height that suits its size. */
export function showBuilding(b: Building | null) {
  if (!b) {
    section(WHOLE);
    return goTo("open-plan");
  }
  useFacility.setState({ inspect: null, selection: null, nav: "orbit" });
  section({ ...WHOLE, building: b.id, hidden: ["roof", "services"] });
  const [x0, z0, x1, z1] = b.box;
  const r = Math.hypot(x1 - x0, z1 - z0);
  fly([(x0 + x1) / 2 - r * 0.42, r * 0.62 + b.height, (z0 + z1) / 2 + r * 0.66], [(x0 + x1) / 2, 0, (z0 + z1) / 2]);
}

function Floors() {
  const buildings = useFacility((s) => s.facility.buildings);
  const state = useFacility((s) => s.section);
  return (
    <>
      {buildings.filter((b) => b.floors).map((b) => (
        <Group key={b.id} title={b.name}>
          <p>{t.floors.note}</p>
          <ul className="fx-list fx-floors">
            {[...b.floors!].reverse().map((f) => (
              <li key={f.id}>
                <button type="button" aria-current={state.floor === f.id} onClick={() => showFloor(f.id)}>
                  <span>{f.name}<em>{f.summary}</em></span>
                  <small>+{f.y.toFixed(1)} m</small>
                </button>
              </li>
            ))}
            <li><button type="button" onClick={() => showFloor(null)}><span>{t.floors.all}</span></button></li>
          </ul>
        </Group>
      ))}
      <Group title={t.floors.halls}>
        <p>{t.floors.hallsNote}</p>
        <ul className="fx-list">
          {buildings.filter((b) => !b.floors).map((b) => (
            <li key={b.id}>
              <button type="button" aria-current={state.building === b.id} onClick={() => showBuilding(b)}>
                <span>{b.name}</span>
                <small>{b.height} m high</small>
              </button>
            </li>
          ))}
          <li><button type="button" onClick={() => showBuilding(null)}><span>{t.floors.whole}</span></button></li>
        </ul>
      </Group>
    </>
  );
}

function Equipment() {
  const objects = useFacility((s) => s.facility.objects);
  const chosen = useFacility((s) => s.inspect?.id);
  const [q, setQ] = useState("");
  const [openType, setOpenType] = useState<string | null>(null);
  const { real, types } = useMemo(() => {
    const list = objects.filter((o): o is SceneObject & { equipment: NonNullable<SceneObject["equipment"]> } => !!o.equipment && !o.hidden && (o.name + o.equipment.modelName).toLowerCase().includes(q.trim().toLowerCase()));
    const types = new Map<string, typeof list>();
    for (const o of list) if (o.equipment.origin === "concept") types.set(o.equipment.model, [...(types.get(o.equipment.model) ?? []), o]);
    return { real: list.filter((o) => o.equipment.origin === "manufacturer"), types: [...types] };
  }, [objects, q]);
  const label = (o: SceneObject) => o.name.replace(` ${o.equipment!.tag}`, "");
  return (
    <>
      <label className="fx-field">
        <span className="fx-sr">{t.equipment.filter}</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.equipment.filter} />
      </label>
      {real.length > 0 && (
        <Group title={t.equipment.real}>
          <p>{t.equipment.realNote}</p>
          <ul className="fx-list">
            {real.map((o) => (
              <li key={o.id}><button type="button" aria-current={chosen === o.id} onClick={() => selectObject(o.id)}><span>{label(o)}</span><small>{o.equipment.tag}</small></button></li>
            ))}
          </ul>
        </Group>
      )}
      <Group title={t.equipment.concept}>
        <p>{t.equipment.conceptNote}</p>
        <ul className="fx-list">
          {types.map(([model, list]) => {
            const many = list.length > 1, opened = openType === model || (!!q.trim() && list.length < 9);
            return (
              <li key={model}>
                <button type="button" aria-expanded={many ? opened : undefined} aria-current={!many && chosen === list[0].id} onClick={() => (many ? setOpenType(opened ? null : model) : selectObject(list[0].id))}>
                  <span>{label(list[0])}</span>
                  <small>{many ? `${list.length}` : list[0].equipment.tag}</small>
                </button>
                {many && opened && (
                  <div className="fx-tags">
                    {list.map((o) => <button key={o.id} type="button" aria-current={chosen === o.id} data-status={o.equipment.status} onClick={() => selectObject(o.id)}>{o.equipment.tag}</button>)}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {!types.length && !real.length && <p>{t.search.none}</p>}
      </Group>
    </>
  );
}

function Process() {
  const sc = useFacility((s) => s.facility.scenario);
  const state = useFacility((s) => s.sim);
  const now = sc.stages[state.stage];
  return (
    <>
      <p className="fx-lead">{sc.name}</p>
      {!state.on && <button type="button" className="fx-button fx-strong" onClick={startSimulation}>{t.process.start}</button>}
      <dl className="fx-facts">
        <div><dt>{t.process.order}</dt><dd>{sc.order}</dd></div>
        <div><dt>{t.process.product}</dt><dd>{sc.product}</dd></div>
        <div><dt>{t.process.quantity}</dt><dd>{sc.quantity}</dd></div>
        {state.on && (
          <>
            <div><dt>{t.process.location}</dt><dd>{now.location}</dd></div>
            <div><dt>{t.process.operation}</dt><dd>{now.operation}</dd></div>
            <div><dt>{t.process.quality}</dt><dd>{now.quality}</dd></div>
            <div><dt>{t.process.finished}</dt><dd>{now.finished}</dd></div>
          </>
        )}
      </dl>
      <Group title={t.process.stages}>
        <ol className="fx-stages">
          {sc.stages.map((s, i) => (
            <li key={s.id} data-state={!state.on ? "ahead" : i < state.stage ? "done" : i === state.stage ? "now" : "ahead"}>
              <button type="button" onClick={() => toStage(i)} aria-current={state.on && i === state.stage ? "step" : undefined}>
                <span>{s.name}</span>
                {state.on && i === state.stage && <em>{s.text}</em>}
              </button>
            </li>
          ))}
        </ol>
      </Group>
      {state.on && (
        <>
          <Switch label={t.process.follow} on={state.follow} set={(follow) => sim({ follow })} />
          <button type="button" className="fx-button" onClick={() => stopSimulation()}>{t.process.stop}</button>
        </>
      )}
      <p className="fx-note">{t.process.note}</p>
    </>
  );
}

function Views() {
  const facility = useFacility((s) => s.facility);
  const guest = useFacility((s) => s.guest);
  const patch = usePersonal((s) => s.patch);
  const [name, setName] = useState<string | null>(null);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => field.current?.focus(), [name === null]); // eslint-disable-line react-hooks/exhaustive-deps
  const mine = new Set(patch?.bookmarks.map((b) => b.id));
  const own = facility.bookmarks.filter((b) => mine.has(b.id));
  const save = () => {
    const title = name?.trim();
    if (!title) return;
    const at = (v: { x: number; y: number; z: number }) => [v.x, v.y, v.z].map((n) => Math.round(n * 100) / 100) as [number, number, number];
    const base = usePersonal.getState().patch ?? emptyPatch(facility.id);
    savePersonal({ ...base, bookmarks: [...base.bookmarks, { id: newId("view"), name: title, position: at(eye.position), target: at(eye.target), section: useFacility.getState().section }] });
    setName(null);
  };
  return (
    <>
      <Group title={t.views.presentations}>
        <ul className="fx-list">
          {facility.presentations.map((p) => (
            <li key={p.id} className="fx-pair">
              <button type="button" onClick={() => p.steps.length && present(p.id)} disabled={!p.steps.length}><span>{p.name}</span><small>{p.steps.length} {t.views.steps}</small></button>
              {!guest && <IconButton icon="share" label={`${t.views.share}: ${p.name}`} onClick={() => useFacility.setState({ share: p.id })} disabled={!p.steps.length} />}
            </li>
          ))}
        </ul>
      </Group>
      {!guest && (
        <Group title={t.views.own}>
          {own.length ? (
            <ul className="fx-list">
              {own.map((b) => (
                <li key={b.id} className="fx-pair">
                  <button type="button" onClick={() => goTo(b.id)}><span>{b.name}</span></button>
                  <IconButton icon="trash" label={`${t.views.remove}: ${b.name}`} onClick={() => patch && savePersonal({ ...patch, bookmarks: patch.bookmarks.filter((x) => x.id !== b.id) })} />
                </li>
              ))}
            </ul>
          ) : (
            <p>{t.views.none}</p>
          )}
          {name === null ? (
            <button type="button" className="fx-button" onClick={() => setName("")}>{t.views.save}</button>
          ) : (
            <form className="fx-inline" onSubmit={(e) => (e.preventDefault(), save())}>
              <input ref={field} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} aria-label={t.views.name} placeholder={t.views.name} onKeyDown={(e) => e.key === "Escape" && (e.stopPropagation(), setName(null))} />
              <button type="submit" className="fx-button fx-strong" disabled={!name.trim()}>Save</button>
            </form>
          )}
          <p className="fx-note">{t.views.stored}</p>
        </Group>
      )}
      <Group title={t.views.site}>
        <ul className="fx-list">
          {facility.bookmarks.filter((b) => !mine.has(b.id)).map((b) => <li key={b.id}><button type="button" onClick={() => goTo(b.id)}><span>{b.name}</span></button></li>)}
        </ul>
      </Group>
    </>
  );
}
