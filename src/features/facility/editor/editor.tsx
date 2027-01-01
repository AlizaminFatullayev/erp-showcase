"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { editor as t } from "@/content/en/editor";
import { platform } from "@/content/en/platform";
import { dropped } from "../scene/picker";
import { goTo, useFacility } from "../store";
import { applyPatch, loadPersonal, undo, usePersonal } from "../store/personal";
import type { Facility } from "../types";
import { PresentationBar } from "../ui/bars";
import { Icon, IconButton, type IconName } from "../ui/bits";
import { Overlays, MoveHelp } from "../ui/overlays";
import { canDraw, Curtain, useCovered, useKeys } from "../ui/platform";
import { Toolbar } from "../ui/toolbar";
import { changeObject } from "./change";
import { File, Scene, Spots, Views, Zones } from "./panels";
import { Properties } from "./properties";
import { Shows } from "./shows";
import "./editor.css";

const Viewport = dynamic(() => import("../scene/viewport"), { ssr: false });

type Tab = keyof typeof t.tabs;
const tabs: [Tab, IconName][] = [["scene", "facility"], ["zones", "zones"], ["spots", "spot"], ["views", "views"], ["shows", "present"], ["file", "save"]];

/** Workshop for a facility. Separate page, separate controls: visitors never load it. */
export function Editor({ facility }: { facility: Facility }) {
  const [stage, setStage] = useState<"wait" | "draw" | "words">("wait");
  const [tab, setTab] = useState<Tab | null>("scene");
  const patch = usePersonal((s) => s.patch);
  const back = usePersonal((s) => s.past.length > 0);
  const presenting = useFacility((s) => s.presenting !== null);

  useEffect(() => {
    useFacility.setState({ facility: applyPatch(facility, loadPersonal(facility.id)), editing: true, guest: false, ready: 0, presenting: null, inspect: null, selection: null, panel: null, overlays: false, technical: false });
    goTo("open-plan");
    dropped.current = (id, at) => changeObject(id, { at: [...at] });
    // Whether this browser can draw is only known here.
    setStage(canDraw() ? "draw" : "words"); // eslint-disable-line react-hooks/set-state-in-effect
    return () => {
      dropped.current = null;
      useFacility.setState({ editing: false, tool: null, points: [] });
    };
  }, [facility]);
  useEffect(() => {
    if (stage === "draw" && patch) useFacility.setState({ facility: applyPatch(facility, patch) });
  }, [patch, facility, stage]);
  useKeys();
  useCovered(tab ?? "");
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z" && !/INPUT|TEXTAREA/.test((e.target as HTMLElement).tagName)) {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  if (stage === "words") return <main className="fx-words"><h1>{t.title}</h1><p>{platform.fallback.title}</p><p><Link href="/">{t.back}</Link></p></main>;
  return (
    <div className="fx fx-editor">
      <div className="fx-view">{stage === "draw" && <Viewport small={false} />}</div>
      <Curtain />
      {stage === "draw" && (
        <>
          <Overlays />
          {presenting ? (
            <PresentationBar />
          ) : (
            <>
              <header className="fx-top">
                <p className="fx-company">{facility.company}</p>
                <dl>
                  <div><dt>{platform.titleBlock.facility}</dt><dd>{facility.name}</dd></div>
                  <div><dt>{platform.titleBlock.mode}</dt><dd><h1>{t.mode}</h1></dd></div>
                </dl>
                <IconButton icon="undo" label={t.undo} disabled={!back} onClick={undo} />
                <Link href="/" className="fx-find">{t.back}</Link>
              </header>
              <nav className="fx-rail" aria-label={t.title}>
                {tabs.map(([id, icon]) => (
                  <button key={id} type="button" className="fx-tab" aria-expanded={tab === id} onClick={() => setTab(tab === id ? null : id)}><Icon name={icon} />{t.tabs[id]}</button>
                ))}
              </nav>
              <aside className="fx-drawer" data-open={tab !== null} inert={tab === null}>
                {tab && (
                  <>
                    <header><h2>{t.panels[tab]}</h2><IconButton icon="close" label={platform.nav.collapse} onClick={() => setTab(null)} /></header>
                    <div className="fx-scroll">
                      {tab === "scene" && <><p className="fx-pick">{t.pick}</p><Scene /></>}
                      {tab === "zones" && <Zones />}
                      {tab === "spots" && <Spots original={facility} />}
                      {tab === "views" && <Views original={facility} />}
                      {tab === "shows" && <Shows original={facility} />}
                      {tab === "file" && <File original={facility} />}
                    </div>
                  </>
                )}
              </aside>
              <Properties />
              <MoveHelp />
              <div className="fx-dock"><Toolbar /></div>
            </>
          )}
        </>
      )}
    </div>
  );
}
