"use client";

import { useEffect, useState } from "react";
import { stats } from "../scene/viewport";

/** Only with ?debug=1 in the address: what the picture costs. */
export default function Debug() {
  const [text, setText] = useState("");
  useEffect(() => {
    const id = setInterval(() => {
      const heap = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
      const loads = (performance.getEntriesByType("resource") as PerformanceResourceTiming[]).filter((r) => /\.(glb|json)(\?|$)/.test(r.name));
      setText(
        [
          `${stats.fps} fps, quality step ${stats.tier}`,
          `${stats.calls} draw calls`,
          `${(stats.triangles / 1e6).toFixed(2)} M triangles`,
          `${stats.geometries} geometries, ${stats.textures} textures`,
          heap && `${Math.round(heap.usedJSHeapSize / 1048576)} MB script memory`,
          `site built in ${(stats.built / 1000).toFixed(1)} s`,
          ...loads.map((r) => `${r.name.split("/").slice(-2).join("/")} ${Math.round(r.duration)} ms`),
        ].filter(Boolean).join("\n"),
      );
    }, 500);
    return () => clearInterval(id);
  }, []);
  return <p className="fx-debug" aria-hidden>{text}</p>;
}
