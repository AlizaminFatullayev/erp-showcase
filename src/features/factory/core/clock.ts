/**
 * Time for machinery. It only advances while the stage is on screen and the visitor
 * is active, so a paused factory freezes mid-stroke and resumes without a jump.
 */
export const factoryClock = { t: 0 };

/** Positions of hotspots in world space, written by the scene, read by the HTML overlay. */
export const partAnchors = new Map<string, { x: number; y: number; z: number }>();

/** Scroll-driven values, written by ScrollTrigger outside React and read while drawing. */
export const stageMotion = {
  /** 0 to 1 while the hero scrolls away. */
  hero: 0,
  /** 0 roof in place, 1 roof lifted away. */
  roof: 0,
  /** 0 to 9, fractional position along the material journey. */
  journey: 0,
  invalidate: () => {},
};

/** Hotspot buttons live in the DOM; the projector inside the canvas positions them here. */
export const hotspotElements = new Map<string, HTMLElement>();
