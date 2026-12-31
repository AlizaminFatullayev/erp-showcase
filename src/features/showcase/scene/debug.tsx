"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";

/** ?debug=1 keeps drawing and shows what a frame costs on this device. */
export const debugging = () => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("debug") === "1";

export function DebugReadout() {
  const box = useRef<HTMLPreElement | null>(null);
  const times = useRef<number[]>([]);
  useEffect(() => {
    const el = document.createElement("pre");
    el.id = "render-info";
    el.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:90;margin:0;padding:10px 12px;background:#000c;color:#d8cfc0;font:13px/1.5 monospace;pointer-events:none";
    document.body.append(el);
    box.current = el;
    return () => el.remove();
  }, []);
  // Runs before drawing, so the numbers belong to the frame just finished.
  useFrame(({ gl, invalidate }) => {
    const now = performance.now();
    times.current.push(now);
    while (times.current[0] < now - 1000) times.current.shift();
    const { render, memory } = gl.info;
    if (box.current) box.current.textContent = `draw calls ${render.calls}\ntriangles  ${render.triangles}\ngeometries ${memory.geometries}\ntextures   ${memory.textures}\nframes/s   ${times.current.length}\npixel ratio ${gl.getPixelRatio()}`;
    invalidate();
  }, -1);
  return null;
}
