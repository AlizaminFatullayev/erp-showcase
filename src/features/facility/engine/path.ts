import type { Vec3 } from "../types";

/** Point and heading along a polyline, by distance. Corners are rounded by looking a little ahead. */
export class Path {
  readonly length: number;
  private at: number[] = [0];
  constructor(
    private pts: readonly Vec3[],
    private closed = false,
  ) {
    const n = pts.length + (closed ? 1 : 0);
    for (let i = 1; i < n; i++) {
      const [a, b] = [pts[i - 1], pts[i % pts.length]];
      this.at.push(this.at[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
    }
    this.length = this.at[this.at.length - 1];
  }
  private raw(d: number): [number, number, number] {
    const L = this.length;
    const q = this.closed ? ((d % L) + L) % L : Math.max(0, Math.min(L, d));
    let i = 1;
    while (i < this.at.length - 1 && this.at[i] < q) i++;
    const k = (q - this.at[i - 1]) / Math.max(1e-6, this.at[i] - this.at[i - 1]);
    const [a, b] = [this.pts[i - 1], this.pts[i % this.pts.length]];
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  }
  /** Position and heading (rotation about y that turns +x into the direction of travel). */
  sample(d: number, round = 1.1): { p: [number, number, number]; ry: number } {
    const a = this.raw(d - round);
    const b = this.raw(d + round);
    const m = this.raw(d);
    const p: [number, number, number] = [(a[0] + b[0] + 2 * m[0]) / 4, (a[1] + b[1] + 2 * m[1]) / 4, (a[2] + b[2] + 2 * m[2]) / 4];
    return { p, ry: Math.atan2(-(b[2] - a[2]), b[0] - a[0]) };
  }
}
export const smooth = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * c * (c * (c * 6 - 15) + 10);
};
