import type { ReactNode } from "react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SmoothScroll } from "@/components/layout/smooth-scroll";
import { getContent } from "@/content";

const content = getContent();

/** Reading pages: documentation, machine pages and company information around the facility. */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a href="#main" data-behind-inspection className="btn btn-primary fixed top-3 left-3 z-[80] -translate-y-24 focus:translate-y-0">
        {content.ui.skip}
      </a>
      <SiteHeader text={content.ui.nav} />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <SiteFooter content={content} />
      <SmoothScroll />
    </>
  );
}
