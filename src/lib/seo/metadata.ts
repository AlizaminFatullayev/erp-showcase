import { absoluteUrl } from "@/lib/utils/paths";
import type { Metadata } from "next";
import { site } from "@/content/site";

/** Page metadata with canonical and Open Graph fields filled in consistently. */
export function pageMetadata({ title, description, path, index = true }: { title: string; description: string; path: string; index?: boolean }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: absoluteUrl(path) },
    openGraph: { title, description, images: [{ url: absoluteUrl("/images/og.jpg"), width: 1200, height: 630 }], url: absoluteUrl(path), siteName: site.name, type: "website", locale: "en" },
    twitter: { card: "summary_large_image", title, description, images: [absoluteUrl("/images/og.jpg")] },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}
