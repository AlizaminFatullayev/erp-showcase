import Link from "next/link";
import { getContent } from "@/content";

/** Closing block of every showcase page, with the two requests a buyer makes next. */
export function ShowcaseCta() {
  const { cta } = getContent().showcase;
  return (
    <section aria-labelledby="ask-title" className="border-t border-edge bg-ground">
      <div className="wrap grid gap-x-16 gap-y-8 py-16 lg:grid-cols-[1.3fr_1fr] lg:items-end lg:py-24">
        <div>
          <h2 id="ask-title" className="title max-w-[16ch]">{cta.title}</h2>
          <p className="mt-6 max-w-[56ch] text-soft">{cta.text}</p>
        </div>
        <div className="flex flex-wrap gap-3 lg:justify-end">
          <Link href="/contact" className="btn btn-primary">{cta.pack}</Link>
          <Link href="/demo" className="btn btn-secondary">{cta.video}</Link>
        </div>
      </div>
    </section>
  );
}
