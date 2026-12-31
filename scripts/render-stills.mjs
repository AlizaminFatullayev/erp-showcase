/**
 * Renders the still images and the hotspot positions used while 3D loads and
 * where it is unavailable. Run after changing the factory:
 *   npm run dev            (in one terminal)
 *   npm run stills         (in another; needs Playwright and sharp)
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import sharp from "sharp";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.STUDIO_URL ?? "http://localhost:3000";
const only = process.argv[2];
const out = "public/images";
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });

async function open(query, width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(`${base}/studio${query}`);
  await page.addStyleTag({ content: "nextjs-portal{display:none}" });
  await page.waitForSelector("canvas");
  // vignettes have no loading phase
  if (!query.includes("vignette")) await page.waitForSelector("html[data-studio=ready]", { state: "attached", timeout: 90_000 });
  await page.waitForTimeout(3500);
  return page;
}
async function save(page, file, quality = 80, wait = 1400) {
  await page.waitForTimeout(wait);
  await sharp(await page.screenshot({ timeout: 90_000 })).webp({ quality }).toFile(`${out}/${file}.webp`);
  console.log(file);
}

async function hero() {
  for (const [name, w, h] of [["hero-wide", 1920, 1080], ["hero-tall", 780, 1688]]) {
    const page = await open("", name === "hero-tall" ? 390 : w, name === "hero-tall" ? 844 : h);
    await save(page, name, 74);
    await page.close();
  }
}

async function factory() {
  const positions = {};
  const page = await open("?embedded=1", 1600, 900);
  const project = (keys) =>
    page.evaluate((ids) => {
      const { hotspotElements } = window.studio;
      ids.forEach((id) => hotspotElements.set(id, document.createElement("i")));
      window.studio.stageMotion.invalidate();
      return new Promise((done) =>
        setTimeout(() => {
          const res = {};
          for (const id of ids) {
            const el = hotspotElements.get(id);
            const m = /translate3d\(([-\d.]+)px, ([-\d.]+)px/.exec(el.style.transform);
            if (m && el.style.visibility !== "hidden") res[id] = [+((m[1] / innerWidth) * 100).toFixed(2), +((m[2] / innerHeight) * 100).toFixed(2)];
            hotspotElements.delete(id);
          }
          done(res);
        }, 900),
      );
    }, keys);

  await page.evaluate(() => {
    window.studio.stageMotion.hero = window.studio.stageMotion.roof = 1;
    window.studio.store.setState({ phase: "explore" });
  });
  await save(page, "factory-overview", 78);
  const zones = await page.evaluate(() => window.studio.zones.map((z) => ({ id: z.id, slug: z.slug, parts: z.parts.map((p) => `${z.id}/${p.id}`) })));
  Object.assign(positions, await project(zones.map((z) => z.id)));
  for (const z of zones) {
    await page.evaluate((id) => window.studio.store.getState().inspect(id), z.id);
    await save(page, `zones/${z.slug}`, 78, 1100);
    Object.assign(positions, await project(z.parts));
  }
  await page.close();
  await writeFile("src/features/factory/data/stills.json", JSON.stringify(positions, null, 1) + "\n");

  const dusk = await open("", 1920, 1200);
  await dusk.evaluate(() => {
    window.studio.stageMotion.hero = window.studio.stageMotion.roof = 1;
    window.studio.store.setState({ phase: "explore" });
    window.studio.store.getState().select("factory.shipping");
  });
  await save(dusk, "factory-dusk", 74);
  await dusk.close();
}

async function industries() {
  const ids = ["food-beverage", "furniture", "textile", "metal-processing", "construction-materials", "packaging", "electronics", "industrial-equipment"];
  for (const id of ids) {
    const page = await open(`?vignette=${id}`, 1280, 800);
    await save(page, `industries/${id}`, 78, 0);
    await page.close();
  }
}

/** Closed and opened view of every machine, from the same camera, so one can be laid over the other. */
async function machines() {
  await mkdir(`${out}/machines`, { recursive: true });
  // npm run stills machines gear-hobbing-machine renders one machine only
  const all = [...(await readFile("src/features/machines/models/index.ts", "utf8")).matchAll(/^ {2}"([a-z-]+)":/gm)].map((m) => m[1]);
  const slugs = process.argv.length > 3 ? process.argv.slice(3) : all;
  for (const slug of slugs) {
    const page = await open(`?machine=${slug}`, 1440, 960);
    for (const [name, view] of [["closed", "solid"], ["inside", "xray"]]) {
      await page.evaluate((v) => {
        const { machineStore, machineMotion } = window.studio;
        machineMotion.scan = 1;
        machineMotion.t = 3;
        machineStore.setState({ view: v });
        setTimeout(() => machineMotion.invalidate(), 200);
      }, view);
      await save(page, `machines/${slug}-${name}`, 82, 1800);
    }
    await page.close();
  }
}

/** Pictures of the showcase, taken from the live 3D views with everything written over them hidden. */
async function showcase() {
  await mkdir(`${out}/showcase`, { recursive: true });
  const shots = { plant: "/showcase?view=3d", "cnc-machining-centre": "/showcase/machine/vmc-01", "cnc-turning-centre": "/showcase/machine/lathe-01", "hydraulic-press": "/showcase/machine/press-01", "handling-robot": "/showcase/machine/robot-01" };
  for (const [name, path] of Object.entries(shots)) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
    // the full picture, whatever this computer has
    await page.addInitScript(() => Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 12 }));
    await page.goto(base + path);
    await page.waitForSelector("[data-ready=true] canvas", { timeout: 90_000 });
    await page.addStyleTag({ content: "nextjs-portal, body > header, main .pointer-events-none, main .panel { display: none !important }" });
    await page.waitForTimeout(6000);
    await sharp(await page.locator("canvas").screenshot({ timeout: 90_000 })).resize({ width: 1440 }).webp({ quality: 78 }).toFile(`${out}/showcase/${name}.webp`);
    console.log(`showcase/${name}`);
    await page.close();
  }
}

const jobs = { hero, factory, industries, machines, showcase };
for (const [name, run] of Object.entries(jobs)) if (!only || name === only) await run();
await browser.close();
