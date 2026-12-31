"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Vector3 } from "three";
import { calloutElements } from "@/store/machine-store";
import type { Anchors } from "../types";

const GAP = 40;

/** Sorts the callouts into two columns beside the machine and draws a leader to each part. */
export function Callouts({ anchors, inset }: { anchors: Anchors; inset: number }) {
  const v = useMemo(() => new Vector3(), []);
  // Measured once: reading layout on every frame would force the browser to redo it.
  const widths = useRef(new WeakMap<HTMLElement, number>());
  const sides = useRef(new Map<string, -1 | 1>());
  useFrame(({ camera, size }) => {
    const width = size.width * (1 - inset);
    const rows: { id: string; x: number; y: number; at: number; side: -1 | 1 }[] = [];
    calloutElements.forEach((_, id) => {
      const a = anchors.get(id);
      if (!a) return;
      v.copy(a.local).applyMatrix4(a.group.matrixWorld).project(camera);
      const x = (v.x * 0.5 + 0.5) * size.width;
      const y = (-v.y * 0.5 + 0.5) * size.height;
      // a label only changes sides once its part is clearly past the middle
      const was = sides.current.get(id);
      const lean = (x - width / 2) / width;
      const side = was && Math.abs(lean) < 0.09 ? was : lean < 0 ? -1 : 1;
      sides.current.set(id, side);
      rows.push({ id, x, y, at: y, side });
    });
    for (const side of [-1, 1] as const) {
      const column = rows.filter((r) => r.side === side).sort((a, b) => a.y - b.y);
      const top = 168;
      // clear of the control bar, however short the window is
      const bottom = size.height - 252;
      const gap = Math.max(22, Math.min(GAP, (bottom - top) / Math.max(1, column.length - 1)));
      let last = top - gap;
      column.forEach((r) => {
        r.at = Math.max(r.y, last + gap);
        last = r.at;
      });
      const over = last - bottom;
      if (over > 0) for (let i = column.length - 1, limit = bottom; i >= 0; i--, limit -= gap) column[i].at = Math.min(column[i].at, limit);
    }
    const edge = Math.max(20, width * 0.045);
    for (const r of rows) {
      const el = calloutElements.get(r.id)!;
      const lx = r.side < 0 ? edge : width - edge;
      let w = widths.current.get(el.label);
      if (!w) widths.current.set(el.label, (w = el.label.offsetWidth));
      const inner = r.side < 0 ? lx + w + 4 : lx - w - 4;
      el.label.style.transform = `translate3d(${(r.side < 0 ? lx : lx - w).toFixed(1)}px, ${(r.at - 14).toFixed(1)}px, 0)`;
      el.label.style.visibility = "visible";
      const knee = r.side < 0 ? Math.min(inner + 26, r.x) : Math.max(inner - 26, r.x);
      el.line.setAttribute("points", `${inner.toFixed(1)},${r.at.toFixed(1)} ${knee.toFixed(1)},${r.at.toFixed(1)} ${r.x.toFixed(1)},${r.y.toFixed(1)}`);
      el.dot.setAttribute("cx", r.x.toFixed(1));
      el.dot.setAttribute("cy", r.y.toFixed(1));
    }
  });
  return null;
}
