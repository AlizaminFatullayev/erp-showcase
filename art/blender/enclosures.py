"""Sheet-metal covers, doors, control cabinets and operator panels of the machine tools.
Measures follow src/features/machines/models, so each cover fits the mechanism inside it."""
import math
from kit import Asset, rect

W, D = 'housing', 'housingDark'
Y = .42  # underside of the covers

# body, lower band, door frame, accent
STYLES = dict(
    graphite=('#e2e3e3', '#2b2f33', '#2b2f33', '#8d2f26'),
    blue=('#dfe1e2', '#3a4047', '#33383d', '#2d5a86'),
    sand=('#d9d8d3', '#4a4f54', '#3a3f44', '#4a4f54'),
    green=('#dcdedd', '#4c5256', '#30353a', '#3f6b57'),
)
SPECS = {
    'cnc-machining-centre': dict(w=2.86, h=2.06, d=2.0, x=-.36, z=0, open=(-.31, .97, 1.9, 1.24), hump=(-.25, -.31, 1.13, 1.3, .44), style='graphite', cab=(1.42, -.1, .74, 1.95, 1.72)),
    'cnc-turning-centre': dict(w=3.4, h=1.7, d=1.62, x=0, z=.05, open=(.03, .84, 1.38, 1.06), leaves=1, style='blue'),
    'five-axis-machining-centre': dict(x=-.25, w=3.1, h=2.4, d=2.3, open=(-.1, .85, 1.9, 1.45), hump=(0, -.3, 1.5, 1.0, .2), style='graphite', cab=(1.72, .1, .72, 2.2, 1.7)),
    'horizontal-machining-centre': dict(x=-.2, w=3.3, h=2.1, d=2.3, open=(.35, .95, 1.6, 1.25), hump=(-1.0, -.2, 1.1, 1.5, .4), style='sand', cab=(-1.45, 1.42, .7, 1.9, .5)),
    'mill-turn-centre': dict(w=4.2, h=2.1, d=2.0, open=(.15, .85, 2.3, 1.3), hump=(-.2, -.2, 2.0, .9, .36), style='blue', cab=(2.48, 0, .7, 2.0, 1.5)),
    'vertical-turning-lathe': dict(w=2.7, h=2.75, d=2.5, open=(0, .8, 1.7, 1.7), hump=(.2, 0, 1.5, .9, .62), style='green', cab=(1.8, .1, .72, 2.1, 1.6)),
    'gear-hobbing-machine': dict(w=3.05, h=2.36, d=2.5, z=.1, open=(-.35, .85, 1.7, 1.5), style='green', cab=(1.95, .1, .7, 2.05, 1.4)),
    'cylindrical-grinder': dict(w=3.1, h=1.68, d=2.3, open=(-.05, .86, 2.1, .95), style='sand', cab=(1.98, 0, .7, 1.85, 1.5)),
    'swiss-type-lathe': dict(w=2.75, h=1.75, d=1.5, open=(.15, .95, 1.5, .95), leaves=1, style='blue', cab=(1.72, 0, .62, 1.85, 1.2)),
    'wire-edm-machine': dict(w=2.2, h=2.2, d=2.0, open=(0, .8, 1.6, 1.45), style='sand', cab=(1.55, 0, .72, 2.0, 1.6)),
}

def louvres(a, x, y, z, w, n, step=.026, face='z', c=D):
    """Pressed ventilation slots: thin blades standing off the sheet."""
    for i in range(n):
        if face == 'z': a.box(c, w, .012, .012, x, y + i * step, z, r=.004, rx=.5)
        else: a.box(c, .012, .012, w, x, y + i * step, z, r=.004, rz=-.5 if x > 0 else .5)

def warning(a, x, y, z, s=.05, ry=0):
    with a.push(x, y, z, ry=ry):
        a.plate('#d9a520', [(-s * .58, 0), (s * .58, 0), (0, s)], .002, r=0, fillet=s * .12)
        a.box('charcoal', s * .1, s * .36, .001, 0, s * .32, .0015, r=0); a.box('charcoal', s * .1, s * .1, .001, 0, s * .13, .0015, r=0)

