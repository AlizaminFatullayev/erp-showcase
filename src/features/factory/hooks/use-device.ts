"use client";

import { useSyncExternalStore } from "react";
import type { Quality } from "../types";

export interface Device {
  webgl: boolean;
  quality: Quality;
}

let cached: Device | null = null;

/** Asked once per visit: can this browser draw the scene, and how rich should it be? */
function detect(): Device {
  if (cached) return cached;
  let webgl = false;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    webgl = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    webgl = false;
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  const small = window.matchMedia("(max-width: 1023px), (pointer: coarse)").matches;
  const weak = (nav.deviceMemory ?? 8) <= 4 || (nav.hardwareConcurrency ?? 8) <= 4;
  cached = { webgl, quality: small || weak ? "low" : "high" };
  return cached;
}

const never = () => () => {};

/** null on the server and during hydration. */
export const useDevice = () => useSyncExternalStore<Device | null>(never, detect, () => null);

function subscribeMotion(cb: () => void) {
  const q = window.matchMedia("(prefers-reduced-motion: reduce)");
  q.addEventListener("change", cb);
  return () => q.removeEventListener("change", cb);
}

export const useReducedMotion = () =>
  useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
