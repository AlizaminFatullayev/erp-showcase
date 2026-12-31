import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SmoothScroll } from "@/components/layout/smooth-scroll";
import { SiteHeader } from "@/components/layout/site-header";
import { defaultLocale, getContent } from "@/content";
import { readyForSearch, site } from "@/content/site";
import { inter, interExt } from "@/fonts";
import "@/styles/globals.css";

const content = getContent();

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${content.home.seo.title} | ${site.name}`, template: `%s | ${site.name}` },
  description: content.home.seo.description,
  applicationName: site.name,
  ...(readyForSearch ? {} : { robots: { index: false, follow: false } }),
};

export const viewport: Viewport = { themeColor: "#0b0b0c", colorScheme: "dark" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={defaultLocale} data-scroll-behavior="smooth" className={`${inter.variable} ${interExt.variable}`}>
      <body>
        <a href="#main" data-behind-inspection className="btn btn-primary fixed top-3 left-3 z-[80] -translate-y-24 focus:translate-y-0">
          {content.ui.skip}
        </a>
        <SiteHeader text={content.ui.nav} />
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <SiteFooter content={content} />
        <SmoothScroll />
      </body>
    </html>
  );
}
