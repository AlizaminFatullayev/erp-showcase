import Link from "next/link";
import type { Content } from "@/content";
import { site } from "@/content/site";
import { Fact } from "@/components/ui/placeholder";
import { Logo } from "./logo";

export function SiteFooter({ content }: { content: Content }) {
  const { ui, modules, industries, guides, tools } = content;
  const column = (title: string, href: string, items: { href: string; label: string }[]) => (
    <nav aria-label={title}>
      <Link href={href} className="font-semibold hover:text-accent">
        {title}
      </Link>
      <ul className="mt-3 space-y-0.5 text-[0.95rem] text-soft">
        {items.map((i) => (
          <li key={i.href}>
            <Link href={i.href} className="inline-block py-1 transition-colors hover:text-text">
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
  return (
    <footer data-behind-inspection className="border-t border-edge bg-ground">
      <div className="wrap grid gap-x-10 gap-y-12 py-16 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.2fr_1.1fr]">
        <div>
          <Logo />
          <p className="mt-5 max-w-[30ch] text-soft">{ui.footer.tagline}</p>
        </div>
        {column(ui.nav.solutions, "/solutions", modules.map((m) => ({ href: `/solutions/${m.slug}`, label: m.name })))}
        {column(ui.nav.industries, "/industries", industries.map((i) => ({ href: `/industries/${i.slug}`, label: i.name })))}
        <div className="space-y-10">
          {column(ui.nav.tools, "/tools", Object.entries(tools.families).map(([id, f]) => ({ href: `/tools#${id}`, label: f.name })))}
          {column(ui.nav.resources, "/resources", guides.map((g) => ({ href: `/resources/${g.slug}`, label: g.title })))}
        </div>
        <div className="space-y-10">
          <div>
            <h2 className="font-semibold">{ui.footer.contact}</h2>
            <address className="mt-3 space-y-1.5 text-[0.95rem] text-soft not-italic">
              <p><Fact value={site.address} /></p>
              <p><Fact value={site.email} /></p>
              <p><Fact value={site.phone} /></p>
            </address>
            <ul className="mt-4 space-y-0.5 text-[0.95rem] text-soft">
              <li><Link href="/contact" className="inline-block py-1 hover:text-text">{ui.nav.consult}</Link></li>
              <li><Link href="/demo" className="inline-block py-1 hover:text-text">{ui.footer.demo}</Link></li>
              <li><Link href="/showcase" className="inline-block py-1 hover:text-text">{ui.nav.showcase}</Link></li>
              <li><Link href="/technology" className="inline-block py-1 hover:text-text">{ui.nav.technology}</Link></li>
              <li><Link href="/company" className="inline-block py-1 hover:text-text">{ui.nav.company}</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="font-semibold">{ui.footer.social}</h2>
            <ul className="mt-3 space-y-1.5 text-[0.95rem] text-soft">
              {site.social.map((s) => (
                <li key={s.label}>
                  {s.href ? <a href={s.href} rel="noreferrer" className="hover:text-text">{s.label}</a> : <Fact value={`${s.label} [${ui.footer.soon}]`} />}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-edge">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-6 text-sm text-muted">
          <p>© {new Date().getFullYear()} {site.name}. {ui.footer.rights}</p>
          <div className="flex gap-6">
            <Link href="/privacy" className="py-1 hover:text-text">{ui.footer.privacy}</Link>
            <Link href="/terms" className="py-1 hover:text-text">{ui.footer.terms}</Link>
            <Link href="/credits" className="py-1 hover:text-text">{ui.footer.credits}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
