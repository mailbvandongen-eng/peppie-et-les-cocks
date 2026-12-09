# "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/brug/brug.py -- <uit.glb> <atlas.png> <balustrade.png> [pc|tel]
# (bouwen: sh tools/brug/bouw.sh <werkmap> <node_modules>; maten: maten.py; atlas: atlas_brug.py + beschildering.py)
#
# Pont sur le Lot de Castelmoron-sur-Lot op ware grootte (9-12). Alle maten uit maten.py. Assen: oorsprong midden tussen de bogen onder de
# boogtop, y = 0 = benedenpeil 30,60 m, +X naar het noorden langs de brug, +Z dwars naar het oosten. In het spel: rotation.y = +1,2427.
#   pc : volle uitvoering (palen in de balustrade, lantaarns, dwarsdragers, K-vakwerk met schoren, korte stukken)
#   tel: lichte uitvoering voor de telefoon en ver weg (silhouet: bogen, dek, windverband zonder schoren, hangstangen; lange stukken)
# Twee materialen: 'brug' (atlas, alles behalve de balustrade, ook de hangstangen als dunne driehoekige staven in dezelfde vorm: 0 extra
# tekenopdrachten) en 'balustrade' (eigen kleine textuur met alfa voor de doorkijkboogjes, dubbelzijdig, alfa-masker gezet door alfa.mjs).
# Hulpvormen (materiaal 'onzichtbaar', R5): 'loopvlak' (rijbaan, trottoirs en landhoofden) en 'botsing' (balustrades, bogen bij het dek,
# poten, kolommen, voeten, landhoofden: losse dozen).
#
# Knopen: brug (wortel) · brug-vast · balustrade · loopvlak · botsing · weg-zuid, weg-noord (lege knopen waar de weg aansluit, op het wegdek,
#         +Z van de knoop wijst de brug op) · uitzicht (midden op het westelijke trottoir, +Z van de knoop kijkt benedenstrooms naar het WNW)
import bpy, bmesh, math, sys, os
from mathutils import Vector
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
import maten as M
from atlas_brug import ATLAS, REGIO, RAND, kleur_px, uv_px

argv = sys.argv[sys.argv.index('--') + 1:]
UIT, ATLASPNG, BALPNG = argv[0], argv[1], argv[2]; TEL = len(argv) > 3 and argv[3] == 'tel'

# Gedeelde vormfuncties van de dam (G, materiaal, leeg, Net, doos, prisma, balk ...): het stuk van tools/dam/dam.py tussen
# "# ---- Blender" en "def leuning(" wordt hier ingelezen met de atlas van de brug. Zo is er één Net en één doos voor beide.
_bron = open(os.path.join(HIER, '..', 'dam', 'dam.py'), encoding='utf8').read()
exec(_bron[_bron.index('# ---------------------------------------------------------------- Blender'):_bron.index('def leuning(')])
M_BRUG = M_DAM; M_BRUG.name = 'brug'
M_BAL = materiaal('balustrade', (1, 1, 1), BALPNG); M_BAL.use_backface_culling = False
_b = M_BAL.node_tree.nodes['Principled BSDF']; _im = [n for n in M_BAL.node_tree.nodes if n.type == 'TEX_IMAGE'][0]
M_BAL.node_tree.links.new(_im.outputs['Alpha'], _b.inputs['Alpha'])

y = M.y
SEG = 13.0 if TEL else 6.5                   # stukken van het dek (veelvoud van 6,5: de wegstrepen lopen door, de bol is < 1 mm)
BOOG_N = 16 if TEL else 48                   # stukken per boog
def yw(X): return y(M.weg(X))
def yt(X): return y(M.boog_top(X))
X0, X1 = M.LANDHOOFD[-1][0], M.LANDHOOFD[1][1]

def stukken(a, b, stap):
    k0 = math.floor(a / stap) + 1; P = [a] + [k * stap for k in range(k0, math.ceil(b / stap)) if a < k * stap < b] + [b]
    return list(zip(P, P[1:]))

