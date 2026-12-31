import type { ViewerState } from "@/store/viewer-store";
import type { Machine } from "../data/schema";

export type Camera = [azimuth: number, polar: number, distance: number];
const views = ["solid", "xray", "section", "envelope"] as const;
const within = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export const restingAxes = (m: Pick<Machine, "kinematics">) => Object.fromEntries((m.kinematics ?? []).map((k) => [k.axis, k.home]));

/** Reads ?view=&cut=&spot=&pose=&cam=. Numbers outside the machine's limits are brought back inside. */
export function readViewer(search: string, m: Pick<Machine, "kinematics" | "hotspots">): ViewerState & { camera: Camera | null } {
  const q = new URLSearchParams(search);
  const numbers = (key: string) => (q.get(key) ?? "").split(",").filter(Boolean).map(Number);
  const pose = numbers("pose");
  const cam = numbers("cam");
  const cut = Number(q.get("cut") ?? 38);
  return {
    view: views.find((v) => v === q.get("view")) ?? "solid",
    cut: Number.isFinite(cut) ? within(Math.round(cut), 0, 100) : 38,
    spot: m.hotspots.find((h) => h.id === q.get("spot"))?.id ?? null,
    axes: Object.fromEntries((m.kinematics ?? []).map((k, i) => [k.axis, Number.isFinite(pose[i]) ? within(pose[i], k.min, k.max) : k.home])),
    camera: cam.length === 3 && cam.every(Number.isFinite) ? [cam[0], within(cam[1], 0.25, 1.5), within(cam[2], 1, 60)] : null,
  };
}

export function viewerUrl(s: ViewerState, m: Pick<Machine, "kinematics">, camera?: Camera): string {
  const url = new URL(window.location.href);
  const put = (key: string, value: string | null) => (value ? url.searchParams.set(key, value) : url.searchParams.delete(key));
  const axes = m.kinematics ?? [];
  put("view", s.view === "solid" ? null : s.view);
  put("cut", s.view === "section" ? String(s.cut) : null);
  put("spot", s.spot);
  put("pose", axes.some((k) => s.axes[k.axis] !== k.home) ? axes.map((k) => s.axes[k.axis]).join() : null);
  put("cam", camera ? camera.map((v) => v.toFixed(2)).join() : null);
  // commas are readable and allowed in a query
  return url.href.replace(/%2C/g, ",");
}
