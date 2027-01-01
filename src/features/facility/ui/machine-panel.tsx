"use client";

import { useMemo, useState } from "react";
import { platform as t } from "@/content/en/platform";
import { heldBy, toRefit, toTakeOff, useBreakdown, type Breakdown, type Piece } from "../equipment/pieces";
import { equipmentView, fly, inspect, refit, selectZone, takeOff, useFacility } from "../store";
import type { SceneObject } from "../types";
import { Docs, Group, Source } from "./bits";

const FASTENERS = new Set(["screw", "nut", "slot-nut", "washer"]);

export function MachinePanel({ object }: { object: SceneObject }) {
  const info = object.equipment!;
  const state = useFacility((s) => s.inspect)!;
  const zone = useFacility((s) => s.facility.zones.find((z) => z.id === object.zone));
  const data = useBreakdown(info);
  const [tab, setTab] = useState<"overview" | "parts">(info.cad ? "parts" : "overview");
  const look = (isolated: boolean, exploded: number) => {
    inspect({ isolated, exploded });
    const now = useFacility.getState().inspect!;
    if (isolated !== state.isolated || Boolean(exploded) !== Boolean(now.exploded) || exploded === 1 || (!exploded && state.exploded > 0)) {
      const v = equipmentView(object.id, exploded ? 1.75 : 1);
      fly(v.position, v.target);
    }
  };
  return (
    <>
      <p className="fx-origin" data-real={info.origin === "manufacturer"}>{info.origin === "manufacturer" ? t.machine.real : t.machine.concept}</p>
      <div className="fx-segment" role="group" aria-label="View">
        <button type="button" aria-pressed={!state.isolated} onClick={() => look(false, state.exploded)}>{t.machine.place}</button>
        <button type="button" aria-pressed={state.isolated} onClick={() => look(true, state.exploded)}>{t.machine.isolate}</button>
      </div>
      <label className="fx-slider">
        <span>{t.machine.explode}</span>
        <input type="range" min={0} max={1} step={0.01} value={state.exploded} onChange={(e) => inspect({ exploded: Number(e.target.value), run: false })} onPointerUp={(e) => look(state.isolated, Number((e.target as HTMLInputElement).value))} disabled={!data || data === "failed"} />
      </label>
      <div className="fx-tabs" role="tablist">
        {(["overview", "parts"] as const).map((k) => <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)}>{t.machine[k]}</button>)}
      </div>
      {tab === "overview" ? (
        <div role="tabpanel">
          <p>{info.description}</p>
          <dl className="fx-facts">
            <div><dt>{t.machine.maker}</dt><dd>{info.manufacturer}</dd></div>
            <div><dt>{t.machine.model}</dt><dd>{info.modelName}</dd></div>
            <div><dt>{t.machine.capacity}</dt><dd>{info.capacity}</dd></div>
            {!!info.utilisation && <div><dt>{t.machine.utilisation} <Source of="demo" /></dt><dd>{info.utilisation}%</dd></div>}
            <div><dt>{t.machine.processes}</dt><dd>{info.processes.join(", ")}</dd></div>
          </dl>
          <Group title={t.machine.specs}>
            <dl className="fx-facts">{info.specs.map((s) => <div key={s.label}><dt>{s.label}</dt><dd>{s.value}</dd></div>)}</dl>
          </Group>
          {!info.cad && <button type="button" className="fx-button" aria-pressed={state.run} disabled={state.exploded > 0 || state.removed.length > 0} onClick={() => inspect({ run: !state.run })}>{state.run ? t.sim.pause : t.machine.run}</button>}
          {info.docs.length > 0 && <Group title={t.machine.docs}><Docs docs={info.docs} /></Group>}
          {zone && <button type="button" className="fx-button" onClick={() => selectZone(zone.id)}>{zone.name}</button>}
        </div>
      ) : (
        <div role="tabpanel">{data === null ? <p role="status">{t.machine.loading}</p> : data === "failed" ? <p role="alert">{t.machine.failed}</p> : <Parts data={data} />}</div>
      )}
    </>
  );
}

