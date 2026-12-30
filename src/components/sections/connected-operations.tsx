"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FloorPlan } from "@/features/factory/components/floor-plan";
import { zonesForModule } from "@/features/factory/data/zones";
import type { ModuleSlug, ZoneId } from "@/features/factory/types";
import type { Content } from "@/content";

interface Row {
  slug: ModuleSlug;
  name: string;
  summary: string;
  features: string[];
}

/** Module list beside a floor plan. The plan lights up the areas of the module being read. */
export function ConnectedOperations({ text, rows, names }: { text: Content["home"]["operations"]; rows: Row[]; names: Record<ZoneId, { name: string }> }) {
  const [read, setRead] = useState<ModuleSlug>(rows[0].slug);
  const [pointed, setPointed] = useState<ModuleSlug | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const active = pointed ?? read;

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setRead((e.target as HTMLElement).dataset.slug as ModuleSlug)),
      { rootMargin: "-42% 0px -50% 0px" },
    );
    list.current!.querySelectorAll("li[data-slug]").forEach((li) => io.observe(li));
    return () => io.disconnect();
  }, []);

  return (
    <section id="operations" aria-labelledby="operations-title" className="relative z-10 bg-ink py-24 lg:py-36">
      <div className="wrap">
        <h2 id="operations-title" className="display !text-[clamp(2.2rem,6.6vw,6.25rem)]">
          {text.title.map((l) => (
            <span key={l} className="block">{l} </span>
          ))}
        </h2>
        <div className="mt-12 grid gap-x-16 gap-y-10 lg:mt-20 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <div className="lg:sticky lg:top-28">
              <p className="lead">{text.text}</p>
              <div className="mt-8">
                <FloorPlan highlight={zonesForModule(active).map((z) => z.id)} label={text.planLabel} names={names} />
              </div>
              <p className="note mt-3">{text.planLabel}</p>
            </div>
          </div>
          <ul ref={list}>
            {rows.map((r) => (
              <li
                key={r.slug}
                data-slug={r.slug}
                onPointerEnter={(e) => e.pointerType === "mouse" && setPointed(r.slug)}
                onPointerLeave={() => setPointed(null)}
                onFocus={() => setPointed(r.slug)}
                onBlur={() => setPointed(null)}
                className="border-t border-edge last:border-b"
              >
                <Link href={`/solutions/${r.slug}`} className="group block py-6 lg:py-7">
                  <h3 className={`subtitle transition-colors duration-300 ${active === r.slug ? "text-accent" : ""}`}>{r.name}</h3>
                  <p className="mt-2 max-w-[52ch] text-soft">{r.summary}</p>
                  <p className="mt-3 max-w-[56ch] text-[0.95rem]">{r.features.join(", ")}</p>
                  <p className="note mt-2">
                    {text.worksIn}: {zonesForModule(r.slug).map((z) => names[z.id].name).join(", ")}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
