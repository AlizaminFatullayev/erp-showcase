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

def all_(): return [*product(), drive_unit(), tote(), tote(True), *more()]

# ---------------------------------------------------------------- pallets and what stands on them
def deck(a):
    """EUR pallet 1200 x 1000: boards with gaps on three runners of blocks."""
    for i, z in enumerate((-.43, -.215, 0, .215, .43)): a.box('wood', 1.2, .022, .145 if i % 2 == 0 else .1, 0, .122, z, r=0)
    for x in (-.53, 0, .53): a.box('wood', .1, .022, 1, x, .1, 0, r=0); a.box('woodDark', .1, .022, 1, x, 0, 0, r=0); [a.box('woodDark', .1, .078, .12, x, .022, z, r=0) for z in (-.43, 0, .43)]

def pallet():
    a = Asset('pallet'); deck(a); return a

def drums():
    """Four 200 litre steel drums with rolling hoops, rims and bungs."""
    a = Asset('pallet.drums'); deck(a)
    for x in (-.295, .295):
        for z in (-.245, .245):
            p = [(0, .01), (.268, .01), (.29, 0), (.294, .012), (.285, .024)]
            for y in (.3, .58): p += [(.285, y - .025), (.296, y - .008), (.296, y + .008), (.285, y + .025)]
            p += [(.285, .84), (.294, .856), (.292, .874), (.272, .872), (.268, .855), (0, .858)]
            a.lathe('blue', p, x=x * .99, y=.146, z=z * 1.0, seg=20)
            a.cyl('silver', .032, .012, x + .17, 1.005, z, seg=10, b=0); a.cyl('steelDark', .016, .01, x - .18, 1.005, z, seg=8, b=0)
    return a

def wrapped(name, h, seed):
    """Goods under stretch film: layers show through as soft steps, film pulled in at the corners and gathered at the foot."""
    import random; R = random.Random(seed); a = Asset(name); deck(a); secs = []; n = 28; rows = round(h / .27)
    for j in range(rows * 4 + 1):
        t = j / (rows * 4); edge = (j % 4 in (0,)) and 0 < j < rows * 4
        w, d = .575 - .012 * edge - R.uniform(0, .006), .475 - .012 * edge - R.uniform(0, .006)
        if j == 0: w, d = .6, .5
        sec = []
        for i in range(n):
            u = i / n * math.tau; c, s = math.cos(u), math.sin(u); k = 2 / 9
            rip = R.uniform(-.004, .004)
            sec.append((math.copysign(abs(c) ** k, c) * (w + rip), (.11 if j == 0 else .146 + t * h), math.copysign(abs(s) ** k, s) * (d + rip)))
        secs.append(sec)
    a.loft('film', secs, smooth=0, angle=62)
    a.box('white', .15, .21, .002, .28, .146 + h * .55, .478, r=.0005); a.box('charcoal', .11, .03, .003, .28, .146 + h * .55 + .03, .478, r=0); a.box('charcoal', .11, .008, .003, .28, .146 + h * .55 + .15, .478, r=0)
    return a

def cartons(name, rows, seed):
    """Brick-stacked cartons with open joints, tape and labels."""
    import random; R = random.Random(seed); a = Asset(name); deck(a); h = .3
    for l in range(rows):
        cells = [(.58, .48, x, z) for x in (-.295, .295) for z in (-.245, .245)] if l % 2 == 0 else [(.385, .48, x, z) for x in (-.395, 0, .395) for z in (-.245, .245)]
        for w, d, x, z in cells:
            y = .146 + l * (h + .003); g = R.uniform(.9, 1.08); c = ':paint:#%02x%02x%02x' % tuple(int(v * g) for v in (168, 139, 107)); j = R.uniform(-.006, .006)
            a.box(c, w, h, d, x + j, y, z + j, r=.005)
            s = 1 if z > 0 else -1; a.box(':gloss:#b79d7c', .05, h * .22, .002, x + j, y + h * .78, z + j + s * (d / 2 + .0005), r=0); a.box(':gloss:#b79d7c', .05, .002, d, x + j, y + h, z + j, r=0)
            if R.random() < .6: a.box('white', .1, .07, .002, x + j + w * .27, y + .05, z + j + s * (d / 2 + .0005), r=0)
    return a

