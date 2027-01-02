"""Path traces the light of the closed halls and the open sky over the yard.
Run: python art/blender/light.py <scene stem> <out folder> air|floor|yard [samples]   then   ... pack"""
import json, math, os, sys, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
stem, out, job = sys.argv[1:4]; spp = int(sys.argv[4]) if len(sys.argv) > 4 else 48
BOX = (-125, -76, 125, 52); CELLS = (125, 11, 64); YARD = (-200, -140, 200, 140)
tmp = stem + '.light.'; os.makedirs(out, exist_ok=True)

def bake(ob, w, h, passes):
    import bpy
    im = bpy.data.images.new('bake', w, h, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    m = bpy.data.materials.new('target'); m.use_nodes = True; n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n; ob.data.materials.clear(); ob.data.materials.append(m)
    for k in ('camera', 'diffuse', 'glossy', 'transmission', 'volume_scatter', 'shadow'): setattr(ob, 'visible_' + k, False)
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.bake(type='DIFFUSE', pass_filter=passes, margin=0, use_clear=True)
    px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px); return px.reshape(h, w, 4)[..., :3].copy()

def quads(centres, axes, w, h, size):
    """One small square per texel, facing along its axis, each filling one pixel of the picture."""
    import bpy
    n = len(centres); N = np.array(axes, np.float32); up = np.where(np.abs(N[:, 2:3]) > .5, [[1, 0, 0]], [[0, 0, 1]]).astype(np.float32); U = np.cross(up, N); V = np.cross(N, U)
    co = np.stack([centres + size * (a * U + b * V) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], 1).reshape(-1, 3)
    me = bpy.data.meshes.new('probe'); me.vertices.add(n * 4); me.vertices.foreach_set('co', co.astype(np.float32).ravel()); me.loops.add(n * 4); me.loops.foreach_set('vertex_index', np.arange(n * 4)); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, n * 4, 4)); me.update()
    i = np.arange(n); x, y = i % w, i // w; uv = np.stack([np.stack([(x + a) / w, (y + b) / h], 1) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))], 1).reshape(-1, 2)
    me.uv_layers.new(name='uv').data.foreach_set('uv', uv.astype(np.float32).ravel()); ob = bpy.data.objects.new('probe', me); bpy.context.scene.collection.objects.link(ob); return ob

def sheet(box, y):
    import bpy
    x0, z0, x1, z1 = box; me = bpy.data.meshes.new('sheet'); me.from_pydata([(x0, -z1, y), (x1, -z1, y), (x1, -z0, y), (x0, -z0, y)], [], [(0, 1, 2, 3)]); me.uv_layers.new(name='uv').data.foreach_set('uv', [0, 1, 1, 1, 1, 0, 0, 0]); ob = bpy.data.objects.new('sheet', me); bpy.context.scene.collection.objects.link(ob); return ob

if job != 'pack':
    import bpy, scene
    t = time.time(); scene.load(stem); bg = scene.sky(); s = scene.sun(); scene.cycles(spp); print('loaded', round(time.time() - t, 1), flush=True)
    if job == 'air':
        nx, ny, nz = CELLS; k, j, i = np.meshgrid(np.arange(ny), np.arange(nz), np.arange(nx), indexing='ij'); c = np.stack([BOX[0] + 2 * i + 1, -(BOX[1] + 2 * j + 1), 2 * k + 1], -1).reshape(-1, 3).astype(np.float32)
        ax = np.array([(1, 0, 0), (-1, 0, 0), (0, 0, 1), (0, 0, -1), (0, -1, 0), (0, 1, 0)], np.float32)   # three +x -x +y -y +z -z
        C = np.repeat(c, 6, 0); A = np.tile(ax, (len(c), 1)); w = 1024; h = math.ceil(len(C) / w); ob = quads(C, A, w, h, .05)
    elif job == 'floor': w, h = 2048, 1024; ob = sheet(BOX, .045)
    else: w, h = 2048, 1434; ob = sheet(YARD, -1.1)
    s.hide_render = True; a = bake(ob, w, h, {'DIRECT', 'INDIRECT'}); print('sky and lamps', round(time.time() - t, 1), flush=True)
    if job != 'yard':
        s.hide_render = False; bg.inputs[1].default_value = 0
        bpy.data.lights['high-bay'].energy = 0
        a = a + bake(ob, w, h, {'INDIRECT'}); print('sun', round(time.time() - t, 1), flush=True)
    np.save(tmp + job + '.npy', a)   # irradiance / pi, since the target is white
