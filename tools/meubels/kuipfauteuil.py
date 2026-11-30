# blender -b -P tools/meubels/kuipfauteuil.py -- <uit.glb> [kleur #rrggbb]
# De groene kunststof kuipfauteuils bij het zwembad (voorbeeld/zwembad.JPEG): een lage, brede fauteuil uit één stuk
# rotatiegegoten kunststof (hol, dikke wanden), vier platte poten met een recht afgesneden eind.
# MERK EN MODEL ONBEKEND. De advertentie van de eigenaar (leboncoin 3210261537) gaf 403 voor niet-browsers (30-11 en opnieuw 1-12);
# daar is niet omheen gewerkt. 1-12 ook afgevallen: Pineapple RYNO (kuip op een voet, geen vier poten). Afgevallen na vergelijken met de foto: Qui est Paul? Translation en Sliced (dichte zijwanden), IKEA SKARPÖ (dunne
# schaal, spitse poten), IKEA PS VÅGÖ (geen armen), Link Factories Boon's (één voet). Dit model is daarom gebouwd naar de
# eigen foto; de maten zijn in de foto gemeten en dus ± 6 cm.
# Maten uit de foto:
#   schaal: de terrastegels zijn 50 × 50 cm aangenomen; dat klopt met de man links op de foto (1,80 m geeft dezelfde camerahoogte
#   van ± 2,6 m boven het terras). Bij de omgevallen stoel is dat 117 pixels per meter.
#   omgevallen stoel (ligt op zijn kop op de schuine bovenrand): 70 cm hoog, rugvlak en zijvlak elk ± 80 cm lang; achterpoten ± 34 cm,
#     de rechte U-uitsparing in de rug tot 34–36 cm onder de bovenrand; de onderkant van de zitting bij de voorpoten ± 21 cm.
#   stoel links vooraan (van voren): rand van arm en rug ± 5,5 cm dik en vlak, bijna rechthoekige kuip, dikke rol aan de voorrand
#     van de zitting (± 37 cm hoog), de armen lopen schuin af van de rugtop naar de voorrand.
#   Bobs foto (origin/main tools/basis/foto/stalen-bootje-steiger.jpg, van voren-opzij): de zitting loopt tussen de armen door naar voren
#     en rolt daar rond over de voorkant naar beneden; er staat vóór op de zitting geen rand.
#   stoel op het gazon (van opzij): rechte schuine bovenlijn van rug (70 cm) naar voorkant (± 39 cm), trapeziumvormige uitsparing
#     tussen een brede achterpoot (± 18 cm) en een smallere voorpoot (± 13 cm); verhouding lang : hoog = 1,19.
# Kleur (1-12, opnieuw gemeten): KLEUR hieronder. Pauls foto, gedeeld door het witte paaltje van de rol (wit = 0,85): mediaan #5F8B8C,
#   belicht #6C999A (de stoelen staan naast het blauwe bad en de foto is koel); Bobs foto (avondlicht, onbewerkt): mediaan #698E7B,
#   belicht #8DBFAA, schaduw #558172. Eerst stond hier #5E8987 (alleen Pauls foto): in het spel, onder de blauwe hemel, werd dat blauw
#   (Paul, 1-12: "blauw"). In het spel kleurt de hemel elke kleur blauwer: #6A9C8E (tint 163°) kwam in beeld uit op #477A79 (tint 179°,
#   groen : blauw lineair 1,02, net als Pauls koele foto). Bobs foto heeft 148° (1,37). Doel in beeld: het midden, ± 1,2 en ± 165°;
#   daarom #6A9C84 (tint 151°). Gemeten in het spel, zie tools/lokaal/wijzigingen-spelcode.md.
# Opbouw: een taps blok met ronde hoeken (de buitenkant), de schuine bovenrand eraf gesneden, de kuip eruit gehaald, van onderen
#   een kruisvormige uitsparing zodat de vier hoekpoten overblijven; daarna alle randen afgerond (gegoten kunststof heeft geen
#   scherpe randen). De onderkant van de zitting is dicht, zoals bij een holle gegoten stoel: hij klopt ook als hij omgevallen ligt.
#   Zitting (1-12, Paul: "er zit een rand op waardoor er water in zou kunnen blijven staan"): geen bak meer. De kuip loopt vóór open
#   door, de zitting zakt 2° naar voren (achter 38,5 cm, voorrand 36,5 cm) en rolt over de voorrand naar beneden (afgeschuind en daarna
#   afgerond, ± 5 cm). Regen loopt zo over de voorrand weg; armen en rug lopen ook overal schuin af.
# Nodes: 'stoel' (mesh), 'zit' (leeg: de plek van het heupbot van wie erin zit; +Y omhoog, +Z = kijkrichting),
#   'botsing' (onzichtbare botsvorm: de plattegrond als prisma, materiaal 'onzichtbaar', regel R5/R15).
# Assen: spel-assen (x rechts, y omhoog, z naar voren = de open kant) -> Blender (x, -z, y). Grond op y = 0, midden x = z = 0.
import bpy, bmesh, sys, math, os
import numpy as np

ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT = ARGS[0]
KLEUR = ARGS[1] if len(ARGS) > 1 else os.environ.get('STOEL_KLEUR', '#6A9C84')
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for coll in (bpy.data.meshes, bpy.data.materials):
    for d in list(coll): coll.remove(d)
