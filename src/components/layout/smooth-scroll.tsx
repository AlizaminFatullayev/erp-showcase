"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import type Lenis from "lenis";

/**
 * Evens out the steps of a mouse wheel. The page still scrolls natively: scrollbar,
 * keyboard, touch and links behave as usual, and visitors who prefer reduced motion
 * or use a touch screen never load it.
 */
export function SmoothScroll() {
  const lenis = useRef<Lenis | null>(null);
  const path = usePathname();

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let gone = false;
    import("lenis").then(({ default: Lenis }) => {
      if (gone) return;
      lenis.current = new Lenis({
        autoRaf: true,
        lerp: 0.115,
        allowNestedScroll: true,
        stopInertiaOnNavigate: true,
        // While an area is open full screen the page is locked and the wheel zooms.
        prevent: () => document.documentElement.style.overflow === "hidden",
      });
    });
    return () => {
      gone = true;
      lenis.current?.destroy();
      lenis.current = null;
    };
  }, []);

  // A new page starts at rest, whatever the wheel was doing on the last one.
  useLayoutEffect(() => {
    lenis.current?.stop();
    lenis.current?.start();
  }, [path]);
  return null;
}
