import { guides } from "./en/guides";
import { industries } from "./en/industries";
import { machines, tools } from "./en/machines";
import { modules } from "./en/modules";
import { home } from "./en/home";
import { pages } from "./en/pages";
import { showcase } from "./en/showcase";
import { ui } from "./en/ui";
import { zoneTexts } from "./en/zones";

/**
 * All words on the site live here, one folder per locale. To add Azerbaijani:
 * copy content/en to content/az, translate, and register it below. `Content`
 * makes the compiler reject a translation with a missing string.
 */
const en = { ui, home, pages, modules, industries, guides, machines, tools, zones: zoneTexts, showcase };

export type Content = typeof en;
export type Locale = "en";
export const defaultLocale: Locale = "en";

const locales: Record<Locale, Content> = { en };

export const getContent = (locale: Locale = defaultLocale): Content => locales[locale];
