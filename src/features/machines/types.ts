import type { Object3D, Vector3 } from "three";
import type { BuildFn } from "@/features/factory/core/builder";
import type { Vec3 } from "@/features/factory/types";

export type MachineSlug =
  | "cnc-machining-centre"
  | "cnc-turning-centre"
  | "horizontal-machining-centre"
  | "five-axis-machining-centre"
  | "gantry-milling-machine"
  | "vertical-turning-lathe"
  | "swiss-type-lathe"
  | "mill-turn-centre"
  | "cylindrical-grinder"
  | "gear-hobbing-machine"
  | "wire-edm-machine"
  | "die-sinking-edm"
  | "fibre-laser-cutter"
  | "cnc-press-brake"
  | "hydraulic-press"
  | "handling-robot"
  | "geared-motor";

/** Offset from the rest position at one moment of the working cycle. `s` scales; 0 hides. */
export interface Pose {
  x?: number;
  y?: number;
  z?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  s?: number;
}

/** One rigid piece of a machine. Children travel with it, the way a head sits on its slide. */
export interface MachineNode {
  /** Subsystem this piece belongs to; its words are in content/<locale>/machines.ts. */
  sys: string;
  /** Name of a guided axis. Pieces that share it move together when the visitor moves that axis. */
  part?: string;
  build?: BuildFn;
  at?: Vec3;
  rot?: Vec3;
  /** Position within the cycle, in seconds. */
  move?: (t: number) => Pose;
  /** Travel in the exploded view, in the axes of the parent. */
  offset?: Vec3;
  /** Covers and castings that turn to hologram first. */
  shell?: boolean;
  /** Hidden behind covers. The factory leaves it out until someone looks closer. */
  inner?: boolean;
  children?: MachineNode[];
}

export interface MachineModel {
  slug: MachineSlug;
  /** Subsystems in the order they are listed. */
  systems: string[];
  nodes: MachineNode[];
  /** Seconds in one full cycle. */
  cycle: number;
  /** Where each step of the cycle starts, and the subsystem doing the work. */
  steps: { at: number; sys: string }[];
  /** Width, height and depth in metres, for framing. */
  size: Vec3;
  /** Point the camera looks at. */
  centre: Vec3;
  /** Resting camera angle in radians, chosen so nothing important is covered. */
  azimuth?: number;
}

/** World position of each subsystem, kept current by the scene. */
export type Anchors = Map<string, { group: Object3D; local: Vector3; size: number }>;
