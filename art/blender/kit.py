"""Modelling kit for the facility. Axes follow the app: x right, y up, z towards the viewer, metres.
Every shape is real bevelled geometry with a surface finish (material name) and a paint colour."""
import json, math, os
import bpy, bmesh
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
PALETTE = json.load(open(os.path.join(HERE, 'palette.json')))
# x, y, z of the app to Blender's z-up
AX = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))

def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]

class Asset:
    def __init__(self, name):
        self.name = name; self.parts = {}; self.stack = [Matrix()]
    # -- placement
    def push(self, x=0, y=0, z=0, ry=0, rx=0, rz=0, s=None):
        m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z')
        if s: m = m @ Matrix.Diagonal((*s, 1)) if isinstance(s, tuple) else m @ Matrix.Scale(s, 4)
        self.stack.append(self.stack[-1] @ m); return self
    def pop(self): self.stack.pop(); return self
    def __enter__(self): return self
    def __exit__(self, *a): self.pop()
    def add(self, colour, bm, m=None, tint=None, angle=40):
        # a palette name, '#rrggbb' for sprayed paint, or ':finish:#rrggbb'
        finish, hexa = colour[1:].split(':') if colour[0] == ':' else ('gloss', colour) if colour[0] == '#' else PALETTE[colour]
        m = self.stack[-1] @ (m or Matrix())
        bm.transform(m)
        if m.determinant() < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        self.parts.setdefault(finish, []).append((bm, lin(hexa if not tint else tint), angle)); return self
    # -- solids
    def box(self, c, w, h, d, x=0, y=0, z=0, r=.006, seg=1, rx=0, ry=0, rz=0):
        """Box with rounded edges; y is the underside."""
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bm.transform(Matrix.Diagonal((w, h, d, 1)))
        r = min(r, w * .45, h * .45, d * .45)
        if r > .0015: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=seg, profile=.5, affect='EDGES')
        return self.add(c, bm, Matrix.Translation((x, y + h / 2, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z'), angle=60 if seg > 1 else 35)
    def cyl(self, c, r, l, x=0, y=0, z=0, axis='y', seg=24, top=None, b=.004):
        """Cylinder with broken edges; for axis y the position is its underside, otherwise its middle."""
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if top is None else top, depth=l)
        if b and min(r, l) > b * 2.5:
            bmesh.ops.bevel(bm, geom=[e for e in bm.edges if any(len(f.verts) > 4 for f in e.link_faces)], offset=b, segments=1, affect='EDGES')
        m = Matrix.Rotation(-math.pi / 2, 4, 'X')
        if axis == 'x': m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')
        elif axis == 'z': m = Matrix.Translation((x, y, z))
        else: m = Matrix.Translation((x, y + l / 2, z)) @ m
        return self.add(c, bm, m)
    def lathe(self, c, profile, x=0, y=0, z=0, seg=32, axis='y', angle=30):
        bm = bmesh.new(); rings = []
        for r, h in profile:
            rings.append([bm.verts.new((0, h, 0))] if r < 1e-5 else [bm.verts.new((math.cos(a) * r, h, math.sin(a) * r)) for a in [i / seg * math.tau for i in range(seg)]])
        for a, b in zip(rings, rings[1:]):
            for i in range(seg):
                j = (i + 1) % seg
                q = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]; q = list(dict.fromkeys(q))
                if len(q) > 2: bm.faces.new(q)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        m = Matrix.Translation((x, y, z))
        if axis == 'x': m = m @ Matrix.Rotation(-math.pi / 2, 4, 'Z')
        if axis == 'z': m = m @ Matrix.Rotation(math.pi / 2, 4, 'X')
        return self.add(c, bm, m, angle=angle)
    def plate(self, c, outline, t, holes=(), at=(0, 0, 0), face='z', r=.004, fillet=0, res=3):
        """Sheet or cast slab: outline and holes in two dimensions, thickness t centred on `at`, edges rounded by r.
        face z: outline is x, y. face x: outline is z, y. face y: outline is x, z."""
        cu = bpy.data.curves.new('p', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
        r = min(r, t * .45); cu.extrude = t / 2 - r; cu.bevel_depth = r; cu.bevel_resolution = 0; cu.offset = -r
        def loop(pts, f):
            pts = rounded(pts, f, res) if f else pts
            s = cu.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = True
            for p, q in zip(s.points, pts): p.co = (q[0], q[1], 0, 1)
        loop(outline, fillet)
        for h in holes:
            pts, f = h if isinstance(h, tuple) and isinstance(h[1], (int, float)) else (h, 0)
            loop(pts, f)
        ob = bpy.data.objects.new('p', cu); bpy.context.scene.collection.objects.link(ob)
        dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bpy.data.objects.remove(ob); bpy.data.curves.remove(cu); bpy.data.meshes.remove(me)
        m = Matrix.Translation(at)
        if face == 'x': m = m @ Matrix.Rotation(-math.pi / 2, 4, 'Y')
        if face == 'y': m = m @ Matrix.Rotation(math.pi / 2, 4, 'X')
        return self.add(c, bm, m, angle=35)
    def tube(self, c, pts, r, seg=10, bend=.08, closed=False, square=None):
        """Round or square section along a path with swept corners."""
        path = rounded3(pts, bend) if bend else [Vector(p) for p in pts]
        bm = bmesh.new(); prev = None; up = Vector((0, 1, 0)); rings = []
        for i, p in enumerate(path):
            d = ((path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)])).normalized()
            n = d.cross(up if prev is None else prev); n = d.cross(Vector((1, 0, 0))) if n.length < .05 else n
            n.normalize(); u = n.cross(d).normalized(); prev = u
            pr = [(math.cos(a) * r, math.sin(a) * r) for a in [k / seg * math.tau for k in range(seg)]] if not square else [(square[0] * a / 2, square[1] * b / 2) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
            rings.append([bm.verts.new(p + n * a + u * b) for a, b in pr])
        for a, b in zip(rings, rings[1:]):
            for i in range(len(a)): bm.faces.new((a[i], a[(i + 1) % len(a)], b[(i + 1) % len(a)], b[i]))
        bm.faces.new(rings[0]); bm.faces.new(rings[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return self.add(c, bm, angle=50)
    def loft(self, c, sections, smooth=0, cap=True, angle=45):
        """Skin through closed sections of equal point count; `smooth` adds subdivision for cast or pressed forms."""
        bm = bmesh.new(); rings = [[bm.verts.new(p) for p in s] for s in sections]
        for a, b in zip(rings, rings[1:]):
            for i in range(len(a)): bm.faces.new((a[i], a[(i + 1) % len(a)], b[(i + 1) % len(a)], b[i]))
        if cap: bm.faces.new(rings[0]); bm.faces.new(rings[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if smooth: bm = subdivide(bm, smooth)
        return self.add(c, bm, angle=180 if smooth else angle)
    def ball(self, c, r, x=0, y=0, z=0, s=(1, 1, 1), sub=2):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
        return self.add(c, bm, Matrix.Translation((x, y, z)) @ Matrix.Diagonal((*s, 1)), angle=180)
    def bolts(self, pts, r=.009, axis='z', c='steelDark', h=.007):
        for p in pts: self.cyl(c, r, h, *p, axis=axis, seg=6, b=0)
        return self
    # -- result
    def finish(self, keep=1):
        """One object per asset, one slot per finish, smooth where the form is smooth."""
        root = bpy.data.objects.new(self.name, None); bpy.context.scene.collection.objects.link(root); tris = 0
        for finish, items in self.parts.items():
            merged = bmesh.new(); layer = None; me = bpy.data.meshes.new(f'{self.name}.{finish}')
            tmp = []
            for bm, rgb, angle in items:
                l = bm.loops.layers.float_color.new('Color')
                for f in bm.faces:
                    f.smooth = True
                    for lp in f.loops: lp[l] = (*rgb, 1)
                lim = math.radians(angle)
                for e in bm.edges: e.smooth = not (len(e.link_faces) != 2 or e.calc_face_angle(0) > lim)
                m = bpy.data.meshes.new('t'); bm.to_mesh(m); bm.free(); tmp.append(m)
            for m in tmp: merged.from_mesh(m); bpy.data.meshes.remove(m)
            merged.transform(AX); bmesh.ops.triangulate(merged, faces=merged.faces)
            merged.to_mesh(me); merged.free(); tris += len(me.polygons)
            mat = bpy.data.materials.get(finish) or bpy.data.materials.new(finish)
            me.materials.append(mat); me.color_attributes.active_color_index = 0; me.color_attributes.render_color_index = 0
            ob = bpy.data.objects.new(me.name, me); bpy.context.scene.collection.objects.link(ob); ob.parent = root
            if keep < 1: q = ob.modifiers.new('d', 'DECIMATE'); q.ratio = keep; q.use_collapse_triangulate = True
            w = ob.modifiers.new('n', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 70
        print(f'{self.name:34s} {tris:6d} triangles'); self.tris = tris
        return root

def rounded(pts, f, res=3):
    """Polygon with filleted corners. f may be one radius or one per corner."""
    out = []; n = len(pts)
    for i, p in enumerate(pts):
        r = f if isinstance(f, (int, float)) else f[i]
        a, b = Vector(pts[i - 1]), Vector(pts[(i + 1) % n]); p = Vector(p)
        da, db = a - p, b - p; r = min(r, da.length * .48, db.length * .48)
        if r < .001: out.append(tuple(p)); continue
        s, e = p + da.normalized() * r, p + db.normalized() * r
        for k in range(res + 1):
            t = k / res; out.append(tuple(s * (1 - t) ** 2 + p * 2 * t * (1 - t) + e * t * t))
    return out
def rounded3(pts, f, res=5):
    pts = [Vector(p) for p in pts]; out = [pts[0]]
    for i in range(1, len(pts) - 1):
        a, b = pts[i - 1] - pts[i], pts[i + 1] - pts[i]; r = min(f, a.length * .48, b.length * .48)
        s, e = pts[i] + a.normalized() * r, pts[i] + b.normalized() * r
        for k in range(res + 1): t = k / res; out.append(s * (1 - t) ** 2 + pts[i] * 2 * t * (1 - t) + e * t * t)
    return out + [pts[-1]]
def rect(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def subdivide(bm, n):
    me = bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new('s', me); bpy.context.scene.collection.objects.link(ob)
    m = ob.modifiers.new('s', 'SUBSURF'); m.levels = n
    r = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); out = bmesh.new(); out.from_mesh(r)
    bpy.data.objects.remove(ob); bpy.data.meshes.remove(r); return out

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

# ---------------------------------------------------------------- preview and export
ROUGH = dict(paint=(.7, 0), gloss=(.36, 0), metal=(.38, 1), chrome=(.14, 1), glass=(.05, 0), emit=(1, 0))
def shade():
    for m in bpy.data.materials:
        m.use_nodes = True; nt = m.node_tree; p = nt.nodes.get('Principled BSDF')
        if not p or 'done' in m: continue
        m['done'] = 1; f = m.name.split('.')[0]; r, k = ROUGH.get(f, (.7, 0))
        v = nt.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Color'
        nt.links.new(v.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = r; p.inputs['Metallic'].default_value = k
        if f == 'glass': p.inputs['Alpha'].default_value = .25
        if f in ('emit', 'lamp'): nt.links.new(v.outputs[0], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = 1 if f == 'emit' else 12
def preview(path, eye, look, w=900, h=600, lens=50, samples=24, floor=True):
    shade(); s = bpy.context.scene
    if floor:
        bpy.ops.mesh.primitive_plane_add(size=80); g = bpy.context.object; m = bpy.data.materials.new('floorpreview'); m.use_nodes = True; m['done'] = 1
        b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.42, .42, .41, 1); b.inputs['Roughness'].default_value = .3; g.data.materials.append(m)
    for x, z, p in ((-4, 3, 500), (4, 4, 350), (0, -5, 350)):
        l = bpy.data.lights.new('a', 'AREA'); l.energy = p; l.size = 3; l.size_y = .6; l.shape = 'RECTANGLE'; o = bpy.data.objects.new('a', l); o.location = AX @ Vector((x, 6, z)); o.rotation_euler = (Vector((0, 0, 1)) - o.location).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
    s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True; s.world.node_tree.nodes['Background'].inputs[0].default_value = (.75, .8, .85, 1); s.world.node_tree.nodes['Background'].inputs[1].default_value = .45
    cam = bpy.data.cameras.new('c'); cam.lens = lens; o = bpy.data.objects.new('c', cam); o.location = AX @ Vector(eye); o.rotation_euler = (AX @ Vector(look) - o.location).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o); s.camera = o
    s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 5; s.view_settings.view_transform = 'AgX'
    s.render.resolution_x, s.render.resolution_y = w, h; s.render.filepath = path; bpy.ops.render.render(write_still=True)
