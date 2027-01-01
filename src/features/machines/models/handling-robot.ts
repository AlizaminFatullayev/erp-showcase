import type { BuildFn } from "@/features/factory/core/builder";
import type { MachineModel, MachineNode } from "../types";
import { bearing, ease, panel, servo } from "./kit";

export const ROBOT_CYCLE = 6;

/** Cycloidal reducer: ring, pins and two eccentric discs, turning about the given axis at the origin. */
const reducer = (b: Parameters<BuildFn>[0], r: number, axis: "y" | "z") =>
  b.turn([0, 0, 0], axis === "z" ? [Math.PI / 2, 0, 0] : [0, 0, 0], () => {
    b.torus("steelDark", r, r * 0.09, 0, -r * 0.2, 0, "y");
    b.torus("steelDark", r, r * 0.09, 0, r * 0.2, 0, "y");
    for (let i = 0; i < 20; i++) b.cyl("silver", r * 0.055, r * 0.4, Math.cos(i * 0.31416) * r * 0.93, -r * 0.2, Math.sin(i * 0.31416) * r * 0.93, { seg: 8 });
    for (const [k, y] of [[1, -0.14], [-1, 0.02]] as const) {
      const n = 57;
      const pts: [number, number][] = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const q = r * (0.8 + 0.045 * Math.cos(a * 19));
        pts.push([Math.cos(a) * q + k * r * 0.03, Math.sin(a) * q]);
      }
      b.turn([0, y * r + r * 0.06, 0], [Math.PI / 2, 0, 0], () => b.prism(k > 0 ? "brass" : "copper", pts, r * 0.12));
    }
    b.cyl("silver", r * 0.24, r * 0.7, 0, -r * 0.35, 0, { seg: 18 });
  });

