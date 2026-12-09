# "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/uexpress/winkel.py -- <uit.glb> <atlas.png> <glas.png> [pc|tel]
# (bouwen: sh tools/uexpress/bouw.sh <werkmap> <node_modules>; maten: maten.py; atlas: atlas_winkel.py + beschildering.py)
#
# U Express Castelmoron-sur-Lot op ware grootte (9-12). Alle maten uit maten.py. Assen: oorsprong midden van het hoofdgebouw op de winkelvloer
# (y = 0 = 41,50 m NGF), +Z = voorkant (NNW, naar het parkeerterrein), +X = WZW. In het spel: rotation.y = maten.ROTATIE_Y (-2,8763).
# Het gebouw is een echte schil (wanden van 0,30 m, binnenvloer, plafond op de vrije hoogte, plat dak met dakrand) met echt glas in de pui:
# de binnenkant is nu leeg en neutraal, een interieur past er later in (maten.py, blok "binnen").
#   pc : volle uitvoering (dagkanten, stijlen in de pui, lichtmasten met kop, palen)
#   tel: lichte uitvoering (zelfde vormen zonder stijlen en dagkanten, eenvoudiger masten)
# Materialen: 'winkel' (atlas, alles wat dicht is), 'glas' (glas.png met alfa, dubbelzijdig: pui, vaste ruiten, deurvleugels).
# Knopen: uexpress (wortel) · winkel-vast · glas · deur-links, deur-rechts (schuifdeurvleugels; open = position.x -/+ 1,2 m in model-assen,
#   ze schuiven langs de gevel opzij) · botsing (dozen, materiaal 'onzichtbaar') · loopvlak (vloer binnen, looppaden, parkeerterrein)
#   · ingang (voor de schuifdeuren, +Z van de knoop kijkt naar buiten) · parkeren-1..4 (midden van een vak, +Z = rijrichting erin)
#   · winkelwagens (in het wagenhok) · binnen (midden van de verkoopvloer, voor het interieur later)
import bpy, bmesh, math, sys, os
from mathutils import Vector
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
import maten as M
import atlas_winkel as A
from atlas_winkel import ATLAS, REGIO, RAND, kleur_px, uv_px, GLAS_DEUR, GLAS_HELDER, GLAS_V, HEK_V

argv = sys.argv[sys.argv.index('--') + 1:]
UIT, ATLASPNG, GLASPNG = argv[0], argv[1], argv[2]; TEL = len(argv) > 3 and argv[3] == 'tel'

# Gedeelde vormfuncties van de dam (G, materiaal, leeg, Net, doos, prisma, balk ...), zoals tools/brug/brug.py ze inleest.
_bron = open(os.path.join(HIER, '..', 'dam', 'dam.py'), encoding='utf8').read()
exec(_bron[_bron.index('# ---------------------------------------------------------------- Blender'):_bron.index('def leuning(')])
M_WINKEL = M_DAM; M_WINKEL.name = 'winkel'
M_GLAS = materiaal('glas', (1, 1, 1), GLASPNG); M_GLAS.use_backface_culling = False
M_BINNEN = materiaal('binnen', (1, 1, 1), os.path.join(os.path.dirname(os.path.abspath(ATLASPNG)), 'binnen.png'))   # interieur-atlas (ronde 4)
def atlas_binnen(aan):
    """Wissel de regio's en kleurvakjes die Net.vlak gebruikt tussen de buitenatlas en binnen.png (beide 1024 x 1024)."""
    global REGIO, kleur_px
    REGIO, kleur_px = (A.REGIO_B, A.kleur_px_b) if aan else (A.REGIO, A.kleur_px)
_b = M_GLAS.node_tree.nodes['Principled BSDF']; _im = [n for n in M_GLAS.node_tree.nodes if n.type == 'TEX_IMAGE'][0]
M_GLAS.node_tree.links.new(_im.outputs['Alpha'], _b.inputs['Alpha']); _b.inputs['Roughness'].default_value = 0.08

W = M.WAND; H = M.HOOGTE; DV = M.DAKVLOER; PL = M.PLAFOND; VH = M.VOORBOUW_H; VPL = M.VOORBOUW_PLAFOND; PY = M.PARKEER_Y
wortel = bpy.data.objects.new('uexpress', None); bpy.context.scene.collection.objects.link(wortel)
N = Net(); GL = Net(); B = Net(); L = Net()      # zichtbaar, glas, botsing, loopvlak

def glas_uv(vak, u, v):
    u0, u1 = vak; return ((u0 + 0.01 + u * (u1 - u0 - 0.02)), GLAS_V[0] + v * (GLAS_V[1] - GLAS_V[0]))

def ruit(net, a, b, y0, y1, vak=GLAS_HELDER):
    """Glazen ruit van a naar b (punten (x, z)), van y0 tot y1; uv over het hele vak van glas.png."""
    P = [Vector((a[0], y0, a[1])), Vector((b[0], y0, b[1])), Vector((b[0], y1, b[1])), Vector((a[0], y1, a[1]))]
    net._zet(P, [glas_uv(vak, 0, 0), glas_uv(vak, 1, 0), glas_uv(vak, 1, 1), glas_uv(vak, 0, 1)])

