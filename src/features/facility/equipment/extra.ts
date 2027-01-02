import type { Builder, BuildFn } from "@/features/factory/core/builder";
import { ballScrew, panel, switchgear, track } from "@/features/machines/models/kit";
import { motorX, ring } from "@/features/machines/models/common";
import type { MachineNode } from "@/features/machines/types";
import type { Vec3 } from "../types";

/** Plant equipment that is not a machine tool, built piece by piece like the machines in Tools. */
export interface ExtraModel {
  name: string;
  summary: string;
  nodes: MachineNode[];
  cycle: number;
  size: Vec3;
  centre: Vec3;
  /** Words per assembly, in the order they come off. */
  systems: { id: string; name: string; does: string }[];
}

const wheelZ = (b: Builder, r: number, w: number, x: number, y: number, z: number) => {
  b.cyl("rubber", r, w, x, y, z, { axis: "z", seg: 26 });
  b.cyl("steel", r * 0.55, w + 0.02, x, y, z, { axis: "z", seg: 18 });
  for (let i = 0; i < 6; i++) b.cyl("steelDark", 0.014, w + 0.04, x + Math.cos(i * 1.047) * r * 0.38, y + Math.sin(i * 1.047) * r * 0.38, z, { axis: "z", seg: 6 });
};

/* ---------------------------------------------------------------- forklift */
const lift = (t: number) => track(t, [[0, 0], [2, 0], [6, 1.5], [8, 1.5], [12, 0], [14, 0]]);
const truck: ExtraModel = {
  name: "Counterbalance forklift",
  summary: "Electric truck that moves pallets between docks, racks and lines. The battery sits low at the back, where its weight balances the load.",
  cycle: 14,
  size: [3.9, 2.5, 1.3],
  centre: [0.3, 1.1, 0],
  systems: [
    { id: "guard", name: "Overhead guard", does: "Four posts and a slatted roof protect the driver from falling goods." },
    { id: "cover", name: "Body and seat", does: "The hinged bonnet carries the seat and opens over the battery." },
    { id: "forks", name: "Fork carriage", does: "Two forged forks hang on a carriage and slide sideways to suit the pallet." },
    { id: "mast", name: "Mast and lift cylinders", does: "Nested channels run on rollers. Two cylinders raise the inner mast and chains double the speed of the forks." },
    { id: "battery", name: "Traction battery", does: "Stores the energy for a shift and serves as part of the counterweight." },
    { id: "drive", name: "Drive axle and motors", does: "Two motors turn the front wheels through reduction gears and brake by feeding energy back." },
    { id: "steer", name: "Steer axle", does: "The rear wheels steer, so the truck turns almost on the spot." },
    { id: "frame", name: "Chassis and counterweight", does: "The cast weight at the rear keeps the truck stable with a full load." },
  ],
  nodes: [
    {
      sys: "frame",
      build: (b) => {
        if (b.part("forklift.frame")) return; 
        b.box("graphite", 1.9, 0.16, 0.8, -0.25, 0.2, 0, { ch: 0.02 });
        b.prism("graphite", [[-1.38, 0.28], [-0.92, 0.22], [-0.92, 1.0], [-1.2, 1.0], [-1.42, 0.75]], 1.1);
        for (const z of [-0.5, 0.5]) b.box("amber", 1.35, 0.2, 0.1, -0.2, 0.34, z, { ch: 0.02 });
      },
    },
    { sys: "battery", inner: true, offset: [0, 1.1, 0.9], build: (b) => { b.box("charcoal", 0.85, 0.52, 0.82, -0.42, 0.36, 0, { ch: 0.02 }); for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { b.cyl("slate", 0.07, 0.03, -0.72 + i * 0.2, 0.88, -0.27 + k * 0.27, { seg: 12 }); b.cyl("brass", 0.016, 0.05, -0.65 + i * 0.2, 0.88, -0.2 + k * 0.27, { seg: 8 }); } } },
    {
      sys: "cover",
      shell: true,
      offset: [-0.3, 1.5, 0],
      build: (b) => {
        if (b.part("forklift.cover")) return; 
        b.box("amber", 1.02, 0.1, 1.04, -0.42, 0.89, 0, { ch: 0.03 });
        for (const z of [-0.5, 0.5]) b.box("amber", 1, 0.38, 0.05, -0.42, 0.52, z, { ch: 0.02 });
        b.box("charcoal", 0.5, 0.13, 0.5, -0.38, 0.99, 0, { ch: 0.05 });
        b.box("charcoal", 0.13, 0.55, 0.48, -0.66, 1.05, 0, { ch: 0.05 });
        b.prism("amber", [[0.1, 0.36], [0.5, 0.36], [0.5, 1.1], [0.38, 1.14], [0.28, 0.6], [0.1, 0.56]], 1);
        b.bar("charcoal", 0.025, [0.35, 1.1, 0], [0.16, 1.32, 0]);
        b.torus("charcoal", 0.16, 0.018, 0.13, 1.34, 0, "x");
      },
    },
    { sys: "guard", offset: [0, 1.4, 0], build: (b) => { if (b.part("forklift.guard")) return; for (const z of [-0.46, 0.46]) { b.bar("graphite", 0.032, [0.45, 1.0, z], [0.22, 2.12, z], 8); b.bar("graphite", 0.032, [-1.0, 0.95, z], [-0.82, 2.12, z], 8); b.box("graphite", 1.1, 0.06, 0.06, -0.3, 2.1, z); } for (let i = 0; i < 7; i++) b.box("graphite", 0.05, 0.04, 0.9, -0.78 + i * 0.16, 2.12, 0); b.cyl("amberLight", 0.05, 0.1, -0.7, 2.16, 0.3, { seg: 12 }); b.box("lamp", 0.05, 0.1, 0.16, 0.26, 2.0, 0.36); b.box("lamp", 0.05, 0.1, 0.16, 0.26, 2.0, -0.36); } },
    {
      sys: "drive",
      offset: [0.1, -0.05, 1],
      build: (b) => { if (b.part("forklift.front")) return; for (const s of [-1, 1]) { wheelZ(b, 0.34, 0.24, 0.42, 0.34, s * 0.48); b.cyl("cobalt", 0.13, 0.26, 0.42, 0.34, s * 0.2, { axis: "z", seg: 20 }); } b.cyl("steelDark", 0.07, 0.9, 0.42, 0.34, 0, { axis: "z", seg: 14 }); },
    },
    { sys: "steer", offset: [-0.5, -0.05, 0.8], build: (b) => { if (b.part("forklift.rear")) return; for (const s of [-1, 1]) wheelZ(b, 0.26, 0.18, -0.9, 0.26, s * 0.43); b.box("steelDark", 0.16, 0.14, 0.7, -0.9, 0.2, 0, { ch: 0.02 }); b.cyl("silver", 0.03, 0.62, -0.78, 0.28, 0, { axis: "z", seg: 10 }); } },
    {
      sys: "mast",
      offset: [1.1, 0, 0],
      build: (b) => { if (b.part("forklift.mast")) return; for (const s of [-1, 1]) { b.box("steelDark", 0.14, 2.15, 0.07, 0.8, 0.1, s * 0.36); b.cyl("silver", 0.035, 1.9, 0.72, 0.2, s * 0.24, { seg: 12 }); b.cyl("graphite", 0.05, 1.1, 0.72, 0.15, s * 0.24, { seg: 12 }); } for (const y of [0.14, 1.1, 2.18]) b.box("steelDark", 0.1, 0.1, 0.72, 0.78, y, 0); },
      children: [
        { sys: "mast", move: (t) => ({ y: lift(t) / 2 }), build: (b) => { for (const s of [-1, 1]) b.box("steel", 0.1, 2.05, 0.05, 0.84, 0.12, s * 0.28); b.box("steel", 0.08, 0.08, 0.56, 0.84, 2.1, 0); } },
        { sys: "forks", offset: [0.9, 0, 0], move: (t) => ({ y: lift(t) }), build: (b) => { if (b.part("forklift.forks")) return; for (const y of [0.16, 0.5]) b.box("steelDark", 0.07, 0.1, 0.95, 0.95, y, 0, { ch: 0.01 }); for (const s of [-1, 1]) { b.box("steel", 0.05, 0.6, 0.12, 1.01, 0.08, s * 0.27); b.prism("steel", [[0.99, 0.06], [2.1, 0.06], [2.1, 0.07], [1.0, 0.11]], 0.12, 0, 0, s * 0.27); } for (let i = 0; i < 6; i++) b.box("steelDark", 0.03, 0.75, 0.025, 0.96, 0.5, -0.42 + i * 0.168); } },
      ],
    },
  ],
};

