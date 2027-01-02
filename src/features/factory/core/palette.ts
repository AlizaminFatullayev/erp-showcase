/**
 * Surface colours for procedural geometry, grouped by finish. Warm white, slate and bare
 * steel carry the plant, brass marks safety; `ice` marks what the system knows about.
 */
export const palette = {
  // matte: floors, rubber, cardboard, cloth
  graphite: ["paint", "#25282b"],
  charcoal: ["paint", "#15171a"],
  rubber: ["paint", "#0b0d0f"],
  concrete: ["paint", "#565c61"],
  concreteDark: ["paint", "#3a4046"],
  /** Marked traffic lanes. */
  lane: ["paint", "#3d434a"],
  wall: ["paint", "#2b3036"],
  wood: ["paint", "#94765a"],
  woodDark: ["paint", "#6a523d"],
  carton: ["paint", "#a68a6a"],
  cartonLight: ["paint", "#b29a7c"],
  asphalt: ["paint", "#12171b"],
  line: ["paint", "#aab4ba"],
  brick: ["paint", "#8d4c3a"],
  cloth: ["paint", "#bcae90"],
  clothBlue: ["paint", "#4a5664"],
  clothGreen: ["paint", "#747d82"],
  film: ["paint", "#a9b0b4"],
  ice: ["paint", "#b9c0c5"],
  // sprayed machine paint: catches the ceiling lights
  housing: ["gloss", "#c6c8ca"],
  housingDark: ["gloss", "#62676c"],
  white: ["gloss", "#d6d7d9"],
  cobalt: ["gloss", "#33414f"],
  cobaltDark: ["gloss", "#26313c"],
  blue: ["gloss", "#4a5a6b"],
  amber: ["gloss", "#b98d4e"],
  amberDark: ["gloss", "#76592f"],
  red: ["gloss", "#8f3f35"],
  slate: ["gloss", "#66727d"],
  slateDark: ["gloss", "#4b555f"],
  board: ["gloss", "#2f4a40"],
  // metal
  steel: ["metal", "#a4a9ad"],
  steelDark: ["metal", "#4e5358"],
  copper: ["metal", "#b0785a"],
  brass: ["metal", "#bd9d66"],
  // polished: ground shafts, stainless vessels and pipes
  silver: ["chrome", "#e2e4e6"],
  // transparent
  glass: ["glass", "#b3bec4"],
  // light sources and screens
  lamp: ["emit", "#f4f5f6"],
  lampWarm: ["emit", "#f0d0a6"],
  screen: ["emit", "#1f262b"],
  screenLine: ["emit", "#6f7d87"],
  iceLight: ["emit", "#dfe3e6"],
  amberLight: ["emit", "#dcb679"],
  greenLight: ["emit", "#93bfa3"],
} as const satisfies Record<string, readonly [Finish, string]>;

export type Finish = "paint" | "gloss" | "metal" | "chrome" | "glass" | "emit";
export type Colour = keyof typeof palette;
