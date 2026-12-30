/** Invented figures for the demo board. They do not come from any customer or plant. */
export type OrderState = "done" | "running" | "stopped" | "planned";

export interface DemoOrder {
  id: string;
  product: string;
  quantity: number;
  completed: number;
  state: OrderState;
  materials: { name: string; required: number; available: number; unit: string }[];
  /** Percent above (+) or below (-) standard. */
  variance: { name: string; value: number }[];
}

export const shift = { start: 6, end: 14, now: 10 + 1 / 3 };

export const orders: DemoOrder[] = [
  {
    id: "WO-0584",
    product: "Bearing housing H-120",
    quantity: 240,
    completed: 240,
    state: "done",
    materials: [
      { name: "Steel billet 120", required: 252, available: 252, unit: "pcs" },
      { name: "Primer grey", required: 18, available: 40, unit: "kg" },
    ],
    variance: [
      { name: "Material", value: 1.8 },
      { name: "Labour", value: -2.4 },
      { name: "Machine", value: 0.6 },
      { name: "Scrap", value: 3.1 },
    ],
  },
  {
    id: "WO-0586",
    product: "Pump flange F-80",
    quantity: 400,
    completed: 228,
    state: "running",
    materials: [
      { name: "Steel billet 80", required: 412, available: 430, unit: "pcs" },
      { name: "Bolt set M12", required: 400, available: 1200, unit: "set" },
    ],
    variance: [
      { name: "Material", value: 0.4 },
      { name: "Labour", value: 1.9 },
      { name: "Machine", value: 4.2 },
      { name: "Scrap", value: -0.8 },
    ],
  },
  {
    id: "WO-0589",
    product: "Gear cover G-45",
    quantity: 160,
    completed: 52,
    state: "stopped",
    materials: [
      { name: "Sheet steel 3 mm", required: 84, available: 90, unit: "m²" },
      { name: "Gasket G-45", required: 160, available: 175, unit: "pcs" },
    ],
    variance: [
      { name: "Material", value: 2.2 },
      { name: "Labour", value: 5.6 },
      { name: "Machine", value: 6.8 },
      { name: "Scrap", value: 1.2 },
    ],
  },
  {
    id: "WO-0591",
    product: "Motor bracket B-210",
    quantity: 320,
    completed: 0,
    state: "planned",
    materials: [
      { name: "Sheet steel 5 mm", required: 140, available: 96, unit: "m²" },
      { name: "Weld wire 1.0", required: 22, available: 60, unit: "kg" },
    ],
    variance: [],
  },
];

export const stations: { name: string; load: number; slots: { order: string; from: number; to: number }[] }[] = [
  { name: "Press", load: 86, slots: [{ order: "WO-0586", from: 6, to: 8.2 }, { order: "WO-0591", from: 11.5, to: 13.6 }] },
  { name: "Machining centre", load: 108, slots: [{ order: "WO-0584", from: 6, to: 8.6 }, { order: "WO-0586", from: 8.9, to: 12.4 }] },
  { name: "Laser", load: 74, slots: [{ order: "WO-0589", from: 6.8, to: 9.7 }, { order: "WO-0591", from: 10.8, to: 11.4 }] },
  { name: "Welding", load: 63, slots: [{ order: "WO-0589", from: 9.8, to: 11.6 }, { order: "WO-0591", from: 12.6, to: 14 }] },
  { name: "Assembly", load: 91, slots: [{ order: "WO-0584", from: 8.7, to: 10.1 }, { order: "WO-0586", from: 12.5, to: 14 }] },
];