/* -------------------------------------------------------------- compressor */
const cooler: BuildFn = (b) => {
  b.box("steel", 0.18, 0.9, 1.1, 1.25, 0.75, 0);
  for (let i = 0; i < 16; i++) b.box("steelDark", 0.2, 0.012, 1.08, 1.25, 0.78 + i * 0.054, 0);
  b.torus("graphite", 0.4, 0.03, 1.08, 1.2, 0, "x");
};
const compressor: ExtraModel = {
  name: "Rotary screw compressor",
  summary: "Two meshing rotors squeeze air into the plant network. Heat from the oil is recovered for the halls.",
  cycle: 12,
  size: [3.1, 2.1, 1.5],
  centre: [0, 1.0, 0],
  systems: [
    { id: "canopy", name: "Sound enclosure", does: "Lined panels keep noise in and guide cooling air past the motor." },
    { id: "control", name: "Control and drive", does: "The frequency drive matches motor speed to air demand." },
    { id: "intake", name: "Intake filter and valve", does: "Cleans the incoming air and closes when no air is needed." },
    { id: "cooler", name: "Oil and air cooler", does: "A fan draws air through the fins and takes the heat out of oil and compressed air." },
    { id: "separator", name: "Separator vessel", does: "Spins and filters the oil out of the air before it leaves." },
    { id: "airend", name: "Airend", does: "The male and female rotor trap air between their lobes and press it towards the outlet." },
    { id: "motor", name: "Motor", does: "Drives the airend through a coupling." },
    { id: "frame", name: "Base frame", does: "Carries the machine on rubber mounts." },
  ],
  nodes: [
    { sys: "frame", build: (b) => { for (const z of [-0.6, 0.6]) b.box("graphite", 2.9, 0.16, 0.12, 0, 0.05, z); for (const x of [-1.3, 0, 1.3]) { b.box("graphite", 0.12, 0.14, 1.2, x, 0.05, 0); for (const z of [-0.6, 0.6]) b.cyl("rubber", 0.06, 0.05, x, 0, z, { seg: 12 }); } } },
    { sys: "motor", inner: true, offset: [-0.9, 0.2, 0], build: (b) => { motorX(b, 0.3, 0.85, [-0.75, 0.62, -0.1]); b.box("steelDark", 0.7, 0.14, 0.5, -0.75, 0.2, -0.1); b.cyl("steel", 0.1, 0.2, -0.2, 0.62, -0.1, { axis: "x", seg: 18 }); } },
    {
      sys: "airend",
      inner: true,
      offset: [0, 0.9, 0.4],
      build: (b) => { b.box("slate", 0.7, 0.09, 0.56, 0.25, 0.4, -0.1, { ch: 0.02 }); b.box("slate", 0.06, 0.48, 0.56, -0.09, 0.42, -0.1, { ch: 0.02 }); b.box("slate", 0.06, 0.48, 0.56, 0.59, 0.42, -0.1, { ch: 0.02 }); },
      children: [-1, 1].map((s) => ({ sys: "airend", at: [0.25, 0.64, -0.1 + s * 0.115] as [number, number, number], move: (t: number) => ({ rx: s * t * 2.2 }), build: (b: Builder) => { const lobes = s > 0 ? 4 : 5; for (let i = 0; i < lobes; i++) for (let k = 0; k < 12; k++) { const a = (i / lobes) * 6.283 + k * 0.16 * s; b.box("silver", 0.052, 0.075, 0.075, -0.29 + k * 0.052, Math.cos(a) * 0.075 - 0.037, Math.sin(a) * 0.075, { rx: a }); } b.cyl("steel", 0.05, 0.76, 0, 0, 0, { axis: "x", seg: 14 }); } })),
    },
    { sys: "separator", inner: true, offset: [0.5, 0, 1.1], build: (b) => { b.lathe("cobalt", [[0.05, 0.25], [0.26, 0.34], [0.26, 1.15], [0.05, 1.24]], 0.8, 0, 0.32, 32); b.cyl("steelDark", 0.29, 0.05, 0.8, 1.05, 0.32, { seg: 32 }); b.cyl("amber", 0.08, 0.26, 0.45, 0.9, 0.52, { seg: 18 }); b.pipe("copper", 0.03, [[0.3, 0.9, -0.1], [0.3, 1.3, -0.1], [0.8, 1.3, 0.32], [0.8, 1.2, 0.32]]); } },
    { sys: "cooler", inner: true, offset: [1.1, 0, 0], build: cooler, children: [{ sys: "cooler", at: [1.08, 1.2, 0], move: (t) => ({ rx: t * 3 }), build: (b) => { b.cyl("graphite", 0.08, 0.08, 0, 0, 0, { axis: "x", seg: 16 }); for (let i = 0; i < 6; i++) b.turn([0, 0, 0], [(i * Math.PI) / 3, 0, 0], () => b.box("slate", 0.02, 0.3, 0.13, 0, 0.06, 0, { ry: 0.5 })); } }] },
    { sys: "intake", inner: true, offset: [0, 1, -0.3], build: (b) => { b.cyl("charcoal", 0.16, 0.36, 0.1, 1.15, -0.32, { seg: 24 }); b.cyl("white", 0.13, 0.03, 0.1, 1.51, -0.32, { seg: 24 }); b.cyl("steelDark", 0.07, 0.25, 0.1, 0.92, -0.32, { seg: 14 }); } },
    { sys: "control", offset: [-0.5, 0.2, 1], build: (b) => { b.at(-1.0, 1.0, 0.72, 0, () => panel(b, 0.42, 0.55)); b.at(-1.0, 0.35, 0.5, 0, () => switchgear(b, 0.6, 0.6, 0.2)); } },
    { sys: "canopy", shell: true, offset: [0, 1.5, 0], build: (b) => { b.box("housing", 3, 0.06, 1.4, 0, 1.95, 0, { ch: 0.02 }); b.box("housing", 0.05, 1.75, 1.4, -1.47, 0.2, 0, { ch: 0.02 }); for (let i = 0; i < 3; i++) b.cyl("charcoal", 0.24, 0.05, 0.9 - i * 0.7, 2.0, 0, { seg: 24 }); } },
    { sys: "canopy", shell: true, offset: [0, 0.5, -1.4], build: (b) => b.box("housing", 2.95, 1.75, 0.05, 0, 0.2, -0.68, { ch: 0.02 }) },
    { sys: "canopy", shell: true, offset: [0, 0.3, 1.7], build: (b) => { b.box("housing", 0.72, 0.75, 0.05, -1.08, 0.2, 0.68, { ch: 0.02 }); b.box("housing", 0.72, 0.35, 0.05, -1.08, 1.6, 0.68, { ch: 0.02 }); for (const x of [-0.18, 0.9]) b.box("housing", 1.06, 1.75, 0.05, x + 0.1, 0.2, 0.68, { ch: 0.02 }); for (let i = 0; i < 8; i++) b.box("graphite", 0.7, 0.03, 0.01, 1, 0.35 + i * 0.07, 0.71); b.box("cobalt", 1.06, 0.14, 0.055, -0.08, 1.45, 0.68); } },
  ],
};

