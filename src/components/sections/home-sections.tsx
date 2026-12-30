import { asset } from "@/lib/utils/paths";
import Image from "next/image";
import Link from "next/link";
import { ProductionBoard } from "@/features/manufacturing/components/production-board";
import type { Content } from "@/content";
import { ArchitectureDiagram } from "./architecture-diagram";

export function ManufacturingIntelligence({ text }: { text: Content["home"]["intelligence"] }) {
  return (
    <section aria-labelledby="intelligence-title" className="border-t border-edge bg-ink py-24 lg:py-32">
      <div className="wrap">
        <div className="grid gap-x-16 gap-y-6 lg:grid-cols-2 lg:items-end">
          <h2 id="intelligence-title" className="title max-w-[14ch]">{text.title}</h2>
          <p className="lead">{text.text}</p>
        </div>
        <div className="mt-12 lg:mt-16">
          <ProductionBoard text={text.board} />
          <p className="mt-3 text-[0.9rem] text-amber">{text.demo}</p>
        </div>
        <ul className="mt-14 grid gap-8 md:grid-cols-3">
          {text.points.map((p) => (
            <li key={p.title}>
              <h3 className="text-lg font-semibold">{p.title}</h3>
              <p className="mt-1.5 max-w-[40ch] text-soft">{p.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const spans = ["lg:col-span-7", "lg:col-span-5", "lg:col-span-4", "lg:col-span-4", "lg:col-span-4", "lg:col-span-5", "lg:col-span-7", "lg:col-span-12"];

export function IndustryGrid({ industries, wide = false }: { industries: Content["industries"]; wide?: boolean }) {
  return (
    <ul className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-y-14">
      {industries.map((i, n) => {
        const banner = n === 7 && !wide;
        const Heading = wide ? "h2" : "h3";
        return (
          <li key={i.slug} className={wide ? "lg:col-span-6" : spans[n]}>
            <Link href={`/industries/${i.slug}`} className={`group block ${banner ? "lg:grid lg:grid-cols-[2fr_1fr] lg:items-end lg:gap-8" : ""}`}>
              <div className={`relative overflow-hidden bg-raised ${wide ? "aspect-[16/9]" : "aspect-[16/10] lg:aspect-auto lg:h-[24rem]"}`}>
                <Image
                  src={asset(`/images/industries/${i.slug}.webp`)}
                  alt={i.imageAlt}
                  fill
                  sizes="(min-width: 64rem) 50vw, (min-width: 40rem) 50vw, 100vw"
                  className="object-cover transition-transform duration-700 ease-(--ease-precise) group-hover:scale-[1.035]"
                />
              </div>
              <div>
                <Heading className="subtitle mt-4 transition-colors group-hover:text-accent">{i.name}</Heading>
                <p className="mt-1.5 max-w-[48ch] text-soft">{i.summary}</p>
                <p className="note mt-2">{i.challenges.slice(0, 3).map((c) => c.title).join(", ")}</p>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function Industries({ text, industries }: { text: Content["home"]["industries"]; industries: Content["industries"] }) {
  return (
    <section aria-labelledby="industries-title" className="bg-ground py-24 lg:py-36">
      <div className="wrap">
        <div className="mb-14 flex flex-wrap items-end justify-between gap-6 lg:mb-20">
          <div>
            <h2 id="industries-title" className="title max-w-[14ch]">{text.title}</h2>
            <p className="lead mt-6">{text.text}</p>
          </div>
          <Link href="/industries" className="btn btn-secondary">{text.all}</Link>
        </div>
        <IndustryGrid industries={industries} />
      </div>
    </section>
  );
}

export function TechnologyOverview({ text, diagram }: { text: Content["home"]["technology"]; diagram: Content["pages"]["technology"]["diagram"] }) {
  return (
    <section aria-labelledby="technology-title" className="bg-ink py-24 lg:py-36">
      <div className="wrap grid gap-x-16 gap-y-12 lg:grid-cols-[1fr_1.7fr]">
        <div>
          <h2 id="technology-title" className="title">{text.title}</h2>
          <p className="lead mt-6">{text.text}</p>
          <Link href="/technology" className="btn btn-secondary mt-8">{text.link}</Link>
        </div>
        <div>
          <ArchitectureDiagram text={diagram} />
          <p className="note mt-4">{text.note}</p>
        </div>
      </div>
    </section>
  );
}

export function BusinessOutcomes({ text, names }: { text: Content["home"]["outcomes"]; names: Record<string, string> }) {
  return (
    <section aria-labelledby="outcomes-title" className="border-t border-edge bg-ink py-24 lg:py-36">
      <div className="wrap">
        <h2 id="outcomes-title" className="title max-w-[16ch]">{text.title}</h2>
        <p className="lead mt-6">{text.text}</p>
        <div className="mt-14 lg:mt-20">
          <div aria-hidden className="hidden grid-cols-[1fr_1.1fr_1.1fr] gap-10 pb-3 text-[0.9rem] text-muted lg:grid">
            <span>{text.columns.problem}</span>
            <span>{text.columns.capability}</span>
            <span>{text.columns.benefit}</span>
          </div>
          <ul>
            {text.rows.map((r) => (
              <li key={r.problem} className="grid gap-x-10 gap-y-3 border-t border-edge py-6 last:border-b lg:grid-cols-[1fr_1.1fr_1.1fr] lg:py-7">
                <h3 className="text-[1.2rem] leading-snug font-semibold">{r.problem}</h3>
                <p className="text-soft">
                  <span className="sr-only">{text.columns.capability}: </span>
                  {r.capability}{" "}
                  <Link href={`/solutions/${r.module}`} className="link inline-block text-text">{names[r.module]}</Link>
                </p>
                <p className="border-l-2 border-accent pl-4 max-lg:mt-1">
                  <span className="sr-only">{text.columns.benefit}: </span>
                  {r.benefit}
                </p>
              </li>
            ))}
          </ul>
          <Link href="/contact" className="btn btn-primary mt-10">{names.consult}</Link>
        </div>
      </div>
    </section>
  );
}

export function FinalCta({ text }: { text: Content["home"]["cta"] }) {
  return (
    <section aria-labelledby="cta-title" className="relative isolate flex min-h-[46rem] items-start overflow-hidden bg-ink lg:min-h-svh">
      <Image src={asset("/images/factory-dusk.webp")} alt="" fill sizes="100vw" className="-z-10 object-cover object-bottom max-md:object-[70%_100%]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#090a0b_4%,rgb(9_10_11/0.72)_38%,transparent_72%)]" />
      <div className="wrap py-24 lg:py-32">
        <h2 id="cta-title" className="display">
          {text.title.map((l) => (
            <span key={l} className="block">{l} </span>
          ))}
        </h2>
        <p className="lead mt-8 !text-text/85">{text.text}</p>
        <div className="mt-9 flex flex-wrap gap-3">
          <Link href="/contact" className="btn btn-primary">{text.primary}</Link>
          <Link href="/solutions" className="btn btn-secondary">{text.secondary}</Link>
        </div>
      </div>
    </section>
  );
}
