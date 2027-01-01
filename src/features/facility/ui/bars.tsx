"use client";

import { useEffect, useRef } from "react";
import { platform as t } from "@/content/en/platform";
import { clock, endPresentation, figuresOf, present, runLength, sim, startSimulation, stopSimulation, toStage, useFacility } from "../store";
import { IconButton, Source, Value } from "./bits";

/** Everything a speaker needs, and nothing else. */
export function PresentationBar() {
  const at = useFacility((s) => s.presenting)!;
  const facility = useFacility((s) => s.facility);
  const show = facility.presentations.find((p) => p.id === at.id);
  const step = show?.steps[at.step];
  const last = (show?.steps.length ?? 1) - 1;
  const go = (n: number) => present(at.id, Math.max(0, Math.min(last, n)), at.playing);

  useEffect(() => {
    if (!at.playing || !step) return;
    if (at.step >= last) {
      const id = setTimeout(() => useFacility.setState((s) => ({ presenting: s.presenting && { ...s.presenting, playing: false } })), step.seconds * 1000);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => present(at.id, at.step + 1, true), step.seconds * 1000);
    return () => clearTimeout(id);
  }, [at, step, last]);

  if (!show || !step) return null;
  const figures = figuresOf(facility).filter((f) => step.figures?.includes(f.id));
  return (
    <section className="fx-tour" aria-label={show.name}>
      <div className="fx-tour-say" key={step.id} aria-live="polite">
        <h2>{step.title}</h2>
        <p>{step.text}</p>
        {figures.length > 0 && <dl>{figures.map((f) => <div key={f.id}><dd><Value f={f} /></dd><dt>{f.label} <Source of={f.source} /></dt></div>)}</dl>}
      </div>
      <div className="fx-tour-bar">
        <IconButton icon="previous" label={t.tour.previous} disabled={at.step === 0} onClick={() => go(at.step - 1)} />
        <IconButton icon={at.playing ? "pause" : "play"} label={at.playing ? t.tour.pause : t.tour.play} onClick={() => useFacility.setState({ presenting: { ...at, playing: !at.playing } })} />
        <IconButton icon="next" label={t.tour.next} disabled={at.step === last} onClick={() => go(at.step + 1)} />
        <ol aria-label={t.tour.choose}>
          {show.steps.map((s, i) => (
            <li key={s.id}>
              <button type="button" title={s.title} aria-label={`${t.tour.step} ${i + 1}: ${s.title}`} aria-current={i === at.step ? "step" : undefined} data-done={i < at.step} onClick={() => go(i)} />
            </li>
          ))}
        </ol>
        <span className="fx-num">{at.step + 1} / {last + 1}</span>
        <IconButton icon="reset" label={t.tour.again} onClick={() => go(at.step)} />
        <IconButton icon="full" label={t.tour.full} onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())} />
        <button type="button" className="fx-button" onClick={endPresentation}>{t.tour.exit}</button>
      </div>
    </section>
  );
}

export function SimulationBar() {
  const state = useFacility((s) => s.sim);
  const sc = useFacility((s) => s.facility.scenario);
  const facility = useFacility((s) => s.facility);
  const bar = useRef<HTMLDivElement>(null);
  const end = runLength(facility);
  useEffect(() => {
    let id = 0;
    const draw = () => {
      if (bar.current) {
        bar.current.style.setProperty("--at", `${(clock.sim / end) * 100}%`);
        bar.current.setAttribute("aria-valuenow", String(Math.round(clock.sim)));
      }
      id = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(id);
  }, [end]);
  const seek = (v: number) => {
    clock.sim = Math.max(0, Math.min(end - 0.01, v));
    let sum = 0;
    const stage = sc.stages.findIndex((s) => (sum += s.seconds) > clock.sim);
    sim({ stage: Math.max(0, stage) });
  };
  const fromPointer = (e: React.PointerEvent) => {
    const r = bar.current!.getBoundingClientRect();
    seek(((e.clientX - r.left) / r.width) * end);
  };
  return (
    <section className="fx-run" aria-label={sc.name}>
      <div className="fx-run-head">
        <IconButton icon="restart" label={t.sim.restart} onClick={() => (seek(0), sim({ playing: true }))} />
        <IconButton icon="previous" label={t.sim.previous} disabled={state.stage === 0} onClick={() => toStage(state.stage - 1)} />
        <IconButton icon={state.playing ? "pause" : "play"} label={state.playing ? t.sim.pause : t.sim.play} onClick={() => (state.playing ? sim({ playing: false }) : startSimulation())} />
        <IconButton icon="next" label={t.sim.next} disabled={state.stage === sc.stages.length - 1} onClick={() => toStage(state.stage + 1)} />
        <p><b>{sc.stages[state.stage].name}</b> <span>{sc.stages[state.stage].location}</span> <Source of="simulated" /></p>
        <label className="fx-speed">
          <span className="fx-sr">{t.sim.speed}</span>
          <select value={state.speed} onChange={(e) => sim({ speed: Number(e.target.value) })}>{[0.5, 1, 2, 4].map((v) => <option key={v} value={v}>{v}x</option>)}</select>
        </label>
        <IconButton icon="close" label={t.sim.close} onClick={stopSimulation} />
      </div>
      <div
        ref={bar} className="fx-time" role="slider" tabIndex={0} aria-label={t.sim.timeline} aria-valuemin={0} aria-valuemax={Math.round(end)} aria-valuenow={0} aria-valuetext={sc.stages[state.stage].name}
        onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), fromPointer(e))}
        onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && fromPointer(e)}
        onKeyDown={(e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          e.stopPropagation();
          seek(clock.sim + (e.key === "ArrowRight" ? 2 : -2));
        }}
      >
        {sc.stages.map((s) => <i key={s.id} style={{ flexGrow: s.seconds }} title={s.name} />)}
      </div>
    </section>
  );
}
