import type { ModuleSlug, ZoneId } from "@/features/factory/types";

export interface ModuleContent {
  slug: ModuleSlug;
  name: string;
  seoTitle: string;
  seoDescription: string;
  headline: string;
  /** One sentence, used on overview pages. */
  summary: string;
  intro: string;
  problems: { problem: string; answer: string }[];
  /** Factory operations the module controls. */
  controls: string[];
  features: { name: string; text: string }[];
  workflow: { title: string; note: string; steps: { title: string; text: string }[] };
  connections: { module: ModuleSlug; text: string }[];
  /** Zone whose 3D scene opens on the module page. */
  scene: ZoneId;
}

export interface IndustryContent {
  slug: string;
  name: string;
  seoTitle: string;
  seoDescription: string;
  headline: string;
  summary: string;
  intro: string;
  imageAlt: string;
  challenges: { title: string; text: string }[];
  /** How material moves through this kind of plant. */
  flow: string[];
  modules: { module: ModuleSlug; why: string }[];
  example: { title: string; text: string };
}

export interface GuideContent {
  slug: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  summary: string;
  sections: { heading: string; paragraphs: string[]; list?: string[] }[];
  modules: ModuleSlug[];
}

export interface ZoneText {
  name: string;
  /** Shown under the name on the hotspot label. */
  role: string;
  description: string;
  features: string[];
  parts: Record<string, { name: string; erp: string; text: string; features: string[] }>;
}
