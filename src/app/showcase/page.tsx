import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/layout/page-intro";
import { getContent } from "@/content";
import { DemoBadge } from "@/features/showcase/components/demo-badge";
import { MachineList } from "@/features/showcase/components/machine-list";
import { PlantExplorer } from "@/features/showcase/components/plant-explorer";
import { ShowcaseCta } from "@/features/showcase/components/showcase-cta";
import { provider } from "@/features/showcase/data/provider";
import { date, number } from "@/features/showcase/lib/format";
import { machineRow, rackRow } from "@/features/showcase/lib/rows";
import { pageMetadata } from "@/lib/seo/metadata";

const { showcase: t } = getContent();

export const metadata: Metadata = pageMetadata({ ...t.home.seo, path: "/showcase" });

export default async function ShowcasePage() {
  const [facility, machines, racks] = await Promise.all([provider.facility(), provider.machines(), provider.racks()]);
  const rows = machines.map(machineRow);
  const facts = [
    [t.home.facts.area, `${number(facility.areaM2)} m²`],
    [t.home.facts.machines, String(machines.length)],
    [t.home.facts.locations, String(racks.reduce((n, r) => n + r.locations.length, 0))],
    [t.home.facts.certificates, `${facility.certifications.map((c) => c.standard).join(", ")} (${t.home.sample})`],
  ];
  return (
    <>
      <PageIntro title={facility.name} text={t.home.lead} trail={[{ name: t.nav, path: "/showcase" }]}>
        <p className="mt-6 flex max-w-[78ch] flex-wrap items-baseline gap-x-3 gap-y-2 text-[0.97rem] text-soft">
          <DemoBadge label={t.source[facility.source]} />
          <span>{t.demoNote}</span>
        </p>
        <dl className="mt-10 grid grid-cols-2 gap-x-8 gap-y-6 border-t border-edge pt-6 lg:grid-cols-[auto_auto_auto_1fr] lg:gap-x-16">
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt className="text-[0.95rem] text-soft">{k}</dt>
              <dd className="subtitle mt-1 tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </PageIntro>

      <section id="plant" aria-label={t.home.planTitle}>
        <PlantExplorer
          facility={facility}
          machines={rows}
          racks={racks.map(rackRow)}
          text={{ inspector: t.inspector, plan: t.plan, tour: t.tour, types: t.types, states: t.states, spec: t.machine.spec, demo: t.demoBadge }}
        />
      </section>

      <section aria-labelledby="machines-title" className="wrap py-20 lg:py-28">
        <h2 id="machines-title" className="title">{t.home.listTitle}</h2>
        <p className="lead mt-5 mb-10">{t.home.listText}</p>
        <MachineList machines={rows} text={t.list} types={t.types} />
        <p className="note mt-6 max-w-[72ch]">{t.source[facility.source]}. {t.updated} {date(facility.updatedAt)}. {t.conceptNote}</p>
      </section>

      <section aria-labelledby="evidence-title" className="border-t border-edge">
        <div className="wrap py-20 lg:py-28">
          <h2 id="evidence-title" className="title">{t.home.evidenceTitle}</h2>
          <div className="mt-10 grid gap-x-16 gap-y-12 lg:grid-cols-2">
            {[
              { href: "/showcase/quality", title: t.home.qualityTitle, text: t.home.qualityText, link: t.home.qualityLink },
              { href: "/showcase/warehouse", title: t.home.warehouseTitle, text: t.home.warehouseText, link: t.home.warehouseLink },
            ].map((b) => (
              <div key={b.href} className="border-t-2 border-accent pt-6">
                <h3 className="subtitle">{b.title}</h3>
                <p className="mt-3 max-w-[52ch] text-soft">{b.text}</p>
                <Link href={b.href} className="btn btn-secondary mt-6">{b.link}</Link>
              </div>
            ))}
          </div>
        </div>
      </section>
      <ShowcaseCta />
    </>
  );
}
