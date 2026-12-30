"use client";

import type { BuildFn } from "../core/builder";
import { Part } from "../interactions/part";
import { Zone } from "../interactions/zone";
import { Geo } from "../objects/geo";
import { controlCabinet, conveyor, dockDoor as dock, floorLines, meshPanel, shelving, storageRack, terminal, workbench } from "../objects/equipment";
import { Forklift } from "../objects/moving";

/* 01 Raw material warehouse ------------------------------------------------ */

const rawBase: BuildFn = (b) => {
  b.box("concreteDark", 17, 0.03, 15, 0, -0.02, 0);
  floorLines(b, 16.8, 14.8);
  // aisle walkway
  b.box("greenDark", 16.6, 0.012, 1.1, 0, 0.005, 6.6);
  b.box("line", 16.6, 0.014, 0.06, 0, 0.005, 6.02);
};
const rawRacks: BuildFn = (b) => {
  const loads = ["pallet-sacks", "pallet-sacks", "pallet-totes", "pallet-low"];
  b.at(0, 0, -6.4, 0, () => storageRack(b, { bays: 5, levels: 4, loads, seed: 21 }));
  b.at(0, 0, -2.9, 0, () => storageRack(b, { bays: 5, levels: 3, loads, seed: 77 }));
};
const rawPallets: BuildFn = (b) => {
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 2; j++) b.inst(j ? "pallet-sacks" : "pallet-totes", i * 1.4 - 2.1, 0, j * 1.25 - 0.6);
  floorLines(b, 6, 2.9, "amber");
};
const rawIncoming: BuildFn = (b) => {
  floorLines(b, 2.9, 4.4, "lime");
  b.inst("coil", -0.6, 0, -1.3);
  b.inst("coil", 0.65, 0, -1.3);
  b.inst("coil", -0.6, 0, -0.2);
  b.inst("pallet-low", 0.6, 0, 0.6);
  b.inst("pallet-sacks", -0.65, 0, 1.4);
};
const rawScan: BuildFn = (b) => {
  // barcode portal over the aisle
  for (const x of [-1.5, 1.5]) {
    b.box("housing", 0.28, 2.7, 0.4, x, 0, 0, { ch: 0.05 });
    for (let i = 0; i < 4; i++) b.box("limeLight", 0.02, 0.05, 0.2, x - Math.sign(x) * 0.15, 0.5 + i * 0.55, 0);
  }
  b.box("housing", 3.28, 0.28, 0.4, 0, 2.7, 0, { ch: 0.05 });
  b.box("limeLight", 1.8, 0.03, 0.05, 0, 2.68, 0);
  terminal(b, 2.4, 0.2);
};
const rawBins: BuildFn = (b) => {
  shelving(b, 3.4, 5, { contents: "bins", seed: 3 });
  b.at(0, 0, 0.62, Math.PI, () => shelving(b, 3.4, 5, { contents: "bins", seed: 9 }));
  b.box("lime", 3.4, 0.08, 0.02, 0, 2.38, 0.9);
};
const rawTransfer: BuildFn = (b) => {
  b.box("amber", 6.4, 0.012, 0.1, 0, 0.006, -0.75);
  b.box("amber", 6.4, 0.012, 0.1, 0, 0.006, 0.75);
  for (let i = 0; i < 5; i++) b.box("amber", 0.5, 0.012, 0.1, -2.6 + i * 1.3, 0.006, 0);
};
const rawFinished: BuildFn = (b) => {
  floorLines(b, 1.6, 4.4, "line");
  for (let i = 0; i < 3; i++) b.inst("pallet-wrapped", 0, 0, -1.35 + i * 1.35);
  b.box("graphite", 0.06, 1.9, 0.06, 0.7, 0, -2.1);
  b.box("green", 0.8, 0.4, 0.04, 0.4, 1.55, -2.1);
};

