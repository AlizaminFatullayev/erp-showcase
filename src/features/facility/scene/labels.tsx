"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useFacility } from "../store";
import type { Vec3 } from "../types";
import { order } from "./simulation";
import { pointer } from "./picker";
import { rig } from "./rig";
import type { World } from "./world";

export interface Anchor {
  el: HTMLElement;
  at: Vec3 | "order";
  /** Higher wins where two labels would overlap. */
  rank: number;
  /** Beyond this distance the label steps aside. */
  reach: number;
  /** Shown from outside or through an open roof, from inside a hall, or both. */
  seen: "outside" | "inside" | "always";
}
/** Labels the interface has put up. They are page elements, so text stays sharp and readable. */
export const anchors = new Map<string, Anchor>();
/** Name that follows the pointer. */
export const tip: { el: HTMLElement | null } = { el: null };

export function Labels({ world }: { world: World }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const v = useRef(new THREE.Vector3());
  const sizes = useRef(new Map<HTMLElement, [number, number]>());
  const watch = useRef<ResizeObserver | null>(null);
  useEffect(() => {
    const known = sizes.current;
    watch.current = new ResizeObserver((list) => list.forEach((e) => known.set(e.target as HTMLElement, [(e.target as HTMLElement).offsetWidth, (e.target as HTMLElement).offsetHeight])));
    return () => watch.current?.disconnect();
  }, []);

  useFrame(() => {
    const s = useFacility.getState();
    const home = world.hall(camera.position.x, camera.position.z, camera.position.y);
    const roofOpen = s.section.hidden.includes("roof");
    const taken: [number, number, number, number][] = [];
    const list = [...anchors.values()].sort((a, b) => b.rank - a.rank);
    for (const a of list) {
      if (!sizes.current.has(a.el)) {
        sizes.current.set(a.el, [a.el.offsetWidth, a.el.offsetHeight]);
        watch.current?.observe(a.el);
      }
      const p = a.at === "order" ? v.current.copy(order.at).setY(order.at.y + 1.9) : v.current.set(...a.at);
      const far = p.distanceTo(camera.position);
      const place = a.seen === "always" || (a.seen === "outside" ? !home || roofOpen : !!home || roofOpen);
      let show = place && far < a.reach && !rig.travelling && !s.inspect?.isolated && !(a.at === "order" && !order.shown) && !(s.section.exploded && a.seen !== "always");
      p.project(camera);
      if (p.z > 1 || Math.abs(p.x) > 1.02 || Math.abs(p.y) > 1.02) show = false;
      const [w, h] = sizes.current.get(a.el)!;
      const x = ((p.x + 1) / 2) * size.width, y = ((1 - p.y) / 2) * size.height;
      if (show && a.seen !== "always") {
        const box: [number, number, number, number] = [x - w / 2 - 4, y - h - 4, x + w / 2 + 4, y + 2];
        if (taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) show = false;
        else taken.push(box);
      }
      a.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
      if (a.el.dataset.on !== String(show)) a.el.dataset.on = String(show);
    }
    if (tip.el) tip.el.style.transform = `translate(${pointer.x + 16}px, ${pointer.y + 18}px)`;
  }, 0.5);
  return null;
}

/** Live line between measured points, drawn by the interface from these screen positions. */
export const screen: { points: [number, number, boolean][] } = { points: [] };
export function MeasureProjector({ draw }: { draw: { current: (() => void) | null } }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const v = useRef(new THREE.Vector3());
  useFrame(() => {
    const { points } = useFacility.getState();
    screen.points = points.map((p) => {
      v.current.set(...p).project(camera);
      return [((v.current.x + 1) / 2) * size.width, ((1 - v.current.y) / 2) * size.height, v.current.z < 1];
    });
    draw.current?.();
  }, 0.6);
  return null;
}