def hood(name, w, h, d, open, x=0, z=0, hump=None, style='graphite', **_):
    body, band, frame, accent = STYLES[style]
    a = Asset(f'{name}.hood'); top = Y + h; f = z + d / 2; b = z - d / 2
    ox, oy, ow, oh = open; slope = min(.34, d * .16); cut = min(.24, (top - oy - oh) * .8)
    L, R = x - w / 2, x + w / 2
    # feet, recessed plinth and chip tray edge
    for px in (L + .18, x, R - .18):
        for pz in (b + .2, f - .25):
            a.cyl('steelDark', .07, .03, px, 0, pz, seg=18); a.cyl('steel', .022, .09, px, .03, pz, seg=12, b=0); a.cyl('steel', .038, .02, px, .05, pz, seg=6)
    a.box(band, w - .1, Y - .1, d - .14, x, .09, z - .03, r=.02)
    a.box(band, w + .012, .035, d + .01, x, Y - .035, z, r=.008)
    # side walls: two or three folded panels with real joints, upper front corner raked back
    for s, px in ((-1, L), (1, R)):
        n = 3 if d > 1.9 else 2; seam = [b + .004 + (d - .012) * i / n for i in range(n + 1)]
        for i in range(n):
            z0, z1 = seam[i] + .003, seam[i + 1] - .003
            out = [(z0, Y), (z1, Y), (z1, top), (z0, top)] if i < n - 1 else [(z0, Y), (z1, Y), (z1, top - cut), (z1 - slope, top), (z0, top)]
            holes = []
            if i == n - 1 and h > 1.9: holes = [(rect(z0 + .16, oy + .25, z1 - .14, min(oy + oh - .15, top - cut - .2)), .05)]
            a.plate(body, out, .045, holes, at=(px, 0, 0), face='x', r=.008, fillet=.012)
            if holes:
                q = holes[0][0]; a.plate('glass', rect(q[0][0] - .01, q[0][1] - .01, q[2][0] + .01, q[2][1] + .01), .008, at=(px, 0, 0), face='x', r=0)
                a.plate('rubber', rect(q[0][0] - .02, q[0][1] - .02, q[2][0] + .02, q[2][1] + .02), .05, [(q, .05)], at=(px + s * .002, 0, 0), face='x', r=.003, fillet=.06)
            mid = (z0 + z1) / 2
            if i == 0:
                a.plate(body, rect(mid - .24, Y + .2, mid + .24, Y + 1.05), .012, at=(px + s * .026, 0, 0), face='x', r=.004, fillet=.02)
                louvres(a, px + s * .034, Y + .3, mid, .36, 14, face='x')
                a.box('charcoal', .012, .09, .035, px + s * .036, Y + .86, mid + .18, r=.005)
            if i == 1 and n == 3:
                a.plate(body, rect(mid - .27, Y + .12, mid + .27, top - .45), .012, at=(px + s * .026, 0, 0), face='x', r=.004, fillet=.02)
                for yy in (Y + .35, top - .7): a.cyl('steelDark', .012, .08, px + s * .038, yy, mid - .275, seg=10)
                a.cyl('steelDark', .018, .014, px + s * .038, Y + (h * .45), mid + .22, axis='x', seg=16)
    # back
    a.plate(body, rect(L + .03, Y, R - .03, top - .02), .03, at=(0, 0, b + .01), r=.006, fillet=.01)
    louvres(a, x + w * .22, Y + .25, b - .012, w * .3, 16)
    # front: one fascia cut out for the doors, a raked visor above it
    a.plate(body, rect(L + .026, Y, R - .026, top - cut), .05, [(rect(ox - ow / 2, oy, ox + ow / 2, oy + oh), .03)], at=(0, 0, f - .004), r=.01, fillet=.02)
    a.plate(frame, rect(ox - ow / 2 - .07, oy - .07, ox + ow / 2 + .07, min(oy + oh + .09, top - cut - .01)), .012, [(rect(ox - ow / 2, oy, ox + ow / 2, oy + oh), .03)], at=(0, 0, f + .024), r=.004, fillet=.05)
    ln = math.hypot(slope, cut); ang = math.atan2(slope, cut)
    a.box(body, w - .052, ln + .01, .04, x, top - cut / 2 - ln / 2 - .006, f - slope / 2 - .008, r=.012, seg=2, rx=-ang)
    # lower front: two service flaps, an accent line, maker's blank plate
    for s in (-1, 1): a.plate(body, rect(x + s * w * .245 - w * .225, Y + .03, x + s * w * .245 + w * .225, oy - .11), .01, at=(0, 0, f + .024), r=.004, fillet=.02)
    for s in (-1, 1): a.cyl('steelDark', .016, .012, x + s * w * .07, oy - .16, f + .032, axis='z', seg=14)
    a.box(accent, w - .05, .016, .008, x, oy - .096, f + .022, r=.002)
    a.box('steel', .2, .045, .003, L + .22, top - cut - .1, f + .022, r=.001); a.box('charcoal', .15, .012, .003, L + .22, top - cut - .083, f + .024, r=0)
    warning(a, ox + ow / 2 + .1 if R - ox - ow / 2 > .2 else L + .12, oy + oh * .62, f + .023, .06)
    a.box('#dfe0de', .07, .05, .002, ox + ow / 2 + .1 if R - ox - ow / 2 > .2 else L + .12, oy + oh * .54, f + .022, r=0); a.box('#a5342b', .07, .014, .002, ox + ow / 2 + .1 if R - ox - ow / 2 > .2 else L + .12, oy + oh * .575, f + .023, r=0)
    # roof sheets with folded edges
    rb, rf = b + .02, f - slope; n = max(2, round(w / 1.1))
    for i in range(n):
        x0 = L + .02 + (w - .04) * i / n + .003; x1 = L + .02 + (w - .04) * (i + 1) / n - .003
        a.box(body, x1 - x0, .03, rf - rb, (x0 + x1) / 2, top - .018, (rb + rf) / 2, r=.01)
        a.bolts([((x0 + x1) / 2 + sx * (x1 - x0) * .42, top + .012, rb + .08 + k * (rf - rb - .16)) for sx in (-1, 1) for k in (0, .5, 1)], axis='y', r=.008)
    if hump:
        hx, hz, hw, hd, hh = hump; hz = max(hz, b + hd / 2 + .03)
        a.box(body, hw, hh + .04, hd, hx, top, hz, r=.045, seg=3)
        louvres(a, hx, top + hh * .3, hz + hd / 2 + .004, hw * .55, max(3, int(hh * .5 / .026)))
        a.box(D, hw * .5, .03, hd * .4, hx, top + hh + .03, hz - hd * .1, r=.01)
        for s in (-1, 1): a.tube('steel', [(hx + s * hw * .36, top + hh + .03, hz - .07), (hx + s * hw * .36, top + hh + .1, hz - .07), (hx + s * hw * .36, top + hh + .1, hz + .07), (hx + s * hw * .36, top + hh + .03, hz + .07)], .009, seg=8, bend=.02)
    # mist separator on the roof with its hose
    mx = R - .5 if not hump or hump[0] + hump[2] / 2 < R - .85 else L + .45
    mz = b + .5
    a.box(D, .42, .05, .42, mx, top + .01, mz, r=.01); a.box('#c8caca', .38, .46, .38, mx, top + .06, mz, r=.03, seg=2); a.cyl(D, .15, .1, mx, top + .52, mz, seg=28)
    louvres(a, mx, top + .14, mz + .195, .26, 6); a.cyl('steelDark', .1, .03, mx, top + .62, mz, seg=24)
    a.tube('charcoal', [(mx, top + .26, mz + .19), (mx, top + .26, mz + .42), (mx - .05, top + .03, mz + .5)], .06, seg=14, bend=.16)
    # air service unit and conduit on the rear of the left side
    with a.push(L - .05, 1.1, b + .22):
        for k in range(3): a.cyl('#c9ccd0' if k else 'cobalt', .028, .12, 0, 0, k * .075, seg=14); a.box('steelDark', .05, .05, .06, 0, .12, k * .075, r=.006)
        a.tube('charcoal', [(0, .145, -.04), (0, .145, -.12), (0, .6, -.12), (.05, .8, -.12)], .01, seg=8, bend=.05)
    # chip conveyor leaving on the left with its discharge head
    if name not in ('wire-edm-machine', 'cylindrical-grinder', 'horizontal-machining-centre'):
        cz = z + .1
        a.box(D, .5, .26, .5, L - .15, .1, cz, r=.015)
        with a.push(L - .62, .62, cz, rz=-.95): a.box(D, 1.1, .2, .46, 0, -.1, 0, r=.012); [a.bolts([(-.5 + k * .2, .105, s * .2) for k in range(6)], axis='y') for s in (-1, 1)]
        a.box(D, .42, .34, .5, L - 1.05, .96, cz, r=.03, seg=2); a.cyl('cobalt', .07, .2, L - 1.05, 1.16, cz + .34, axis='z', seg=20); a.box('graphite', .3, .1, .4, L - 1.1, .87, cz, r=.01)
    return a

