/** Marks figures that are examples. Shown wherever a value could be mistaken for a fact. */
export function DemoBadge({ label, className = "" }: { label: string; className?: string }) {
  return <span className={`inline-flex items-center rounded-[2px] border border-amber/55 px-2 py-0.5 text-[0.82rem] leading-snug whitespace-nowrap text-amber ${className}`}>{label}</span>;
}
