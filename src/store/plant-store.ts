import { create } from "zustand";
import type { CameraCommand } from "./factory-store";
import { nothing, type PlantState, type Selection } from "@/features/showcase/lib/selection";

interface PlantStore extends PlantState {
  hovered: string | null;
  command: { type: CameraCommand; n: number } | null;
  select: (to: Partial<Selection>) => void;
  hover: (key: string | null) => void;
  setView: (view: PlantState["view"]) => void;
  /** Goes to a tour stop with the place it shows. */
  goTo: (stop: number, at: Selection) => void;
  endTour: () => void;
  send: (type: CameraCommand) => void;
  restore: (state: PlantState) => void;
}

export const usePlantStore = create<PlantStore>((set) => ({
  ...nothing,
  view: "plan",
  tour: null,
  hovered: null,
  command: null,
  // Choosing something by hand leaves the tour.
  select: (to) => set({ ...nothing, ...to, tour: null }),
  hover: (hovered) => set((s) => (s.hovered === hovered ? s : { hovered })),
  setView: (view) => set({ view }),
  goTo: (tour, at) => set({ ...at, tour }),
  endTour: () => set({ ...nothing, tour: null }),
  send: (type) => set((s) => ({ command: { type, n: (s.command?.n ?? 0) + 1 } })),
  restore: (state) => set({ ...state, hovered: null }),
}));
