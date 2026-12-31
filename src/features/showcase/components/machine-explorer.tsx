"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Content } from "@/content";
import { useDevice, useReducedMotion } from "@/features/factory/hooks/use-device";
import { asset } from "@/lib/utils/paths";
import { useViewerStore } from "@/store/viewer-store";
import type { Machine } from "../data/schema";
import { readViewer, restingAxes, viewerUrl, type Camera } from "../lib/viewer-url";
import type { View } from "../scene/orbit";
import { CameraButtons } from "./camera-buttons";
import { DemoBadge } from "./demo-badge";
import { Fallback } from "./plant-explorer";

const MachineCanvas = dynamic(() => import("../scene/machine-canvas"), { ssr: false });

interface Props {
  machine: Machine;
  text: Content["showcase"]["machine"];
  plan: Content["showcase"]["plan"];
  demo: string;
}

const modes = ["solid", "xray", "section", "envelope"] as const;

export function MachineExplorer({ machine, text, plan, demo }: Props) {
  const device = useDevice();
  const reducedMotion = useReducedMotion();
  const { view, cut, spot, axes, set, setAxis, send } = useViewerStore();
  /** idle: picture only. on: 3D wanted. off: the visitor chose the picture, or 3D failed. */
  const [stage, setStage] = useState<"idle" | "on" | "off" | "failed">("idle");
  const [progress, setProgress] = useState(0);
  const [camera, setCamera] = useState<Camera | null>(null);
  const [shared, setShared] = useState<"" | "yes" | "no">("");
  const [pins] = useState(() => new Map<string, HTMLElement>());
  const readCamera = useRef<(() => View) | null>(null);
  const ready = stage === "on" && progress >= 1;

  // Restore a shared view, then keep the address in step with what is shown.
  useEffect(() => {
    let quiet = true;
    const read = () => {
      quiet = true;
      const { camera: cam, ...state } = readViewer(window.location.search, machine);
      set(state);
      setCamera(cam);
      quiet = false;
    };
    read();
    let timer = 0;
    const stop = useViewerStore.subscribe((s, was) => {
      if (quiet || (s.view === was.view && s.cut === was.cut && s.spot === was.spot && s.axes === was.axes)) return;
      // sliders change many times a second; browsers limit how often an address may change
      window.clearTimeout(timer);
      timer = window.setTimeout(() => window.history.replaceState(null, "", viewerUrl(useViewerStore.getState(), machine)), 180);
    });
    window.addEventListener("popstate", read);
    return () => {
      window.clearTimeout(timer);
      stop();
      window.removeEventListener("popstate", read);
    };
  }, [machine, set]);

  // Opening a machine page asks for its model, but only after the page itself has finished.
  useEffect(() => {
    if (stage !== "idle" || !device) return;
    const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!device.webgl) {
      const id = window.setTimeout(() => setStage("failed"));
      return () => window.clearTimeout(id);
    }
    if (saver) return;
    const go = () => setStage("on");
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(go, { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(go, 400);
    return () => clearTimeout(id);
  }, [stage, device]);

  const onProgress = useCallback((p: number) => setProgress((was) => Math.max(was, p)), []);
  const onLost = useCallback(() => setStage("failed"), []);
  const onRead = useCallback((read: () => View) => {
    readCamera.current = read;
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && useViewerStore.getState().spot && set({ spot: null });
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [set]);

  const share = async () => {
    const c = readCamera.current?.();
    const url = viewerUrl({ view, cut, spot, axes }, machine, c && [c.azimuth, c.polar, c.distance]);
    try {
      await navigator.clipboard.writeText(url);
      setShared("yes");
    } catch {
      window.history.replaceState(null, "", url);
      setShared("no");
    }
    window.setTimeout(() => setShared(""), 4000);
  };

  const open = machine.hotspots.find((h) => h.id === spot);
  const kinematics = machine.kinematics ?? [];
  const moved = kinematics.some((k) => axes[k.axis] !== undefined && axes[k.axis] !== k.home);
  const note = view === "envelope" && machine.envelope.kind === "reach" ? text.modeNotes.reach : text.modeNotes[view];
  const card = (h: (typeof machine.hotspots)[number]) => (
    <>
      <p className="text-soft">{h.body}</p>
      {h.metric && <p className="mt-3 border-l-2 border-accent pl-3.5"><span className="block text-[0.9rem] text-soft">{h.metric.label}</span><span className="font-semibold tabular-nums">{h.metric.value}</span></p>}
    </>
  );

  return (
    <div className="grid border-y border-edge bg-ink lg:grid-cols-[minmax(0,1fr)_25rem]">
      <div className="min-w-0">
        <div className="relative h-[min(62svh,30rem)] overflow-hidden lg:h-[min(76svh,44rem)]">
          <Image src={asset(machine.posterUrl)} alt={text.posterAlt.replace("{name}", machine.displayName)} fill priority sizes="(min-width: 64rem) 72vw, 100vw" className={`object-cover transition-opacity duration-500 ${ready ? "opacity-0" : ""}`} />
          {stage === "on" && device && (
            <div data-ready={ready} className={`absolute inset-0 transition-opacity duration-500 ${ready ? "" : "opacity-0"}`} role="img" aria-label={text.canvasLabel.replace("{name}", machine.displayName)}>
              <Fallback onError={onLost}>
                <MachineCanvas machine={machine} quality={device.quality} reducedMotion={reducedMotion} camera={camera} pins={pins} onProgress={onProgress} onLost={onLost} onRead={onRead} />
              </Fallback>
            </div>
          )}
          {ready && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {machine.hotspots.filter((h) => h.views.includes(view)).map((h) => (
                <button
                  key={h.id}
                  ref={(el) => { if (el) pins.set(h.id, el); else pins.delete(h.id); }}
                  type="button"
                  aria-expanded={spot === h.id}
                  aria-controls="spot-details"
                  onClick={() => set({ spot: spot === h.id ? null : h.id })}
                  className="group pointer-events-auto invisible absolute top-0 left-0 -mt-[1.375rem] -ml-[1.375rem] flex h-11 items-center focus-visible:outline-offset-0"
                >
                  <span className="grid w-11 place-items-center"><span className={`size-3.5 rounded-full border-2 border-ink ring-2 ${spot === h.id ? "bg-accent ring-accent" : "bg-platinum ring-platinum/40 group-hover:ring-accent"}`} /></span>
                  <span style={{ translate: "0 var(--shift, 0)" }} className={`-ml-1.5 rounded-[2px] px-2 py-0.5 text-[0.88rem] leading-snug font-semibold whitespace-nowrap ${spot === h.id ? "bg-accent text-ink" : "bg-ink/88 text-text max-sm:sr-only"}`}>{h.title}</span>
                </button>
              ))}
              {view === "envelope" && machine.envelope.labels.map((l, i) => l && (
                <span key={l} ref={(el) => { if (el) pins.set(`dim-${i}`, el); else pins.delete(`dim-${i}`); }} className="invisible absolute top-0 left-0"><span className={`absolute rounded-[2px] bg-[#ffc664] ${["top-3 -translate-x-1/2", "-top-3 left-3", "top-2 left-2"][i]}`} ><span className="block px-2 py-0.5 text-[0.88rem] font-semibold whitespace-nowrap text-ink tabular-nums">{l} mm</span></span></span>
              ))}
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 lg:p-5">
            <div className="pointer-events-auto">
              {stage === "on" && !ready && <button type="button" className="btn btn-small btn-secondary" onClick={() => (setStage("off"), setProgress(0))}>{text.skip3d}</button>}
              {(stage === "off" || (stage === "idle" && device?.webgl)) && <button type="button" className="btn btn-small btn-primary" onClick={() => setStage("on")}>{text.load3d}</button>}
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              {machine.isConceptModel && <span className="rounded-[2px] border border-edge-strong bg-ink/80 px-2 py-0.5 text-[0.82rem] leading-snug text-soft">{text.concept}</span>}
              <DemoBadge label={demo} className="bg-ink/80" />
            </div>
          </div>
          {stage === "on" && !ready && (
            <div role="status" className="panel absolute bottom-4 left-1/2 w-60 -translate-x-1/2 p-3.5">
              <p className="text-[0.95rem]">{text.loading}</p>
              <div className="mt-2.5 h-[3px] bg-edge"><div className="h-full origin-left bg-accent transition-transform duration-300" style={{ transform: `scaleX(${Math.max(0.06, progress)})` }} /></div>
            </div>
          )}
          {stage === "failed" && <p role="status" className="panel absolute bottom-4 left-4 max-w-[46ch] p-4 text-[0.95rem]">{text.failed}</p>}
          {ready && <CameraButtons text={plan} onCommand={send} className="absolute right-3 bottom-3 lg:right-5 lg:bottom-5" />}
        </div>

        <div className="border-t border-edge bg-ground px-4 py-4 lg:px-5">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <div role="group" aria-label={text.modes.label} className="grid grid-cols-4 border border-edge-strong max-sm:w-full max-sm:grid-cols-2">
              {modes.map((m) => (
                <button key={m} type="button" disabled={!ready} aria-pressed={view === m} onClick={() => set({ view: m })} className={`min-h-11 px-4 text-[0.95rem] whitespace-nowrap transition-colors disabled:text-muted ${view === m && ready ? "bg-platinum font-semibold text-ink" : "text-soft enabled:hover:bg-raised enabled:hover:text-text"}`}>
                  {text.modes[m]}
                </button>
              ))}
            </div>
            {view === "section" && ready && (
              <label className="flex min-h-11 flex-1 items-center gap-3 text-[0.95rem] text-soft">
                <span className="whitespace-nowrap">{text.cut}</span>
                <input type="range" min={0} max={100} value={cut} aria-valuetext={`${cut} %`} onChange={(e) => set({ cut: +e.target.value })} className="scan h-11 w-full min-w-24" />
              </label>
            )}
            <button type="button" onClick={share} className="link min-h-11 text-[0.95rem] text-soft hover:text-text sm:ml-auto">{shared === "yes" ? text.shared : shared === "no" ? text.shareFailed : text.share}</button>
            <span role="status" className="sr-only">{shared === "yes" ? text.shared : shared === "no" ? text.shareFailed : ""}</span>
          </div>
          {ready && <p className="mt-2 text-[0.95rem] text-soft">{note}</p>}
        </div>
      </div>

      <div className="border-edge bg-ground max-lg:border-t lg:border-l">
        {kinematics.length > 0 && ready && (
          <fieldset className="border-b border-edge p-5 lg:p-6">
            <legend className="float-left w-full font-semibold">{text.axesTitle}</legend>
            <p className="clear-both text-[0.95rem] text-soft">{text.axesHint}</p>
            <div className="mt-3">
              {kinematics.map((k) => (
                <label key={k.axis} className="grid min-h-11 grid-cols-[2.6rem_1fr_5rem] items-center gap-3">
                  <span className="font-semibold">{k.axis}</span>
                  <input type="range" min={k.min} max={k.max} step={1} value={axes[k.axis] ?? k.home} aria-valuetext={`${axes[k.axis] ?? k.home} ${k.unit === "deg" ? "°" : "mm"}`} onChange={(e) => setAxis(k.axis, +e.target.value)} className="scan h-11 w-full" />
                  <output className="text-right text-[0.95rem] tabular-nums">{axes[k.axis] ?? k.home}{k.unit === "deg" ? "°" : " mm"}</output>
                </label>
              ))}
            </div>
            <button type="button" disabled={!moved} onClick={() => set({ axes: restingAxes(machine) })} className="link mt-1 min-h-11 text-[0.95rem] text-soft enabled:hover:text-text disabled:opacity-50">{text.axesReset}</button>
          </fieldset>
        )}
        <div className="p-5 lg:p-6">
          <h2 className="flex flex-wrap items-center gap-3 font-semibold">{text.spots} <DemoBadge label={demo} /></h2>
          <p className="mt-1 text-[0.95rem] text-soft">{text.spotHint}</p>
          <ul className="mt-3 border-t border-edge">
            {machine.hotspots.map((h) => (
              <li key={h.id} className="border-b border-edge">
                <button type="button" aria-expanded={spot === h.id} onClick={() => set({ spot: spot === h.id ? null : h.id, ...(h.views.includes(view) ? {} : { view: h.views[0] }) })} className={`flex min-h-11 w-full items-center justify-between gap-4 py-2 text-left font-semibold transition-colors hover:text-accent ${spot === h.id ? "text-accent" : ""}`}>
                  {h.title}
                  <svg viewBox="0 0 24 24" className={`size-4 shrink-0 text-muted transition-transform duration-300 ${spot === h.id ? "rotate-45" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M12 4v16M4 12h16" /></svg>
                </button>
                {spot === h.id && <div className="pb-4 text-[0.97rem]">{card(h)}</div>}
              </li>
            ))}
          </ul>
          <div id="spot-details" role="status" className="sr-only">{open && `${open.title}. ${open.body} ${open.metric ? `${open.metric.label}: ${open.metric.value}` : ""}`}</div>
        </div>
      </div>
    </div>
  );
}
