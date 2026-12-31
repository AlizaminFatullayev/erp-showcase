import type { Machine } from "../data/schema";

const n = new Intl.NumberFormat("en-US");
export const number = (v: number) => n.format(v);
export const mm = (...v: number[]) => `${v.map(number).join(" × ")} mm`;

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const date = (iso: string) => day.format(new Date(iso));

/** Travel as one line. A robot has a reach and a press a stroke, so the words around it differ. */
export function travel({ type, specs }: Pick<Machine, "type" | "specs">) {
  const { x, y, z } = specs.travelMm;
  if (type === "robot") return mm(x);
  return mm(...[x, y, z].filter((v) => v > 0));
}
export const tolerance = (v?: number) => (v === undefined ? "" : `± ${v} mm`);

/** True when the part fits in some orientation. Sizes left empty do not count. */
export function fits(part: (number | null)[], max: { x: number; y: number; z: number }) {
  const limit = [max.x, max.y, max.z].sort((a, b) => b - a);
  const size = part.filter((v): v is number => v !== null).sort((a, b) => b - a);
  return size.every((v, i) => v <= limit[i]);
}

/** Puts values into a sentence from the content files: fill("{n} machines", { n: 7 }). */
export const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));
