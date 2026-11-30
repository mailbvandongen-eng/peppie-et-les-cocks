# Heel oud schepnetje (vangnet) voor Nicole: het netje uit "Fishing Supplies Set" van FrodoUndead (Sketchfab 8742c7af23584443a42c24e52d25b60c, CC BY 4.0),
# los gehaald, op ware grootte gezet en oud gemaakt (textuur: tools/schepnet/schepnet-textuur.py: verbleekt net met gaten, roestige beugel, verweerd hout).
# blender -b -P tools/schepnet/schepnet.py -- <visset.glb> <map met schepnet-kleur/orm/normaal.png> <uit.glb>
# Ware grootte: een klein schepnetje heeft een beugel van ± 36 cm breed; het geheel wordt dan 78 cm lang (beugel 45 cm, steel 33 cm).
# Stand in het bestand = hoe je hem vasthoudt: beugel plat (horizontaal), het net hangt omlaag, de steel wijst naar +x; onderkant van het net op y = 0.
# Nodes: 'schepnet' (mesh), 'greep' (leeg: midden van het houten handvat, lokale +x langs de steel naar het eind) en 'beugel-midden' (leeg: midden van de beugel).
import bpy, sys, math
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:]
BRON, TEX, UIT = a
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=BRON)
net = [o for o in bpy.data.objects if o.type == 'MESH' and o.parent and 'Fishing Net' in o.parent.name][0]
w = net.matrix_world.copy(); net.parent = None; net.matrix_world = w
for o in [o for o in bpy.data.objects if o is not net]: bpy.data.objects.remove(o)
me = net.data; me.transform(net.matrix_world); net.matrix_world = Matrix.Identity(4)
net.name = me.name = 'schepnet'
# ---- UV naar de nieuwe atlas (zelfde VAKKEN als schepnet-textuur.py) ----
VAKKEN = {'net': ((820, 0, 1024, 216), (0, 0, 384, 406)), 'hout': ((112, 342, 255, 512), (384, 0, 512, 256)), 'metaal': ((255, 262, 370, 512), (384, 256, 512, 512))}
uv = me.uv_layers.active.data; soort = {}
for p in me.polygons:
    c = sum((Vector((uv[i].uv[0] * 1024, (1 - uv[i].uv[1]) * 512)) for i in p.loop_indices), Vector((0, 0))) / len(p.loop_indices)
    k = min(VAKKEN, key=lambda k: 0 if (VAKKEN[k][0][0] - 2 <= c.x <= VAKKEN[k][0][2] + 2 and VAKKEN[k][0][1] - 2 <= c.y <= VAKKEN[k][0][3] + 2) else 1e9 + abs(c.x - VAKKEN[k][0][0]))
    soort[p.index] = k; s, d = VAKKEN[k]
    for i in p.loop_indices:
        x, y = uv[i].uv[0] * 1024, (1 - uv[i].uv[1]) * 512
        nx = d[0] + (x - s[0]) * (d[2] - d[0]) / (s[2] - s[0]); ny = d[1] + (y - s[1]) * (d[3] - d[1]) / (s[3] - s[1])
        uv[i].uv = (nx / 512, 1 - ny / 512)
print('VLAKKEN', {k: sum(1 for v in soort.values() if v == k) for k in VAKKEN})
# ---- materiaal ----
m = bpy.data.materials.new('schepnet-oud'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
def tex(f, kleur=True):
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(TEX + '/' + f)
    if not kleur: t.image.colorspace_settings.name = 'Non-Color'
    return t
k = tex('schepnet-kleur.png'); nt.links.new(k.outputs[0], b.inputs['Base Color']); nt.links.new(k.outputs[1], b.inputs['Alpha'])
o = tex('schepnet-orm.png', False); sep = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(o.outputs[0], sep.inputs[0])
nt.links.new(sep.outputs[1], b.inputs['Roughness']); nt.links.new(sep.outputs[2], b.inputs['Metallic'])
n = tex('schepnet-normaal.png', False); nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(n.outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal'])
m.use_backface_culling = False
me.materials.clear(); me.materials.append(m)
# ---- stand en maat: steel naar +x, beugel plat, net omlaag ----
me.transform(Matrix.Rotation(math.radians(-90), 4, 'Y'))
def midden(k):
    vs = {v for p in me.polygons if soort[p.index] == k for v in p.vertices}
    return sum((me.vertices[v].co for v in vs), Vector()) / len(vs), vs
hm, _ = midden('hout'); mm, _ = midden('metaal'); nm_, _ = midden('net')
if hm.x < mm.x: me.transform(Matrix.Rotation(math.pi, 4, 'Z'))
hm, _ = midden('hout'); mm, _ = midden('metaal'); nm_, _ = midden('net')
# kantel om de lengteas tot de beugel plat ligt: de beugel (metaal zonder steel) ligt in een vlak; de normaal van dat vlak moet omhoog
_, mv = midden('metaal'); pts = [me.vertices[v].co for v in mv if me.vertices[v].co.x < hm.x - 0.0]
import numpy as np
P = np.array([[p.x, p.y, p.z] for p in pts]); P -= P.mean(0); nrm = np.linalg.svd(P)[2][2]
hoek = math.atan2(nrm[1], nrm[2]); me.transform(Matrix.Rotation(hoek, 4, 'X'))
hm, _ = midden('hout'); nm_, _ = midden('net'); mm, _ = midden('metaal')
if nm_.z > mm.z: me.transform(Matrix.Rotation(math.pi, 4, 'X'))
xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]
_, bv = midden('net')
breed = max(ys) - min(ys); s = 0.36 / breed
me.transform(Matrix.Scale(s, 4))
xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]; zs = [v.co.z for v in me.vertices]
me.transform(Matrix.Translation((-(max(xs) + min(xs)) / 2, -(max(ys) + min(ys)) / 2, -min(zs))))
for p in me.polygons: p.use_smooth = True
# ---- lege knopen ----
_, hv = midden('hout'); H = np.array([[me.vertices[v].co.x, me.vertices[v].co.y, me.vertices[v].co.z] for v in hv]); c = H.mean(0)
asr = np.linalg.svd(H - c)[2][0]; asr = asr if asr[0] > 0 else -asr
greep = bpy.data.objects.new('greep', None); bpy.context.scene.collection.objects.link(greep); greep.parent = net
greep.location = Vector(c); greep.rotation_mode = 'QUATERNION'; greep.rotation_quaternion = Vector((1, 0, 0)).rotation_difference(Vector(asr))
_, mv = midden('metaal'); M = [me.vertices[v].co for v in mv if me.vertices[v].co.x < c[0] - 0.12]
bm_ = bpy.data.objects.new('beugel-midden', None); bpy.context.scene.collection.objects.link(bm_); bm_.parent = net
bm_.location = sum(M, Vector()) / len(M)
me.update(); bpy.context.view_layer.update()
xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]; zs = [v.co.z for v in me.vertices]
print('MAAT', [round((max(q) - min(q)) * 1000) for q in (xs, ys, zs)], 'mm (lengte, breedte, hoogte)', 'greep', [round(x * 1000) for x in c], 'as', [round(x, 2) for x in asr],
      'tris', sum(len(p.vertices) - 2 for p in me.polygons))
bpy.ops.export_scene.gltf(filepath=UIT, export_format='GLB', export_image_format='AUTO', export_yup=True)
print('klaar')