export function RawMaterialWarehouse() {
  return (
    <Zone id="factory.raw_materials" base={rawBase}>
      <Part id="racks" build={rawRacks} />
      <Part id="pallets" build={rawPallets} position={[-1.2, 0, 0.6]} />
      <Part id="incoming" build={rawIncoming} position={[-6.6, 0, 1.9]} />
      <Part id="scan-point" build={rawScan} position={[3.9, 0, 3.4]} />
      <Part id="bins" build={rawBins} position={[4.6, 0, -0.35]} />
      <Part id="transfer" build={rawTransfer} position={[-0.6, 0, 3.6]}>
        <Forklift position={[-3, 0, 0]} travel={5.4} period={16} load="sacks" />
      </Part>
      <Part id="finished-lane" build={rawFinished} position={[7.4, 0, 1.6]} />
    </Zone>
  );
}

/* 07 Finished goods warehouse ---------------------------------------------- */

const finBase: BuildFn = (b) => {
  b.box("concreteDark", 15, 0.03, 15, 0, -0.02, 0);
  floorLines(b, 14.8, 14.8);
  b.box("greenDark", 14.6, 0.012, 1.1, 0, 0.005, 6.6);
};
const finRacks: BuildFn = (b) => {
  const loads = ["pallet-cartons", "pallet-wrapped", "pallet-wrapped"];
  b.at(-0.4, 0, -6.4, 0, () => storageRack(b, { bays: 5, levels: 4, loads, seed: 5, bayWidth: 2.6 }));
  b.at(-0.4, 0, -2.8, 0, () => storageRack(b, { bays: 5, levels: 3, loads, seed: 42, bayWidth: 2.6 }));
};
const finReserved: BuildFn = (b) => {
  for (let k = 0; k < 3; k++) {
    b.at(k * 2 - 2, 0, 0, 0, () => {
      floorLines(b, 1.6, 4, "lime");
      for (let i = 0; i < 3 - (k === 1 ? 1 : 0); i++) b.inst(k === 2 ? "pallet-cartons" : "pallet-wrapped", 0, 0, -1.3 + i * 1.25);
    });
  }
};
const finCount: BuildFn = (b) => {
  // counting trolley and scale
  b.box("steel", 1.5, 0.08, 1.3, 0, 0, 0, { ch: 0.02 });
  b.inst("pallet-cartons", 0, 0.08, 0);
  terminal(b, 1.35, 0.35, -0.3);
  floorLines(b, 3.6, 2.6, "amber");
};
const finReplenish: BuildFn = (b) => {
  conveyor(b, 4.6, { rollers: true, height: 0.45, width: 1.1 });
  b.inst("pallet-wrapped", -1.3, 0.48, 0);
  b.inst("pallet-cartons", 0.4, 0.48, 0);
  controlCabinet(b, 2.9, -0.2, { w: 0.7, h: 1.5 });
};

export function FinishedGoodsWarehouse() {
  return (
    <Zone id="factory.finished_goods" base={finBase}>
      <Part id="racks" build={finRacks} />
      <Part id="reserved" build={finReserved} position={[4, 0, 2.6]} />
      <Part id="count" build={finCount} position={[-0.8, 0, 1.4]} />
      <Part id="replenish" build={finReplenish} position={[-4.6, 0, 4]}>
        <Forklift position={[3.6, 0, 1.2]} travel={2.6} period={18} phase={0.3} />
      </Part>
    </Zone>
  );
}

/* 02 Receiving and inspection ---------------------------------------------- */

