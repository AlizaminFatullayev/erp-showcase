# Art direction of the facility

Target: the pictures an architectural photographer takes of a new plant. Overcast-bright daylight, white halls, grey steel, colour only where a real plant has it (racking, robots, safety markings).

## What made the first version look like a game

| Seen in the picture | Cause | Answer |
|---|---|---|
| Flat, evenly lit halls | One formula for indoor light, no bounce | Light path traced in Cycles and read by the live materials |
| Objects seem to float | No contact shade | Baked floor light, ambient occlusion, reflections in the sealed floor |
| Toy machines and trucks | Boxes and cylinders, hard edges, no joints | Modelled in Blender with rounded edges, panel gaps, hinges, glazing, bolts |
| Plastic surfaces | One roughness per colour | Concrete, asphalt, turf and wear textures at real scale, relief per finish |
| Model on a table | Camera high up, wide lens, empty horizon | 20 to 50 degree lenses, eye-level views, hills, woods and neighbouring plants |
| Strategy-game map | Labels everywhere, outlines, dark panels | No outlines, labels only with the roof open, white title line and drawers |

## Rules

- No glow outlines, no neon, no particles without a cause.
- Lenses: overview 29, halls about 42, machines 30 to 40 degrees vertical. Verticals stay close to upright.
- Exposure follows the camera indoors and out, like a photographer would set it.
- Interface is the white margin of a print. Panels open only on request.
- A section shows solid faces dark, and nothing that was cut away leaves a trace.

## Checking

`art/blender/reference.py` renders the same scene in Cycles from any browser camera. Compare the two before changing light or materials.

## Known limits

- People are simplified and read as mannequins within about three metres.
- Indoor light is baked. Moving large objects in the editor leaves their old shade until `art/README.md` is followed again.
- Small parts of concept machines (cables, fittings) are simplified. They follow no maker's design.
