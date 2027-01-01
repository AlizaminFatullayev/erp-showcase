import type { Metadata } from "next";
import { platform } from "@/content/en/platform";
import { site } from "@/content/site";
import { victusWorks } from "@/data/facilities/victus-works";
import { Platform } from "@/features/facility/ui/platform";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = {
  ...pageMetadata({ title: platform.seo.title, description: platform.seo.description, path: "/" }),
  title: { absolute: `${platform.seo.title} | ${site.name}` },
};

export default function HomePage() {
  return <Platform facility={victusWorks} />;
}
