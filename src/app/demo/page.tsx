import Link from "next/link";
import { DemoForm } from "@/components/forms/inquiry-form";
import { PageIntro } from "@/components/layout/page-intro";
import { getContent } from "@/content";
import { pageMetadata } from "@/lib/seo/metadata";

const { pages, ui, industries, modules } = getContent();
const t = pages.demo;
export const metadata = pageMetadata({ ...t.seo, path: "/demo" });

export default function Page() {
  return (
    <>
      <PageIntro title={t.title} text={t.text} trail={[{ name: t.title, path: "/demo" }]} />
      <div className="wrap grid gap-x-20 gap-y-14 pb-28 lg:grid-cols-[minmax(0,46rem)_1fr]">
        <DemoForm text={ui.form} industries={industries.map((i) => i.name)} modules={modules.map((m) => m.name)} />
        <aside className="self-start lg:sticky lg:top-28">
          <h2 className="subtitle">{pages.contact.nextTitle}</h2>
          <ol className="mt-5 space-y-4">
            {pages.contact.next.map((n, i) => (
              <li key={n} className="grid grid-cols-[2rem_1fr] text-soft">
                <span className="text-accent tabular-nums">{i + 1}</span>
                {n}
              </li>
            ))}
          </ol>
          <p className="mt-10 border-t border-edge pt-6">
            {t.consultPrompt}{" "}
            <Link href="/contact" className="link inline-block py-1">{t.consultLink}</Link>
          </p>
        </aside>
      </div>
    </>
  );
}
