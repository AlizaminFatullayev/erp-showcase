import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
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
      <body>{children}</body>
    </html>
  );
}
