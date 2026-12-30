/** node scripts/cine.mjs <preview|final> [shot...]  — cinematic stills; needs `npm run dev`. */
import { createRequire } from "node:module";
import { writeFile } from "node:fs/promises";
const { chromium } = createRequire(import.meta.url)("playwright");
const [mode = "preview", ...only] = process.argv.slice(2);
const { shots } = await import("./cine-shots.mjs");
const out = process.env.OUT ?? "/tmp/out";
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
let page, open;
for (const [key, s] of Object.entries(shots)) {
  if (only.length && !only.some((k) => key.startsWith(k))) continue;
  const q = s.machine ? `?machine=${s.machine}` : "?";
  if (open !== q) {
    await page?.close();
    page = await browser.newPage({ viewport: { width: 1280, height: 1280 } });
    page.on("console", (m) => /error:/i.test(m.type()) && console.log("  ", m.text().slice(0, 400)));
    page.on("pageerror", (e) => console.log("  !", e.message));
    page.setDefaultTimeout(0);
    await page.goto(`http://localhost:3000/studio${q}`);
    await page.waitForSelector("html[data-studio=ready]", { state: "attached", timeout: 180000 });
    await page.waitForFunction(() => window.cineShot);
    if (s.machine) await page.evaluate(({ view, scan }) => { window.studio.machineMotion.scan = scan; window.studio.machineStore.setState({ view, playing: false }); }, { view: s.view ?? "xray", scan: s.scan ?? 1 });
    await page.waitForTimeout(2500);
    open = q;
  }
  const k = mode === "final" ? 1 : 1 / 3;
  const cfg = { ...s, width: Math.round(s.width * k), height: Math.round(s.height * k), samples: mode === "final" ? (s.samples ?? 72) : 10 };
  const t = Date.now();
  const url = await page.evaluate((c) => window.cineShot(c), cfg);
  await writeFile(`${out}/${key}.png`, Buffer.from(url.split(",")[1], "base64"));
  console.log(key, ((Date.now() - t) / 1000).toFixed(1) + "s");
}
await browser.close();
