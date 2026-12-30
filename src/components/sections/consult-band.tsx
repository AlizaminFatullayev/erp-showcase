import Link from "next/link";
import { getContent } from "@/content";

export function ConsultBand({ title, text }: { title: string; text: string }) {
  const { ui } = getContent();
  return (
    <section aria-labelledby="consult-title" className="bg-[linear-gradient(105deg,#0d2340_0%,#143a6b_55%,#1c4f96_100%)]">
      <div className="wrap grid gap-x-16 gap-y-8 py-16 lg:grid-cols-[1.3fr_1fr] lg:items-end lg:py-24">
        <h2 id="consult-title" className="title max-w-[16ch]">{title}</h2>
        <div>
          <p className="max-w-[46ch] text-[1.1rem] text-text/85">{text}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/contact" className="btn btn-primary">{ui.nav.consult}</Link>
            <Link href="/demo" className="btn border border-text/40 hover:border-text">{ui.footer.demo}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
