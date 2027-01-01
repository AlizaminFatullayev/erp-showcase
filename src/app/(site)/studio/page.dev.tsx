import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { MachineSlug } from "@/features/machines/types";
import { Studio } from "@/features/studio/studio";

export const metadata: Metadata = { title: "Studio", robots: { index: false } };

/** Development tool. Does not exist in production builds. */
export default async function StudioPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { vignette, machine, embedded } = await searchParams;
  return <Studio vignette={typeof vignette === "string" ? vignette : undefined} machine={typeof machine === "string" ? (machine as MachineSlug) : undefined} embedded={embedded === "1"} />;
}
