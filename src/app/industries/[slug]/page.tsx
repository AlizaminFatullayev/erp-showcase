import { asset } from "@/lib/utils/paths";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageIntro } from "@/components/layout/page-intro";
import { ConsultBand } from "@/components/sections/consult-band";
import { getContent } from "@/content";
import { JsonLd, serviceLd } from "@/lib/seo/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";

const { industries, modules, pages, ui } = getContent();
const t = pages.industries;

export const dynamicParams = false;
export const generateStaticParams = () => industries.map((i) => ({ slug: i.slug }));

export async function generateMetadata({ params }: PageProps<"/industries/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const i = industries.find((x) => x.slug === slug);
  return i ? pageMetadata({ title: i.seoTitle, description: i.seoDescription, path: `/industries/${slug}` }) : {};
}

export default async function IndustryPage({ params }: PageProps<"/industries/[slug]">) {
  const { slug } = await params;
  const i = industries.find((x) => x.slug === slug);
  if (!i) notFound();
  return (
    <>
      <JsonLd data={serviceLd(i.seoTitle, i.seoDescription, `/industries/${i.slug}`)} />
      <PageIntro title={i.headline} text={i.intro} trail={[{ name: ui.nav.industries, path: "/industries" }, { name: i.name, path: `/industries/${i.slug}` }]}>
        <Link href="/contact" className="btn btn-primary mt-8">{ui.nav.consult}</Link>
      </PageIntro>
      <div className="relative h-[56vw] max-h-[46rem] min-h-[18rem] bg-raised">
        <Image src={asset(`/images/industries/${i.slug}.webp`)} alt={i.imageAlt} fill preload sizes="100vw" className="object-cover" />
      </div>

      <section aria-labelledby="flow-title" className="border-b border-edge bg-ground">
        <div className="wrap py-10">
          <h2 id="flow-title" className="text-[0.95rem] text-soft">{t.flow}</h2>
          <ol className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
            {i.flow.map((f, n) => (
              <li key={f} className="flex items-center gap-3 text-[1.1rem] font-semibold [font-stretch:88%]">
                {n > 0 && (
                  <svg viewBox="0 0 24 10" className="h-2.5 w-6 text-accent" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                    <path d="M0 5h22M18 1l4 4-4 4" />
                  </svg>
                )}
                {f}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="challenges-title" className="wrap py-20 lg:py-28">
        <h2 id="challenges-title" className="title !text-[clamp(2rem,3.4vw,3.1rem)]">{t.challenges}</h2>
        <ul className="mt-10 grid gap-x-12 gap-y-10 md:grid-cols-2">
          {i.challenges.map((c) => (
            <li key={c.title} className="border-t border-edge pt-5">
              <h3 className="subtitle">{c.title}</h3>
              <p className="mt-2 max-w-[52ch] text-soft">{c.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t border-edge py-20 lg:py-28">
        <div className="wrap grid gap-x-16 gap-y-14 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <h2 className="title !text-[clamp(2rem,3.4vw,3.1rem)]">{t.modules}</h2>
            <ul className="mt-8">
              {i.modules.map((m) => (
                <li key={m.module} className="border-t border-edge last:border-b">
                  <Link href={`/solutions/${m.module}`} className="group block py-5">
                    <h3 className="subtitle transition-colors group-hover:text-accent">{modules.find((x) => x.slug === m.module)!.name}</h3>
                    <p className="mt-1.5 text-soft">{m.why}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <aside aria-labelledby="example-title" className="self-start border-l-2 border-accent pl-7 lg:mt-24">
            <p className="text-[0.95rem] text-soft">{t.example}</p>
            <h2 id="example-title" className="subtitle mt-2">{i.example.title}</h2>
            <p className="mt-4 text-[1.1rem] leading-relaxed">{i.example.text}</p>
            <p className="note mt-4">{t.exampleNote}</p>
          </aside>
        </div>
      </section>

      <nav aria-labelledby="others-title" className="wrap pb-20">
        <h2 id="others-title" className="text-[0.95rem] text-soft">{t.others}</h2>
        <ul className="mt-3 flex flex-wrap gap-x-7 gap-y-1">
          {industries.filter((x) => x.slug !== i.slug).map((x) => (
            <li key={x.slug}><Link href={`/industries/${x.slug}`} className="link inline-block py-1.5">{x.name}</Link></li>
          ))}
        </ul>
      </nav>
      <ConsultBand title={t.ctaTitle} text={pages.module.ctaText} />
    </>
  );
}