def ligger(N, Xa, Xb, ta, tb, ha, hb, z0, z1, regio, onder=None, zijden=('boven', 'onder', '-z', '+z')):
    """Schuine balk langs X van Xa tot Xb, bovenkant ta → tb, hoogte ha → hb, dwars van z0 tot z1 (bogen, poten, liggers)."""
    A = lambda X, t, z: (X, t, z)
    if 'boven' in zijden: N.vlak([A(Xa, ta, z0), A(Xb, tb, z0), A(Xb, tb, z1), A(Xa, ta, z1)], regio, (0, 1, 0))
    if 'onder' in zijden: N.vlak([A(Xa, ta - ha, z0), A(Xb, tb - hb, z0), A(Xb, tb - hb, z1), A(Xa, ta - ha, z1)], onder or regio, (0, -1, 0))
    for z, s in ((z0, -1), (z1, 1)):
        if ('-z' if s < 0 else '+z') in zijden: N.vlak([A(Xa, ta - ha, z), A(Xb, tb - hb, z), A(Xb, tb, z), A(Xa, ta, z)], regio, (0, 0, s))

def kop(N, X, t, h, z0, z1, regio, s):
    N.vlak([(X, t - h, z0), (X, t - h, z1), (X, t, z1), (X, t, z0)], regio, (s, 0, 0))

def stang(N, a, b, d, regio):
    """Dunne ronde staaf als driehoekig prisma zonder kopjes (6 driehoeken): hangstangen, schoren, lantaarnpalen."""
    a, b = Vector(a), Vector(b); t = (b - a).normalized(); up = Vector((0, 1, 0)) if abs(t.y) < 0.9 else Vector((1, 0, 0))
    u = t.cross(up).normalized(); v = t.cross(u).normalized(); r = d / math.sqrt(3)
    R = [u * r * math.cos(2 * math.pi * i / 3) + v * r * math.sin(2 * math.pi * i / 3) for i in range(3)]
    for i in range(3):
        r0, r1 = R[i], R[(i + 1) % 3]; N.vlak([a + r0, a + r1, b + r1, b + r0], regio, r0 + r1)

wortel = bpy.data.objects.new('brug', None); bpy.context.scene.collection.objects.link(wortel)
N = Net(); BAL = Net(); B = Net(); L = Net()     # zichtbaar, balustrade, botsing, loopvlak
RZ = M.RIJBAAN / 2; T0, T1, TH = M.TROTTOIR; B0, B1, BH = M.BALUSTRADE; L0, L1, LH = M.LIJST; RL = M.RANDLIGGER_Z; RO = M.RANDLIGGER_ONDER
RIN = RL - 0.5                                  # binnenkant randligger (onder het trottoir)
PLINT = 0.20; LEUNING, LOV = M.BALUSTRADE_LEUNING; PB, POV = M.BALUSTRADE_PAAL   # plint boven het trottoir (FOTO ± 0,05), bovenbalk, palen

