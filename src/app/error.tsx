"use client";

import Link from "next/link";
import { useEffect } from "react";
import { pages } from "@/content/en/pages";

const t = pages.error;

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div role="alert" className="wrap flex min-h-[80svh] flex-col justify-center py-32">
      <h1 className="title max-w-[14ch]">{t.title}</h1>
      <p className="lead mt-6">{t.text}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={() => retry()} className="btn btn-primary">{t.retry}</button>
        <Link href="/" className="btn btn-secondary">{t.home}</Link>
      </div>
    </div>
  );
}
