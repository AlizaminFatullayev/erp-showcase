"""Robots, industrial trucks, lorries and cars."""
import math
from kit import Asset, rect

def ring(cx, cy, cz, rx, rz, n=16, k=2.0, plane='y'):
    """Superellipse section: k 2 is round, larger is boxier."""
    out = []
    for i in range(n):
        a = i / n * math.tau; c, s = math.cos(a), math.sin(a)
        u, v = math.copysign(abs(c) ** (2 / k), c) * rx, math.copysign(abs(s) ** (2 / k), s) * rz
        out.append((cx + u, cy, cz + v) if plane == 'y' else (cx, cy + u, cz + v) if plane == 'x' else (cx + u, cy + v, cz))
    return out

# ---------------------------------------------------------------- six-axis robot: cast arms, dark joints
def robot():
    O, K = 'amber', 'graphite'; out = []
    a = Asset('robot.foot'); a.lathe(K, [(0, 0), (.5, 0), (.52, .015), (.52, .05), (.5, .065), (.44, .07), (.42, .12), (0, .12)], seg=40)
    a.bolts([(math.cos(i * .785) * .47, .066, math.sin(i * .785) * .47) for i in range(8)], r=.024, axis='y', c='steel', h=.02); out.append(a)
    a = Asset('robot.casting'); a.lathe(K, [(.41, .12), (.40, .2), (.37, .32), (.365, .46), (.39, .49), (.39, .52), (0, .52)], seg=40)
    a.loft(K, [ring(-.30, .30, 0, .13, .17, 12, 4, 'x'), ring(-.46, .28, 0, .12, .16, 12, 4, 'x'), ring(-.55, .28, 0, .09, .13, 12, 4, 'x')], smooth=1)
    for z in (-.07, .03): a.cyl('steelDark', .035, .07, -.58, .3, z, axis='x', seg=16)
    a.bolts([(math.cos(i * .524) * .372, .485, math.sin(i * .524) * .372) for i in range(12)], r=.011, axis='y'); out.append(a)
    a = Asset('robot.turret'); a.lathe(O, [(0, 0), (.37, 0), (.385, .015), (.385, .09), (.36, .12), (0, .13)], seg=40)
    a.loft(O, [ring(0, .08, 0, .34, .33, 16, 2.6), ring(.0, .22, 0, .32, .30, 16, 3), ring(.06, .42, 0, .27, .25, 16, 3.4), ring(.1, .62, 0, .25, .235, 16, 3.2), ring(.1, .80, 0, .2, .2, 16, 2.6)], smooth=1)
    for s in (-1, 1): a.cyl(O, .27, .1, .1, .62, s * .235, axis='z', seg=36, b=.012); a.cyl(K, .215, .05, .1, .62, s * .30, axis='z', seg=32, b=.01); a.bolts([(.1 + math.cos(i * .785) * .24, .62 + math.sin(i * .785) * .24, s * .288) for i in range(8)], r=.011)
    a.cyl(K, .11, .24, -.17, .36, .17, axis='z', seg=24, b=.01); a.box(K, .13, .1, .1, -.17, .42, .2, r=.02, seg=2)
    a.tube('charcoal', [(-.3, .16, .2), (-.36, .5, .2), (-.2, .9, .16)], .032, seg=12, bend=.15); out.append(a)
    a = Asset('robot.lower')
    a.loft(O, [ring(0, -.16, 0, .15, .10, 16, 2.6), ring(0, 0, 0, .215, .135, 16, 3), ring(-.01, .25, 0, .18, .12, 16, 3.6), ring(-.015, .8, 0, .145, .105, 16, 3.8), ring(-.01, 1.25, 0, .15, .11, 16, 3.6), ring(0, 1.5, 0, .185, .125, 16, 3), ring(0, 1.64, 0, .13, .1, 16, 2.6)], smooth=1)
    for s in (-1, 1): a.box('#b9621a', .15, .78, .012, -.012, .36, s * .111, r=.005); a.cyl(K, .15, .09, 0, 1.5, s * .15, axis='z', seg=32, b=.01); a.cyl(K, .17, .03, 0, 0, s * .145, axis='z', seg=32); a.bolts([(math.cos(i * 1.047) * .12, 1.5 + math.sin(i * 1.047) * .12, s * .197) for i in range(6)], r=.01)
    out.append(a)
    a = Asset('robot.upper')
    a.loft(O, [ring(-.24, .02, 0, .1, .1, 16, 3, 'x'), ring(-.16, .02, 0, .17, .155, 16, 3.4, 'x'), ring(.08, .01, 0, .185, .165, 16, 3.2, 'x'), ring(.24, 0, 0, .135, .13, 16, 2.6, 'x'), ring(.7, 0, 0, .115, .115, 16, 2.2, 'x'), ring(1.12, 0, 0, .1, .1, 16, 2, 'x')], smooth=1)
    a.cyl(K, .104, .05, 1.14, 0, 0, axis='x', seg=30); a.loft(O, [ring(1.16, 0, 0, .1, .1, 14, 2.2, 'x'), ring(1.3, 0, 0, .1, .11, 14, 3, 'x'), ring(1.45, 0, 0, .085, .11, 14, 3, 'x'), ring(1.52, 0, 0, .05, .08, 14, 2.4, 'x')], smooth=1)
    for s in (-1, 1): a.cyl(K, .08, .03, 1.42, 0, s * .118, axis='z', seg=28); a.cyl(K, .15, .05, 0, 0, s * .17, axis='z', seg=32)
    for z in (-.06, .06): a.cyl(K, .05, .14, -.3, -.03, z, axis='x', seg=18, b=.006)
    a.cyl(K, .05, .14, -.3, .09, 0, axis='x', seg=18, b=.006); a.tube('charcoal', [(-.2, .18, .1), (.15, .25, .1), (.7, .17, .05), (1.1, .14, 0)], .026, seg=10, bend=.15)
    for x in (.2, .62): a.box('steelDark', .04, .06, .09, x, .13, .07, r=.008)
    out.append(a); return out