else:
    from PIL import Image
    from scipy import ndimage as nd
    def calm(f, r=5, sigma=.22):
        """Averages the grain away but keeps the edges of shadows: weights follow a smoothed copy, relative to its brightness."""
        g = nd.gaussian_filter(f.mean(-1), 1.3); num = np.zeros_like(f); den = np.zeros(g.shape)
        for y in range(-r, r + 1):
            for x in range(-r, r + 1):
                q = np.roll(g, (y, x), (0, 1)); w = np.exp(-(x * x + y * y) / (r * r * .7) - ((q - g) / (sigma * g + .02)) ** 2); num += np.roll(f, (y, x), (0, 1)) * w[..., None]; den += w
        return num / den[..., None]
    nx, ny, nz = CELLS
    a = np.load(tmp + 'air.npy').reshape(-1, 3)[:nx * ny * nz * 6].reshape(ny, nz, nx, 6, 3); mean = a.mean(3); d = np.stack([(a[..., 0, :] - a[..., 1, :]), (a[..., 2, :] - a[..., 3, :]), (a[..., 4, :] - a[..., 5, :])], 3) / 2
    # Cells that sit inside a machine or a rack load take the light of the air around them
    L = mean.mean(-1); near = nd.median_filter(L, 5); bad = L < near * .35; w = (~bad).astype(np.float32); g = lambda v: nd.gaussian_filter(v, (.6, .9, .9)) / np.maximum(nd.gaussian_filter(w, (.6, .9, .9)), 1e-4)
    for c in range(3):
        m = g(mean[..., c] * w); mean[..., c] = np.where(bad, m, .55 * mean[..., c] + .45 * m)
        for q in range(3): v = g(d[..., q, c] * w); d[..., q, c] = np.where(bad, v, .5 * d[..., q, c] + .5 * v)
    print('light in the halls', [round(float(v), 2) for v in np.percentile(L[:5], (5, 50, 95))], 'refilled', int(bad.sum()))
    o = np.zeros((3 * ny, nz, nx, 4), np.uint8)
    for c in range(3):
        o[c * ny:(c + 1) * ny, ..., 3] = np.clip(np.sqrt(mean[..., c] / 6) * 255, 0, 255)
        o[c * ny:(c + 1) * ny, ..., :3] = np.clip((d[..., :, c] / np.maximum(mean[..., c:c + 1], 1e-4) * .5 + .5) * 255, 0, 255)
    o.tofile(os.path.join(out, 'air.bin'))
    f = np.load(tmp + 'floor.npy'); m = nd.median_filter(f, (3, 3, 1)); f = calm(m); print('floor', np.percentile(f, (5, 50, 95)).round(2))
    Image.fromarray((np.clip(np.sqrt(f / 6), 0, 1) * 255).astype(np.uint8)).save(os.path.join(out, 'floor.webp'), quality=90, method=6)
    y = np.load(tmp + 'yard.npy').mean(-1); y = nd.gaussian_filter(nd.median_filter(y, 3), .8); y = np.clip(y / np.percentile(y, 90), 0, 1)
    Image.fromarray((y * 255).astype(np.uint8)).save(os.path.join(out, 'yard.webp'), quality=80, method=6)
    json.dump({'box': BOX, 'cells': CELLS}, open(os.path.join(out, 'light.json'), 'w'))
