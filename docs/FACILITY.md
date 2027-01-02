# The facility platform

`/` is an interactive industrial site: explore it, open machines, run a production order, present it to others. `/editor` changes it. The earlier ERP home page is at `/erp`; old `/?area=…` links go there.

## Parts

| Path | Does |
|---|---|
| `src/data/facilities/` | The site as data: buildings, zones, objects, equipment, views, presentations, production run, figures |
| `src/features/facility/types.ts` | The shape of that data |
| `engine/` | Buildings from their description, finishes, sky, light, picture pipeline |
| `assets/` | Shapes that objects refer to by name |
| `equipment/` | How machines come apart |
| `scene/` | What runs in the canvas: world, camera, picking, labels, vehicles, production run |
| `store/` | One state for scene and interface; `personal.ts` keeps a person's changes |
| `ui/`, `editor/` | Interface for visitors, interface for editing |
| `share/` | Presentation links |

Nothing in `scene/` or `ui/` names a company.

## Another company or site

Copy `victus-works.ts` and its neighbours in `src/data/facilities/`, change them, and give the new object to `<Platform facility={…} />` on a page of its own. Positions are metres, x east, y up, z south.

## Data: live, demo, simulated

Every figure has a `source`, shown beside it. `demo` is invented, `simulated` comes from the production animation, `live` is only for values read from a connected system. Nothing is live today. The data connections listed in Settings are places to connect, all marked as not connected.

## Editor

Changes are stored as a patch, apart from the facility, in the browser of the person who made them. Export gives a JSON file, import reads and checks it. Restoring the original removes the patch; undo goes back up to 50 steps. Visitors do not see these changes, and shared links never open the editor.

There are no accounts, because the site is hosted as plain files. Publishing edits for everyone needs a server, or a developer who applies the exported file.

## Sharing

A link carries its presentation inside (`#show=…`): read-only, no expiry, no server. Private and expiring links are described in `ShareProvider` and switched off until a server with accounts exists.

Look and lenses: [ART-DIRECTION.md](ART-DIRECTION.md).

## Drawing large sites

- Repeated objects share shapes and are drawn as instances; buildings are merged by layer.
- Indoor light and yard shade are baked in Cycles (`art/README.md`) and loaded with the plant library.
- Interiors are neither drawn nor moved while every roof is closed and the camera is outside.
- The site is built in slices during the first frames: buildings first, then what stands inside. Detailed machine models load when a machine is opened.
- Pointer tests use boxes from the data, not the drawn triangles.
- Picture quality steps down by itself below 42 frames a second. Settings can fix it.
- Shadows are drawn again only when the building, the light or an object changes.
- `?debug=1` shows frame rate, draw calls, triangles, memory and load times.

WebGL 2 is the base. WebGPU is not used: the picture pipeline and finishes are GLSL and would have to be written twice.