def doors(name, w, d, open, z=0, leaves=2, style='graphite', **_):
    body, band, frame, accent = STYLES[style]
    a = Asset(f'{name}.doors'); ox, oy, ow, oh = open; f = z + d / 2 + .012; lw = ow / leaves
    for i in range(leaves):
        cx = ox - ow / 2 + lw * (i + .5); fz = f + (.0 if i % 2 == 0 else .0)
        o = rect(cx - lw / 2 + .003, oy + .004, cx + lw / 2 - .003, oy + oh - .004)
        side = 1 if (leaves == 1 or i == 0) else -1
        win = rect(cx - lw / 2 + (.09 if side > 0 else .15), oy + .16, cx + lw / 2 - (.15 if side > 0 else .09), oy + oh - .13)
        a.plate(body if i % 2 == 0 and leaves == 1 else frame, o, .034, [(win, .06)], at=(0, 0, fz), r=.008, fillet=.016)
        a.plate('rubber', rect(win[0][0] - .018, win[0][1] - .018, win[2][0] + .018, win[2][1] + .018), .006, [(win, .06)], at=(0, 0, fz + .019), r=.002, fillet=.075)
        a.plate('glass', rect(win[0][0] - .01, win[0][1] - .01, win[2][0] + .01, win[2][1] + .01), .012, at=(0, 0, fz), r=0, fillet=.06)
        hx = cx + side * (lw / 2 - .07); hh = min(.62, oh * .55); y0 = oy + oh * .24
        a.tube('silver', [(hx, y0, fz + .014), (hx, y0, fz + .07), (hx, y0 + hh, fz + .07), (hx, y0 + hh, fz + .014)], .013, seg=12, bend=.03)
        for yy in (y0, y0 + hh): a.cyl('steelDark', .022, .008, hx, yy, fz + .02, axis='z', seg=16)
    a.box('charcoal', .09, .05, .04, ox + .0, oy + oh - .055, f + .034, r=.006)
    a.box('steel', ow + .1, .012, .03, ox, oy - .016, f + .012, r=.003)
    return a

