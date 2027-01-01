import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";
import { getContent } from "@/content";
import { DemoBadge } from "@/features/showcase/components/demo-badge";
import { ShowcaseCta } from "@/features/showcase/components/showcase-cta";
import { StockFinder } from "@/features/showcase/components/stock-finder";
import { provider } from "@/features/showcase/data/provider";
import { date } from "@/features/showcase/lib/format";
import { rackRow } from "@/features/showcase/lib/rows";
import { pageMetadata } from "@/lib/seo/metadata";

const { showcase } = getContent();
const t = showcase.warehouse;

export const metadata: Metadata = pageMetadata({ ...t.seo, path: "/showcase/warehouse" });

export default async function WarehousePage() {
  const [racks, counts] = await Promise.all([provider.racks(), provider.counts()]);
  const exact = counts.filter((c) => c.system === c.counted).length;
  return (
    <>
      <PageIntro title={t.title} text={t.lead} trail={[{ name: showcase.nav, path: "/showcase" }, { name: showcase.home.warehouseTitle, path: "/showcase/warehouse" }]}>
        <p className="mt-6 flex max-w-[78ch] flex-wrap items-baseline gap-x-3 gap-y-2 text-[0.97rem] text-soft"><DemoBadge label={showcase.demoBadge} /><span>{showcase.demoNote}</span></p>
      </PageIntro>
      <section aria-labelledby="racks-title" className="wrap pb-20 lg:pb-28">
        <h2 id="racks-title" className="sr-only">{t.location}</h2>
        <StockFinder racks={racks.map(rackRow)} text={t} cell={showcase.inspector} />
      </section>
      <section aria-labelledby="log-title" className="border-t border-edge bg-ground">
        <div className="wrap py-20 lg:py-28">
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
            <div>
              <h2 id="log-title" className="title !text-[clamp(2rem,3.4vw,3.1rem)]">{t.log}</h2>
              <p className="lead mt-4">{t.logText}</p>
            </div>
            <dl className="lg:text-right">
              <dt className="flex items-center gap-3 text-[0.95rem] text-soft">{t.accuracy} <DemoBadge label={showcase.demoBadge} /></dt>
              <dd className="subtitle mt-1 tabular-nums">{exact} / {counts.length}</dd>
            </dl>
          </div>
          <div className="scrollbar-thin mt-8 relative overflow-x-auto" tabIndex={0} role="region" aria-label={t.log}>
            <table className="w-full min-w-[56rem] border-collapse text-left tabular-nums">
              <thead className="border-y border-edge text-[0.95rem] text-soft">
                <tr>{[t.date, t.location, t.item, t.system, t.actual, t.difference, t.note].map((h) => <th key={h} scope="col" className="py-3 pr-6 font-normal">{h}</th>)}</tr>
              </thead>
              <tbody>
                {counts.map((c) => {
                  const d = c.counted - c.system;
                  return (
                    <tr key={c.id} className="border-b border-edge">
                      <td className="py-3 pr-6 whitespace-nowrap">{date(c.date)}</td>
                      <th scope="row" className="pr-6 font-semibold whitespace-nowrap">{c.location}</th>
                      <td className="pr-6">{c.itemCode}</td>
                      <td className="pr-6">{c.system} {c.uom}</td>
                      <td className="pr-6">{c.counted} {c.uom}</td>
                      <td className={`pr-6 ${d ? "font-semibold text-amber" : "text-soft"}`}>{d ? `${d > 0 ? "+" : "−"}${Math.abs(d)}` : t.noDifference}</td>
                      <td>{c.note}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      <ShowcaseCta />
    </>
  );
}