# ---------------------------------------------------------------- de schil: omtrek met verstek (binnenlijn 0,30 m naar binnen)
O = M.OMTREK; n = len(O)
def binnen_normaal(a, b):
    d = Vector((b[0] - a[0], b[1] - a[1])).normalized(); return Vector((d.y, -d.x))     # binnen ligt rechts (omtrek met de klok mee in X, Z)
def snij(p1, d1, p2, d2):
    den = d1.x * d2.y - d1.y * d2.x
    if abs(den) < 1e-9: return p1
    t = ((p2.x - p1.x) * d2.y - (p2.y - p1.y) * d2.x) / den; return p1 + d1 * t
OI = []
for i in range(n):
    a, b, c = Vector(O[i - 1]), Vector(O[i]), Vector(O[(i + 1) % n])
    OI.append(snij(a + binnen_normaal(a, b) * W, (b - a).normalized(), b + binnen_normaal(b, c) * W, (c - b).normalized()))

VOORBOUW = {6, 7, 8}          # wanden van de uitbouw (lager, eigen plafond): segment i loopt van O[i] naar O[i+1]
# Openingen per wand: (s0, s1, y0, y1, soort), s = meter langs de wand vanaf O[i]
def s_op(i, X):               # s waar de wand i (bijna evenwijdig aan X) door X gaat
    a, b = Vector(O[i]), Vector(O[(i + 1) % n]); return (X - a.x) / (b.x - a.x) * (b - a).length
D = M.INGANG_DEUREN; DX0, DX1 = sum(D['x']) / 2 - 2.4, sum(D['x']) / 2 + 2.4      # glaspui met deuren: 1,2 vast + 2 × 1,2 deur + 1,2 vast
OPEN = {
    7: [(0.6, (Vector(O[8]) - Vector(O[7])).length - 0.6, 0.0, M.PUI_H, 'pui')],     # noordgevel van de uitbouw: glas over bijna de hele breedte
    8: [(0.5, (Vector(O[9]) - Vector(O[8])).length - 0.5, 0.0, M.PUI_H, 'pui')],     # zijkant van de uitbouw aan de nis: glas
    9: [(s_op(9, DX0), s_op(9, DX1), 0.0, 3.0, 'deur')],                              # nis: schuifdeuren met vaste ruiten
}
# Buitenkant per wand (ronde 4, foto's): voorgevel lamellen (het oostelijke stuk met logo, raam, deur en plaatvlak als één beschilderd vlak),
# de uitbouw donker (het luifelkader boven de pui), zij- en achtergevels donkergrijze staalplaat.
BUITEN = {5: 'gevel-oost', 9: 'lamellen', 6: 'kleur:luifel', 7: 'kleur:luifel', 8: 'kleur:luifel'}

