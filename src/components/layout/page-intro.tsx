import Link from "next/link";
import type { ReactNode } from "react";
import { getContent } from "@/content";
import { breadcrumbLd, JsonLd } from "@/lib/seo/json-ld";

export interface Crumb {
  name: string;
  path: string;
}

/** Title block of every inner page: breadcrumb, one h1, one lead paragraph. */
export function PageIntro({ title, text, trail, children }: { title: string; text?: string; trail: Crumb[]; children?: ReactNode }) {
  const { ui } = getContent();
  const full = [{ name: ui.breadcrumb.home, path: "/" }, ...trail];
  return (
    <header className="wrap pt-28 pb-14 lg:pt-40 lg:pb-20">
      <JsonLd data={breadcrumbLd(full)} />
      <nav aria-label={ui.breadcrumb.label}>
        <ol className="flex flex-wrap items-center gap-x-2.5 text-[0.92rem] text-soft">
          {full.map((c, i) => (
            <li key={c.path} className="flex items-center gap-2.5">
              {i > 0 && <span aria-hidden className="text-muted">/</span>}
              {i === full.length - 1 ? <span aria-current="page" className="py-1">{c.name}</span> : <Link href={c.path} className="py-1 hover:text-text">{c.name}</Link>}
            </li>
          ))}
        </ol>
      </nav>
      <h1 className="title mt-6 max-w-[19ch] !text-[clamp(2.4rem,6vw,5.5rem)] !leading-[0.96]">{title}</h1>
      {text && <p className="lead mt-7">{text}</p>}
      {children}
    </header>
  );
}