# ---------------------------------------------------------------- utilities, laboratory, handling
def boiler():
    """Fire-tube steam boiler, 4 m shell in sheet cladding, hinged front, burner, gauges and ladder rail."""
    a = Asset('boiler'); a.box('graphite', 4.5, .16, .16, 0, .08, -.55); a.box('graphite', 4.5, .16, .16, 0, .08, .55)
    for x in (-1.6, 0, 1.6): a.box('graphite', .14, .16, 1.3, x, .08, 0); a.plate('graphite', [(-.62, .2), (.62, .2), (.72, .7), (-.72, .7)], .03, at=(x, 0, 0), face='x')
    for x in (-2, 2): [a.box('graphite', .3, .08, .3, x, 0, z) for z in (-.55, .55)]
    a.cyl('silver', .99, 3.9, 0, 1.35, 0, axis='x', seg=56, b=.02)
    for x in (-1.9, -.95, 0, .95, 1.9): a.cyl('steel', 1.0, .05, x, 1.35, 0, axis='x', seg=56, b=.008)
    for s in (-1, 1):
        a.cyl('slateDark', 1.05, .09, s * 2.02, 1.35, 0, axis='x', seg=56, b=.015); a.cyl('slateDark', .96, .07, s * 2.1, 1.35, 0, axis='x', seg=48, b=.02)
        a.bolts([(s * 2.07, 1.35 + math.sin(i / 24 * math.tau) * 1.005, math.cos(i / 24 * math.tau) * 1.005) for i in range(24)], r=.022, axis='x', c='steel', h=.05)
    a.box('steelDark', .1, .5, .1, 2.12, 1.1, -1.02, r=.02); a.cyl('steelDark', .42, .1, 2.17, 1.15, 0, axis='x', seg=36, b=.02)
    a.loft('red', [[(x, 1.15 + math.sin(i / 20 * math.tau) * r, math.cos(i / 20 * math.tau) * r) for i in range(20)] for x, r in ((2.2, .24), (2.34, .25), (2.36, .33), (2.86, .33), (2.92, .28))])
    a.cyl('graphite', .25, .28, 2.66, 1.15, .42, axis='z', seg=28, b=.02); a.cyl('charcoal', .1, .3, 2.62, 1.52, .1, axis='x', seg=20); a.box('graphite', .24, .3, .16, 2.62, 1.45, -.18, r=.02, seg=2)
    a.tube('brass', [(2.5, .84, 0), (2.5, .5, 0), (2.5, .5, 1.1), (1.4, .5, 1.15)], .035, seg=12, bend=.08)
    a.cyl('steel', .32, .2, .3, 2.3, 0, seg=32, b=.01); a.cyl('steelDark', .36, .05, .3, 2.5, 0, seg=32, b=.006); a.bolts([(.3 + math.cos(i / 10 * math.tau) * .32, 2.55, math.sin(i / 10 * math.tau) * .32) for i in range(10)], r=.02, axis='y', h=.03)
    for x in (.9, 1.3): a.cyl('steel', .07, .25, x, 2.32, 0, seg=18); a.cyl('red', .05, .22, x, 2.56, 0, seg=14); a.tube('steel', [(x, 2.72, 0), (x, 2.72, .3), (x, 3.3, .3)], .035, seg=10, bend=.06)
    for z in (-.36, .36): a.cyl('graphite', .08, .05, 1.96, 2.05, z, axis='x', seg=24)
    a.box('housing', .16, 1.1, .7, 1.35, .9, 1.16, r=.02, seg=2); a.box('screen', .01, .2, .3, 1.436, 1.55, 1.16, r=.003); [a.cyl(c, .018, .03, 1.44, 1.4, 1.02 + i * .07, axis='x', seg=12) for i, c in enumerate(('greenLight', 'steelDark', 'red'))]
    return a

def cabinet():
    """One switchgear cubicle 800 x 2200 x 900: door with gap, hinges, lever, instrument window, vents."""
    a = Asset('switchgear'); a.box('graphite', .8, .1, .88, 0, 0, 0, r=.004); a.box('housing', .796, 2.1, .86, 0, .1, 0, r=.006)
    a.box('charcoal', .772, 1.99, .004, 0, .15, .431, r=0); a.box('housing', .76, 1.32, .02, 0, .16, .442, r=.006); a.box('housing', .76, .64, .02, 0, 1.495, .442, r=.006)
    a.box('charcoal', .44, .24, .006, 0, 1.78, .453, r=.01); a.box('screen', .4, .2, .004, 0, 1.8, .457, r=.006)
    for i, c in enumerate(('greenLight', 'amberLight', 'slateDark')): a.cyl('steel', .017, .01, -.2 + i * .07, 1.64, .456, axis='z', seg=14, b=0); a.cyl(c, .012, .018, -.2 + i * .07, 1.64, .458, axis='z', seg=12)
    a.cyl('graphite', .035, .012, .2, 1.64, .457, axis='z', seg=20); a.box('graphite', .016, .07, .02, .2, 1.605, .468, r=.004)
    a.box('steelDark', .03, .2, .012, .32, .78, .457, r=.006); a.box('graphite', .022, .13, .025, .32, .84, .466, r=.006)
    for y in (.3, .8, 1.3): a.cyl('steelDark', .01, .07, -.385, y, .45, seg=8)
    for i in range(7): a.box('charcoal', .34, .008, .004, 0, .26 + i * .022, .4525, r=0)
    a.plate('amber', [(-.05, 0), (.05, 0), (0, .09)], .003, at=(0, 1.2, .4535), r=.0005, fillet=.008); return a

