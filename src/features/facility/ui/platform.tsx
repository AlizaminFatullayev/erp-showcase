"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { platform as t } from "@/content/en/platform";
import { asset } from "@/lib/utils/paths";
import { covered } from "../scene/rig";
import { linkShare } from "../share";
import { closeInspect, endPresentation, goTo, present, selectObject, selectZone, useFacility } from "../store";
import { applyPatch, loadPersonal, usePersonal } from "../store/personal";
import type { Facility } from "../types";
import { PresentationBar, SimulationBar } from "./bars";
import { Icon, IconButton, Source } from "./bits";
import { Details } from "./details";
import { Search, Settings, Share } from "./dialogs";
import { Navigator } from "./navigator";
import { MoveHelp, Overlays } from "./overlays";
import { Toolbar } from "./toolbar";
import "./platform.css";

const Viewport = dynamic(() => import("../scene/viewport"), { ssr: false });
const Debug = dynamic(() => import("./debug"), { ssr: false });

/** Whether this browser can draw the scene at all. Asked once, on the client. */
export function canDraw() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/** The facility as a visitor meets it: explore, inspect, present. */
export function Platform({ facility }: { facility: Facility }) {
  const [stage, setStage] = useState<"wait" | "draw" | "words">("wait");
  const [small, setSmall] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const patch = usePersonal((s) => s.patch);
  const begun = useRef(false);

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const follow = () => useFacility.setState({ reduced: reduced.matches });
    follow();
    reduced.addEventListener("change", follow);
    return () => reduced.removeEventListener("change", follow);
  }, []);

  useEffect(() => {
    if (begun.current) return;
    begun.current = true;
    // Links from before the facility became the home page.
    const old = new URLSearchParams(location.search).get("area");
    if (old) return location.replace(`${asset("/erp")}?area=${encodeURIComponent(old)}${location.hash}`);
    void (async () => {
      const shared = location.hash.startsWith("#show=") ? await linkShare.open(location.href) : undefined;
      const good = shared && shared.facility === facility.id;
      // A shared link shows the facility as published, with the sender's steps and views.
      const shown: Facility = good
        ? { ...facility, bookmarks: [...facility.bookmarks.filter((b) => !shared.views.some((v) => v.id === b.id)), ...shared.views], presentations: [shared.presentation] }
        : applyPatch(facility, loadPersonal(facility.id));
      useFacility.setState({ facility: shown, editing: false, guest: !!good, ready: 0, presenting: null, inspect: null, selection: null });
      if (shared === null || (shared && !good)) setNotice(t.share.bad);
      const q = new URLSearchParams(location.search);
      goTo(shown.home);
      if (good) present(shared.presentation.id);
      else if (q.get("zone")) selectZone(q.get("zone")!);
      else if (q.get("machine")) selectObject(q.get("machine")!);
      else if (q.get("view")) goTo(q.get("view")!);
      setSmall(matchMedia("(max-width: 820px), (pointer: coarse) and (max-width: 1100px)").matches);
      setStage(canDraw() ? "draw" : "words");
    })();
  }, [facility]);

  // Views saved while exploring show up at once.
  useEffect(() => {
    if (stage === "wait" || !patch || useFacility.getState().guest) return;
    useFacility.setState({ facility: applyPatch(facility, patch) });
  }, [patch, facility, stage]);

  useCovered();
  useKeys();
  useAddress(stage !== "wait");

  if (stage === "words") return <InWords facility={facility} />;
  return (
    <div className="fx" data-stage={stage}>
      {/* One description for people who do not see the scene. */}
      <h1 className="fx-sr">{facility.company}, {facility.name}</h1>
      <div className="fx-view">{stage === "draw" && <Viewport small={small} />}</div>
      <Curtain />
      {stage === "draw" && <Interface facility={facility} notice={notice} clear={() => setNotice(null)} />}
    </div>
  );
}

