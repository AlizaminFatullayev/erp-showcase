"use client";

import type { BuildFn } from "../core/builder";
import { FloorMachine } from "@/features/machines/scene/floor-machine";
import { hydraulicPress } from "@/features/machines/models/hydraulic-press";
import { machiningCentre } from "@/features/machines/models/machining-centre";
import { turningCentre } from "@/features/machines/models/turning-centre";
import { Part } from "../interactions/part";
import { Zone } from "../interactions/zone";
import { controlCabinet, conveyor, floorLines, meshPanel, shelving, stackLight, terminal, workbench } from "../objects/equipment";
import { Geo } from "../objects/geo";
import { ConveyorItems, RobotArm, Spin } from "../objects/moving";

const lineBase: BuildFn = (b) => {
  b.box("concreteDark", 24, 0.03, 7, 0, -0.02, 0);
  floorLines(b, 23.8, 6.8, "amber");
  // cable trench cover
  b.box("steelDark", 23, 0.014, 0.35, 0, 0.004, -2.7);
};

/* 03 Production line A: discrete metalwork ---------------------------------- */

const aInfeed: BuildFn = (b) => {
  conveyor(b, 5.6, { rollers: true });
  b.at(-3.4, 0, 0, 0, () => {
    b.box("graphite", 1, 0.5, 1.3, 0, 0, 0, { ch: 0.04 });
    for (let l = 0; l < 4; l++) for (let i = 0; i < 2; i++) b.inst("billet", 0, 0.5 + l * 0.165, -0.3 + i * 0.6);
  });
};
const aRobot: BuildFn = (b) => {
  b.at(0, 0, 1.75, 0, () => meshPanel(b, 3.2, 1.6));
  b.at(-1.6, 0, 1.1, Math.PI / 2, () => meshPanel(b, 1.3, 1.6));
  b.at(1.6, 0, 1.1, Math.PI / 2, () => meshPanel(b, 1.3, 1.6));
  controlCabinet(b, 1.2, -2.5, { w: 0.8, h: 1.4 });
};
const aTerminal: BuildFn = (b) => {
  terminal(b, 0, 0);
  b.box("rubber", 1.4, 0.03, 0.9, 0, 0, 0.7);
};
const aScrap: BuildFn = (b) => {
  b.box("cobaltDark", 1.5, 0.08, 1, 0, 0.1, 0);
  for (const z of [-0.48, 0.48]) b.box("cobalt", 1.5, 0.75, 0.05, 0, 0.12, z, { rx: Math.sign(z) * 0.1 });
  for (const x of [-0.74, 0.74]) b.box("cobalt", 0.05, 0.75, 1, x, 0.12, 0);
  for (let i = 0; i < 16; i++) b.box(i % 3 ? "steel" : "copper", 0.3, 0.04, 0.12, -0.5 + (i % 5) * 0.24, 0.6 + (i % 4) * 0.04, -0.3 + (i % 3) * 0.3, { ry: i, rz: i * 0.5 });
  b.box("steelDark", 1.6, 0.04, 1.2, 0, 0, 0);
};

/** Yellow kerb in front of a machine; also sizes its hit volume. */
const kerb = (w: number, h: number, z: number): BuildFn => (b) => {
  b.box("amber", w, 0.05, 0.05, 0, 0.0, z);
  b.box("steelDark", 0.04, h, 0.04, -w / 2, 0, -z + 0.1);
};
const pressKerb = kerb(3, 3.9, 1.25);
const millKerb = kerb(3.6, 2.6, 1.2);
const latheKerb = kerb(3.4, 2.2, 1.12);
const { nodes: pressNodes, cycle: pressCycle } = hydraulicPress;
const { nodes: millNodes, cycle: millCycle } = machiningCentre;
const { nodes: latheNodes, cycle: latheCycle } = turningCentre;

const aOutfeed: BuildFn = (b) => {
  conveyor(b, 10.6);
};

