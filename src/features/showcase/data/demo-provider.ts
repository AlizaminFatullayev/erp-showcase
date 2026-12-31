import raw from "@/data/demo-plant.json";
import type { DataProvider } from "./provider";
import { plantSchema, type Plant } from "./schema";

/** Finds references that point nowhere, so a typo in the data stops the build. */
function check(plant: Plant): Plant {
  const areas = new Set(plant.facility.areas.map((a) => a.id));
  const machines = new Set(plant.machines.map((m) => m.id));
  const racks = new Set(plant.racks.map((r) => r.id));
  const locations = new Set(plant.racks.flatMap((r) => r.locations.map((l) => l.code)));
  const wrong: string[] = [];
  const need = (ok: boolean, what: string) => ok || wrong.push(what);
  plant.facility.areas.forEach((a) => {
    a.machineIds.forEach((id) => need(machines.has(id), `area ${a.id}: machine ${id}`));
    a.rackIds.forEach((id) => need(racks.has(id), `area ${a.id}: rack ${id}`));
  });
  plant.machines.forEach((m) => {
    need(areas.has(m.areaId), `machine ${m.id}: area ${m.areaId}`);
    m.kinematics?.forEach((k) => need(k.min <= k.home && k.home <= k.max, `machine ${m.id}: axis ${k.axis} rests outside its limits`));
  });
  plant.racks.forEach((r) => {
    need(areas.has(r.areaId), `rack ${r.id}: area ${r.areaId}`);
    need(r.locations.length === r.bays * r.levels, `rack ${r.id}: ${r.locations.length} locations`);
  });
  plant.facility.tour.forEach((s, i) => {
    need(areas.has(s.areaId), `tour ${i + 1}: area ${s.areaId}`);
    need(!s.machineId || machines.has(s.machineId), `tour ${i + 1}: machine ${s.machineId}`);
    need(!s.rack || locations.has(s.rack), `tour ${i + 1}: location ${s.rack}`);
  });
  plant.counts.forEach((c) => need(locations.has(c.location), `count ${c.id}: location ${c.location}`));
  if (wrong.length) throw new Error(`demo-plant.json refers to things that do not exist:\n${wrong.join("\n")}`);
  return plant;
}

const plant = check(plantSchema.parse(raw));

/** Fixed example data from src/data/demo-plant.json, checked while the site is built. */
export class DemoProvider implements DataProvider {
  facility = async () => plant.facility;
  machines = async () => plant.machines;
  racks = async () => plant.racks;
  quality = async () => plant.quality;
  counts = async () => plant.counts;
}
