"use client";

import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { platform as t } from "@/content/en/platform";
import type { DataSource, Doc, Figure } from "../types";

const paths = {
  facility: "M3 20V9l5 3V9l5 3V5h8v15zM7 16h2M12 16h2M17 16h1",
  zones: "M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z",
  floors: "M12 4l9 4-9 4-9-4zM3 12l9 4 9-4M3 16l9 4 9-4",
  equipment: "M4 20h16M6 20v-5h5v5M8 15V9l6-4 4 4-3 3M17 9v4",
  process: "M4 6h7M4 6l2-2M4 6l2 2M13 6h7v6h-8a3 3 0 0 0 0 6h8M18 16l2 2-2 2",
  views: "M4 7h4l2-3h4l2 3h4v12H4zM12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L21 21",
  settings: "M4 7h10M18 7h2M4 17h2M10 17h10M16 9.5v-5M8 19.5v-5",
  close: "M6 6l12 12M18 6L6 18",
  orbit: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3.5 12c0-2 3.800-3.500 8.500-3.500s8.500 1.500 8.500 3.500-3.800 3.500-8.500 3.500M12 15.500l-2.500-2M12 15.500L9.500 18",
  fly: "M21 3L3 11l7 3 3 7zM10 14l4-4",
  walk: "M13 6a1.800 1.800 0 1 0 0-3.600A1.800 1.800 0 0 0 13 6zM12 9l-3 2v3M12 9l1 5-3 7M13 14l3 3v4M12.500 10l3 2.500h2.500",
  section: "M4 20V9l8-5 8 5v11M4 20h16M12 2v20",
  layers: "M12 4l9 5-9 5-9-5zM3 14l9 5 9-5",
  measure: "M3 15L15 3l6 6L9 21zM7 11l2 2M10 8l3 3M13 5l2 2",
  present: "M3 4h18v12H3zM12 16v4M8 20h8M10 7.500l4 2.500-4 2.500z",
  reset: "M5 5v5h5M5.500 10A7.500 7.500 0 1 1 4.500 14",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  play: "M8 5l11 7-11 7z",
  pause: "M8 5v14M16 5v14",
  previous: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  restart: "M6 5v14M19 5l-10 7 10 7z",
  full: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  share: "M8 12h8M12 8l4 4-4 4M14 4h6v16h-6",
  trash: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13",
  up: "M6 15l6-6 6 6",
  down: "M6 9l6 6 6-6",
  spot: "M12 21s7-6.500 7-11.500a7 7 0 1 0-14 0C5 14.500 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z",
  save: "M12 4v11M8 11l4 4 4-4M4 16v4h16v-4",
  shown: "M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  hidden: "M4 4l16 16M9.500 6c.8-.3 1.600-.5 2.500-.5 6 0 9.500 6.500 9.500 6.500s-1 1.900-2.900 3.600M6.500 7.800C4 9.400 2.500 12 2.500 12S6 18.500 12 18.500c1.500 0 2.800-.4 4-1",
  undo: "M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3",
} as const;
export type IconName = keyof typeof paths;
export const Icon = ({ name, size = 20 }: { name: IconName; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={paths[name]} />
  </svg>
);

/** Button that is only an icon. Its name is read aloud and shown on hover. */
export function IconButton({ icon, label, on, size, className = "", ...rest }: { icon: IconName; label: string; on?: boolean; size?: number } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={`fx-icon ${className}`} aria-label={label} title={label} aria-pressed={on} {...rest}>
      <Icon name={icon} size={size} />
    </button>
  );
}

export const Source = ({ of }: { of: DataSource }) => <span className="fx-source" data-source={of}>{t.source[of]}</span>;

export const number = (v: number) => v.toLocaleString("en-GB", { maximumFractionDigits: 1 });
/** Percent signs close up, other units keep their distance. */
export const Value = ({ f }: { f: Figure }) => (
  <span className="fx-value">
    {number(f.value)}
    {f.unit && <small>{f.unit === "%" ? "%" : ` ${f.unit}`}</small>}
  </span>
);
export function FigureRow({ f }: { f: Figure }) {
  return (
    <div className="fx-figure">
      <dt>{f.label} <Source of={f.source} /></dt>
      <dd>
        <Value f={f} />
        {f.max !== undefined && f.unit !== "%" && <span className="fx-of">of {number(f.max)}</span>}
      </dd>
      {f.max !== undefined && <div className="fx-bar" aria-hidden><i style={{ width: `${Math.min(100, (f.value / f.max) * 100)}%` }} /></div>}
      {f.note && <p>{f.note}</p>}
    </div>
  );
}

export function Docs({ docs }: { docs: Doc[] }) {
  return (
    <ul className="fx-docs">
      {docs.map((d) => (
        <li key={d.href + d.title}>
          {d.href.startsWith("/") ? <Link href={d.href}>{d.title}</Link> : <a href={d.href} target="_blank" rel="noreferrer">{d.title}<span className="fx-sr"> (opens another site)</span></a>}
        </li>
      ))}
    </ul>
  );
}

export const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="fx-group">
    <h3>{title}</h3>
    {children}
  </section>
);

export function Switch({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="fx-switch" onClick={() => set(!on)}>
      <span>{label}</span>
      <i aria-hidden />
    </button>
  );
}
