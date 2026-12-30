import Link from "next/link";
import { RevealCompare } from "@/components/ui/reveal-compare";
import type { Content } from "@/content";
import { asset } from "@/lib/utils/paths";

/** Home page doorway to the Tools section. */
export function InsideMachine({ text, concept, machines }: { text: Content["tools"]["home"]; concept: string; machines: { slug: string; name: string }[] }) {
  return (
    <section aria-labelledby="inside-title" className="border-t border-edge bg-black">
      <div className="grid items-center lg:grid-cols-[1.75fr_1fr]">
        <RevealCompare
          label={text.compare}
          under={{ src: asset("/images/machines/cnc-machining-centre-closed.webp"), alt: text.solidAlt }}
          over={{ src: asset("/images/machines/cnc-machining-centre-inside.webp"), alt: text.holoAlt }}
        />
        <div className="px-[clamp(1.25rem,4vw,3.5rem)] py-14 lg:py-20">
          <h2 id="inside-title" className="title !text-[clamp(2.1rem,3.6vw,3.6rem)]">{text.title}</h2>
          <p className="mt-6 max-w-[46ch] text-soft">{text.text}</p>
          <Link href="/tools/cnc-machining-centre" className="btn btn-primary mt-8">{text.cta}</Link>
          <ul className="mt-10 grid grid-cols-2 gap-x-6 border-t border-edge">
            {machines.slice(1).map((m) => (
              <li key={m.slug} className="border-b border-edge">
                <Link href={`/tools/${m.slug}`} className="block py-3 font-semibold transition-colors hover:text-accent">{m.name}</Link>
              </li>
            ))}
          </ul>
          <p className="note mt-6">{concept}</p>
        </div>
      </div>
    </section>
  );
}
