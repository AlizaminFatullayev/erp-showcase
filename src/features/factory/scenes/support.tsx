"use client";

import type { BuildFn } from "../core/builder";
import { Exploding, Part } from "../interactions/part";
import { Zone } from "../interactions/zone";
import { controlCabinet, desk, dockDoor, floorLines, glazing, meshPanel, officeChair, shelving, terminal, workbench } from "../objects/equipment";
import { Geo } from "../objects/geo";
import { Forklift, Shuttle, Stroke } from "../objects/moving";

/* 06 Quality control laboratory ----------------------------------------------- */

const qcBase: BuildFn = (b) => {
  b.box("housing", 15, 0.04, 10, 0, -0.02, 0);
  for (let i = 1; i < 10; i++) b.box("housingDark", 0.015, 0.012, 10, -7.5 + i * 1.5, 0.014, 0);
  for (let i = 1; i < 7; i++) b.box("housingDark", 15, 0.012, 0.015, 0, 0.014, -5 + i * 1.5);
  b.at(0, 0, -5, 0, () => glazing(b, 15, 2.5));
  b.at(-7.5, 0, 0, Math.PI / 2, () => glazing(b, 10, 2.5));
};
const qcCmm: BuildFn = (b) => {
  b.box("graphite", 3, 0.55, 2.2, 0, 0, 0, { ch: 0.05 });
  b.box("charcoal", 2.8, 0.28, 2, 0, 0.55, 0, { ch: 0.04 }); // granite table
  b.box("steelDark", 0.5, 0.18, 0.5, 0.1, 0.83, 0.1, { ch: 0.02 });
  b.cyl("silver", 0.17, 0.24, 0.1, 1.01, 0.1);
  terminal(b, 2.3, 0.5);
};
const cmmBridge: BuildFn = (b) => {
  b.box("housing", 0.22, 1.55, 0.35, -1.35, 0.83, 0, { ch: 0.04 });
  b.box("housing", 0.22, 1.55, 0.35, 1.35, 0.83, 0, { ch: 0.04 });
  b.box("housing", 2.95, 0.34, 0.4, 0, 2.3, 0, { ch: 0.05 });
  b.box("green", 0.4, 0.62, 0.5, 0.1, 2.2, 0.02, { ch: 0.05 });
};
const cmmQuill: BuildFn = (b) => {
  b.box("silver", 0.13, 1.15, 0.13, 0.1, 1.72, 0.1);
  b.cyl("steelDark", 0.05, 0.14, 0.1, 1.58, 0.1);
  b.bar("steel", 0.012, [0.1, 1.58, 0.1], [0.1, 1.42, 0.1]);
  b.sphere("red", 0.028, 0.1, 1.41, 0.1);
};
const qcBench: BuildFn = (b) => {
  workbench(b, 4.2, { top: "housing" });
  // microscope
  b.box("housing", 0.3, 0.05, 0.36, -1.4, 0.9, 0);
  b.box("housing", 0.09, 0.45, 0.1, -1.4, 0.95, -0.12);
  b.box("charcoal", 0.12, 0.12, 0.34, -1.4, 1.34, 0.02);
  b.cyl("charcoal", 0.035, 0.18, -1.4, 1.17, 0.12);
  // analyser
  b.box("housing", 0.8, 0.5, 0.5, -0.3, 0.9, -0.05, { ch: 0.04 });
  b.box("screen", 0.3, 0.2, 0.01, -0.45, 1.08, 0.205);
  for (let i = 0; i < 5; i++) b.cyl(i % 2 ? "glass" : "green", 0.05, 0.18, 0.5 + i * 0.16, 0.9, 0.12, { seg: 12 });
  b.box("charcoal", 0.58, 0.36, 0.04, 1.65, 1.02, -0.15);
  b.box("screen", 0.53, 0.31, 0.01, 1.65, 1.045, -0.125);
  for (const x of [-1.4, 0.9]) b.inst("stool", x, 0, 0.75);
};
const qcTensile: BuildFn = (b) => {
  b.box("housing", 1.2, 0.6, 0.9, 0, 0, 0, { ch: 0.05 });
  for (const x of [-0.42, 0.42]) b.cyl("silver", 0.06, 1.8, x, 0.6, 0);
  b.box("housing", 1.1, 0.28, 0.5, 0, 2.35, 0, { ch: 0.05 });
  b.box("steelDark", 0.16, 0.35, 0.16, 0, 0.6, 0);
  b.box("charcoal", 0.4, 0.3, 0.05, 0.85, 1.2, 0.2);
  b.box("limeLight", 0.22, 0.03, 0.01, 0.82, 1.38, 0.23);
};
const tensileHead: BuildFn = (b) => {
  b.box("green", 1.02, 0.22, 0.42, 0, 1.55, 0, { ch: 0.03 });
  b.box("steelDark", 0.16, 0.3, 0.16, 0, 1.28, 0);
  b.box("steel", 0.05, 0.36, 0.02, 0, 0.94, 0);
};
const qcSamples: BuildFn = (b) => {
  for (let i = 0; i < 3; i++)
    b.at(i * 1.15 - 1.15, 0, 0, 0, () => {
      b.box("housing", 1.1, 2, 0.5, 0, 0, -0.02, { ch: 0.03 });
      for (let l = 0; l < 6; l++) {
        b.box("housingDark", 0.96, 0.26, 0.02, 0, 0.14 + l * 0.3, 0.235);
        b.box("steel", 0.22, 0.03, 0.03, 0, 0.26 + l * 0.3, 0.255);
        b.box(l === 2 && i === 1 ? "limeLight" : "white", 0.12, 0.06, 0.01, -0.36, 0.25 + l * 0.3, 0.25);
      }
    });
};
const qcHold: BuildFn = (b) => {
  b.at(0, 0, 1.3, 0, () => meshPanel(b, 3, 1.3, "red"));
  b.at(-1.5, 0, 0, Math.PI / 2, () => meshPanel(b, 2.6, 1.3, "red"));
  b.inst("pallet-totes", -0.6, 0, 0);
  b.inst("pallet-low", 0.75, 0, 0);
  floorLines(b, 3, 2.6, "amber");
};

