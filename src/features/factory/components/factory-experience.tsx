"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LazyMotion, domAnimation } from "motion/react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { Content } from "@/content";
import { useFactoryStore } from "@/store/factory-store";
import { stageMotion } from "../core/clock";
import { journeyStops } from "../data/zones";
import { FactoryTextProvider, type FactoryText } from "../hooks/use-factory-text";
import { useUrlState } from "../hooks/use-url-state";
import { CameraControls } from "./camera-controls";
import { FactoryStage } from "./factory-stage";
import { InspectionOverlay } from "./inspection-overlay";
import { ZoneIndex, ZoneSummary } from "./zone-panel";

gsap.registerPlugin(ScrollTrigger);

/**
 * Hero, factory exploration and material journey share one sticky stage. The page
 * scrolls natively; scroll position only decides what the stage is showing.
 */
export function FactoryExperience({ text, home }: { text: FactoryText; home: Pick<Content["home"], "hero" | "explore" | "journey"> }) {
  const root = useRef<HTMLDivElement>(null);
  const inspecting = useFactoryStore((s) => (s.inspecting ? s.selected : null));
  useUrlState();

  useEffect(() => {
    const { setPhase, setJourneyStep, select } = useFactoryStore.getState();
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: "#hero",
        start: "top top",
        end: "bottom top",
        onUpdate: ({ progress }) => {
          stageMotion.hero = progress;
          stageMotion.roof = gsap.utils.clamp(0, 1, (progress - 0.05) / 0.75);
          stageMotion.invalidate();
          if (useFactoryStore.getState().phase !== "journey") setPhase(progress < 0.45 ? "hero" : "explore");
        },
        onRefresh: ({ progress }) => {
          stageMotion.hero = progress;
          stageMotion.roof = gsap.utils.clamp(0, 1, (progress - 0.05) / 0.75);
        },
      });
      const steps = gsap.utils.toArray<HTMLElement>("[data-journey-step]");
      ScrollTrigger.create({
        trigger: "#journey",
        start: "top 55%",
        end: "bottom 55%",
        onToggle: ({ isActive, direction }) => {
          if (isActive) {
            if (useFactoryStore.getState().selected) select(null);
            setPhase("journey");
          } else if (direction < 0) setPhase("explore");
        },
      });
      ScrollTrigger.create({
        trigger: "[data-journey-list]",
        start: "top 55%",
        end: "bottom 55%",
        onUpdate: ({ progress }) => {
          const at = gsap.utils.clamp(0, steps.length - 1, progress * steps.length - 0.5);
          stageMotion.journey = at;
          stageMotion.invalidate();
          const near = Math.round(at);
          if (near !== useFactoryStore.getState().journeyStep) setJourneyStep(near);
        },
      });
    }, root);
    return () => {
      ctx.revert();
      useFactoryStore.getState().reset();
      stageMotion.hero = 0;
      stageMotion.roof = 0;
      stageMotion.journey = 0;
    };
  }, []);

  return (
    <FactoryTextProvider value={text}>
      <LazyMotion features={domAnimation} strict>
        <div ref={root} className="relative">
          <div className={`sticky top-0 h-svh ${inspecting ? "z-[60]" : "z-0"}`}>
            <FactoryStage />
            {inspecting && <InspectionOverlay zone={inspecting} />}
          </div>
          <div data-behind-inspection className="pointer-events-none relative z-10 -mt-[100svh]">
            <Hero hero={home.hero} skip={text.ui.skipFactory} />
            <Explorer explore={home.explore} />
            <Journey journey={home.journey} skip={text.ui.skipJourney} />
          </div>
        </div>
      </LazyMotion>
    </FactoryTextProvider>
  );
}

function Hero({ hero, skip }: { hero: Content["home"]["hero"]; skip: string }) {
  return (
    <section id="hero" aria-labelledby="hero-title" className="relative h-svh min-h-[36rem]">
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgb(9_10_11/0.92)_0%,rgb(9_10_11/0.55)_34%,transparent_58%)] md:bg-[linear-gradient(100deg,rgb(9_10_11/0.92)_0%,rgb(9_10_11/0.6)_38%,transparent_62%),linear-gradient(180deg,rgb(9_10_11/0.7)_0%,rgb(9_10_11/0.35)_40%,transparent_58%)]" />
      <div className="wrap relative flex h-full flex-col pt-24 pb-6 md:justify-between md:pt-32 md:pb-10">
        <div>
          <p className="text-[0.95rem] text-soft">{hero.label}</p>
          <h1 id="hero-title" className="display mt-3">
            {hero.title.map((line) => (
              <span key={line} className="block">
                {line}{" "}
              </span>
            ))}
          </h1>
        </div>
        <div className="max-md:mt-4 md:max-w-[27rem]">
          <p className="text-[1.05rem] leading-relaxed text-soft md:text-text/85">{hero.text}</p>
          <div className="pointer-events-auto mt-5 flex flex-wrap gap-3 max-md:[&>*]:min-h-11 max-md:[&>*]:flex-1 max-md:[&>*]:px-3 max-md:[&>*]:text-[0.95rem] max-md:[&>*]:whitespace-nowrap md:mt-6">
            <a href="#explore" className="btn btn-primary">
              {hero.explore}
            </a>
            <Link href="/contact" className="btn btn-secondary">
              {hero.consult}
            </Link>
          </div>
        </div>
      </div>
      <a href="#operations" className="btn btn-small btn-secondary pointer-events-auto sr-only absolute bottom-6 left-6 focus:not-sr-only focus:absolute">
        {skip}
      </a>
    </section>
  );
}

