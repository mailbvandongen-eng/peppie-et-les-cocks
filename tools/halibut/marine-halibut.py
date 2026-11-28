# blender -b -P tools/halibut/marine-halibut.py -- <dicht|open> <uit.glb>
# Dynamite Baits "Marine Halibut Hi-Attract Liquid Attractant": de halibut-vloeistof die je over (en in) je pellets giet.
# Bron: productfoto van Angling Direct (anglingdirect.co.uk/dynamite-baits-marine-halibut-liquid-attractant,
# dy282-marine_halibut-liquid_attractant-6x300ml_copy.jpg, 650 x 650, recht van voren). Doorschijnende oranje knijpfles
# (de oranje kleur is de vloeistof), ronde schouder, wit schroefdopje met lange spuittuit voor PVA-zakjes, rondom etiket.
# Maten: de winkel noemt 250 ml (de foto 300 ml); er staan geen afmetingen bij. Daarom geschaald op de inhoud: het profiel uit de
# foto (omtrek per pixelrij) omgewenteld geeft 320 ml tot de hals (300 ml + kopruimte) bij 0,34 mm/px:
# fles 5,2 cm doorsnee, 21,1 cm hoog met dop; etiket 11,9 cm hoog. Sketchfab had geen fles met deze vorm (alleen ketchupflessen).
# Etiket: tools/halibut/etiket.jpg, uit de productfoto geknipt en uitgerold (tools/halibut/textuur.py).
#   dicht : fles met dop erop.
#   open  : dop eraf (ligt naast de fles, +x), schroefdraad en hals zichtbaar, vloeistof in de hals, een olieachtige druppel
#           die langs de schouder naar beneden is gelopen.
# Assen: spel-assen (x rechts, y omhoog, z naar voren) -> Blender (x, -z, y). Etiket naar +z, bodem op y = 0, midden op x = z = 0.
import bpy, bmesh, sys, os, math
from mathutils import Vector

ARGS = sys.argv[sys.argv.index('--') + 1:]
MODUS, OUT = ARGS[0], ARGS[1]
HIER = os.path.dirname(os.path.abspath(__file__))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.curves):
    for d in list(coll): coll.remove(d)
sc = bpy.context.scene
def P(x, y, z): return Vector((x, -z, y))

S = 0.00034                                   # meter per foto-pixel
YB = 634                                      # foto-rij van de bodem
def py(y): return (YB - y) * S                # foto-rij -> hoogte in m
def pr(r): return r * S                       # foto-halve-breedte -> straal in m
N = 56                                        # segmenten rondom

def lin(c): return tuple(((x / 255) / 12.92) if x / 255 <= 0.04045 else ((x / 255 + 0.055) / 1.055) ** 2.4 for x in c)
def mat(naam, kleur, rough, beeld=None, metal=0.0, alpha=None):
    m = bpy.data.materials.new(naam); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*kleur, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if beeld:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = beeld; nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    return m
FLES = mat('fles-oranje', lin((236, 118, 8)), 0.22)              # gemeten op de foto in de schaduwkant: (237,117,4)
DOP = mat('dop-wit', lin((236, 232, 224)), 0.38)
ETIKET = mat('etiket', (1, 1, 1), 0.5, bpy.data.images.load(os.path.join(HIER, 'etiket.jpg')))
OLIE = mat('halibut-vloeistof', lin((150, 66, 10)), 0.04)         # donker oranjebruin, spiegelglad (olieachtig)

wortel = bpy.data.objects.new('marine-halibut', None); sc.collection.objects.link(wortel)
def obj(naam, bm, m):
    me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o)
    me.materials.append(m); o.parent = wortel
    for p in me.polygons: p.use_smooth = True
    return o

