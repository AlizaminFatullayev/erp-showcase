"use client";

import { useState, type ReactNode } from "react";

/** Text that is stored when the person leaves the field, so one edit is one step back. */
export function Text({ label, value, set, long, max = 600, hide }: { label: string; value: string; set: (v: string) => void; long?: boolean; max?: number; hide?: boolean }) {
  const [draft, setDraft] = useState({ from: value, now: value });
  // The value changed elsewhere, for example by undo.
  if (draft.from !== value) setDraft({ from: value, now: value });
  const commit = () => draft.now !== value && set(draft.now);
  const shared = { value: draft.now, maxLength: max, onChange: (e: { target: { value: string } }) => setDraft({ from: value, now: e.target.value }), onBlur: commit, "aria-label": hide ? label : undefined, placeholder: hide ? label : undefined };
  return (
    <label className="fx-edit">
      {!hide && <span>{label}</span>}
      {long ? <textarea rows={3} {...shared} /> : <input {...shared} onKeyDown={(e) => e.key === "Enter" && commit()} />}
    </label>
  );
}

export function Num({ label, value, set, step = 0.1, min, max }: { label: string; value: number; set: (v: number) => void; step?: number; min?: number; max?: number }) {
  const shown = String(Math.round(value * 1000) / 1000);
  const [draft, setDraft] = useState({ from: shown, now: shown });
  if (draft.from !== shown) setDraft({ from: shown, now: shown });
  const commit = () => {
    const n = Number(draft.now);
    if (draft.now.trim() === "" || !Number.isFinite(n)) return setDraft({ from: shown, now: shown });
    const v = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n));
    setDraft({ from: shown, now: String(v) });
    if (v !== Number(shown)) set(v);
  };
  return (
    <label className="fx-edit">
      <span>{label}</span>
      <input type="number" step={step} min={min} max={max} value={draft.now} onChange={(e) => setDraft({ from: shown, now: e.target.value })} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && commit()} />
    </label>
  );
}

export function Choice<T extends string>({ label, value, set, options }: { label: string; value: T; set: (v: T) => void; options: readonly (readonly [T, string])[] }) {
  return (
    <label className="fx-edit">
      <span>{label}</span>
      <select value={value} onChange={(e) => set(e.target.value as T)}>{options.map(([v, name]) => <option key={v} value={v}>{name}</option>)}</select>
    </label>
  );
}

export const Row = ({ children }: { children: ReactNode }) => <div className="fx-edits">{children}</div>;
