/** One continuous take: over the plant, past the vessels, along the robot line and into the machining centre. */
export const FPS = 30, LENGTH = 14.8;
const CNC = [0, 0, -5.95];
/** t, eye, target, field of view (wide, tall), focus distance, lens */
const keys = [
  [0, [-29, 11.4, 32], [-4, 1.4, -2], 34, 50, 38, 0.12],
  [2.6, [-23.6, 8.4, 22.3], [-7.4, 1.8, 0], 36, 52, 26, 0.09],
  [4.9, [-18.2, 2.2, 10.6], [-9, 2.4, 3.6], 42, 57, 10, 0.05],
  [6.4, [-17.9, 1.75, 4.2], [-8.2, 2.2, 0.6], 44, 60, 9, 0.045],
  [7.8, [-12.4, 1.6, 0.5], [-4.7, 1.9, -3.4], 42, 58, 7, 0.045],
  [9.3, [-6.2, 1.55, 0.5], [-3.0, 1.8, -4.7], 40, 56, 5, 0.04],
  [10.8, [-1.0, 1.75, -1.3], [-0.3, 1.45, -5.85], 36, 50, 4.6, 0.025],
  [12.8, [0.55, 1.8, -2.2], [-0.42, 1.45, -5.83], 31, 42, 3.65, 0.018],
  [14.8, [1.45, 1.75, -2.9], [-0.4, 1.42, -5.83], 28, 37, 3.35, 0.018],
];
/** Natural cubic spline: position, speed and acceleration are all continuous. */
function spline(xs, ys) {
  const n = xs.length, m = Array(n).fill(0), c = Array(n).fill(0), d = Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const a = xs[i] - xs[i - 1], b = xs[i + 1] - xs[i], p = 2 * (a + b) - a * c[i - 1];
    c[i] = b / p;
    d[i] = (6 * ((ys[i + 1] - ys[i]) / b - (ys[i] - ys[i - 1]) / a) - a * d[i - 1]) / p;
  }
  for (let i = n - 2; i > 0; i--) m[i] = d[i] - c[i] * m[i + 1];
  return (x) => {
    let i = 0; while (i < n - 2 && x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], a = (xs[i + 1] - x) / h, b = 1 - a;
    return a * ys[i] + b * ys[i + 1] + (((a ** 3 - a) * m[i] + (b ** 3 - b) * m[i + 1]) * h * h) / 6;
  };
}
const xs = keys.map((k) => k[0]);
const tr = [0, 1, 2].map((a) => spline(xs, keys.map((k) => k[1][a]))), lk = [0, 1, 2].map((a) => spline(xs, keys.map((k) => k[2][a])));
const [wide, tall, foc, lens] = [3, 4, 5, 6].map((j) => spline(xs, keys.map((k) => (j > 4 ? Math.log(k[j]) : k[j]))));
const ease = (t, a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * x * (x * (x * 6 - 15) + 10); };
const mix = (a, b, k) => a + (b - a) * k;

const warm = "#ffc68a", cool = "#bfe0ff", blue = "#8fcaff";
/** Lights with the moments they come up and go down. */
const spots = [
  [{ at: [-8, 15, 14], to: [-6, 0, 2], power: 2600, angle: 0.6, color: warm }, -2, -1, 2.6, 4.6],
  [{ at: [-26, 14, -2], to: [-24, 0, 4], power: 1500, angle: 0.7, color: cool }, -2, -1, 2.6, 4.6],
  [{ at: [14, 15, 12], to: [12, 0, 6], power: 1800, angle: 0.7, color: cool }, -2, -1, 2.6, 4.6],
  [{ at: [-3, 8, 9], to: [-9, 1.2, 4], power: 230, angle: 0.6, color: warm }, 2.4, 4.4, 5.6, 6.9],
  [{ at: [-18, 7, 0], to: [-10, 1.5, 4], power: 650, angle: 0.6, color: blue }, 2.4, 4.4, 5.6, 6.9],
  [{ at: [-9, 7, -8], to: [-4.6, 1, -3.3], power: 900, angle: 0.5, color: blue }, 4.8, 6.6, 20, 21],
  [{ at: [1.5, 5.5, 2.5], to: [-4.6, 1.2, -3.3], power: 330, angle: 0.36, color: warm }, 4.8, 6.6, 20, 21],
  [{ at: [-3, 6.5, 0.5], to: [0.6, 1, -5.6], power: 300, angle: 0.4, color: cool }, 6.8, 8.6, 20, 21],
];
const beams = [-27, -18, -9, 1, 11, 20, 29].flatMap((x) => [-14, -6, 1.5].map((z) => ({ at: [x, 8.6, z], to: [x, 0, z], r0: 0.42, r1: 3.4, power: 0.085, lamp: 10 })));
const fogA = { color: "#1b4257", density: 0.0095, power: 0.7 };

export const stages = {
  hall: { roof: true, fog: { ...fogA }, beams, spots: spots.map((s) => s[0]), bloom: { strength: 0.34, radius: 0.75, threshold: 1.3 } },
  holo: { machine: "cnc-machining-centre", bg: false, bloom: { strength: 0.3, radius: 0.7, threshold: 1.6 }, points: [{ at: [-0.05, 1.5, 0.5], color: "#ffb26b", power: 0.6 }] },
};
/** The plant dissolves into the same machine, seen from the same place, in the studio. */
export const DISSOLVE = [10.2, 11.2];
export const blend = (t) => ease(t, ...DISSOLVE);
export const fade = (t) => Math.min(1, t / 0.4 + 0.05) * (1 - ease(t, LENGTH - 0.45, LENGTH));

export function view(t, stage, portrait) {
  const eye = tr.map((f) => f(t)), at = lk.map((f) => f(t));
  const base = { eye, at, fov: (portrait ? tall : wide)(t), focusAt: Math.exp(foc(t)), lens: Math.exp(lens(t)), time: t + 24.8, shutter: 0.5 / FPS, seed: Math.round(t * FPS) % 97 };
  const k = ease(t, 2.4, 5);
  if (stage === "holo") {
    const off = (p) => p.map((v, i) => v - CNC[i]);
    return { ...base, eye: off(eye), at: off(at), scan: ease(t, 10.5, 12.6), hemi: 0.35, sun: 0.4, env: 0.8, mirror: 1.2, bloom: { strength: 0.3 }, grade: { exposure: 1.25 } };
  }
  return {
    ...base, hemi: mix(0.75, 0.38, k), sun: mix(0.42, 0.13, k), env: mix(0.95, 0.6, k), pools: mix(1.9, 0.4, k), mirror: mix(1.6, 1.2, k),
    fog: { color: k < 0.5 ? "#1b4257" : "#1b4257", density: mix(0.0095, 0.02, k), power: mix(0.7, 0.42, k) }, cover: ease(t, 2.9, 4.4),
    spotWeights: spots.map(([, a, b, c, d]) => ease(t, a, b) * (1 - ease(t, c, d))), bloom: { strength: mix(0.4, 0.3, k) }, grade: { exposure: mix(1.3, 1.12, k) },
  };
}