def draai(naam, prof, m, uvv=None, dicht_onder=False, dicht_boven=False, n=N, rmod=None, x0=0.0, z0=0.0, nauw=None):
    """Omwenteling van prof = [(straal, hoogte), ...] (van onder naar boven). uvv: (y_onder, y_boven) -> uv van het etiket.
    rmod(theta, y) -> extra straal (schroefdraad). Naad aan de achterkant (theta = pi), etiket u = 0.5 voorop (+z)."""
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UV'); ringen = []
    for (r, y) in prof:
        ring = []
        for i in range(n + 1):                                   # n + 1: naad dubbel voor de uv
            th = -math.pi + 2 * math.pi * i / n
            rr = r + (rmod(th, y) if rmod else 0)
            ring.append(bm.verts.new(P(x0 + rr * math.sin(th), y, z0 + rr * math.cos(th))))
        ringen.append(ring)
    for j in range(len(prof) - 1):
        for i in range(n):
            f = bm.faces.new((ringen[j][i], ringen[j][i + 1], ringen[j + 1][i + 1], ringen[j + 1][i]))
            for l in f.loops:
                k = ringen[j].index(l.vert) if l.vert in ringen[j] else ringen[j + 1].index(l.vert)
                jj = j if l.vert in ringen[j] else j + 1
                v = (prof[jj][1] - uvv[0]) / (uvv[1] - uvv[0]) if uvv else jj / (len(prof) - 1)
                l[uv].uv = (k / n, v)
    for zijde, doe in ((0, dicht_onder), (-1, dicht_boven)):
        if doe:
            ring = ringen[zijde][:n]; c = bm.verts.new(P(x0, prof[zijde][1], z0))
            for i in range(n):
                a, b = ring[i], ring[(i + 1) % n]
                f = bm.faces.new((c, b, a) if zijde == 0 else (c, a, b))
                for l in f.loops: l[uv].uv = (0.5, 0.02)
    return obj(naam, bm, m)

# ---------- fles: profiel uit de foto (halve breedte per rij) ----------
FLESPROF = [(0, 627.5), (14, 627.6), (26, 628.6), (34, 630.8), (39, 632), (50, 633.6), (60, 634), (66, 632.0), (70.5, 626.5),
            (73.2, 621), (74.5, 617), (75.6, 612), (76, 606)]
for y in range(590, 222, -16): FLESPROF.append((76, y))
FLESPROF += [(76, 218), (75.3, 212), (73.6, 206), (71.5, 200), (68.5, 194), (65, 188), (60, 182), (54, 176), (46.5, 170),
             (40, 164), (33, 159.5), (27.5, 157.5), (25.5, 156)]        # schouder tot de hals
HALS = [(25.5, 156), (25.5, 150), (24.8, 146)]                            # hals onder/naast de dop
DRAAD = [(24.8, 146)] + [(24.8, y) for y in range(144, 112, -2)] + [(24.0, 112), (22.5, 110.5), (19.5, 110.5)]   # schroefdraad
for i, (r, y) in enumerate(FLESPROF): FLESPROF[i] = (pr(r), py(y))
fles_prof = FLESPROF
draai('fles', fles_prof, FLES, dicht_onder=True)
# etiket: iets dikker dan de fles (0,15 mm), van foto-rij 586 tot 236, met een smalle omgevouwen rand
LO, HI = py(586), py(236); ER = pr(76) + 0.00015
draai('etiket', [(ER - 0.0002, LO - 0.0001), (ER, LO + 0.0002)] + [(ER, LO + (HI - LO) * k / 24) for k in range(1, 24)] +
      [(ER, HI - 0.0002), (ER - 0.0002, HI + 0.0001)], ETIKET, uvv=(LO, HI))

def draad(th, y):                                                          # schroefdraad: spoed 3 mm, 2 gangen
    t = (y / 0.0034 - th / (2 * math.pi)) % 1.0
    return 0.0008 * max(0.0, 1 - abs(t - 0.5) * 4) if py(144) > y > py(114) else 0.0

# ---------- dop: kraag (schroefdop) + kegelvormige spuittuit met ring halverwege ----------
DOPPROF = [(29.5, 157.5), (31.6, 156.5), (31.8, 152)] + [(31.8, y) for y in range(148, 108, -8)] + [(31.6, 106.5), (30.5, 104.5),
          (26, 102.5), (22, 100), (20.8, 97), (19.8, 88), (19.0, 78), (18.2, 68), (17.6, 60), (18.2, 57.5), (17.6, 55), (16.6, 50),
          (15.4, 42), (14.0, 34), (12.8, 27), (11.8, 21), (10.8, 17.5), (8.8, 15.2), (5.5, 14.2), (0, 14)]
