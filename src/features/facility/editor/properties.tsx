"use client";

import { useState } from "react";
import { editor as t } from "@/content/en/editor";
import { platform } from "@/content/en/platform";
import { selectObject, useFacility } from "../store";
import { usePersonal } from "../store/personal";
import type { Doc, SceneObject, Status, Zone } from "../types";
import { Group, IconButton, Switch } from "../ui/bits";
import { changeObject, changeZone, restoreObject, restoreZone } from "./change";
import { Choice, Num, Row, Text } from "./fields";

const DEG = 180 / Math.PI;

/** Right-hand panel: what is chosen, and everything about it that can be changed. */
export function Properties() {
  const facility = useFacility((s) => s.facility);
  const sel = useFacility((s) => s.selection);
  const object = sel?.kind === "object" ? facility.objects.find((o) => o.id === sel.id) : undefined;
  const zone = sel?.kind === "zone" ? facility.zones.find((z) => z.id === sel.id) : undefined;
  const open = !!object || !!zone;
  return (
    <aside className="fx-details" data-open={open} inert={!open} aria-hidden={!open}>
      {object && <ObjectForm key={object.id} o={object} zones={facility.zones} />}
      {zone && <ZoneForm key={zone.id} z={zone} />}
    </aside>
  );
}

const Head = ({ title, note }: { title: string; note: string }) => (
  <header>
    <div>
      <h2>{title}</h2>
      <p>{note}</p>
    </div>
    <IconButton icon="close" label={platform.zone.close} onClick={() => useFacility.setState({ selection: null })} />
  </header>
);

function ObjectForm({ o, zones }: { o: SceneObject; zones: Zone[] }) {
  const changed = usePersonal((s) => !!s.patch?.objects[o.id]);
  const at = (i: number, v: number) => changeObject(o.id, { at: [0, 1, 2].map((k) => (k === i ? v : o.at[k])) as [number, number, number] });
  const e = o.equipment;
  return (
    <div className="fx-details-in">
      <Head title={o.name} note={o.id} />
      <div className="fx-scroll">
        <div className="fx-row">
          <button type="button" className="fx-button" onClick={() => selectObject(o.id)}>{t.object.look}</button>
          <button type="button" className="fx-button" disabled={!changed} onClick={() => restoreObject(o.id)}>{t.object.restore}</button>
        </div>
        <Text label={t.object.name} value={o.name} max={80} set={(name) => name.trim() && changeObject(o.id, { name: name.trim() })} />
        <Choice label={t.object.zone} value={o.zone} set={(zone) => changeObject(o.id, { zone })} options={[...(zones.some((z) => z.id === o.zone) ? [] : [[o.zone, platform.section.all] as const]), ...zones.map((z) => [z.id, z.name] as const)]} />
        <Switch label={t.object.hidden} on={!!o.hidden} set={(hidden) => changeObject(o.id, { hidden })} />
        <Group title={t.object.position}>
          <Row>
            <Num label={t.object.x} value={o.at[0]} set={(v) => at(0, v)} />
            <Num label={t.object.z} value={o.at[2]} set={(v) => at(2, v)} />
            <Num label={t.object.y} value={o.at[1]} set={(v) => at(1, v)} />
          </Row>
          <Row>
            <Num label={t.object.turn} step={5} value={(o.ry ?? 0) * DEG} set={(v) => changeObject(o.id, { ry: v / DEG })} />
            <Num label={t.object.scale} step={0.05} min={0.1} max={20} value={o.scale ?? 1} set={(scale) => changeObject(o.id, { scale })} />
          </Row>
        </Group>
        {e && (
          <>
            <Group title={t.machine.title}>
              <Text label={t.machine.manufacturer} value={e.manufacturer} set={(manufacturer) => changeObject(o.id, { equipment: { manufacturer } })} />
              <Text label={t.machine.model} value={e.modelName} set={(modelName) => changeObject(o.id, { equipment: { modelName } })} />
              <Text label={t.machine.description} long value={e.description} set={(description) => changeObject(o.id, { equipment: { description } })} />
              <Text label={t.machine.capacity} value={e.capacity} set={(capacity) => changeObject(o.id, { equipment: { capacity } })} />
              <Choice<Status> label={t.machine.status} value={e.status} set={(status) => changeObject(o.id, { equipment: { status } })} options={(["running", "setup", "idle", "maintenance"] as const).map((s) => [s, platform.machine.status[s]] as const)} />
            </Group>
            <Group title={t.machine.specs}>
              {e.specs.map((s, i) => {
                const put = (c: Partial<typeof s>) => changeObject(o.id, { equipment: { specs: e.specs.map((x, k) => (k === i ? { ...x, ...c } : x)) } });
                return (
                  <div key={i} className="fx-line-edit">
                    <Text hide label={t.machine.label} value={s.label} set={(label) => put({ label })} />
                    <Text hide label={t.machine.value} value={s.value} set={(value) => put({ value })} />
                    <IconButton icon="trash" size={18} label={`${t.machine.remove}: ${s.label}`} onClick={() => changeObject(o.id, { equipment: { specs: e.specs.filter((_, k) => k !== i) } })} />
                  </div>
                );
              })}
              <button type="button" className="fx-button" onClick={() => changeObject(o.id, { equipment: { specs: [...e.specs, { label: "", value: "" }] } })}>{t.machine.add}</button>
            </Group>
            <DocsForm docs={e.docs} set={(docs) => changeObject(o.id, { equipment: { docs } })} />
          </>
        )}
      </div>
    </div>
  );
}

