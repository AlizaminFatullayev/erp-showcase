import { Fragment } from "react";
import { getContent, type Content } from "@/content";
import { site } from "@/content/site";
import { PageIntro } from "./page-intro";

type Legal = Content["pages"]["legal"]["privacy"];

/** Fills in company facts and keeps anything still in [brackets] visibly marked. */
function Marked({ text }: { text: string }) {
  const filled = text.replace(/\{(\w+)\}/g, (_, k: "legalName" | "address" | "email") => site[k]);
  return filled.split(/(\[[^\]]+\])/).map((s, i) => (s.startsWith("[") ? <span key={i} className="placeholder">{s}</span> : <Fragment key={i}>{s}</Fragment>));
}

export function LegalPage({ doc, path }: { doc: Legal; path: string }) {
  return (
    <>
      <PageIntro title={doc.title} trail={[{ name: doc.title, path }]}>
        <p className="mt-6 max-w-[60ch] text-amber">{getContent().pages.legal.draft}</p>
      </PageIntro>
      <div className="wrap space-y-10 pb-28">
        {doc.sections.map((s) => (
          <section key={s.heading} className="max-w-[44rem]">
            <h2 className="subtitle">{s.heading}</h2>
            <p className="mt-3 text-text/85"><Marked text={s.text} /></p>
          </section>
        ))}
      </div>
    </>
  );
}
