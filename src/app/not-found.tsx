import Link from "next/link";
import { getContent } from "@/content";

const t = getContent().pages.notFound;
export const metadata = { title: t.title };

export default function NotFound() {
  return (
    <div className="wrap flex min-h-[80svh] flex-col justify-center py-32">
      <h1 className="title max-w-[14ch]">{t.title}</h1>
      <p className="lead mt-6">{t.text}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/" className="btn btn-primary">{t.home}</Link>
        <Link href="/solutions" className="btn btn-secondary">{t.solutions}</Link>
      </div>
    </div>
  );
}
