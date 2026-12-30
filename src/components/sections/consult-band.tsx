import Link from "next/link";
import { getContent } from "@/content";

export function ConsultBand({ title, text }: { title: string; text: string }) {
  const { ui } = getContent();
  return (
    <section aria-labelledby="consult-title" className="bg-lime text-ink">
      <div className="wrap grid gap-x-16 gap-y-8 py-16 lg:grid-cols-[1.3fr_1fr] lg:items-end lg:py-24">
        <h2 id="consult-title" className="title max-w-[16ch]">{title}</h2>
        <div>
          <p className="max-w-[46ch] text-[1.1rem]">{text}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/contact" className="btn bg-ink text-text hover:bg-raised focus-visible:outline-ink">{ui.nav.consult}</Link>
            <Link href="/demo" className="btn border border-ink hover:bg-ink hover:text-text focus-visible:outline-ink">{ui.footer.demo}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
