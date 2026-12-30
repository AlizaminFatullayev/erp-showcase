import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/layout/page-intro";
import { getContent } from "@/content";
import { pageMetadata } from "@/lib/seo/metadata";

const { guides, pages, ui } = getContent();
const t = pages.resources;
export const metadata: Metadata = pageMetadata({ ...t.seo, path: "/resources" });

export default function ResourcesPage() {
  return (
    <>
      <PageIntro title={t.title} text={t.text} trail={[{ name: ui.nav.resources, path: "/resources" }]} />
      <ul className="wrap pb-28 lg:pb-40">
        {guides.map((g) => (
          <li key={g.slug} className="border-t border-edge last:border-b">
            <Link href={`/resources/${g.slug}`} className="group grid gap-x-12 gap-y-2 py-8 lg:grid-cols-[1.3fr_1fr] lg:py-10">
              <h2 className="title !text-[clamp(1.6rem,2.8vw,2.6rem)] transition-colors group-hover:text-accent">{g.title}</h2>
              <p className="max-w-[46ch] text-soft">{g.summary}</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
