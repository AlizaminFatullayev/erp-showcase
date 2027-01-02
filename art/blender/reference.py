"""Cycles picture from one of the browser's cameras, to judge the live view against.
python art/blender/reference.py <scene stem> <out.png> px,py,pz,tx,ty,tz,fov [samples] [width]"""
import math, os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, scene
from mathutils import Vector
stem, out, cam = sys.argv[1:4]; spp = int(sys.argv[4]) if len(sys.argv) > 4 else 32; w = int(sys.argv[5]) if len(sys.argv) > 5 else 960
v = [float(x) for x in cam.split(',')]; p, t = Vector((v[0], -v[2], v[1])), Vector((v[3], -v[5], v[4]))
scene.load(stem); scene.sky(); scene.sun(); scene.cycles(spp)
c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); bpy.context.scene.collection.objects.link(o); o.location = p; o.rotation_euler = (t - p).to_track_quat('-Z', 'Y').to_euler()
c.sensor_fit = 'VERTICAL'; c.angle = math.radians(v[6]); c.clip_end = 3000
s = bpy.context.scene; s.camera = o; s.render.resolution_x, s.render.resolution_y = w, w * 9 // 16; s.view_settings.view_transform = 'AgX'
s.cycles.use_denoising = False; s.render.filepath = out; bpy.ops.render.render(write_still=True)
