import { create } from "zustand";
import type { StagePhase, ZoneId } from "@/features/factory/types";

export type CameraCommand = "zoom-in" | "zoom-out" | "reset" | "left" | "right";

interface FactoryState {
  phase: StagePhase;
  hovered: ZoneId | null;
  selected: ZoneId | null;
  /** The selected zone is open as its own scene. */
  inspecting: boolean;
  part: string | null;
  hoveredPart: string | null;
  exploded: boolean;
  journeyStep: number;
  /** One-shot camera requests from HTML controls; `n` makes repeats distinct. */
  command: { type: CameraCommand; n: number } | null;

  setPhase: (phase: StagePhase) => void;
  setJourneyStep: (step: number) => void;
  hover: (zone: ZoneId | null) => void;
  select: (zone: ZoneId | null) => void;
  inspect: (zone: ZoneId) => void;
  /** Leaves the inspection scene and keeps the zone selected in the overview. */
  exitInspect: () => void;
  selectPart: (part: string | null) => void;
  hoverPart: (part: string | null) => void;
  setExploded: (exploded: boolean) => void;
  send: (type: CameraCommand) => void;
  reset: () => void;
}

const initial = {
  phase: "hero" as StagePhase,
  hovered: null,
  selected: null,
  inspecting: false,
  part: null,
  hoveredPart: null,
  exploded: false,
  journeyStep: 0,
  command: null,
};

const closed = { part: null, hoveredPart: null, exploded: false, hovered: null };

export const useFactoryStore = create<FactoryState>((set) => ({
  ...initial,
  setPhase: (phase) => set((s) => (s.phase === phase ? s : { phase, hovered: null })),
  setJourneyStep: (journeyStep) => set({ journeyStep }),
  hover: (hovered) => set((s) => (s.hovered === hovered ? s : { hovered })),
  select: (selected) => set({ ...closed, selected, inspecting: false }),
  inspect: (selected) => set({ ...closed, selected, inspecting: true }),
  exitInspect: () => set({ ...closed, inspecting: false }),
  selectPart: (part) => set({ part }),
  hoverPart: (hoveredPart) => set((s) => (s.hoveredPart === hoveredPart ? s : { hoveredPart })),
  setExploded: (exploded) => set({ exploded }),
  send: (type) => set((s) => ({ command: { type, n: (s.command?.n ?? 0) + 1 } })),
  reset: () => set(initial),
}));