const foot: BuildFn = (b) => {
  if (b.part("robot.foot")) return;
  b.cyl("graphite", 0.52, 0.12, 0, 0, 0, { seg: 32 });
  for (let i = 0; i < 8; i++) b.cyl("steel", 0.028, 0.05, Math.cos(i * 0.785) * 0.46, 0.1, Math.sin(i * 0.785) * 0.46, { seg: 6 });
};
const footCasting: BuildFn = (b) => {
  if (b.part("robot.casting")) return;
  b.cyl("charcoal", 0.4, 0.4, 0, 0.12, 0, { seg: 32, open: true });
  b.box("charcoal", 0.3, 0.22, 0.3, -0.42, 0.14, 0, { ch: 0.03 });
};
const j1Drive: BuildFn = (b) => {
  b.at(0, 0.42, 0, 0, () => reducer(b, 0.27, "y"));
  servo(b, "y", [0, 0.32, 0], { r: 0.085, len: 0.18, dir: -1 });
};
const turret: BuildFn = (b) => {
  if (b.part("robot.turret")) return;
  b.cyl("amber", 0.38, 0.35, 0, 0, 0, { seg: 32 });
  b.box("amber", 0.5, 0.6, 0.52, 0.05, 0.25, 0, { ch: 0.09 });
  b.cyl("graphite", 0.25, 0.66, 0.1, 0.62, 0, { axis: "z", seg: 32 });
};
const j2Drive: BuildFn = (b) => {
  b.turn([0.1, 0.62, 0.2], [0, 0, 0], () => reducer(b, 0.19, "z"));
  servo(b, "z", [0.1, 0.62, -0.02], { r: 0.095, len: 0.24, dir: -1 });
  bearing(b, "z", 0.17, [0.1, 0.62, 0.3]);
};
const lowerArm: BuildFn = (b) => {
  if (b.part("robot.lower")) return;
  b.box("amber", 0.3, 1.5, 0.28, 0, 0, 0, { ch: 0.07 });
  b.cyl("graphite", 0.21, 0.46, 0, 1.5, 0, { axis: "z", seg: 32 });
};
const dressPack: BuildFn = (b) => {
  b.pipe("charcoal", 0.035, [[-0.17, 0.1, 0.1], [-0.2, 0.75, 0.12], [-0.17, 1.45, 0.1]], { bend: 0.3 });
  for (const y of [0.35, 1.1]) b.box("steelDark", 0.05, 0.05, 0.12, -0.17, y, 0.1);
};
const lowerInside: BuildFn = (b) => {
  b.pipe("copper", 0.012, [[0.05, 0.1, 0], [0.05, 1.35, 0]]);
  b.pipe("iceLight", 0.006, [[0.0, 0.1, 0.04], [0.0, 1.35, 0.04]]);
  b.pipe("rubber", 0.018, [[-0.05, 0.1, -0.03], [-0.05, 1.35, -0.03]]);
};
const j3Drive: BuildFn = (b) => {
  b.at(0, 1.5, 0.12, 0, () => reducer(b, 0.155, "z"));
  servo(b, "z", [0, 1.5, -0.04], { r: 0.08, len: 0.2, dir: -1 });
};
const upperArm: BuildFn = (b) => {
  if (b.part("robot.upper")) return;
  b.box("amber", 0.34, 0.3, 0.3, 0, -0.15, 0, { ch: 0.06 });
  b.cyl("amber", 0.13, 1.1, 0.66, 0, 0, { axis: "x", seg: 28 });
  b.cyl("graphite", 0.15, 0.2, 1.3, 0, 0, { axis: "x", seg: 28 });
};
const wristDrive: BuildFn = (b) => {
  for (const [x, z] of [[-0.16, 0.06], [-0.16, -0.06], [-0.16, 0]] as const) servo(b, "x", [x, z === 0 ? 0.09 : -0.04, z], { r: 0.045, len: 0.16, dir: -1 });
  b.cyl("silver", 0.03, 1.32, 0.56, 0, 0, { axis: "x", seg: 16 });
  b.cyl("steel", 0.058, 1.2, 0.62, 0, 0, { axis: "x", seg: 20, open: true });
  for (const x of [0.2, 0.75, 1.12]) bearing(b, "x", 0.095, [x, 0, 0]);
  b.turn([1.3, 0, 0], [0, 0, -Math.PI / 2], () => reducer(b, 0.1, "y"));
};
const wristHub: BuildFn = (b) => {
  b.cyl("steel", 0.08, 0.2, 0, -0.2, 0, { seg: 24 });
  b.cyl("steelDark", 0.095, 0.03, 0, -0.22, 0, { seg: 24 });
};
const gripper: BuildFn = (b) => {
  b.box("steelDark", 0.42, 0.06, 0.3, 0, -0.28, 0, { ch: 0.01 });
  b.box("silver", 0.38, 0.025, 0.05, 0, -0.3, 0);
  b.cyl("steel", 0.028, 0.14, 0, -0.25, 0.12, { axis: "x", seg: 12 });
  b.cyl("steel", 0.028, 0.14, 0, -0.25, -0.12, { axis: "x", seg: 12 });
};
const jawBuild = (s: number): BuildFn => (b) => {
  b.box("steelDark", 0.04, 0.19, 0.22, s * 0.17, -0.47, 0, { ch: 0.008 });
  b.box("rubber", 0.012, 0.12, 0.18, s * 0.146, -0.46, 0);
};
const controller: BuildFn = (b) => {
  b.at(-1.3, 0, -0.75, 0.5, () => {
    b.box("housing", 0.66, 1.0, 0.5, 0, 0.06, 0, { ch: 0.03 });
    b.box("graphite", 0.62, 0.06, 0.46, 0, 0, 0);
    for (let i = 0; i < 6; i++) b.box("housingDark", 0.4, 0.02, 0.01, 0, 0.2 + i * 0.05, 0.255);
    b.turn([0, 0.62, 0.27], [0, 0, 0], () => panel(b, 0.3, 0.36));
  });
  b.pipe("charcoal", 0.03, [[-1.2, 0.05, -0.5], [-0.9, 0.03, -0.1], [-0.5, 0.2, 0]], { bend: 0.15 });
};

