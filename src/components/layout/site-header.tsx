"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "./logo";
import type { Content } from "@/content";
import { site } from "@/content/site";

export function SiteHeader({ text }: { text: Content["ui"]["nav"] }) {
  const path = usePathname();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  const links = [
    { href: "/solutions", label: text.solutions },
    { href: "/industries", label: text.industries },
    { href: "/tools", label: text.tools },
    { href: "/showcase", label: text.showcase },
    { href: "/technology", label: text.technology },
    { href: "/resources", label: text.resources },
    { href: "/company", label: text.company },
  ];

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 48);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    const wide = window.matchMedia("(min-width: 64rem)");
    const close = () => setOpen(false);
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", close);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", close);
    };
  }, [open]);

  const current = (href: string) => (path === href ? "page" : path.startsWith(`${href}/`) ? "true" : undefined);

  return (
    <header
      data-behind-inspection
      className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${solid || open ? "border-edge bg-ink/95" : "border-transparent"}`}
    >
      <div className="wrap flex h-16 items-center justify-between gap-6 lg:h-[4.5rem]">
        <Link href="/" aria-label={`${site.name}, ${text.home}`} onClick={() => setOpen(false)} className="py-2">
          <Logo />
        </Link>
        <nav aria-label={text.main} className="hidden items-center gap-5 xl:gap-7 lg:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={current(l.href)}
              className="relative py-3 text-[0.97rem] text-text/80 transition-colors hover:text-text aria-[current]:text-text aria-[current]:after:absolute aria-[current]:after:inset-x-0 aria-[current]:after:bottom-1.5 aria-[current]:after:h-0.5 aria-[current]:after:bg-accent"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/erp#explore" className="btn btn-small btn-secondary hidden xl:inline-flex">
            {text.explore}
          </Link>
          <Link href="/contact" className="btn btn-small btn-primary hidden sm:inline-flex">
            {text.consult}
          </Link>
          <button
            ref={toggle}
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? text.close : text.open}
            onClick={() => setOpen((o) => !o)}
            className="grid size-11 place-items-center lg:hidden"
          >
            <svg viewBox="0 0 24 24" className="size-6" stroke="currentColor" strokeWidth="2" aria-hidden>
              {open ? <path d="M5 5l14 14M19 5L5 19" /> : <path d="M3 8h18M3 16h18" />}
            </svg>
          </button>
        </div>
      </div>
      <div id="mobile-menu" hidden={!open} className="h-[calc(100dvh-4rem)] overflow-y-auto border-t border-edge bg-ink lg:hidden">
        <nav aria-label={text.main} className="wrap flex min-h-full flex-col justify-between py-6">
          <ul>
            {links.map((l) => (
              <li key={l.href} className="border-b border-edge">
                <Link href={l.href} aria-current={current(l.href)} onClick={() => setOpen(false)} className="subtitle block py-4 text-[1.75rem] aria-[current]:text-accent">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-8 grid gap-3">
            <Link href="/contact" onClick={() => setOpen(false)} className="btn btn-primary">
              {text.consult}
            </Link>
            <Link href="/erp#explore" onClick={() => setOpen(false)} className="btn btn-secondary">
              {text.explore}
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
