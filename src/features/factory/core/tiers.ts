import type { Quality } from "../types";

/** How much the scene spends per frame. The first entry is the full picture. */
export interface Tier {
  /** Highest pixel ratio. Fill is the largest cost by far, so this moves first. */
  dpr: number;
  /** Size of the floor reflection relative to the picture; 0 turns it off. */
  mirror: number;
  bloom: boolean;
  samples: number;
  /** Shadows follow moving machinery. Otherwise they are drawn once and kept. */
  liveShadows: boolean;
}

const high: Tier[] = [
  { dpr: 1.5, mirror: 0.5, bloom: true, samples: 4, liveShadows: true },
  { dpr: 1.2, mirror: 0.4, bloom: true, samples: 4, liveShadows: false },
  { dpr: 1, mirror: 0.3, bloom: false, samples: 4, liveShadows: false },
  { dpr: 1, mirror: 0, bloom: false, samples: 2, liveShadows: false },
  { dpr: 0.75, mirror: 0, bloom: false, samples: 2, liveShadows: false },
];

const low: Tier[] = [
  { dpr: 1.6, mirror: 0, bloom: false, samples: 0, liveShadows: false },
  { dpr: 1.25, mirror: 0, bloom: false, samples: 0, liveShadows: false },
  { dpr: 1, mirror: 0, bloom: false, samples: 0, liveShadows: false },
  { dpr: 0.75, mirror: 0, bloom: false, samples: 0, liveShadows: false },
];

export const tiers = (quality: Quality) => (quality === "high" ? high : low);
