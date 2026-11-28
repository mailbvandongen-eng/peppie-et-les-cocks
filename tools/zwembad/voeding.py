# blender -b -P tools/zwembad/voeding.py -- <uit.glb>
# Voeding (Maytronics PS IoT 120 W, bij de Dolphin S300i) op de bijgeleverde caddy (trolley), zoals hij op de rand van het
# bad staat terwijl de robot in het water werkt.
# Voeding: lichtgrijze kast met draaggreep-gat bovenin, voorop de sticker "always connected", het golf-logo en de aan-knop;
# links de zwarte aansluiting van de drijvende kabel, rechts het zwarte netsnoer. Verpakking 233 x 93 x 206 mm
# (maytronics.com, 99956086-ASSV10) -> kast 22 x 18,4 x 8,5 cm; verhouding en greepgat gemeten op de productfoto
# (toppy.nl 7753, 758_1200_7753_01.jpg), die foto is ook de textuur van de voorkant (tools/zwembad/voeding-voor.jpg).
# Caddy: uit de caddy-foto's van toppy.nl (900_545/604/614_7753) geschat met de robot (44,3 cm) als maat: ~105 cm hoog,
# donkergrijze voet met twee wielen (Ø 19 cm) en een uitstekende plaat waar de robot op staat, aluminium mast,
# D-vormige greep bovenaan, kabelhaak, beugel voor de voeding.
# Voor (+z) = kant van de voeding en de wielen. Bodem op y = 0, midden op x = z = 0.
# Leeg punt "kabel-uit": waar de drijvende kabel in de voeding steekt (de stekkerpunt van de kabel, kabel_24, hoort daar);
# de kabel gaat er naar -x (links, gezien van voren) uit.
import bpy, sys, os, math
import numpy as np
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gemeen import *

UIT = sys.argv[sys.argv.index('--') + 1:][0]
leeg()
GRIJS = mat('caddy-grijs', '#474c55', 0.45)
DONKER = mat('caddy-donker', '#33373f', 0.4)
ALU = mat('alu', '#b9bcc0', 0.35, metaal=0.6)
WIT = mat('voeding-wit', '#dcdfe1', 0.35)
FOTO = mat('voeding-voor', '#ffffff', 0.35, beeld='voeding-voor.jpg')
ZWART = mat('zwart', '#151618', 0.5)
BAND = mat('band', '#1d1e21', 0.8)
NAAF = mat('naaf', '#5a5f68', 0.4)
alle = []
def bewaar(o): alle.append(o); return o

# ---------- voet ----------
def blok(naam, x0, x1, y0, y1, z0, z1, m, r=0.012, n=6):
    """afgerond blok via loft langs z."""
    hw = (x1 - x0) / 2; xc = (x0 + x1) / 2; rr = min(r, (z1 - z0) / 2 - 1e-4)
    st = sorted(kop(z1, 1, rr, hw, y0, y1, 3) + kop(z0, -1, rr, hw, y0, y1, 3), key=lambda s: s[0])
    return bewaar(loft(naam, st, m, n=n, M=32, vervorm=lambda x, y, z: [x + xc, y, z]))

# loopvlak waar de robot op rust: twee sleden met omhooggebogen achtereinde + dwarsbalken
for s in (-1, 1):
    pad = catmull([(s * 0.15, 0.035, 0.16), (s * 0.15, 0.03, -0.10), (s * 0.15, 0.03, -0.30), (s * 0.15, 0.05, -0.40), (s * 0.15, 0.09, -0.43)], 8)
    bewaar(veeg(f'slede{s:+d}', pad, (s * 0.15, 0.5, -0.1), 0.06, 0.03, GRIJS, n=4, M=20))
