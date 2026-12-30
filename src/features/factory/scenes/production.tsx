"use client";

import type { BuildFn } from "../core/builder";
import { Exploding, Part } from "../interactions/part";
import { Zone } from "../interactions/zone";
import { controlCabinet, conveyor, floorLines, meshPanel, pressFrame, shelving, stackLight, terminal, workbench } from "../objects/equipment";
import { Geo } from "../objects/geo";
import { ConveyorItems, RobotArm, Shuttle, Spin, Stroke } from "../objects/moving";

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
const aPress: BuildFn = (b) => pressFrame(b);
const aRam: BuildFn = (b) => {
  b.box("steelDark", 1.7, 0.45, 1.3, 0, 2.05, 0, { ch: 0.04 });
  b.box("steel", 1.3, 0.16, 0.95, 0, 1.89, 0, { ch: 0.02 });
  b.cyl("silver", 0.2, 0.9, 0, 2.5, 0);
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
  b.box("greenDark", 1.5, 0.08, 1, 0, 0.1, 0);
  for (const z of [-0.48, 0.48]) b.box("green", 1.5, 0.75, 0.05, 0, 0.12, z, { rx: Math.sign(z) * 0.1 });
  for (const x of [-0.74, 0.74]) b.box("green", 0.05, 0.75, 1, x, 0.12, 0);
  for (let i = 0; i < 16; i++) b.box(i % 3 ? "steel" : "copper", 0.3, 0.04, 0.12, -0.5 + (i % 5) * 0.24, 0.6 + (i % 4) * 0.04, -0.3 + (i % 3) * 0.3, { ry: i, rz: i * 0.5 });
  b.box("steelDark", 1.6, 0.04, 1.2, 0, 0, 0);
};

/** Machining centre split into assemblies that can be pulled apart. */
export const cncBase: BuildFn = (b) => {
  b.box("graphite", 3.6, 0.55, 2.1, 0, 0, 0, { ch: 0.06 });
  b.box("charcoal", 3.2, 0.2, 1.8, 0, 0.55, 0);
  for (const x of [-1.5, 1.5]) for (const z of [-0.85, 0.85]) b.cyl("steelDark", 0.12, 0.05, x, 0, z);
  b.box("green", 3.62, 0.12, 0.02, 0, 0.34, 1.05);
};
export const cncColumn: BuildFn = (b) => {
  b.box("steelDark", 1.1, 1.9, 0.6, -0.3, 0.75, -0.65, { ch: 0.05 });
  for (const x of [-0.62, 0.02]) b.box("silver", 0.08, 1.75, 0.08, x, 0.8, -0.32);
  b.cyl("steelDark", 0.05, 1.7, -0.3, 0.85, -0.32, { seg: 10 });
};
export const cncSpindle: BuildFn = (b) => {
  b.box("housingDark", 0.72, 0.7, 0.55, -0.3, 1.65, -0.02, { ch: 0.05 });
  b.cyl("steel", 0.2, 0.3, -0.3, 1.38, 0.02);
  b.cyl("silver", 0.05, 0.22, -0.3, 1.17, 0.02);
  b.cyl("graphite", 0.2, 0.42, -0.3, 2.35, 0);
};
export const cncTable: BuildFn = (b) => {
  b.box("steelDark", 1.9, 0.14, 0.9, -0.3, 0.75, 0.15, { ch: 0.02 });
  for (let i = 0; i < 5; i++) b.box("charcoal", 1.9, 0.012, 0.03, -0.3, 0.885, -0.18 + i * 0.16);
  b.box("green", 0.5, 0.14, 0.34, -0.3, 0.89, 0.15, { ch: 0.02 });
  b.box("silver", 0.36, 0.12, 0.24, -0.3, 1.03, 0.15);
};
export const cncEnclosure: BuildFn = (b) => {
  b.box("housing", 0.1, 1.85, 2.0, -1.75, 0.6, 0, { ch: 0.03 });
  b.box("housing", 0.1, 1.85, 2.0, 0.98, 0.6, 0, { ch: 0.03 });
  b.box("housing", 2.83, 0.14, 1.1, -0.385, 2.42, -0.45, { ch: 0.03 });
  b.box("housing", 0.45, 1.85, 0.08, -1.5, 0.6, 0.98, { ch: 0.02 });
  b.box("housing", 0.45, 1.85, 0.08, 0.74, 0.6, 0.98, { ch: 0.02 });
  b.box("glass", 1.8, 1.35, 0.03, -0.38, 0.95, 1.0);
  b.box("green", 1.8, 0.35, 0.08, -0.38, 0.6, 0.98, { ch: 0.02 });
  b.box("steel", 0.04, 0.8, 0.06, 0.4, 1.2, 1.05);
};
export const cncCabinet: BuildFn = (b) => {
  b.box("housing", 0.72, 1.95, 1.7, 1.42, 0.55, -0.1, { ch: 0.05 });
  b.box("charcoal", 0.5, 0.72, 0.06, 1.42, 1.45, 0.78, { ch: 0.02 });
  b.box("screen", 0.42, 0.34, 0.01, 1.42, 1.76, 0.815);
  b.box("limeLight", 0.14, 0.03, 0.012, 1.32, 1.98, 0.82);
  for (let i = 0; i < 6; i++) b.box("housingDark", 0.05, 0.05, 0.02, 1.28 + (i % 3) * 0.13, 1.52 + Math.floor(i / 3) * 0.1, 0.815);
  for (let i = 0; i < 5; i++) b.box("housingDark", 0.5, 0.025, 0.01, 1.42, 0.8 + i * 0.08, 0.755);
  stackLight(b, 1.6, 2.5, 0.3);
};