function Explorer({ explore }: { explore: Content["home"]["explore"] }) {
  return (
    <section id="explore" aria-labelledby="explore-title" className="relative flex h-svh min-h-[36rem] -scroll-mt-20 flex-col justify-between lg:h-[108svh] lg:pb-[8svh]">
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgb(9_10_11/0.85)_0%,transparent_28%)] lg:bg-[linear-gradient(90deg,rgb(9_10_11/0.92)_0%,rgb(9_10_11/0.6)_19%,transparent_34%)]" />
      <div className="relative grid min-h-0 flex-1 gap-6 px-5 pt-20 sm:px-6 lg:grid-cols-[18.5rem_1fr_21.5rem] lg:px-10 lg:pt-24">
        <div className="flex min-h-0 flex-col lg:justify-between">
          <div>
            <h2 id="explore-title" className="subtitle max-w-[20rem] lg:text-[2rem] lg:leading-[1.05]">
              {explore.title}
            </h2>
            <p className="mt-3 text-[0.95rem] leading-snug text-soft max-lg:hidden [@media(max-height:820px)]:hidden">{explore.text}</p>
          </div>
          <ZoneIndex className="pointer-events-auto mt-5 max-lg:hidden [@media(max-height:820px)]:mt-3" />
        </div>
        <div className="flex items-end justify-center max-lg:hidden">
          <CameraControls />
        </div>
        <div className="flex flex-col justify-center max-lg:hidden">
          <ZoneSummary />
        </div>
      </div>
      <div className="relative pb-4 lg:hidden">
        <div className="mb-3 flex justify-end px-4">
          <CameraControls />
        </div>
        <div className="mb-3 px-4">
          <ZoneSummary />
        </div>
        <ZoneIndex className="scrollbar-thin pointer-events-auto overflow-x-auto px-4 pb-2" />
      </div>
    </section>
  );
}

function Journey({ journey, skip }: { journey: Content["home"]["journey"]; skip: string }) {
  const step = useFactoryStore((s) => s.journeyStep);
  return (
    <section id="journey" aria-labelledby="journey-title" className="relative">
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,rgb(9_10_11/0.94)_0%,rgb(9_10_11/0.7)_26%,transparent_48%)] max-lg:bg-[linear-gradient(90deg,rgb(9_10_11/0.35),rgb(9_10_11/0.35))]" />
      <div className="wrap relative grid lg:grid-cols-[minmax(0,34rem)_1fr]">
        <div>
          <div className="flex min-h-[70svh] flex-col justify-center py-24">
            <h2 id="journey-title" className="title max-w-[12ch]">
              {journey.title}
            </h2>
            <p className="lead mt-6 max-w-[36ch]">{journey.text}</p>
            <p className="mt-6">
              <a href="#operations" className="link pointer-events-auto inline-block py-2 text-[0.95rem] text-soft">
                {skip}
              </a>
            </p>
          </div>
          <ol data-journey-list>
            {journey.steps.map((s, i) => (
              <li key={s.name} data-journey-step className="flex min-h-[84svh] items-end pb-[9svh] lg:items-center lg:pb-0">
                <div className={`w-full transition-opacity duration-500 max-lg:bg-ink/90 max-lg:p-5 ${step === i ? "opacity-100" : "lg:opacity-45"}`}>
                  <p className="text-[0.95rem] text-accent tabular-nums">{String(i + 1).padStart(2, "0")}</p>
                  <h3 className="title mt-1 !text-[clamp(1.9rem,3.3vw,3.1rem)]">{s.name}</h3>
                  <p className="mt-4 max-w-[42ch] text-[1.05rem] text-soft">{s.text}</p>
                  <p className="mt-5 flex flex-wrap items-baseline gap-x-3 border-l-2 border-accent pl-3.5">
                    <span className="font-semibold">{s.record}</span>
                    <span className="text-soft tabular-nums">{s.ref}</span>
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="max-lg:hidden">
          <div className="sticky top-0 flex h-svh items-end justify-end pb-10">
            <RecordTrail journey={journey} />
          </div>
        </div>
      </div>
    </section>
  );
}

/** The documents a pallet has collected so far: each stage adds one and keeps the rest. */
function RecordTrail({ journey }: { journey: Content["home"]["journey"] }) {
  const step = useFactoryStore((s) => s.journeyStep);
  const active = useFactoryStore((s) => s.phase === "journey");
  return (
    <div aria-hidden className={`panel w-[19rem] p-5 transition-opacity duration-500 ${active ? "opacity-100" : "opacity-0"}`}>
      <p className="text-sm text-muted">{journey.recordsTitle}</p>
      <ul className="mt-3">
        {journeyStops.map((_, i) => {
          const s = journey.steps[i];
          const done = i <= step;
          return (
            <li key={s.ref} className={`flex items-baseline justify-between gap-3 border-t border-edge py-1.5 text-[0.9rem] transition-colors duration-500 ${i === step ? "text-accent" : done ? "text-text" : "text-edge-strong"}`}>
              <span>{s.record}</span>
              <span className="tabular-nums">{done ? s.ref : ""}</span>
            </li>
          );
        })}
      </ul>
      <p className="note mt-3 !text-[0.8rem]">{journey.illustrative}</p>
    </div>
  );
}
