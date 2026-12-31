import { create } from "zustand";
import type { MachineView } from "@/features/showcase/data/schema";
import type { CameraCommand } from "./factory-store";

export interface ViewerState {
  view: MachineView;
  /** Cutting plane, 0 at the front of the machine and 100 at the back. */
  cut: number;
  /** Opened point of interest. */
  spot: string | null;
  /** Reading of every axis, by name. */
  axes: Record<string, number>;
}
interface ViewerStore extends ViewerState {
  command: { type: CameraCommand; n: number } | null;
  set: (to: Partial<ViewerState>) => void;
  setAxis: (axis: string, value: number) => void;
  send: (type: CameraCommand) => void;
}

export const useViewerStore = create<ViewerStore>((set) => ({
  view: "solid",
  cut: 38,
  spot: null,
  axes: {},
  command: null,
  set: (to) => set(to),
  setAxis: (axis, value) => set((s) => ({ axes: { ...s.axes, [axis]: value } })),
  send: (type) => set((s) => ({ command: { type, n: (s.command?.n ?? 0) + 1 } })),
}));
