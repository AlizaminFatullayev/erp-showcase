/**
 * Renders frames of the continuous take; needs `npm run dev`.
 * node scripts/cine-film.mjs <wide|tall> <width> <samples> <step> <part> <parts>
 */
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { DISSOLVE, FPS, LENGTH, stages, view } from "./cine-path.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const [shape = "tall", w = "360", n = "3", step = "3", part = "0", parts = "1"] = process.argv.slice(2);
const width = +w, height = Math.round((shape === "tall" ? (width * 16) / 9 : (width * 9) / 16) / 2) * 2;
const out = `${process.env.OUT ?? "/tmp/film"}/${shape}-${width}`;
await mkdir(out, { recursive: true });
const jobs = [];
for (let f = 0; f < LENGTH * FPS; f += +step) {
  const t = f / FPS;
  if (t <= DISSOLVE[1]) jobs.push(["hall", f]);
  if (t >= DISSOLVE[0]) jobs.push(["holo", f]);
}
const mine = jobs.filter((_, i) => i % +parts === +part).filter(([s, f]) => !existsSync(`${out}/${s}-${String(f).padStart(4, "0")}.jpg`));
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const stage of ["hall", "holo"]) {
  const todo = mine.filter(([s]) => s === stage);
  if (!todo.length) continue;
  const o = stages[stage];
  const page = await browser.newPage({ viewport: { width: 1000, height: 1000 } });
  page.on("pageerror", (e) => console.log("  !", e.message));
  page.on("console", (m) => m.type() === "error" && console.log("  ", m.text().slice(0, 400)));
  page.setDefaultTimeout(0);
  await page.goto(`http://localhost:3000/studio${o.machine ? `?machine=${o.machine}` : ""}`);
  await page.waitForSelector("html[data-studio=ready]", { state: "attached", timeout: 180000 });
  await page.waitForFunction(() => window.openCine);
  if (o.machine) await page.evaluate(() => { window.studio.machineMotion.scan = 1; window.studio.machineStore.setState({ view: "xray", playing: false }); });
  await page.waitForTimeout(2500);
  await page.evaluate((c) => { window.set = window.openCine(c); }, { ...o, width, height, samples: +n, fill: true });
  const t0 = Date.now();
  for (const [, f] of todo) {
    const url = await page.evaluate(async (p) => { if (p.scan !== undefined) window.studio.machineMotion.scan = p.scan; return (await window.set.frame(p)).toDataURL("image/jpeg", 0.97); }, view(f / FPS, stage, shape === "tall"));
    await writeFile(`${out}/${stage}-${String(f).padStart(4, "0")}.jpg`, Buffer.from(url.split(",")[1], "base64"));
  }
  console.log(shape, stage, todo.length, "frames", ((Date.now() - t0) / todo.length / 1000).toFixed(2) + "s each");
  await page.close();
}
await browser.close();
