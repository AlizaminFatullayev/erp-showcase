# Making the facility's models, surfaces and light

Everything here is own work, generated from these files. Needs Python 3.13 with `bpy==5.3.1 numba scipy pillow`, and Node.

| Step | Command | Writes |
|---|---|---|
| Surfaces | `python art/textures/surfaces.py public/textures/facility` | `public/textures/facility/*.webp` |
| Sky | `python art/textures/sky.py public/textures/facility/sky.webp` | `public/textures/facility/sky.webp` |
| Models | `python art/blender/build.py plant.glb`, then `npm run facility:library -- plant.glb` | `public/models/facility/plant.glb` |
| Scene for Cycles | `npm run facility:scene -- <stem>` | `<stem>.json`, `<stem>.bin` |
| Light | `python art/blender/light.py <stem> <work folder> floor 40`, the same with `air 80` and `yard 24`, then `… <stem> public/models/facility/victus pack` | `air.bin`, `floor.webp`, `yard.webp`, `light.json` |
| Reference picture | `python art/blender/reference.py <stem> out.png px,py,pz,tx,ty,tz,fov` | a Cycles render from a browser camera |

Light takes about 20 minutes on four processor cores. Run it again after moving walls or large objects.
