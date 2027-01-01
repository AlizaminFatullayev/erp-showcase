import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageIntro } from "@/components/layout/page-intro";
import { ConsultBand } from "@/components/sections/consult-band";
import { getContent } from "@/content";
import { FloorPlan } from "@/features/factory/components/floor-plan";
import { ZoneExperience } from "@/features/factory/components/zone-experience";
import { factoryText } from "@/features/factory/data/factory-text";
import { getZone, zonesForModule } from "@/features/factory/data/zones";
import { JsonLd, serviceLd } from "@/lib/seo/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";

const content = getContent();
const { modules, pages, ui, zones, home } = content;
const t = pages.module;

export const dynamicParams = false;
export const generateStaticParams = () => modules.map((m) => ({ slug: m.slug }));

export async function generateMetadata({ params }: PageProps<"/solutions/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const m = modules.find((x) => x.slug === slug);
  return m ? pageMetadata({ title: m.seoTitle, description: m.seoDescription, path: `/solutions/${slug}` }) : {};
}

export default async function ModulePage({ params }: PageProps<"/solutions/[slug]">) {
  const { slug } = await params;
  const m = modules.find((x) => x.slug === slug);
  if (!m) notFound();
  const areas = zonesForModule(m.slug);
  const name = (s: string) => modules.find((x) => x.slug === s)!.name;

  return (
    <>
      <JsonLd data={serviceLd(m.name, m.seoDescription, `/solutions/${m.slug}`)} />
      <PageIntro title={m.headline} trail={[{ name: ui.nav.solutions, path: "/solutions" }, { name: m.name, path: `/solutions/${m.slug}` }]}>
        <p className="lead mt-7">{m.intro}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/contact" className="btn btn-primary">{ui.nav.consult}</Link>
          <a href="#scene" className="btn btn-secondary">{t.scene}</a>
        </div>
      </PageIntro>

      <section id="scene" aria-labelledby="scene-title" className="wrap pb-20 lg:pb-28">
        <div className="mb-7 flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2">
          <h2 id="scene-title" className="subtitle">{t.scene}</h2>
          <p className="text-soft">{t.sceneText}</p>
        </div>
        <ZoneExperience zone={m.scene} text={factoryText(content)} />
      </section>

      <section aria-labelledby="solves-title" className="bg-ground py-20 lg:py-28">
        <div className="wrap grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_2.2fr]">
          <div>
            <h2 id="solves-title" className="title !text-[clamp(2rem,3.4vw,3.1rem)]">{t.solves}</h2>
          </div>
          <dl>
            {m.problems.map((p) => (
              <div key={p.problem} className="grid gap-x-10 gap-y-2 border-t border-edge py-6 last:border-b md:grid-cols-2">
                <dt className="text-[1.15rem] leading-snug font-semibold">{p.problem}</dt>
                <dd className="text-soft">{p.answer}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-labelledby="features-title" className="wrap py-20 lg:py-28">
        <h2 id="features-title" className="title !text-[clamp(2rem,3.4vw,3.1rem)]">{t.features}</h2>
        <dl className="mt-10 gap-x-10 md:columns-2 xl:columns-3">
          {m.features.map((f) => (
            <div key={f.name} className="break-inside-avoid border-t border-edge py-4">
              <dt className="font-semibold">{f.name}</dt>
              <dd className="mt-1 text-[0.98rem] text-soft">{f.text}</dd>
            </div>
          ))}
        </dl>
        <p className="note mt-8 max-w-[72ch]">{pages.solutions.scopeNote}</p>
      </section>

      <section aria-labelledby="workflow-title" className="border-t border-edge py-20 lg:py-28">
        <div className="wrap">
          <h2 id="workflow-title" className="title max-w-[18ch] !text-[clamp(2rem,3.4vw,3.1rem)]">{m.workflow.title}</h2>
          <p className="note mt-4">{m.workflow.note}</p>
          <ol className="mt-12 grid gap-y-8 lg:auto-cols-fr lg:grid-flow-col lg:gap-x-6">
            {m.workflow.steps.map((s, i) => (
              <li key={s.title} className="relative border-l-2 border-accent pl-5 lg:border-t-2 lg:border-l-0 lg:pt-6 lg:pl-0">
                <span aria-hidden className="absolute top-1 -left-[0.44rem] size-3 rounded-full bg-accent lg:-top-[0.44rem] lg:left-0" />
                <h3 className="font-semibold">
                  <span className="mr-2 text-soft tabular-nums">{i + 1}.</span>
                  {s.title}
                </h3>
                <p className="mt-1.5 max-w-[46ch] text-[0.97rem] text-soft">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="areas-title" className="bg-ground py-20 lg:py-28">
        <div className="wrap grid gap-x-16 gap-y-14 lg:grid-cols-2">
          <div>
            <h2 id="areas-title" className="title !text-[clamp(2rem,3.4vw,3.1rem)]">{t.controls}</h2>
            <ul className="mt-6 grid grid-cols-2 gap-x-6 gap-y-1.5 text-soft">
              {m.controls.map((c) => <li key={c}>{c}</li>)}
            </ul>
            <div className="mt-10">
              <FloorPlan highlight={areas.map((a) => a.id)} label={home.operations.planLabel} names={zones} />
            </div>
            <p className="mt-4 text-[0.95rem] text-soft">
              {t.areas}:{" "}
              {areas.map((a, i) => (
                <span key={a.id}>
                  {i > 0 && ", "}
                  <Link href={`/erp?area=${getZone(a.id).slug}`} className="link">{zones[a.id].name}</Link>
                </span>
              ))}
            </p>
          </div>
          <div>
            <h2 className="title !text-[clamp(2rem,3.4vw,3.1rem)]">{t.connections}</h2>
            <ul className="mt-8">
              {m.connections.map((c) => (
                <li key={c.module} className="border-t border-edge last:border-b">
                  <Link href={`/solutions/${c.module}`} className="group block py-5">
                    <h3 className="subtitle transition-colors group-hover:text-accent">{name(c.module)}</h3>
                    <p className="mt-1.5 text-soft">{c.text}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <ConsultBand title={t.ctaTitle} text={t.ctaText} />
    </>
  );
}