def wand(i):
    a2, b2 = Vector(O[i]), Vector(O[(i + 1) % n]); ai, bi = OI[i], OI[(i + 1) % n]; L_ = (b2 - a2).length; d = (b2 - a2) / L_; nm = binnen_normaal(O[i], O[(i + 1) % n])
    top = VH if i in VOORBOUW else H; plaf = VPL if i in VOORBOUW else PL; dak = top - (0.3 if i in VOORBOUW else M.ACROTERE)
    P = lambda s: a2 + d * s
    Q = lambda s: ai if s <= 1e-6 else (bi if s >= L_ - 1e-6 else P(s) + nm * W)
    V = lambda p, y: (p.x, y, p.y)
    uit = (-nm.x, 0, -nm.y); inw = (nm.x, 0, nm.y)
    ops = sorted(OPEN.get(i, [])); grenzen = [0.0] + [g for o in ops for g in o[:2]] + [L_]
    def vlak2(s0, s1, y0, y1, binnenkant, regio):
        p0, p1 = (Q(s0), Q(s1)) if binnenkant else (P(s0), P(s1))
        N.vlak([V(p0, y0), V(p1, y0), V(p1, y1), V(p0, y1)], regio, inw if binnenkant else uit)
    for k in range(len(grenzen) - 1):                 # dichte stukken en de stukken boven/onder een opening
        s0, s1 = grenzen[k], grenzen[k + 1]
        bu = BUITEN.get(i, 'bardage')
        if k % 2 == 0:
            vlak2(s0, s1, PY - 0.05, top, False, bu); vlak2(s0, s1, 0, plaf, True, 'kleur:binnenwand')
        else:
            o = ops[k // 2]; vlak2(s0, s1, o[3], top, False, bu); vlak2(s0, s1, o[3], plaf, True, 'kleur:binnenwand')
            if not TEL:                               # dagkanten (zijkanten en bovenkant van de opening)
                for s in (s0, s1): N.vlak([V(P(s), o[2]), V(Q(s), o[2]), V(Q(s), o[3]), V(P(s), o[3])], 'kleur:kozijn', (d.x * (1 if s == s0 else -1), 0, d.y * (1 if s == s0 else -1)))
                N.vlak([V(P(s0), o[3]), V(P(s1), o[3]), V(Q(s1), o[3]), V(Q(s0), o[3])], 'kleur:kozijn', (0, -1, 0))
            mid = lambda s: P(s) + nm * (W / 2)
            if o[4] == 'pui':
                ruit(GL, mid(s0), mid(s1), o[2], o[3])
                if not TEL:
                    m = max(1, round((s1 - s0) / 1.5))
                    for j in range(1, m): s = s0 + (s1 - s0) * j / m; balk(N, V(mid(s), o[2]), V(mid(s), o[3]), 0.07, 'kleur:kozijn')
                    balk(N, V(mid(s0), o[2] + 0.06), V(mid(s1), o[2] + 0.06), 0.1, 'kleur:kozijn')
            else:                                     # vaste ruiten links en rechts, bovenlicht, de twee vleugels als eigen knopen
                ruit(GL, mid(s0), mid(s0 + 1.2), o[2], o[3]); ruit(GL, mid(s1 - 1.2), mid(s1), o[2], o[3]); ruit(GL, mid(s0 + 1.2), mid(s1 - 1.2), 2.5, o[3])
                for s in (s0 + 1.2, s1 - 1.2): balk(N, V(mid(s), 0), V(mid(s), o[3]), 0.08, 'kleur:kozijn')
                balk(N, V(mid(s0 + 1.2), 2.5), V(mid(s1 - 1.2), 2.5), 0.1, 'kleur:kozijn')
                for naam, sa in (('deur-links', s0 + 1.2), ('deur-rechts', s0 + 2.4)):
                    DN = Net(); c = P(sa + 0.6) + nm * (W / 2 + 0.06); a_, b_ = c - d * 0.6, c + d * 0.6
                    ruit(DN, a_, b_, 0.0, 2.5, GLAS_DEUR); DN.object(naam, V(c, 0), wortel, M_GLAS)
                DEUR_S.append((round(s0, 2), round(s1, 2)))
    if top > dak:                                     # dakrand: binnenkant boven het dak en de afdekkap
        N.vlak([V(Q(0), dak), V(Q(L_), dak), V(Q(L_), top), V(Q(0), top)], 'acrotere', inw)
        N.vlak([V(P(0), top), V(P(L_), top), V(Q(L_), top), V(Q(0), top)], 'kleur:staal', (0, 1, 0))
    # botsing: de wand als dozen langs de as (de wanden staan op < 0,5° na evenwijdig aan X of Z), de deuropening blijft vrij
    vrij = [(o[0], o[1]) for o in ops if o[4] == 'deur']; st = [0.0] + [g for v in vrij for g in v] + [L_]
    for k in range(0, len(st) - 1, 2):
        p0, p1, q0, q1 = P(st[k]), P(st[k + 1]), Q(st[k]), Q(st[k + 1]); xs = [p0.x, p1.x, q0.x, q1.x]; zs = [p0.y, p1.y, q0.y, q1.y]
        if st[k + 1] - st[k] > 0.05: doos(B, (min(xs), 0, min(zs)), (max(xs), top, max(zs)), 'kleur:wit', onder=True)
DEUR_S = []
for i in range(n): wand(i)

# ---------------------------------------------------------------- vloer, plafond, dak (rechthoeken binnen de binnenlijn)
def rh(net, x0, x1, z0, z1, y, regio, op=True):
    net.vlak([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], regio, (0, 1 if op else -1, 0))
R_HOOFD = [(OI[5].x, OI[0].x, OI[0].y, OI[10].y), (OI[1].x, OI[5].x, OI[1].y, OI[3].y)]     # noord-/hoofddeel en het zuidoostelijke stuk
R_VOOR = (OI[6].x, OI[9].x, OI[9].y, OI[8].y)                                            # uitbouw
def dak_uv(X, Z):
    (xa, xb), (za, zb) = M.DAK_ORTHO['x'], M.DAK_ORTHO['z']; x0, y0, x1, y1 = REGIO['dak'][0]
    return uv_px(x0 + (X - xa) / (xb - xa) * (x1 - x0), y0 + (Z - za) / (zb - za) * (y1 - y0))
def dakvlak(x0, x1, z0, z1, y):
    P = [Vector((x0, y, z1)), Vector((x1, y, z1)), Vector((x1, y, z0)), Vector((x0, y, z0))]
    if (P[1] - P[0]).cross(P[2] - P[0]).y < 0: P = P[::-1]
    N._zet(P, [dak_uv(p.x, p.z) for p in P])
TW = M.TUSSENWAND_X
for x0, x1, z0, z1 in R_HOOFD:
    for xa, xb, verkoop in ((max(x0, TW), x1, True), (x0, min(x1, TW), False)):    # verkoop (west van de tussenwand) en reserve apart
        if xb - xa < 0.05: continue
        rh(N, xa, xb, z0, z1, 0.0, 'tegelvloer' if verkoop and not TEL else 'kleur:vloer'); rh(N, xa, xb, z0, z1, PL, 'dakplaat' if verkoop and not TEL else 'kleur:plafond', False)
    dakvlak(x0, x1, z0, z1, DV); rh(L, x0, x1, z0, z1, 0.0, 'kleur:wit')
x0, x1, z0, z1 = R_VOOR
rh(N, x0, x1, z0, z1, 0.0, 'kleur:vloer' if TEL else 'tegelvloer'); rh(N, x0, x1, z0, z1, VPL, 'kleur:plafond', False); dakvlak(x0, x1, z0, z1, VH - 0.3); rh(L, x0, x1, z0, z1, 0.0, 'kleur:wit')
# balk tussen hoofddeel en uitbouw (de noordgevel boven het dak van de uitbouw, binnen de overgang van plafond 4,5 naar 3,6)
zb = OI[10].y
doos(N, (x0, VPL, zb), (x1, H, R_VOOR[2]), {'+z': 'lamellen', '-z': 'kleur:binnenwand', 'zij': 'kleur:binnenwand', 'boven': 'kleur:staal', 'onder': 'kleur:plafond'}, onder=True)

# ---------------------------------------------------------------- logo, laaddeur, luifels, koelgroep
def gevelbord(i, sa, sb, y0, y1, regio, uitsteek=0.03):
    a2, b2 = Vector(O[i]), Vector(O[(i + 1) % n]); d = (b2 - a2).normalized(); nm = binnen_normaal(O[i], O[(i + 1) % n]); u = -nm * uitsteek
    p0, p1 = a2 + d * sa + u, a2 + d * sb + u; N.vlak([(p0.x, y0, p0.y), (p1.x, y0, p1.y), (p1.x, y1, p1.y), (p0.x, y1, p0.y)], regio, (-nm.x, 0, -nm.y))
# het logo zit sinds ronde 4 in het beschilderde vlak 'gevel-oost' (wit op de lamellen, links, zoals op de foto's)
for kast, regio, zij in ((M.LAVERIE, 'laverie', 'kleur:kozijn'), (M.KLUIS, 'kluis', 'kleur:wit')):   # laverie-unit en pakketkluis tegen de gevel
    (kx0, kx1), (kz0, kz1) = kast['x'], kast['z']
    doos(N, (kx0, PY, kz0), (kx1, kast['h'], kz1), {'+z': regio, 'zij': zij, 'boven': 'kleur:kozijn'}, zonder=('-z',))
    doos(B, (kx0, 0, kz0), (kx1, kast['h'], kz1), 'kleur:wit')
LP = M.LAADPERRON; s_l = (sum(LP['z']) / 2 - O[4][1]); gevelbord(4, s_l - 3.0, s_l + 3.0, 0.0, 4.2, 'laaddeur', 0.02)
def luifel(x0, x1, z0, z1, y, dik, palen):
    doos(N, (x0, y - dik, z0), (x1, y, z1), {'zij': 'kleur:antraciet', 'boven': 'kleur:staal', 'onder': 'kleur:wit'}, onder=True)
    for px, pz in palen:
        doos(N, (px - 0.08, 0, pz - 0.08), (px + 0.08, y - dik, pz + 0.08), 'kleur:antraciet', boven=False)
        doos(B, (px - 0.1, 0, pz - 0.1), (px + 0.1, y, pz + 0.1), 'kleur:wit')
LO = M.LUIFEL_OOST; luifel(LO['x'][0], LO['x'][1], LO['z'][0], LO['z'][1], LO['h'], 0.35, [(LO['x'][0] + 0.2, LO['z'][0] + 0.2), (LO['x'][0] + 0.2, LO['z'][1] - 0.2)] + ([] if TEL else [(LO['x'][0] + 0.2, sum(LO['z']) / 2)]))
LI = M.LUIFEL_INGANG   # het donkere luifelkader loopt van de uitbouw door over de nis, met één paal op de buitenhoek
doos(N, (LI['x'][0], LI['h'] - LI['dik'], LI['z'][0]), (LI['x'][1], LI['h'], LI['z'][1]), {'zij': 'kleur:luifel', 'boven': 'kleur:staal', 'onder': 'kleur:luifel'}, onder=True, zonder=('-x', '-z'))
_px, _pz = LI['x'][1] - 0.15, LI['z'][1] - 0.15
doos(N, (_px - 0.1, 0, _pz - 0.1), (_px + 0.1, LI['h'] - LI['dik'], _pz + 0.1), 'kleur:luifel', boven=False); doos(B, (_px - 0.12, 0, _pz - 0.12), (_px + 0.12, LI['h'], _pz + 0.12), 'kleur:wit')
# dakhekwerk rondom het hoofddak (op het dak, M.HEK['in_'] binnen de rand): één vlak per zijde in het glasmateriaal (alfa, dubbelzijdig)
HO = [O[i] for i in (0, 1, 2, 3, 4, 5)] + [O[10]]
def _binnenlijn(P, w):
    m = len(P); R = []
    for i in range(m):
        a, b, c = Vector(P[i - 1]), Vector(P[i]), Vector(P[(i + 1) % m])
        R.append(snij(a + binnen_normaal(a, b) * w, (b - a).normalized(), b + binnen_normaal(b, c) * w, (c - b).normalized()))
    return R
_hk = _binnenlijn(HO, M.HEK['in_']); _s = 0.0
for i in range(len(_hk)):
    a, b = _hk[i], _hk[(i + 1) % len(_hk)]; L_ = (b - a).length
    if L_ < 1.0: _s += L_; continue
    (ya, yb), u0, u1 = M.HEK['y'], _s / M.HEK['paal'], (_s + L_) / M.HEK['paal']
    GL._zet([Vector((a.x, ya, a.y)), Vector((b.x, ya, b.y)), Vector((b.x, yb, b.y)), Vector((a.x, yb, a.y))], [(u0, HEK_V[0]), (u1, HEK_V[0]), (u1, HEK_V[1]), (u0, HEK_V[1])]); _s += L_
KG = M.KOELGROEP; doos(N, (KG['x'][0], PY, KG['z'][0]), (KG['x'][1], KG['h'], KG['z'][1]), {'zij': 'koelgroep', 'boven': 'kleur:staal'}, zonder=('+x',))
doos(B, (KG['x'][0], 0, KG['z'][0]), (KG['x'][1], KG['h'], KG['z'][1]), 'kleur:wit')

# ---------------------------------------------------------------- buiten: parkeerterrein, looppaden, strepen, middenberm, masten, wagenhok
PK = M.PARKEER; zv = O[7][1]                           # voorkant uitbouw
for x0, x1, z0, z1 in ((PK['x'][0], PK['x'][1], zv + 0.1, PK['z'][1]), (PK['x'][0], O[6][0], PK['z'][0], zv + 0.1), (O[10][0] + M.LOOPPAD_WEST, PK['x'][1], PK['z'][0], zv + 0.1)):
    rh(N, x0, x1, z0, z1, PY, 'asfalt'); rh(L, x0, x1, z0, z1, PY, 'kleur:wit')
VP = M.VOETPAD; rh(N, VP['x'][0], VP['x'][1], VP['z'][0], VP['z'][1], PY + 0.005, 'zebra')
# beton: looppad langs de westgevel en de vloer van de nis (op vloerhoogte, met een stoeprand naar het asfalt)
for x0, x1, z0, z1 in ((O[10][0], O[10][0] + M.LOOPPAD_WEST, O[0][1], zv + 0.1), (O[8][0], O[10][0], O[9][1], zv + 0.1)):
    doos(N, (x0, PY - 0.05, z0), (x1, 0.0, z1), {'zij': 'kleur:wit', 'boven': 'beton'}, zonder=('-z',)); rh(L, x0, x1, z0, z1, 0.0, 'kleur:wit')
for zr, r, xa, xb in M.RIJEN:                          # parkeerstrepen (0,12 m breed), om de 2,5 m
    k = 0
    while xa + k * M.VAK[0] <= xb + 1e-6:
        x = xa + k * M.VAK[0]; rh(N, x - 0.06, x + 0.06, min(zr, zr + r * M.VAK[1]), max(zr, zr + r * M.VAK[1]), PY + 0.01, 'kleur:wit'); k += 1
xr, r, za, zb2 = M.RIJ_WEST; k = 0
while za + k * M.VAK[0] <= zb2 + 1e-6:
    z = za + k * M.VAK[0]; rh(N, min(xr, xr + r * M.VAK[1]), max(xr, xr + r * M.VAK[1]), z - 0.06, z + 0.06, PY + 0.01, 'kleur:wit'); k += 1
MB = M.MIDDENBERM; doos(N, (MB['x'][0], PY - 0.02, MB['z'][0]), (MB['x'][1], 0.03, MB['z'][1]), {'zij': 'beton', 'boven': 'beton'})   # licht op de luchtfoto (verbeterronde)
for mx, mz in M.MASTEN:                                # lichtmast met dubbele LED-kop dwars op de berm
    doos(N, (mx - 0.08, 0, mz - 0.08), (mx + 0.08, M.MAST_H, mz + 0.08), 'kleur:mast', boven=False)
    if TEL: doos(N, (mx - 0.06, M.MAST_H - 0.08, mz - 0.9), (mx + 0.06, M.MAST_H, mz + 0.9), 'kleur:mast', onder='kleur:led')
    else:
        balk(N, (mx, M.MAST_H, mz - 0.9), (mx, M.MAST_H, mz + 0.9), 0.08, 'kleur:mast')
        for s in (-1, 1): doos(N, (mx - 0.16, M.MAST_H - 0.1, mz + s * 0.9 - 0.3), (mx + 0.16, M.MAST_H + 0.02, mz + s * 0.9 + 0.3), 'kleur:mast', onder='kleur:led')
    doos(B, (mx - 0.12, 0, mz - 0.12), (mx + 0.12, M.MAST_H, mz + 0.12), 'kleur:wit')
WH = M.WAGENHOK; (wx0, wx1), (wz0, wz1), wh = WH['x'], WH['z'], WH['h']
doos(N, (wx0 - 0.1, wh, wz0 - 0.1), (wx1 + 0.1, wh + 0.12, wz1 + 0.1), {'zij': 'kleur:hokdak', 'boven': 'kleur:hokdak'}, onder='kleur:hokdak')   # blauw dak (Street View)
N.vlak([(wx1, 0, wz0), (wx1, 0, wz1), (wx1, wh, wz1), (wx1, wh, wz0)], 'wagenhok', (1, 0, 0))            # achterwand (west)
N.vlak([(wx1, 0, wz0), (wx1, 0, wz1), (wx1, wh, wz1), (wx1, wh, wz0)], 'wagenhok', (-1, 0, 0))
for z in (wz0, wz1):
    N.vlak([(wx0, 0, z), (wx1, 0, z), (wx1, wh, z), (wx0, wh, z)], 'wagenhok', (0, 0, 1)); N.vlak([(wx0, 0, z), (wx1, 0, z), (wx1, wh, z), (wx0, wh, z)], 'wagenhok', (0, 0, -1))
for z in (wz0, wz1): doos(N, (wx0 - 0.05, 0, z - 0.05), (wx0 + 0.05, wh, z + 0.05), 'kleur:staal', boven=False)
for x0, x1, z0, z1 in ((wx1 - 0.05, wx1 + 0.05, wz0, wz1), (wx0, wx1, wz0 - 0.05, wz0 + 0.05), (wx0, wx1, wz1 - 0.05, wz1 + 0.05)):
    doos(B, (x0, 0, z0), (x1, wh, z1), 'kleur:wit')

# ---------------------------------------------------------------- interieur (ronde 4): eigen knoop 'binnen-vast' (verbergen als je buiten bent)
# Indeling en bronnen: maten.py (blok 'binnen') en maatschets.md. Alles in de atlas; producten zijn beschilderde stroken per stellingvak.
BI = Net(); BW = []                                 # BW: punten (naam, (x, y, z), rot_y)
MOD = 2 if TEL else 1                               # telefoon: stellingvakken twee keer zo breed (half zoveel vlakken)
def strook(net, a, b, y0, y1, regio, module, uit):
    """Staand vlak van a naar b (x, z), van y0 tot y1, in gelijke vakken van ± module m; elk vak krijgt het hele atlasvak (zo herhaalt de
    stelling zich zonder uitrekken, ook op de telefoon)."""
    a, b = Vector(a), Vector(b)
    if (b - a).dot(Vector((uit[2], -uit[0]))) < 0: a, b = b, a       # u loopt naar rechts voor wie ervoor staat: (0,1,0) x uit = (uit.z, -uit.x)
    k = max(1, round((b - a).length / module))
    for i in range(k):
        pa, pb = a.lerp(b, i / k), a.lerp(b, (i + 1) / k)
        P = [Vector((pa.x, y0, pa.y)), Vector((pb.x, y0, pb.y)), Vector((pb.x, y1, pb.y)), Vector((pa.x, y1, pa.y))]
        UV = [regio_uv(regio, 0, 0), regio_uv(regio, 1, 0), regio_uv(regio, 1, 1), regio_uv(regio, 0, 1)]
        nn = (P[1] - P[0]).cross(P[3] - P[0])
        if nn.dot(Vector(uit)) < 0: P = P[::-1]; UV = UV[::-1]
        net._zet(P, UV)
def blok(lo, hi, regio, **kw):
    doos(BI, lo, hi, regio, **kw); doos(B, (lo[0], 0, lo[2]), (hi[0], hi[1], hi[2]), 'kleur:wit')
def binnen_x(Z): return 23.81 + Z * (0.18 / 34.64) - W        # binnenkant westgevel (de gevel staat 0,3° scheef)

# tussenwand verkoop | reserve (bij de schil: winkel-vast), met twee klapdeuren
z_s, z_n = OI[0].y, OI[10].y
doos(N, (TW - 0.2, 0, z_s), (TW, PL, z_n), 'kleur:binnenwand', boven=False, zonder=('-z', '+z')); doos(B, (TW - 0.2, 0, z_s), (TW, PL, z_n), 'kleur:wit')
for za, zb in (M.RESERVEDEUR_Z, (10.6, 12.2)):
    N.vlak([(TW + 0.01, 0, za), (TW + 0.01, 0, zb), (TW + 0.01, 2.2, zb), (TW + 0.01, 2.2, za)], 'deur-reserve', (1, 0, 0))
atlas_binnen(True)                                  # vanaf hier tot de knopen: alles in binnen.png
# spanten en LED-lijnen onder het dak (alleen boven de verkoop: de reserve zie je niet)
for sx in M.SPANTEN_X:
    if sx > TW: doos(BI, (sx - 0.1, PL - M.SPANT_H, z_s), (sx + 0.1, PL, z_n), 'kleur:kozijn', boven=False, onder=True, zonder=('-z', '+z'))
for lz in M.LED_Z:
    if TEL: BI.vlak([(TW + 0.8, M.LED_Y, lz - 0.06), (22.0, M.LED_Y, lz - 0.06), (22.0, M.LED_Y, lz + 0.06), (TW + 0.8, M.LED_Y, lz + 0.06)], 'kleur:led', (0, -1, 0))
    else: doos(BI, (TW + 0.8, M.LED_Y, lz - 0.06), (22.0, M.LED_Y + 0.07, lz + 0.06), {'zij': 'kleur:hek', 'onder': 'kleur:led'}, boven=False, onder=True, zonder=('-x', '+x'))
# drankwand langs de tussenwand
DW = M.DRANKWAND; blok((DW['x'][0], 0, DW['z'][0]), (DW['x'][1], DW['h'], DW['z'][1]), {'zij': 'kleur:schaptop', 'boven': 'kleur:schaptop'}, zonder=('-x', '+x'))
strook(BI, (DW['x'][1], DW['z'][0]), (DW['x'][1], DW['z'][1]), 0, DW['h'], 'wijn', M.GONDEL_MODULE * MOD, (1, 0, 0))
# gondels met kopstellingen en rayonborden (gang k ligt aan de -X-kant van rij k; gang 5 aan de +X-kant van de laatste rij)
G_ = M.GONDEL; hd = G_['diep'] / 2; kp = G_['kop']; gh = G_['h']
GANG = [(['schap-drank', 'schap-snack', 'schap-kruid', 'schap-huis', 'schap-kruid', 'schap-snack'], [1, 0, 2, 4, 3, 5]),     # zuidblok
        (['schap-drank', 'schap-kruid', 'schap-huis', 'schap-snack', 'schap-kruid', 'schap-huis'], [1, 2, 4, 5, 3, 4])]     # noordblok
def rayonbord(x0, x1, z, buiten, nr):
    y0, y1 = M.RAYONBORD['y']; BI.vlak([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], f'bord-{nr}', (0, 0, buiten))
    zb = z - buiten * 0.02; BI.vlak([(x0, y0, zb), (x1, y0, zb), (x1, y1, zb), (x0, y1, zb)], 'kleur:luifel', (0, 0, -buiten))
for bi, (z0, z1) in enumerate(G_['z']):
    fam, borden = GANG[bi]
    for r, cx in enumerate(G_['x']):
        xa, xb = cx - hd, cx + hd
        doos(B, (xa, 0, z0 - kp), (xb, gh, z1 + kp), 'kleur:wit')
        doos(BI, (xa, 0, z0), (xb, gh, z1), {'zij': 'kleur:schaptop', 'boven': 'kleur:schaptop'}, zonder=('-x', '+x', '-z', '+z'))
        strook(BI, (xa, z0), (xa, z1), 0, gh, fam[r], M.GONDEL_MODULE * MOD, (-1, 0, 0)); strook(BI, (xb, z0), (xb, z1), 0, gh, fam[r + 1], M.GONDEL_MODULE * MOD, (1, 0, 0))
        for buiten, za, zb in ((-1, z0 - kp, z0), (1, z1, z1 + kp)):
            lokaal = bi == 0 and r == 0 and buiten == -1                     # de kopstelling van de binnenfoto: zuidkant van rij 0, aan de achtergang
            kop = 'kop-sterk' if lokaal else 'kop-a'
            doos(BI, (xa, 0, za), (xb, gh, zb), {'-z' if buiten < 0 else '+z': kop, '+x': 'hout-u' if lokaal else 'kleur:hout', 'zij': 'kleur:hout', 'boven': 'kleur:schaptop'},
                 zonder=('+z',) if buiten < 0 else ('-z',))
            if (bi == 0 and buiten < 0) or (bi == 1 and buiten > 0):          # rayonborden aan de buitenkant van elk blok
                zb_ = (za if buiten < 0 else zb) + buiten * 0.03; b_ = M.RAYONBORD['b']
                if not TEL or lokaal: rayonbord(xb - 0.25, xb - 0.25 + b_, zb_, buiten, borden[r + 1])
                if r == 0 and not TEL: rayonbord(xa + 0.25 - b_, xa + 0.25, zb_, buiten, borden[0])
        if bi == 0 and r == 0: BW.append(('kopstelling-lokaal', (cx, 0, z0 - kp - 1.4), 0.0))
# koelwand en groenterek langs de westgevel, groente-eilanden, diepvrieskisten
KW = M.KOELWAND; blok((KW['x'][0], 0, KW['z'][0]), (KW['x'][1], KW['h'], KW['z'][1]), {'zij': 'kleur:koelwit', 'boven': 'kleur:koelwit'}, zonder=('-x', '+x'))
strook(BI, (KW['x'][0], KW['z'][0]), (KW['x'][0], KW['z'][1]), 0, KW['h'], 'koel', 1.4 * MOD, (-1, 0, 0))
GW = M.GROENTEWAND; blok((GW['x'][0], 0, GW['z'][0]), (GW['x'][1], GW['h'], GW['z'][1]), {'zij': 'kleur:hout', 'boven': 'kleur:hout'}, zonder=('-x', '+x'))
strook(BI, (GW['x'][0], GW['z'][0]), (GW['x'][0], GW['z'][1]), 0, GW['h'], 'groente-wand', 3.5, (-1, 0, 0))
for e in M.GROENTE_EILAND: blok((e['x'][0], 0, e['z'][0]), (e['x'][1], 0.85, e['z'][1]), {'zij': 'kleur:hout', 'boven': 'groente'})
for e in M.DIEPVRIES: blok((e['x'][0], 0, e['z'][0]), (e['x'][1], 0.9, e['z'][1]), {'zij': 'kleur:koelwit', 'boven': 'diepvries'})
BW.append(('groente', (19.6, 0, 8.6), -math.pi / 2))
# vers langs de achtergevel: slagerij/charcuterie/traiteur, vis, brood en viennoiserie
tz0, tz1 = M.TOONBANK_Z
for naam, t, regio in (('toonbank-slager', M.SLAGER, 'slager'), ('toonbank-vis', M.VIS, 'vis')):
    blok((t['x'][0], 0, tz0), (t['x'][1], M.TOONBANK_H, tz1), {'+z': regio, 'zij': 'kleur:koelwit', 'boven': 'kleur:koelwit'})
    BW.append((naam, (sum(t['x']) / 2, 0, tz1 + 0.8), math.pi))
if not TEL: blok((M.SLAGER['x'][0], 0, z_s), (M.VIS['x'][1], 0.95, z_s + 0.6), {'zij': 'kleur:koelwit', 'boven': 'kleur:staal'}, zonder=('-z',))   # werkbank personeel
BR = M.BROODREK; blok((BR['x'][0], 0, BR['z'][0]), (BR['x'][1], BR['h'], BR['z'][1]), {'+z': 'brood', 'zij': 'kleur:hout', 'boven': 'kleur:hout'}, zonder=('-z',))
VI = M.VIENNOISERIE; blok((VI['x'][0], 0, VI['z'][0]), (VI['x'][1], VI['h'], VI['z'][1]), {'+z': 'vien', 'zij': 'kleur:koelwit', 'boven': 'kleur:koelwit'})
BW.append(('bakkerij', (18.2, 0, -13.4), math.pi))
# opschriften op de wanden
wy0, wy1 = M.WANDBORD_Y; zw = z_s + 0.01
for regio, xa, xb in (('muur-slager', M.SLAGER['x'][0], M.SLAGER['x'][1]), ('muur-vis', M.VIS['x'][0], M.VIS['x'][1]), ('muur-brood', 16.6, 23.0)):
    BI.vlak([(xa, wy0, zw), (xb, wy0, zw), (xb, wy1, zw), (xa, wy1, zw)], regio, (0, 0, 1))
for regio, za, zb in (('muur-koel', -11.0, 6.0), ('muur-groente', 8.5, 15.5)):
    BI.vlak([(binnen_x(za) - 0.01, wy0, za), (binnen_x(zb) - 0.01, wy0, zb), (binnen_x(zb) - 0.01, wy1, zb), (binnen_x(za) - 0.01, wy1, za)], regio, (-1, 0, 0))
BI.vlak([(TW + 0.01, wy0, -8.0), (TW + 0.01, wy0, 4.0), (TW + 0.01, wy1, 4.0), (TW + 0.01, wy1, -8.0)], 'muur-drank', (1, 0, 0))
# kassa's (band langs Z, kassière aan de +X-kant) en zelfscan
kz0, kz1 = M.KASSA_Z
for k, cx in enumerate(M.KASSA_X):
    blok((cx - M.KASSA_B / 2, 0, kz0), (cx + M.KASSA_B / 2, M.KASSA_H, kz1), {'-x': 'kassa', '+x': 'kassa', 'zij': 'kleur:koelwit', 'boven': 'kleur:band'})
    if not TEL:
        doos(BI, (cx + 0.15, M.KASSA_H, kz1 - 0.9), (cx + 0.4, M.KASSA_H + 0.35, kz1 - 0.75), 'kleur:band')                      # scherm
        doos(BI, (cx - 0.03, M.KASSA_H, kz1 - 0.06), (cx + 0.03, 2.4, kz1), 'kleur:staal', boven=False)                           # paal met nummer
        doos(BI, (cx - 0.16, 2.4, kz1 - 0.08), (cx + 0.16, 2.7, kz1 + 0.02), {'zij': 'kleur:blauw', 'boven': 'kleur:blauw'}, onder=True)
    BW.append((f'kassa-{k + 1}', (cx + M.KASSA_B / 2 + 0.35, 0, kz1 - 1.6), -math.pi / 2))
for sx in M.ZELFSCAN_X: blok((sx - 0.3, 0, M.ZELFSCAN_Z[0]), (sx + 0.3, M.ZELFSCAN_H, M.ZELFSCAN_Z[1]), {'-z': 'zelfscan', 'zij': 'kleur:koelwit', 'boven': 'kleur:band'})
BW.append(('zelfscan', (sum(M.ZELFSCAN_X) / 2, 0, M.ZELFSCAN_Z[0] - 0.7), 0.0))
atlas_binnen(False)

# ---------------------------------------------------------------- objecten en knopen
N.object('winkel-vast', (0, 0, 0), wortel); GL.object('glas', (0, 0, 0), wortel, M_GLAS); BI.object('binnen-vast', (0, 0, 0), wortel, M_BINNEN)
for naam, p_, ry in BW: leeg(naam, p_, wortel, rot_y=ry)
bo = B.object('botsing', (0, 0, 0), wortel, M_ONZ); lo = L.object('loopvlak', (0, 0, 0), wortel, M_ONZ)
leeg('ingang', (sum(D['x']) / 2, 0.0, O[9][1] + 1.5), wortel)
for k, (x, z) in enumerate([(1.25 + 2.5 * j, 35.9) for j in (0, 4)] + [(1.25 + 2.5 * j, 30.0) for j in (2, 8)]):
    leeg(f'parkeren-{k + 1}', (x, 0.0 + PY, z), wortel, rot_y=0.0 if z > 33 else math.pi)
leeg('winkelwagens', ((wx0 + wx1) / 2, 0.0, (wz0 + wz1) / 2), wortel)
leeg('binnen', (sum(M.VERKOOP['x']) / 2, 0.0, sum(M.VERKOOP['z']) / 2), wortel)
tri = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH' and o.name not in ('botsing', 'loopvlak'))
print(f"MAAT binnen-vast: vlakken {len(bpy.data.objects['binnen-vast'].data.polygons)}, botsdozen {len(B.f) // 6}")
xs = [v[0] for v in N.v]; zs = [v[2] for v in N.v]
print(f"MAAT {'tel' if TEL else 'pc'}: vlakken {tri}, X {min(xs):.2f}..{max(xs):.2f}, Z {min(zs):.2f}..{max(zs):.2f}, deuren {DEUR_S}")
bpy.ops.export_scene.gltf(filepath=UIT, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=True, export_normals=True,
                          export_animations=False, export_extras=False)
print('geschreven', UIT)