function Parts({ data }: { data: Breakdown }) {
  const state = useFacility((s) => s.inspect)!;
  const off = useMemo(() => new Set(state.removed), [state.removed]);
  const chosen = data.pieces.find((p) => p.id === state.part);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const shown = chosen && data.groups.length > 1 ? chosen.group : openGroup;
  const everything = () => {
    const order: string[] = [];
    const seen = new Set(off);
    for (const g of data.groups) for (const p of data.pieces) if (p.group === g.id) for (const k of toTakeOff(data.pieces, seen, p.id)) {
      seen.add(k);
      order.push(k);
    }
    takeOff(order);
  };
  return (
    <>
      {chosen ? <Chosen key={chosen.id} piece={chosen} data={data} off={off} /> : <p>{t.machine.pick}</p>}
      <p className="fx-count" role="status">{t.machine.count(off.size, data.pieces.length)}</p>
      <div className="fx-row">
        <button type="button" className="fx-button" disabled={off.size === data.pieces.length} onClick={everything}>{t.machine.all}</button>
        <button type="button" className="fx-button" disabled={!off.size} onClick={() => refit([...state.removed])}>{t.machine.none}</button>
      </div>
      {data.groups.length === 1 ? (
        <ul className="fx-list fx-parts">{data.pieces.map((p) => <PartRow key={p.id} list={[p]} off={off} part={state.part} />)}</ul>
      ) : (
        data.groups.map((g) => {
          const pieces = data.pieces.filter((p) => p.group === g.id);
          const open = shown === g.id;
          const names = new Map<string, Piece[]>();
          for (const p of pieces) names.set(p.name, [...(names.get(p.name) ?? []), p]);
          return (
            <section key={g.id} className="fx-assembly">
              <button type="button" aria-expanded={open} onClick={() => (setOpenGroup(open ? null : g.id), inspect({ part: null }))}>
                <span>{g.name}</span>
                <small>{pieces.length}</small>
              </button>
              {open && (
                <>
                  <p>{g.does}</p>
                  <ul className="fx-list fx-parts">{[...names].map(([n, list]) => <PartRow key={n} list={list} off={off} part={state.part} />)}</ul>
                </>
              )}
            </section>
          );
        })
      )}
      {state.fitted.length > 0 && (
        <Group title={t.machine.fitted}>
          <ul className="fx-plain">{state.fitted.map((id) => data.pieces.find((p) => p.id === id)).map((p) => p && <li key={p.id}>{p.name}{p.ref ? `, ${p.ref}` : ""}</li>)}</ul>
        </Group>
      )}
      {data.cad && (
        <Group title={t.machine.licence}>
          <p className="fx-note">
            {data.cad.machine.copyright}, {data.cad.machine.licence}. <a href={data.cad.machine.source} target="_blank" rel="noreferrer">{data.cad.machine.file}</a>
          </p>
          <p className="fx-note">{data.cad.machine.changes}</p>
          <p className="fx-note">{t.machine.orderNote}</p>
        </Group>
      )}
    </>
  );
}

/** One kind of part. Pressing it again walks through its copies on the machine. */
function PartRow({ list, off, part }: { list: Piece[]; off: ReadonlySet<string>; part: string | null }) {
  const at = list.findIndex((p) => p.id === part);
  const gone = list.filter((p) => off.has(p.id)).length;
  return (
    <li>
      <button type="button" aria-current={at >= 0} data-off={gone === list.length} onClick={() => inspect({ part: list[(at + 1) % list.length].id })} onPointerEnter={() => useFacility.setState({ hoverPart: list[Math.max(0, at)].id })} onPointerLeave={() => useFacility.setState({ hoverPart: null })}>
        <span>{list[0].name}</span>
        <small>{at >= 0 && list.length > 1 ? `${at + 1} of ${list.length}` : gone ? `${gone} of ${list.length} off` : list.length > 1 ? list.length : ""}</small>
      </button>
    </li>
  );
}

function Chosen({ piece, data, off }: { piece: Piece; data: Breakdown; off: ReadonlySet<string> }) {
  const away = off.has(piece.id);
  const held = heldBy(data.pieces, off, piece.id);
  const first = away ? [] : toTakeOff(data.pieces, off, piece.id).slice(0, -1);
  const kinds = new Map(data.pieces.map((p) => [p.id, p.kind]));
  const onlyFasteners = first.every((k) => FASTENERS.has(kinds.get(k)!));
  const concept = piece.kind === "assembly";
  return (
    <div className="fx-chosen">
      <h3>{piece.name}</h3>
      {piece.does && <p>{piece.does}</p>}
      {!concept && <p>{t.machine.number}: {piece.ref ?? t.machine.noNumber}</p>}
      <p>{away ? t.machine.off : held.length ? (concept ? t.machine.covered : t.machine.heldBy(held.length)) : t.machine.free}</p>
      <div className="fx-row">
        {away ? (
          <>
            <button type="button" className="fx-button fx-strong" onClick={() => refit(toRefit(data.pieces, off, piece.id))}>{t.machine.putBack}</button>
            <button type="button" className="fx-button" onClick={() => refit(toRefit(data.pieces, off, piece.id), piece.id)}>{t.machine.replace}</button>
          </>
        ) : (
          <button type="button" className="fx-button fx-strong" onClick={() => takeOff([...first, piece.id])}>{!first.length ? t.machine.takeOff : onlyFasteners ? t.machine.takeOffWith(first.length) : t.machine.takeOffAfter(first.length)}</button>
        )}
      </div>
    </div>
  );
}
