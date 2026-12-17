# Bouwsteen doos (5-12): een rechthoekige doos met één textuur (atlas), eventueel met een klapdeksel en een binnenkraagje
# (zoals een sigarettenpakje). Een nieuwe doos is een spec (JSON) en een textuur, geen nieuw Blender-script.
#
#   blender -b --factory-startup -P tools/bouwstenen/doos.py -- <spec.json> <textuur.png> <uit.glb>
#
# spec:
#   "naam":   naam van de wortelknoop (bv. "marlboro-pakje")
#   "maat":   [b, h, d] in meter: b langs x, h langs y (omhoog), d langs z (de voorkant is +z). Onderkant op y = 0, midden op x = z = 0.
#   "W", "H": maat van de textuur in pixels (de indeling: tools/bouwstenen/doos_atlas.py)
#   "ruw":    ruwheid van het karton/papier (0-1), "glans": optioneel clearcoat (cellofaan)
#   "deksel": optioneel { "hoogte": y van de snede (m), "kraag": hoogte van het binnenkraagje (m), "inzet": hoeveel het kraagje
#             binnen de wand staat (m) }. Het deksel is een eigen knoop "deksel" met zijn draaipunt op het scharnier
#             (achterste bovenrand van het onderste deel); openen = deksel.rotation.x negatief (in three.js; -1,9 rad = 110 graden open).
# Knopen: <naam> (wortel), "doos" (mesh, het onderste deel of de hele doos), "deksel" (scharnier + mesh "deksel-vorm") als er een deksel is.
# Assen: spel-assen (x rechts, y omhoog, z naar voren) -> Blender (x, -z, y).
import bpy, bmesh, sys, json, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from doos_atlas import atlas

SPEC, TEX, OUT = sys.argv[sys.argv.index('--') + 1:][:3]
S = json.load(open(SPEC, encoding='utf8'))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sc = bpy.context.scene
def G(x, y, z): return (x, -z, y)

b, h, d = S['maat']; W, H = S['W'], S['H']; DK = S.get('deksel')
A = atlas(S['maat'], W, H, DK['kraag'] if DK else 0.0)

def mat():
    m = bpy.data.materials.new(S['naam']); m.use_nodes = True; nt = m.node_tree; bsdf = nt.nodes['Principled BSDF']
    im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.abspath(TEX)); im.interpolation = 'Linear'
    nt.links.new(im.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = S.get('ruw', 0.5)
    if S.get('glans'): bsdf.inputs['Coat Weight'].default_value = S['glans']; bsdf.inputs['Coat Roughness'].default_value = 0.08
    return m
M = mat()

def vlak(bm, uv, hoeken, naam, sub=(0.0, 0.0, 1.0, 1.0)):
    """hoeken: linksonder, rechtsonder, rechtsboven, linksboven zoals je het vlak van buiten ziet (spel-assen).
    sub: welk deel van het vlak in de atlas (u0, v0, u1, v1 als fractie, v van onder)."""
    x0, y0, x1, y1 = A[naam]; u0, v0, u1, v1 = sub
    px = lambda fu, fv: ((x0 + fu * (x1 - x0)) / W, 1 - (y1 - fv * (y1 - y0)) / H)
    f = bm.faces.new([bm.verts.new(G(*p)) for p in hoeken])
    for l, t in zip(f.loops, [px(u0, v0), px(u1, v0), px(u1, v1), px(u0, v1)]): l[uv].uv = t
    return f

def kist(bm, uv, x0, x1, y0, y1, z0, z1, namen, vsub=(0.0, 1.0)):
    """Een doos met de gegeven vlakken; namen: vlak -> atlasnaam (of None = weglaten). vsub: welk deel van de hoogte (zijkanten)."""
    s = (0.0, vsub[0], 1.0, vsub[1])
    F = {"voor": [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], "achter": [(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)],
         "rechts": [(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)], "links": [(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)],
         "boven": [(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)], "onder": [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)]}
    for k, n in namen.items():
        if n: vlak(bm, uv, F[k], n, s if k in ("voor", "achter", "rechts", "links") else (0, 0, 1, 1))

def object(naam, bouw, ouder, plek=(0, 0, 0)):
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); bouw(bm, uv)
    for f in bm.faces: f.smooth = False
    me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); me.materials.append(M)
    o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o); o.parent = ouder; o.location = G(*plek); return o

wortel = bpy.data.objects.new(S['naam'], None); sc.collection.objects.link(wortel)
X0, X1, Z0, Z1 = -b / 2, b / 2, -d / 2, d / 2
if not DK:
    object('doos', lambda bm, uv: kist(bm, uv, X0, X1, 0, h, Z0, Z1, {k: k for k in ("voor", "achter", "rechts", "links", "boven", "onder")}), wortel)
else:
    c, k, i = DK['hoogte'], DK['kraag'], DK.get('inzet', 0.0006)
    def onderdeel(bm, uv):
        kist(bm, uv, X0, X1, 0, c, Z0, Z1, {"voor": "voor", "achter": "achter", "rechts": "rechts", "links": "links", "onder": "onder", "boven": "deksel-binnen"}, (0.0, c / h))
        # het binnenkraagje (met de filters erin): staat iets binnen de wand en steekt k boven de snede uit
        kx0, kx1, kz0, kz1 = X0 + i, X1 - i, Z0 + i, Z1 - i
        F = {"kraag-voor": [(kx0, c, kz1), (kx1, c, kz1), (kx1, c + k, kz1), (kx0, c + k, kz1)], "kraag-achter": [(kx1, c, kz0), (kx0, c, kz0), (kx0, c + k, kz0), (kx1, c + k, kz0)],
             "kraag-rechts": [(kx1, c, kz1), (kx1, c, kz0), (kx1, c + k, kz0), (kx1, c + k, kz1)], "kraag-links": [(kx0, c, kz0), (kx0, c, kz1), (kx0, c + k, kz1), (kx0, c + k, kz0)],
             "kraag-boven": [(kx0, c + k, kz1), (kx1, c + k, kz1), (kx1, c + k, kz0), (kx0, c + k, kz0)]}
        for n, hk in F.items(): vlak(bm, uv, hk, n)
    object('doos', onderdeel, wortel)
    # deksel: draaipunt op het scharnier (achterste bovenrand van het onderste deel); de mesh eronder in de assen van dat punt
    sch = bpy.data.objects.new('deksel', None); sc.collection.objects.link(sch); sch.parent = wortel; sch.location = G(0, c, Z0)
    object('deksel-vorm', lambda bm, uv: kist(bm, uv, X0, X1, 0, h - c, 0, d, {"voor": "voor", "achter": "achter", "rechts": "rechts", "links": "links", "boven": "boven", "onder": "deksel-binnen"}, (c / h, 1.0)), sch)

# controle
bpy.context.view_layer.update()
pts = [o.matrix_world @ v.co for o in sc.objects if o.type == 'MESH' for v in o.data.vertices]
mx = [max(p[i] for p in pts) - min(p[i] for p in pts) for i in range(3)]
print('MAAT b %.1f x h %.1f x d %.1f mm, onderkant %.4f | driehoeken %d | %.0f px/m' % (mx[0] * 1000, mx[2] * 1000, mx[1] * 1000, min(p[2] for p in pts),
      sum(len(p.vertices) - 2 for o in sc.objects if o.type == 'MESH' for p in o.data.polygons), A['_px_per_m']))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=True, export_normals=True,
                          export_animations=False, export_extras=False, export_image_format='AUTO')
print('geschreven', OUT)
