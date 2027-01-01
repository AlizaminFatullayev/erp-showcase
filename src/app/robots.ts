import { absoluteUrl } from "@/lib/utils/paths";
import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/studio", "/editor"] }, sitemap: absoluteUrl("/sitemap.xml") };
}