function Interface({ notice, clear }: { facility: Facility; notice: string | null; clear: () => void }) {
  const presenting = useFacility((s) => s.presenting !== null);
  const running = useFacility((s) => s.sim.on);
  const search = useFacility((s) => s.search);
  const settings = useFacility((s) => s.settings);
  const share = useFacility((s) => s.share);
  // Small windows have room for one panel: what was opened last replaces the other.
  useEffect(
    () =>
      useFacility.subscribe((now, was) => {
        if (window.innerWidth > 1020) return;
        if (now.selection && now.selection !== was.selection && now.panel && now.panel === was.panel) useFacility.setState({ panel: null });
        else if (now.panel && now.panel !== was.panel && now.selection) useFacility.setState({ selection: null, inspect: null });
      }),
    [],
  );
  return (
    <>
      <Overlays />
      {presenting ? (
        <PresentationBar />
      ) : (
        <>
          <TopBar />
          <Navigator />
          <Details />
          <MoveHelp />
          {new URLSearchParams(location.search).get("debug") === "1" && <Debug />}
          <div className="fx-dock">
            {running && <SimulationBar />}
            <Toolbar />
          </div>
        </>
      )}
      {search && <Search />}
      {settings && <Settings />}
      {share && <Share key={share} />}
      {notice && <div className="fx-notice" role="alert"><p>{notice}</p><IconButton icon="close" label={t.zone.close} onClick={clear} /></div>}
    </>
  );
}

/** Laid out like the title block of a drawing: who, what, which view, how it is shown, where the figures come from. */
export function TopBar() {
  const facility = useFacility((s) => s.facility);
  const mode = useFacility((s) => (s.inspect ? "focus" : s.sim.on ? "simulation" : s.nav !== "orbit" ? s.nav : s.section.exploded || s.section.cut || s.section.hidden.length || s.section.building || s.section.floor ? "section" : s.flight?.position === s.facility.bookmarks.find((b) => b.id === s.facility.home)?.position ? "overview" : "orbit"));
  const view = useFacility((s) => {
    if (s.sim.on && s.sim.follow) return s.facility.scenario.stages[s.sim.stage].name;
    if (s.selection?.kind === "equipment") return s.facility.objects.find((o) => o.id === s.selection!.id)?.name;
    if (s.section.floor) return s.facility.buildings.flatMap((b) => b.floors ?? []).find((f) => f.id === s.section.floor)?.name;
    if (s.selection?.kind === "zone") return s.facility.zones.find((z) => z.id === s.selection!.id)?.name;
    return s.facility.bookmarks.find((b) => b.position === s.flight?.position)?.name ?? s.facility.name;
  });
  return (
    <header className="fx-top">
      <p className="fx-company">{facility.company}</p>
      <dl>
        <div><dt>{t.titleBlock.facility}</dt><dd>{facility.name}</dd></div>
        <div><dt>{t.titleBlock.view}</dt><dd>{view}</dd></div>
        <div><dt>{t.titleBlock.mode}</dt><dd>{t.modes[mode]}</dd></div>
        {facility.isDemo && <div className="fx-data" title={t.demoNote}><dt>{t.titleBlock.data}</dt><dd><Source of="demo" /></dd></div>}
      </dl>
      <button type="button" className="fx-find" onClick={() => useFacility.setState({ search: true })}><Icon name="search" size={18} /><span>{t.search.open}</span><kbd>/</kbd></button>
      <IconButton icon="settings" label={t.settings.title} onClick={() => useFacility.setState({ settings: true })} />
    </header>
  );
}

/** Still picture until the site stands, then it lifts. */
export function Curtain() {
  const ready = useFacility((s) => s.ready);
  const up = ready > 0.3;
  return (
    <>
      <div className="fx-curtain" data-up={up} aria-hidden><Image src={asset("/images/facility/overview.webp")} alt="" fill priority sizes="100vw" unoptimized /></div>
      <p className="fx-progress" data-done={ready >= 1} role="status">{ready < 1 && <>{t.loading} <span>{Math.round(ready * 100)}%</span></>}<i style={{ transform: `scaleX(${ready})` }} /></p>
    </>
  );
}

