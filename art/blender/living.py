"""People in work clothes and broadleaf trees. Made from sections and leaf shapes, no scans."""
import math, random
import bmesh
from mathutils import Matrix, Vector, noise
from kit import Asset, subdivide

def limb(a, colour, path, radii, n=9, folds=0, seed=0, smooth=1, flat=1.0, cap=True):
    """Sleeve or trouser leg: rings square to a path. `folds` pushes cloth in and out."""
    P = [Vector(p) for p in path]; bm = bmesh.new(); rings = []
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); u = d.cross(Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))).normalized(); v = d.cross(u); r = radii[i]; rx, rz = r if isinstance(r, tuple) else (r, r * flat)
        ring = []
        for k in range(n):
            t = k / n * math.tau; q = p + u * math.cos(t) * rx + v * math.sin(t) * rz
            if folds: q += (q - p).normalized() * noise.noise(Vector((q.x * 9 + seed, q.y * 24, q.z * 9))) * folds
            ring.append(bm.verts.new(q))
        rings.append(ring)
    for s, e in zip(rings, rings[1:]):
        for k in range(n): bm.faces.new((s[k], s[(k + 1) % n], e[(k + 1) % n], e[k]))
    if cap: bm.faces.new(rings[0]); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if smooth: bm = subdivide(bm, smooth)
    a.add(colour, bm, angle=180); return a

def lerp(a, b, t): return tuple(x + (y - x) * t for x, y in zip(a, b))
def bendpath(p0, p1, p2, n=4):
    """Joint chain p0 - p1 - p2 with a soft middle."""
    return [lerp(p0, p1, t) for t in (0, .35, .7, .93)] + [lerp(p1, p2, t) for t in (.07, .3, .65, 1)]