# ---------------------------------------------------------------- dek, van landhoofd tot landhoofd
for Xa, Xb in stukken(M.BRUG_X[0], M.BRUG_X[1], SEG):
    ya, yb = yw(Xa), yw(Xb)
    # rijbaan: u loopt met X door (26 m per tegel: twee keer streep + tussenruimte), zodat de middenstreep niet verspringt
    x0r, y0r, x1r, y1r = REGIO['weg'][0]; per = REGIO['weg'][2][0]; k = math.floor(Xa / per)
    def uvw(X, z): return uv_px(x0r + RAND + (X / per - k) * (x1r - x0r - 2 * RAND), y1r - RAND - (z + RZ) / (2 * RZ) * (y1r - y0r - 2 * RAND))
    P = [(Xa, ya, RZ), (Xb, yb, RZ), (Xb, yb, -RZ), (Xa, ya, -RZ)]; N._zet([Vector(p) for p in P], [uvw(p[0], p[2]) for p in P])
    for s in (-1, 1):
        zs = lambda z: s * z
        N.vlak([(Xa, ya + TH, zs(T0)), (Xb, yb + TH, zs(T0)), (Xb, yb + TH, zs(B0)), (Xa, ya + TH, zs(B0))], 'trottoir', (0, 1, 0))       # trottoir
        if not TEL: N.vlak([(Xa, ya, zs(T0)), (Xb, yb, zs(T0)), (Xb, yb + TH, zs(T0)), (Xa, ya + TH, zs(T0))], 'kleur:beton-licht', (0, 0, -s))   # trottoirband
        N.vlak([(Xa, ya + TH, zs(B0)), (Xb, yb + TH, zs(B0)), (Xb, yb + TH + PLINT, zs(B0)), (Xa, ya + TH + PLINT, zs(B0))], 'beton', (0, 0, -s))   # plint binnen
        N.vlak([(Xa, ya + TH + PLINT, zs(B0)), (Xb, yb + TH + PLINT, zs(B0)), (Xb, yb + TH + PLINT, zs(B1)), (Xa, ya + TH + PLINT, zs(B1))], 'beton', (0, 1, 0))
        N.vlak([(Xa, ya + LH, zs(B1)), (Xb, yb + LH, zs(B1)), (Xb, yb + TH + PLINT, zs(B1)), (Xa, ya + TH + PLINT, zs(B1))], 'beton', (0, 0, s))   # buitenkant plint
        N.vlak([(Xa, ya + LH, zs(B1)), (Xb, yb + LH, zs(B1)), (Xb, yb + LH, zs(L1)), (Xa, ya + LH, zs(L1))], 'beton', (0, 1, 0))      # lijst
        N.vlak([(Xa, ya - RO, zs(L1)), (Xb, yb - RO, zs(L1)), (Xb, yb + LH, zs(L1)), (Xa, ya + LH, zs(L1))], 'beton', (0, 0, s))      # randligger buiten
        N.vlak([(Xa, ya - RO, zs(RIN)), (Xb, yb - RO, zs(RIN)), (Xb, yb - RO, zs(L1)), (Xa, ya - RO, zs(L1))], 'onderkant', (0, -1, 0))
        N.vlak([(Xa, ya - RO, zs(RIN)), (Xb, yb - RO, zs(RIN)), (Xb, yb - M.DEK_DIKTE, zs(RIN)), (Xa, ya - M.DEK_DIKTE, zs(RIN))], 'onderkant', (0, 0, -s))
        # leuning (bovenbalk) en het doorkijkvlak ertussen (eigen materiaal; u = X / vakmaat, de textuur herhaalt zich)
        lb = ya + BH - LEUNING; lt = ya + BH; lb2 = yb + BH - LEUNING; lt2 = yb + BH; z0, z1 = zs(B0 - LOV), zs(B1 + LOV)
        N.vlak([(Xa, lt, z0), (Xb, lt2, z0), (Xb, lt2, z1), (Xa, lt, z1)], 'beton', (0, 1, 0))
        N.vlak([(Xa, lb, z0), (Xb, lb2, z0), (Xb, lb2, z1), (Xa, lb, z1)], 'beton', (0, -1, 0))
        for z, o in ((z0, -s), (z1, s)): N.vlak([(Xa, lb, z), (Xb, lb2, z), (Xb, lt2, z), (Xa, lt, z)], 'beton', (0, 0, o))
        zm = s * (B0 + B1) / 2; pa, pb = ya + TH + PLINT, yb + TH + PLINT
        P = [(Xa, pa, zm), (Xb, pb, zm), (Xb, lb2, zm), (Xa, lb, zm)]
        BAL._zet([Vector(p) for p in P], [(Xa / M.BALUSTRADE_VAK, 0), (Xb / M.BALUSTRADE_VAK, 0), (Xb / M.BALUSTRADE_VAK, 1), (Xa / M.BALUSTRADE_VAK, 1)])
        # botsing: balustrade (van de weg tot de leuning) per stuk
        doos(B, (Xa, min(ya, yb), min(zs(T0), zs(B1))), (Xb, max(ya, yb) + BH, max(zs(T0), zs(B1))), 'kleur:donker')
        # loopvlak: trottoir
        L.vlak([(Xa, ya + TH, zs(T0)), (Xb, yb + TH, zs(T0)), (Xb, yb + TH, zs(B0)), (Xa, ya + TH, zs(B0))], 'kleur:donker', (0, 1, 0))
    N.vlak([(Xa, ya - M.DEK_DIKTE, -RIN), (Xb, yb - M.DEK_DIKTE, -RIN), (Xb, yb - M.DEK_DIKTE, RIN), (Xa, ya - M.DEK_DIKTE, RIN)], 'onderkant', (0, -1, 0))
    L.vlak([(Xa, ya, -RZ), (Xb, yb, -RZ), (Xb, yb, RZ), (Xa, ya, RZ)], 'kleur:donker', (0, 1, 0))