def cabinet(name, cab, style='graphite', **_):
    body, band, frame, accent = STYLES[style]; x, z, w, h, d = cab; y = .12
    a = Asset(f'{name}.cabinet'); f = z + d / 2
    a.box(band, w - .06, .1, d - .06, x, .02, z, r=.006)
    a.box(body, w, .03, d, x, y + h - .01, z, r=.01)
    for s in (-1, 1): a.plate(body, rect(z - d / 2, y, z + d / 2 - .03, y + h), .022, at=(x + s * (w / 2 - .011), 0, 0), face='x', r=.005, fillet=.012)
    a.plate(body, rect(x - w / 2, y, x + w / 2, y + h), .022, at=(0, 0, z - d / 2 + .011), r=.005)
    a.plate(body, rect(x - w / 2 + .002, y + .004, x + w / 2 - .002, y + h - .012), .03, at=(0, 0, f - .012), r=.008, fillet=.014)
    # side doors, hinges, swing handle and the red main switch
    n = 2 if d > 1 else 1; out = 1 if x > 0 else -1; px = x + out * (w / 2 + .006)
    for i in range(n):
        z0 = z - d / 2 + .04 + (d - .09) * i / n; z1 = z - d / 2 + .04 + (d - .09) * (i + 1) / n - .012
        a.plate(body, rect(z0, y + .05, z1, y + h - .06), .014, at=(px, 0, 0), face='x', r=.005, fillet=.014)
        for yy in (y + .25, y + h / 2, y + h - .3): a.cyl('steelDark', .01, .07, px + out * .01, yy, z0 + .004, seg=10)
        a.box('charcoal', .018, .17, .034, px + out * .012, y + h * .48, z1 - .05, r=.006); a.box('steel', .012, .13, .02, px + out * .024, y + h * .48 + .02, z1 - .05, r=.004)
        louvres(a, px + out * .011, y + .14, (z0 + z1) / 2, (z1 - z0) * .55, 10, face='x'); warning(a, px + out * .009, y + h * .74, (z0 + z1) / 2, .09, ry=math.pi / 2 * out)
    a.box('#d9a520', .07, .07, .006, x - w * .3, y + h - .22, f + .006, r=.002); a.cyl('#a5342b', .024, .02, x - w * .3, y + h - .185, f + .016, axis='z', seg=18); a.box('#a5342b', .012, .05, .014, x - w * .3, y + h - .21, f + .03, r=.003)
    # cooling unit
    a.box('#cfd1d1', w * .62, .46, .16, x, y + h * .5, z - d / 2 - .08, r=.02, seg=2); louvres(a, x, y + h * .5 + .08, z - d / 2 - .165, w * .42, 10)
    return a

