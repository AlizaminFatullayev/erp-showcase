/**
 * Surface colours for procedural geometry, grouped by finish. Machine blue, bare steel
 * and safety yellow carry the plant; `ice` marks what the system knows about.
 */
export const palette = {
  // matte: floors, rubber, cardboard, cloth
  graphite: ["paint", "#1f262c"],
  charcoal: ["paint", "#11161a"],
  rubber: ["paint", "#0b0d0f"],
  concrete: ["paint", "#565c61"],
  concreteDark: ["paint", "#3a4046"],
  /** Marked traffic lanes. */
  lane: ["paint", "#2c4a68"],
  wall: ["paint", "#27323c"],
  wood: ["paint", "#9a7146"],
  woodDark: ["paint", "#6c4c2e"],
  carton: ["paint", "#ad8458"],
  cartonLight: ["paint", "#c39e70"],
  asphalt: ["paint", "#12171b"],
  line: ["paint", "#aab4ba"],
  brick: ["paint", "#8d4c3a"],
  cloth: ["paint", "#bcae90"],
  clothBlue: ["paint", "#37536f"],
  clothGreen: ["paint", "#6d7f88"],
  film: ["paint", "#a5b6be"],
  ice: ["paint", "#7cc4dc"],
  // sprayed machine paint: catches the ceiling lights
  housing: ["gloss", "#b9c1c6"],
  housingDark: ["gloss", "#5d6871"],
  white: ["gloss", "#ccd3d6"],
  cobalt: ["gloss", "#1c4f96"],
  cobaltDark: ["gloss", "#143a70"],
  blue: ["gloss", "#23589f"],
  amber: ["gloss", "#e0981c"],
  amberDark: ["gloss", "#8c5a10"],
  red: ["gloss", "#a2392b"],
  slate: ["gloss", "#4f6f8c"],
  slateDark: ["gloss", "#3b566f"],
  board: ["gloss", "#17503d"],
  // metal
  steel: ["metal", "#9fa9b0"],
  steelDark: ["metal", "#4a555d"],
  copper: ["metal", "#c47a4c"],
  brass: ["metal", "#cfa256"],
  // polished: ground shafts, stainless vessels and pipes
  silver: ["chrome", "#dfe5e8"],
  // transparent
  glass: ["glass", "#a4c6d6"],
  // light sources and screens
  lamp: ["emit", "#eaf4ff"],
  lampWarm: ["emit", "#ffc27a"],
  screen: ["emit", "#123247"],
  screenLine: ["emit", "#8fd3ea"],
  iceLight: ["emit", "#8fdcf4"],
  amberLight: ["emit", "#ffb02e"],
  greenLight: ["emit", "#58d6a0"],
} as const satisfies Record<string, readonly [Finish, string]>;

export type Finish = "paint" | "gloss" | "metal" | "chrome" | "glass" | "emit";
export type Colour = keyof typeof palette;
