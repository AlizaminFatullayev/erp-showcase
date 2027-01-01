import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConsultBand } from "@/components/sections/consult-band";
import { getContent } from "@/content";
import { machineOnFloor } from "@/features/machines/data";
import { MachineViewer } from "@/features/machines/components/machine-viewer";
import { models } from "@/features/machines/models";
import { breadcrumbLd, JsonLd } from "@/lib/seo/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";
import { asset } from "@/lib/utils/paths";

const { machines, tools, ui, modules } = getContent();
const t = tools.page;

export const dynamicParams = false;
export const generateStaticParams = () => machines.map((m) => ({ slug: m.slug }));

export async function generateMetadata({ params }: PageProps<"/tools/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const m = machines.find((x) => x.slug === slug);
  return m ? pageMetadata({ title: m.seoTitle, description: m.seoDescription, path: `/tools/${slug}` }) : {};
}

export default async function MachinePage({ params }: PageProps<"/tools/[slug]">) {
  const { slug } = await params;
  const m = machines.find((x) => x.slug === slug);
  if (!m) notFound();
  const { systems, steps, cycle } = models[m.slug];
  const names = Object.fromEntries(modules.map((x) => [x.slug, x.name]));
  const f = ui.factory;
  const floor = machineOnFloor[m.slug];
  // the rest of the family first, then the machines that follow in the list
  const at = machines.indexOf(m);
  const after = [...machines.slice(at + 1), ...machines.slice(0, at)];
  const others = [...after.filter((x) => x.family === m.family), ...after.filter((x) => x.family !== m.family)].slice(0, 4);

  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: ui.breadcrumb.home, path: "/" }, { name: ui.nav.tools, path: "/tools" }, { name: m.name, path: `/tools/${m.slug}` }])} />
      <MachineViewer
        key={m.slug}
        machine={m}
        text={tools.viewer}
        camera={{ label: f.camera, left: f.rotateLeft, right: f.rotateRight, "zoom-in": f.zoomIn, "zoom-out": f.zoomOut, reset: f.reset }}
        order={systems}
        steps={steps}
        cycle={cycle}
        moduleNames={names}
        tabs={machines.filter((x) => x.family === m.family).map((x) => ({ slug: x.slug, name: x.short }))}
      />

      <section aria-labelledby="parts-title" className="wrap py-20 lg:py-28">
        <h2 id="parts-title" className="title !text-[clamp(2rem,3.4vw,3.1rem)]">{t.systems}</h2>
        <div className="mt-10 relative overflow-x-auto">
          <table className="w-full min-w-[44rem] border-collapse text-left">
            <thead className="text-[0.95rem] text-muted">
              <tr className="border-b border-edge">
                <th scope="col" className="w-[22%] py-3 pr-6 font-normal">{tools.viewer.systems}</th>
                <th scope="col" className="w-[42%] py-3 pr-8 font-normal">{t.does}</th>
                <th scope="col" className="py-3 font-normal">{t.erp}</th>
              </tr>
            </thead>
            <tbody>
              {systems.map((id) => {
                const s = m.systems[id];
                return (
                  <tr key={id} className="border-b border-edge align-top">
                    <th scope="row" className="py-5 pr-6 font-semibold">{s.name}</th>
                    <td className="py-5 pr-8 text-soft">{s.does}</td>
                    <td className="py-5 text-soft">
                      {s.erp} <Link href={`/solutions/${s.module}`} className="link whitespace-nowrap text-text">{names[s.module]}</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="note mt-6 max-w-[72ch]">{tools.concept}</p>
      </section>

      <section aria-labelledby="cycle-title" className="border-t border-edge bg-ground py-20 lg:py-28">
        <div className="wrap">
          <h2 id="cycle-title" className="title !text-[clamp(2rem,3.4vw,3.1rem)]">{t.cycle}</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-4 md:gap-6">
            {m.steps.map((s, i) => (
              <li key={s.title} className="border-t-2 border-accent pt-5">
                <h3 className="font-semibold"><span className="mr-2 text-soft tabular-nums">{i + 1}.</span>{s.title}</h3>
                <p className="mt-1.5 text-[0.97rem] text-soft">{s.text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-16 flex flex-wrap items-center justify-between gap-6 border-t border-edge pt-8">
            <p className="max-w-[56ch] text-soft">{floor ? t.factoryText : t.allText}</p>
            <Link href={floor ? `/erp?area=${floor.area}` : "/tools"} className="btn btn-secondary">{floor ? t.factory : tools.viewer.all}</Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="others-title" className="wrap py-20 lg:py-28">
        <h2 id="others-title" className="title !text-[clamp(2rem,3.4vw,3.1rem)]">{t.others}</h2>
        <ul className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {others.map((x) => (
            <li key={x.slug}>
              <Link href={`/tools/${x.slug}`} className="group block">
                <span className="relative block aspect-[4/3] overflow-hidden rounded-2xl bg-black">
                  <Image src={asset(`/images/machines/${x.slug}-inside.webp`)} alt="" fill sizes="(min-width: 64rem) 22vw, (min-width: 40rem) 45vw, 92vw" className="object-cover transition-transform duration-700 ease-(--ease-precise) group-hover:scale-105" />
                </span>
                <h3 className="mt-4 font-semibold transition-colors group-hover:text-accent">{x.name}</h3>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <ConsultBand title={t.ctaTitle} text={t.ctaText} />
    </>
  );
}
