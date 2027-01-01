"use client";

import { useEffect } from "react";
import { useFactoryStore } from "@/store/factory-store";
import { getZone, getZoneBySlug } from "../data/zones";

/**
 * Mirrors the selection in the address bar: /erp?area=warehouse&view=inspect.
 * Opening an inspection adds a history entry, so the browser's Back button closes it.
 */
export function useUrlState() {
  useEffect(() => {
    const read = () => {
      const q = new URLSearchParams(window.location.search);
      const zone = getZoneBySlug(q.get("area"));
      return { zone: zone?.id ?? null, inspecting: !!zone && q.get("view") === "inspect" };
    };

    const start = read();
    if (start.zone) {
      const { inspect, select } = useFactoryStore.getState();
      document.getElementById("explore")?.scrollIntoView({ behavior: "instant" });
      if (start.inspecting) inspect(start.zone);
      else select(start.zone);
    }

    let applying = false;
    const onPop = () => {
      const { zone, inspecting } = read();
      const s = useFactoryStore.getState();
      if (zone === s.selected && inspecting === s.inspecting) return;
      applying = true;
      if (zone && inspecting) s.inspect(zone);
      else s.select(zone);
      applying = false;
    };

    const stop = useFactoryStore.subscribe((s, prev) => {
      if (applying || (s.selected === prev.selected && s.inspecting === prev.inspecting)) return;
      const url = new URL(window.location.href);
      if (s.selected) url.searchParams.set("area", getZone(s.selected).slug);
      else url.searchParams.delete("area");
      if (s.inspecting) url.searchParams.set("view", "inspect");
      else url.searchParams.delete("view");
      if (s.inspecting && !prev.inspecting) window.history.pushState(null, "", url);
      else window.history.replaceState(null, "", url);
    });

    window.addEventListener("popstate", onPop);
    return () => {
      stop();
      window.removeEventListener("popstate", onPop);
    };
  }, []);
}