sc = bpy.context.scene

# ---------- maten (m, spel-assen) ----------
HOOG = 0.70                      # rugtop
BX0, BX1 = 0.360, 0.390          # halve breedte van de buitenkant op de grond en op 70 cm (de wanden wijken iets uit)
ZA0, ZA1 = -0.350, -0.400        # achterkant op de grond en bovenaan (de rug helt achterover)
ZV0, ZV1 = 0.385, 0.400          # voorkant op de grond en bovenaan
R_BUITEN = 0.075                 # ronding van de staande hoeken
RAND_A, RAND_V = 0.640, 0.400    # hoogte van de armrand achter en voor (rechte schuine lijn), met een lichte doorzakking:
RAND_ZAK = 0.008
SCHOUDER_X0, SCHOUDER_X1 = 0.270, 0.385   # de rug steekt tussen de armen 6 cm boven de armrand uit (tot HOOG), met ronde schouders
WAND = 0.055                     # dikte van de rand van arm en rug
ZIT_V, ZIT_A = 0.365, 0.385      # zitvlak vóór (bij ZV0) en achter (bij KUIP_A): 2° naar voren, zodat regen over de voorrand wegloopt (1-12)
ROL = 0.045                      # de voorrand van de zitting: zo ver schuin afgesneden (45°) en daarna rond, zoals de dikke rol op de foto
KUIP_A = -0.185                  # de binnenkant van de rug op de hoogte van het zitvlak (bovenaan: ZA1 + WAND): 25° achterover
ONDER_V, ONDER_A = 0.215, 0.335  # onderkant van de zitting/het schort bij de voorkant en bij de achterkant
POOT_X = 0.088                   # breedte van een poot (gezien van voren/achteren), bovenaan
POOT_ZV, POOT_ZA = 0.125, 0.165  # diepte van voor- en achterpoot (gezien van opzij), bovenaan
POOT_TAPS = 0.022                # zoveel smaller aan de voet
AFRONDING = 0.022               # 1-12: van 1,4 naar 2,2 cm; op de foto zijn rand, rol en poten zacht rond (rotatiegegoten)

