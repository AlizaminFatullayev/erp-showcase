import { create } from "zustand";
import type { CameraCommand } from "./factory-store";

/** Closed machine, covers turned to hologram, or everything as hologram. */
export type MachineView = "solid" | "xray" | "hologram";

interface MachineState {
  view: MachineView;
  /** Selected and hovered subsystem. */
  system: string | null;
  hovered: string | null;
  exploded: boolean;
  playing: boolean;
  step: number;
  command: { type: CameraCommand; n: number } | null;
  setView: (view: MachineView) => void;
  select: (system: string | null) => void;
  hover: (system: string | null) => void;
  setExploded: (exploded: boolean) => void;
  setPlaying: (playing: boolean) => void;
  setStep: (step: number) => void;
  send: (type: CameraCommand) => void;
  open: (playing: boolean) => void;
}

const initial = { view: "xray" as MachineView, system: null, hovered: null, exploded: false, playing: true, step: 0, command: null };

export const useMachineStore = create<MachineState>((set) => ({
  ...initial,
  setView: (view) => set({ view }),
  select: (system) => set({ system }),
  hover: (hovered) => set((s) => (s.hovered === hovered ? s : { hovered })),
  setExploded: (exploded) => set({ exploded }),
  setPlaying: (playing) => set({ playing }),
  setStep: (step) => set((s) => (s.step === step ? s : { step })),
  send: (type) => set((s) => ({ command: { type, n: (s.command?.n ?? 0) + 1 } })),
  open: (playing) => set({ ...initial, playing }),
}));

/** Continuous values, written by controls and tweens, read while drawing. */
export const machineMotion = {
  /** Seconds since the cycle first started. */
  t: 0,
  /** Where the visitor has put the scan line, 0 to 1. */
  scan: 0.7,
  explode: 0,
  invalidate: () => {},
};

/** Callout buttons and their leader lines, positioned by the canvas. */
export const calloutElements = new Map<string, { label: HTMLElement; line: SVGPolylineElement; dot: SVGCircleElement }>();
