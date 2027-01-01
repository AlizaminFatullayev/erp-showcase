import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";
import { ConsultBand } from "@/components/sections/consult-band";
import { IndustryGrid } from "@/components/sections/home-sections";
import { getContent } from "@/content";
import { pageMetadata } from "@/lib/seo/metadata";

const { industries, pages, ui } = getContent();
export const metadata: Metadata = pageMetadata({ ...pages.industries.seo, path: "/industries" });

export default function IndustriesPage() {
  return (
    <>
      <PageIntro title={pages.industries.title} text={pages.industries.text} trail={[{ name: ui.nav.industries, path: "/industries" }]} />
      <div className="wrap pb-24 lg:pb-36">
        <IndustryGrid industries={industries} wide />
      </div>
      <ConsultBand title={pages.industries.ctaTitle} text={pages.module.ctaText} />
    </>
  );
}
