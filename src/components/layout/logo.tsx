import { site } from "@/content/site";

/** Mark: a sawtooth factory roof, three bays, one of them lit. */
export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 34 22" className="h-[1.35rem] w-auto" aria-hidden>
        <path d="M0 22V9l10-8v8l10-8v8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="miter" />
        <path d="M20.5 22V9.6L33 0v22z" fill="var(--color-accent)" />
        <path d="M0 20.7h20" stroke="currentColor" strokeWidth="2.6" />
      </svg>
      <span className="text-[1.2rem] leading-none font-bold tracking-[0.02em] [font-stretch:85%]">{site.name}</span>
    </span>
  );
}
