/**
 * Company facts. Everything marked `placeholder` must be replaced before launch;
 * the site shows placeholders in [square brackets] so none can go live unnoticed.
 */
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const site = {
  /** Working name taken from the project title. Not a confirmed brand. */
  name: "VICTUS",
  legalName: "[Registered company name]",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? (vercelHost && `https://${vercelHost}`) ?? "http://localhost:3000",
  email: "[contact e-mail]",
  phone: "[phone number]",
  address: "[office address]",
  social: [
    { label: "LinkedIn", href: null as string | null },
    { label: "YouTube", href: null as string | null },
  ],
};

export const isPlaceholder = (value: string) => value.includes("[");

/** Search engines are kept out until every company fact above is real. */
export const readyForSearch = ![site.legalName, site.email, site.phone, site.address].some(isPlaceholder);
