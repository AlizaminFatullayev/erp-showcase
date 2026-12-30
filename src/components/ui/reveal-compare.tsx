"use client";

import Image from "next/image";
import { useRef } from "react";

/** Two pictures of the same machine, divided by a line the visitor can drag. */
export function RevealCompare({ under, over, label }: { under: { src: string; alt: string }; over: { src: string; alt: string }; label: string }) {
  const frame = useRef<HTMLDivElement>(null);
  return (
    <div ref={frame} className="reveal relative aspect-[3/2] overflow-hidden bg-black has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-accent">
      <Image src={under.src} alt={under.alt} fill sizes="(min-width: 64rem) 62vw, 100vw" className="object-cover" draggable={false} />
      <Image src={over.src} alt={over.alt} fill sizes="(min-width: 64rem) 62vw, 100vw" className="reveal-over object-cover" draggable={false} />
      <span aria-hidden className="reveal-line" />
      <input
        type="range"
        min={0}
        max={100}
        defaultValue={58}
        aria-label={label}
        onChange={(e) => frame.current!.style.setProperty("--cut", `${e.target.value}%`)}
        className="absolute inset-0 size-full cursor-ew-resize touch-pan-y appearance-none bg-transparent opacity-0"
      />
    </div>
  );
}