export function QualityLaboratory() {
  return (
    <Zone id="factory.quality_control" base={qcBase}>
      <Part id="cmm" build={qcCmm} position={[-4.2, 0, 1.4]}>
        <Shuttle axis="z" travel={0.55} period={9}>
          <Geo build={cmmBridge} />
          <Stroke travel={0.22} period={3}>
            <Geo build={cmmQuill} />
          </Stroke>
        </Shuttle>
      </Part>
      <Part id="bench" build={qcBench} position={[-3.8, 0, -3.8]} />
      <Part id="tensile" build={qcTensile} position={[1.1, 0, -3.2]}>
        <Stroke travel={-0.22} period={7}>
          <Geo build={tensileHead} />
        </Stroke>
      </Part>
      <Part id="samples" build={qcSamples} position={[5, 0, -4.3]} />
      <Part id="hold" build={qcHold} position={[4.8, 0, 2.2]} />
    </Zone>
  );
}

/* 09 Maintenance workshop ------------------------------------------------------- */

const mntBase: BuildFn = (b) => {
  b.box("concreteDark", 16, 0.03, 10, 0, -0.02, 0);
  floorLines(b, 15.8, 9.8);
  b.box("greenDark", 5.6, 0.012, 4.4, -1.8, 0.004, 0.8);
  b.at(-1.8, 0, 0.8, 0, () => floorLines(b, 5.6, 4.4, "amber"));
};
const mntScenery: BuildFn = (b) => {
  // pump skid waiting for service
  b.at(4.2, 0, 2.9, -0.2, () => {
    b.box("graphite", 2.6, 0.16, 1.1, 0, 0, 0, { ch: 0.03 });
    b.cyl("blue", 0.34, 0.9, -0.65, 0.62, 0, { axis: "x" });
    b.cyl("steelDark", 0.3, 0.16, -1.18, 0.62, 0, { axis: "x" });
    b.box("graphite", 0.7, 0.24, 0.4, -0.65, 0.14, 0);
    b.cyl("silver", 0.08, 0.5, 0.05, 0.62, 0, { axis: "x" });
    b.cyl("green", 0.46, 0.42, 0.55, 0.66, 0, { axis: "x" });
    b.cyl("green", 0.16, 0.6, 0.55, 0.95, 0);
    b.cyl("greenDark", 0.24, 0.06, 0.55, 1.5, 0);
    b.cyl("green", 0.18, 0.4, 0.95, 0.66, 0, { axis: "x" });
    b.cyl("greenDark", 0.26, 0.06, 1.15, 0.66, 0, { axis: "x" });
  });
  for (let i = 0; i < 3; i++) b.inst("drum", -7.1 + i * 0.7, 0, 3.9);
  b.inst("pallet-low", -4.6, 0, 3.9);
  for (let i = 0; i < 4; i++) b.inst("pallet", 7, i * 0.15, -3.9, Math.PI / 2);
};
// A geared motor on a service stand: seven assemblies along one shaft.
const Y = 1.35;
export const standBuild: BuildFn = (b) => {
  b.box("graphite", 3.8, 0.12, 1.3, 0, 0.62, 0, { ch: 0.02 });
  for (const x of [-1.7, 1.7]) for (const z of [-0.52, 0.52]) b.box("graphite", 0.12, 0.62, 0.12, x, 0, z);
  b.box("steelDark", 3.4, 0.05, 0.05, 0, 0.2, 0);
};
export const motorBody: BuildFn = (b) => {
  b.cyl("green", 0.48, 1.2, -0.95, Y, 0, { axis: "x", seg: 28 });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    b.box("greenDark", 1.1, 0.09, 0.025, -0.95, Y - 0.045 + Math.cos(a) * 0.51, Math.sin(a) * 0.51, { rx: a });
  }
  b.box("green", 0.45, 0.22, 0.4, -0.95, Y + 0.45, 0, { ch: 0.03 });
  for (const z of [-0.32, 0.32]) b.box("greenDark", 0.9, 0.24, 0.14, -0.95, 0.74, z);
};
export const motorFan: BuildFn = (b) => {
  b.cyl("steelDark", 0.46, 0.26, -1.7, Y, 0, { axis: "x", seg: 28 });
  for (let i = 0; i < 5; i++) b.torus("charcoal", 0.08 + i * 0.08, 0.012, -1.84, Y, 0, "x");
};
export const motorShaft: BuildFn = (b) => {
  b.cyl("silver", 0.11, 0.6, -0.1, Y, 0, { axis: "x" });
  b.cyl("steel", 0.26, 0.14, -0.02, Y, 0, { axis: "x" });
  b.cyl("amber", 0.29, 0.1, 0.12, Y, 0, { axis: "x" });
};
export const gearHousing: BuildFn = (b) => {
  b.box("housing", 1.15, 1.05, 1.05, 0.88, 0.76, 0, { ch: 0.08 });
  b.cyl("housingDark", 0.32, 0.08, 0.28, Y, 0, { axis: "x" });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    b.cyl("steelDark", 0.03, 0.06, 0.29, Y + Math.sin(a) * 0.38, Math.cos(a) * 0.38, { axis: "x", seg: 6 });
  }
  b.box("housingDark", 0.8, 0.05, 0.75, 0.88, 1.81, 0, { ch: 0.01 });
};
export const gears: BuildFn = (b) => {
  const gear = (r: number, x: number, y: number, n: number) => {
    b.cyl("steel", r, 0.14, x, y, 0, { axis: "x", seg: 28 });
    b.cyl("steelDark", r * 0.4, 0.2, x, y, 0, { axis: "x" });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      b.box("steel", 0.14, 0.09, 0.06, x, y - 0.045 + Math.cos(a) * (r + 0.02), Math.sin(a) * (r + 0.02), { rx: a });
    }
  };
  gear(0.22, 0.66, Y, 14);
  gear(0.36, 0.92, Y - 0.12, 22);
  gear(0.28, 1.12, Y + 0.05, 18);
};
export const outputShaft: BuildFn = (b) => {
  b.cyl("housingDark", 0.36, 0.1, 1.52, Y, 0, { axis: "x" });
  b.cyl("copper", 0.24, 0.1, 1.61, Y, 0, { axis: "x" });
  b.cyl("silver", 0.13, 0.6, 1.88, Y, 0, { axis: "x" });
  b.box("steelDark", 0.35, 0.04, 0.05, 1.95, Y + 0.115, 0);
};
const machineHit: BuildFn = (b) => {
  standBuild(b);
  b.box("graphite", 0.05, 0.05, 0.05, 0, 1.95, 0);
};
const mntSpares: BuildFn = (b) => {
  shelving(b, 4.4, 5, { contents: "bins", seed: 31 });
  b.at(3.1, 0, 0, 0, () => shelving(b, 1.6, 5, { contents: "boxes", seed: 12 }));
};
const mntBench: BuildFn = (b) => {
  workbench(b, 3, { pegboard: true });
  b.box("blue", 0.3, 0.2, 0.22, -1.05, 0.9, 0.15, { ch: 0.02 });
  b.cyl("steel", 0.03, 0.4, -1.05, 1.0, 0.3, { axis: "z", seg: 6 });
  b.cyl("steelDark", 0.12, 0.24, 0.2, 1.02, 0.05, { axis: "x" });
  b.inst("stool", 0.3, 0, 0.85);
  b.at(2.4, 0, 0, 0, () => {
    b.box("red", 1, 0.95, 0.6, 0, 0.12, 0, { ch: 0.03 });
    for (let i = 0; i < 5; i++) b.box("steel", 0.8, 0.02, 0.03, 0, 0.26 + i * 0.17, 0.31);
    for (const x of [-0.4, 0.4]) b.cyl("rubber", 0.07, 0.05, x, 0.07, 0.2, { axis: "x", seg: 10 });
  });
};
export const mntHoist: BuildFn = (b) => {
  b.box("steelDark", 0.8, 0.06, 0.8, 0, 0, 0);
  b.cyl("amber", 0.16, 3.6, 0, 0, 0);
  b.box("amber", 3.9, 0.3, 0.18, 1.75, 3.3, 0);
  b.bar("amber", 0.05, [0.1, 2.4, 0], [1.2, 3.3, 0]);
  b.box("graphite", 0.45, 0.4, 0.36, 2.7, 2.9, 0, { ch: 0.04 });
  b.bar("steelDark", 0.014, [2.7, 2.9, 0], [2.7, 2.35, 0]);
  b.torus("steel", 0.09, 0.024, 2.7, 2.26, 0);
};
const mntBoard: BuildFn = (b) => {
  for (const x of [-0.95, 0.95]) b.box("graphite", 0.06, 2.05, 0.06, x, 0, 0);
  b.box("white", 2.1, 1.2, 0.05, 0, 0.9, 0);
  const c = ["green", "green", "amber", "green", "red", "green", "green", "blue"] as const;
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) if ((r * 5 + i * 3) % 4) b.box(c[(r * 3 + i) % 8], 0.22, 0.16, 0.012, -0.78 + i * 0.31, 1.02 + r * 0.25, 0.03);
};

