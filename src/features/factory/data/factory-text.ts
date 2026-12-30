import type { Content } from "@/content";
import type { FactoryText } from "../hooks/use-factory-text";

/** Runs on the server so client components receive only the words they show. */
export const factoryText = (c: Content): FactoryText => ({
  ui: c.ui.factory,
  zones: c.zones,
  modules: Object.fromEntries(c.modules.map((m) => [m.slug, { name: m.name, summary: m.summary }])) as FactoryText["modules"],
});