function ZoneForm({ z }: { z: Zone }) {
  const changed = usePersonal((s) => !!s.patch?.zones[z.id]);
  return (
    <div className="fx-details-in">
      <Head title={z.name} note={z.code} />
      <div className="fx-scroll">
        <Text label={t.zone.name} value={z.name} max={60} set={(name) => name.trim() && changeZone(z.id, { name: name.trim() })} />
        <Text label={t.zone.summary} long value={z.summary} set={(summary) => changeZone(z.id, { summary })} />
        <Text label={t.zone.detail} long value={z.detail} set={(detail) => changeZone(z.id, { detail })} />
        <Switch label={t.zone.hidden} on={!!z.hidden} set={(hidden) => changeZone(z.id, { hidden })} />
        <div className="fx-row"><button type="button" className="fx-button" disabled={!changed} onClick={() => restoreZone(z.id)}>{t.zone.restore}</button></div>
        <DocsForm docs={z.docs} set={(docs) => changeZone(z.id, { docs })} />
      </div>
    </div>
  );
}

const good = (href: string) => /^(https?:\/\/|\/(?!\/))/.test(href);

function DocsForm({ docs, set }: { docs: Doc[]; set: (d: Doc[]) => void }) {
  const [title, setTitle] = useState("");
  const [href, setHref] = useState("");
  const [bad, setBad] = useState(false);
  return (
    <Group title={t.docs.title}>
      <ul className="fx-list">
        {docs.map((d, i) => (
          <li key={d.href + i} className="fx-pair fx-doc"><span>{d.title}<em>{d.href}</em></span><IconButton icon="trash" size={18} label={`${t.machine.remove}: ${d.title}`} onClick={() => set(docs.filter((_, k) => k !== i))} /></li>
        ))}
      </ul>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!good(href.trim())) return setBad(true);
          set([...docs, { kind: "link", title: title.trim(), href: href.trim() }]);
          setTitle("");
          setHref("");
          setBad(false);
        }}
      >
        <label className="fx-edit"><span>{t.docs.name}</span><input value={title} maxLength={120} required onChange={(e) => setTitle(e.target.value)} /></label>
        <label className="fx-edit"><span>{t.docs.href}</span><input value={href} required aria-invalid={bad} onChange={(e) => setHref(e.target.value)} /></label>
        {bad && <p role="alert">{t.docs.bad}</p>}
        <button type="submit" className="fx-button">{t.docs.add}</button>
      </form>
    </Group>
  );
}