blok('dwarsbalk-voor', -0.17, 0.17, 0.02, 0.06, 0.02, 0.10, GRIJS)
blok('dwarsbalk-achter', -0.17, 0.17, 0.02, 0.05, -0.33, -0.27, GRIJS)
blok('robotplaat', -0.13, 0.13, 0.045, 0.06, -0.30, 0.04, DONKER, r=0.01)
# wielkast met as, de mast staat erop
blok('wielkast', -0.16, 0.16, 0.03, 0.30, 0.09, 0.25, GRIJS, r=0.03, n=4)
blok('wielkast-voor', -0.13, 0.13, 0.10, 0.26, 0.24, 0.255, DONKER, r=0.005)
for s in (-1, 1):
    zij = 'links' if s > 0 else 'rechts'
    c = (s * 0.19, 0.095, 0.175)
    bewaar(cilinder(f'band-{zij}', (c[0] - 0.022, c[1], c[2]), (c[0] + 0.022, c[1], c[2]), 0.095, BAND, k=32))
    bewaar(cilinder(f'naaf-{zij}', (c[0] - 0.024, c[1], c[2]), (c[0] + 0.024, c[1], c[2]), 0.066, NAAF, k=32))
    for k in range(5):                                       # spaken als ribbels op de naaf
        a = 2 * math.pi * k / 5
        bewaar(cilinder(f'spaak-{zij}-{k}', (c[0] + s * 0.024, c[1], c[2]), (c[0] + s * 0.024, c[1] + 0.06 * math.cos(a), c[2] + 0.06 * math.sin(a)), 0.007, GRIJS, k=6))
    bewaar(cilinder(f'dop-{zij}', (c[0] + s * 0.024, c[1], c[2]), (c[0] + s * 0.028, c[1], c[2]), 0.02, DONKER, k=16))
bewaar(cilinder('as', (-0.17, 0.095, 0.175), (0.17, 0.095, 0.175), 0.008, ALU, k=10))

# ---------- mast, greep, haak ----------
ZM = 0.15
blok('mastvoet', -0.04, 0.04, 0.28, 0.36, ZM - 0.035, ZM + 0.035, GRIJS, r=0.015)
bewaar(veeg('mast', [(0, 0.30, ZM), (0, 0.60, ZM - 0.012), (0, 0.90, ZM - 0.024)], (0, 0.6, ZM + 1.0), 0.045, 0.03, ALU, n=6, M=20))
blok('greephals', -0.035, 0.035, 0.86, 0.95, ZM - 0.05, ZM, DONKER, r=0.012)
# D-greep: band in het xy-vlak
gp = []
for k in range(41):
    t = math.pi * k / 40; gp.append((0.21 * math.cos(t) * (1 if k else 1), 0.935 + 0.11 * math.sin(t) ** 0.6, ZM - 0.025))
gp = [(0.21, 0.935, ZM - 0.025)] + gp + [(-0.21, 0.935, ZM - 0.025)]
gp = [(x, max(y, 0.925), z) for (x, y, z) in gp]
bewaar(veeg('greep', gp, (0, 0.90, ZM - 0.025), 0.035, 0.03, DONKER, n=5, M=20))
bewaar(veeg('greep-onder', [(-0.21, 0.925, ZM - 0.025), (0.21, 0.925, ZM - 0.025)], (0, 0.80, ZM - 0.025), 0.035, 0.03, DONKER, n=5, M=20))
# kabelhaak naar achteren (boven de robot)
bewaar(veeg('kabelhaak', [(0, 0.84, ZM - 0.03), (0, 0.85, ZM - 0.10), (0, 0.85, ZM - 0.16), (0, 0.88, ZM - 0.19)], (0, 0.6, ZM - 0.1), 0.06, 0.012, WIT, n=4, M=16))

# ---------- beugel + voeding ----------
KANT = math.radians(18)                                     # voeding iets achterover, knop naar boven-voren
VW, VH, VD = 0.22, 0.184, 0.085
VC = np.array([0.0, 0.70, ZM + 0.075])                      # midden van de kast
def kast_naar_spel(p):
    """lokale kast-coördinaten (x, y, z; voorvlak z = +VD/2) -> spel, gekanteld om x."""
    x, y, z = p; c, s = math.cos(KANT), math.sin(KANT)
    return (VC[0] + x, VC[1] + y * c - z * s, VC[2] + y * s + z * c)

