/** Surface colours for procedural geometry, grouped by finish. */
export const palette = {
  // painted / matte
  graphite: ["paint", "#23282b"],
  charcoal: ["paint", "#15181a"],
  rubber: ["paint", "#0e1011"],
  housing: ["paint", "#c9cdca"],
  housingDark: ["paint", "#6d7577"],
  white: ["paint", "#e6e7e2"],
  green: ["paint", "#4d6b57"],
  greenDark: ["paint", "#35503f"],
  amber: ["paint", "#d08a1e"],
  amberDark: ["paint", "#8f5b12"],
  blue: ["paint", "#35607c"],
  red: ["paint", "#8e3b2c"],
  concrete: ["paint", "#8d918e"],
  concreteDark: ["paint", "#686e6d"],
  wall: ["paint", "#4a5153"],
  wood: ["paint", "#a47c4c"],
  woodDark: ["paint", "#775530"],
  carton: ["paint", "#b58d5c"],
  cartonLight: ["paint", "#c9a676"],
  lime: ["paint", "#c6f432"],
  film: ["paint", "#aebcc0"],
  asphalt: ["paint", "#1b1f20"],
  line: ["paint", "#b9bdb4"],
  brick: ["paint", "#96503b"],
  cloth: ["paint", "#c3b594"],
  clothBlue: ["paint", "#3f5a70"],
  clothGreen: ["paint", "#71877a"],
  board: ["paint", "#1d5742"],
  // metal
  steel: ["metal", "#a9b0b2"],
  steelDark: ["metal", "#555d60"],
  silver: ["metal", "#d5d9da"],
  copper: ["metal", "#b0714a"],
  // transparent
  glass: ["glass", "#9fc1c4"],
  // light sources and screens
  lamp: ["emit", "#fff4dc"],
  screen: ["emit", "#1f4a55"],
  screenLine: ["emit", "#8fd3d8"],
  limeLight: ["emit", "#c6f432"],
  amberLight: ["emit", "#ffb02e"],
  greenLight: ["emit", "#58d68a"],
} as const satisfies Record<string, readonly [Finish, string]>;

export type Finish = "paint" | "metal" | "glass" | "emit";
export type Colour = keyof typeof palette;