export function MaintenanceWorkshop() {
  return (
    <Zone id="factory.maintenance" base={mntBase}>
      <Geo build={mntScenery} />
      <Part id="machine" build={machineHit} position={[-1.8, 0, 0.8]}>
        <Exploding offset={[-1.1, 0, 0]} build={motorFan} />
        <Exploding offset={[-0.35, 0, 0]} build={motorBody} />
        <Exploding offset={[0, 0.65, 0]} build={motorShaft} />
        <Exploding offset={[0.2, 1.35, 0]} build={gears} />
        <Exploding offset={[0.35, 0, 0]} build={gearHousing} />
        <Exploding offset={[1.2, 0, 0]} build={outputShaft} />
      </Part>
      <Part id="spares" build={mntSpares} position={[-4.4, 0, -4.2]} />
      <Part id="workbench" build={mntBench} position={[3.4, 0, -4]} />
      <Part id="hoist" build={mntHoist} position={[-4.6, 0, 0.8]} />
      <Part id="board" build={mntBoard} position={[5.4, 0, 0.6]} rotation={-0.35} />
    </Zone>
  );
}

/* 10 Shipping and dispatch --------------------------------------------------------- */

const shpBase: BuildFn = (b) => {
  b.box("concreteDark", 15, 0.03, 14, 0, -0.02, 0);
  floorLines(b, 14.8, 13.8);
  b.box("greenDark", 14.6, 0.012, 1.1, 0, 0.004, -6.2);
};
const shpDock: BuildFn = (b) => {
  for (const [x, open] of [[-4.4, false], [0, true], [4.4, false]] as const) b.at(x, 0, 0, 0, () => dockDoor(b, open));
};
const shpStaging: BuildFn = (b) => {
  for (let k = 0; k < 3; k++)
    b.at(k * 2, 0, 0, 0, () => {
      floorLines(b, 1.6, 4.6, "lime");
      for (let i = 0; i < 3 - (k === 2 ? 2 : 0); i++) b.inst(k % 2 ? "pallet-cartons" : "pallet-wrapped", 0, 0, -1.4 + i * 1.35);
    });
};
const shpDesk: BuildFn = (b) => {
  b.at(0, 0, 0, 0, () => desk(b, 2));
  b.at(0, 0, -0.95, 0, () => glazing(b, 3.4, 2.1));
  b.at(-1.7, 0, 0, Math.PI / 2, () => glazing(b, 1.9, 2.1));
  b.box("housingDark", 0.45, 0.35, 0.4, 1.25, 0.75, 0);
  b.box("white", 0.22, 0.01, 0.2, 1.25, 0.9, 0.25);
  b.box("graphite", 0.6, 0.75, 0.6, 1.25, 0, 0);
};
const shpLoading: BuildFn = (b) => {
  b.box("amber", 0.1, 0.012, 6, -0.9, 0.006, 0);
  b.box("amber", 0.1, 0.012, 6, 0.9, 0.006, 0);
};
const shpReturns: BuildFn = (b) => {
  floorLines(b, 2.8, 2.6, "amber");
  b.inst("pallet-low", -0.6, 0, 0);
  for (let i = 0; i < 3; i++) b.inst("carton", 0.7, i * 0.37, -0.2 + i * 0.03, i * 0.2);
  b.box("graphite", 0.05, 1.7, 0.05, 1.3, 0, -1.2);
  b.box("blue", 0.75, 0.35, 0.04, 1.0, 1.4, -1.2);
};

