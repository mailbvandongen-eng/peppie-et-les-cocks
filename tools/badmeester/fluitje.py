# blender -b -P tools/badmeester/fluitje.py -- <metal.glb van Sketchfab> <uit.glb>
# Badmeesterfluitje (plastic "pea whistle", rood, met koordje). Bron: "Metal Whistle" van Criistinaa, Sketchfab
# (uid 2260d671e4694af59b02827213bb0d94), CC BY 4.0; downloaden met: node tools/haal.mjs 2260d671e4694af59b02827213bb0d94 <metal.glb>.
# Wat dit script doet:
#   - het fluitje (117.554 driehoeken) dunner maken tot ± 3.000 (decimate), het koordje (2.304) blijft zoals het is;
#   - ware grootte: het fluitje 5,0 cm lang (Fox 40 Classic 4,9 cm, Acme Thunderer 58.5 5,3 cm; Paul: ± 5 cm);
#   - assen: het mondstuk naar +z (glTF), het blaasgat (het venster op de bol) naar boven, onderkant op y = 0, midden op x = 0;
#   - materiaal: rood plastic (in de bron metaal 0,8; een badmeesterfluitje is van plastic), het koordje mat oranje;
#   - knopen: "greep" (midden van de bol, waar duim en wijsvinger knijpen), "mond" (het mondstuk, midden van de opening),
#     "koord" (het koordje, eigen knoop zodat het spel het kan verbergen of vervangen door een koord om de nek).
import bpy, sys, math, bmesh
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:]
bron, uit = a[0], a[1]
LENGTE = 0.050
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=bron)
ms = [o for o in bpy.context.scene.objects if o.type == 'MESH']
lijf = max(ms, key=lambda o: len(o.data.polygons)); koord = min(ms, key=lambda o: len(o.data.polygons))
for o in ms:
    o.data = o.data.copy(); o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix.Identity(4)
for o in list(bpy.context.scene.objects):
    if o.type != 'MESH': bpy.data.objects.remove(o)
# dunner maken: eerst dubbele punten samenvoegen, dan collapse
bm = bmesh.new(); bm.from_mesh(lijf.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bm.to_mesh(lijf.data); bm.free()
d = lijf.modifiers.new('dun', 'DECIMATE'); d.ratio = 3000 / len(lijf.data.polygons)
bpy.context.view_layer.objects.active = lijf; lijf.select_set(True); bpy.ops.object.modifier_apply(modifier='dun')
# lange as = x (bron); welk eind is het mondstuk: het eind met de kleinste doorsnede
vs = [v.co.copy() for v in lijf.data.vertices]; xs = [v.x for v in vs]; x0, x1 = min(xs), max(xs); L = x1 - x0
def doorsnede(lo, hi):
    s = [v for v in vs if lo <= v.x <= hi]; return (max(v.z for v in s) - min(v.z for v in s)) * (max(v.y for v in s) - min(v.y for v in s))
links, rechts = doorsnede(x0, x0 + 0.1 * L), doorsnede(x1 - 0.1 * L, x1)
mond_x = x0 if links < rechts else x1
print('mondstuk aan', 'x0' if mond_x == x0 else 'x1', links, rechts)
# draaien: het mondstuk naar Blender -y (= glTF +z); het venster zit al boven (+z in Blender)
hoek = math.pi / 2 if mond_x == x1 else -math.pi / 2       # +x -> -y is -90 graden om z; -x -> -y is +90
hoek = -math.pi / 2 if mond_x == x1 else math.pi / 2
R = Matrix.Rotation(hoek, 4, 'Z'); s = LENGTE / L
for o in (lijf, koord): o.data.transform(Matrix.Scale(s, 4) @ R)
# midden op x = 0 en y (glTF z) = midden van het lijf; onderkant van alles op z = 0
vs = [v.co for v in lijf.data.vertices]
cx = (min(v.x for v in vs) + max(v.x for v in vs)) / 2; cy = (min(v.y for v in vs) + max(v.y for v in vs)) / 2
zmin = min(min(v.co.z for v in o.data.vertices) for o in (lijf, koord))
T = Matrix.Translation((-cx, -cy, -zmin))
for o in (lijf, koord): o.data.transform(T)
vs = [v.co.copy() for v in lijf.data.vertices]
ymin, ymax = min(v.y for v in vs), max(v.y for v in vs)
# mond: midden van de punten in de voorste 1 mm (Blender -y); greep: midden van de bol (de achterste 45 %)
voor = [v for v in vs if v.y < ymin + 0.001]; mond = sum(voor, Vector()) / len(voor)
bol = [v for v in vs if v.y > ymax - 0.45 * (ymax - ymin)]
greep = Vector(((min(v.x for v in bol) + max(v.x for v in bol)) / 2, (min(v.y for v in bol) + max(v.y for v in bol)) / 2, (min(v.z for v in bol) + max(v.z for v in bol)) / 2))
def leeg(naam, p):
    e = bpy.data.objects.new(naam, None); bpy.context.scene.collection.objects.link(e); e.location = p; e.empty_display_size = 0.005; return e
leeg('mond', mond); leeg('greep', greep)
lijf.name = lijf.data.name = 'fluitje'; koord.name = koord.data.name = 'koord'
for o in (lijf, koord):
    for p in o.data.polygons: p.use_smooth = True
def mat(naam, kleur, rough):
    m = bpy.data.materials.new(naam); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*kleur, 1); b.inputs['Metallic'].default_value = 0.0; b.inputs['Roughness'].default_value = rough; return m
lijf.data.materials.clear(); lijf.data.materials.append(mat('fluitje-rood-plastic', (0.80, 0.06, 0.02), 0.32))
koord.data.materials.clear(); koord.data.materials.append(mat('koord', (0.80, 0.28, 0.03), 0.85))
vs = [v.co for o in (lijf, koord) for v in o.data.vertices]
print('MAAT lijf', [round(max(getattr(v, k) for v in lijf.data.vertices for v in [v.co]) - min(getattr(v.co, k) for v in lijf.data.vertices), 4) for k in 'xyz'])
print('MAAT alles x', round(max(v.x for v in vs) - min(v.x for v in vs), 4), 'y', round(max(v.y for v in vs) - min(v.y for v in vs), 4), 'z', round(max(v.z for v in vs) - min(v.z for v in vs), 4))
print('mond', mond, 'greep', greep, 'driehoeken', sum(len(p.vertices) - 2 for o in (lijf, koord) for p in o.data.polygons))
bpy.ops.export_scene.gltf(filepath=uit, export_format='GLB', export_yup=True, export_apply=True)
print('KLAAR', uit)
