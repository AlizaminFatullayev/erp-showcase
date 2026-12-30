"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Quality } from "../types";

/**
 * The canvas renders on demand. This loop asks for frames only while machinery
 * should move: stage on screen, tab visible, visitor active, motion allowed.
 */
export function Machinery({ clock, running, quality, idleAfter = 14_000 }: { clock: { t: number }; running: boolean; quality: Quality; idleAfter?: number }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!running) return;
    const frame = quality === "high" ? 0 : 1000 / 30;
    let raf = 0;
    let last = performance.now();
    let active = last;
    const wake = () => {
      const now = performance.now();
      if (now - active > idleAfter) {
        last = now;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(loop);
      }
      active = now;
    };
    const loop = (now: number) => {
      if (now - active > idleAfter) return;
      raf = requestAnimationFrame(loop);
      const dt = now - last;
      if (dt < frame - 2) return;
      last = now;
      clock.t += Math.min(dt, 100) / 1000;
      invalidate();
    };
    raf = requestAnimationFrame(loop);
    const events = ["pointermove", "pointerdown", "keydown", "scroll", "touchmove"] as const;
    events.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    return () => {
      cancelAnimationFrame(raf);
      events.forEach((e) => window.removeEventListener(e, wake));
    };
  }, [clock, running, quality, idleAfter, invalidate]);
  return null;
}

/** Drops resolution, reflections and bloom once if the device cannot keep up while something is moving. */
export function ResolutionGuard({ onSlow }: { onSlow: () => void }) {
  const last = useRef(0);
  const slow = useRef(0);
  useFrame(() => {
    const now = performance.now();
    const gap = now - last.current;
    last.current = now;
    if (gap > 400 || slow.current < 0) return;
    slow.current = gap > 42 ? slow.current + 1 : Math.max(0, slow.current - 1);
    if (slow.current > 40) {
      slow.current = -1;
      onSlow();
    }
  });
  return null;
}

/** Reports the first frame that has actually been drawn. */
export function Ready({ onReady }: { onReady: () => void }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidate();
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(onReady);
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [invalidate, onReady]);
  return null;
}