def person(role, pose, seed):
    R = random.Random(seed); a = Asset(f'person.{role}.{pose}')
    trousers, top, vest = dict(operator=('#333d4a', '#3f4b5a', True), engineer=('#2c2f34', '#c3c8cd', True), office=('#272a30', '#dfe2e5', False))[role]
    trousers, top = ':paint:' + trousers, ':paint:' + top; SKIN = ':paint:' + ('#b98a6b', '#8f6248', '#c99b7d')[seed % 3]; HAIR = ':paint:' + ('#2a211b', '#15120f', '#4a3626')[seed % 3]; BOOT = ':paint:#1d1c1b'
    walk = .30 if pose == 'walk' else 0; lean = .05 if pose == 'work' else .02 if walk else 0
    hip, chest = .95, 1.44
    # legs: hip, knee, ankle
    for s in (-1, 1):
        f = s * walk; lift = .07 if walk and s < 0 else 0
        h = (s * .088, hip, 0); an = (s * (.10 if walk else .115), .10 + lift, f * .95); k = (s * .105, .52, f * .42 + (.07 if f <= 0 and walk else .045 if walk else .018))
        limb(a, trousers, [(s * .075, hip + .06, 0)] + bendpath(h, k, an), [(.085, .105), (.092, .102), (.088, .095), (.075, .082), (.066, .07), (.065, .069), (.062, .07), (.058, .068), (.064, .078)], folds=.02, seed=seed + s * 5)
        with a.push(an[0], an[1] - .10, an[2], ry=s * .14, rx=(.35 if lift else 0)):
            limb(a, BOOT, [(0, .17, -.02), (0, .10, -.015), (0, .055, .0)], [.052, .054, .056], n=10)
            a.loft(BOOT, [[(x * w, y * h_ + .004, z) for x, y in ((-1, 0), (-1.05, .5), (-.7, 1), (.7, 1), (1.05, .5), (1, 0))] for z, w, h_ in ((-.085, .03, .05), (-.07, .042, .08), (0, .044, .1), (.09, .05, .075), (.15, .046, .055), (.185, .025, .035))], smooth=1)
    # torso
    def tp(y): return (0, y, lean * (y - hip) / (chest - hip))
    body = [(.86, .15, .105), (.93, .17, .118), (1.02, .158, .112), (1.12, .155, .112), (1.24, .175, .122), (1.36, .196, .122), (1.435, .188, .105), (1.49, .12, .085), (1.525, .066, .064)]
    limb(a, top, [tp(y) for y, *_ in body], [(w, d) for _, w, d in body], n=13, folds=.014, seed=seed)
    if vest:
        V = ':paint:' + ('#d98a1f' if role == 'operator' else '#c9cf3a')
        v = [(.87, .192, .141), (1.02, .177, .129), (1.13, .174, .128), (1.25, .192, .137), (1.36, .207, .137), (1.44, .178, .12), (1.48, .125, .095)]
        limb(a, V, [tp(y) for y, *_ in v], [(w, d) for _, w, d in v], n=13, folds=.012, seed=seed + 3, cap=False)
        for y, w, d in ((1.0, .186, .137), (1.17, .188, .138)): limb(a, ':paint:#cfd2d2', [tp(y), tp(y + .045)], [(w, d), (w, d)], n=16, smooth=1, cap=False)
    else: a.box(':paint:#1a1c20', .3, .035, .2, 0, .935, 0, r=.015)
    # arms
    for s in (-1, 1):
        sh = (s * .178, 1.395, lean); f = -s * walk
        if pose == 'work': el, hd = (s * .27, 1.17, .09), (s * (.12 if s > 0 else .17), 1.16 + .05 * s, .36)
        elif walk: el, hd = (s * .245, 1.15, f * .28 - .03), (s * .235, .93, f * .75 + .10)
        elif seed % 2 and s > 0: el, hd = (.30, 1.16, -.05), (.17, .99, .08)
        else: el, hd = (s * .245, 1.14, -.02), (s * .24, .88, .05)
        limb(a, top, [(s * .10, 1.435, lean * .9)] + bendpath(sh, el, hd), [.05, .059, .058, .052, .048, .048, .046, .041, .036], n=9, folds=.017, seed=seed + 11 * s)
        d = (Vector(hd) - Vector(el)).normalized(); h0 = Vector(hd); G = SKIN if role != 'operator' else ':paint:#4b4f52'
        limb(a, G, [h0 - d * .01, h0 + d * .03, h0 + d * .075, h0 + d * .12, h0 + d * .165, h0 + d * .185], [(.024, .028), (.026, .034), (.021, .042), (.018, .04), (.014, .032), (.008, .016)], n=10)
        limb(a, G, [h0 + d * .03 + Vector((-s * .012, 0, .02)), h0 + d * .07 + Vector((-s * .028, 0, .04)), h0 + d * .105 + Vector((-s * .03, 0, .048))], [.013, .012, .008], n=8)
    # neck and head
    down = .30 if pose == 'work' else .04
    limb(a, SKIN, [(0, 1.49, lean), (0, 1.55, lean + .008), (0, 1.60, lean + .016)], [(.056, .058), (.052, .055), (.054, .058)], n=12)
    with a.push(0, 1.585, lean + .012, rx=down):
        sec = [(-.005, .030, .045, .030), (.02, .050, .068, .022), (.055, .062, .083, .014), (.095, .070, .092, .008), (.135, .0745, .0985, .0), (.17, .0735, .0985, -.004), (.205, .062, .085, -.006), (.23, .035, .05, -.006)]
        bm = bmesh.new(); rings = []
        for y, w, d, c in sec:
            ring = []
            for k in range(14):
                t = k / 14 * math.tau; x, z = math.cos(t) * w, math.sin(t) * d
                if z > 0 and y < .06: x *= .9
                ring.append(bm.verts.new((x, y, z + c)))
            rings.append(ring)
        for p, q in zip(rings, rings[1:]):
            for k in range(14): bm.faces.new((p[k], p[(k + 1) % 14], q[(k + 1) % 14], q[k]))
        bm.faces.new(rings[0]); bm.faces.new(rings[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm = subdivide(bm, 1)
        for v in bm.verts:   # eye sockets, brow, lips
            x, y, z = v.co
            if z > .05:
                for s in (-1, 1): v.co.z -= .011 * math.exp(-((x - s * .031) ** 2 + (y - .118) ** 2) / .00022)
                v.co.z += .004 * math.exp(-((y - .137) ** 2) / .00012) + .004 * math.exp(-(x * x + (y - .045) ** 2) / .0002) - .004 * math.exp(-(x * x / 2 + (y - .057) ** 2) / .00006)
        a.add(SKIN, bm, angle=180)
        a.loft(SKIN, [[(-.008, .128, .09), (.008, .128, .09), (.006, .128, .084), (-.006, .128, .084)], [(-.011, .095, .112), (.011, .095, .112), (.014, .09, .088), (-.014, .09, .088)], [(-.012, .082, .102), (.012, .082, .102), (.012, .08, .088), (-.012, .08, .088)]], smooth=1)
        for s in (-1, 1):
            a.ball(SKIN, .02, s * .0745, .105, -.004, s=(.35, 1.45, .9)); a.ball(':gloss:#1b1715', .0075, s * .031, .117, .0835, s=(1.5, .7, .5), sub=1); a.box(HAIR, .03, .006, .008, s * .031, .133, .0905, r=.002, rz=-s * .12)
        cap = [(.075, .070, .080, -.028), (.11, .0775, .092, -.016), (.15, .081, .105, -.006), (.19, .078, .1, -.008), (.225, .056, .075, -.008), (.243, .02, .03, -.008)]
        bm = bmesh.new(); rings = [[bm.verts.new((math.cos(t) * w, y + (.05 * max(0, math.sin(t)) ** 2 if y < .16 else 0), math.sin(t) * d * (1 if math.sin(t) < .2 or y > .16 else .88) + c)) for t in [k / 14 * math.tau for k in range(14)]] for y, w, d, c in cap]
        for p, q in zip(rings, rings[1:]):
            for k in range(14): bm.faces.new((p[k], p[(k + 1) % 14], q[(k + 1) % 14], q[k]))
        bm.faces.new(rings[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); a.add(HAIR, subdivide(bm, 1), angle=180)
        if role != 'office':
            H = ':gloss:' + ('#e9e8e2' if role == 'engineer' else '#d8a72a')
            prof = [(.118, .148), (.119, .153), (.104, .165), (.1, .20), (.088, .235), (.06, .258), (.0, .266)]
            bm = bmesh.new(); rings = [[bm.verts.new((math.cos(t) * r * .92, y - (.008 * math.sin(t) if r > .11 else 0), math.sin(t) * r * (1.2 if r < .11 or math.sin(t) < 0 else 1.34) - .004)) for t in [k / 20 * math.tau for k in range(20)]] if r else [bm.verts.new((0, y, -.004))] for r, y in prof]
            for p, q in zip(rings, rings[1:]):
                for k in range(20): bm.faces.new(list(dict.fromkeys((p[k], p[(k + 1) % 20], q[(k + 1) % len(q)], q[k % len(q)]))))
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces); a.add(H, bm, angle=60)
            a.box(H, .022, .012, .15, 0, .257, -.004, r=.005, seg=2)
            for s in (-1, 1): a.cyl(':paint:#2b2e31', .027, .03, s * .1, .105, -.004, axis='x', seg=16)
    return a

def tree(v, far=False):
    """Real branches and 3,600 leaf sprays (170 broad ones for the distance); normals face out of the crown so it shades as one mass."""
    R = random.Random(v * 31 + 5); a = Asset(f'tree.{v}.far' if far else f'tree.{v}'); H = (7.5, 9.2, 6.4, 10.4, 8.3)[v - 1]; W = H * (.33, .27, .40, .22, .34)[v - 1]; base = H * (.17, .15, .16, .12, .19)[v - 1]
    BARK = ':paint:' + ('#5d5145', '#6b6257')[v % 2]; tips = []
    def branch(p, d, l, r, depth):
        pts = [p]; q = p
        for i in range(4):
            d = (d + Vector((R.gauss(0, .045 if not depth else .22), R.gauss(.1, .1), R.gauss(0, .045 if not depth else .22)))).normalized(); q = q + d * l / 4; pts.append(q)
            if depth and i > 0: tips.append(q)
        a.tube(BARK, pts, r, seg=5 if depth else 9, bend=0) if depth < (1 if far else 2) else None
        if depth < 2:
            for k in range(7 if depth == 0 else 4):
                t = R.uniform(.35 if depth == 0 else .3, 1) * 4; i = min(3, int(t)); s = pts[i].lerp(pts[i + 1], t - i); an = R.random() * math.tau
                branch(s, Vector((math.cos(an), R.uniform(.15, .75), math.sin(an))).normalized(), W * (.62 if depth == 0 else .3), r * .42, depth + 1)
    branch(Vector((0, -.1, 0)), Vector((0, 1, 0)), H * .78, H * .017, 0)
    c = Vector((0, base + (H - base) * .5, 0)); hh = (H - base) * .5
    bm = bmesh.new(); lay = bm.loops.layers.float_color.new('Color'); normals = []
    lumps = []
    for i in range(24):   # clumps of foliage at the ends of branches, with gaps of air between
        t = i * 2.4 + R.uniform(-.3, .3); up = R.uniform(-.85, .95); rr = math.sqrt(max(.05, 1 - up * up * .8)) * R.uniform(.35, .92)
        lumps.append((Vector((math.cos(t) * W * rr, up * hh, math.sin(t) * W * rr)), R.uniform(.24, .44)))
    n = 0
    while n < (170 if far else 3600):
        q, k = R.choice(lumps); dirv = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized(); rad = k * (.55 + .45 * R.random() ** .4)
        p = q + Vector((dirv.x * W * rad, dirv.y * hh * rad * .8, dirv.z * W * rad))
        if (p.x / W) ** 2 + (p.z / W) ** 2 + (p.y / hh) ** 2 > 1.5: continue
        out = Vector((p.x / W, p.y / hh * .9 + .25, p.z / W)); depth_ = min(1, out.length); out.normalize(); s = R.uniform(.10, .19) * (H / 8) ** .5 * (5.0 if far else 1.28)
        t = out.cross(Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1)))).normalized(); o = (out + Vector((R.gauss(0, .5), R.gauss(0, .5), R.gauss(0, .5)))).normalized(); u = o.cross(t).normalized()
        p += c; vs = [bm.verts.new(p + e) for e in (-t * s * 1.35, u * s * .62 + o * s * .12, t * s * 1.35 - o * s * .18, -u * s * .62 + o * s * .12)]
        f = bm.faces.new(vs); g = R.uniform(.75, 1.25) * (.45 + .55 * depth_); warm = R.random()
        for lp in f.loops: lp[lay] = (.060 * g * (1 + .45 * warm), .098 * g, .026 * g * (1 - .2 * warm), 1)
        n += 1
    a.leaves = (bm, c); return a