export function ProductionLineA() {
  return (
    <Zone id="factory.production_line_a" base={lineBase}>
      <group position={[6.4, 0, 0]}>
        <Geo build={aOutfeed} />
        <ConveyorItems prop="housing" from={-5.2} to={5.2} y={0.87} gap={1.5} speed={0.4} />
      </group>
      <Part id="infeed" build={aInfeed} position={[-7.9, 0, 0]}>
        <ConveyorItems prop="billet" from={-2.6} to={2.7} y={0.87} gap={1.2} speed={0.35} />
      </Part>
      <Part id="press" build={pressKerb} position={[-3.6, 0, 0]}>
        <FloorMachine nodes={pressNodes} cycle={pressCycle} />
      </Part>
      <Part id="robot" build={aRobot} position={[-0.6, 0, 0]}>
        <RobotArm position={[0, 0, 0.7]} rotation={Math.PI / 2} phase={0.1} scale={0.95} />
      </Part>
      <Part id="cnc" build={millKerb} position={[4.0, 0, -1.95]}>
        <FloorMachine nodes={millNodes} cycle={millCycle} />
      </Part>
      <Part id="lathe" build={latheKerb} position={[8.35, 0, -1.95]}>
        <FloorMachine nodes={latheNodes} cycle={latheCycle} phase={0.3} />
      </Part>
      <Part id="terminal" build={aTerminal} position={[5.2, 0, 1.7]} />
      <Part id="scrap" build={aScrap} position={[-6.6, 0, 2.3]} />
    </Zone>
  );
}

/* 04 Production line B: mixing, baking and filling --------------------------- */

