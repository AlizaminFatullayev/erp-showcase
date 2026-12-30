import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";
import { ArchitectureDiagram } from "@/components/sections/architecture-diagram";
import { ConsultBand } from "@/components/sections/consult-band";
import { getContent } from "@/content";
import { pageMetadata } from "@/lib/seo/metadata";

const { pages, ui } = getContent();
const t = pages.technology;
export const metadata: Metadata = pageMetadata({ ...t.seo, path: "/technology" });

export default function TechnologyPage() {
  return (
    <>
      <PageIntro title={t.title} text={t.text} trail={[{ name: ui.nav.technology, path: "/technology" }]} />
      <section aria-labelledby="diagram-title" className="wrap grid gap-x-16 gap-y-8 pb-24 lg:grid-cols-[1fr_2.4fr]">
        <div>
          <h2 id="diagram-title" className="subtitle">{t.diagramTitle}</h2>
          <p className="note mt-3 max-w-[34ch]">{t.diagramNote}</p>
        </div>
        <ArchitectureDiagram text={t.diagram} />
      </section>
      <section aria-labelledby="topics-title" className="bg-ground py-20 lg:py-28">
        <div className="wrap">
          <h2 id="topics-title" className="title max-w-[16ch] !text-[clamp(2rem,3.4vw,3.1rem)]">{t.topicsTitle}</h2>
          <ul className="mt-12 grid gap-x-12 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
            {t.topics.map((x) => (
              <li key={x.title} className="border-t border-edge-strong pt-5">
                <h3 className="subtitle">{x.title}</h3>
                <p className="mt-2.5 text-soft">{x.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="wrap grid gap-x-16 gap-y-16 py-20 lg:grid-cols-[1.4fr_1fr] lg:py-28">
        <div>
          <h2 className="title !text-[clamp(2rem,3.4vw,3.1rem)]">{t.cutoverTitle}</h2>
          <ol className="mt-8">
            {t.cutover.map((s, i) => (
              <li key={s.title} className="grid grid-cols-[2.5rem_1fr] border-t border-edge py-5 last:border-b">
                <span className="text-accent tabular-nums">{i + 1}</span>
                <div>
                  <h3 className="font-semibold">{s.title}</h3>
                  <p className="mt-1 text-soft">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="self-start lg:sticky lg:top-28">
          <h2 className="subtitle">{t.principlesTitle}</h2>
          <ul className="mt-5 space-y-3">
            {t.principles.map((p) => <li key={p} className="border-l-2 border-accent pl-4">{p}</li>)}
          </ul>
        </div>
      </section>
      <ConsultBand title={pages.module.ctaTitle} text={pages.module.ctaText} />
    </>
  );
}