# palen in de balustrade (pc): om de BALUSTRADE_VAK, op de naden van de textuur
if not TEL:
    for i in range(math.ceil(M.BRUG_X[0] / M.BALUSTRADE_VAK), math.floor(M.BRUG_X[1] / M.BALUSTRADE_VAK) + 1):
        X = i * M.BALUSTRADE_VAK
        if abs(abs(X) - M.SCHARNIER_X) < 1.2: continue          # daar staat de boog op het trottoir
        for s in (-1, 1):
            za, zb = sorted((s * (B0 - POV), s * (B1 + POV))); doos(N, (X - PB / 2, yw(X) + TH + PLINT - 0.01, za), (X + PB / 2, yw(X) + BH - LEUNING + 0.01, zb), 'beton', boven=False)
    # dwarsdragers onder de rijvloer: bij elke hangstangknoop en elk portaal
    bw, bh = M.DWARSDRAGER
    for X in list(M.HANG_X) + [-M.SCHARNIER_X, M.SCHARNIER_X] + list(M.ZIJ_PORTAAL_X):
        doos(N, (X - bw / 2, yw(X) - M.DEK_DIKTE - bh, -RIN), (X + bw / 2, yw(X) - M.DEK_DIKTE, RIN), 'onderkant', boven=False, onder=True)
# kopse kanten van het dek tegen de landhoofden zijn niet te zien (landhoofd ervoor)

# ---------------------------------------------------------------- bogen en poten
for s in (-1, 1):
    z0, z1 = s * RL - M.BOOG_BREED / 2, s * RL + M.BOOG_BREED / 2
    Xs = [-M.SCHARNIER_X + 2 * M.SCHARNIER_X * i / BOOG_N for i in range(BOOG_N + 1)]
    for Xa, Xb in zip(Xs, Xs[1:]): ligger(N, Xa, Xb, yt(Xa), yt(Xb), M.boog_hoog(Xa), M.boog_hoog(Xb), z0, z1, 'beton')
    # poten: van het scharnier schuin naar de voet op de oever (in het verlengde van de boog, door het dek heen)
    for kant, (Xv, hv) in M.POOT_VOET.items():
        Xh = kant * M.SCHARNIER_X; th = yt(Xh); hh = M.boog_hoog(Xh); tv = y(hv)
        pz0, pz1 = s * RL - M.POOT_BREED / 2, s * RL + M.POOT_BREED / 2
        Xa, Xb = (Xh, Xv) if kant > 0 else (Xv, Xh); ta, tb = (th, tv) if kant > 0 else (tv, th); ha, hb = (hh, M.POOT_HOOG) if kant > 0 else (M.POOT_HOOG, hh)
        ligger(N, Xa, Xb, ta, tb, ha, hb, pz0, pz1, 'beton-onder')
        # voet (fundering) op het maaiveld
        g = y(M.maaiveld(Xv)); doos(N, (Xv - 2.0, g - 1.0, pz0 - 0.5), (Xv + 2.0, g + 0.4, pz1 + 0.5), 'beton-onder')
        doos(B, (Xv - 2.0, g - 1.0, pz0 - 0.5), (Xv + 2.0, g + 0.4, pz1 + 0.5), 'kleur:donker')
        for f0, f1 in ((0, 0.5), (0.5, 1)):          # botsing poot: twee dozen
            Xp0, Xp1 = Xa + (Xb - Xa) * f0, Xa + (Xb - Xa) * f1; tp0, tp1 = ta + (tb - ta) * f0, ta + (tb - ta) * f1
            doos(B, (Xp0, min(tp0, tp1) - M.POOT_HOOG, pz0), (Xp1, max(tp0, tp1), pz1), 'kleur:donker')
    # botsing: de boog waar hij over het trottoir loopt (tot 2,5 m boven de weg)
    for kant in (-1, 1):
        Xa = kant * M.SCHARNIER_X; Xb = kant * (M.SCHARNIER_X - 4.0)
        doos(B, (min(Xa, Xb), yw(Xa), z0), (max(Xa, Xb), yw(Xa) + 2.5, z1), 'kleur:donker')

