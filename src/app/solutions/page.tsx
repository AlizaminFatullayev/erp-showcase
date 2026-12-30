import { asset } from "@/lib/utils/paths";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageIntro } from "@/components/layout/page-intro";
import { ConsultBand } from "@/components/sections/consult-band";
import { getContent } from "@/content";
import { getZone } from "@/features/factory/data/zones";
import { pageMetadata } from "@/lib/seo/metadata";

const { modules, pages, ui, zones } = getContent();
export const metadata: Metadata = pageMetadata({ ...pages.solutions.seo, path: "/solutions" });

export default function SolutionsPage() {
  return (
    <>
      <PageIntro title={pages.solutions.title} text={pages.solutions.text} trail={[{ name: ui.nav.solutions, path: "/solutions" }]} />
      <div className="wrap pb-24 lg:pb-32">
        <ul>
          {modules.map((m) => (
            <li key={m.slug} className="border-t border-edge last:border-b">
              <Link href={`/solutions/${m.slug}`} className="group grid items-center gap-x-10 gap-y-4 py-6 md:grid-cols-[14rem_1fr] lg:grid-cols-[17rem_1fr_1fr]">
                <div className="relative aspect-video overflow-hidden bg-ink max-md:order-last">
                  <Image src={asset(`/images/zones/${getZone(m.scene).slug}.webp`)} alt="" fill sizes="(min-width: 48rem) 17rem, 100vw" className="object-contain transition-transform duration-500 ease-(--ease-precise) group-hover:scale-105" />
                </div>
                <div>
                  <h2 className="subtitle transition-colors group-hover:text-accent">{m.name}</h2>
                  <p className="mt-2 max-w-[48ch] text-soft">{m.summary}</p>
                </div>
                <p className="max-w-[50ch] text-[0.95rem] text-soft max-lg:hidden">
                  {m.features.slice(0, 6).map((f) => f.name).join(", ")}
                  <span className="mt-2 block text-muted">{zones[m.scene].name}</span>
                </p>
              </Link>
            </li>
          ))}
        </ul>
        <p className="note mt-8 max-w-[72ch]">{pages.solutions.scopeNote}</p>
      </div>
      <ConsultBand title={pages.module.ctaTitle} text={pages.module.ctaText} />
    </>
  );
}
