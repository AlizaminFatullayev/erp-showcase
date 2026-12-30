import type { Content } from "@/content";

/** Layered system diagram in plain HTML, so it reads in order and reflows on a phone. */
export function ArchitectureDiagram({ text }: { text: Content["pages"]["technology"]["diagram"] }) {
  const box = "border border-edge-strong bg-ground px-3.5 py-2.5 text-[0.95rem] leading-snug";
  const link = (label: string) => (
    <div className="flex items-center gap-4 py-1 pl-6 text-[0.85rem] text-soft sm:pl-10">
      <svg viewBox="0 0 14 44" className="h-11 w-3.5 shrink-0" fill="none" stroke="var(--color-accent)" strokeWidth="1.6" aria-hidden>
        <path d="M7 3v38M2.5 8L7 3l4.5 5M2.5 36L7 41l4.5-5" />
      </svg>
      {label}
    </div>
  );
  return (
    <div>
      <div>
        <h3 className="text-[0.95rem] text-soft">{text.outside.title}</h3>
        <ul className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {text.outside.items.map((i) => <li key={i} className={box}>{i}</li>)}
        </ul>
      </div>
      {link(text.outsideLink)}
      <div className="border-2 border-accent p-4 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h3 className="subtitle">{text.core.title}</h3>
          <p className="text-[0.9rem] text-soft">{text.core.text}</p>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {text.core.items.map((i) => <li key={i} className={`${box} !bg-raised`}>{i}</li>)}
        </ul>
      </div>
      {link(text.integrationLink)}
      <div className={`${box} flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 !py-3.5`}>
        <h3 className="font-semibold">{text.integration.title}</h3>
        <p className="text-soft">{text.integration.text}</p>
      </div>
      {link(text.floorLink)}
      <div>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {text.floor.items.map((i) => <li key={i} className={box}>{i}</li>)}
        </ul>
        <h3 className="mt-2.5 text-[0.95rem] text-soft">{text.floor.title}</h3>
      </div>
    </div>
  );
}
