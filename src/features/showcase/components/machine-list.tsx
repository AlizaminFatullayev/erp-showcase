"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Content } from "@/content";
import { usePlantStore } from "@/store/plant-store";
import { fill, fits, mm, tolerance, travel } from "../lib/format";
import type { MachineRow } from "../lib/rows";

type Text = Content["showcase"];
const empty = { type: "", material: "", length: "", width: "", height: "" };

/** The machine list a buyer filters by the part they need. */
export function MachineList({ machines, text, types }: { machines: MachineRow[]; text: Text["list"]; types: Text["types"] }) {
  const [f, setF] = useState(empty);
  const kinds = useMemo(() => [...new Set(machines.map((m) => m.type))], [machines]);
  const materials = useMemo(() => [...new Set(machines.flatMap((m) => m.specs.materials))].sort(), [machines]);
  const part = [f.length, f.width, f.height].map((v) => (Number(v) > 0 ? Number(v) : null));
  const found = machines.filter((m) => (!f.type || m.type === f.type) && (!f.material || m.specs.materials.includes(f.material)) && fits(part, m.specs.maxPartMm));
  const set = (key: keyof typeof empty) => (e: { target: { value: string } }) => setF({ ...f, [key]: e.target.value });
  const active = Object.values(f).some(Boolean);

  return (
    <div>
      <form className="grid gap-x-4 gap-y-5 border-y border-edge py-6 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.5fr_auto] lg:items-end" onSubmit={(e) => e.preventDefault()}>
        <label className="block">
          <span className="mb-1.5 block text-[0.95rem] text-soft">{text.type}</span>
          <select className="field" value={f.type} onChange={set("type")}>
            <option value="">{text.allTypes}</option>
            {kinds.map((k) => <option key={k} value={k}>{types[k]}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[0.95rem] text-soft">{text.material}</span>
          <select className="field" value={f.material} onChange={set("material")}>
            <option value="">{text.allMaterials}</option>
            {materials.map((m) => <option key={m}>{m}</option>)}
          </select>
        </label>
        <fieldset className="sm:max-lg:col-span-2">
          <legend className="mb-1.5 text-[0.95rem] text-soft">{text.part}</legend>
          <div className="grid grid-cols-3 gap-2">
            {(["length", "width", "height"] as const).map((k) => (
              <input key={k} className="field" type="number" inputMode="decimal" min={0} placeholder={text[k]} aria-label={`${text[k]}, mm`} value={f[k]} onChange={set(k)} />
            ))}
          </div>
        </fieldset>
        <button type="button" disabled={!active} onClick={() => setF(empty)} className="btn btn-secondary disabled:opacity-40">{text.clear}</button>
      </form>
      <p role="status" className="py-4 text-[0.97rem] text-soft">{fill(text.found, { n: found.length, all: machines.length })}</p>
      {found.length === 0 ? (
        <p className="border-t border-edge py-10 text-lg">{text.none}</p>
      ) : (
        <div className="scrollbar-thin relative overflow-x-auto" tabIndex={0} role="region" aria-label={text.machine}>
          <table className="w-full min-w-[60rem] border-collapse text-left">
            <thead className="text-[0.95rem] text-soft">
              <tr className="border-y border-edge">
                {[text.machine, text.axes, text.travel, text.largest, text.tolerance, text.materials].map((h) => <th key={h} scope="col" className="py-3 pr-5 font-normal">{h}</th>)}
                <th scope="col"><span className="sr-only">{text.locate}</span></th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {found.map((m) => (
                <tr key={m.id} className="border-b border-edge transition-colors hover:bg-ground">
                  <th scope="row" className="py-4 pr-5">
                    <Link href={`/showcase/machine/${m.id}`} className="link font-semibold">{m.displayName}</Link>
                    <span className="block text-[0.92rem] font-normal text-soft">{types[m.type]}</span>
                  </th>
                  <td className="pr-5">{m.specs.axes}</td>
                  <td className="pr-5 whitespace-nowrap">{travel(m)}</td>
                  <td className="pr-5 whitespace-nowrap">{mm(m.specs.maxPartMm.x, m.specs.maxPartMm.y, m.specs.maxPartMm.z)}</td>
                  <td className="pr-5 whitespace-nowrap">{tolerance(m.specs.toleranceMm)}</td>
                  <td className="pr-5">{m.specs.materials.join(", ")}</td>
                  <td className="text-right">
                    <button
                      type="button"
                      className="link min-h-11 whitespace-nowrap text-soft hover:text-text"
                      onClick={() => {
                        usePlantStore.getState().select({ area: m.areaId, machine: m.id });
                        document.getElementById("plant")?.scrollIntoView();
                      }}
                    >
                      {text.locate}<span className="sr-only">: {m.displayName}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
