"use client";

import { createContext, useContext } from "react";
import type { ZoneText } from "@/content/types";
import type { Content } from "@/content";
import type { ModuleSlug, ZoneId } from "../types";

/** The slice of the dictionary the interactive factory needs, handed over by the server page. */
export interface FactoryText {
  ui: Content["ui"]["factory"];
  zones: Record<ZoneId, ZoneText>;
  modules: Record<ModuleSlug, { name: string; summary: string }>;
}

const Ctx = createContext<FactoryText | null>(null);
export const FactoryTextProvider = Ctx.Provider;

export function useFactoryText() {
  const text = useContext(Ctx);
  if (!text) throw new Error("FactoryTextProvider is missing");
  return text;
}