const bMixer: BuildFn = (b) => {
  // two jacketed vessels on machine-blue frames
  for (const [x, r, h] of [[-1.5, 1.05, 1.75], [1.25, 0.88, 1.5]] as const) {
    const y = 1.15;
    b.lathe("silver", [[0.16, -0.42], [r * 0.6, -0.28], [r * 0.92, -0.1], [r, 0.08], [r, h], [r * 0.94, h + 0.14], [r * 0.66, h + 0.27], [0.22, h + 0.34], [0, h + 0.34]], x, y, 0);
    for (const k of [0.12, h * 0.5, h - 0.04]) b.torus("steel", r + 0.012, 0.03, x, y + k, 0, "y");
    b.cyl("steel", 0.2, 0.16, x + r * 0.5, y + h + 0.16, 0.28, { seg: 16 });
    b.torus("steelDark", 0.2, 0.025, x + r * 0.5, y + h + 0.32, 0.28, "y");
    // agitator drive
    b.cyl("steel", 0.24, 0.14, x, y + h + 0.32, 0, { seg: 18 });
    b.cyl("cobalt", 0.2, 0.62, x, y + h + 0.46, 0, { seg: 20 });
    for (let i = 0; i < 12; i++) b.box("cobaltDark", 0.02, 0.44, 0.06, x + Math.cos((i / 12) * 6.283) * 0.21, y + h + 0.52, Math.sin((i / 12) * 6.283) * 0.21, { ry: -(i / 12) * 6.283 + Math.PI / 2 });
    b.cyl("steelDark", 0.21, 0.08, x, y + h + 1.08, 0, { seg: 20 });
    // frame
    const s = r * 0.82;
    for (const dx of [-s, s]) for (const dz of [-s, s]) {
      b.box("cobalt", 0.13, 1.3, 0.13, x + dx, 0, dz, { ch: 0.015 });
      b.box("cobaltDark", 0.26, 0.03, 0.26, x + dx, 0, dz);
    }
    for (const dz of [-s, s]) b.box("cobalt", 2 * s, 0.14, 0.1, x, 1.1, dz, { ch: 0.015 });
    for (const dx of [-s, s]) b.box("cobalt", 0.1, 0.14, 2 * s, x + dx, 1.1, 0, { ch: 0.015 });
  }
  // product line: vessel to vessel, then out to the dosing side
  b.pipe("silver", 0.13, [[-1.5, 0.74, 0], [-1.5, 0.36, 0], [-1.5, 0.36, 1.35], [-0.25, 0.36, 1.35]], { flange: "steel" });
  b.pipe("silver", 0.13, [[0.42, 0.62, 1.35], [0.42, 1.5, 1.35], [0.42, 3.75, 1.35], [0.42, 3.75, 0.3], [1.0, 3.75, 0.3], [1.0, 2.9, 0.3]], { flange: "steel" });
  b.pipe("silver", 0.1, [[1.25, 0.74, 0], [1.25, 0.3, 0], [2.7, 0.3, 0], [2.7, 0.86, 0]], { flange: "steel" });
  b.pipe("silver", 0.16, [[-2.45, 4.6, -1.1], [-2.45, 3.5, -1.1], [-2.45, 3.5, -0.3], [-1.95, 3.5, -0.3], [-1.95, 3.0, -0.3]], { flange: "steel" });
  b.pipe("silver", 0.16, [[2.1, 0.1, -2.3], [2.1, 4.6, -2.3], [-2.45, 4.6, -2.3], [-2.45, 4.6, -1.1]], { flange: "steel" });
  // valves
  for (const [x, y, z] of [[0.42, 2.2, 1.35], [-0.9, 0.36, 1.35]] as const) {
    b.sphere("cobalt", 0.2, x, y, z);
    b.torus("red", 0.16, 0.02, x, y, z + 0.32, "z");
    b.bar("steel", 0.025, [x, y, z], [x, y, z + 0.32]);
  }
  // transfer pump on its skid
  b.box("cobaltDark", 1.9, 0.14, 0.62, 0.55, 0, 1.35, { ch: 0.02 });
  b.cyl("cobalt", 0.26, 0.24, 0.1, 0.42, 1.35, { axis: "x", seg: 24 });
  b.cyl("amber", 0.15, 0.34, 0.5, 0.42, 1.35, { axis: "x", seg: 18 });
  b.cyl("cobalt", 0.22, 0.62, 1.02, 0.42, 1.35, { axis: "x", seg: 24 });
  b.cyl("steelDark", 0.23, 0.1, 1.38, 0.42, 1.35, { axis: "x", seg: 24 });
  b.box("cobalt", 0.2, 0.14, 0.18, 0.98, 0.62, 1.35, { ch: 0.02 });
  for (const x of [0.1, 1.02]) b.box("cobaltDark", 0.24, 0.2, 0.34, x, 0.12, 1.35);
  // operating platform with safety-yellow rail and stair
  b.box("steelDark", 5.0, 0.07, 1.0, -0.1, 1.95, -1.5);
  b.box("cobalt", 5.0, 0.16, 0.08, -0.1, 1.8, -1.0);
  b.box("cobalt", 5.0, 0.16, 0.08, -0.1, 1.8, -2.0);
  for (const x of [-2.5, -0.1, 2.3]) for (const z of [-1.05, -1.95]) b.box("cobalt", 0.1, 1.85, 0.1, x, 0, z);
  for (let i = 0; i <= 6; i++) b.bar("amber", 0.022, [-2.55 + i * 0.817, 2.0, -1.97], [-2.55 + i * 0.817, 3.02, -1.97]);
  for (const y of [2.5, 3.02]) b.bar("amber", 0.024, [-2.55, y, -1.97], [2.35, y, -1.97]);
  b.box("amber", 4.9, 0.12, 0.02, -0.1, 2.02, -1.99);
  for (let i = 0; i < 8; i++) b.box("steel", 0.24, 0.035, 0.7, 2.52 + i * 0.22, 1.72 - i * 0.24, -1.5);
  for (const z of [-1.13, -1.87]) {
    b.bar("amber", 0.045, [2.4, 1.95, z], [4.25, -0.0, z]);
    b.bar("amber", 0.022, [2.4, 2.95, z], [4.25, 0.98, z]);
    b.bar("amber", 0.022, [2.4, 1.95, z], [2.4, 2.95, z]);
    b.bar("amber", 0.022, [4.2, 0.02, z], [4.2, 1.0, z]);
  }
};
const bDosing: BuildFn = (b) => {
  for (let i = 0; i < 3; i++) {
    const x = i * 0.95 - 0.95;
    b.cyl("housing", 0.36, 0.75, x, 1.45, 0);
    b.cyl("steel", 0.08, 0.5, x, 0.95, 0, { top: 0.36 });
    b.cyl("steelDark", 0.05, 0.25, x, 0.72, 0, { seg: 8 });
    b.cyl("cobalt", 0.37, 0.08, x, 2.2, 0);
  }
  for (const x of [-1.45, 1.45]) for (const z of [-0.4, 0.4]) b.box("graphite", 0.07, 1.6, 0.07, x, 0, z);
  b.box("graphite", 3, 0.08, 0.9, 0, 1.42, 0);
  b.box("steel", 2.8, 0.05, 0.6, 0, 0.45, 0);
  b.inst("bin", 0, 0.5, 0);
  b.inst("pallet-sacks", 0, 0, 1.3);
};
const bOven: BuildFn = (b) => {
  b.box("housing", 6.6, 1.25, 1.7, 0, 0.72, 0, { ch: 0.09 });
  b.box("graphite", 6.4, 0.6, 1.4, 0, 0.12, 0);
  for (let i = 0; i < 4; i++) {
    const x = -2.45 + i * 1.63;
    b.box("housingDark", 1.3, 0.62, 0.05, x, 1.05, 0.85, { ch: 0.015 });
    b.box("amberLight", 0.85, 0.09, 0.02, x, 1.42, 0.885);
    b.cyl("steel", 0.15, 0.95, x, 1.97, -0.2, { seg: 12 });
  }
  b.cyl("steel", 0.26, 6, 0, 3.0, -0.2, { axis: "x" });
  b.cyl("steel", 0.26, 1.6, 2.7, 3.0, -0.2);
  controlCabinet(b, 3.0, 1.5, { w: 0.7, h: 1.5 });
};
const bWeigher: BuildFn = (b) => {
  b.box("housing", 1.1, 0.85, 1.0, 0, 0, 0, { ch: 0.04 });
  b.box("housing", 0.8, 0.9, 0.2, 0, 1.15, -0.55, { ch: 0.04 });
  b.box("housing", 0.8, 0.2, 1.1, 0, 1.75, -0.1, { ch: 0.04 });
  b.box("charcoal", 0.55, 0.38, 0.06, 0, 2.0, 0.1, { rx: -0.2, ch: 0.02 });
  b.box("screen", 0.48, 0.31, 0.01, 0, 2.03, 0.14, { rx: -0.2 });
  b.box("iceLight", 0.24, 0.06, 0.012, 0, 2.15, 0.13, { rx: -0.2 });
  b.box("red", 0.4, 0.45, 0.5, 0, 0.2, 0.85, { ch: 0.03 });
};
const bBuffer: BuildFn = (b) => {
  floorLines(b, 4.6, 1.9, "ice");
  for (let i = 0; i < 3; i++) b.inst(i === 1 ? "pallet-totes" : "pallet-low", -1.45 + i * 1.45, 0, 0);
};
const bBelt: BuildFn = (b) => {
  b.at(-3.2, 0, 0, 0, () => conveyor(b, 1.8));
  b.at(7.6, 0, 0, 0, () => conveyor(b, 8));
};

