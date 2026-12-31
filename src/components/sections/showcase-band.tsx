import Image from "next/image";
import Link from "next/link";
import type { Content } from "@/content";
import { DemoBadge } from "@/features/showcase/components/demo-badge";
import { asset } from "@/lib/utils/paths";

/** Home page doorway to the buyer-facing showcase. */
export function ShowcaseBand({ text, demo }: { text: Content["showcase"]["homeBand"]; demo: string }) {
  return (
    <section aria-labelledby="showcase-title" className="border-t border-edge">
      <div className="wrap grid items-center gap-x-16 gap-y-10 py-20 lg:grid-cols-[1fr_1.35fr] lg:py-28">
        <div>
          <h2 id="showcase-title" className="title !text-[clamp(2.1rem,3.6vw,3.6rem)]">{text.title}</h2>
          <p className="mt-6 max-w-[48ch] text-soft">{text.text}</p>
          <ul className="mt-6 border-t border-edge">
            {text.points.map((p) => <li key={p} className="border-b border-edge py-3">{p}</li>)}
          </ul>
          <Link href="/showcase" className="btn btn-primary mt-8">{text.cta}</Link>
        </div>
        <Link href="/showcase?view=3d#plant" className="group relative block aspect-[3/2] overflow-hidden border border-edge">
          <Image src={asset("/images/showcase/plant.webp")} alt={text.alt} fill sizes="(min-width: 64rem) 55vw, 92vw" className="object-cover transition-transform duration-700 ease-(--ease-precise) group-hover:scale-[1.03]" />
          <DemoBadge label={demo} className="absolute top-3 right-3 bg-ink/80" />
        </Link>
      </div>
    </section>
  );
}
