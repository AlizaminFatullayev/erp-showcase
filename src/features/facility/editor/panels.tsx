"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { editor as t } from "@/content/en/editor";
import { goTo, selectObject, selectZone, useFacility } from "../store";
import { emptyPatch, newId, patchSchema, savePersonal, usePersonal } from "../store/personal";
import type { Facility, SceneObject } from "../types";
import { Group, IconButton } from "../ui/bits";
import { cameraNow, changeZone, countChanges, drop, put } from "./change";
import { Text } from "./fields";

/** Hierarchy: building, zone, kind of object, object. */
export function Scene() {
  const facility = useFacility((s) => s.facility);
  const chosen = useFacility((s) => (s.selection?.kind === "object" ? s.selection.id : null));
  const changed = usePersonal((s) => s.patch?.objects);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string[]>([]);
  const words = q.trim().toLowerCase();
  const tree = useMemo(() => {
    const by = new Map<string, Map<string, SceneObject[]>>();
    for (const o of facility.objects) {
      if (words && !`${o.name} ${o.id}`.toLowerCase().includes(words)) continue;
      if (!by.has(o.zone)) by.set(o.zone, new Map());
      const kinds = by.get(o.zone)!;
      const kind = o.equipment ? o.name.replace(` ${o.equipment.tag}`, "") : o.name;
      kinds.set(kind, [...(kinds.get(kind) ?? []), o]);
    }
    return by;
  }, [facility.objects, words]);
  const toggle = (k: string) => setOpen((v) => (v.includes(k) ? v.filter((x) => x !== k) : [...v, k]));
  const row = (o: SceneObject) => (
    <li key={o.id}>
      <button type="button" aria-current={chosen === o.id} onClick={() => selectObject(o.id)}><span>{o.name}</span><small>{changed?.[o.id] ? t.object.changed : (o.equipment?.tag ?? o.id)}</small></button>
    </li>
  );
  const zones = [...facility.zones.map((z) => [z.id, z.name] as const), ...[...tree.keys()].filter((k) => !facility.zones.some((z) => z.id === k)).map((k) => [k, k[0].toUpperCase() + k.slice(1)] as const)];
  return (
    <>
      <label className="fx-field"><span className="fx-sr">{t.filter}</span><input type="search" value={q} placeholder={t.filter} onChange={(e) => setQ(e.target.value)} /></label>
      {!tree.size && <p>{t.none}</p>}
      <ul className="fx-list fx-tree">
        {zones.filter(([id]) => tree.has(id)).map(([id, name]) => {
          const kinds = [...tree.get(id)!];
          const count = kinds.reduce((s, [, l]) => s + l.length, 0);
          const shown = open.includes(id) || (!!words && count < 40);
          return (
            <li key={id}>
              <button type="button" aria-expanded={shown} onClick={() => toggle(id)}><span>{name}</span><small>{count}</small></button>
              {shown && (
                <ul>
                  {kinds.map(([kind, list]) => {
                    if (list.length === 1) return row(list[0]);
                    const k = `${id}/${kind}`, on = open.includes(k) || (!!words && count < 40);
                    return (
                      <li key={k}>
                        <button type="button" aria-expanded={on} onClick={() => toggle(k)}><span>{kind}</span><small>{list.length}</small></button>
                        {on && <ul>{list.map(row)}</ul>}
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function Zones() {
  const zones = useFacility((s) => s.facility.zones);
  const chosen = useFacility((s) => (s.selection?.kind === "zone" ? s.selection.id : null));
  return (
    <ul className="fx-list">
      {zones.map((z) => (
        <li key={z.id} className="fx-pair">
          <button type="button" aria-current={chosen === z.id} data-hidden={z.hidden} onClick={() => (selectZone(z.id, false), goTo("open-plan"))}><span>{z.name}</span><small>{z.code}</small></button>
          <IconButton icon={z.hidden ? "hidden" : "shown"} size={18} label={`${t.zone.hidden}: ${z.name}`} on={!!z.hidden} onClick={() => changeZone(z.id, { hidden: !z.hidden })} />
        </li>
      ))}
    </ul>
  );
}

export function Spots({ original }: { original: Facility }) {
  const spots = useFacility((s) => s.facility.hotspots);
  const placing = useFacility((s) => s.tool === "spot");
  const point = useFacility((s) => (s.tool === "spot" ? s.points[0] : undefined));
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    if (!point) return;
    const id = newId("spot");
    put("hotspots", { id, title: t.spots.fresh, text: "", at: point.map((n) => Math.round(n * 100) / 100) as [number, number, number] });
    useFacility.setState({ tool: null, points: [] });
    setOpen(id); // eslint-disable-line react-hooks/set-state-in-effect -- the click happens in the scene, outside React
  }, [point]);
  return (
    <>
      <p>{t.spots.text}</p>
      <div className="fx-row">
        <button type="button" className={`fx-button ${placing ? "" : "fx-strong"}`} onClick={() => useFacility.setState({ tool: placing ? null : "spot", points: [], popover: null })}>{placing ? t.spots.cancel : t.spots.add}</button>
      </div>
      {placing && <p role="status">{t.spots.placing}</p>}
      <ul className="fx-list">
        {spots.map((h) => (
          <li key={h.id}>
            <button type="button" aria-expanded={open === h.id} onClick={() => setOpen(open === h.id ? null : h.id)}><span>{h.title}</span></button>
            {open === h.id && (
              <div className="fx-nest">
                <Text label={t.spots.title} value={h.title} max={80} set={(title) => title.trim() && put("hotspots", { ...h, title })} />
                <Text label={t.spots.note} long value={h.text} set={(text) => put("hotspots", { ...h, text })} />
                <button type="button" className="fx-button" onClick={() => drop("hotspots", h.id, original.hotspots.some((x) => x.id === h.id))}>{t.spots.remove}</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

export function Views({ original }: { original: Facility }) {
  const facility = useFacility((s) => s.facility);
  const [open, setOpen] = useState<string | null>(null);
  const used = useMemo(() => new Set([facility.home, "open-plan", ...facility.zones.map((z) => z.view), ...facility.presentations.flatMap((p) => p.steps.map((s) => s.view))]), [facility]);
  return (
    <>
      <p>{t.views.text}</p>
      <div className="fx-row">
        <button
          type="button"
          className="fx-button fx-strong"
          onClick={() => {
            const id = newId("view");
            put("bookmarks", { id, name: t.views.fresh, ...cameraNow() });
            setOpen(id);
          }}
        >
          {t.views.add}
        </button>
      </div>
      <ul className="fx-list">
        {[...facility.bookmarks].reverse().sort((a, b) => Number(original.bookmarks.some((x) => x.id === a.id)) - Number(original.bookmarks.some((x) => x.id === b.id))).map((b) => (
          <li key={b.id}>
            <button type="button" aria-expanded={open === b.id} onClick={() => (goTo(b.id), setOpen(open === b.id ? null : b.id))}><span>{b.name}</span></button>
            {open === b.id && (
              <div className="fx-nest">
                <Text label={t.views.name} value={b.name} max={60} set={(name) => name.trim() && put("bookmarks", { ...b, name })} />
                <div className="fx-row">
                  <button type="button" className="fx-button" onClick={() => put("bookmarks", { ...b, ...cameraNow() })}>{t.views.update}</button>
                  <button type="button" className="fx-button" disabled={used.has(b.id)} title={used.has(b.id) ? t.views.used : undefined} onClick={() => drop("bookmarks", b.id, original.bookmarks.some((x) => x.id === b.id))}>{t.views.remove}</button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

export function File({ original }: { original: Facility }) {
  const patch = usePersonal((s) => s.patch);
  const kept = usePersonal((s) => s.kept);
  const n = countChanges(patch);
  const input = useRef<HTMLInputElement>(null);
  const [said, setSaid] = useState<string | null>(null);
  const save = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(patch, null, 2)], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: `${original.id}-changes.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const read = async (f: globalThis.File | undefined) => {
    if (!f) return;
    try {
      const got = patchSchema.safeParse(JSON.parse(await f.text()));
      if (!got.success) setSaid(t.file.bad);
      else if (got.data.facility !== original.id) setSaid(t.file.other);
      else {
        savePersonal(got.data);
        setSaid(t.file.read);
      }
    } catch {
      setSaid(t.file.bad);
    }
  };
  return (
    <>
      <p className="fx-lead">{n ? `${n} ${t.file.changes}` : t.file.noChanges}</p>
      <p>{kept ? t.file.saved : t.file.notSaved}</p>
      <div className="fx-row">
        <button type="button" className="fx-button fx-strong" disabled={!n} onClick={save}>{t.file.export}</button>
        <button type="button" className="fx-button" onClick={() => input.current?.click()}>{t.file.import}</button>
        <input ref={input} type="file" accept="application/json,.json" hidden onChange={(e) => (void read(e.target.files?.[0]), (e.target.value = ""))} />
      </div>
      <p role="status">{said}</p>
      <Group title={t.file.reset}>
        <p>{t.file.resetNote}</p>
        <button type="button" className="fx-button" disabled={!n} onClick={() => savePersonal(emptyPatch(original.id))}>{t.file.reset}</button>
      </Group>
      <p className="fx-note">{t.file.access}</p>
    </>
  );
}

