import { absoluteUrl } from "@/lib/utils/paths";
import type { MetadataRoute } from "next";
import { getContent } from "@/content";
import { provider } from "@/features/showcase/data/provider";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { modules, industries, guides, machines } = getContent();
  const paths = [
    "/", "/erp", "/solutions", "/industries", "/tools", "/technology", "/resources", "/company", "/contact", "/demo", "/showcase", "/showcase/quality", "/showcase/warehouse", "/credits",
    ...(await provider.machines()).map((m) => `/showcase/machine/${m.id}`),
    ...modules.map((m) => `/solutions/${m.slug}`),
    ...industries.map((i) => `/industries/${i.slug}`),
    ...machines.map((m) => `/tools/${m.slug}`),
    ...guides.map((g) => `/resources/${g.slug}`),
  ];
  return paths.map((p) => ({ url: absoluteUrl(p) }));
}