export function ProductionLineB() {
  return (
    <Zone id="factory.production_line_b" base={lineBase}>
      <Geo build={bBelt} />
      <ConveyorItems prop="jar" from={3.7} to={11.4} y={0.87} gap={0.42} speed={0.5} />
      <Part id="mixer" build={bMixer} position={[-6.6, 0, -0.2]} />
      <Part id="dosing" build={bDosing} position={[-10.2, 0, -0.4]} />
      <Part id="oven" build={bOven} position={[0.8, 0, 0]} />
      <Part id="checkweigher" build={bWeigher} position={[6.4, 0, 0]} />
      <Part id="buffer" build={bBuffer} position={[8.8, 0, 2.2]} />
    </Zone>
  );
}

/* 05 Assembly ---------------------------------------------------------------- */

const asmBase: BuildFn = (b) => {
  b.box("concreteDark", 10, 0.03, 15, 0, -0.02, 0);
  floorLines(b, 9.8, 14.8);
};
const asmStations: BuildFn = (b) => {
  for (let i = 0; i < 3; i++)
    b.at(0, 0, i * 2.5 - 2.5, 0, () => {
      workbench(b, 2.4, { pegboard: true, top: "housing" });
      b.inst("housing", 0, 0.9, 0.05);
      b.inst("bin", -0.8, 0.9, 0.05);
      b.inst("bin", 0.85, 0.9, 0.05);
      b.inst("stool", 0.1, 0, 0.8);
      b.box("rubber", 2.2, 0.025, 0.8, 0, 0, 0.85);
    });
};
const asmKitting: BuildFn = (b) => {
  shelving(b, 2.6, 4, { contents: "bins", seed: 15 });
  b.at(0, 0, 1.6, 0, () => {
    b.box("steelDark", 1.3, 0.05, 0.7, 0, 0.2, 0);
    b.box("steelDark", 1.3, 0.05, 0.7, 0, 0.7, 0);
    for (const x of [-0.6, 0.6]) {
      b.box("steel", 0.04, 1, 0.04, x, 0.1, -0.3);
      b.box("steel", 0.04, 1, 0.04, x, 0.1, 0.3);
      for (const z of [-0.3, 0.3]) b.cyl("rubber", 0.09, 0.05, x, 0.09, z, { axis: "z", seg: 10 });
    }
    for (let i = 0; i < 3; i++) {
      b.inst("bin", -0.4 + i * 0.4, 0.75, 0);
      b.inst("bin", -0.4 + i * 0.4, 0.25, 0);
    }
  });
};
const asmRobot: BuildFn = (b) => {
  b.cyl("steelDark", 0.9, 0.8, 2, 0, 0, { seg: 24 });
  b.cyl("steel", 0.95, 0.06, 2, 0.8, 0, { seg: 24 });
  for (let i = 0; i < 4; i++) b.inst("housing", 2 + Math.cos((i * Math.PI) / 2) * 0.55, 0.86, Math.sin((i * Math.PI) / 2) * 0.55, i);
  b.at(1.1, 0, 1.6, 0, () => meshPanel(b, 4, 1.7));
  b.at(3.2, 0, 0.2, Math.PI / 2, () => meshPanel(b, 2.6, 1.7));
};
const asmGantry: BuildFn = (b) => {
  for (const x of [-2.1, 2.1]) for (const z of [-3.6, 3.6]) {
    b.box("amber", 0.16, 3.3, 0.16, x, 0, z);
    b.box("steelDark", 0.4, 0.04, 0.4, x, 0, z);
  }
  for (const x of [-2.1, 2.1]) b.box("amber", 0.14, 0.24, 7.6, x, 3.3, 0);
  b.box("amber", 4.6, 0.26, 0.18, 0, 3.54, 0.4);
  b.box("graphite", 0.5, 0.36, 0.42, 0.6, 3.2, 0.4, { ch: 0.04 });
  b.bar("steelDark", 0.012, [0.6, 3.2, 0.4], [0.6, 2.2, 0.4]);
  b.torus("steel", 0.09, 0.022, 0.6, 2.1, 0.4);
};
const asmBoard: BuildFn = (b) => {
  for (const x of [-0.85, 0.85]) b.box("graphite", 0.06, 2, 0.06, x, 0, 0);
  b.box("charcoal", 1.9, 1.1, 0.08, 0, 0.95, 0, { ch: 0.02 });
  b.box("screen", 1.76, 0.96, 0.01, 0, 1.02, 0.045);
  for (let i = 0; i < 4; i++) {
    b.box("screenLine", 0.35, 0.04, 0.012, -0.6, 1.72 - i * 0.18, 0.05);
    b.box(i === 2 ? "amberLight" : "iceLight", 0.4 + ((i * 37) % 50) / 100, 0.06, 0.012, 0.1 + ((i * 37) % 50) / 200, 1.71 - i * 0.18, 0.05);
  }
};

