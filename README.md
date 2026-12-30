# Industrial ERP website

An ERP company website built around a real-time 3D factory. Visitors select an area, open it as its own scene and see which ERP function belongs to each piece of equipment.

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

### Deploy from GitHub

Import the repository at https://vercel.com/new and keep the detected Next.js settings. Every push to the production branch then publishes the site. The site address is picked up automatically; set `NEXT_PUBLIC_SITE_URL` only for a custom domain.

GitHub Pages is not a fit as the project stands: it serves static files only, so the form endpoint and image resizing would not work there.

Search engines are told not to index the site while the company facts in `site.ts` are placeholders. That stops by itself once legal name, e-mail, phone and address are filled in.

### Form requests

The forms post to `/api/inquiries`, which validates again on the server and calls `src/features/inquiries/deliver.ts`. That file is the integration point. Without a webhook the visitor is told that nothing was sent and can copy the request. "Request sent" appears only after the receiving system accepts it. Add rate limiting at the host before launch.

## Where things are

- `src/features/factory/data/zones.ts`: the 12 areas, their equipment, cameras and module links. Everything else reads from here.
- `src/features/factory/scenes/`: one scene per area. `registry.ts` connects them to the areas.
- `src/store/factory-store.ts`: the shared selection used by the scene, panels, breadcrumbs and address bar.
- `src/content/en/`: all website text.

### Add an area

Add it to `zones.ts`, add its text to `src/content/en/zones.ts`, write a scene and list it in `scenes/registry.ts`. Then run `npm run stills` with the dev server open.

### Add Azerbaijani

Copy `src/content/en` to `src/content/az`, translate it, and register it in `src/content/index.ts`. TypeScript reports anything missing. Routing by language still has to be added.

## 3D behaviour

- All models are built in code, so there are no model files or third-party assets.
- The scene draws only when something changes. Machines stop when the stage is off screen, the tab is hidden, or the visitor has been idle for 14 seconds.
- Phones get simpler geometry, no shadows and a lower resolution.
- Without WebGL, rendered pictures replace the scene and every area stays selectable. `npm run stills` renders those pictures again after a scene changes.
