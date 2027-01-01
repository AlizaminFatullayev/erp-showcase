"""Models the whole library and writes one plain glTF. Run: python art/blender/build.py out.glb
Compressed afterwards by scripts/facility/library.mjs."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, kit, enclosures, movers, living, goods

kit.clear()
for a in enclosures.all_() + movers.all_() + goods.all_(): a.finish()
for p in living.PEOPLE: living.person(*p).finish(keep=.55)
for v in range(1, 6): living.finish_tree(living.tree(v)); living.finish_tree(living.tree(v, True))
living.finish_tree(living.shrub('hedge', (2, .95, .8), 1500)); living.finish_tree(living.shrub('topiary', (.95, .95, .95), 900, .55))
bpy.ops.export_scene.gltf(filepath=sys.argv[1], export_format='GLB', export_apply=True, export_yup=True, export_normals=True, export_texcoords=False,
    export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='EXPORT', export_animations=False, export_skins=False)
