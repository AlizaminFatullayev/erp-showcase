# Audit

State of the site before the showcase was added (commit `3ed95b2`, 31 December 2026).

## Stack

Next.js 16 (App Router, Turbopack), React 19, TypeScript 6, Tailwind 4, three.js 0.188, React Three Fiber 9, drei, GSAP, Motion, zustand, Lenis, zod. `npm run build:static` writes a static export that GitHub Pages serves under `/erp-showcase`. There is no server, database or API key on the live site.

## Where things are

| Path | Holds |
|---|---|
| `src/app` | Pages: `/`, `/tools/*`, `/solutions/*`, `/industries`, `/technology`, `/resources`, `/company`, `/contact`, `/demo` |
| `src/content/en` | All words |
| `src/features/factory` | The factory on the home page |
| `src/features/machines` | Concept machines and the Tools holograms |
| `src/features/manufacturing` | Production and maintenance panels |
| `src/three` | Shared materials |

## How 3D worked

Every machine is geometry written in code, with no downloaded models or textures. The home page draws the whole factory with a scripted camera, and `?area=<id>#explore` opens one area. Tools pages draw a machine as a hologram. Quality is chosen per device when the page opens.

## What worked

- Static HTML for every page, complete words without JavaScript, sitemap, metadata.
- Accessibility score 100 on the two pages measured.
- One set of machine models shared by the home page and Tools.

## What was missing for a buyer

- The site sold ERP software. It did not show what a factory can make, hold or prove.
- No machine list with limits, no inspection evidence, no rack-level stock.
- Models existed only as code, so a customer's CAD file could not replace one.
- No machine-readable limit on asset size.

## Measurements

Lighthouse, mobile preset, static build served locally.

| Page | Performance | Accessibility | LCP |
|---|---|---|---|
| `/` | 64 | 100 | 0.9 s |
| `/tools/cnc-machining-centre/` | 57 | not recorded | not recorded |

The performance figures are pulled down by blocking time, because the test machine has no graphics card and draws WebGL on the processor (147 s of blocking time on `/`). They say little about a real phone. SEO is 66 only because search engines are blocked until the company facts are real.

Output: 12 MB in total. Largest script: 935 KB before compression, which is three.js; it loads after the page.

## Corrections to the brief

The brief was written without seeing the code, so a few points differ:

- The home page's `production-line-b` is a mixing line. The CNC machines stand in `production-line-a`.
- The camera on `/` already exists and stays. The rule against scroll-tied cameras applies to the new pages.
- The existing models are our own, so no third-party model or licence was needed.
