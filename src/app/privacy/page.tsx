import { LegalPage } from "@/components/layout/legal-page";
import { getContent } from "@/content";
import { pageMetadata } from "@/lib/seo/metadata";

const doc = getContent().pages.legal.privacy;
// Kept out of search results until the final text replaces the draft.
export const metadata = pageMetadata({ title: doc.title, description: doc.description, path: "/privacy", index: false });

export default function Page() {
  return <LegalPage doc={doc} path="/privacy" />;
}
