"use client";

import type { ReactNode } from "react";
import { useFactoryStore, type CameraCommand } from "@/store/factory-store";
import { useFactoryText } from "../hooks/use-factory-text";

const icons: Record<CameraCommand, ReactNode> = {
  left: <path d="M4 12a8 8 0 1 0 3-6.2M4 3v4.5h4.5" />,
  right: <path d="M20 12a8 8 0 1 1-3-6.2M20 3v4.5h-4.5" />,
  "zoom-in": <path d="M12 5v14M5 12h14" />,
  "zoom-out": <path d="M5 12h14" />,
  reset: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
};

/** Every camera movement is available without a mouse. */
export function CameraControls({ className = "" }: { className?: string }) {
  const { ui } = useFactoryText();
  const send = useFactoryStore((s) => s.send);
  const buttons: [CameraCommand, string][] = [
    ["left", ui.rotateLeft],
    ["right", ui.rotateRight],
    ["zoom-out", ui.zoomOut],
    ["zoom-in", ui.zoomIn],
    ["reset", ui.reset],
  ];
  return (
    <div role="group" aria-label={ui.camera} className={`panel pointer-events-auto inline-flex ${className}`}>
      {buttons.map(([type, label]) => (
        <button
          key={type}
          type="button"
          aria-label={label}
          title={label}
          onClick={() => send(type)}
          className="grid size-11 place-items-center border-l border-edge text-soft transition-colors first:border-l-0 hover:bg-raised hover:text-text"
        >
          <svg viewBox="0 0 24 24" className="size-[1.15rem]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            {icons[type]}
          </svg>
        </button>
      ))}
    </div>
  );
}
