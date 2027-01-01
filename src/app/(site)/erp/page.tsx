import type { Metadata } from "next";
import { ConnectedOperations } from "@/components/sections/connected-operations";
import { BusinessOutcomes, FinalCta, Industries, ManufacturingIntelligence, TechnologyOverview } from "@/components/sections/home-sections";
import { InsideMachine } from "@/components/sections/inside-machine";
import { ShowcaseBand } from "@/components/sections/showcase-band";
import { getContent } from "@/content";
import { site } from "@/content/site";
import { FactoryExperience } from "@/features/factory/components/factory-experience";
import { factoryText } from "@/features/factory/data/factory-text";
import { JsonLd, organizationLd } from "@/lib/seo/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";

const { home, ui, modules, industries, zones, pages, tools, showcase } = getContent();

export const metadata: Metadata = {
  ...pageMetadata({ ...home.seo, path: "/erp" }),
  title: { absolute: `${home.seo.title} | ${site.name}` },
};

export default function HomePage() {
  const text = factoryText(getContent());
  const names = Object.fromEntries(modules.map((m) => [m.slug, m.name]));
  return (
    <>
      <JsonLd data={organizationLd()} />
      <FactoryExperience text={text} home={{ hero: home.hero, explore: home.explore, journey: home.journey }} />
      <div data-behind-inspection>
        <InsideMachine text={tools.home} concept={tools.concept} families={Object.entries(tools.families).map(([id, f]) => ({ id, name: f.name }))} />
        <ShowcaseBand text={showcase.homeBand} demo={showcase.demoBadge} />
        <ConnectedOperations
          text={home.operations}
          rows={modules.map((m) => ({ slug: m.slug, name: m.name, summary: m.summary, features: m.features.slice(0, 4).map((f) => f.name) }))}
          names={zones}
        />
        <ManufacturingIntelligence text={home.intelligence} />
        <Industries text={home.industries} industries={industries} />
        <TechnologyOverview text={home.technology} diagram={pages.technology.diagram} />
        <BusinessOutcomes text={home.outcomes} names={{ ...names, consult: ui.nav.consult }} />
        <FinalCta text={home.cta} />
      </div>
    </>
  );
}
