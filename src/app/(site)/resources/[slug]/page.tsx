import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageIntro } from "@/components/layout/page-intro";
import { ConsultBand } from "@/components/sections/consult-band";
import { getContent } from "@/content";
import { articleLd, JsonLd } from "@/lib/seo/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";

const { guides, modules, pages, ui } = getContent();
const t = pages.resources;

export const dynamicParams = false;
export const generateStaticParams = () => guides.map((g) => ({ slug: g.slug }));

export async function generateMetadata({ params }: PageProps<"/resources/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const g = guides.find((x) => x.slug === slug);
  return g ? pageMetadata({ title: g.seoTitle, description: g.seoDescription, path: `/resources/${slug}` }) : {};
}

export default async function GuidePage({ params }: PageProps<"/resources/[slug]">) {
  const { slug } = await params;
  const g = guides.find((x) => x.slug === slug);
  if (!g) notFound();
  return (
    <>
      <JsonLd data={articleLd(g.title, g.seoDescription, `/resources/${g.slug}`)} />
      <article>
        <PageIntro title={g.title} text={g.summary} trail={[{ name: ui.nav.resources, path: "/resources" }, { name: g.title, path: `/resources/${g.slug}` }]} />
        <div className="wrap grid gap-x-16 gap-y-14 pb-24 lg:grid-cols-[minmax(0,42rem)_1fr] lg:pb-32">
          <div className="space-y-12">
            {g.sections.map((s) => (
              <section key={s.heading}>
                <h2 className="subtitle">{s.heading}</h2>
                {s.paragraphs.map((p) => <p key={p} className="mt-4 text-[1.1rem] leading-[1.7] text-text/85">{p}</p>)}
                {s.list && (
                  <ul className="mt-5 space-y-2.5">
                    {s.list.map((l) => (
                      <li key={l} className="flex gap-3.5 text-[1.05rem]">
                        <span aria-hidden className="mt-[0.78em] h-px w-4 shrink-0 bg-accent" />
                        {l}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
          <aside className="space-y-10 self-start lg:sticky lg:top-28 lg:justify-self-end lg:w-72">
            <div>
              <h2 className="text-[0.95rem] text-soft">{t.useful}</h2>
              <ul className="mt-2">
                {g.modules.map((m) => (
                  <li key={m}><Link href={`/solutions/${m}`} className="link inline-block py-1.5">{modules.find((x) => x.slug === m)!.name}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-[0.95rem] text-soft">{t.more}</h2>
              <ul className="mt-2">
                {guides.filter((x) => x.slug !== g.slug).map((x) => (
                  <li key={x.slug}><Link href={`/resources/${x.slug}`} className="link inline-block py-1.5 leading-snug">{x.title}</Link></li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </article>
      <ConsultBand title={pages.module.ctaTitle} text={pages.module.ctaText} />
    </>
  );
}
