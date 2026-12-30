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

export default function ToolsPage() {
  const [first, ...rest] = machines;
  const card = (m: (typeof machines)[number], big: boolean) => (
    <Link href={`/tools/${m.slug}`} className="group relative block overflow-hidden bg-black">
      <span className={`relative block ${big ? "aspect-[4/3] lg:aspect-[2.1/1]" : "aspect-[4/3]"}`}>
        <Image src={asset(`/images/machines/${m.slug}-closed.webp`)} alt="" fill priority={big} sizes={big ? "92rem" : "(min-width: 48rem) 46vw, 92vw"} className="object-cover" />
        {/* the covers dissolve along the scan line on hover and focus */}
        <Image src={asset(`/images/machines/${m.slug}-inside.webp`)} alt="" fill priority={big} sizes={big ? "92rem" : "(min-width: 48rem) 46vw, 92vw"} className="unveil object-cover" />
      </span>
      <span className="block p-5 lg:p-7">
        <h2 className={`${big ? "title !text-[clamp(1.9rem,3.2vw,3rem)]" : "subtitle"} transition-colors group-hover:text-accent`}>{m.name}</h2>
        <span className="mt-2 block max-w-[62ch] text-soft">{m.summary}</span>
      </span>
    </Link>
  );
  return (
    <>
      <PageIntro title={tools.title} text={tools.text} trail={[{ name: ui.nav.tools, path: "/tools" }]} />
      <div className="wrap pb-24 lg:pb-32">
        {card(first, true)}
        <ul className="mt-6 grid gap-6 md:grid-cols-2">
          {rest.map((m) => <li key={m.slug}>{card(m, false)}</li>)}
        </ul>
        <p className="note mt-8 max-w-[72ch]">{tools.concept}</p>
      </div>
      <ConsultBand title={tools.page.ctaTitle} text={tools.page.ctaText} />
    </>
  );
}