def shrub(name, size, n, trunk=0):
    """Clipped planting: leaves over the faces of a block or a ball."""
    R = random.Random(name); a = Asset(name); w, h, d = size
    if trunk: a.tube(':paint:#5d5145', [(0, 0, 0), (0, trunk + h * .5, 0)], .03, seg=6, bend=0)
    c = Vector((0, trunk + h * .5, 0)); bm = bmesh.new(); lay = bm.loops.layers.float_color.new('Color')
    for i in range(n):
        v = Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1))); m = max(abs(v.x), abs(v.y), abs(v.z))
        v = v.normalized() if trunk else Vector((v.x / m if m == abs(v.x) else v.x, v.y / m if m == abs(v.y) else v.y, v.z / m if m == abs(v.z) else v.z))
        o = (v.normalized() + Vector((R.gauss(0, .45), R.gauss(0, .45), R.gauss(0, .45)))).normalized(); p = c + Vector((v.x * w / 2, v.y * h / 2, v.z * d / 2)) * R.uniform(.9, 1.06); t = o.orthogonal().normalized(); u = o.cross(t); k = R.uniform(.05, .095); g = R.uniform(.6, 1.2) * (.7 + .3 * v.y)
        f = bm.faces.new([bm.verts.new(p + e) for e in (-t * k * 1.3, u * k * .7, t * k * 1.3, -u * k * .7)])
        for lp in f.loops: lp[lay] = (.045 * g, .085 * g, .024 * g, 1)
    a.box(':paint:#1c2413', w * .86, h * .9, d * .86, 0, trunk + h * .04, 0) if not trunk else None
    a.leaves = (bm, c); return a
def finish_tree(a):
    import bpy
    from kit import AX
    root = a.finish(); bm, c = a.leaves; bm.transform(AX); bmesh.ops.triangulate(bm, faces=bm.faces); me = bpy.data.meshes.new(a.name + '.foliage'); bm.to_mesh(me); bm.free()
    cc = AX @ c; ns = []
    for v in me.vertices: ns.append(tuple(((v.co - cc) * Vector((1, 1, .8)) + Vector((0, 0, 1.2))).normalized()))
    for p in me.polygons: p.use_smooth = True
    me.normals_split_custom_set_from_vertices(ns)
    mat = bpy.data.materials.get('foliage') or bpy.data.materials.new('foliage'); me.materials.append(mat); ob = bpy.data.objects.new(me.name, me); bpy.context.scene.collection.objects.link(ob); ob.parent = root
    me.color_attributes.active_color_index = 0; me.color_attributes.render_color_index = 0
    return root
PEOPLE = [(r, p, i) for i, (r, p) in enumerate((r, p) for r in ('operator', 'engineer', 'office') for p in ('stand', 'walk', 'work'))]
