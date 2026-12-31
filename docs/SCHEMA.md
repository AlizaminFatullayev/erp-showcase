# Showcase data

- Shape and checks: `src/features/showcase/data/schema.ts` (zod)
- Data: `src/data/demo-plant.json`
- Access: `DataProvider` in `src/features/showcase/data/provider.ts`, with `DemoProvider` in use and `ErpNextProvider` as a placeholder

The build stops when a field is missing or a reference points to nothing. The file is read on the server only.

Every number that would come from a system has a `source`. `"demo"` puts a "Demo data" badge beside it.

## Units

Limits, travels and tolerances are millimetres. Floor positions are metres from the middle of the hall: x to the right, z to the front, y up. Rotations are radians in `rotationY`, degrees in robot axes.

## Objects

| Object | Key fields |
|---|---|
| `facility` | `name`, `isDemo`, `hall`, `areaM2`, `certifications`, `areas`, `tour` (5 to 7 stops) |
| `area` | `id` (same as on the home page), `footprint`, `summary`, `evidence`, `cameraStop`, `machineIds`, `rackIds` |
| `machine` | `type`, `modelUrl`, `lodUrl`, `posterUrl`, `transform`, `specs`, `envelope`, `kinematics`, `hotspots` (8 at most), `status` |
| `rack` | `code`, `bays`, `levels`, `origin`, `locations` |
| `quality` | `equipment`, `firstArticle`, `capability` (25 samples or more) |
| `counts` | `location`, `itemCode`, `system`, `counted`, `note` |

`specs.maxPartMm` is what "Does my part fit?" compares with, trying every orientation of the part. `specs.travelMm` is how far the axes move, which is a different number.

### Axes

Each entry of `kinematics` moves every model node whose `extras.part` equals `partId`. The slider shows `min` to `max` in the numbers on the control panel. The part's position is `origin + sign × value`, in metres or degrees.

### Hotspots

`partId` decides where the point sits and `views` in which views it shows.

## ERPNext mapping (phase 5)

Based on ERPNext's standard doctypes. Check it against the customer's own installation before connecting, because fields are often customised.

| Showcase | ERPNext |
|---|---|
| `facility.name` | Company |
| `area` | Plant Floor, or a parent Warehouse for storage |
| `machine.displayName` | Workstation |
| `machine.specs` | Custom fields on Workstation; ERPNext has none for travel or tolerance |
| `machine.status.state` | Workstation status |
| `machine.status.workOrder` | Work Order, through its Job Card |
| `rackLocation.code` | Warehouse, one per location |
| `rackLocation.items` | Bin (`item_code`, `actual_qty`, `stock_uom`) |
| `rackLocation.items.batch` | Batch |
| `counts` | Stock Reconciliation and its items |
| `quality.firstArticle` | Quality Inspection and its readings |
| `quality.capability.samples` | Readings of one characteristic across Quality Inspections |

The 3D fields (`transform`, `cameraStop`, `kinematics`, `hotspots`, `envelope`) have no place in ERPNext and stay in this file.

Never publish customer names, prices or drawings through this file: everything in it is public.
