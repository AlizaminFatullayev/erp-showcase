# Showing a real machine from CAD

Three kinds of machine exist in the facility. The panel of every machine says which one it is.

| Kind | Source | Comes apart into |
|---|---|---|
| Real, open design | Mekanika Evo, published by its maker under CERN-OHL-S | 498 pieces, down to screws and washers |
| Concept | Drawn for this site. Public service literature, for example from Haas, is read only to learn how such machines are built; no drawing, text or logo is copied | Main assemblies |
| Customer's machine | The maker's CAD file, with written permission | Whatever the file holds |

No manufacturer's file of the third kind has been provided yet. The steps below were used for the Evo and work the same way for it.

## Before you start

1. Get permission in writing from the maker or dealer: showing the machine on a public website, in simplified form, downloadable by any visitor. A CAD file sent for planning a hall does not include this.
2. Ask for STEP (AP214 or AP242) as an assembly with part names, and the parts list.
3. Remove what must stay private. Everything under `public/` can be downloaded.

## Steps

```bash
pip install cadquery-ocp numpy scipy
python3 -I scripts/cad/1_mesh.py machine.step work/
python3 -I scripts/cad/2_take_apart.py work/ scripts/cad/<machine>.rules.json
node scripts/cad/3_pack.mjs work/ public/cad/<machine>
```

`<machine>.rules.json` holds what geometry cannot tell: name, licence, assemblies, units bought as one piece, colours and what has to come off first. Copy `mekanika-evo.rules.json` and adapt it.

Then:

1. Add the machine to `src/data/facilities/specs.ts` with a `real` entry: manufacturer, folder, documents. Use the maker's figures only.
2. Place it in the facility file with `machine("<key>", x, z)`.
3. Add its licence or permission to `assets/licenses.json` and put a `NOTICE.txt` in its folder.
4. Run `npm run check:assets`.

## What a piece knows

`tree.json` has one entry for each piece: `id`, name, assembly (`group`), part number, `mesh`, place, the pieces that must come off before it (`needs`), the direction it leaves in and, for the whole file, the source. "Take off" follows `needs`; "Put back" goes the other way.

Limits: the order comes from which fasteners pass through which part. Reach for a tool, torque and glue are not known. It explains a machine; it is not a service instruction.
