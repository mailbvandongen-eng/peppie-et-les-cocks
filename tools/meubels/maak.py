# blender -b -P tools/meubels/maak.py -- <in> <uit.glb> '<json>'
# Een meubelmodel op echte maat zetten: schalen (hoogte of lengte), midden op 0, onderkant op 0, de voorkant naar -Y in Blender
# (+Z in glTF; de rugleuning is het hoge deel, de voorkant de andere kant). Optioneel: een parasol dichtvouwen, een kleur geven.
import bpy, sys, json, math
import numpy as np
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:]; IN, OUT, C = a[0], a[1], json.loads(a[2])
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
bpy.ops.import_scene.gltf(filepath=IN)
ms = [o for o in bpy.data.objects if o.type == 'MESH']
if C.get('alleen'): ms_weg = [o for o in ms if not any(s in o.name for s in C['alleen'])]; [bpy.data.objects.remove(o) for o in ms_weg]; ms = [o for o in ms if o.name in bpy.data.objects]
for o in ms:
    mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
for o in [o for o in bpy.data.objects if o.type != 'MESH']: bpy.data.objects.remove(o)
bpy.ops.object.select_all(action='DESELECT')
for o in ms: o.select_set(True)
bpy.context.view_layer.objects.active = ms[0]; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
if len(ms) > 1: bpy.ops.object.join()
o = bpy.context.view_layer.objects.active
P = np.array([list(v.co) for v in o.data.vertices]); lo, hi = P.min(0), P.max(0)
# schalen
if 'hoogte' in C: k = C['hoogte'] / (hi[2] - lo[2])
else: k = C['lengte'] / max(hi[0] - lo[0], hi[1] - lo[1])
P = (P - [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]]) * k
# de parasol dichtvouwen: het doek valt langs de paal naar beneden
if C.get('dicht'):
    H = P[:, 2].max(); r = np.hypot(P[:, 0], P[:, 1]); R = r.max(); doek = (r > 0.06) & (P[:, 2] > H * 0.6)
    f = r[doek] / R; ny = H - 0.12 - f * H * 0.42; nr = 0.035 + 0.075 * np.sin(f * math.pi) ** 0.8
    P[doek, 0] *= nr / r[doek]; P[doek, 1] *= nr / r[doek]; P[doek, 2] = ny
# de voorkant: het hoge deel (rugleuning) is achter
if C.get('stoel'):
    hoog = P[P[:, 2] > P[:, 2].max() * 0.7]; c = hoog[:, :2].mean(0); hoek = math.atan2(c[0], c[1])   # achter in (x, y)
    # draai zo dat achter naar +Y ligt (dan wijst de voorkant naar -Y)
    d = -hoek + C.get('extra', 0); ca, sa = math.cos(d), math.sin(d); x, y = P[:, 0].copy(), P[:, 1].copy(); P[:, 0] = ca * x - sa * y; P[:, 1] = sa * x + ca * y
for v, p in zip(o.data.vertices, P): v.co = Vector(p)
o.data.update()
if C.get('kleur'):
    h = C['kleur']; rgb = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; lin = [c ** 2.2 for c in rgb]
    for m in o.data.materials:
        if m and m.use_nodes:
            b = m.node_tree.nodes.get('Principled BSDF')
            if b:
                if C.get('textuurHouden') and b.inputs['Base Color'].links:
                    # de textuur blijft (nerf, slijtage); de kleur gaat erover door hem te vermenigvuldigen
                    mix = m.node_tree.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
                    l = b.inputs['Base Color'].links[0]; m.node_tree.links.new(l.from_socket, mix.inputs[6]); mix.inputs[7].default_value = (*lin, 1); m.node_tree.links.new(mix.outputs[2], b.inputs['Base Color'])
                else:
                    for l in list(b.inputs['Base Color'].links): m.node_tree.links.remove(l)
                    b.inputs['Base Color'].default_value = (*lin, 1)
o.name = C.get('naam', 'meubel')
bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
try: bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_image_format='WEBP', export_image_quality=80)
except Exception: bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_image_format='AUTO')   # sommige texturen (16 bit) kunnen niet naar webp
print('KLAAR', OUT, [round(x, 2) for x in (P.max(0) - P.min(0))])
