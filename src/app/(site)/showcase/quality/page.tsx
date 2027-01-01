import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/layout/page-intro";
import { getContent } from "@/content";
import { CapabilityChart } from "@/features/showcase/components/capability-chart";
import { DemoBadge } from "@/features/showcase/components/demo-badge";
import { ShowcaseCta } from "@/features/showcase/components/showcase-cta";
import { provider } from "@/features/showcase/data/provider";
import { capability, histogram } from "@/features/showcase/lib/capability";
import { date, fill } from "@/features/showcase/lib/format";
import { pageMetadata } from "@/lib/seo/metadata";

const { showcase } = getContent();
const t = showcase.quality;

export const metadata: Metadata = pageMetadata({ ...t.seo, path: "/showcase/quality" });

const th = "py-3 pr-6 font-normal whitespace-nowrap";
const head = "border-y border-edge text-[0.95rem] text-soft";
const scroller = { className: "scrollbar-thin mt-8 overflow-x-auto", tabIndex: 0, role: "region" } as const;

export default async function QualityPage() {
  const [facility, q, machines] = await Promise.all([provider.facility(), provider.quality(), provider.machines()]);
  const fai = q.firstArticle;
  const c = q.capability;
  const r = capability(c.samples, c.lower, c.upper);
  const machine = machines.find((m) => m.id === fai.machineId)!;
  const demo = <DemoBadge label={showcase.source[q.source]} />;
  const title = (id: string, text: string) => <h2 id={id} className="title !text-[clamp(2rem,3.4vw,3.1rem)]">{text}</h2>;

  return (
    <>
      <PageIntro title={t.title} text={t.lead} trail={[{ name: showcase.nav, path: "/showcase" }, { name: showcase.home.qualityTitle, path: "/showcase/quality" }]}>
        <p className="mt-6 flex max-w-[78ch] flex-wrap items-baseline gap-x-3 gap-y-2 text-[0.97rem] text-soft">{demo}<span>{showcase.demoNote}</span></p>
      </PageIntro>

      <section aria-labelledby="fai-title" className="wrap pb-20 lg:pb-28">
        {title("fai-title", t.fai)}
        <p className="lead mt-4">{t.faiText}</p>
        <dl className="mt-8 flex flex-wrap items-end gap-x-12 gap-y-4">
          {[[t.document, fai.report], [t.part, fai.part], [t.revision, fai.revision], [t.order, fai.workOrder], [t.inspected, date(fai.inspectedAt)]].map(([k, v]) => (
            <div key={k}><dt className="text-[0.95rem] text-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>
          ))}
          <div><dt className="text-[0.95rem] text-soft">{t.machine}</dt><dd><Link href={`/showcase/machine/${machine.id}`} className="link font-semibold">{machine.displayName}</Link></dd></div>
        </dl>
        <p className="mt-4">{demo}</p>
        <div {...scroller} aria-label={t.fai}>
          <table className="w-full min-w-[60rem] border-collapse text-left tabular-nums">
            <thead className={head}>
              <tr>{["", t.characteristic, t.limits, t.measured, t.position, t.device, t.result].map((h, i) => <th key={i} scope="col" className={th}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {fai.rows.map((x) => {
                const pass = x.measured >= x.lower && x.measured <= x.upper;
                const share = Math.min(1, Math.max(0, (x.measured - x.lower) / (x.upper - x.lower)));
                return (
                  <tr key={x.no} className="border-b border-edge">
                    <td className="py-3.5 pr-4 text-soft">{x.no}</td>
                    <th scope="row" className="pr-6 font-semibold">{x.characteristic}</th>
                    <td className="pr-6 whitespace-nowrap">{x.lower} {t.between} {x.upper}</td>
                    <td className="pr-6 whitespace-nowrap">{x.measured} {x.unit}</td>
                    <td className="pr-6"><span aria-hidden className="relative block h-4 w-40 border-x-2 border-amber"><span className="absolute inset-x-0 top-1/2 border-t border-edge-strong" /><span className="absolute top-0 h-4 w-[3px] -translate-x-1/2 bg-accent" style={{ left: `${share * 100}%` }} /></span></td>
                    <td className="pr-6">{x.instrument}</td>
                    <td className={pass ? "text-text" : "font-semibold text-fault"}>{pass ? t.pass : t.fail}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="cap-title" className="border-t border-edge bg-ground">
        <div className="wrap grid gap-x-16 gap-y-12 py-20 lg:grid-cols-[1fr_1.5fr] lg:py-28">
          <div>
            {title("cap-title", t.capability)}
            <p className="mt-4 max-w-[48ch] text-soft">{t.capabilityText}</p>
            <p className="mt-5 flex flex-wrap items-center gap-3 font-semibold">{c.characteristic}, {c.workOrder} {demo}</p>
            <dl className="mt-6 border-t border-edge tabular-nums">
              {[["Cpk", r.cpk.toFixed(2)], ["Cp", r.cp.toFixed(2)], [t.mean, `${r.mean.toFixed(4)} ${c.unit}`], [t.spread, `${r.sd.toFixed(4)} ${c.unit}`], [t.parts, String(c.samples.length)]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-edge py-2.5"><dt className="text-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>
              ))}
            </dl>
            <p className="note mt-4 max-w-[52ch]">{t.cpNote}</p>
          </div>
          <div className="min-w-0">
            <CapabilityChart bars={histogram(c.samples, c.lower, c.upper, 21)} mean={(r.mean - c.lower) / (c.upper - c.lower)} label={fill(t.chartLabel, { what: c.characteristic.toLowerCase() })} unit={c.unit} text={t} />
            <details className="mt-8 border-t border-edge">
              <summary className="min-h-11 py-3 font-semibold hover:text-accent">{t.data}</summary>
              <ol className="grid grid-cols-3 gap-x-6 gap-y-1 pt-2 text-[0.95rem] text-soft tabular-nums sm:grid-cols-5">
                {c.samples.map((v, i) => <li key={i}>{v.toFixed(4)}</li>)}
              </ol>
            </details>
          </div>
        </div>
      </section>

      <section aria-labelledby="eq-title" className="wrap py-20 lg:py-28">
        {title("eq-title", t.equipment)}
        <p className="mt-5">{demo}</p>
        <div {...scroller} aria-label={t.equipment}>
          <table className="w-full min-w-[56rem] border-collapse text-left tabular-nums">
            <thead className={head}><tr>{[t.device, t.measures, t.range, t.uncertainty, t.calibrated, t.due].map((h) => <th key={h} scope="col" className={th}>{h}</th>)}</tr></thead>
            <tbody>
              {q.equipment.map((e) => (
                <tr key={e.id} className="border-b border-edge">
                  <th scope="row" className="py-3.5 pr-6 font-semibold">{e.name}<span className="block text-[0.92rem] font-normal text-soft">{e.id}</span></th>
                  <td className="pr-6">{e.measures}</td><td className="pr-6">{e.range}</td><td className="pr-6">{e.uncertainty}</td>
                  <td className="pr-6 whitespace-nowrap">{date(e.calibratedAt)}</td><td className="whitespace-nowrap">{date(e.dueAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="cert-title" className="border-t border-edge">
        <div className="wrap py-20 lg:py-28">
          {title("cert-title", t.certificates)}
          <p className="lead mt-4">{t.certificateText}</p>
          <div {...scroller} aria-label={t.certificates}>
            <table className="w-full min-w-[44rem] border-collapse text-left">
              <thead className={head}><tr>{[t.standard, t.scope, t.valid, t.document].map((h) => <th key={h} scope="col" className={th}>{h}</th>)}</tr></thead>
              <tbody>
                {facility.certifications.map((x) => (
                  <tr key={x.standard} className="border-b border-edge">
                    <th scope="row" className="py-4 pr-6 font-semibold">{x.standard}</th>
                    <td className="pr-6">{x.scope}</td>
                    <td className="pr-6 whitespace-nowrap">{date(x.validUntil)}</td>
                    <td>{x.isDemo ? <span className="text-amber">{t.noDocument}</span> : x.pdfUrl && <a href={x.pdfUrl} className="link">PDF</a>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      <ShowcaseCta />
    </>
  );
}
