"use client";

import type { Content } from "@/content";
import type { RackRow } from "../lib/rows";

interface Props {
  rack: RackRow;
  selected: string | null;
  /** Codes to mark, for example search hits. */
  marked?: Set<string>;
  onSelect: (code: string) => void;
  text: Pick<Content["showcase"]["inspector"], "empty" | "location" | "bay" | "level">;
  className?: string;
}

/** Front view of a rack. Every location is a button named after its code. */
export function RackElevation({ rack, selected, marked, onSelect, text, className = "" }: Props) {
  const levels = Array.from({ length: rack.levels }, (_, i) => rack.levels - i);
  const at = new Map(rack.locations.map((l) => [l.code, l]));
  return (
    <div className={`${className} grid gap-1`} style={{ gridTemplateColumns: `1.1rem repeat(${rack.bays}, minmax(0, 1fr))` }}>
      {levels.map((level) => [
        <span key={level} aria-hidden className="self-center text-[0.82rem] text-soft tabular-nums">{level}</span>,
        ...Array.from({ length: rack.bays }, (_, i) => {
          const code = `${rack.code}-${String(i + 1).padStart(2, "0")}-${level}`;
          const l = at.get(code)!;
          const on = selected === code;
          return (
            <button
              key={code}
              type="button"
              title={code}
              aria-label={`${text.location} ${code}, ${l.item ? `${l.item.name}, ${l.item.qty} ${l.item.uom}` : text.empty}`}
              aria-pressed={on}
              onClick={() => onSelect(code)}
              className={`h-9 border transition-colors ${on ? "border-accent bg-accent" : marked?.has(code) ? "border-accent bg-accent/45" : l.item ? "border-steel/70 bg-steel/45 hover:bg-steel/70" : "border-dashed border-edge-strong hover:border-steel"}`}
            />
          );
        }),
      ])}
      <span />
      {Array.from({ length: rack.bays }, (_, i) => <span key={i} aria-hidden className="text-center text-[0.82rem] text-soft tabular-nums">{String(i + 1).padStart(2, "0")}</span>)}
    </div>
  );
}