# ---------------------------------------------------------------- counterbalance truck, drives towards +x
def wheel(a, r, w, x, y, z, hub='#c9cbcc', s=1, seg=36, bolts=6):
    a.lathe('rubber', [(r * .62, -w / 2), (r * .93, -w / 2), (r, -w * .36), (r, w * .36), (r * .93, w / 2), (r * .62, w / 2)], x, y, z, seg=seg, axis='z', angle=40)
    a.lathe(hub, [(r * .62, w * .46), (r * .57, w * .46), (r * .5, w * .2), (r * .2, w * .26), (r * .18, w * .42), (0, w * .42)] if s > 0 else [(r * .62, -w * .46), (r * .57, -w * .46), (r * .5, -w * .2), (r * .2, -w * .26), (r * .18, -w * .42), (0, -w * .42)], x, y, z, seg=seg, axis='z', angle=35)
    a.bolts([(x + math.cos(i * math.tau / bolts) * r * .34, y + math.sin(i * math.tau / bolts) * r * .34, z + s * w * .26) for i in range(bolts)], r=r * .045, h=.02)

def forklift():
    Y, K = '#d08a22', 'graphite'; out = []
    a = Asset('forklift.frame')
    a.loft(K, [[(x, y, z) for x, y in ((-1.42, .42), (-1.38, .24), (-.95, .2), (-.9, .62), (-.95, 1.02), (-1.3, 1.02), (-1.43, .8))] for z in (-.54, -.47, .47, .54)][1:3], angle=30)
    for s in (-1, 1): a.loft(K, [[(x, y, z) for x, y in ((-1.42, .42), (-1.38, .24), (-.95, .2), (-.9, .62), (-.95, 1.02), (-1.3, 1.02), (-1.43, .8))] , [(x, y, z + s * .07) for x, y in ((-1.36, .44), (-1.33, .3), (-.98, .26), (-.95, .62), (-.99, .96), (-1.28, .96), (-1.37, .77))]] , angle=30) if (z := s * .47) else None
    a.box(K, 1.5, .2, .96, -.2, .17, 0, r=.03, seg=2)
    for s in (-1, 1): a.box(Y, .62, .09, .1, -.3, .3, s * .5, r=.02, seg=2); a.box('steelDark', .34, .03, .13, -.1, .28, s * .52, r=.006)
    a.box('#a5342b', .03, .07, .16, -1.42, .84, .33, r=.01); a.box('#a5342b', .03, .07, .16, -1.42, .84, -.33, r=.01); a.cyl('steelDark', .03, .12, -1.38, .58, 0, axis='x', seg=14); out.append(a)
    a = Asset('forklift.cover')
    a.loft(Y, [ring(-.42, .36, 0, .5, .50, 20, 7), ring(-.42, .55, 0, .51, .52, 20, 7), ring(-.42, .84, 0, .51, .51, 20, 6), ring(-.42, .93, 0, .47, .47, 20, 5)], angle=25)
    a.loft(Y, [[(x, y, z) for x, y in ((.12, .30), (.56, .30), (.60, .74), (.52, 1.14), (.42, 1.16), (.36, .72), (.24, .56), (.12, .52))] for z in (-.5, .5)], angle=35)
    a.box('charcoal', .44, .02, .9, .0, .5, 0, r=.005)
    a.loft('charcoal', [ring(-.38, .93, 0, .25, .25, 16, 4), ring(-.38, 1.0, 0, .27, .27, 16, 4), ring(-.38, 1.06, 0, .25, .25, 16, 4)], smooth=1)
    with a.push(-.63, 1.03, 0, rz=.16): a.loft('charcoal', [ring(0, 0, 0, .07, .2, 16, 3), ring(0, .2, 0, .08, .25, 16, 3.4), ring(0, .46, 0, .07, .24, 16, 3.4), ring(0, .6, 0, .05, .15, 16, 3)], smooth=1)
    for s in (-1, 1): a.box('charcoal', .3, .04, .06, -.42, 1.2, s * .27, r=.015, seg=2)
    a.tube('charcoal', [(.42, 1.12, 0), (.2, 1.3, 0)], .03, seg=12, bend=0)
    with a.push(.18, 1.32, 0, rz=.85): a.lathe('charcoal', [(.16 + .017 * math.cos(t), .017 * math.sin(t)) for t in [i / 8 * math.tau for i in range(9)]], seg=30, angle=180); [a.tube('charcoal', [(0, -.01, 0), (math.cos(k) * .16, 0, math.sin(k) * .16)], .011, seg=6, bend=0) for k in (0, 2.1, 4.2)]; a.cyl('charcoal', .035, .03, 0, -.02, 0, seg=16)
    a.box('charcoal', .05, .16, .22, .4, 1.17, -.24, r=.015, seg=2); a.box('screen', .006, .11, .17, .372, 1.195, -.24, r=0)
    for k in range(4): a.tube('charcoal', [(.33, 1.1, .2 + k * .05), (.29, 1.22, .2 + k * .05)], .008, seg=6, bend=0); a.ball('charcoal', .016, .285, 1.235, .2 + k * .05)
    for s in (-1, 1): a.box('#22262a', .3, .1, .004, -.42, .64, s * .522, r=.001); a.box('#e8e8e4', .2, .03, .004, -.42, .675, s * .524, r=.001)
    out.append(a)
    a = Asset('forklift.guard')
    for s in (-1, 1): a.tube(K, [(.5, 1.0, s * .46), (.3, 2.1, s * .46), (-.85, 2.14, s * .46), (-1.06, .95, s * .46)], .03, bend=.16, square=(.055, .07))
    for i in range(8): a.box(K, .035, .04, .9, -.78 + i * .14, 2.105, 0, r=.008)
    a.cyl('#26292c', .055, .03, -.72, 2.15, .28, seg=18); a.lathe('amberLight', [(.045, .03), (.045, .1), (.035, .12), (0, .125)], -.72, 2.15, .28, seg=18)
    for s in (-1, 1): a.box('#26292c', .09, .11, .15, .33, 1.94, s * .38, r=.02, seg=2); a.box('lamp', .006, .08, .12, .378, 1.955, s * .38, r=0)
    for s in (-1, 1): a.tube('steelDark', [(.33, 1.8, s * .48), (.36, 1.82, s * .62)], .008, seg=6, bend=0); a.box('#1e2124', .03, .18, .11, .36, 1.74, s * .67, r=.012, seg=2)
    out.append(a)
    a = Asset('forklift.front')
    for s in (-1, 1): wheel(a, .34, .24, .42, .34, s * .47, s=s); a.box(K, .5, .05, .1, .42, .70, s * .47, r=.02, seg=2); a.cyl('cobalt', .13, .2, .42, .34, s * .22, axis='z', seg=20)
    a.cyl('steelDark', .07, .5, .42, .34, 0, axis='z', seg=16); out.append(a)
    a = Asset('forklift.rear')
    for s in (-1, 1): wheel(a, .26, .18, -.9, .26, s * .44, s=s, bolts=5)
    a.cyl('silver', .03, .62, -.78, .28, 0, axis='z', seg=12); a.box('steelDark', .16, .14, .7, -.9, .2, 0, r=.02); out.append(a)
    a = Asset('forklift.mast')
    for s in (-1, 1):
        for x, ww, t in ((.74, .03, .09), (.8, .1, .03), (.86, .03, .09)): a.box('steelDark', ww, 2.15, t, x, .1, s * .36, r=.005)
        a.cyl('silver', .024, 1.9, .71, .25, s * .22, seg=16); a.cyl(K, .04, 1.1, .71, .15, s * .22, seg=18); a.tube('charcoal', [(.69, .2, s * .1), (.69, 2.0, s * .1)], .012, seg=6, bend=0)
    for y in (.14, 1.1, 2.18): a.box('steelDark', .1, .1, .72, .78, y, 0, r=.01)
    out.append(a)
    a = Asset('forklift.forks')
    for y in (.16, .5): a.box('steelDark', .05, .09, .98, .95, y, 0, r=.008)
    for s in (-1, 1):
        a.plate('steelDark', [(.985, .05), (2.1, .05), (2.1, .062), (1.06, .1), (1.03, .13), (1.03, .62), (.985, .62)], .12, at=(0, 0, s * .27), r=.004)
    for i in range(7): a.box('steelDark', .025, .78, .025, .95, .58, -.45 + i * .15, r=.004)
    a.box('steelDark', .03, .03, .95, .95, 1.34, 0, r=.005); out.append(a); return out