def voeding():
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * VW, v.co.y * VD, v.co.z * VH))      # blender-lokaal: y = diepte, z = hoogte
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.012, segments=4, affect='EDGES', profile=0.5)
    me = bpy.data.meshes.new('voeding'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('voeding', me); sc.collection.objects.link(o)
    # greepgat: stadion 13,7 x 2,9 cm, bovenkant op 1,2 cm onder de top
    gat = bpy.data.meshes.new('gat'); bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * 0.137, v.co.y * 0.2, v.co.z * 0.029 + VH / 2 - 0.012 - 0.0145))
    bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs(e.verts[0].co.y - e.verts[1].co.y) > 0.1], offset=0.0144, segments=8, affect='EDGES', profile=0.5)
    bm.to_mesh(gat); bm.free(); go = bpy.data.objects.new('gat', gat); sc.collection.objects.link(go)
    md = o.modifiers.new('gat', 'BOOLEAN'); md.object = go; md.operation = 'DIFFERENCE'; md.solver = 'EXACT'
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='gat'); bpy.data.objects.remove(go)
    me = o.data; me.materials.clear(); me.materials.append(WIT); me.materials.append(FOTO)
    uvl = me.uv_layers.new(name='UVMap')
    for poly in me.polygons:
        voor = poly.normal.y < -0.7                         # blender -y = voorkant (lokaal, vóór de kanteling)
        poly.material_index = 1 if voor else 0
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            uvl.data[li].uv = ((v.x / VW + 0.5), (v.z / VH + 0.5)) if voor else (0.97, 0.45)   # zijkanten: grijs vlak op de foto
    # lokaal blender (x, y=diepte naar achter, z=hoogte) -> spel-lokaal (x, z, -y): voorvlak naar +z
    for v in me.vertices:
        g = kast_naar_spel((v.co.x, v.co.z, -v.co.y)); v.co = P(*g)
    me.update(); glad_hoek(o, 35); return bewaar(o)
voeding()

# beugel onder de voeding, vast aan de mast
def lokaal_blok(naam, x0, x1, y0, y1, z0, z1, m):
    o = blok(naam, x0, x1, y0, y1, z0, z1, m, r=0.006)
    for v in o.data.vertices:
        g = (v.co.x, v.co.z, -v.co.y); g2 = kast_naar_spel((g[0], g[1] - VC[1], g[2] - VC[2])); v.co = P(*g2)
    return o
# (blok() werkt in spel-coördinaten rond VC; terugrekenen naar lokaal is genoeg door VC als oorsprong te nemen)
lokaal_blok('beugel', -0.12, 0.12, VC[1] - VH / 2 - 0.012 + 0, VC[1] - VH / 2, VC[2] - VD / 2 - 0.01, VC[2] + VD / 2 + 0.012, WIT)
lokaal_blok('beugel-rug', -0.10, 0.10, VC[1] - VH / 2 - 0.012, VC[1] + 0.02, VC[2] - VD / 2 - 0.012, VC[2] - VD / 2, WIT)

# aansluitingen: links de kabel (zwarte kraag), rechts het netsnoer
kl = kast_naar_spel((-VW / 2, -0.02, 0.0)); kr = kast_naar_spel((VW / 2, -0.01, 0.0))
bewaar(cilinder('aansluiting-kabel', (kl[0] + 0.002, kl[1], kl[2]), (kl[0] - 0.022, kl[1], kl[2]), 0.017, ZWART, k=20))
uit = (kl[0] - 0.022, kl[1], kl[2])
bewaar(cilinder('aansluiting-net', (kr[0] - 0.002, kr[1], kr[2]), (kr[0] + 0.03, kr[1], kr[2]), 0.016, ZWART, k=16, r1=0.012))
# netsnoer: van de rechterkant omlaag langs de mast naar de grond en een stuk over de grond (naar het stopcontact)
snoer = catmull([(kr[0] + 0.03, kr[1], kr[2]), (kr[0] + 0.07, kr[1] - 0.03, kr[2]), (0.09, 0.45, ZM + 0.03), (0.12, 0.20, ZM + 0.10),
                 (0.16, 0.012, 0.30), (0.24, 0.006, 0.42), (0.38, 0.006, 0.47)], 10)
bewaar(veeg('netsnoer', snoer, (0.3, 2.0, 0.3), 0.009, 0.009, ZWART, n=2, M=8))
bewaar(cilinder('netstekker', snoer[-1], (snoer[-1][0] + 0.07, snoer[-1][1] + 0.012, snoer[-1][2] - 0.01), 0.018, ZWART, k=12))

# ---------- centreren: bodem y = 0, midden van de caddy (zonder netsnoer) op x = z = 0 ----------
mn = np.array([1e9] * 3); mx = -mn
for o in alle:
    if o.name.startswith('net'): continue
    for v in o.data.vertices:
        g = np.array((v.co.x, v.co.z, -v.co.y)); mn = np.minimum(mn, g); mx = np.maximum(mx, g)
d = np.array([-(mn[0] + mx[0]) / 2, -mn[1], -(mn[2] + mx[2]) / 2])
for o in alle:
    for v in o.data.vertices: v.co += P(*d)
leeg_punt('kabel-uit', tuple(np.array(uit) + d))
print('maat (b, h, d):', (mx - mn).round(3), 'kabel-uit:', (np.array(uit) + d).round(3))
print('driehoeken:', driehoeken())
exporteer(UIT, False)