/* ---------------------------------------------------------- packaging line */
const PC = 8;
const sealer = (t: number) => track(t % PC, [[0, 0], [3, 0], [3.8, -0.42], [5, -0.42], [5.8, 0], [8, 0]]);
const packer: ExtraModel = {
  name: "Case packing machine",
  summary: "Opens flat cartons, lowers the product in and closes the flaps with tape. One case leaves every few seconds.",
  cycle: PC,
  size: [5.2, 2.5, 2.1],
  centre: [0, 1.15, 0],
  systems: [
    { id: "guard", name: "Guarding", does: "Interlocked doors with clear panels stop the machine when opened." },
    { id: "control", name: "Control panel", does: "Stores one recipe per carton size and counts the cases." },
    { id: "magazine", name: "Carton magazine", does: "Holds the flat blanks. Suction cups pull one at a time and open it." },
    { id: "gantry", name: "Loading gantry", does: "Lowers the product into the open case along two belt axes." },
    { id: "sealer", name: "Tape head", does: "Presses tape over the closed flaps, top and bottom in one pass." },
    { id: "conveyor", name: "Transport belts", does: "Side belts carry the case through at a constant pace." },
    { id: "frame", name: "Machine frame", does: "Welded steel frame on levelling feet." },
  ],
  nodes: [
    { sys: "frame", build: (b) => { for (const x of [-2.1, -0.7, 0.7, 2.1]) for (const z of [-0.8, 0.8]) { b.box("graphite", 0.08, 2.3, 0.08, x, 0.05, z); b.cyl("steelDark", 0.06, 0.05, x, 0, z, { seg: 12 }); } for (const y of [0.3, 2.27]) for (const z of [-0.8, 0.8]) b.box("graphite", 4.3, 0.08, 0.08, 0, y, z); for (const x of [-2.1, -0.7, 0.7, 2.1]) b.box("graphite", 0.08, 0.08, 1.6, x, 2.27, 0); } },
    { sys: "conveyor", offset: [0, -0.1, 1], build: (b) => { for (const z of [-0.42, 0.42]) { b.box("housingDark", 5.2, 0.16, 0.06, 0, 0.66, z, { ch: 0.01 }); } for (let i = 0; i < 30; i++) b.cyl("steel", 0.03, 0.8, -2.5 + i * 0.172, 0.77, 0, { axis: "z", seg: 12 }); motorX(b, 0.09, 0.3, [0.2, 0.5, 0.6]); } },
    ...[0, 1, 2].map((i): MachineNode => ({ sys: "conveyor", move: (t) => ({ x: -2.3 + ((t / PC + i / 3) % 1) * 4.6 }), build: (b) => { b.box("carton", 0.62, 0.44, 0.5, 0, 0.8, 0, { ch: 0.01 }); b.box("cartonLight", 0.63, 0.45, 0.06, 0, 0.8, 0); } })),
    { sys: "magazine", offset: [-0.9, 0.3, 0], build: (b) => { b.box("housing", 0.9, 0.05, 1.2, -1.45, 1.35, -0.1, { ch: 0.01 }); for (let i = 0; i < 12; i++) b.box(i % 2 ? "carton" : "cartonLight", 0.02, 0.72, 1, -1.75 + i * 0.045, 1.4, -0.1, { rz: -0.12 }); for (const z of [-0.65, 0.45]) b.box("steel", 0.8, 0.5, 0.03, -1.45, 1.4, z); } },
    { sys: "gantry", offset: [0, 0.9, 0], build: (b) => { b.box("steel", 1.3, 0.1, 0.1, 0, 2.05, -0.15, { ch: 0.01 }); b.box("steel", 1.3, 0.1, 0.1, 0, 2.05, 0.15, { ch: 0.01 }); ballScrew(b, "x", 1.2, [0, 2.0, 0], { r: 0.02, nut: 0 }); b.box("cobalt", 0.16, 0.16, 0.16, 0.66, 1.92, 0, { ch: 0.01 }); }, children: [{ sys: "gantry", move: (t) => ({ y: sealer(t) }), build: (b) => { b.box("housing", 0.24, 0.3, 0.3, 0, 1.75, 0, { ch: 0.02 }); b.box("steel", 0.08, 0.35, 0.08, 0, 1.45, 0); b.box("steelDark", 0.42, 0.05, 0.3, 0, 1.4, 0); for (const x of [-0.15, 0.15]) for (const z of [-0.1, 0.1]) b.cyl("charcoal", 0.035, 0.06, x, 1.34, z, { seg: 12, top: 0.02 }); } }] },
    { sys: "sealer", offset: [0.9, 0.4, 0], build: (b) => { b.box("housing", 0.8, 0.22, 0.34, 1.4, 1.32, 0, { ch: 0.02 }); ring(b, "amber", 0.19, 0.08, 0.06, 1.35, 1.7, 0.03); b.cyl("steel", 0.03, 0.14, 1.35, 1.66, 0, { seg: 12 }); b.bar("steelDark", 0.018, [1.35, 1.52, 0], [1.1, 1.3, 0]); b.cyl("rubber", 0.05, 0.16, 1.05, 1.3, 0, { axis: "z", seg: 14 }); } },
    { sys: "control", offset: [0.6, 0.2, 0.9], build: (b) => { b.bar("graphite", 0.03, [2.1, 1.9, 0.84], [2.1, 1.9, 1.02]); b.at(2.1, 1.1, 1.05, 0, () => panel(b, 0.42, 0.56)); b.at(1.5, 0.1, -0.9, Math.PI, () => b.box("housing", 0.9, 0.5, 0.25, 0, 0, 0, { ch: 0.02 })); } },
    { sys: "guard", shell: true, offset: [0, 0.1, 1.5], build: (b) => { for (const x of [-1.4, 0, 1.4]) { b.box("glass", 1.28, 1.25, 0.012, x, 0.98, 0.82); b.box("steelDark", 1.3, 0.04, 0.03, x, 0.95, 0.82); b.box("steelDark", 1.3, 0.04, 0.03, x, 2.2, 0.82); b.box("silver", 0.02, 0.24, 0.03, x + 0.56, 1.5, 0.85); } } },
    { sys: "guard", shell: true, offset: [0, 1.1, -0.9], build: (b) => { for (const x of [-1.4, 0, 1.4]) b.box("glass", 1.28, 1.25, 0.012, x, 0.98, -0.82); b.box("housing", 4.3, 0.04, 1.66, 0, 2.36, 0, { ch: 0.01 }); } },
  ],
};

