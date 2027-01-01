import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";
import { getContent } from "@/content";
import { pageMetadata } from "@/lib/seo/metadata";
import licences from "../../../../assets/licenses.json";

const t = getContent().showcase.credits;

export const metadata: Metadata = pageMetadata({ ...t.seo, path: "/credits" });

/** Every outside asset has an entry in assets/licenses.json before it is used. */
export default function CreditsPage() {
  return (
    <>
      <PageIntro title={t.title} text={t.lead} trail={[{ name: t.link, path: "/credits" }]} />
      <div className="wrap relative overflow-x-auto pb-28">
        <table className="w-full min-w-[44rem] border-collapse text-left">
          <thead className="border-y border-edge text-[0.95rem] text-soft">
            <tr>{[t.asset, t.origin, t.licence].map((h) => <th key={h} scope="col" className="py-3 pr-6 font-normal">{h}</th>)}</tr>
          </thead>
          <tbody>
            {licences.map((l) => (
              <tr key={l.asset} className="border-b border-edge">
                <th scope="row" className="py-4 pr-6 font-semibold">{l.url ? <a href={l.url} rel="noreferrer" className="link">{l.asset}</a> : l.asset}</th>
                <td className="pr-6 text-soft">{l.origin}</td>
                <td>{l.licence}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
