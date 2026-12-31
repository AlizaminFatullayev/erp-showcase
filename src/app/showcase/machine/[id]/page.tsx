import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getContent } from "@/content";
import { DemoBadge } from "@/features/showcase/components/demo-badge";
import { MachineExplorer } from "@/features/showcase/components/machine-explorer";
import { ShowcaseCta } from "@/features/showcase/components/showcase-cta";
import { provider } from "@/features/showcase/data/provider";
import { date, fill, mm, number, tolerance, travel } from "@/features/showcase/lib/format";
import { breadcrumbLd, JsonLd } from "@/lib/seo/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";

const { showcase, ui } = getContent();
const t = showcase.machine;

export const dynamicParams = false;
export const generateStaticParams = async () => (await provider.machines()).map(({ id }) => ({ id }));

const find = async (id: string) => (await provider.machines()).find((m) => m.id === id);

export async function generateMetadata({ params }: PageProps<"/showcase/machine/[id]">): Promise<Metadata> {
  const { id } = await params;
  const m = await find(id);
  return m ? pageMetadata({ title: fill(t.seoTitle, { name: m.displayName }), description: fill(t.seoDescription, { name: m.displayName, summary: m.summary }), path: `/showcase/machine/${id}` }) : {};
}

export default async function MachinePage({ params }: PageProps<"/showcase/machine/[id]">) {
  const { id } = await params;
  const m = await find(id);
  if (!m) notFound();
  const machines = await provider.machines();
  const trail = [{ name: ui.breadcrumb.home, path: "/" }, { name: showcase.nav, path: "/showcase" }, { name: m.displayName, path: `/showcase/machine/${m.id}` }];
  const s = m.specs;
  const demo = showcase.demoBadge;
  const rows: [string, string | undefined][] = [
    [t.spec.type, showcase.types[m.type]],
    [m.type === "robot" ? t.spec.reach : m.type === "press" ? t.spec.stroke : t.spec.travel, `${travel(m)}${m.type === "vmc" ? " (X × Y × Z)" : m.type === "lathe" ? " (X × Z)" : ""}`],
    [t.spec.largest, mm(s.maxPartMm.x, s.maxPartMm.y, s.maxPartMm.z)],
    [t.spec.tolerance, tolerance(s.toleranceMm)],
    [t.spec.axes, String(s.axes)],
    [t.spec.rpm, s.spindleRpm ? `${number(s.spindleRpm)} rpm` : undefined],
    [t.spec.tools, s.toolCapacity ? String(s.toolCapacity) : undefined],
    [t.spec.force, s.forceKn ? `${number(s.forceKn)} kN` : undefined],
    [m.type === "robot" ? t.spec.payload : t.spec.load, s.tableLoadKg ? `${number(s.tableLoadKg)} kg` : undefined],
    [t.spec.materials, s.materials.join(", ")],
    [t.spec.control, s.control],
    [t.spec.workstation, m.erp?.workstation],
  ];

  return (
    <>
      <JsonLd data={breadcrumbLd(trail)} />
      <header className="wrap grid gap-x-16 gap-y-6 pt-24 pb-10 lg:grid-cols-[1.4fr_1fr] lg:items-end lg:pt-32">
        <div>
          <nav aria-label={ui.breadcrumb.label}>
            <ol className="flex flex-wrap items-center gap-x-2.5 text-[0.92rem] text-soft">
              {trail.slice(1).map((c, i) => (
                <li key={c.path} className="flex items-center gap-2.5">
                  {i > 0 && <span aria-hidden className="text-muted">/</span>}
                  {i ? <span aria-current="page" className="py-1">{c.name}</span> : <Link href={c.path} className="py-1 hover:text-text">{c.name}</Link>}
                </li>
              ))}
            </ol>
          </nav>
          <h1 className="title mt-4">{m.displayName}</h1>
          <p className="lead mt-4">{m.summary}</p>
        </div>
        <div className="lg:justify-self-end">
          {m.status && (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-2 lg:justify-end">
              <span className="font-semibold">{showcase.states[m.status.state]}{m.status.workOrder && `, ${m.status.workOrder}`}</span>
              <DemoBadge label={showcase.source[m.status.source]} />
              <span className="w-full text-[0.92rem] text-soft lg:text-right">{showcase.updated} {date(m.status.updatedAt)}</span>
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/contact" className="btn btn-primary">{showcase.cta.pack}</Link>
            <Link href="/demo" className="btn btn-secondary">{showcase.cta.video}</Link>
          </div>
        </div>
      </header>

      <MachineExplorer key={m.id} machine={m} text={t} plan={showcase.plan} demo={demo} />

      <section aria-labelledby="specs-title" className="wrap grid gap-x-16 gap-y-12 py-20 lg:grid-cols-2 lg:py-28">
        <div>
          <h2 id="specs-title" className="title !text-[clamp(2rem,3.4vw,3.1rem)]">{t.specs}</h2>
          <table className="mt-8 w-full border-collapse border-t border-edge text-left">
            <tbody>
              {rows.map(([k, v]) => v && (
                <tr key={k} className="border-b border-edge align-top">
                  <th scope="row" className="w-[44%] py-3 pr-4 font-normal text-soft">{k}</th>
                  <td className="py-3 font-semibold tabular-nums">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="note mt-4">{demo}. {showcase.conceptNote}</p>
        </div>
        <div>
          <h2 className="title !text-[clamp(2rem,3.4vw,3.1rem)]">{t.pointsTitle}</h2>
          <dl className="mt-8 border-t border-edge">
            {m.hotspots.map((h) => (
              <div key={h.id} className="border-b border-edge py-4">
                <dt className="font-semibold">{h.title}{h.metric && <span className="font-normal text-soft">: {h.metric.label.toLowerCase()} {h.metric.value}</span>}</dt>
                <dd className="mt-1 text-[0.97rem] text-soft">{h.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-labelledby="others-title" className="border-t border-edge">
        <div className="wrap grid gap-x-16 gap-y-10 py-16 lg:grid-cols-[1fr_1.3fr] lg:py-20">
          <div className="flex flex-wrap content-start gap-3">
            <Link href={`/showcase?machine=${m.id}&view=3d#plant`} className="btn btn-secondary">{t.where}</Link>
            {m.toolSlug && <Link href={`/tools/${m.toolSlug}`} className="btn btn-secondary">{t.how}</Link>}
          </div>
          <div>
            <h2 id="others-title" className="subtitle">{t.others}</h2>
            <ul className="mt-4 grid gap-x-10 border-t border-edge sm:grid-cols-2">
              {machines.filter((x) => x.id !== m.id).map((x) => (
                <li key={x.id} className="border-b border-edge"><Link href={`/showcase/machine/${x.id}`} className="block py-3 font-semibold transition-colors hover:text-accent">{x.displayName}</Link></li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <ShowcaseCta />
    </>
  );
}
