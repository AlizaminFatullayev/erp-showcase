"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";

/** Seconds machinery takes to spin up or come to rest. */
const RAMP = 1.4;

/**
 * The canvas renders on demand. This loop asks for frames only while machinery
 * should move: stage on screen, tab visible, visitor active, motion allowed.
 * Machines slow to a stop and start up again instead of freezing mid-stroke.
 */
export function Machinery({ clock, running, idleAfter = 45_000 }: { clock: { t: number }; running: boolean; idleAfter?: number }) {
  const invalidate = useThree((s) => s.invalidate);
  const speed = useRef(1);
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let active = last;
    let on = false;
    const loop = (now: number) => {
      const gap = Math.max(now - last, 0) / 1000;
      const dt = Math.min(gap, 0.05);
      last = now;
      const wanted = running && now - active < idleAfter;
      speed.current = THREE.MathUtils.clamp(speed.current + (wanted ? gap : -gap) / RAMP, 0, 1);
      on = wanted || speed.current > 0;
      if (!on) return;
      raf = requestAnimationFrame(loop);
      const k = speed.current;
      clock.t += dt * k * k * (3 - 2 * k);
      invalidate();
    };
    const wake = () => {
      active = performance.now();
      if (on || !running) return;
      on = true;
      last = active;
      raf = requestAnimationFrame(loop);
    };
    on = true;
    raf = requestAnimationFrame(loop);
    const events = ["pointermove", "pointerdown", "keydown", "scroll", "touchmove"] as const;
    events.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    return () => {
      cancelAnimationFrame(raf);
      events.forEach((e) => window.removeEventListener(e, wake));
    };
  }, [clock, running, idleAfter, invalidate]);
  return null;
}

/** Time one frame may take while loading: leaves room for the rest of the page at 60 frames a second. */
const BUDGET = 11;

interface BootProps {
  /** The whole scene is mounted. */
  built: boolean;
  tier: number;
  last: number;
  /** Used for rendering stills: keep the full picture however long it takes. */
  fixed?: boolean;
  onTier: (tier: number) => void;
  onReady: () => void;
}

/**
 * Runs behind the still picture, before the canvas is shown. Shaders compile without
 * blocking the page, then a few hidden frames are timed to find the richest setting
 * this device can hold, so the visitor never sees the scene struggle and adjust.
 */
export function Boot({ built, tier, last, fixed, onTier, onReady }: BootProps) {
  const get = useThree((s) => s.get);
  const compiled = useRef(false);
  const done = useRef(false);

  useEffect(() => {
    if (!built || done.current) return;
    let stop = false;
    const pause = () => new Promise((r) => setTimeout(r, 0));
    const frame = () => {
      const { gl, advance, clock } = get();
      const start = performance.now();
      advance(clock.elapsedTime + 1 / 60);
      // Reading a pixel back waits for the graphics card to finish.
      const ctx = gl.getContext();
      ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, new Uint8Array(4));
      return performance.now() - start;
    };
    const finish = () => {
      done.current = true;
      onReady();
    };
    const run = async () => {
      const { gl, scene, camera } = get();
      if (!compiled.current) {
        // Programs differ between drawing to a texture and to the screen; match what the effects chain uses.
        const target = gl.capabilities.isWebGL2 && scene.userData.composed ? new THREE.WebGLRenderTarget(1, 1) : null;
        gl.setRenderTarget(target);
        const ready = gl.compileAsync(scene, camera);
        gl.setRenderTarget(null);
        await ready;
        target?.dispose();
        if (stop) return;
        compiled.current = true;
        frame();
        await pause();
      }
      if (stop) return;
      frame();
      if (fixed || tier === last) return finish();
      const times: number[] = [];
      for (let i = 0; i < 4; i++) {
        await pause();
        if (stop) return;
        times.push(frame());
        if (times[i] > BUDGET * 5) break;
      }
      const best = Math.min(...times);
      if (best <= BUDGET) return finish();
      onTier(Math.min(last, tier + (best > BUDGET * 5 ? 3 : best > BUDGET * 2.2 ? 2 : 1)));
    };
    run().catch(() => !stop && finish());
    return () => {
      stop = true;
    };
  }, [built, tier, last, fixed, get, onTier, onReady]);
  return null;
}

/**
 * Watches real frame times afterwards. If frames keep arriving late it drops one step;
 * if that does not help, the limit lies elsewhere and the better picture comes back.
 */
export function Pace({ tier, last, onTier }: { tier: number; last: number; onTier: (tier: number) => void }) {
  const s = useRef({ at: 0, n: 0, sum: 0, before: 0, rest: 0, off: false });
  useFrame(() => {
    const m = s.current;
    const now = performance.now();
    const gap = now - m.at;
    m.at = now;
    if (m.off || gap > 250) return;
    if (m.rest > 0) {
      m.rest--;
      return;
    }
    m.sum += gap;
    if (++m.n < 50) return;
    const mean = m.sum / m.n;
    m.n = m.sum = 0;
    if (m.before) {
      const helped = mean < m.before * 0.9;
      m.before = 0;
      if (!helped) {
        m.off = true;
        onTier(tier - 1);
        return;
      }
    }
    if (mean < 21 || tier === last) return;
    m.before = mean;
    m.rest = 20;
    onTier(tier + 1);
  });
  return null;
}

/**
 * Shadows of standing objects never change, so on modest hardware the shadow map is
 * drawn only when a zone opens or closes, and moving machinery stays out of it.
 */
export function Shadows({ live, stamp }: { live: boolean; stamp: string }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const visit = (o: THREE.Object3D, moving: boolean) => {
      const m = moving || !!o.userData.moving;
      if (m && o.userData.finish && o.userData.finish !== "glass" && o.userData.finish !== "emit") o.castShadow = live;
      o.children.forEach((c) => visit(c, m));
    };
    visit(scene, false);
    const map = gl.shadowMap;
     
    map.autoUpdate = live;
    map.needsUpdate = true;
    invalidate();
    // once more when dissolves have finished
    const id = setTimeout(() => {
      map.needsUpdate = true;
      invalidate();
    }, 1700);
    return () => clearTimeout(id);
  }, [gl, scene, live, stamp, invalidate]);
  return null;
}
