const S = 56;
const L = { width: 1920, height: 1080, samples: S }, T = { width: 1080, height: 1920, samples: S };
const haze = { color: "#16303f", density: 0.022, power: 0.55 };
const hall = { roof: true, hemi: 0.35, sun: 0.12, env: 0.55, pools: 0.35, fog: haze };
const lamps = (xs, zs, o = {}) => xs.flatMap((x) => zs.map((z) => ({ at: [x, 8.6, z], to: [x, 0, z], r0: 0.42, r1: 3.2, power: 0.09, ...o })));
const both = (name, base, l, t) => ({ [`${name}-L`]: { ...L, ...base, ...l }, [`${name}-T`]: { ...T, ...base, ...t } });
const cool = "#bfe0ff", warm = "#ffc68a";
const tanks = { ...hall, bloom: { strength: 0.26, radius: 0.7, threshold: 1.4 }, focus: [-9.6, 2, 4.9], lens: 0.05, time: 3, beams: lamps([-18, -9, 1, 11], [-14, -6, 1.5]),
  spots: [{ at: [-3, 8, 9], to: [-9, 1.2, 4], power: 210, angle: 0.6, color: warm }, { at: [-18, 7, 0], to: [-10, 1.5, 4], power: 650, angle: 0.6, color: "#8fcaff" }] };
const robot = { ...hall, focus: [-4.6, 1.8, -3.2], lens: 0.06, time: 3, beams: lamps([-16, -9, -1], [-13, -7.5]),
  spots: [{ at: [-9, 7, -8], to: [-4.6, 1, -3.3], power: 900, angle: 0.5, color: "#8fcaff" }, { at: [1.5, 5.5, 2.5], to: [-4.6, 1.2, -3.3], power: 330, angle: 0.36, color: warm }] };
const fork = { ...hall, focus: [-27.6, 1.3, -10.4], lens: 0.05, time: 4.6, beams: lamps([-31, -24, -16], [-13, -5]),
  spots: [{ at: [-22, 7, -8], to: [-28, 0.5, -11], power: 650, angle: 0.55, color: warm }, { at: [-34, 6, -5], to: [-27, 0.8, -10.5], power: 420, angle: 0.4, color: "#8fcaff" }, { at: [-25.9, 1.4, -10.4], to: [-18, 0.2, -10.4], power: 220, angle: 0.4, color: "#fff0d8", shadow: false }] };
const plant = { roof: false, hemi: 0.75, sun: 0.42, env: 0.95, pools: 1.9, mirror: 1.6, fog: { color: "#1b4257", density: 0.0095, power: 0.7 }, lens: 0.16, time: 3, focus: [-6, 1, 2],
  beams: lamps([-27, -15, -4, 7, 18, 29], [-13, -3], { power: 0.085, r1: 4, lamp: 12 }), bloom: { strength: 0.4, radius: 0.8, threshold: 1.2 },
  spots: [{ at: [-8, 15, 14], to: [-6, 0, 2], power: 2600, angle: 0.6, color: warm }, { at: [-26, 14, -2], to: [-24, 0, 4], power: 1500, angle: 0.7, color: cool }, { at: [14, 15, 12], to: [12, 0, 6], power: 1800, angle: 0.7, color: cool }], grade: { exposure: 1.3 } };
const holo = { machine: "cnc-machining-centre", scan: 1, fov: 28, lens: 0.022, time: 5, hemi: 0.35, sun: 0.4, env: 0.8, bg: false, focus: [-0.3, 1.35, 0.2], bloom: { strength: 0.3, radius: 0.7, threshold: 1.6 },
  points: [{ at: [-0.05, 1.5, 0.5], color: "#ffb26b", power: 0.9 }], grade: { exposure: 1.25 } };
export const shots = {
  ...both("1-plant", plant, { eye: [-27, 10.5, 30], at: [-1.5, 1.9, -3], fov: 34 }, { eye: [-22, 13, 33], at: [-4, 0.6, -1], fov: 47 }),
  ...both("2-tanks", tanks, { eye: [-16.5, 1.3, 10.6], at: [-8.4, 2.6, 3.4], fov: 40 }, { eye: [-15.5, 1.2, 10.4], at: [-9.8, 3.2, 3.8], fov: 58 }),
  ...both("3-robot", robot, { eye: [-7.4, 1.15, 2.0], at: [-3.7, 1.9, -4.4], fov: 38 }, { eye: [-6.2, 1.1, 2.4], at: [-4.7, 2.3, -4], fov: 56 }),
  ...both("4-fork", fork, { eye: [-33.4, 0.9, -8.7], at: [-25, 2.1, -11.2], fov: 36 }, { eye: [-33, 0.9, -8.9], at: [-26.8, 2.7, -10.7], fov: 56 }),
  ...both("5-holo", holo, { eye: [1.2, 1.8, 4.3], at: [-0.35, 1.38, 0.1] }, { eye: [1.6, 1.85, 4.3], at: [-0.35, 1.45, 0.1], fov: 34 }),
};
