# "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/uexpress/busje.py -- <uit.glb> <busje.png> [pc|tel]
# (bouwen: sh tools/uexpress/bouw.sh, stap 'busje'; textuur: busje_beschildering.py; indeling en maten: busje_atlas.py)
#
# Verhuurbusje 'U Location' van de U Express (ronde 6): één algemene hoge bestelwagen van de klasse 12-14 m³ (L2H2), geen nagebouwd merk,
# geen automerk of embleem; alleen de U Location-belettering. Assen: oorsprong midden tussen de wielen op de grond, +Z = neus (rijrichting),
# +X = linkerkant (bestuurder), y omhoog. Knopen: busje (wortel) · carrosserie · wiel-lv, wiel-rv, wiel-la, wiel-ra (losse wielen zoals bij
# autos/vito.glb; draaien om hun eigen X-as) · botsing (één doos, materiaal 'onzichtbaar').
#   pc : spiegels, bumpers met hoeken, wielen met 12 kanten, textuur 512
#   tel: zonder spiegels, wielen met 8 kanten, textuur 256 (KTX2-schaal 0,5)
import bpy, bmesh, math, sys, os
from mathutils import Vector
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
import busje_atlas as A
from busje_atlas import REGIO, RAND, kleur_px, uv_px

argv = sys.argv[sys.argv.index('--') + 1:]
UIT, ATLASPNG = argv[0], argv[1]; TEL = len(argv) > 2 and argv[2] == 'tel'
_bron = open(os.path.join(HIER, '..', 'dam', 'dam.py'), encoding='utf8').read()     # gedeelde vormfuncties (Net, doos, balk ...)
exec(_bron[_bron.index('# ---------------------------------------------------------------- Blender'):_bron.index('def leuning(')])
M_BUS = M_DAM; M_BUS.name = 'busje'; M_BUS.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.45

wortel = bpy.data.objects.new('busje', None); bpy.context.scene.collection.objects.link(wortel)
N = Net(); B = Net()
hx = A.BREED / 2; ZA, ZV = -A.LENGTE / 2, A.LENGTE / 2; HO = A.ONDER; H = A.HOOG

# zijprofiel (z, y), neus +Z, met de uitsparingen van de wielkasten; per rand: regio
def kast(az):                       # wielkast: halve achthoek boven de as
    r = A.WIEL_R + 0.10; n = 4 if TEL else 6
    return [(az + r * math.cos(math.pi * k / n), max(HO, 0.36 + r * math.sin(math.pi * k / n))) for k in range(n, -1, -1)]   # van achter naar voor
onder = [(ZA, HO)] + kast(A.AS_Z[1]) + kast(A.AS_Z[0]) + [(ZV, HO)]
boven = [(ZV, 1.00, 'voor'), (2.42, 1.18, 'kleur:wit'), (1.35, 2.05, 'ruit'), (0.95, H, 'kleur:wit'), (ZA, H, 'kleur:wit'), (ZA, HO, 'achter')]
P = [(z, y) for z, y in onder] + [(z, y) for z, y, _ in boven]
reg = ['kleur:donker'] * (len(onder) - 1) + ['voor'] + [r for _, _, r in boven[1:]]   # rand i loopt van P[i] naar P[i+1]
reg[len(onder) - 1] = 'voor'
for i, (a, b) in enumerate(zip(P, P[1:] + P[:1])):
    if abs(a[0] - b[0]) < 1e-6 and abs(a[1] - b[1]) < 1e-6: continue
    dz, dy = b[0] - a[0], b[1] - a[1]                    # omtrek tegen de klok in (z, y): buiten = (dy, -dz) in (z, y)
    N.vlak([(-hx, a[1], a[0]), (hx, a[1], a[0]), (hx, b[1], b[0]), (-hx, b[1], b[0])], reg[i], (0, -dz, dy))
N.vlak([(hx, y, z) for z, y in P], 'zij-links', (1, 0, 0)); N.vlak([(-hx, y, z) for z, y in P], 'zij-rechts', (-1, 0, 0))
# bumpers, spiegels, onderkant
doos(N, (-hx - 0.02, 0.30, ZV - 0.05), (hx + 0.02, 0.62, ZV + 0.12), {'zij': 'kleur:donker', 'boven': 'kleur:donker'}, afs=0.08)
doos(N, (-hx - 0.01, 0.32, ZA - 0.10), (hx + 0.01, 0.58, ZA + 0.05), {'zij': 'kleur:donker', 'boven': 'kleur:donker'}, afs=0.06)
N.vlak([(-hx, HO, ZA), (hx, HO, ZA), (hx, HO, ZV), (-hx, HO, ZV)], 'kleur:zwart', (0, -1, 0))
if not TEL:
    for s in (-1, 1):
        balk(N, (s * hx, 1.55, 1.75), (s * (hx + 0.16), 1.62, 1.72), 0.04, 'kleur:donker')
        doos(N, (min(s * (hx + 0.10), s * (hx + 0.30)), 1.38, 1.62), (max(s * (hx + 0.10), s * (hx + 0.30)), 1.78, 1.74), 'kleur:donker', onder=True)
car = N.object('carrosserie', (0, 0, 0), wortel, M_BUS)

# wielen: losse knopen (oorsprong op de as), cilinder langs X met band (loopvlak) en velg (zijkant)
def wiel(naam, x, z):
    W = Net(); r = A.WIEL_R; b = A.WIEL_B; n = 8 if TEL else 12; x0, x1 = x - b / 2, x + b / 2
    ring = [(r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n)) for k in range(n)]
    for k in range(n):
        (za, ya), (zb, yb) = ring[k], ring[(k + 1) % n]
        W.vlak([(x0, r + ya, z + za), (x1, r + ya, z + za), (x1, r + yb, z + zb), (x0, r + yb, z + zb)], 'kleur:band', (0, ya + yb, za + zb))
    buiten = x1 if x > 0 else x0
    W.vlak([(buiten, r + ya, z + za) for za, ya in ring], 'wiel', (1 if x > 0 else -1, 0, 0))      # velg: het hele vak over de schijf
    o = W.object(naam, (x, r, z), wortel, M_BUS); o.location = G(x, r, z); return o   # Net.object zet een kind op 0: hier op de as
for naam, x, z in (('wiel-lv', A.SPOOR_X, A.AS_Z[0]), ('wiel-rv', -A.SPOOR_X, A.AS_Z[0]), ('wiel-la', A.SPOOR_X, A.AS_Z[1]), ('wiel-ra', -A.SPOOR_X, A.AS_Z[1])):
    wiel(naam, x, z)
doos(B, (-hx, 0, ZA - 0.1), (hx, H, ZV + 0.12), 'kleur:wit', onder=True); B.object('botsing', (0, 0, 0), wortel, M_ONZ)
tri = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH' and o.name != 'botsing')
print(f"MAAT busje {'tel' if TEL else 'pc'}: driehoeken {tri}, objecten {[o.name for o in bpy.data.objects if o.type == 'MESH']}")
bpy.ops.export_scene.gltf(filepath=UIT, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=True, export_normals=True,
                          export_animations=False, export_extras=False)
print('geschreven', UIT)
