import { absoluteUrl } from "@/lib/utils/paths";
import { site } from "@/content/site";

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

const abs = absoluteUrl;

export const breadcrumbLd = (trail: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: trail.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, item: abs(t.path) })),
});

/** Only confirmed facts: contact details are added once site.ts has real ones. */
export const organizationLd = () => ({
  "@context": "https://schema.org",
  "@type": "Organization",
  name: site.name,
  url: abs("/"),
  areaServed: ["AZ", "International"],
});

export const serviceLd = (name: string, description: string, path: string) => ({
  "@context": "https://schema.org",
  "@type": "Service",
  name,
  description,
  url: abs(path),
  serviceType: "ERP implementation",
  provider: { "@type": "Organization", name: site.name, url: abs("/") },
});

export const articleLd = (headline: string, description: string, path: string) => ({
  "@context": "https://schema.org",
  "@type": "TechArticle",
  headline,
  description,
  url: abs(path),
  author: { "@type": "Organization", name: site.name },
});