export function AssemblyArea() {
  return (
    <Zone id="factory.assembly" base={asmBase}>
      <Part id="stations" build={asmStations} position={[-2.3, 0, 0.6]} />
      <Part id="gantry" build={asmGantry} position={[-2.3, 0, 0.9]} />
      <Part id="kitting" build={asmKitting} position={[3, 0, -6]} />
      <Part id="robot-cell" build={asmRobot} position={[1.2, 0, 3.4]}>
        <RobotArm position={[0.1, 0, 0]} phase={0.45} scale={0.85} sweep={1.4} />
      </Part>
      <Part id="shift-board" build={asmBoard} position={[-2.6, 0, -6.4]} />
    </Zone>
  );
}

/* 08 Packaging --------------------------------------------------------------- */

const pakBase: BuildFn = (b) => {
  b.box("concreteDark", 15, 0.03, 11, 0, -0.02, 0);
  floorLines(b, 14.8, 10.8, "amber");
};
const pakErector: BuildFn = (b) => {
  b.box("housing", 1.9, 0.85, 1.5, 0, 0, 0, { ch: 0.05 });
  b.box("glass", 1.8, 1.0, 1.4, 0, 0.85, 0);
  for (const x of [-0.9, 0.9]) for (const z of [-0.7, 0.7]) b.box("steelDark", 0.07, 1.05, 0.07, x, 0.85, z);
  b.box("housing", 1.95, 0.16, 1.55, 0, 1.88, 0, { ch: 0.04 });
  b.inst("carton", 0.3, 0.87, 0);
  for (let i = 0; i < 12; i++) b.box(i % 2 ? "carton" : "cartonLight", 0.03, 0.75, 0.9, -1.45 + i * 0.035, 0.6, 0, { rz: 0.12 });
  b.box("graphite", 0.7, 0.55, 1, -1.3, 0, 0);
  stackLight(b, 0.75, 2.04, 0.5);
};
const pakBelt: BuildFn = (b) => conveyor(b, 9.6);
const pakLabeller: BuildFn = (b) => {
  b.box("graphite", 0.5, 1.5, 0.4, 0, 0, -0.85, { ch: 0.03 });
  b.box("housing", 0.7, 0.6, 0.5, 0, 1.2, -0.72, { ch: 0.04 });
  b.cyl("white", 0.24, 0.12, -0.2, 1.75, -0.42, { axis: "z" });
  b.cyl("white", 0.16, 0.12, 0.3, 1.9, -0.42, { axis: "z" });
  b.box("iceLight", 0.12, 0.05, 0.02, 0.15, 1.6, -0.46);
  terminal(b, 0.9, 1.1);
};
const pakPalletiser: BuildFn = (b) => {
  b.inst("pallet", 1.9, 0, 0);
  for (let l = 0; l < 2; l++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if (!(l === 1 && i + j > 1)) b.inst("carton", 1.62 + i * 0.55, 0.15 + l * 0.37, -0.24 + j * 0.48);
  b.at(0.6, 0, 1.7, 0, () => meshPanel(b, 4.6, 1.8));
  b.at(2.9, 0, 0.3, Math.PI / 2, () => meshPanel(b, 2.8, 1.8));
};
const pakWrapper: BuildFn = (b) => {
  b.cyl("graphite", 1.05, 0.12, 0, 0, 0, { seg: 28 });
  b.box("amber", 0.4, 2.6, 0.4, -1.4, 0, 0, { ch: 0.04 });
  b.box("graphite", 0.5, 0.6, 0.45, -1.05, 1.0, 0, { ch: 0.03 });
  b.cyl("film", 0.13, 0.55, -0.78, 1.02, 0.1);
};
const wrapLoad: BuildFn = (b) => {
  b.inst("pallet-wrapped", 0, 0.12, 0);
};
const pakMaterials: BuildFn = (b) => {
  shelving(b, 3.6, 4, { contents: "boxes", depth: 0.7, seed: 8 });
  for (let i = 0; i < 3; i++) b.cyl("film", 0.18, 0.6, 2.2 + i * 0.4, 0, 0.1);
  b.inst("pallet-low", -2.7, 0, 0.2);
};

export function PackagingDepartment() {
  return (
    <Zone id="factory.packaging" base={pakBase}>
      <group position={[-0.2, 0, 1.2]}>
        <Geo build={pakBelt} />
        <ConveyorItems prop="carton" from={-4.6} to={4.7} y={0.87} gap={1.25} speed={0.42} />
      </group>
      <Part id="erector" build={pakErector} position={[-5.6, 0, 1.2]} />
      <Part id="labeller" build={pakLabeller} position={[-1.2, 0, 1.2]} />
      <Part id="palletiser" build={pakPalletiser} position={[2.9, 0, 2.7]}>
        <RobotArm position={[0.4, 0, 0]} phase={0.7} scale={0.9} sweep={1.3} />
      </Part>
      <Part id="wrapper" build={pakWrapper} position={[4.6, 0, -2.4]}>
        <Spin speed={0.5}>
          <Geo build={wrapLoad} />
        </Spin>
      </Part>
      <Part id="materials" build={pakMaterials} position={[-3, 0, -4.4]} />
    </Zone>
  );
}