const recBase: BuildFn = (b) => {
  b.box("concreteDark", 17, 0.03, 24, 0, -0.02, 0);
  floorLines(b, 16.8, 23.8);
  b.box("greenDark", 1.1, 0.012, 23.4, 7.6, 0.005, 0);
  b.box("line", 0.06, 0.014, 23.4, 7.0, 0.005, 0);
};
const recScenery: BuildFn = (b) => {
  b.at(-7.3, 0, -1.6, Math.PI / 2, () => storageRack(b, { bays: 2, levels: 2, loads: ["pallet-totes", "pallet-low"], seed: 14 }));
  for (let s = 0; s < 2; s++) for (let i = 0; i < 6 - s * 2; i++) b.inst("pallet", 5.6, i * 0.15, 7.2 + s * 1.3, 0.02 * i);
  for (let i = 0; i < 3; i++) b.inst("coil", 5.4, 0, -9.6 + i * 1.3, Math.PI / 2);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) b.inst(j === 1 ? "pallet-low" : "pallet-totes", 1.2 + i * 1.5, 0, -10.2 + j * 1.25);
  // belt unloader for loose cartons
  b.at(1.8, 0, 6.6, -Math.PI / 2, () => conveyor(b, 5));
  for (let i = 0; i < 4; i++) b.inst("carton", 1.8, 0.87, 4.8 + i * 1.15, 0.05 * i);
};
const recDock: BuildFn = (b) => {
  for (const [x, open] of [[-3.2, true], [2.2, false]] as const) b.at(x, 0, 0, 0, () => dock(b, open));
};
const recUnloading: BuildFn = (b) => {
  for (let k = 0; k < 2; k++)
    b.at(k * 2.1, 0, 0, 0, () => {
      floorLines(b, 1.7, 5.4, "lime");
      for (let i = 0; i < 4 - k; i++) b.inst(k ? "pallet-totes" : "pallet-sacks", 0, 0, -1.95 + i * 1.3);
    });
};
const recScale: BuildFn = (b) => {
  b.box("steelDark", 2.2, 0.09, 1.9, 0, 0, 0, { ch: 0.02 });
  b.box("steel", 2, 0.02, 1.7, 0, 0.09, 0);
  b.inst("pallet-sacks", 0, 0.11, 0);
  b.box("graphite", 0.09, 1.7, 0.09, 1.3, 0, -0.7);
  b.box("charcoal", 0.6, 0.34, 0.1, 1.3, 1.6, -0.66, { ch: 0.02 });
  b.box("limeLight", 0.4, 0.1, 0.01, 1.3, 1.74, -0.605);
};
const recInspect: BuildFn = (b) => {
  workbench(b, 3, { pegboard: true, top: "steel" });
  b.inst("carton", -0.9, 0.9, 0.05);
  b.box("green", 0.35, 0.18, 0.3, 0, 0.9, 0.05);
  b.cyl("glass", 0.08, 0.25, 0.5, 0.9, 0.1);
  b.cyl("glass", 0.08, 0.25, 0.72, 0.9, 0.1);
  b.box("charcoal", 0.45, 0.3, 0.04, 1.15, 0.98, -0.12);
  b.box("screen", 0.4, 0.25, 0.01, 1.15, 1.0, -0.095);
  b.inst("stool", 0, 0, 0.8);
  b.inst("pallet-low", -2.6, 0, 0.1);
};
const recQuarantine: BuildFn = (b) => {
  b.at(0, 0, -1.9, 0, () => meshPanel(b, 4.4, 1.9, "red"));
  b.at(-2.2, 0, 0, Math.PI / 2, () => meshPanel(b, 3.8, 1.9, "red"));
  b.at(2.2, 0, 0, Math.PI / 2, () => meshPanel(b, 3.8, 1.9, "red"));
  b.at(-1.2, 0, 1.9, 0, () => meshPanel(b, 2, 1.9, "red"));
  b.inst("pallet-totes", -1.2, 0, -0.9);
  b.inst("pallet-sacks", 0.4, 0, -0.9);
  for (let i = 0; i < 3; i++) b.inst("drum", -1.5 + i * 0.65, 0, 0.6);
  b.box("red", 1.1, 0.4, 0.04, 0, 1.45, -1.85);
};

export function ReceivingArea() {
  return (
    <Zone id="factory.receiving" base={recBase}>
      <Geo build={recScenery} />
      <Part id="dock" build={recDock} position={[-2, 0, 11.6]} />
      <Part id="unloading" build={recUnloading} position={[-6, 0, 4]}>
        <Forklift position={[5, 0, 3.8]} rotation={Math.PI / 2} travel={5} period={15} phase={0.55} load="sacks" />
      </Part>
      <Part id="scale" build={recScale} position={[3.6, 0, 3.2]} />
      <Part id="inspection" build={recInspect} position={[1.4, 0, -4.4]} />
      <Part id="quarantine" build={recQuarantine} position={[-5.6, 0, -7.4]} />
    </Zone>
  );
}