/* ------------------------------------------------------------ belt conveyor */
const belt: ExtraModel = {
  name: "Belt conveyor section",
  summary: "Carries assemblies between stations. Sections bolt together, so the line can be made longer or rerouted.",
  cycle: 10,
  size: [6.2, 1.5, 1.4],
  centre: [0, 0.6, 0],
  systems: [
    { id: "rails", name: "Side guides", does: "Keep the goods centred. They slide in and out for wider products." },
    { id: "belt", name: "Belt", does: "A closed rubber belt with a low-friction underside." },
    { id: "rollers", name: "Rollers", does: "Turn freely on sealed bearings and carry the belt." },
    { id: "drive", name: "Geared motor", does: "Turns the drive drum. Its speed is set by the line control." },
    { id: "sensor", name: "Light barrier", does: "Detects the goods and stops the section before they collide." },
    { id: "frame", name: "Frame and legs", does: "Folded steel beams on height-adjustable feet." },
  ],
  nodes: [
    { sys: "frame", build: (b) => { for (const z of [-0.47, 0.47]) b.box("housingDark", 6, 0.2, 0.06, 0, 0.66, z, { ch: 0.012 }); for (const x of [-2.6, -0.9, 0.9, 2.6]) { for (const z of [-0.47, 0.47]) { b.box("graphite", 0.07, 0.62, 0.07, x, 0.05, z); b.cyl("steelDark", 0.06, 0.04, x, 0, z, { seg: 14 }); } b.box("graphite", 0.05, 0.05, 0.9, x, 0.25, 0); } } },
    { sys: "rollers", offset: [0, 0.35, 0], build: (b) => { for (let i = 0; i < 16; i++) b.cyl("steel", 0.04, 0.84, -2.7 + i * 0.36, 0.76, 0, { axis: "z", seg: 16 }); for (const x of [-2.95, 2.95]) b.cyl("steelDark", 0.075, 0.84, x, 0.76, 0, { axis: "z", seg: 22 }); } },
    { sys: "belt", offset: [0, 0.85, 0], build: (b) => { b.box("rubber", 5.9, 0.015, 0.8, 0, 0.84, 0); b.box("rubber", 5.9, 0.012, 0.8, 0, 0.675, 0); for (const x of [-2.95, 2.95]) b.cyl("rubber", 0.088, 0.8, x, 0.762, 0, { axis: "z", seg: 24, open: true }); } },
    { sys: "rails", offset: [0, 1.35, 0], build: (b) => { for (const z of [-0.5, 0.5]) { b.cyl("steel", 0.02, 5.9, 0, 1.04, z, { axis: "x", seg: 10 }); for (const x of [-2.4, -0.8, 0.8, 2.4]) b.box("steel", 0.04, 0.22, 0.03, x, 0.84, z * 1.05); } } },
    { sys: "drive", offset: [0, 0, 0.9], build: (b) => { b.box("slate", 0.26, 0.24, 0.2, 2.6, 0.5, 0.64, { ch: 0.03 }); motorX(b, 0.1, 0.34, [2.26, 0.62, 0.64]); } },
    { sys: "sensor", offset: [0, 0.4, -0.7], build: (b) => { for (const z of [-0.62, 0.62]) { b.box("steel", 0.03, 0.4, 0.02, -2, 0.75, z); b.box("amber", 0.05, 0.09, 0.05, -2, 1.1, z, { ch: 0.008 }); } } },
    ...[0, 1, 2].map((i): MachineNode => ({ sys: "goods", move: (t) => ({ x: -2.6 + ((t / 10 + i / 3) % 1) * 5.2 }), build: (b) => { b.box("graphite", 0.72, 0.06, 0.46, 0, 0.85, 0); b.box("housing", 0.36, 0.38, 0.38, 0.14, 0.91, 0, { ch: 0.04 }); b.cyl("cobalt", 0.16, 0.34, -0.2, 1.1, 0, { axis: "x", seg: 20 }); } })),
  ],
};

