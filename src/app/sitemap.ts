import { absoluteUrl } from "@/lib/utils/paths";
import type { MetadataRoute } from "next";
import { getContent } from "@/content";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const { modules, industries, guides, machines } = getContent();
  const paths = [
    "/", "/solutions", "/industries", "/tools", "/technology", "/resources", "/company", "/contact", "/demo",
    ...modules.map((m) => `/solutions/${m.slug}`),
    ...industries.map((i) => `/industries/${i.slug}`),
    ...machines.map((m) => `/tools/${m.slug}`),
    ...guides.map((g) => `/resources/${g.slug}`),
  ];
  return paths.map((p) => ({ url: absoluteUrl(p) }));
}
