import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Studio } from "@/features/studio/studio";

export const metadata: Metadata = { title: "Studio", robots: { index: false } };

/** Development tool. Does not exist in production builds. */
export default async function StudioPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { vignette, embedded } = await searchParams;
  return <Studio vignette={typeof vignette === "string" ? vignette : undefined} embedded={embedded === "1"} />;
}