# ---------------------------------------------------------------- lorry: trailer doors at the origin, cab towards +z
def lorry():
    a = Asset('lorry'); W = '#dfe1e1'
    a.box(W, 2.5, 2.72, 13.4, 0, 1.2, 6.75, r=.03, seg=2)
    for s in (-1, 1):
        for i in range(16): a.box('#d3d5d5', .012, 2.5, .05, s * 1.255, 1.32, .55 + i * .83, r=.004)
        a.box('#8f9498', .03, .1, 13.3, s * 1.25, 1.19, 6.75, r=.006); a.box('#8f9498', .03, .07, 13.3, s * 1.25, 3.86, 6.75, r=.006)
        for i in range(7): a.box('#c5872a', .01, .05, .1, s * 1.268, 1.22, 1 + i * 1.95, r=.002)
        # side guards and landing legs
        for y in (.55, .85): a.box('galvanised', .03, .1, 5, s * 1.18, y, 7.3, r=.008)
        a.box('galvanised', .12, 1.0, .12, s * .75, .1, 10.6, r=.01); a.box('steelDark', .24, .03, .24, s * .75, .08, 10.6, r=.005)
    a.box('steelDark', .9, .16, 13, 0, 1.02, 6.75, r=.01)
    for s in (-1, 1):
        a.box(W, 1.2, 2.55, .04, s * .605, 1.28, .03, r=.012)
        for x in (.22, .62): a.cyl('steel', .016, 2.6, s * x, 1.25, -.01, seg=10); a.box('steel', .05, .14, .05, s * x, 1.75, -.02, r=.008)
        for y in (1.5, 2.1, 2.8, 3.5): a.box('steel', .09, .05, .05, s * 1.19, y, 0, r=.008)
        a.box('#a5342b', .32, .13, .05, s * .95, .86, .06, r=.01); a.box('#dca03a', .1, .13, .052, s * .74, .86, .06, r=.01)
    a.box('galvanised', 2.4, .12, .1, 0, .6, .15, r=.01)
    for z in (2.1, 3.42, 4.74, 12.15):
        for s in (-1, 1):
            with a.push(s * 1.03, .5, z, ry=math.pi / 2): wheel(a, .5, .36, 0, 0, 0, s=s, seg=32, bolts=10)
        a.box('charcoal', 2.5, .03, 1.15, 0, 1.06, z, r=.01)
    # tractor
    C = '#eceded'; z0 = 13.75
    sec = lambda y, zf, w, k=7: [(x, y, z0 + 1.05 + z) for x, _, z in ring(0, 0, 0, w, 1.05 + zf, 24, k)]
    a.loft(C, [sec(.95, 0, 1.2), sec(1.5, .02, 1.24), sec(2.0, .01, 1.245), sec(2.95, -.05, 1.22), sec(3.5, -.14, 1.16), sec(3.78, -.3, 1.05, 5)], angle=25)
    f = z0 + 2.12
    a.loft('glass', [[(-1.1, 2.02, f + .015), (1.1, 2.02, f + .015), (1.02, 2.92, f - .05), (-1.02, 2.92, f - .05)], [(-1.1, 2.02, f - .01), (1.1, 2.02, f - .01), (1.02, 2.92, f - .08), (-1.02, 2.92, f - .08)]]); a.loft('#14181b', [[(-1.13, 1.97, f + .002), (1.13, 1.97, f + .002), (1.05, 2.96, f - .066), (-1.05, 2.96, f - .066)], [(-1.13, 1.97, f - .04), (1.13, 1.97, f - .04), (1.05, 2.96, f - .1), (-1.05, 2.96, f - .1)]])
    a.box('#2c3034', 1.9, .62, .05, 0, 1.28, f + .0, r=.03, seg=2)
    for i in range(5): a.box('#4b5156', 1.8, .035, .03, 0, 1.34 + i * .115, f + .03, r=.008)
    a.box('#3a3f44', 2.46, .52, .36, 0, .42, f - .1, r=.08, seg=3); a.box('#e8e8e4', .5, .11, .006, 0, .58, f + .085, r=.002)
    for s in (-1, 1):
        a.box('#dfe6ea', .36, .2, .05, s * .92, .72, f + .065, r=.03, seg=2); a.box('#14181b', .025, .8, .95, s * 1.235, 2.05, z0 + 1.4, r=.012); a.box('#1c2023', .1, .62, .2, s * 1.42, 2.1, f - .16, r=.04, seg=2); a.tube('#1c2023', [(s * 1.2, 2.75, f - .14), (s * 1.42, 2.78, f - .16)], .02, seg=8, bend=0)
        a.box('#3a3f44', .1, .45, 2.4, s * 1.18, .5, z0 - 1.2, r=.05, seg=2); a.box(C, .03, 2.1, .9, s * 1.2, 1.5, z0 - .3, r=.01)
        with a.push(s * 1.05, .5, z0 + 1.35, ry=math.pi / 2): wheel(a, .5, .32, 0, 0, 0, s=s, seg=32, bolts=10)
    a.loft(C, [[(-1.1, 3.72, z0 + .3), (1.1, 3.72, z0 + .3), (1.05, 3.72, z0 + 1.9), (-1.05, 3.72, z0 + 1.9)], [(-1.05, 3.98, z0 + .15), (1.05, 3.98, z0 + .15), (.9, 3.84, z0 + 1.5), (-.9, 3.84, z0 + 1.5)]], angle=30)
    a.box('steelDark', .8, .2, 4, 0, .8, z0 - 1.2, r=.02); a.cyl('galvanised', .32, 1.1, .85, .72, z0 - 1.0, axis='z', seg=24, b=.03)
    return [a]

