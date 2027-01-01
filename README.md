# Industrial ERP website

An interactive industrial site for presenting a manufacturing company, with the website of an ERP vendor around it.

| Address | What it is |
| --- | --- |
| `/` | The facility: explore, open machines, run a production order, present |
| `/editor` | Changes the facility: objects, zones, hotspots, views, presentations |
| `/erp` and the pages below it | The ERP website with its own smaller factory |
| `/showcase` | Machine list, inspection evidence and stock for buyers |

How the facility works: [docs/FACILITY.md](docs/FACILITY.md). Machines from CAD: [docs/CAD-IMPORT.md](docs/CAD-IMPORT.md). The sections below on areas, Tools and the showcase describe the older pages.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
```

Node 20.9 or newer. Checks: `npm run typecheck`, `npm run lint`, `npm run build`.

To use the project notes as well, run `bash setup-beyin.sh` once after cloning. The website does not need it.

## Before launch

| What | Where |
| --- | --- |
| Company name, legal name, address, e-mail, phone, social links | `src/content/site.ts` |
| Privacy policy and terms (drafts, need legal review) | `src/content/en/pages.ts` |
| Public address of the site | `NEXT_PUBLIC_SITE_URL` |
| Delivery of form requests | `INQUIRY_WEBHOOK_URL`, optional `INQUIRY_WEBHOOK_TOKEN` |

"VICTUS" is a working name. Missing facts appear on the site in amber square brackets so none can go live unnoticed. Copy `.env.example` to `.env.local` for local values.

### Publish with GitHub Pages

1. The repository must be public, or the account must have a paid GitHub plan.
2. In Settings, Pages, choose **GitHub Actions** as the source.
3. In Actions, open **Publish to GitHub Pages** and choose **Run workflow**. After that every push to the listed branches publishes the site (`.github/workflows/pages.yml`).

The address and base path are filled in automatically. Pages has no server, so on this version the forms cannot deliver: they tell the visitor that nothing was sent and offer the text to copy. For delivery, host the normal build (`npm run build`, `npm start`) on a server.

Search engines are told not to index the site while the company facts in `site.ts` are placeholders. That stops by itself once legal name, e-mail, phone and address are filled in.

### Form requests

The forms post to `/api/inquiries`, which validates again on the server and calls `src/features/inquiries/deliver.ts`. That file is the integration point. Without a webhook the visitor is told that nothing was sent and can copy the request. "Request sent" appears only after the receiving system accepts it. Add rate limiting at the host before launch.

## Where things are

- `src/features/factory/data/zones.ts`: the 12 areas, their equipment, cameras and module links. Everything else reads from here.
- `src/features/factory/scenes/`: one scene per area. `registry.ts` connects them to the areas.
- `src/features/machines/`: the machines shown in Tools (`/tools`). `models/` holds each machine piece by piece, `scene/` the hologram, `data.ts` where each machine stands in the factory.
- `src/features/factory/core/`: palette, materials, reflections and lighting shared by every scene.
- `src/store/factory-store.ts`: the shared selection used by the scene, panels, breadcrumbs and address bar.
- `src/content/en/`: all website text.

### Add an area

Add it to `zones.ts`, add its text to `src/content/en/zones.ts`, write a scene and list it in `scenes/registry.ts`. Then run `npm run stills` with the dev server open.

### Add a machine to Tools

One model serves both places: the factory floor and the hologram read the same file. Describe the machine in `src/features/machines/models/` (`kit.ts` and `common.ts` hold the shared covers, doors, spindles and cabinets), add its slug to `types.ts`, register it in `models/index.ts`, and add its text to `src/content/en/machines-cnc.ts`. Its `family` decides the group it appears in on `/tools`. With the dev server open, run `node scripts/render-stills.mjs machines <slug>` for its pictures.

A machine that also stands on the factory floor needs an entry in `data.ts` and a `<FloorMachine>` in the scene.

### Fonts and colours

Apple devices use their own San Francisco. Others get Inter, served from `src/fonts`. All interface colours are tokens at the top of `src/styles/globals.css`; the 3D colours are in `src/features/factory/core/palette.ts` and `src/three/materials/hologram.ts`. The palette is graphite, titanium and white. Keep saturated accents out of it.

The machines are concept models that explain how the type works. They do not reproduce a manufacturer's product.

### Showcase

`/showcase/` is the page a factory sends to a buyer: floor plan, machines with limits, inspection evidence, rack stock. Everything on it comes from `src/data/demo-plant.json` and is marked "Demo data". Field by field: [docs/SCHEMA.md](docs/SCHEMA.md). Also: [plan](docs/PLAN.md), [audit](docs/AUDIT.md), [test report](docs/TEST-REPORT.md).

- **Change a machine or add one:** edit `machines` in the JSON file. The page, list, plan and sitemap follow.
- **Use a customer's model:** put a GLB in `assets/models/`, give the moving nodes `extras.part` ids, run `npm run assets`, then set `modelUrl`, `lodUrl` and `kinematics`. Add its licence to `assets/licenses.json`; `/credits/` shows it.
- `npm run models` exports the built-in machines from code to GLB and optimises them.
- `npm run check:assets` fails when a file is over its limit in `scripts/budget.mjs`. GitHub runs it before publishing.
- Add `?debug=1` to a showcase address for frame rate, draw calls and triangles.

### Add Azerbaijani

Copy `src/content/en` to `src/content/az`, translate it, and register it in `src/content/index.ts`. TypeScript reports anything missing. Routing by language still has to be added.

## 3D behaviour

This section describes `/erp`.

- All models there are built in code. The only outside model on the site is the open Mekanika Evo in `public/cad/`.
- The scene draws only when something changes. Machines slow to a stop when the stage is off screen, the tab is hidden, or the visitor has been idle for 45 seconds.
- From a distance each area is drawn as a few merged meshes (`scenes/zone-batch.tsx`). Its selectable parts appear when it is opened.
- Before the scene is shown, a few hidden frames are timed and the richest setting the device can hold is chosen (`core/tiers.ts`, `Boot` and `Pace` in `components/frame-loop.tsx`). Resolution, reflections, glow and moving shadows step down in that order of cost.
- The camera follows one goal with a spring (`camera/spring.ts`), so a movement can change course or be taken over by hand at any time. Scroll position drives the goal directly.
- Mouse-wheel steps are evened out with Lenis (`components/layout/smooth-scroll.tsx`). Keyboard, touch and scrollbar stay native, and it is not loaded for reduced motion.
- Without WebGL, rendered pictures replace the scene and every area stays selectable. `npm run stills` renders those pictures again after a scene changes.
