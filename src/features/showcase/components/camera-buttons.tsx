import type { Content } from "@/content";
import type { CameraCommand } from "@/store/factory-store";

const icons: Record<CameraCommand, string> = {
  left: "M10 6l-6 5 6 5M4 11h10a6 6 0 010 8h-2",
  right: "M14 6l6 5-6 5M20 11H10a6 6 0 000 8h2",
  "zoom-out": "M5 12h14",
  "zoom-in": "M5 12h14M12 5v14",
  reset: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
};

export function CameraButtons({ text, onCommand, className = "" }: { text: Pick<Content["showcase"]["plan"], "camera" | "controls">; onCommand: (c: CameraCommand) => void; className?: string }) {
  return (
    <div role="group" aria-label={text.camera} className={`panel inline-flex ${className}`}>
      {(Object.keys(icons) as CameraCommand[]).map((c) => (
        <button key={c} type="button" aria-label={text.controls[c]} title={text.controls[c]} onClick={() => onCommand(c)} className="grid size-11 place-items-center border-l border-edge text-soft transition-colors first:border-l-0 hover:bg-raised hover:text-text">
          <svg viewBox="0 0 24 24" className="size-[1.15rem]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d={icons[c]} /></svg>
        </button>
      ))}
    </div>
  );
}
