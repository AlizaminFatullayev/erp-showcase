# Test report: facility platform, 1 January 2027

Static build served under `/erp-showcase`, Chromium with software WebGL.

| Test | Result |
|---|---|
| Typecheck, lint, asset limits, static build | Pass |
| Search opens the right machine and the address follows | Pass |
| Take a part off with its fasteners, put it back, take all 498 pieces apart | Pass |
| Floors, reset, Escape closes step by step | Pass |
| Presentation by keyboard: 11 steps, stops at the last, Escape ends it | Pass |
| Production run: start, jump to a stage, scene and panel show the same state | Pass |
| Walking, measuring a distance, line drawing, pulled-apart building, evening light | Pass |
| Saved view; shared link opens the presentation, without a way into the editor | Pass |
| Editor: number field, dragging an object, undo, hotspot | Pass |
| Phone size (390 x 844): zone, section, presentation, machine | Pass |
| Opening and closing machines five times | No growth in GPU resources |
| WebGL switched off | Picture and text instead of 3D |
| Old links `/?area=...`, older pages | Pass |

Cost of a frame: about 580 draw calls and 2.0 M triangles in the CNC hall, 720 and 2.1 M with the whole roof open.

Not tested: frame rate on a graphics card, Safari, Firefox, real phones, screen readers. Area measurement, file import and export, and fly mode were not run end to end in a browser.

# Test report: showcase, 31 December 2026

Static build, served locally under `/erp-showcase`, Chromium with software WebGL.

## Results

| Test | Steps | Result |
|---|---|---|
| Address state | Open 3D, pick an area and a machine, Back, Forward, reload a rack link, unknown ids | Pass |
| Tour | Six stops with Next and Previous, Esc ends it | Pass |
| Keyboard only | Tab to the plan, open an area, a machine, its page; hotspots, cut and axis sliders | Pass |
| Phone, upright (390 and 320 px wide) and sideways | No sideways overflow, panel at the bottom, a swipe over 3D scrolls the page | Pass |
| Reduced motion | Camera cuts, no idle movement | Pass |
| Slow 4G | Text readable after 0.2 s; plant in 3D after 4.9 s; progress and "Skip 3D" shown; layout shift 0.011 at most | Pass |
| WebGL switched off | Pictures, tables and messages instead of 3D | Pass |
| Share this view | The copied address opens the same view and camera | Pass |
| Filters | "Does my part fit?", material, batch search, empty results | Pass |
| Existing addresses | `/tools/*`, `/solutions/*`, other pages, `/?area=warehouse` | Pass |

## Lighthouse, mobile preset

| Page | Performance | Accessibility | Best practices | LCP | CLS |
|---|---|---|---|---|---|
| `/showcase/` | 98 | 100 | 100 | 0.9 s | 0 |
| `/showcase/quality/` | 96 | 100 | 100 | 0.8 s | 0 |
| `/showcase/warehouse/` | 98 | 100 | 100 | 0.9 s | 0 |
| `/showcase/machine/vmc-01/`, 3D off | 100 | 100 | 100 | 1.5 s | 0 |
| `/showcase/machine/vmc-01/`, software 3D | 66 | 100 | not recorded | 1.4 s | not recorded |
| `/`, 3D off | 93 | 100 | 100 | 3.2 s | 0 |
| `/`, software 3D | 65 | 100 | 100 | 0.9 s | 0 |

**The target of 85 on `/` is not proven.** With 3D on, this machine has no graphics card, so 143 s of blocking time is drawing on the processor. A real device has to confirm the figure. SEO is 63 to 66 because search engines stay blocked until the company facts are real.

## 3D budgets

| | Limit, computer / phone | Measured |
|---|---|---|
| Plant draw calls | 150 / 80 | 72 |
| Plant triangles | 600,000 / 200,000 | 172,036 / 154,320 |
| Machine model | 3 / 1.5 MB | 27 to 403 KB |
| Machine page draw calls | none set | 52 to 63 |
| First scripts | no three.js | none; 140 to 156 KB compressed on showcase pages |

Shadows on computers are drawn once when the scene opens, so that first frame costs more than the figures above.

## Found and fixed

- Hidden table labels widened `/showcase/` and `/showcase/warehouse/` on phones and pushed the menu button off the screen.
- A swipe that began on 3D did not scroll the page. The Tools holograms had the same fault.
- Closing 3D and opening it again showed the "3D not available" message.
- After a choice in the details panel the keyboard position jumped to the top of the page.
- Machine names overlapped on the phone floor plan.

## Not tested

- Safari and Firefox, and any real phone. Phone results come from emulation.
- Frame rate (targets 55 and 30). It needs a graphics card. Add `?debug=1` to a showcase address to see it.
- The under 100 ms target for switching views. Without a graphics card it took 137 to 207 ms on the second round.
- Screen readers. Names, roles and announcements were checked in the page code only.

## Photographic redesign of the facility, 2027-01-01

Checked on the static build under its live path, in Chromium with software rendering.

- Passed: search opens a machine, take off and put back, floors, reset, presentation from start to end by keyboard, saving and sharing a view, shared link opens read-only, editor (move by number and by dragging, undo, hotspot, presentation, zone), words without WebGL, old links.
- Looked at: all 12 zones, overview, approach, entrance, long section, exploded view, open roof, evening, phone layout. The main hall was compared with a Cycles render from the same camera.
- Drawing load at high quality: about 2.0 million triangles and 310 draw calls for the overview, up to 5.6 million and 800 inside the halls.
- Not tested: frame rate on a real graphics card, Safari, real phones and tablets.
- Found and fixed in the static build: the first view kept the camera's old direction and showed a neighbouring building. All 22 saved views were then measured against their targets. Development mode hides this fault, so check cameras on the static build.