# ---------------------------------------------------------------- cars, facing +x; paint is a separate part
CARS = dict(
    sedan=dict(l=4.7, w=.91, h=1.45, hood=.96, deck=1.04, cab=(-1.95, -1.05, .32, 1.28)),
    estate=dict(l=4.65, w=.91, h=1.5, hood=.98, deck=1.0, cab=(-2.18, -1.9, .32, 1.25)),
    suv=dict(l=4.55, w=.94, h=1.68, hood=1.08, deck=1.1, cab=(-2.14, -1.82, .3, 1.15)),
)
def car(kind, l, w, h, hood, deck, cab):
    p, r = Asset(f'car.{kind}.paint'), Asset(f'car.{kind}.rest'); L = l / 2; P = '#ffffff'; wb = l * .295; R = .335 if kind != 'suv' else .37
    def side(x):
        """Half width at the sill, waist and shoulder; lower and upper edge of the body."""
        t = abs(x) / L; round_ = 1 - .16 * max(0, (t - .72) / .28) ** 2 * 1.9
        top = deck if x < -L * .55 else hood + (.02 if x < 0 else 0)
        if x > .2: top = hood - (hood - .74) * max(0, (x - L * .3) / (L * .7)) ** 1.9
        if x < -L * .8: top = deck - .1 * ((-x - L * .8) / (L * .2)) ** 2
        low = .2 + .14 * max(0, (t - .8) / .2)
        return w * round_, low, top
    secs = []; xs = [-L, -L * .985, -L * .93, -L * .8, -L * .62, -L * .45, -L * .2, 0, L * .2, L * .42, L * .6, L * .78, L * .9, L * .97, L]
    for x in xs:
        b, lo, top = side(x); sh = 1 - (.5 if abs(x) > L * .99 else 0) * .25; mid = lo + (top - lo) * .55
        secs.append([(x, lo, z * b * .9) for z in (-1, 1)][::-1] + [(x, lo + .12, -b * .985 * sh), (x, mid, -b * sh), (x, top - .09, -b * .965 * sh), (x, top, -b * .84 * sh), (x, top + .03, -b * .4), (x, top + .035, 0), (x, top + .03, b * .4), (x, top, b * .84 * sh), (x, top - .09, b * .965 * sh), (x, mid, b * sh), (x, lo + .12, b * .985 * sh)])
    p.loft(P, secs, smooth=1)
    x0, x1, x2, x3 = cab; yb = deck - .03
    def green(y, k, grow): return [(a + (c - a) * k, y, s * (w * .84 - .17 * k) + s * grow) for a, c, s in ((x0, x1, -1), (x0 * .45 + x3 * .55 - .6, x1 * .5 + x2 * .5, -1), (x3, x2, -1), (x3 + .12 * (1 - k), x2 + .05, 0), (x3, x2, 1), (x0 * .45 + x3 * .55 - .6, x1 * .5 + x2 * .5, 1), (x0, x1, 1), (x0 - .07, x1 - .03, 0))]
    r.loft('#11161a', [green(yb, 0, .0), green(yb + (h - yb) * .5, .42, .015), green(h - .05, .93, 0)], angle=50)
    p.loft(P, [green(h - .055, .9, .012), green(h - .02, .97, .0), [(q[0], h + .012, q[2] * .86) for q in green(h, 1.03, 0)]], angle=60)
    for s in (-1, 1):
        for (xa, ka), (xb, kb) in (((x3, 0), (x2, .95)), ((x0, 0), (x1, .95)), ((x0 * .45 + x3 * .55 - .6, 0), (x1 * .5 + x2 * .5, .95))):
            p.tube(P if xa != x0 * .45 + x3 * .55 - .6 else '#14181b', [(xa, yb, s * (w * .84 - .004)), (xa * .5 + xb * .5, yb + (h - yb) * .48, s * (w * .84 - .07)), (xb, h - .045, s * (w * .84 - .155))], .032, seg=6, bend=.3)
        for x in (-wb, wb):
            r.cyl('#0d0f11', R + .07, .2, x, R, s * (w - .1), axis='z', seg=30, b=0); wheel(r, R, .2, x, R, s * (w - .085), hub='#b6babd', s=s, seg=30, bolts=5)
            for k in range(5): r.box('#b6babd', .05, R * .56, .03, x + math.sin(k * 1.2566) * R * .33, R + math.cos(k * 1.2566) * R * .33 - R * .28, s * (w - .008), r=.012, rz=-k * 1.2566)
        r.box('#dfe6ea', .1, .11, .34, L - .13, .62 if kind != 'suv' else .72, s * .62, r=.03, seg=2, ry=-s * .3); r.box('#8d231d', .06, .12, .36, -L + .05, .78, s * .62, r=.02, seg=2, ry=s * .16)
        p.box(P, .17, .11, .07, x3 - .22, yb + .02, s * (w + .05), r=.03, seg=2); r.box('#14181b', l * .5, .07, .03, 0, .24, s * (w * .95), r=.01)
    r.box('#14181b', .05, .15, 1.0, L - .035, .36, 0, r=.02, seg=2); r.box('#14181b', .05, .12, 1.1, -L + .03, .3, 0, r=.02, seg=2); r.box('#e6e6e2', .012, .1, .5, L - .004, .44, 0, r=.002); r.box('#e6e6e2', .012, .1, .5, -L - .002, .58, 0, r=.002)
    return [p, r]
def all_(): return robot() + forklift() + lorry() + [q for k, s in CARS.items() for q in car(k, **s)]
