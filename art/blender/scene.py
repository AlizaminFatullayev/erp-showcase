"""Loads the facility as the browser builds it (scripts/facility/scene.mjs) and lights it the same way.
three.js (x, y, z) becomes Blender (x, -z, y). Light is in the browser's units: sun 4.6, sky as in sky.webp."""
import json, math, os
import bpy, numpy as np
from mathutils import Matrix, Vector
AX = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
SUN = Vector((.66, .5, .5)).normalized()
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
CLEAR = {'skylight': (1, 1, 1), 'opal': (.58, .58, .57), 'window': (.62, .66, .66), 'glass': (.88, .92, .92)}
ROUGH = {'paint': (.72, 0), 'gloss': (.4, .05), 'metal': (.42, .9), 'chrome': (.18, 1), 'floor': (.34, 0), 'tile': (.45, 0), 'cladding': (.46, .1), 'concrete': (.88, 0), 'marking': (.55, 0), 'asphalt': (.92, 0)}

def material(finish, lamps):
    m = bpy.data.materials.new(finish); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); out = t.nodes.new('ShaderNodeOutputMaterial'); col = t.nodes.new('ShaderNodeVertexColor'); col.layer_name = 'Color'
    if finish in CLEAR: n = t.nodes.new('ShaderNodeBsdfTransparent'); n.inputs[0].default_value = (*CLEAR[finish], 1)
    elif finish in ('lamp', 'emit'): n = t.nodes.new('ShaderNodeEmission'); n.inputs[0].default_value = (1, .955, .88, 1); n.inputs[1].default_value = 7 if finish == 'lamp' else 0; m.cycles.emission_sampling = 'NONE'
    else:
        n = t.nodes.new('ShaderNodeBsdfPrincipled'); t.links.new(col.outputs[0], n.inputs['Base Color']); r, me = ROUGH.get(finish, (.8, 0)); n.inputs['Roughness'].default_value = r; n.inputs['Metallic'].default_value = me
    t.links.new(n.outputs[0], out.inputs[0]); return m

def high_bays(buildings, lamps):
    """The lamp rows of engine/buildings.ts as area lights, which render with far less noise than glowing meshes."""
    l = bpy.data.lights.new('high-bay', 'AREA'); l.shape = 'RECTANGLE'; l.size = 5.5; l.size_y = .19; l.energy = lamps * math.pi * 5.5 * .19; l.color = (1, .955, .88); l.spread = math.radians(165)
    for b in buildings:
        if b['kind'] != 'hall': continue
        x0, z0, x1, z1 = b['box']
        for z in np.arange(z0 + 4, z1, 8):
            for x in np.arange(x0 + 3, x1, 6): o = bpy.data.objects.new('lamp', l); o.location = (x, -z, b['height'] - 2.63); bpy.context.scene.collection.objects.link(o)

def load(stem, lamps=70., skip=('agv', 'forklift')):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    info = json.load(open(stem + '.json')); raw = np.memmap(stem + '.bin', np.float32, 'r'); mats = {}; meshes = {}
    for s in info['shapes']:
        P, C, I = [], [], []; names = []
        for k, m in enumerate(s['meshes']):
            p = raw[m['pos'][0] // 4:][:m['pos'][1]].reshape(-1, 3); c = raw[m['col'][0] // 4:][:m['col'][1]].reshape(-1, 3); P.append(p); C.append(c); I.append(np.full(len(p) // 3, k)); names.append(m['finish'])
        if not P: continue
        P = np.concatenate(P); C = np.concatenate(C); I = np.concatenate(I); n = len(P); me = bpy.data.meshes.new(s['id'][:50]); me.vertices.add(n); me.vertices.foreach_set('co', np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1).ravel())
        me.loops.add(n); me.loops.foreach_set('vertex_index', np.arange(n)); me.polygons.add(n // 3); me.polygons.foreach_set('loop_start', np.arange(0, n, 3)); me.polygons.foreach_set('material_index', I); me.update()
        a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.concatenate([C, np.ones((n, 1), np.float32)], 1).ravel())
        for f in names: mats.setdefault(f, None) or mats.update({f: material(f, lamps)}); me.materials.append(mats[f])
        meshes[s['id']] = me
    coll = bpy.context.scene.collection
    for i, p in enumerate(info['places']):
        me = meshes.get(p['shape'])
        if not me or p['shape'].startswith(skip): continue
        o = bpy.data.objects.new(f'{i}', me); m = np.array(p['at']).reshape(4, 4).T; o.matrix_world = AX @ Matrix(m.tolist()) @ AX.inverted(); coll.objects.link(o)
        o['layer'] = p.get('layer', ''); o['building'] = p.get('building') or ''
    high_bays(info['buildings'], lamps); return info

def sky():
    """Sky of the browser (art/textures/sky.py) as the world, without its sun."""
    from PIL import Image
    s = (np.asarray(Image.open(os.path.join(ROOT, 'public/textures/facility/sky.webp')).convert('RGB'), np.float32) / 255) ** 2 * 4
    W, H = 1024, 512; out = np.zeros((H, W, 4), np.float32); out[..., 3] = 1
    az = -(np.arange(W) + .5) / W * 2 * math.pi + math.pi   # Blender equirect: u grows clockwise seen from above
    for y in range(H):
        el = ((y + .5) / H - .5) * math.pi
        if el <= 0: out[y, :, :3] = (.16, .165, .14); continue
        v = (el / (math.pi / 2)) ** (1 / 1.6); row = s[min(len(s) - 1, int((1 - v) * len(s)))]
        # Blender direction (cos a, sin a) in x, y is three (cos a, -sin a) in x, z
        u = ((-az / (2 * math.pi)) % 1 * s.shape[1]).astype(int) % s.shape[1]; out[y, :, :3] = row[u]
    im = bpy.data.images.new('sky', W, H, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(out.ravel())
    w = bpy.data.worlds.new('sky'); bpy.context.scene.world = w; w.use_nodes = True; t = w.node_tree; bg = next(n for n in t.nodes if n.type == 'BACKGROUND'); e = t.nodes.new('ShaderNodeTexEnvironment'); e.image = im; t.links.new(e.outputs[0], bg.inputs[0]); return bg

def sun(strength=4.6):
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = strength; l.angle = math.radians(.6); l.color = (1, .87, .72); o = bpy.data.objects.new('sun', l); bpy.context.scene.collection.objects.link(o)
    o.matrix_world = Vector((SUN.x, -SUN.z, SUN.y)).to_track_quat('Z', 'Y').to_matrix().to_4x4(); return o

def cycles(samples, bounces=6):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.samples = samples; c.use_adaptive_sampling = False; c.max_bounces = bounces; c.diffuse_bounces = bounces; c.glossy_bounces = 2; c.transparent_max_bounces = 12
    c.sample_clamp_indirect = 12; c.caustics_reflective = c.caustics_refractive = False; s.render.threads_mode = 'AUTO'; return s