# ---------------------------------------------------------------- windverband (K-vakwerk) tussen de bogen
SX = sorted(set([-x for x in M.STIJL_X] + list(M.STIJL_X))); sb, sh = M.STIJL; ZI = RL - M.BOOG_BREED / 2
def ym(X): return yt(X) - M.boog_hoog(X) / 2
for X in SX: doos(N, (X - sb / 2, ym(X) - sh / 2, -ZI), (X + sb / 2, ym(X) + sh / 2, ZI), 'beton', onder=True, zonder=('-z', '+z'))
for i, (Xa, Xb) in enumerate(zip(SX, SX[1:])):
    # om en om: van de bogen bij de ene balk naar het midden van de volgende (K), van boven gezien een ruit
    a, b = (Xa, Xb) if i % 2 == 0 else (Xb, Xa)
    for s in (-1, 1):
        if TEL: stang(N, (a, ym(a), s * ZI), (b, ym(b), 0), M.SCHOOR * 1.2, 'kleur:beton-licht')
        else: balk(N, (a, ym(a), s * ZI), (b, ym(b), 0), M.SCHOOR, 'beton')

# ---------------------------------------------------------------- hangstangen (schuin, in V naar de boog; buren kruisen elkaar)
for s in (-1, 1):
    for X in M.HANG_X:
        for r in (-1, 1):
            Xb = X + r * M.HANG_SCHUIN; top = yt(Xb) - M.boog_hoog(Xb)
            stang(N, (X, yw(X) + TH, s * RL), (Xb, top + 0.05, s * RL), M.HANG_DIK * (1.6 if TEL else 1.25), 'kleur:staal')

# ---------------------------------------------------------------- zijoverspanningen: portalen van twee kolommen
for X in M.ZIJ_PORTAAL_X:
    g = y(M.maaiveld(X)); top = yw(X) - RO; k = M.KOLOM / 2
    for s in (-1, 1):
        doos(N, (X - k, g - 0.5, s * RL - k), (X + k, top, s * RL + k), 'beton-onder', boven=False)
        doos(B, (X - k, g - 0.5, s * RL - k), (X + k, top, s * RL + k), 'kleur:donker')
    doos(N, (X - k, top - 0.7, -RL - k), (X + k, top, RL + k), 'beton-onder', onder=True, boven=False, zonder=('-z', '+z'))

