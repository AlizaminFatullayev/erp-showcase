import { asset } from "@/lib/utils/paths";
import type { Metadata } from "next";
import Image from "next/image";
import { PageIntro } from "@/components/layout/page-intro";
import { ConsultBand } from "@/components/sections/consult-band";
import { Fact } from "@/components/ui/placeholder";
import { getContent } from "@/content";
import { site } from "@/content/site";
import { pageMetadata } from "@/lib/seo/metadata";

const { pages, ui } = getContent();
const t = pages.company;
export const metadata: Metadata = pageMetadata({ ...t.seo, path: "/company" });

export default function CompanyPage() {
  const facts = [
    [t.facts.legal, site.legalName],
    [t.facts.registration, t.facts.registrationValue],
    [t.facts.team, t.facts.teamValue],
    [t.facts.address, site.address],
    [t.facts.email, site.email],
    [t.facts.phone, site.phone],
  ];
  return (
    <>
      <PageIntro title={t.title} text={t.text} trail={[{ name: ui.nav.company, path: "/company" }]} />
      <div className="relative h-[42vw] max-h-[40rem] min-h-[16rem]">
        <Image src={asset("/images/factory-dusk.webp")} alt="" fill preload sizes="100vw" className="object-cover object-[60%_70%]" />
      </div>
      <section aria-labelledby="services-title" className="wrap py-20 lg:py-28">
        <h2 id="services-title" className="title !text-[clamp(2rem,3.4vw,3.1rem)]">{t.servicesTitle}</h2>
        <ul className="mt-10 grid gap-x-12 gap-y-9 md:grid-cols-2 lg:grid-cols-3">
          {t.services.map((s) => (
            <li key={s.title} className="border-t border-edge-strong pt-5">
              <h3 className="subtitle">{s.title}</h3>
              <p className="mt-2 text-soft">{s.text}</p>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="method-title" className="bg-ground py-20 lg:py-28">
        <div className="wrap grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.8fr]">
          <h2 id="method-title" className="title self-start !text-[clamp(2rem,3.4vw,3.1rem)] lg:sticky lg:top-28">{t.methodTitle}</h2>
          <ol>
            {t.method.map((s, i) => (
              <li key={s.title} className="grid grid-cols-[3rem_1fr] border-t border-edge py-7 last:border-b">
                <span className="subtitle text-accent tabular-nums">{i + 1}</span>
                <div>
                  <h3 className="subtitle">{s.title}</h3>
                  <p className="mt-2 max-w-[56ch] text-soft">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section aria-labelledby="facts-title" className="wrap py-20 lg:py-28">
        <h2 id="facts-title" className="subtitle">{t.factsTitle}</h2>
        <p className="note mt-2">{t.factsNote}</p>
        <dl className="mt-8 grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3">
          {facts.map(([k, v]) => (
            <div key={k} className="border-t border-edge py-4">
              <dt className="text-[0.9rem] text-soft">{k}</dt>
              <dd className="mt-1"><Fact value={v} /></dd>
            </div>
          ))}
        </dl>
      </section>
      <ConsultBand title={pages.module.ctaTitle} text={pages.module.ctaText} />
    </>
  );
}