function MachiningCentre() {
  return (
    <>
      <Geo build={cncBase} />
      <Exploding offset={[0, 0.7, -1.5]} build={cncColumn} />
      <Exploding offset={[0, 1.0, 0.2]} build={cncSpindle} />
      <Exploding offset={[0, 0.25, 1.4]}>
        <Shuttle axis="x" travel={0.28} period={6}>
          <Geo build={cncTable} />
        </Shuttle>
      </Exploding>
      <Exploding offset={[-0.2, 3.3, 0]} build={cncEnclosure} />
      <Exploding offset={[1.7, 0, 0]} build={cncCabinet} />
    </>
  );
}
const cncHit: BuildFn = (b) => {
  // guard rail keeps the hit volume matched to the closed machine
  b.box("amber", 3.8, 0.05, 0.05, -0.1, 0.02, 1.35);
  b.box("steelDark", 0.05, 2.5, 0.05, -1.85, 0, -1.05);
};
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
      <Part id="press" build={aPress} position={[-3.6, 0, 0]}>
        <Stroke travel={0.72} period={4.2}>
          <Geo build={aRam} />
        </Stroke>
      </Part>
      <Part id="robot" build={aRobot} position={[-0.6, 0, 0]}>
        <RobotArm position={[0, 0, 0.7]} rotation={Math.PI / 2} phase={0.1} scale={0.95} />
      </Part>
      <Part id="cnc" build={cncHit} position={[4.2, 0, -1.9]}>
        <MachiningCentre />
      </Part>
      <Part id="terminal" build={aTerminal} position={[5.2, 0, 1.7]} />
      <Part id="scrap" build={aScrap} position={[-6.6, 0, 2.3]} />
    </Zone>
  );
}

/* 04 Production line B: mixing, baking and filling --------------------------- */

const bMixer: BuildFn = (b) => {
  for (const [x, r, h] of [[-1.3, 0.95, 1.9], [1.1, 0.8, 1.6]] as const) {
    b.cyl("silver", r, h, x, 1.0, 0);
    b.cyl("steel", 0.22, 0.55, x, 0.45, 0, { top: r });
    b.cyl("steel", r, 0.32, x, 1 + h, 0, { top: 0.3 });
    b.torus("steelDark", r + 0.01, 0.035, x, 1.05, 0, "y");
    b.torus("steelDark", r + 0.01, 0.035, x, 0.95 + h, 0, "y");
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      b.box("steelDark", 0.1, 1.1, 0.1, x + Math.cos(a) * r * 0.86, 0, Math.sin(a) * r * 0.86);
    }
    b.box("green", 0.4, 0.5, 0.4, x, 1.3 + h, 0, { ch: 0.05 });
    b.cyl("steelDark", 0.16, 0.3, x, 1.8 + h, 0);
  }
  b.bar("silver", 0.07, [-1.3, 0.5, 0], [1.1, 0.5, 0], 10);
  b.bar("silver", 0.07, [1.1, 0.5, 0], [2.4, 0.85, 0], 10);
  // access platform
  b.box("steelDark", 4.4, 0.06, 0.7, -0.1, 1.5, -1.45);
  for (const x of [-2.2, -0.1, 2]) b.box("amber", 0.05, 2.55, 0.05, x, 0, -1.78);
  b.box("amber", 4.4, 0.05, 0.05, -0.1, 2.5, -1.78);
};
const bDosing: BuildFn = (b) => {
  for (let i = 0; i < 3; i++) {
    const x = i * 0.95 - 0.95;
    b.cyl("housing", 0.36, 0.75, x, 1.45, 0);
    b.cyl("steel", 0.08, 0.5, x, 0.95, 0, { top: 0.36 });
    b.cyl("steelDark", 0.05, 0.25, x, 0.72, 0, { seg: 8 });
    b.cyl("green", 0.37, 0.08, x, 2.2, 0);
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
  b.box("limeLight", 0.24, 0.06, 0.012, 0, 2.15, 0.13, { rx: -0.2 });
  b.box("red", 0.4, 0.45, 0.5, 0, 0.2, 0.85, { ch: 0.03 });
};
const bBuffer: BuildFn = (b) => {
  floorLines(b, 4.6, 1.9, "lime");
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
    b.box(i === 2 ? "amberLight" : "limeLight", 0.4 + ((i * 37) % 50) / 100, 0.06, 0.012, 0.1 + ((i * 37) % 50) / 200, 1.71 - i * 0.18, 0.05);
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
  b.box("limeLight", 0.12, 0.05, 0.02, 0.15, 1.6, -0.46);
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

