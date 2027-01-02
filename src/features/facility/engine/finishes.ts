import { Builder } from "@/features/factory/core/builder";
import { palette, type Colour, type Finish } from "@/features/factory/core/palette";

/** Surfaces a building needs beyond the machine palette. Their relief is drawn in the shader, by position. */
export type SiteFinish = Finish | "floor" | "tile" | "cladding" | "roofing" | "asphalt" | "grass" | "window" | "skylight" | "foliage" | "lamp" | "concrete" | "marking" | "opal";

const site = {
  // ground
  slab: ["floor", "#93958f"],
  slabLab: ["tile", "#c9cbcb"],
  carpet: ["paint", "#4c5054"],
  timber: ["paint", "#8a7257"],
  road: ["asphalt", "#5f6162"],
  yard: ["concrete", "#b4b2aa"],
  kerb: ["concrete", "#a9a8a3"],
  paving: ["tile", "#a5a39d"],
  grass: ["grass", "#646a50"],
  field: ["grass", "#74775f"],
  soil: ["paint", "#54483c"],
  // envelope
  panelLight: ["cladding", "#dcdedc"],
  panelGrey: ["cladding", "#7f888d"],
  panelMid: ["cladding", "#a9b0b3"],
  panelSoft: ["cladding", "#c6cacb"],
  panelDark: ["cladding", "#53595e"],
  panelInner: ["cladding", "#e2e3e0"],
  roof: ["roofing", "#c3c5c3"],
  concrete: ["concrete", "#b3b2ab"],
  plinth: ["concrete", "#a2a29c"],
  trim: ["gloss", "#33383c"],
  render: ["concrete", "#cdcdc7"],
  ceiling: ["paint", "#dededb"],
  window: ["window", "#77868d"],
  skylight: ["skylight", "#dfe8ee"],
  opal: ["opal", "#c6d2d6"],
  solar: ["window", "#131c2b"],
  clear: ["glass", "#8c9a9e"],
  // structure and services
  girder: ["gloss", "#a9b0b4"],
  column: ["gloss", "#7d868c"],
  guard: ["gloss", "#d6a02a"],
  galvanised: ["metal", "#b4b8ba"],
  duct: ["metal", "#c3c7c9"],
  sprinkler: ["gloss", "#a3453a"],
  tray: ["metal", "#8d9295"],
  highbay: ["lamp", "#fff3df"],
  // marks
  yellow: ["marking", "#d3a43a"],
  whiteLine: ["marking", "#dededa"],
  walkway: ["marking", "#5b7f6c"],
  exit: ["emit", "#4f9a72"],
  signRed: ["gloss", "#a83a30"],
  signBlue: ["gloss", "#2f5277"],
  // people
  vest: ["paint", "#d79a35"],
  overall: ["paint", "#39485a"],
  shirt: ["paint", "#b9bdc2"],
  suit: ["paint", "#2b2f36"],
  skin: ["paint", "#b58a6c"],
  helmet: ["gloss", "#e4e3dd"],
  // planting
  leaf: ["foliage", "#5f7f3a"],
  leafDark: ["foliage", "#456430"],
  bark: ["paint", "#5b4a3b"],
  // vehicles
  carWhite: ["gloss", "#d7d9da"],
  carSilver: ["gloss", "#8f9599"],
  carBlack: ["gloss", "#1b1e21"],
  carBlue: ["gloss", "#34495f"],
  carRed: ["gloss", "#7b2f2a"],
} as const satisfies Record<string, readonly [SiteFinish, string]>;

/** Machine paint as it is used on real shop floors: orange robots, blue racking, light grey enclosures. */
const plant = {
  housing: ["gloss", "#d2d5d7"],
  housingDark: ["gloss", "#596067"],
  amber: ["gloss", "#d9771c"],
  amberDark: ["gloss", "#8c4b15"],
  cobalt: ["gloss", "#27507f"],
  cobaltDark: ["gloss", "#1d3552"],
  blue: ["gloss", "#3c6a97"],
} as const satisfies Record<string, readonly [SiteFinish, string]>;

export const siteTable = { ...palette, ...site, ...plant };
export type SiteColour = Colour | keyof typeof site;
export type SiteBuilder = Builder<SiteColour, SiteFinish>;
export const siteBuilder = (detail: boolean): SiteBuilder => new Builder<SiteColour, SiteFinish>(detail, siteTable);

/** The same builder, for equipment functions that only know the machine palette. */
export const plain = (b: SiteBuilder) => b as unknown as Builder;
