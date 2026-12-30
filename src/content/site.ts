/**
 * Company facts. Everything marked `placeholder` must be replaced before launch;
 * the site shows placeholders in [square brackets] so none can go live unnoticed.
 */
export const site = {
  /** Working name taken from the project title. Not a confirmed brand. */
  name: "VICTUS",
  legalName: "[Registered company name]",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  email: "[contact e-mail]",
  phone: "[phone number]",
  address: "[office address], Baku, Azerbaijan",
  social: [
    { label: "LinkedIn", href: null as string | null },
    { label: "YouTube", href: null as string | null },
  ],
};

export const isPlaceholder = (value: string) => value.includes("[");
