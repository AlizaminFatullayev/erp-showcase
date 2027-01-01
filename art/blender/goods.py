"""The plant's product (a helical geared motor), conveyor drive units and returnable totes."""
import math
from kit import Asset

def motor(a, c, r, l, x, y, z=0, fins=28, seg=28):
    """Finned induction motor lying along x; its flange is at x, its fan cowl at x - l."""
    a.cyl(c, r * .86, l * .74, x - l * .42, y, z, axis='x', seg=seg, b=0)
    a.cyl(c, r * 1.06, l * .07, x - l * .035, y, z, axis='x', seg=seg, b=.006)
    for i in range(fins):
        t = (i + .5) / fins * math.tau
        if abs(math.sin(t) - 1) < .12: continue
        a.push(x - l * .42, y, z, rx=t).box(c, l * .64, r * .2, .006, 0, r * .82, 0, r=.0015).pop()
    a.cyl(c, r, l * .2, x - l * .88, y, z, axis='x', seg=seg, b=.014)
    a.cyl('charcoal', r * .62, .004, x - l * .982, y, z, axis='x', seg=seg, b=0)
    for k in range(3): a.cyl(c, r * (.56 - k * .18), .006, x - l * .983, y, z, axis='x', seg=seg, b=0)
    a.box(c, l * .34, r * .42, r * 1.0, x - l * .42, y + r * .84, z, r=.012, seg=2)
    a.box(c, l * .36, r * .07, r * 1.06, x - l * .42, y + r * 1.24, z, r=.006)
    for s in (-1, 1): a.cyl('charcoal', r * .11, r * .3, x - l * .34 - (s > 0) * l * .14, y + r * 1.02, z + r * .6, axis='z', seg=12, b=.002)
    a.bolts([(x - l * .035 + .02, y + math.sin(t) * r * .95, z + math.cos(t) * r * .95) for t in [i * math.pi / 4 + .39 for i in range(8)]], r=.008, axis='x', c='steel')

def gearbox(a, c, x, y, w, h, d):
    """Cast gear case standing on feet: ribbed sides, bolted cover, output shaft along +x."""
    a.plate(c, [(-w / 2, 0), (w / 2, 0), (w / 2, h * .72), (w * .22, h), (-w * .30, h), (-w / 2, h * .8)], d, at=(x, y, 0), r=.014, fillet=.035)
    for s in (-1, 1):
        a.box(c, w * 1.16, .032, d * .24, x, y - .004, s * d * .5, r=.006)
        for u in (-.44, .44): a.cyl('steel', .012, .02, x + u * w * 1.1, y + .026, s * d * .53, seg=6, b=0)
        for u in (-.3, 0, .3): a.box(c, .014, h * .5, .02, x + u * w, y + .03, s * (d / 2 + .006), r=.004)
        a.cyl(c, h * .2, .022, x, y + h * .56, s * (d / 2 + .008), axis='z', seg=24, b=.005)
        a.bolts([(x + math.cos(t) * h * .16, y + h * .56 + math.sin(t) * h * .16, s * (d / 2 + .022)) for t in [i * math.tau / 6 for i in range(6)]], r=.007, c='steel')
    a.cyl('steel', .011, .03, x - .02, y + h, 0, seg=10, b=.002); a.tube('steel', [(x + .03, y + h - .01, 0), (x + .03, y + h + .05, 0), (x + .09, y + h + .05, 0), (x + .09, y + h - .02, 0)], .007, seg=6, bend=.02)
    a.cyl(c, h * .27, .05, x + w / 2 + .02, y + h * .42, 0, axis='x', seg=28, b=.008)
    a.cyl('silver', .034, .15, x + w / 2 + .11, y + h * .42, 0, axis='x', seg=20, b=.004); a.box('steelDark', .08, .012, .012, x + w / 2 + .13, y + h * .42 + .029, 0, r=.002)
    a.box('silver', .09, .05, .003, x - .05, y + h * .2, d / 2 + .004, r=.001)

def product():
    out = []
    for far in (False, True):
        a = Asset('product' + ('.far' if far else ''))
        for z in (-.15, .15): a.box('graphite', .74, .05, .06, 0, .02, z, r=.008)
        for x in (-.28, .28): a.box('graphite', .07, .02, .42, x, 0, 0, r=.004)
        if far:
            a.box('slate', .26, .36, .25, .15, .075, 0, r=.03); a.cyl('slate', .135, .4, -.19, .30, 0, axis='x', seg=12, b=.01)
            a.box('slate', .13, .07, .13, -.15, .41, 0, r=.01); a.cyl('silver', .034, .15, .37, .23, 0, axis='x', seg=8, b=0)
        else:
            gearbox(a, 'slate', .15, .08, .26, .37, .24); motor(a, 'slate', .135, .44, .02, .30)
        out.append(a)
    return out

def drive_unit():
    """Shaft-mounted geared motor under a conveyor frame; origin on the drum axis."""
    a = Asset('conveyor.motor'); a.cyl('housingDark', .1, .07, 0, 0, .05, axis='z', seg=28, b=.008)
    a.box('housingDark', .17, .2, .13, 0, -.14, .09, r=.025, seg=2); a.cyl('steel', .03, .05, 0, 0, .1, axis='z', seg=16)
    a.push(0, -.06, .16, ry=-math.pi / 2); motor(a, 'housingDark', .075, .3, .33, 0, fins=20, seg=20); a.pop()
    return a

def tote(far=False):
    """Euro stacking container 600 x 400 x 280, ribbed walls, rim and open grips."""
    a = Asset('tote' + ('.far' if far else '')); w, h, d = .6, .28, .4
    if far: a.box('slate', w, h, d, r=.012); return a
    t = .012
    for s in (-1, 1):
        a.box('slate', w - .03, h - .02, t, 0, .0, s * (d / 2 - .016), r=.003)
        a.box('slate', t, h - .02, d - .03, s * (w / 2 - .016), 0, 0, r=.003)
        for y in (.19, .245): a.box('slate', w, .016, .016, 0, y, s * (d / 2 - .008), r=.004); a.box('slate', .016, .016, d, s * (w / 2 - .008), y, 0, r=.004)
        for x in (-.2, -.07, .07, .2): a.box('slate', .01, .17, .014, x, .02, s * (d / 2 - .009), r=.002)
        for z in (-.13, .13): a.box('slate', .014, .17, .01, s * (w / 2 - .009), .02, z, r=.002)
        a.box('charcoal', .004, .035, .11, s * (w / 2 - .0085), .205, 0, r=.001)
        a.box('white', .1, .07, .002, -.0, .08, s * (d / 2 - .008), r=.0005)
    a.box('slate', w - .03, .012, d - .03, 0, .01, 0, r=.002)
    return a

def all_(): return [*product(), drive_unit(), tote(), tote(True)]
