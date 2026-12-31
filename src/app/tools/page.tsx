import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageIntro } from "@/components/layout/page-intro";
import { ConsultBand } from "@/components/sections/consult-band";
import { getContent } from "@/content";
import { pageMetadata } from "@/lib/seo/metadata";
import { asset } from "@/lib/utils/paths";

const { machines, tools, ui } = getContent();
export const metadata: Metadata = pageMetadata({ ...tools.seo, path: "/tools" });

type Machine = (typeof machines)[number];

function Card({ machine: m, big = false }: { machine: Machine; big?: boolean }) {
  const sizes = big ? "(min-width: 64rem) 60vw, 92vw" : "(min-width: 64rem) 29vw, (min-width: 40rem) 45vw, 92vw";
  return (
    <Link href={`/tools/${m.slug}`} className="group block h-full overflow-hidden rounded-2xl bg-ground transition-colors hover:bg-raised">
      <span className="relative block aspect-[3/2] overflow-hidden bg-black">
        <Image src={asset(`/images/machines/${m.slug}-closed.webp`)} alt="" fill priority={big} sizes={sizes} className="object-cover" />
        {/* the covers dissolve along the scan line on hover and focus */}
        <Image src={asset(`/images/machines/${m.slug}-inside.webp`)} alt="" fill priority={big} sizes={sizes} className="unveil object-cover" />
      </span>
      <span className="block p-5 lg:p-6">
        <h3 className="subtitle !text-[1.3rem]">{m.name}</h3>
        <span className="mt-2 block text-[0.97rem] text-soft">{m.summary}</span>
      </span>
    </Link>
  );
}

export default function ToolsPage() {
  const families = (Object.keys(tools.families) as Machine["family"][]).map((id) => ({ id, ...tools.families[id], items: machines.filter((m) => m.family === id) }));
  return (
    <>
      <PageIntro title={tools.title} text={tools.text} trail={[{ name: ui.nav.tools, path: "/tools" }]} />
      <nav aria-label={tools.viewer.all} className="wrap">
        <ul className="flex flex-wrap gap-2">
          {families.map((f) => (
            <li key={f.id}>
              <a href={`#${f.id}`} className="btn btn-small btn-secondary">
                {f.name} <span className="text-soft tabular-nums">{f.items.length}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="wrap pb-24 lg:pb-32">
        {families.map((f, n) => (
          <section key={f.id} id={f.id} aria-labelledby={`${f.id}-title`} className="scroll-mt-20 pt-16 lg:pt-24">
            <h2 id={`${f.id}-title`} className="title !text-[clamp(1.9rem,3.2vw,2.9rem)]">{f.name}</h2>
            <p className="mt-2 text-[1.1rem] text-soft">{f.text}</p>
            <ul className={`mt-8 grid gap-5 sm:grid-cols-2 ${f.items.length === 3 ? "lg:grid-cols-3" : ""}`}>
              {f.items.map((m, i) => <li key={m.slug}><Card machine={m} big={n === 0 && i < 2} /></li>)}
            </ul>
          </section>
        ))}
        <p className="note mt-10 max-w-[72ch]">{tools.concept}</p>
      </div>
      <ConsultBand title={tools.page.ctaTitle} text={tools.page.ctaText} />
    </>
  );
}