export function ShippingDispatch() {
  return (
    <Zone id="factory.shipping" base={shpBase}>
      <Part id="dock" build={shpDock} position={[0, 0, 6.6]} />
      <Part id="staging" build={shpStaging} position={[2.2, 0, -1.6]} />
      <Part id="desk" build={shpDesk} position={[-4.9, 0, -3.6]} />
      <Part id="loading" build={shpLoading} position={[-0.1, 0, 2.6]}>
        <Forklift position={[0, 0, -3.2]} rotation={-Math.PI / 2} travel={4.4} period={13} phase={0.2} />
      </Part>
      <Part id="returns" build={shpReturns} position={[-5.2, 0, 1.4]} />
    </Zone>
  );
}

/* 11 Administrative office ----------------------------------------------------------- */

const offBase: BuildFn = (b) => {
  b.box("woodDark", 15, 0.05, 11, 0, -0.02, 0);
  b.box("graphite", 6.4, 0.02, 4.2, -3.6, 0.03, -2.4);
  b.at(0, 0, 5.5, 0, () => glazing(b, 15, 1.1));
  b.at(-7.5, 0, 0, Math.PI / 2, () => glazing(b, 11, 2.7));
  b.at(7.5, 0, 0, Math.PI / 2, () => glazing(b, 11, 1.1));
  for (const [x, z] of [[-6.8, 4.8], [6.8, -4.8]] as const) {
    b.cyl("charcoal", 0.26, 0.45, x, 0, z, { top: 0.32 });
    b.sphere("greenDark", 0.48, x, 1.0, z, 1.25);
    b.sphere("green", 0.32, x + 0.22, 1.35, z + 0.12, 1.1);
  }
};
const offAccounts: BuildFn = (b) => {
  for (let i = 0; i < 3; i++) b.at(i * 2, 0, 0, 0, () => desk(b, 2));
};
const offCosting: BuildFn = (b) => {
  for (let i = 0; i < 2; i++) b.at(i * 2, 0, 0, 0, () => desk(b, 3));
  b.box("charcoal", 2.4, 1.35, 0.06, 1, 1.35, -1.05);
  b.box("screen", 2.28, 1.24, 0.01, 1, 1.4, -1.015);
  for (let i = 0; i < 7; i++) b.box(i === 4 ? "limeLight" : "screenLine", 0.16, 0.2 + ((i * 41) % 70) / 100, 0.012, 0.18 + i * 0.27, 1.5, -1.01);
};
const offMeeting: BuildFn = (b) => {
  b.box("wood", 3.4, 0.07, 1.35, 0, 0.72, 0, { ch: 0.02 });
  for (const x of [-1.2, 1.2]) b.box("graphite", 0.1, 0.72, 0.9, x, 0, 0);
  for (let i = 0; i < 3; i++) {
    officeChair(b, -1.1 + i * 1.1, 1.0);
    officeChair(b, -1.1 + i * 1.1, -1.0, Math.PI);
  }
  b.box("white", 0.21, 0.01, 0.3, -0.6, 0.79, 0.3);
  b.box("charcoal", 0.32, 0.02, 0.22, 0.4, 0.79, 0.3);
};
const offArchive: BuildFn = (b) => shelving(b, 4, 5, { contents: "files", depth: 0.4, seed: 77 });
const offPeople: BuildFn = (b) => {
  desk(b, 1);
  b.at(1.7, 0, 0, 0, () => {
    b.box("housing", 1, 1.15, 0.5, 0, 0, 0, { ch: 0.02 });
    for (let l = 0; l < 3; l++) b.box("steel", 0.25, 0.03, 0.03, 0, 0.28 + l * 0.36, 0.26);
  });
};

