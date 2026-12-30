import { absoluteUrl } from "@/lib/utils/paths";
import type { MetadataRoute } from "next";
import { getContent } from "@/content";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const { modules, industries, guides } = getContent();
  const paths = [
    "/", "/solutions", "/industries", "/technology", "/resources", "/company", "/contact", "/demo",
    ...modules.map((m) => `/solutions/${m.slug}`),
    ...industries.map((i) => `/industries/${i.slug}`),
    ...guides.map((g) => `/resources/${g.slug}`),
  ];
  return paths.map((p) => ({ url: absoluteUrl(p) }));
}
