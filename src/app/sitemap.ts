import type { MetadataRoute } from "next";
import { getContent } from "@/content";
import { site } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const { modules, industries, guides } = getContent();
  const paths = [
    "/", "/solutions", "/industries", "/technology", "/resources", "/company", "/contact", "/demo",
    ...modules.map((m) => `/solutions/${m.slug}`),
    ...industries.map((i) => `/industries/${i.slug}`),
    ...guides.map((g) => `/resources/${g.slug}`),
  ];
  return paths.map((p) => ({ url: new URL(p, site.url).toString() }));
}