function InWords({ facility }: { facility: Facility }) {
  return (
    <main className="fx-words">
      <Image src={asset("/images/facility/overview.webp")} alt={facility.summary} width={1920} height={1080} unoptimized />
      <h1>{facility.company}, {facility.name}</h1>
      <h2>{t.fallback.title}</h2>
      <p>{t.fallback.text}</p>
      <h2>{t.fallback.areas}</h2>
      <dl>{facility.zones.map((z) => <div key={z.id}><dt>{z.name}</dt><dd>{z.summary} {z.detail}</dd></div>)}</dl>
    </main>
  );
}

/** Tells the camera how much of the window the open panels take. */
export function useCovered(extra = "") {
  const key = useFacility((s) => [s.panel, s.selection?.id, s.inspect?.id, s.presenting?.id, extra].join());
  const ready = useFacility((s) => s.ready >= 1);
  useEffect(() => {
    const measure = () => {
      const open = [...document.querySelectorAll<HTMLElement>('.fx-rail, .fx-drawer[data-open="true"], .fx-details[data-open="true"]')].filter((e) => getComputedStyle(e).visibility !== "hidden");
      const w = window.innerWidth, h = window.innerHeight;
      // Layout boxes, not painted ones: the panels are still sliding in.
      const box = open.map((e) => ({ l: e.offsetLeft, t: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight }));
      const wide = box.filter((b) => b.w < w * 0.9 && b.t > 0), sheets = box.filter((b) => b.w >= w * 0.9);
      covered.left = Math.max(0, ...wide.filter((b) => b.l < w / 2).map((b) => b.l + b.w));
      covered.right = Math.max(0, ...wide.filter((b) => b.l >= w / 2).map((b) => w - b.l));
      covered.bottom = Math.max(0, ...sheets.map((b) => h - b.t));
    };
    const id = requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("resize", measure);
    };
  }, [key, ready]);
}

export function useKeys() {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable || e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]")) return;
      const s = useFacility.getState();
      if (!s.facility) return;
      if (s.presenting) {
        const { id, step, playing } = s.presenting;
        const count = s.facility.presentations.find((p) => p.id === id)?.steps.length ?? 0;
        const to = e.key === "ArrowRight" || e.key === "PageDown" ? step + 1 : e.key === "ArrowLeft" || e.key === "PageUp" ? step - 1 : e.key === "Home" ? 0 : e.key === "End" ? count - 1 : null;
        if (to !== null) {
          e.preventDefault();
          if (to >= 0 && to < count) present(id, to, playing);
        } else if (e.key === " " && el.tagName !== "BUTTON") {
          e.preventDefault();
          useFacility.setState({ presenting: { id, step, playing: !playing } });
        } else if (e.key === "Escape") endPresentation();
        return;
      }
      if (e.key === "/") {
        e.preventDefault();
        useFacility.setState({ search: true });
      } else if (e.key.toLowerCase() === "p" && s.facility.presentations[0]?.steps.length) present(s.facility.presentations[0].id);
      else if (e.key === "Escape") {
        if (s.popover) useFacility.setState({ popover: null, tool: null, points: [] });
        else if (s.inspect?.part) useFacility.setState({ inspect: { ...s.inspect, part: null } });
        else if (s.inspect) closeInspect();
        else if (s.nav !== "orbit") useFacility.setState({ nav: "orbit" });
        else if (s.selection) useFacility.setState({ selection: null });
        else if (s.panel) useFacility.setState({ panel: null });
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
}

/** Keeps the address in step with the choice, so a copied address opens the same thing. */
function useAddress(on: boolean) {
  const selection = useFacility((s) => s.selection);
  useEffect(() => {
    if (!on) return;
    const s = useFacility.getState();
    if (s.guest || s.presenting) return;
    const u = new URL(location.href);
    const debug = u.searchParams.get("debug");
    u.search = "";
    u.hash = "";
    if (selection?.kind === "zone") u.searchParams.set("zone", selection.id);
    if (selection?.kind === "equipment") u.searchParams.set("machine", selection.id);
    if (debug !== null) u.searchParams.set("debug", debug);
    if (u.href !== location.href) history.replaceState(history.state, "", u);
  }, [selection, on]);
}
