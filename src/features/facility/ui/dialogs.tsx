"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { platform as t } from "@/content/en/platform";
import { linkShare } from "../share";
import { goTo, selectObject, selectZone, showFloor, useFacility } from "../store";
import { IconButton } from "./bits";
import { showBuilding } from "./navigator";

export function Dialog({ title, children, close, className = "" }: { title: string; children: ReactNode; close: () => void; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const back = document.activeElement as HTMLElement | null;
    el.showModal();
    el.querySelector<HTMLElement>("input")?.focus();
    return () => {
      el.close();
      back?.focus?.({ preventScroll: true });
    };
  }, []);
  return (
    <dialog ref={ref} className={`fx-dialog ${className}`} aria-label={title} onCancel={(e) => (e.preventDefault(), close())} onClick={(e) => e.target === ref.current && close()}>
      <div>
        <header>
          <h2>{title}</h2>
          <IconButton icon="close" label={t.zone.close} onClick={close} />
        </header>
        {children}
      </div>
    </dialog>
  );
}

interface Hit { kind: keyof typeof t.search.kinds; id: string; name: string; note: string; go: () => void }

export function Search() {
  const facility = useFacility((s) => s.facility);
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const close = () => useFacility.setState({ search: false });
  const all = useMemo<Hit[]>(() => [
    ...facility.zones.filter((z) => !z.hidden).map((z): Hit => ({ kind: "zone", id: z.id, name: z.name, note: z.code, go: () => selectZone(z.id) })),
    ...facility.buildings.flatMap((b): Hit[] => [
      { kind: "building", id: b.id, name: b.name, note: "", go: () => (b.floors ? showFloor(null) : showBuilding(b)) },
      ...(b.floors ?? []).map((f): Hit => ({ kind: "floor", id: f.id, name: f.name, note: b.name, go: () => showFloor(f.id) })),
    ]),
    ...facility.objects.filter((o) => o.equipment && !o.hidden).map((o): Hit => ({ kind: "equipment", id: o.id, name: o.name, note: `${o.equipment!.modelName} ${o.equipment!.processes.join(" ")} ${facility.zones.find((z) => z.id === o.zone)?.name ?? ""}`, go: () => selectObject(o.id) })),
    ...facility.bookmarks.map((b): Hit => ({ kind: "view", id: b.id, name: b.name, note: "", go: () => goTo(b.id) })),
  ], [facility]);
  const hits = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return all.filter((h) => h.kind === "zone");
    const score = (h: Hit) => (h.name.toLowerCase().startsWith(words[0]) ? 0 : h.name.toLowerCase().includes(words[0]) ? 1 : 2);
    return all.filter((h) => words.every((w) => `${h.name} ${h.note} ${t.search.kinds[h.kind]}`.toLowerCase().includes(w))).sort((a, b) => score(a) - score(b)).slice(0, 40);
  }, [all, q]);
  const pick = (h?: Hit) => {
    if (!h) return;
    close();
    h.go();
  };
  return (
    <Dialog title={t.search.title} close={close} className="fx-search">
      <input
        type="search" role="combobox" aria-expanded aria-controls="fx-hits" aria-activedescendant={hits[at] ? `fx-hit-${at}` : undefined} value={q} placeholder={t.search.placeholder} aria-label={t.search.title}
        onChange={(e) => (setQ(e.target.value), setAt(0))}
        onKeyDown={(e) => {
          if (!/^(ArrowDown|ArrowUp|Enter)$/.test(e.key)) return;
          e.preventDefault();
          if (e.key === "Enter") pick(hits[at]);
          else setAt(Math.max(0, Math.min(hits.length - 1, at + (e.key === "ArrowDown" ? 1 : -1))));
        }}
      />
      <ul id="fx-hits" role="listbox" aria-label={t.search.title}>
        {hits.map((h, i) => (
          <li key={h.kind + h.id} id={`fx-hit-${i}`} role="option" aria-selected={i === at} ref={i === at ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined} onClick={() => pick(h)} onPointerMove={() => i !== at && setAt(i)}>
            <span>{h.name}</span>
            <small>{t.search.kinds[h.kind]}</small>
          </li>
        ))}
      </ul>
      {!hits.length && <p role="status">{t.search.none}</p>}
    </Dialog>
  );
}

const links = [["/erp", t.brandHome], ["/tools", "Machine holograms"], ["/showcase", "Plant showcase for buyers"], ["/solutions", "ERP modules"], ["/company", "Company"], ["/contact", "Contact"], ["/credits", "Credits and licences"], ["/privacy", "Privacy"]] as const;

export function Settings() {
  const quality = useFacility((s) => s.quality);
  const guest = useFacility((s) => s.guest);
  const connections = useFacility((s) => s.facility.connections);
  return (
    <Dialog title={t.settings.title} close={() => useFacility.setState({ settings: false })}>
      <fieldset>
        <legend>{t.settings.quality}</legend>
        <div className="fx-segment">{(["auto", "high", "balanced", "light"] as const).map((q) => <button key={q} type="button" aria-pressed={quality === q} onClick={() => useFacility.setState({ quality: q })}>{t.settings[q]}</button>)}</div>
      </fieldset>
      <h3>{t.settings.data}</h3>
      <p>{t.demoNote}</p>
      <dl className="fx-facts">{connections.map((c) => <div key={c.id}><dt>{c.name} <small>{c.feeds.join(", ")}</small></dt><dd>{c.source === "live" ? (c.state === "connected" ? t.settings.connected : t.settings.not) : t.source[c.source]}</dd></div>)}</dl>
      <h3>{t.settings.keys}</h3>
      <dl className="fx-facts">{t.settings.keyList.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {!guest && (
        <>
          <p><Link className="fx-button" href="/editor">{t.settings.editor}</Link></p>
          <p className="fx-note">{t.settings.editorNote}</p>
        </>
      )}
      <h3>{t.settings.site}</h3>
      <ul className="fx-docs">{links.map(([href, name]) => <li key={href}><Link href={href}>{name}</Link></li>)}</ul>
    </Dialog>
  );
}

export function Share() {
  const id = useFacility((s) => s.share);
  const facility = useFacility((s) => s.facility);
  const show = facility.presentations.find((p) => p.id === id);
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (show) void linkShare.create(facility, show, { access: "public" }).then(setLink);
  }, [facility, show]);
  if (!show) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      field.current?.select();
    }
  };
  return (
    <Dialog title={t.share.title} close={() => useFacility.setState({ share: null })}>
      <p className="fx-lead">{show.name}</p>
      <div className="fx-inline">
        <input ref={field} readOnly value={link} aria-label={t.share.link} onFocus={(e) => e.target.select()} />
        <button type="button" className="fx-button fx-strong" disabled={!link} onClick={copy}>{copied ? t.share.copied : t.share.copy}</button>
      </div>
      <p>{t.share.note}</p>
      <dl className="fx-facts">
        <div><dt>{t.share.public}</dt><dd>{t.settings.connected}</dd></div>
        <div><dt>{t.share.private}</dt><dd>{t.share.server.split(".")[0]}</dd></div>
        <div><dt>{t.share.expiring}</dt><dd>{t.share.server.split(".")[0]}</dd></div>
      </dl>
      <p className="fx-note">{t.share.server}</p>
    </Dialog>
  );
}