/* ------------------------------------------------------------- pallet rack */
const rack: ExtraModel = {
  name: "Adjustable pallet rack",
  summary: "Two bays of boltless racking. Beams hook into the posts, so levels move without tools heavier than a mallet.",
  cycle: 10,
  size: [5.7, 5.4, 1.4],
  centre: [0, 2.6, 0],
  systems: [
    { id: "loads", name: "Pallet loads", does: "Each pallet has its own location code: aisle, bay, level and place." },
    { id: "locks", name: "Beam locks", does: "Small steel pins stop a fork from lifting a beam out by accident." },
    { id: "beams", name: "Beams", does: "Box sections with hooked ends. The load plate on the post states what a pair may carry." },
    { id: "bracing", name: "Bracing", does: "Diagonals between front and back posts stop the frame from leaning." },
    { id: "guards", name: "Post guards", does: "Take the knock when a truck turns too early." },
    { id: "frame", name: "Posts and base plates", does: "Perforated uprights anchored to the floor slab." },
  ],
  nodes: [
    { sys: "frame", build: (b) => { for (const x of [-2.7, 0, 2.7]) for (const z of [-0.5, 0.5]) { b.box("blue", 0.1, 5.2, 0.07, x, 0.02, z); b.box("steelDark", 0.22, 0.02, 0.2, x, 0, z); for (let i = 0; i < 40; i++) b.box("charcoal", 0.03, 0.035, 0.002, x, 0.3 + i * 0.12, z + Math.sign(z) * 0.036); for (const s of [-0.08, 0.08]) b.cyl("steel", 0.014, 0.05, x + s, 0.02, z + Math.sign(z) * 0.07, { seg: 6 }); } } },
    { sys: "bracing", offset: [0, 0, -1], build: (b) => { for (const x of [-2.7, 0, 2.7]) for (let i = 0; i < 6; i++) b.bar("blue", 0.02, [x, 0.3 + i * 0.8, i % 2 ? 0.48 : -0.48], [x, 1.1 + i * 0.8, i % 2 ? -0.48 : 0.48], 8); } },
    { sys: "beams", offset: [0, 0, 1], build: (b) => { for (const y of [1.7, 3.4]) for (const x of [-1.35, 1.35]) for (const z of [-0.5, 0.5]) { b.box("amber", 2.56, 0.13, 0.05, x, y, z, { ch: 0.008 }); for (const s of [-1, 1]) b.box("amberDark", 0.05, 0.24, 0.08, x + s * 1.28, y - 0.05, z); } } },
    { sys: "locks", offset: [0, 0, 1.5], build: (b) => { for (const y of [1.74, 3.44]) for (const x of [-2.6, -0.1, 0.1, 2.6]) b.cyl("silver", 0.012, 0.09, x, y, 0.56, { axis: "z", seg: 8 }); } },
    { sys: "guards", offset: [0, 0, 0.8], build: (b) => { for (const x of [-2.7, 0, 2.7]) { b.box("amber", 0.2, 0.42, 0.14, x, 0, 0.64, { ch: 0.02 }); b.box("charcoal", 0.202, 0.08, 0.142, x, 0.2, 0.64); } } },
    { sys: "loads", offset: [0, 0, 2.2], build: (b) => { for (const [l, y] of [0, 1.83, 3.53].entries()) for (const [i, x] of [-2.0, -0.7, 0.7, 2.0].entries()) { if ((i + l * 2) % 7 === 5) continue; for (let k = 0; k < 5; k++) b.box("wood", 1.15, 0.022, 0.13, x, y + 0.12, -0.4 + k * 0.2); for (const q of [-0.5, 0, 0.5]) b.box("woodDark", 0.1, 0.1, 0.95, x + q, y + 0.02, 0); if ((i + l) % 2) for (let r = 0; r < 3; r++) for (const q of [-0.28, 0.28]) b.box(r % 2 ? "carton" : "cartonLight", 0.54, 0.36, 0.88, x + q, y + 0.145 + r * 0.37, 0, { ch: 0.012 }); else b.box("film", 1.08, 1.1, 0.9, x, y + 0.145, 0, { ch: 0.04 }); } } },
  ],
};

export const extraModels: Record<string, ExtraModel> = {
  "forklift-truck": truck,
  "screw-compressor": compressor,
  "packaging-machine": packer,
  "conveyor-section": belt,
  "rack-section": rack,
};