def G(x, y, z): return (x, -z, y)          # spel -> Blender
def lerp(a, b, t): return a + (b - a) * t
def glad(e0, e1, x):
    t = min(1.0, max(0.0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t)
def rand_y(x, z):
    t = (z - ZA1) / (ZV1 - ZA1); y = lerp(RAND_A, RAND_V, t) - RAND_ZAK * math.sin(math.pi * min(1.0, max(0.0, t)))
    return y + (HOOG - RAND_A) * (1 - glad(SCHOUDER_X0, SCHOUDER_X1, abs(x))) * (1 - glad(-0.345, -0.250, z))
def onder_y(z): return lerp(ONDER_A, ONDER_V, (z - ZA1) / (ZV1 - ZA1))

def ronde_rechthoek(x0, x1, z0, z1, r, n=8):
    """lus (x, z) tegen de klok in, gezien van boven in spel-assen (x rechts, z naar je toe)"""
    P = []
    for cx, cz, a0 in ((x1 - r, z1 - r, 90), (x1 - r, z0 + r, 0), (x0 + r, z0 + r, -90), (x0 + r, z1 - r, -180)):
        for i in range(n + 1):
            a = math.radians(a0 - 90 * i / n); P.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    return [(p[0], p[1]) for p in P]

def loft(naam, lagen):
    """gesloten lichaam uit lagen [(y, lus (x, z))] met evenveel punten per lus"""
    bm = bmesh.new(); ringen = [[bm.verts.new(G(x, y, z)) for x, z in lus] for y, lus in lagen]; n = len(ringen[0])
    for a, b in zip(ringen, ringen[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(ringen[0][::-1]); bm.faces.new(ringen[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o); return o

def prisma(naam, profiel, x0, x1):
    """profiel [(z, y)] (gesloten veelhoek) uitgerekt van x0 tot x1"""
    bm = bmesh.new(); a = [bm.verts.new(G(x0, y, z)) for z, y in profiel]; b = [bm.verts.new(G(x1, y, z)) for z, y in profiel]; n = len(a)
    for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(a[::-1]); bm.faces.new(b); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o); return o

def blok(naam, hoeken):
    """zesvlak uit 8 hoeken: 4 onder (rond), 4 boven (zelfde volgorde)"""
    bm = bmesh.new(); v = [bm.verts.new(G(*p)) for p in hoeken]
    for f in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)): bm.faces.new([v[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o); return o

def snij(a, b, soort='DIFFERENCE'):
    bpy.context.view_layer.objects.active = a
    m = a.modifiers.new('b', 'BOOLEAN'); m.operation = soort; m.object = b; m.solver = 'EXACT'
    bpy.ops.object.modifier_apply(modifier='b'); bpy.data.objects.remove(b); print('SNIJ', a.name, soort, len(a.data.vertices))

# ---------- buitenkant: taps blok met ronde hoeken, iets hoger dan de rug ----------
T = 0.78 / HOOG
stoel = loft('stoel', [(0.0, ronde_rechthoek(-BX0, BX0, ZA0, ZV0, R_BUITEN)),
                       (0.78, ronde_rechthoek(-lerp(BX0, BX1, T), lerp(BX0, BX1, T), lerp(ZA0, ZA1, T), lerp(ZV0, ZV1, T), R_BUITEN))])
# ---------- de schuine bovenrand eraf ----------
def hoogteveld(naam, xs, zs, f, top=1.0):
    bm = bmesh.new(); o = [[bm.verts.new(G(x, f(x, z), z)) for z in zs] for x in xs]; b = [[bm.verts.new(G(x, top, z)) for z in zs] for x in xs]; nx, nz = len(xs), len(zs)
    for i in range(nx - 1):
        for j in range(nz - 1):
            bm.faces.new((o[i][j], o[i + 1][j], o[i + 1][j + 1], o[i][j + 1])); bm.faces.new((b[i][j], b[i][j + 1], b[i + 1][j + 1], b[i + 1][j]))
    for i in range(nx - 1): bm.faces.new((o[i][0], b[i][0], b[i + 1][0], o[i + 1][0])); bm.faces.new((o[i][-1], o[i + 1][-1], b[i + 1][-1], b[i][-1]))
    for j in range(nz - 1): bm.faces.new((o[0][j], o[0][j + 1], b[0][j + 1], b[0][j])); bm.faces.new((o[-1][j], b[-1][j], b[-1][j + 1], o[-1][j + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(naam, me); sc.collection.objects.link(ob); return ob
sx = list(np.linspace(SCHOUDER_X0, SCHOUDER_X1, 8)); xs = [-0.6] + [-x for x in sx[::-1]] + [0.0] + sx + [0.6]
zs = [-0.6] + list(np.linspace(-0.345, -0.250, 7)) + list(np.linspace(-0.250, ZV1, 8)[1:]) + [0.6]
snij(stoel, hoogteveld('boven', xs, zs, rand_y))
# ---------- de kuip eruit ----------
kx0, kx1 = BX0 + (BX1 - BX0) * ZIT_A / HOOG - WAND - 0.030, lerp(BX0, BX1, T) - WAND     # onderin iets nauwer (dikkere wand)
def zit_y(z): return ZIT_A + (ZIT_V - ZIT_A) * (z - KUIP_A) / (ZV0 - KUIP_A)     # hoogte van het zitvlak
KUIP_H = 0.78 - ZIT_A
# de kuip loopt vóór open door (tot voorbij de voorkant): geen voorwand, dus geen bak waarin water blijft staan (1-12)
kuip = loft('kuip', [(0.0, ronde_rechthoek(-kx0, kx0, KUIP_A, 0.60, 0.06)),
                     (KUIP_H, ronde_rechthoek(-kx1, kx1, lerp(KUIP_A, ZA1 + WAND, KUIP_H / (HOOG - ZIT_A)), 0.60, 0.06))])
for v in kuip.data.vertices:      # het zitvlak loopt af naar voren: de kuip scheef zetten
    z = -v.co.y; v.co.z += zit_y(z)
snij(stoel, kuip)
# de voorrand van de zitting: 45° schuin eraf tussen de armen (zijkanten recht op x = ±kx0, waar de binnenkant van de armen het zitvlak
# raakt; in het vlak van de armwand gaf de snede een gat), daarna rondt de afronding hieronder hem af tot een dikke rol
za_ = ZV0 + (ZV1 - ZV0) * zit_y(ZV0) / HOOG - ROL; ya_ = zit_y(za_); zc_, yc_ = za_ + ROL + 0.06, ya_ - ROL - 0.06
snij(stoel, prisma('voorrand', [(za_, ya_), (zc_, yc_), (zc_, ya_ + 0.05), (za_, ya_ + 0.05)], -kx0, kx0))
# ---------- van onderen: kruisvormige uitsparing, de vier hoekpoten blijven staan ----------
def onderblok(naam, x0b, x1b, x0t, x1t, z0b, z1b, z0t, z1t):
    return blok(naam, [(x0b, -0.1, z0b), (x1b, -0.1, z0b), (x1b, -0.1, z1b), (x0b, -0.1, z1b),
                       (x0t, onder_y(z0t), z0t), (x1t, onder_y(z0t), z0t), (x1t, onder_y(z1t), z1t), (x0t, onder_y(z1t), z1t)])
xi = BX0 + (BX1 - BX0) * 0.3 - POOT_X          # binnenkant van de poten (bovenaan)
tussen_x = onderblok('tussen_x', -xi - POOT_TAPS, xi + POOT_TAPS, -xi, xi, -0.7, 0.7, -0.7, 0.7)
za, zv = ZA0 + POOT_ZA - 0.012, ZV0 - POOT_ZV
tussen_z = onderblok('tussen_z', -0.7, 0.7, -0.7, 0.7, za - POOT_TAPS, zv + POOT_TAPS, za, zv)
snij(stoel, tussen_x); snij(stoel, tussen_z)

# ---------- afronden ----------
bpy.context.view_layer.objects.active = stoel; stoel.select_set(True)
bm = bmesh.new(); bm.from_mesh(stoel.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0004)
bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(0.5), verts=bm.verts, edges=bm.edges); bm.to_mesh(stoel.data); bm.free()
md = stoel.modifiers.new('rond', 'BEVEL'); md.width = AFRONDING; md.segments = 4; md.limit_method = 'ANGLE'; md.angle_limit = math.radians(28)
md.use_clamp_overlap = True; md.harden_normals = False; md.miter_outer = 'MITER_ARC'
bpy.ops.object.modifier_apply(modifier='rond')
bm = bmesh.new(); bm.from_mesh(stoel.data); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
for f in bm.faces: f.smooth = True
bm.to_mesh(stoel.data); bm.free()
md = stoel.modifiers.new('normalen', 'WEIGHTED_NORMAL'); md.keep_sharp = False; md.weight = 80
bpy.ops.object.modifier_apply(modifier='normalen')
me = stoel.data; print('PUNTEN', len(me.vertices), 'VLAKKEN', len(me.polygons))

def mat(naam, rgb, ruw, alfa=1.0):
    m = bpy.data.materials.new(naam); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = ruw; b.inputs['Metallic'].default_value = 0
    return m
def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
me.materials.clear(); me.materials.append(mat('kunststof-zeegroen', lin(KLEUR), 0.6))

root = bpy.data.objects.new('kuipfauteuil', None); sc.collection.objects.link(root); stoel.parent = root

# ---------- zit: waar het heupbot (DEF-hips) van een zittend personage komt ----------
# De zitbeweging van het spel: het heupbot zit 8,4 cm boven de onderkant van de billen en ± 11 cm voor de achterkant van het lijf;
# de rug leunt achterover tegen de schuine binnenkant van de rug.
# 1-12, gemeten in het spel (zitten.js zet de heup nu op deze knoop): de zitting is diep (57 cm, een loungestoel) en de knie van de
# zitbeweging zit ± 45 cm voor de heup. Met de heup 13,5 cm voor de rug kwamen de kuiten door de ronde voorrand (81 lijfpunten in de
# stoel; 9,5 cm: 111). Daarom zit hij iets naar voren, zoals je op een diepe stoel met je knieën net over de rand zit.
ZIT_Z = float(os.environ.get('ZIT_Z', KUIP_A + 0.20))
ZIT_Y = float(os.environ.get('ZIT_Y', zit_y(ZIT_Z) + 0.090))     # 8,4 cm gaf de dijen 1 cm in de zitting
zit = bpy.data.objects.new('zit', None); zit.empty_display_size = 0.05; sc.collection.objects.link(zit); zit.parent = root
zit.location = G(0, ZIT_Y, ZIT_Z)

# ---------- botsing: de plattegrond als prisma (regel R15), onzichtbaar (R5) ----------
co = np.array([v.co[:] for v in me.vertices]); pl = []
for i in range(24):
    a = 2 * math.pi * i / 24; r = np.array((math.cos(a), math.sin(a))); k = int(np.argmax(co[:, :2] @ r)); pl.append((co[k, 0], co[k, 1]))
uniek = [p for i, p in enumerate(pl) if math.dist(p, pl[i - 1]) > 0.02]
bb = bmesh.new(); top_h = float(co[:, 2].max()); nb = len(uniek)
onder = [bb.verts.new((x, y, 0)) for x, y in uniek]; boven = [bb.verts.new((x, y, top_h)) for x, y in uniek]
for i in range(nb): bb.faces.new((onder[i], onder[(i + 1) % nb], boven[(i + 1) % nb], boven[i]))
bb.faces.new(onder[::-1]); bb.faces.new(boven); bmesh.ops.recalc_face_normals(bb, faces=bb.faces)
bme = bpy.data.meshes.new('botsing'); bb.to_mesh(bme); bb.free(); bme.materials.append(mat('onzichtbaar', (1, 0, 1), 1.0))
bots = bpy.data.objects.new('botsing', bme); sc.collection.objects.link(bots); bots.parent = root

# ---------- controle: maten ----------
mn, mx = co.min(0), co.max(0)
print('MAAT breed %.1f diep %.1f hoog %.1f cm | onderkant %.4f | midden x %.3f z %.3f | zit y %.3f z %.3f | driehoeken %d | botsing %d punten' % (
    (mx[0] - mn[0]) * 100, (mx[1] - mn[1]) * 100, (mx[2] - mn[2]) * 100, mn[2], (mx[0] + mn[0]) / 2, -(mx[1] + mn[1]) / 2, ZIT_Y, ZIT_Z,
    len(me.polygons), nb))
bm = bmesh.new(); bm.from_mesh(me); print('DICHT', all(e.is_manifold for e in bm.edges), 'volume %.1f liter' % (bm.calc_volume() * 1000)); bm.free()
# ---------- controle: blijft er regenwater staan? (1-12) ----------
# Hoogteveld van boven (om de cm een straal omlaag); een plek waar geen buur lager ligt, is een kuil waar water blijft staan.
# De oude zitting (bak met een rand van 4,6 cm vóór) gaf hier ± 3000 kuilen; nu moet het 0 zijn.
import mathutils
from mathutils.bvhtree import BVHTree
boom = BVHTree.FromObject(stoel, bpy.context.evaluated_depsgraph_get()); S_ = 0.01
xs_, zs_ = np.arange(-0.42, 0.4201, S_), np.arange(-0.45, 0.4501, S_); Hk = np.full((len(xs_), len(zs_)), -1.0)
for i, x in enumerate(xs_):
    for j, z in enumerate(zs_):
        hit = boom.ray_cast(mathutils.Vector(G(x, 2.0, z)), mathutils.Vector((0, 0, -1)))
        if hit[0] is not None: Hk[i, j] = hit[0].z
kuilen = [(i, j) for i in range(1, len(xs_) - 1) for j in range(1, len(zs_) - 1)
          if Hk[i, j] > 0.05 and min(Hk[a, b] for a in (i - 1, i, i + 1) for b in (j - 1, j, j + 1) if (a, b) != (i, j)) >= Hk[i, j] - 0.0002]
print('KUILEN', len(kuilen), '(plekken waar water blijft staan; moet 0 zijn)')
if os.environ.get('STOEL_DUMP'):      # controle: punten en driehoeken (spel-assen) voor een silhouet naast de foto's
    me.calc_loop_triangles(); import json
    json.dump({'v': [[round(c, 4) for c in (p.co.x, p.co.z, -p.co.y)] for p in me.vertices], 't': [list(t.vertices) for t in me.loop_triangles]}, open(os.environ['STOEL_DUMP'], 'w'))
if os.environ.get('STOEL_BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['STOEL_BLEND'])
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=False,
                          export_animations=False, export_extras=False)
print('geschreven', OUT)
