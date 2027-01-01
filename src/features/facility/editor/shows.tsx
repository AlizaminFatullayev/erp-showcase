"use client";

import { useState } from "react";
import { editor as t } from "@/content/en/editor";
import { figuresOf, present, useFacility } from "../store";
import { newId } from "../store/personal";
import type { Facility, Presentation, Step } from "../types";
import { Group, IconButton, Switch } from "../ui/bits";
import { drop, put } from "./change";
import { Choice, Num, Row, Text } from "./fields";

/** Presentations: order, camera, words, figures, pace and transition of every step. */
export function Shows({ original }: { original: Facility }) {
  const shows = useFacility((s) => s.facility.presentations);
  const [open, setOpen] = useState<string | null>(null);
  const show = shows.find((p) => p.id === open);
  const add = (from?: Presentation) => {
    const p: Presentation = { id: newId("show"), name: from ? `${from.name} 2` : t.shows.fresh, steps: from?.steps ?? [] };
    put("presentations", p);
    setOpen(p.id);
  };
  return (
    <>
      <ul className="fx-list">
        {shows.map((p) => (
          <li key={p.id} className="fx-pair">
            <button type="button" aria-current={open === p.id} onClick={() => setOpen(p.id)}><span>{p.name}</span><small>{p.steps.length}</small></button>
            <IconButton icon="play" size={18} label={`${t.shows.play}: ${p.name}`} disabled={!p.steps.length} onClick={() => present(p.id)} />
          </li>
        ))}
      </ul>
      <div className="fx-row">
        <button type="button" className="fx-button fx-strong" onClick={() => add()}>{t.shows.add}</button>
        {show && <button type="button" className="fx-button" onClick={() => add(show)}>{t.shows.copy}</button>}
      </div>
      {show && <Steps key={show.id} show={show} original={original.presentations.some((p) => p.id === show.id)} only={shows.length < 2} />}
    </>
  );
}

function Steps({ show, original, only }: { show: Presentation; original: boolean; only: boolean }) {
  const facility = useFacility((s) => s.facility);
  const [open, setOpen] = useState<string | null>(null);
  const save = (steps: Step[]) => put("presentations", { ...show, steps });
  const change = (id: string, c: Partial<Step>) => save(show.steps.map((s) => (s.id === id ? { ...s, ...c } : s)));
  const move = (i: number, by: number) => {
    const next = [...show.steps];
    const [s] = next.splice(i, 1);
    next.splice(i + by, 0, s);
    save(next);
  };
  const figures = figuresOf(facility);
  return (
    <Group title={show.name}>
      <Text label={t.shows.name} value={show.name} max={60} set={(name) => name.trim() && put("presentations", { ...show, name })} />
      <ol className="fx-list">
        {show.steps.map((s, i) => (
          <li key={s.id}>
            <div className="fx-pair">
              <button type="button" aria-expanded={open === s.id} onClick={() => setOpen(open === s.id ? null : s.id)}><span>{i + 1}. {s.title}</span><small>{s.seconds} s</small></button>
              <IconButton icon="up" size={16} label={`${t.shows.up}: ${s.title}`} disabled={i === 0} onClick={() => move(i, -1)} />
              <IconButton icon="down" size={16} label={`${t.shows.down}: ${s.title}`} disabled={i === show.steps.length - 1} onClick={() => move(i, 1)} />
            </div>
            {open === s.id && (
              <div className="fx-nest">
                <Text label={t.shows.title} value={s.title} max={120} set={(title) => title.trim() && change(s.id, { title })} />
                <Text label={t.shows.text} long value={s.text} set={(text) => change(s.id, { text })} />
                <Choice label={t.shows.view} value={s.view} set={(view) => change(s.id, { view })} options={facility.bookmarks.map((b) => [b.id, b.name] as const)} />
                <Choice label={t.shows.zone} value={s.zone ?? ""} set={(zone) => change(s.id, { zone: zone || undefined })} options={[["", t.shows.noZone], ...facility.zones.map((z) => [z.id, z.name] as const)]} />
                <Row>
                  <Num label={t.shows.seconds} step={1} min={2} max={600} value={s.seconds} set={(seconds) => change(s.id, { seconds })} />
                  <Choice<Step["transition"]> label={t.shows.transition} value={s.transition} set={(transition) => change(s.id, { transition })} options={[["glide", t.shows.glide], ["cut", t.shows.cut]]} />
                </Row>
                <Choice label={t.shows.stage} value={s.stage ?? ""} set={(stage) => change(s.id, { stage: stage || undefined })} options={[["", t.shows.noStage], ...facility.scenario.stages.map((x) => [x.id, x.name] as const)]} />
                <Switch label={t.shows.orbit} on={!!s.orbit} set={(orbit) => change(s.id, { orbit })} />
                <fieldset className="fx-checks">
                  <legend>{t.shows.figures}</legend>
                  {figures.map((f) => (
                    <label key={f.id}>
                      <input type="checkbox" checked={!!s.figures?.includes(f.id)} disabled={!s.figures?.includes(f.id) && (s.figures?.length ?? 0) >= 4} onChange={(e) => change(s.id, { figures: e.target.checked ? [...(s.figures ?? []), f.id] : s.figures?.filter((x) => x !== f.id) })} />
                      {f.label}
                    </label>
                  ))}
                </fieldset>
                <div className="fx-row">
                  <button type="button" className="fx-button" onClick={() => present(show.id, i)}>{t.shows.see}</button>
                  <button type="button" className="fx-button" onClick={() => save(show.steps.filter((x) => x.id !== s.id))}>{t.shows.removeStep}</button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ol>
      <div className="fx-row">
        <button
          type="button"
          className="fx-button"
          onClick={() => {
            const id = newId("step");
            save([...show.steps, { id, title: `${t.shows.step} ${show.steps.length + 1}`, text: "", view: facility.home, seconds: 12, transition: "glide" }]);
            setOpen(id);
          }}
        >
          {t.shows.addStep}
        </button>
        <button type="button" className="fx-button" disabled={only} onClick={() => drop("presentations", show.id, original)}>{t.shows.remove}</button>
      </div>
    </Group>
  );
}
