"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Content } from "@/content";
import { date, fill } from "../lib/format";
import type { RackRow } from "../lib/rows";
import { RackElevation } from "./rack-elevation";

const FIRST = 12;

/** Search over every rack location, with the hits marked in the front view of the racks. */
export function StockFinder({ racks, text, cell }: { racks: RackRow[]; text: Content["showcase"]["warehouse"]; cell: Content["showcase"]["inspector"] }) {
  const [query, setQuery] = useState("");
  const [rack, setRack] = useState("");
  const [all, setAll] = useState(false);
  useEffect(() => {
    // a link from the plant view brings its search along
    const id = window.setTimeout(() => setQuery(new URLSearchParams(window.location.search).get("q") ?? ""));
    return () => window.clearTimeout(id);
  }, []);
  const search = (q: string) => {
    setQuery(q);
    setAll(false);
    const url = new URL(window.location.href);
    if (q) url.searchParams.set("q", q);
    else url.searchParams.delete("q");
    window.history.replaceState(null, "", url);
  };

  const shown = rack ? racks.filter((r) => r.id === rack) : racks;
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = useMemo(
    () =>
      (rack ? racks.filter((r) => r.id === rack) : racks).flatMap((r) => r.locations).filter((l) => {
        const code = l.code.toLowerCase();
        const content = l.item ? `${l.item.code} ${l.item.name} ${l.item.batch ?? ""}`.toLowerCase() : "";
        // a single letter means a rack, not every word containing it
        return words.every((w) => (w.length === 1 ? code.startsWith(`${w}-`) : code.startsWith(w) || content.includes(w))) && (words.length > 0 || l.item);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [racks, rack, query],
  );
  const marked = words.length ? new Set(hits.map((l) => l.code)) : undefined;
  const list = all ? hits : hits.slice(0, FIRST);

  return (
    <div>
      <form className="grid gap-4 border-y border-edge py-6 sm:grid-cols-[2fr_1fr]" onSubmit={(e) => e.preventDefault()}>
        <label className="block">
          <span className="mb-1.5 block text-[0.95rem] text-soft">{text.search}</span>
          <input type="search" className="field" value={query} onChange={(e) => search(e.target.value)} placeholder={text.searchHint} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[0.95rem] text-soft">{text.rack}</span>
          <select className="field" value={rack} onChange={(e) => setRack(e.target.value)}>
            <option value="">{text.allRacks}</option>
            {racks.map((r) => <option key={r.id} value={r.id}>{text.rack} {r.code}</option>)}
          </select>
        </label>
      </form>

      <div className="mt-8 grid gap-x-12 gap-y-10 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((r) => (
          <div key={r.id}>
            <h3 className="mb-3 font-semibold">{text.rack} {r.code}</h3>
            <RackElevation rack={r} selected={r.locations.some((l) => l.code === query.toUpperCase()) ? query.toUpperCase() : null} marked={marked} onSelect={search} text={cell} />
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[0.92rem] text-soft">
        <span className="flex items-center gap-2"><i className="size-4 border border-steel/70 bg-steel/45" />{text.filled}</span>
        <span className="flex items-center gap-2"><i className="size-4 border border-dashed border-edge-strong" />{text.empty}</span>
        <span className="flex items-center gap-2"><i className="size-4 border border-accent bg-accent/45" />{text.match}</span>
        <span>{text.rackLegend}</span>
      </div>

      <p role="status" className="mt-10 py-3 text-[0.97rem] text-soft">{fill(text.found, { n: hits.length })}</p>
      {hits.length === 0 ? <p className="border-t border-edge py-8 text-lg">{text.none}</p> : (
        <div className="scrollbar-thin relative overflow-x-auto" tabIndex={0} role="region" aria-label={text.location}>
          <table className="w-full min-w-[52rem] border-collapse text-left tabular-nums">
            <thead className="border-y border-edge text-[0.95rem] text-soft">
              <tr>{[text.location, text.item, text.qty, text.batch, text.counted].map((h) => <th key={h} scope="col" className="py-3 pr-6 font-normal">{h}</th>)}<th><span className="sr-only">{text.show3d}</span></th></tr>
            </thead>
            <tbody>
              {list.map((l) => (
                <tr key={l.code} className="border-b border-edge">
                  <th scope="row" className="py-3 pr-6 font-semibold">{l.code}</th>
                  <td className="py-1.5 pr-6">{l.item ? <>{l.item.name}<span className="block text-[0.92rem] text-soft">{l.item.code}</span></> : <span className="text-soft">{text.empty}</span>}</td>
                  <td className="pr-6">{l.item && `${l.item.qty} ${l.item.uom}`}</td>
                  <td className="pr-6">{l.item?.batch}</td>
                  <td className="pr-6 whitespace-nowrap">{l.counted && date(l.counted)}</td>
                  <td className="text-right"><Link href={`/showcase?rack=${l.code}&view=3d#plant`} className="link inline-block py-2 whitespace-nowrap text-soft hover:text-text">{text.show3d}<span className="sr-only">: {l.code}</span></Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {hits.length > list.length && <button type="button" className="btn btn-secondary mt-6" onClick={() => setAll(true)}>{text.more} ({hits.length})</button>}
    </div>
  );
}