def panel():
    """Operator panel, .54 wide and .86 high, underside at the origin, looking along +z."""
    a = Asset('panel'); w, h = .54, .86
    a.box('#35393e', w, h, .07, 0, 0, 0, r=.02, seg=3); a.box('#d8dada', w - .02, h - .02, .02, 0, .01, .032, r=.008, seg=2)
    a.plate('#16181a', rect(-.235, .40, .235, .80), .008, at=(0, 0, .044), r=.002, fillet=.014)
    a.box('screen', .42, .33, .003, 0, .435, .048, r=0)
    # picture: tool path on the left, positions on the right, soft keys below
    for i, (ww, c) in enumerate(((.13, 'screenLine'), (.1, 'screenLine'), (.12, 'screenLine'), (.07, 'greenLight'))): a.box(c, ww, .009, .001, .115 + (ww - .13) / 2, .70 - i * .042, .0502, r=0)
    a.tube('screenLine', [(-.17, .56, .0505), (-.17, .68, .0505), (-.1, .70, .0505), (-.02, .66, .0505), (-.02, .56, .0505), (-.17, .56, .0505)], .0015, seg=4, bend=.03)
    for i in range(7): a.box('#3c4248', .045, .016, .001, -.18 + i * .06, .445, .0502, r=0)
    for i in range(8): a.box('#c4c7c8', .038, .02, .008, -.189 + i * .054, .373, .044, r=.003)
    for r_ in range(4):
        for k in range(6): a.box('#eceded' if (r_ + k) % 5 else '#5b6269', .03, .022, .009, -.205 + k * .037, .24 + r_ * .029, .044, r=.004)
    for k, c in enumerate(('#3f6b57', '#a5342b', '#d8dada')): a.cyl('steelDark', .017, .006, .07 + k * .055, .325, .045, axis='z', seg=18); a.cyl(c, .013, .012, .07 + k * .055, .325, .05, axis='z', seg=18)
    for px in (.07, .17):
        a.cyl('#1b1d1f', .034, .008, px, .25, .046, axis='z', seg=28); a.cyl('#2a2d30', .024, .026, px, .25, .058, axis='z', seg=24, b=.005); a.box('#eceded', .003, .014, .002, px, .252, .072, r=0)
    a.cyl('#1b1d1f', .052, .01, -.12, .12, .046, axis='z', seg=36); a.cyl('#c9cbcc', .044, .018, -.12, .12, .056, axis='z', seg=36); a.cyl('#2a2d30', .008, .02, -.098, .14, .07, axis='z', seg=12)
    a.cyl('#d9a520', .042, .006, .15, .12, .045, axis='z', seg=32); a.cyl('steelDark', .014, .03, .15, .12, .055, axis='z', seg=14); a.lathe('#a5342b', [(.0, .03), (.02, .029), (.029, .02), (.029, .006), (.018, 0), (0, 0)], .15, .12, .062, seg=28, axis='z')
    return a

def all_(): return [f(k, **s) for k, s in SPECS.items() for f in ((hood, doors) + ((cabinet,) if 'cab' in s else ()))] + [panel()]
