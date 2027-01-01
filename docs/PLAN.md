# Plan: the showcase

Since 1 January 2027 the home page is the facility platform, described in [FACILITY.md](FACILITY.md). This plan covers `/showcase/` only.

A factory sends `/showcase/` to a buyer before the first visit. It answers three questions: which machines and limits does the plant have, how are parts checked, and where is the material. 3D supports the answer and is never required to read it.

| Phase | Result | State |
|---|---|---|
| 0 | Audit, plan, schema | Done |
| 1 | `/showcase/` in HTML: floor plan, machine list with filters, details panel | Done |
| 2 | 3D plant, tour of six stops, state in the address | Done |
| 3 | Machine pages: solid, X-ray, section, work envelope, axis sliders, hotspots | Done |
| 3 | `/showcase/quality/` and `/showcase/warehouse/` | Done |
| 4 | Asset pipeline, size limits in the build, `/credits/` | Done |
| 5 | ERPNext connection | Later, as a separate pull request |

Existing addresses are unchanged, including `/?area=<id>#explore`.

## Addresses

| Address | State kept in it |
|---|---|
| `/showcase/` | `area`, `machine`, `rack` (a rack or a location such as `A-04-2`), `view=3d` |
| `/showcase/machine/<id>/` | `view=solid`, `xray`, `section`, `envelope`; `cut`, `pose`, `spot`, `cam` |
| Both | `debug=1` shows frame rate, draw calls and triangles |

## Decisions

- **Models are exported from code to glTF.** The parts keep names, so a customer's CAD file with the same part ids can replace a model without code changes.
- **Three sizes of each machine.** A plain block while loading, an outside-only `.plant.glb` on the floor, the full model on its own page.
- **One mesh per finish for everything that never moves.** This gave 72 draw calls for the whole plant, so batched meshes were not needed.
- **X-ray without bloom.** Edge glow comes from the material, which costs far less on phones. It lives in `src/three/materials/hologram.ts`.
- **The section view has its own cut in the shader.** Cut faces get a flat colour, so the machine reads as solid.
- **3D starts after a click on `/showcase/`** and in its own script. Machine pages load it with a "Skip 3D" button. No page downloads three.js in its first scripts.
- **Frames are drawn only when something changes.** Pixel ratio stops at 2 on computers and 1.5 on phones.
- **No KTX2 yet.** The models have no textures. Textured files get WebP at up to 1024 px; KTX2 needs an external program and can be added with the first textured model.
- **Reduced motion** turns camera moves into cuts and stops idle movement.

## Not built on purpose

Scroll-tied camera on the new pages, long intro, walking with the keyboard, sound, manufacturer logos, "live" numbers that are not live, and any ERPNext key in the browser.

## Phase 5

1. A read-only ERPNext user, limited to the fields in `SCHEMA.md`.
2. `ErpNextProvider` runs during the build or on a server, never in the browser.
3. Real numbers carry `source: "erpnext"` and their update time; the "Demo data" badge disappears only for those.
4. GitHub Pages is static, so data would be as fresh as the last build. Data that must be current needs a server host.
