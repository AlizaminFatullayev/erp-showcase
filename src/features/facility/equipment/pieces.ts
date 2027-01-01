"use client";

import { useEffect, useState } from "react";
import { machines as machineTexts } from "@/content/en/machines";
import { models } from "@/features/machines/models";
import type { MachineSlug } from "@/features/machines/types";
import { asset } from "@/lib/utils/paths";
import type { EquipmentInfo, Vec3 } from "../types";
import { extraModels } from "./extra";

/** One thing that can be picked up: a screw of a real machine, or an assembly of a concept one. */
export interface Piece {
  id: string;
  name: string;
  kind: "screw" | "nut" | "slot-nut" | "washer" | "stack" | "part" | "assembly";
  group: string;
  /** Part number in the maker's parts list. */
  ref?: string;
  /** Pieces that have to come off first. */
  needs: string[];
  does?: string;
}
export interface CadPiece extends Piece {
  axis: Vec3;
  spread: Vec3;
  solids: { s: string; m: number[] }[];
}
export interface CadTree {
  machine: { name: string; licence: string; copyright: string; source: string; file: string; changes: string };
  size: Vec3;
  groups: { id: string; name: string; does: string }[];
  parts: CadPiece[];
}
export interface Breakdown {
  groups: { id: string; name: string; does: string }[];
  pieces: Piece[];
  cad?: CadTree;
}

const trees = new Map<string, Promise<CadTree>>();
export function loadTree(folder: string) {
  let t = trees.get(folder);
  if (!t) {
    t = fetch(asset(`${folder}/tree.json`)).then((r) => {
      if (!r.ok) throw new Error(`Parts list: ${r.status}`);
      return r.json() as Promise<CadTree>;
    });
    t.catch(() => trees.delete(folder));
    trees.set(folder, t);
  }
  return t;
}

/** Assemblies of a concept model. Covers come off before what they hide. */
const made = new Map<string, Breakdown>();
export function conceptBreakdown(model: string): Breakdown {
  const known = made.get(model);
  if (known) return known;
  const extra = extraModels[model];
  const text = machineTexts.find((m) => m.slug === model);
  const nodes = extra?.nodes ?? models[model as MachineSlug]?.nodes ?? [];
  const list = extra ? extra.systems : (models[model as MachineSlug]?.systems ?? []).map((id) => ({ id, name: text?.systems[id]?.name ?? id, does: text?.systems[id]?.does ?? "" }));
  const shells = new Set<string>(), hidden = new Set<string>();
  const walk = (l: typeof nodes) => l.forEach((n) => ((n.shell && shells.add(n.sys), n.inner && hidden.add(n.sys)), n.children && walk(n.children)));
  walk(nodes);
  const covers = list.filter((s) => shells.has(s.id) && !hidden.has(s.id)).map((s) => s.id);
  const pieces = [...list].sort((a, b) => Number(covers.includes(b.id)) - Number(covers.includes(a.id))).map((s): Piece => ({ id: s.id, name: s.name, does: s.does, kind: "assembly", group: "all", needs: hidden.has(s.id) ? covers.filter((c) => c !== s.id) : [] }));
  const b: Breakdown = { groups: [{ id: "all", name: "Assemblies", does: "" }], pieces };
  made.set(model, b);
  return b;
}

/** Breakdown of a machine; `null` while a real one is still loading, `"failed"` when its files cannot be reached. */
export function useBreakdown(info: EquipmentInfo | undefined): Breakdown | null | "failed" {
  const folder = info?.cad;
  const [tree, setTree] = useState<{ folder: string; data: Breakdown | "failed" } | null>(null);
  useEffect(() => {
    if (!folder) return;
    let gone = false;
    loadTree(folder).then(
      (t) => !gone && setTree({ folder, data: { groups: t.groups, pieces: t.parts, cad: t } }),
      () => !gone && setTree({ folder, data: "failed" }),
    );
    return () => {
      gone = true;
    };
  }, [folder]);
  if (!info) return null;
  if (!folder) return conceptBreakdown(info.model);
  return tree?.folder === folder ? tree.data : null;
}

/** What has to come off, in order, before `id` does, ending with `id` itself. */
export function toTakeOff(pieces: Piece[], off: ReadonlySet<string>, id: string): string[] {
  const by = new Map(pieces.map((p) => [p.id, p]));
  const out: string[] = [], seen = new Set<string>();
  const go = (k: string) => {
    if (seen.has(k) || off.has(k)) return;
    seen.add(k);
    by.get(k)?.needs.forEach(go);
    out.push(k);
  };
  go(id);
  return out;
}
/** What has to go back, in order, before `id` can, ending with `id`: everything `id` holds. */
export function toRefit(pieces: Piece[], off: ReadonlySet<string>, id: string): string[] {
  const holds = new Map<string, string[]>();
  for (const p of pieces) for (const n of p.needs) holds.set(n, [...(holds.get(n) ?? []), p.id]);
  const out: string[] = [], seen = new Set<string>();
  const go = (k: string) => {
    if (seen.has(k) || !off.has(k)) return;
    seen.add(k);
    holds.get(k)?.forEach(go);
    out.push(k);
  };
  go(id);
  return out;
}
/** Pieces still on that hold `id`. */
export const heldBy = (pieces: Piece[], off: ReadonlySet<string>, id: string) => (pieces.find((p) => p.id === id)?.needs ?? []).filter((n) => !off.has(n));