# ---------------------------------------------------------------- landhoofden
for kant, (xa, xb) in M.LANDHOOFD.items():
    g = y(M.maaiveld(M.BRUG_X[0] if kant < 0 else M.BRUG_X[1]))
    hb = M.LANDHOOFD_BREED / 2; ya_, yb_ = yw(xa), yw(xb)
    # voorkant en zijkanten in beton, bovenkant asfalt (de weg loopt door)
    doos(N, (xa, g - 1.0, -hb), (xb, min(ya_, yb_) - 0.02, hb), 'beton-onder', boven=False, zonder=(('+x',) if kant > 0 else ('-x',)))
    N.vlak([(xa, ya_, -RZ), (xb, yb_, -RZ), (xb, yb_, RZ), (xa, ya_, RZ)], 'asfalt', (0, 1, 0))
    for s in (-1, 1):
        N.vlak([(xa, ya_, s * RZ), (xb, yb_, s * RZ), (xb, yb_, s * hb), (xa, ya_, s * hb)], 'trottoir', (0, 1, 0))
    doos(B, (xa, g - 1.0, -hb), (xb, max(ya_, yb_), hb), 'kleur:donker')
    L.vlak([(xa, ya_, -hb), (xb, yb_, -hb), (xb, yb_, hb), (xa, ya_, hb)], 'kleur:donker', (0, 1, 0))

# ---------------------------------------------------------------- lantaarns (pc): paal met een platte kegelkap op beide trottoirs
if not TEL:
    for X in M.LANTAARN_X:
        for s in (-1, 1):
            z = s * (B0 - 0.15); v = yw(X) + TH; top = yw(X) + M.LANTAARN_TOP
            stang(N, (X, v, z), (X, top - 0.12, z), 0.14, 'kleur:paal')
            r = M.LANTAARN_KAP / 2; n = 8; c0 = Vector((X, top - 0.12, z)); c1 = Vector((X, top, z))
            ring = [Vector((X + r * math.cos(2 * math.pi * i / n), top - 0.12, z + r * math.sin(2 * math.pi * i / n))) for i in range(n)]
            for i in range(n):
                a, b = ring[i], ring[(i + 1) % n]; N.vlak([a, b, c1], 'kleur:kap', (a + b) / 2 - c0 + Vector((0, 0.5, 0)))
                N.vlak([b, a, c0], 'kleur:licht', (0, -1, 0))

# ---------------------------------------------------------------- objecten en benoemde punten
N.object('brug-vast', ouder=wortel); BAL.object('balustrade', ouder=wortel, materiaal=M_BAL, hoek=10)
L.object('loopvlak', ouder=wortel, materiaal=M_ONZ); B.object('botsing', ouder=wortel, materiaal=M_ONZ)
leeg('weg-zuid', (M.WEG_ZUID[0], yw(M.WEG_ZUID[0]), 0), wortel, rot_y=math.pi / 2)      # +Z van de knoop wijst naar +X (de brug op)
leeg('weg-noord', (M.WEG_NOORD[0], yw(M.WEG_NOORD[0]), 0), wortel, rot_y=-math.pi / 2)
leeg('uitzicht', (M.UITZICHT[0], yw(M.UITZICHT[0]) + TH, M.UITZICHT[1]), wortel, rot_y=math.pi)   # +Z van de knoop = −Z model (WNW)

bpy.context.view_layer.update()
zicht = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.data.materials[0] in (M_BRUG, M_BAL)]
tri = sum(len(p.vertices) - 2 for o in zicht for p in o.data.polygons)
P = [o.matrix_world @ v.co for o in zicht for v in o.data.vertices]
mn = (min(p.x for p in P), min(p.z for p in P), min(-p.y for p in P)); mx = (max(p.x for p in P), max(p.z for p in P), max(-p.y for p in P))
print('MAAT brug', 'tel' if TEL else 'pc', 'driehoeken', tri, 'tekenopdrachten', len(zicht), 'min', [round(v, 2) for v in mn], 'max', [round(v, 2) for v in mx])
for o in zicht: print('MAAT  ', o.name, sum(len(p.vertices) - 2 for p in o.data.polygons))
bpy.ops.export_scene.gltf(filepath=UIT, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=True, export_normals=True,
                          export_animations=False, export_extras=False)
print('geschreven', UIT)