export function AdministrativeOffice() {
  return (
    <Zone id="factory.office" base={offBase}>
      <Part id="accounts" build={offAccounts} position={[-5.6, 0, -2.6]} />
      <Part id="costing" build={offCosting} position={[2, 0, -3.4]} />
      <Part id="meeting" build={offMeeting} position={[-3.6, 0, 2.6]} />
      <Part id="archive" build={offArchive} position={[7.1, 0, 0.6]} rotation={-Math.PI / 2} />
      <Part id="people" build={offPeople} position={[2.4, 0, 2.4]} />
    </Zone>
  );
}

/* 12 Management and control room -------------------------------------------------------- */

const F = 3; // mezzanine floor level
const ctlBase: BuildFn = (b) => {
  // undercroft: plant room beneath the mezzanine
  for (const x of [-8.2, -2.7, 2.7, 8.2]) for (const z of [-5.1, 5.1]) b.inst("column", x, 0, z, 0, [0.9, F - 0.25, 0.9]);
  b.box("steelDark", 17, 0.25, 11, 0, F - 0.27, 0);
  b.box("graphite", 16.9, 0.03, 10.9, 0, F - 0.02, 0);
  b.at(0, F, 5.45, 0, () => glazing(b, 17, 1.2));
  b.at(8.45, F, 0, Math.PI / 2, () => glazing(b, 10.9, 1.2));
  b.at(-8.45, F, 0, Math.PI / 2, () => glazing(b, 10.9, 1.2));
  b.box("steelDark", 17, 2.9, 0.12, 0, F, -5.4);
  for (let i = 0; i < 4; i++) controlCabinet(b, -6 + i * 1.3, 1.8, { w: 1.2, h: 2 });
  b.cyl("silver", 0.42, 3, 3, 0.75, 1.8, { axis: "x" });
  for (const x of [2, 4]) b.box("graphite", 0.2, 0.6, 0.7, x, 0, 1.8);
  // stair
  for (let i = 0; i < 12; i++) b.box("steel", 1, 0.04, 0.3, 7.2, (i + 1) * (F / 12) - 0.04, 8.9 - i * 0.3);
  for (const x of [6.68, 7.72]) {
    b.bar("amber", 0.03, [x, 0.95, 8.9], [x, F + 0.95, 5.5]);
    b.bar("steelDark", 0.05, [x, 0.05, 9], [x, F, 5.5]);
  }
};
const ctlWall: BuildFn = (b) => {
  b.box("charcoal", 8.8, 2.1, 0.16, 0, 0.55, 0, { ch: 0.03 });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) b.box("screen", 2.1, 0.98, 0.01, -3.24 + i * 2.16, 0.6 + j * 1.02, 0.085);
  // schedule bars
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 4; i++) b.box((r + i) % 5 === 2 ? "limeLight" : (r * i) % 4 === 3 ? "amberLight" : "screenLine", 0.55 + ((r * 7 + i * 5) % 4) * 0.12, 0.11, 0.012, -3.9 + i * 1.02 + r * 0.09, 1.76 + r * 0.19, 0.095);
  for (let i = 0; i < 12; i++) b.box(i === 8 ? "limeLight" : "screenLine", 0.09, 0.15 + ((i * 53) % 60) / 100, 0.012, 1.3 + i * 0.24, 1.72, 0.095);
  // plant outline
  for (const [w, h, x, y] of [[1.6, 0.02, -3.2, 0.72], [1.6, 0.02, -3.2, 1.44], [0.02, 0.72, -4, 0.72], [0.02, 0.72, -2.4, 0.72], [0.02, 0.72, -3.3, 0.72], [0.9, 0.02, -2.85, 1.05]] as const) b.box("screenLine", w, h, 0.012, x, y, 0.095);
  b.box("limeLight", 0.3, 0.2, 0.012, -2.8, 1.18, 0.095);
  for (let i = 0; i < 5; i++) b.box("screenLine", 1.4 - i * 0.2, 0.05, 0.012, -1.1 - i * 0.1, 1.38 - i * 0.14, 0.095);
  for (let i = 0; i < 14; i++) b.box("screenLine", 0.1, 0.03, 0.012, 0.5 + i * 0.13, 0.95 + Math.sin(i * 0.7) * 0.18, 0.095);
  for (let i = 0; i < 6; i++) b.box(i === 1 ? "amberLight" : "greenLight", 0.22, 0.22, 0.012, 2.6 + (i % 3) * 0.6, 0.8 + Math.floor(i / 3) * 0.35, 0.095);
};
const ctlConsoles: BuildFn = (b) => {
  for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) b.at(i * 2.1 - 2.1, 0, r * 2.4, 0, () => desk(b, 3));
};
const ctlTable: BuildFn = (b) => {
  b.box("graphite", 2.6, 0.78, 1.5, 0, 0, 0, { ch: 0.06 });
  b.box("screen", 2.4, 0.02, 1.3, 0, 0.78, 0);
  for (const [w, d, x, z] of [[1.8, 0.03, 0, -0.45], [1.8, 0.03, 0, 0.45], [0.03, 0.9, -0.9, 0], [0.03, 0.9, 0.9, 0], [0.03, 0.9, -0.2, 0], [1.1, 0.03, 0.35, 0.05]] as const) b.box("screenLine", w, 0.012, d, x, 0.798, z);
  b.box("limeLight", 0.4, 0.014, 0.25, 0.4, 0.798, -0.2);
};
const ctlServers: BuildFn = (b) => {
  for (let i = 0; i < 3; i++) {
    b.box("charcoal", 0.75, 2.05, 0.95, i * 0.8, 0, 0, { ch: 0.02 });
    for (let l = 0; l < 9; l++) {
      b.box("graphite", 0.62, 0.15, 0.02, i * 0.8, 0.15 + l * 0.2, 0.475);
      b.box((l + i) % 4 ? "greenLight" : "limeLight", 0.05, 0.03, 0.012, i * 0.8 + 0.2, 0.21 + l * 0.2, 0.49);
    }
  }
};

export function ControlRoom() {
  return (
    <Zone id="factory.control_room" base={ctlBase}>
      <group position-y={F}>
        <Part id="video-wall" build={ctlWall} position={[-1.2, 0, -5.2]} />
        <Part id="consoles" build={ctlConsoles} position={[-3.6, 0, -1.6]} />
        <Part id="planning-table" build={ctlTable} position={[3.4, 0, 1]} />
        <Part id="servers" build={ctlServers} position={[5.6, 0, -4.4]} />
      </group>
    </Zone>
  );
}