function angles(t: number, sweep: number) {
  const c = (((t / ROBOT_CYCLE) % 1) + 1) % 1 * 2;
  const side = c < 1 ? smooth(c) : 1 - smooth(c - 1);
  const within = c % 1;
  const dip = Math.max(0, 1 - Math.abs(within < 0.5 ? within : within - 1) / 0.16);
  const reach = smooth(dip);
  const a = -0.35 - reach * 0.42;
  const b = 0.18 - reach * 0.2;
  return { turn: (side - 0.5) * 2 * sweep, a, b, grip: c > 0.02 && c < 1.0 ? 1 : 0 };
}
const smooth = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * c * (c * (c * 6 - 15) + 10);
};
const grip = (t: number) => {
  const c = (((t / ROBOT_CYCLE) % 1) + 1) % 1 * 2;
  return ease(c / 0.06) * (1 - ease((c - 1) / 0.06)) * 0.05;
};

/** The arm alone, so each cell on the floor can give it its own sweep. */
export const robotArm = (sweep: number, phase = 0): MachineNode[] => {
  const at = (t: number) => angles(t + phase * ROBOT_CYCLE, sweep);
  return [
    { sys: "base", build: foot },
    { sys: "base", build: footCasting, shell: true },
    { sys: "gears", build: j1Drive, inner: true, offset: [0, 0.05, 0] },
    {
      sys: "arm",
      at: [0, 0.52, 0],
      part: "j1",
      build: turret,
      shell: true,
      offset: [0, 0.35, 0],
      move: (t) => ({ ry: at(t).turn }),
      children: [
        { sys: "drives", build: j2Drive, inner: true, offset: [0, 0, 0.55] },
        {
          sys: "arm",
          at: [0.1, 0.62, 0],
          part: "j2",
          build: lowerArm,
          shell: true,
          offset: [0, 0.35, 0],
          move: (t) => ({ rz: at(t).a }),
          children: [
            { sys: "cables", build: dressPack, offset: [-0.25, 0, 0] },
            { sys: "cables", build: lowerInside, inner: true, offset: [0, 0, 0.4] },
            { sys: "gears", build: j3Drive, inner: true, offset: [0, 0, 0.5] },
            {
              sys: "arm",
              at: [0, 1.5, 0],
              part: "j3",
              build: upperArm,
              shell: true,
              offset: [0, 0.3, 0],
              move: (t) => ({ rz: at(t).b }),
              children: [
                { sys: "wrist", build: wristDrive, inner: true, offset: [0, 0, 0.45] },
                {
                  sys: "wrist",
                  at: [1.42, 0, 0],
                  part: "j5",
                  build: wristHub,
                  offset: [0.15, 0, 0],
                  move: (t) => ({ rz: -at(t).a - at(t).b }),
                  children: [
                    {
                      sys: "gripper",
                      build: gripper,
                      offset: [0, -0.2, 0],
                      children: [-1, 1].map((s) => ({ sys: "gripper", build: jawBuild(s), move: (t: number) => ({ x: -s * grip(t + phase * ROBOT_CYCLE) }) })),
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ];
};

export const handlingRobot: MachineModel = {
  slug: "handling-robot",
  systems: ["drives", "gears", "wrist", "gripper", "arm", "cables", "base", "control"],
  cycle: ROBOT_CYCLE,
  steps: [
    { at: 0, sys: "gripper" },
    { at: 0.6, sys: "drives" },
    { at: 2.5, sys: "wrist" },
    { at: 3.5, sys: "gears" },
  ],
  size: [3.8, 3.2, 3.0],
  centre: [0.1, 1.45, 0],
  nodes: [...robotArm(1.15), { sys: "control", build: controller, offset: [-0.5, 0, -0.3] }],
};
