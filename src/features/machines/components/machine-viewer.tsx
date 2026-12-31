"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { MachineText, tools } from "@/content/en/machines";
import { useDevice, useReducedMotion } from "@/features/factory/hooks/use-device";
import { asset } from "@/lib/utils/paths";
import { calloutElements, machineMotion, useMachineStore, type MachineView } from "@/store/machine-store";
import type { CameraCommand } from "@/store/factory-store";
import type { MachineSlug } from "../types";

const MachineCanvas = dynamic(() => import("./machine-canvas"), { ssr: false });

type ViewerText = typeof tools.viewer;
export interface ViewerProps {
  machine: MachineText;
  text: ViewerText;
  camera: Record<CameraCommand | "label", string>;
  /** Subsystems in reading order, and the timing of the cycle. */
  order: string[];
  steps: { at: number; sys: string }[];
  cycle: number;
  moduleNames: Record<string, string>;
  tabs: { slug: MachineSlug; name: string }[];
}

const PANEL = 416;

export function MachineViewer(props: ViewerProps) {
  const { machine, text, order } = props;
  const device = useDevice();
  const reducedMotion = useReducedMotion();
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);
  const [lost, setLost] = useState(false);

  const wide = width >= 1024;
  const flat = device !== null && (!device.webgl || lost);
  const onReady = useCallback(() => setReady(true), []);
  const onLost = useCallback(() => setLost(true), []);

  // Every machine starts from the same state: covers dissolving, cycle at its beginning.
  useEffect(() => {
    machineMotion.t = 0;
    machineMotion.scan = window.innerWidth < 1024 ? 1 : 0.74;
    machineMotion.explode = 0;
    useMachineStore.getState().open(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    const el = frame.current!;
    const size = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    const seen = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    const tab = () => {
      const r = el.getBoundingClientRect();
      setVisible(!document.hidden && r.bottom > 0 && r.top < innerHeight);
    };
    size.observe(el);
    seen.observe(el);
    document.addEventListener("visibilitychange", tab);
    return () => {
      size.disconnect();
      seen.disconnect();
      document.removeEventListener("visibilitychange", tab);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") useMachineStore.getState().select(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <section aria-label={machine.name} className="relative bg-[#09090a] max-lg:pt-11 lg:h-svh lg:min-h-[44rem]">
      <div ref={frame} role="group" aria-label={text.canvas} className="relative h-[54svh] min-h-[22rem] max-lg:mt-[4.5rem] max-lg:border-t max-lg:border-edge overflow-hidden lg:absolute lg:inset-0 lg:h-auto">
        {!flat && device && width > 0 && (
          <div className={`absolute inset-0 transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}>
            <MachineCanvas
              slug={machine.slug}
              quality={device.quality}
              reducedMotion={reducedMotion}
              visible={visible}
              inset={wide ? PANEL / width : 0}
              callouts={wide}
              onReady={onReady}
              onLost={onLost}
            />
          </div>
        )}
        <div className={`pointer-events-none absolute inset-y-0 left-0 right-0 transition-opacity duration-1000 lg:right-[26rem] ${ready && !flat ? "opacity-0" : "opacity-100"}`}>
          <Image src={asset(`/images/machines/${machine.slug}-inside.webp`)} alt={flat ? machine.name : ""} fill priority sizes="(min-width: 64rem) 70vw, 100vw" className="object-contain" />
        </div>
        {flat && <p className="panel absolute inset-x-5 bottom-5 z-10 p-4 text-sm text-soft lg:right-[28rem] lg:left-14">{text.fallback}</p>}
        <p role="status" className="sr-only">{ready || flat ? "" : text.loading}</p>
        {wide && !flat && <CalloutLayer order={order} machine={machine} ready={ready} />}
      </div>

      <nav aria-label={text.machines} className="scrollbar-thin overflow-x-auto border-b border-edge max-lg:absolute max-lg:inset-x-0 max-lg:top-16 max-lg:z-10 lg:absolute lg:top-[5.5rem] lg:right-[26rem] lg:left-0 lg:border-0">
        <ul className="flex gap-1 px-4 py-1 lg:px-[clamp(1.25rem,4vw,3.5rem)]">
          <li>
            <Link href={`/tools#${machine.family}`} className="flex items-center gap-1.5 py-2.5 pr-3 pl-1 text-[0.95rem] whitespace-nowrap text-soft transition-colors hover:text-text">
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M15 5l-7 7 7 7" /></svg>
              {text.all}
            </Link>
          </li>
          {props.tabs.map((m) => (
            <li key={m.slug}>
              <Link
                href={`/tools/${m.slug}`}
                aria-current={m.slug === machine.slug ? "page" : undefined}
                className="block border-b-2 border-transparent px-3 py-2.5 text-[0.95rem] whitespace-nowrap text-soft transition-colors hover:text-text aria-[current]:border-accent aria-[current]:text-text"
              >
                {m.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {!flat && <Controls {...props} />}

      <aside className="scrollbar-thin border-edge bg-ground/95 max-lg:border-t lg:absolute lg:inset-y-0 lg:right-0 lg:w-[26rem] lg:overflow-y-auto lg:border-l lg:pt-[4.5rem]">
        <SystemPanel {...props} />
      </aside>
    </section>
  );
}

/** Labels with leader lines, drawn over the canvas and placed by it on every frame. */
function CalloutLayer({ order, machine, ready }: { order: string[]; machine: MachineText; ready: boolean }) {
  const system = useMachineStore((s) => s.system);
  const hovered = useMachineStore((s) => s.hovered);
  const { select, hover } = useMachineStore.getState();
  const refs = useRef(new Map<string, { label?: HTMLElement; line?: SVGPolylineElement; dot?: SVGCircleElement }>());
  const set = (id: string, part: { label?: HTMLElement; line?: SVGPolylineElement; dot?: SVGCircleElement }) => {
    const all = { ...refs.current.get(id), ...part };
    refs.current.set(id, all);
    if (all.label && all.line && all.dot) calloutElements.set(id, { label: all.label, line: all.line, dot: all.dot });
  };
  useEffect(() => {
    machineMotion.invalidate();
    return () => calloutElements.clear();
  }, []);
  return (
    <div className={`pointer-events-none absolute inset-0 transition-opacity delay-700 duration-700 ${ready ? "opacity-100" : "opacity-0"}`}>
      <svg aria-hidden className="absolute inset-0 size-full">
        {order.map((id) => {
          const on = id === system || id === hovered;
          return (
            <g key={id} className={`transition-opacity duration-300 ${on ? "opacity-100" : system ? "opacity-0" : "opacity-55"}`}>
              <polyline ref={(line) => { if (line) set(id, { line }); }} fill="none" stroke={on ? "#d8cfc0" : "#8e8e93"} strokeWidth={on ? 1.5 : 1} />
              <circle ref={(dot) => { if (dot) set(id, { dot }); }} r={on ? 4 : 2.5} fill={on ? "#d8cfc0" : "#d5d5d8"} />
            </g>
          );
        })}
      </svg>
      {order.map((id) => {
        const on = id === system || id === hovered;
        return (
          <button
            key={id}
            ref={(label) => { if (label) set(id, { label }); }}
            type="button"
            tabIndex={-1}
            aria-hidden
            onClick={() => select(system === id ? null : id)}
            onPointerEnter={() => hover(id)}
            onPointerLeave={() => hover(null)}
            className={`pointer-events-auto absolute top-0 left-0 h-7 rounded-md bg-[#09090a]/75 px-2 text-[0.92rem] whitespace-nowrap transition-colors duration-200 ${on ? "text-accent" : system ? "pointer-events-none !opacity-0" : "text-text"}`}
            style={{ visibility: "hidden" }}
          >
            {machine.systems[id].name}
          </button>
        );
      })}
    </div>
  );
}

const icons: Record<CameraCommand, ReactNode> = {
  left: <path d="M4 12a8 8 0 1 0 3-6.2M4 3v4.5h4.5" />,
  right: <path d="M20 12a8 8 0 1 1-3-6.2M20 3v4.5h-4.5" />,
  "zoom-in": <path d="M12 5v14M5 12h14" />,
  "zoom-out": <path d="M5 12h14" />,
  reset: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
};

function Controls({ text, camera, machine, steps, cycle }: ViewerProps) {
  const { view, exploded, playing, step } = useMachineStore();
  const { setView, setExploded, setPlaying, setStep, send } = useMachineStore.getState();
  const bar = useRef<HTMLSpanElement>(null);
  const scan = useRef<HTMLInputElement>(null);
  useEffect(() => {
    scan.current!.value = String(Math.round(machineMotion.scan * 100));
  }, []);

  // The progress bar follows machine time directly, without re-rendering.
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      if (bar.current) bar.current.style.transform = `scaleX(${((machineMotion.t % cycle) / cycle).toFixed(4)})`;
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [cycle]);

  const views: [MachineView, string][] = [["solid", text.solid], ["xray", text.xray], ["hologram", text.hologram]];
  const segment = "min-h-11 border-l border-edge px-4 text-[0.95rem] transition-colors first:border-l-0";
  return (
    <div className="z-10 lg:bg-gradient-to-t lg:from-[#09090a] lg:from-35% lg:to-transparent lg:pt-10 max-lg:border-t max-lg:border-edge max-lg:px-5 max-lg:py-5 lg:absolute lg:right-[26rem] lg:bottom-0 lg:left-0 lg:px-[clamp(1.25rem,4vw,3.5rem)] lg:pb-7">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
        <div role="group" aria-label={text.view} className="panel inline-flex overflow-hidden">
          {views.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)} className={`${segment} ${view === id ? "bg-platinum text-ink" : "text-soft hover:bg-raised hover:text-text"}`}>
              {label}
            </button>
          ))}
        </div>
        <button type="button" aria-pressed={exploded} onClick={() => setExploded(!exploded)} className="panel min-h-11 px-4 text-[0.95rem] text-soft transition-colors hover:bg-raised hover:text-text aria-pressed:text-accent">
          {exploded ? text.assemble : text.explode}
        </button>
        <label className={`panel flex min-h-11 items-center gap-3 px-4 text-[0.95rem] text-soft transition-opacity max-sm:w-full ${view === "solid" ? "opacity-45" : ""}`}>
          {text.scan}
          <input
            type="range"
            min={0}
            max={100}
            ref={scan}
            defaultValue={74}
            disabled={view === "solid"}
            onChange={(e) => {
              machineMotion.scan = +e.target.value / 100;
              machineMotion.invalidate();
            }}
            className="scan h-11 w-36 max-sm:flex-1"
          />
        </label>
        <div role="group" aria-label={camera.label} className="panel inline-flex lg:ml-auto">
          {(["left", "right", "zoom-out", "zoom-in", "reset"] as const).map((c) => (
            <button key={c} type="button" aria-label={camera[c]} title={camera[c]} onClick={() => send(c)} className="grid size-11 place-items-center border-l border-edge text-soft transition-colors first:border-l-0 hover:bg-raised hover:text-text">
              <svg viewBox="0 0 24 24" className="size-[1.15rem]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>{icons[c]}</svg>
            </button>
          ))}
        </div>
      </div>

      <div role="group" aria-label={text.cycle} className="mt-4 flex items-stretch gap-3">
        <button type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? text.pause : text.play} className="panel grid size-12 shrink-0 place-items-center transition-colors hover:bg-raised">
          <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>{playing ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5l11 7-11 7z" />}</svg>
        </button>
        <div className="relative grid flex-1 pt-[3px]" style={{ gridTemplateColumns: steps.map((s, i) => `minmax(0, ${(steps[i + 1]?.at ?? cycle) - s.at}fr)`).join(" ") }}>
          <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-edge" />
          <span aria-hidden ref={bar} className="absolute inset-x-0 top-0 h-[3px] origin-left bg-accent" />
          {steps.map((s, i) => (
            <button
              key={s.at}
              type="button"
              aria-current={step === i ? "step" : undefined}
              onClick={() => {
                machineMotion.t = s.at + 0.01;
                setStep(i);
                machineMotion.invalidate();
              }}
              className="min-w-0 border-l border-edge-strong pt-2 pr-1 pl-2.5 text-left text-[0.92rem] text-soft transition-colors hover:text-text aria-[current]:text-text"
            >
              <span className="block truncate max-sm:sr-only">{machine.steps[i].title}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="mt-2 min-h-[1.5em] text-[0.92rem] text-soft lg:pl-[3.75rem]"><span className="text-text sm:hidden">{machine.steps[step]?.title}. </span>{machine.steps[step]?.text}</p>
    </div>
  );
}

function SystemPanel({ machine, text, order, moduleNames }: ViewerProps) {
  const system = useMachineStore((s) => s.system);
  const { select, hover } = useMachineStore.getState();
  return (
    <div className="px-5 py-8 lg:px-7">
      <h1 className="title !text-[clamp(2rem,2.6vw,2.6rem)]">{machine.headline}</h1>
      <p className="mt-4 text-[1rem] leading-normal text-soft">{machine.summary}</p>
      <h2 className="mt-7 text-[0.95rem] text-muted">{text.systems}</h2>
      <ul className="mt-2 border-t border-edge">
        {order.map((id) => {
          const s = machine.systems[id];
          const open = system === id;
          return (
            <li key={id} className="border-b border-edge">
              <button
                type="button"
                aria-expanded={open}
                aria-controls={`system-${id}`}
                onClick={() => select(open ? null : id)}
                onPointerEnter={(e) => e.pointerType === "mouse" && hover(id)}
                onPointerLeave={() => hover(null)}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && hover(id)}
                onBlur={() => hover(null)}
                className={`flex min-h-12 w-full items-center justify-between gap-4 py-2 text-left font-semibold transition-colors ${open ? "text-accent" : "hover:text-accent"}`}
              >
                {s.name}
                <svg viewBox="0 0 24 24" className={`size-4 shrink-0 text-muted transition-transform duration-300 ${open ? "rotate-45" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d="M12 4v16M4 12h16" />
                </svg>
              </button>
              <div id={`system-${id}`} hidden={!open} className="pb-5 text-[0.97rem] leading-normal">
                <p className="text-soft">{s.does}</p>
                <p className="mt-3 border-l-2 border-accent pl-3.5">
                  <span className="block text-sm text-muted">{text.erp}</span>
                  {s.erp}{" "}
                  <Link href={`/solutions/${s.module}`} className="link">{moduleNames[s.module]}</Link>
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