def cmm():
    """Bridge measuring machine 1.2 x 2 m: granite table on a welded stand, air-bearing bridge in covers, quill, probe and tip rack."""
    G = ':gloss:#26282a'; a = Asset('cmm')
    for z in (-1.35, 1.35):
        for x in (-.72, .72): a.box('slate', .2, .5, .2, x, .06, z, r=.012); a.cyl('steelDark', .11, .06, x, 0, z, seg=24, b=.01)
        a.box('slate', 1.5, .16, .14, 0, .3, z, r=.01)
    for x in (-.72, .72): a.box('slate', .14, .16, 2.7, x, .3, 0, r=.01)
    a.box(G, 1.9, .32, 3.3, 0, .58, 0, r=.018, seg=2); a.box(G, .16, .14, 3.3, -.8, .9, 0, r=.01, seg=2)
    for i in range(4):
        for k in range(6): a.cyl('steel', .012, .003, -.5 + i * .36, .9, -1.25 + k * .5, seg=10, b=0)
    sec = lambda x, y, z, w, d, n=20, k=6: [(x + math.copysign(abs(math.cos(i / n * math.tau)) ** (2 / k), math.cos(i / n * math.tau)) * w, y, z + math.copysign(abs(math.sin(i / n * math.tau)) ** (2 / k), math.sin(i / n * math.tau)) * d) for i in range(n)]
    Z = -.35
    a.box('graphite', .34, .2, .98, -.82, 1.03, Z, r=.02, seg=2); a.loft('housing', [sec(-.84, 1.2, Z, .17, .46), sec(-.84, 1.3, Z, .165, .42), sec(-.84, 1.9, Z, .14, .27), sec(-.84, 2.22, Z, .135, .25)], smooth=0)
    a.box('graphite', .16, .2, .5, .87, .92, Z, r=.02, seg=2); a.loft('housing', [sec(.87, 1.1, Z, .1, .23), sec(.87, 1.3, Z, .095, .2), sec(.87, 2.22, Z, .09, .19)], smooth=0)
    a.box('housing', 2.02, .36, .46, 0, 2.2, Z, r=.05, seg=3); a.box('slateDark', 1.5, .1, .012, 0, 2.29, Z + .232, r=.004); a.box('charcoal', 1.56, .03, .3, 0, 2.19, Z, r=.004)
    a.box('housing', .42, .62, .3, .12, 2.08, Z + .36, r=.04, seg=3); a.box('housing', .24, 1.0, .22, .12, 2.68, Z + .36, r=.035, seg=3); a.box('slateDark', .24, .012, .004, .12, 2.5, Z + .512, r=0)
    a.box(G, .11, .9, .11, .12, 1.52, Z + .36, r=.008); a.cyl('graphite', .045, .07, .12, 1.45, Z + .36, seg=24); a.ball('graphite', .042, .12, 1.43, Z + .36); a.cyl('steel', .014, .09, .12, 1.3, Z + .36, seg=14); a.cyl('steel', .0025, .07, .12, 1.235, Z + .36, seg=8, b=0); a.ball('red', .006, .12, 1.233, Z + .36)
    a.tube('charcoal', [(-.9, 1.3, Z - .4), (-1.05, 1.9, Z - .45), (-.9, 2.6, Z - .2), (-.1, 2.75, Z), (.1, 2.9, Z + .2)], .025, seg=10, bend=.2)
    a.box('steelDark', .46, .03, .4, .12, .9, .3, r=.006); a.lathe('steel', [(0, 0), (.16, 0), (.16, .05), (.11, .06), (.11, .2), (.075, .21), (.075, .12), (0, .12)], x=.12, y=.93, z=.3, seg=40)
    a.box('graphite', .4, .3, .05, .45, .9, -1.4, r=.008); [a.cyl('steel', .012, .06, .3 + i * .1, 1.13, -1.35, seg=10) for i in range(4)]
    return a

def jack():
    """Hand pallet truck."""
    a = Asset('pallet-jack'); O = 'amber'
    for z in (-.2, .2): a.box(O, 1.15, .05, .16, .25, .085, z, r=.015, seg=2); a.cyl('charcoal', .04, .1, .7, .045, z, axis='z', seg=16)
    a.box(O, .1, .34, .5, -.36, .1, 0, r=.02, seg=2); a.cyl('steelDark', .05, .3, -.48, .2, 0, seg=18); a.box(O, .16, .05, .2, -.48, .42, 0, r=.01)
    for z in (-.09, .09): a.cyl('charcoal', .09, .05, -.5, .09, z, axis='z', seg=22)
    a.tube('graphite', [(-.5, .36, 0), (-.72, 1.0, 0)], .02, seg=10, bend=0); a.tube('graphite', [(-.72, 1.0, 0), (-.74, 1.06, -.16), (-.79, 1.2, -.16), (-.79, 1.2, .16), (-.74, 1.06, .16), (-.72, 1.0, 0)], .015, seg=10, bend=.04); return a

def more(): return [pallet(), drums(), wrapped('pallet.wrapped', 1.35, 1), wrapped('pallet.wrapped.low', .95, 2), cartons('pallet.cartons', 4, 3), cartons('pallet.cartons.low', 3, 4), boiler(), cabinet(), cmm(), jack()]
