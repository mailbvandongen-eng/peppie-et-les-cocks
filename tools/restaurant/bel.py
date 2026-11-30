# Restaurantbelletje (service bell) voor op de picknicktafel: "Desk Bell" van clintonabbott.art (Sketchfab cc21b304c4bb4750bdde7a8fb538b116, CC BY 4.0).
# blender -b -P tools/restaurant/bel.py -- <bron.glb> <uit.glb>
# Ware grootte: een gewone tafelbel is 8,5 cm breed (Paul: 8-9 cm); het model wordt zo geschaald dat de voet 8,5 cm breed is (hoogte volgt: 5,4 cm).
# Nodes: 'bel' (koepel en houten voet), 'knop' (het drukknopje; zakt bij een tik), 'botsing' bestaat niet: botsing "geen" (klein, vast op tafel).
# Texturen van 1024 naar 256 (een bel van 8,5 cm is op het scherm nooit groter dan zo; 512 kostte 1,7 MB op de telefoon); daarna optimaliseer.mjs + ktx2/omzetten.mjs.
import bpy, sys
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0])
mesh = [o for o in bpy.data.objects if o.type == 'MESH']
for o in mesh:
    w = o.matrix_world.copy(); o.parent = None; o.matrix_world = w
for o in [o for o in bpy.data.objects if o.type != 'MESH']: bpy.data.objects.remove(o)
for o in mesh:
    bpy.context.view_layer.objects.active = o; o.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
# de koepel had zichtbare facetten (16 kanten): één keer gladmaken (Catmull-Clark), de randen van de voet scherp houden via de hoekgrens
for o in mesh:
    md = o.modifiers.new('glad', 'SUBSURF'); md.levels = md.render_levels = 1; md.uv_smooth = 'PRESERVE_BOUNDARIES'
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='glad')
bpy.context.view_layer.update()
body = max(mesh, key=lambda o: o.dimensions.x); knop = [o for o in mesh if o is not body][0]
body.name = body.data.name = 'bel'; knop.name = knop.data.name = 'knop'
s = 0.085 / body.dimensions.x
zmin = min((o.matrix_world @ Vector(c)).z for o in mesh for c in o.bound_box)
for o in mesh:
    for v in o.data.vertices: v.co = Vector((v.co.x * s, v.co.y * s, (v.co.z - zmin) * s))
    for p in o.data.polygons: p.use_smooth = True
# de knop krijgt zijn oorsprong onderaan zijn zichtbare deel, zodat het spel hem kan laten zakken
kz = min(v.co.z for v in knop.data.vertices)
for v in knop.data.vertices: v.co.z -= kz
knop.location.z = kz
for m in bpy.data.materials:

    if hasattr(m, 'blend_method'): m.blend_method = 'OPAQUE'
    for n in m.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED': n.inputs['Alpha'].default_value = 1.0
        if n.type == 'TEX_IMAGE' and n.image and n.image.size[0] > 256: n.image.scale(256, 256)
    # alfa-koppeling weg (het model gebruikte "hashed" zonder echte doorzichtigheid)
    for l in list(m.node_tree.links):
        if l.to_socket.name == 'Alpha': m.node_tree.links.remove(l)
bpy.context.view_layer.update()
for o in mesh: o.data.update(); print("MAAT", o.name, [round(x * 1000, 1) for x in o.dimensions], 'mm')
bpy.ops.export_scene.gltf(filepath=a[1], export_format='GLB', export_image_format='JPEG', export_jpeg_quality=92, export_yup=True)
print('klaar')
