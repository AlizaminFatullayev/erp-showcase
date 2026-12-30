"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { Vector3 } from "three";
import { hotspotElements, partAnchors } from "../core/clock";
import { zones } from "../data/zones";

const zoneMarkers = new Map(zones.map((z) => [z.id as string, z.marker]));

/** Pins the HTML hotspot buttons to their place in the scene on every drawn frame. */
export function HotspotProjector() {
  const v = useMemo(() => new Vector3(), []);
  useFrame(({ camera, size }) => {
    hotspotElements.forEach((el, key) => {
      const marker = zoneMarkers.get(key);
      const part = partAnchors.get(key);
      if (marker) v.set(...marker);
      else if (part) v.set(part.x, part.y, part.z);
      else {
        el.style.visibility = "hidden";
        return;
      }
      v.project(camera);
      const x = (v.x * 0.5 + 0.5) * size.width;
      const y = (-v.y * 0.5 + 0.5) * size.height;
      const inside = v.z < 1 && x > 8 && x < size.width - 8 && y > 8 && y < size.height - 8;
      el.style.visibility = inside ? "visible" : "hidden";
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      // open the label towards the middle of the frame
      const side = x > size.width * (size.width < 768 ? 0.5 : 0.72) ? "left" : "right";
      if (el.dataset.side !== side) el.dataset.side = side;
    });
  });
  return null;
}