DOPPROF = [(pr(r), py(y)) for r, y in DOPPROF]
if MODUS == 'dicht':
    draai('hals', [(pr(r), py(y)) for r, y in HALS], FLES)
    draai('dop', DOPPROF + [], DOP, dicht_onder=True)
else:
    # hals met schroefdraad en de opening; vloeistof staat tot vlak onder de rand
    hp = [(pr(r), py(y)) for r, y in HALS + DRAAD[1:]]
    draai('hals', hp, FLES, rmod=draad)
    draai('hals-binnen', [(pr(19.5), py(110.5)), (pr(17.0), py(111.5)), (pr(16.5), py(114)), (pr(16.5), py(118)), (pr(17.5), py(140))], FLES)
    draai('vloeistof', [(pr(16.6), py(117)), (0.0, py(117))], OLIE)
    # dop ligt op zijn kant naast de fles (+x), tuit naar achteren (-z): zelfde mesh, gedraaid
    dop = draai('dop', DOPPROF, DOP, dicht_onder=True)
    LK = py(104.5) - py(157.5)                                             # kraag-lengte: bovenrand van de kraag ligt op de grond
    KANTEL = (pr(31.8) - pr(10.8)) / (py(17.5) - py(104.5))            # dop helt over naar de dunne tuit
    for v in dop.data.vertices:                                            # rond de kraagas kantelen: (x, y, z) -> liggend
        g = Vector((v.co.x, v.co.z, -v.co.y))                              # Blender -> spel
        gy = g.y - py(157.5)
        g2 = Vector((0.062 + g.x, pr(31.8) + g.z - (gy - LK) * KANTEL, -0.01 - gy))   # as langs -z, kraag en tuitpunt raken de grond
        v.co = P(g2.x, g2.y, g2.z)
    dop.data.update()
    # olieachtige druppel: vanaf de rand van de hals langs de schouder naar beneden, eindigt in een traan op het etiket
    th = math.radians(28); pad = []
    for y in [110.5, 112, 120, 132, 146, 154, 158, 162, 166, 171, 176, 182, 188, 196, 206, 218, 230, 240, 248]:
        # straal van het oppervlak op deze hoogte (fles- of halsprofiel) + 0,4 mm
        h = py(y); rr = None
        for (a0, b0), (a1, b1) in zip(fles_prof + hp, (fles_prof + hp)[1:]):
            if min(b0, b1) <= h <= max(b0, b1) and b1 != b0:
                rr = a0 + (a1 - a0) * (h - b0) / (b1 - b0)
        if y < 156: rr = pr(25.4)
        if 236 <= y: rr = ER
        pad.append((rr + 0.0004, h))
    cu = bpy.data.curves.new('druppel', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1.0; cu.bevel_resolution = 3
    sp = cu.splines.new('POLY'); sp.points.add(len(pad) - 1)
    for k, (rr, h) in enumerate(pad):
        p = P(rr * math.sin(th), h, rr * math.cos(th)); sp.points[k].co = (p.x, p.y, p.z, 1)
        f = k / (len(pad) - 1)
        sp.points[k].radius = 0.0007 * (1 - 0.4 * math.sin(f * math.pi)) if f < 0.9 else 0.0009
    sp.use_endpoint_u = True
    co = bpy.data.objects.new('druppel', cu); sc.collection.objects.link(co)
    bpy.context.view_layer.objects.active = co; co.select_set(True)
    bpy.ops.object.convert(target='MESH'); co = bpy.context.active_object
    co.data.materials.clear(); co.data.materials.append(OLIE); co.parent = wortel
    # druppel-einde: traan (bol) onderaan
    rr, h = pad[-1]
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.0013, location=P(rr * math.sin(th) + 0.0006 * math.sin(th), h - 0.0012, (rr + 0.0006) * math.cos(th)))
    tr = bpy.context.active_object; tr.name = 'traan'; tr.scale = (1, 0.75, 1.35); tr.data.materials.append(OLIE); tr.parent = wortel
    for p in tr.data.polygons: p.use_smooth = True

for o in sc.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_image_format='JPEG', export_jpeg_quality=90)
print('klaar', OUT)
