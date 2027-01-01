"use client";

import { platform as t } from "@/content/en/platform";
import { closeInspect, fly, goTo, selectObject, useFacility } from "../store";
import type { Zone } from "../types";
import { Docs, FigureRow, Group, IconButton } from "./bits";
import { MachinePanel } from "./machine-panel";

/** What is known about the thing that was chosen. Absent while nothing is. */
export function Details() {
  const selection = useFacility((s) => s.selection);
  const facility = useFacility((s) => s.facility);
  const zone = selection?.kind === "zone" ? facility.zones.find((z) => z.id === selection.id) : undefined;
  const machine = selection?.kind === "equipment" ? facility.objects.find((o) => o.id === selection.id) : undefined;
  const open = useFacility((s) => s.inspect !== null);
  const show = zone ?? (open ? machine : undefined);
  return (
    <aside className="fx-details" data-open={!!show} inert={!show} aria-label="Details">
      {show && (
        <div key={show.id} className="fx-details-in">
          <header>
            <div>
              <h2>{zone ? zone.name : machine!.name.replace(` ${machine!.equipment!.tag}`, "")}</h2>
              {machine?.equipment && <p className="fx-status" data-status={machine.equipment.status}>{machine.equipment.tag}, {t.machine.status[machine.equipment.status].toLowerCase()}</p>}
            </div>
            <IconButton icon="close" label={t.zone.close} onClick={() => (open ? closeInspect() : useFacility.setState({ selection: null }))} />
          </header>
          <div className="fx-scroll">{zone ? <ZonePanel zone={zone} /> : <MachinePanel object={machine!} />}</div>
        </div>
      )}
    </aside>
  );
}

function ZonePanel({ zone }: { zone: Zone }) {
  const objects = useFacility((s) => s.facility.objects);
  const list = objects.filter((o) => o.zone === zone.id && o.equipment && !o.hidden);
  const above = () => {
    const [x0, z0, x1, z1] = zone.area;
    const r = Math.max(x1 - x0, z1 - z0);
    useFacility.setState((s) => ({ nav: "orbit", section: { ...s.section, hidden: ["roof", "services"], exploded: false, cut: null, floor: null } }));
    fly([(x0 + x1) / 2 - r * 0.45, r * 0.72 + 18, (z0 + z1) / 2 + r * 0.72], [(x0 + x1) / 2, 0, (z0 + z1) / 2]);
  };
  return (
    <>
      <p className="fx-lead">{zone.summary}</p>
      <div className="fx-row">
        <button type="button" className="fx-button" onClick={() => goTo(zone.view)}>{t.zone.enter}</button>
        <button type="button" className="fx-button" onClick={above}>{t.zone.above}</button>
        <button type="button" className="fx-button" onClick={() => useFacility.setState({ nav: "walk" })}>{t.zone.walk}</button>
      </div>
      <Group title={t.zone.figures}><dl>{zone.figures.map((f) => <FigureRow key={f.id} f={f} />)}</dl></Group>
      <Group title={t.zone.facts}>
        <p>{zone.detail}</p>
        <dl className="fx-facts">{zone.facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>
      </Group>
      {list.length > 0 && (
        <Group title={t.zone.equipment}>
          <div className="fx-tags">{list.map((o) => <button key={o.id} type="button" title={o.name} data-status={o.equipment!.status} onClick={() => selectObject(o.id)}>{o.equipment!.tag}</button>)}</div>
        </Group>
      )}
      {zone.docs.length > 0 && <Group title={t.zone.docs}><Docs docs={zone.docs} /></Group>}
    </>
  );
}
