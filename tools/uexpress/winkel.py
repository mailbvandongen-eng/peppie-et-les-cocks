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
# ronde 5: alfa-uitsnede (MASK) voor de silhouetten van flessen en zakken in de productstroken: alfa via een Math 'Round' (drempel 0,5)
_b = M_BINNEN.node_tree.nodes['Principled BSDF']; _im = [n for n in M_BINNEN.node_tree.nodes if n.type == 'TEX_IMAGE'][0]
_r = M_BINNEN.node_tree.nodes.new('ShaderNodeMath'); _r.operation = 'ROUND'
M_BINNEN.node_tree.links.new(_im.outputs['Alpha'], _r.inputs[0]); M_BINNEN.node_tree.links.new(_r.outputs[0], _b.inputs['Alpha'])
M_LICHT = materiaal('licht', (1, 1, 1)); _l = M_LICHT.node_tree.nodes['Principled BSDF']                     # LED-lijnen en koellicht: zelflichtend
_l.inputs['Emission Color'].default_value = (1.0, 0.98, 0.92, 1); _l.inputs['Emission Strength'].default_value = 1.0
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
LI = Net(); GB = Net()                              # pc: zelflichtend (LED, koellicht) en glas (diepvriesdeksels, toonbankruiten) onder binnen-vast
import random as _rnd
RND = _rnd.Random(2022)
for lz in M.LED_Z:
    if TEL: BI.vlak([(TW + 0.8, M.LED_Y, lz - 0.06), (22.0, M.LED_Y, lz - 0.06), (22.0, M.LED_Y, lz + 0.06), (TW + 0.8, M.LED_Y, lz + 0.06)], 'kleur:led', (0, -1, 0))
    else:
        doos(BI, (TW + 0.8, M.LED_Y, lz - 0.06), (22.0, M.LED_Y + 0.07, lz + 0.06), 'kleur:hek', boven=False, zonder=('-x', '+x'))
        LI.vlak([(TW + 0.8, M.LED_Y - 0.001, lz - 0.05), (22.0, M.LED_Y - 0.001, lz - 0.05), (22.0, M.LED_Y - 0.001, lz + 0.05), (TW + 0.8, M.LED_Y - 0.001, lz + 0.05)], 'kleur:led', (0, -1, 0))

# ---- ronde 5: echte stellingen. Eén vak (1,33 m; telefoon 2,66 m) = achterwand, schopplint, 6 legborden met prijsrail, en per legbord
# een rij productblokken (kaart voor met alfa-silhouet uit een productstrook met eigen u-verschuiving, op de pc ook een tweede kaart
# 22 cm erachter en een bovenvlak ertussen). Assen per vak: p0 = linksachter (x, z), u = naar rechts voor wie ervoor staat, n = naar de gang.
def q4(net, P, UV, uit):
    if (P[1] - P[0]).cross(P[3] - P[0]).dot(Vector(uit)) < 0: P = P[::-1]; UV = UV[::-1]
    net._zet(P, UV)
def ruv(regio, u0, u1, v0=0.0, v1=1.0):
    if regio.startswith('kleur:'): return [kleur_uv(regio[6:])] * 4
    return [regio_uv(regio, u0, v0), regio_uv(regio, u1, v0), regio_uv(regio, u1, v1), regio_uv(regio, u0, v1)]
def W3(p0, u, n, s_, t, y): return Vector((p0.x + u.x * s_ + n.x * t, y, p0.y + u.y * s_ + n.y * t))
def kaart(net, p0, u, n, s0, s1, t, y0, y1, regio, u0=0.0, u1=1.0, v0=0.0, v1=1.0):
    q4(net, [W3(p0, u, n, s0, t, y0), W3(p0, u, n, s1, t, y0), W3(p0, u, n, s1, t, y1), W3(p0, u, n, s0, t, y1)], ruv(regio, u0, u1, v0, v1), (n.x, 0, n.y))
def plat(net, p0, u, n, s0, s1, t0, t1, y, regio, op=True, uv=None):
    q4(net, [W3(p0, u, n, s0, t1, y), W3(p0, u, n, s1, t1, y), W3(p0, u, n, s1, t0, y), W3(p0, u, n, s0, t0, y)], uv or ruv(regio, 0, 1), (0, 1 if op else -1, 0))
NIVEAUS = (0.12, 0.46, 0.80, 1.14, 1.48, 1.82); KOEL_NIVEAUS = (0.45, 0.82, 1.14, 1.46, 1.78)
def vak(p0, u, n, b, d, fams, niveaus=NIVEAUS, top=2.0, achter='achterwand', plint='staander', trap=0.0):
    p0, u, n = Vector(p0), Vector(u), Vector(n)
    kaart(BI, p0, u, n, 0, b, 0.0, niveaus[0], top, achter, 0, 1, niveaus[0] / 2.0, top / 2.0)
    kaart(BI, p0, u, n, 0, b, d, 0.0, niveaus[0], plint)
    for i, lv in enumerate(niveaus):
        tb = d - i * trap - (0 if i == 0 else 0.03)
        plat(BI, p0, u, n, 0, b, 0.0, tb, lv, 'plank')
        if i > 0:
            kaart(BI, p0, u, n, 0, b, tb, lv - 0.045, lv + 0.004, 'rail', 0, min(1.0, b / 1.33))
            if not TEL and lv > 1.3: plat(BI, p0, u, n, 0, b, 0.0, tb, lv - 0.045, 'staander', op=False)
        nxt = niveaus[i + 1] if i + 1 < len(niveaus) else top + 0.25
        H = min(0.333, nxt - lv - 0.06); tf = tb - 0.03; s_ = 0.015
        while s_ < b - 0.06:
            gw = min(b / 2 if TEL else RND.uniform(0.22, 0.55), b - 0.015 - s_)
            fam = RND.choice(fams); uw = gw / 2.67; hc = H * RND.uniform(0.88, 1.0)
            u0 = RND.uniform(0, 1 - uw); kaart(BI, p0, u, n, s_, s_ + gw, tf, lv, lv + hc, f'p-{fam}-{RND.randint(0, 1)}', u0, u0 + uw)
            if not TEL and tf > 0.3:
                tb2 = tf - 0.22; u0 = RND.uniform(0, 1 - uw)
                kaart(BI, p0, u, n, s_ + 0.01, s_ + gw - 0.01, tb2, lv, lv + hc * 0.95, f'p-{fam}-{RND.randint(0, 1)}', u0, u0 + uw)
                plat(BI, p0, u, n, s_ + 0.01, s_ + gw - 0.01, tb2, tf, lv + hc * RND.uniform(0.45, 0.6), 'p-top')
            s_ += gw + RND.uniform(0.005, 0.03)
def vakken(p0, u, n, L, d, fams, module=None, **kw):
    """Een rij vakken over lengte L (gelijk verdeeld, ± 1,33 m; telefoon ± 2,66 m)."""
    p0, u = Vector(p0), Vector(u); k = max(1, round(L / (module or M.GONDEL_MODULE * MOD))); b = L / k
    for j in range(k): vak(p0 + u * (b * j), u, n, b, d, fams, **kw)
    return k, b
FAM = {'schap-drank': ['fles', 'fles', 'blik'], 'schap-snack': ['zak'], 'schap-kruid': ['doos', 'blik', 'doos'], 'schap-huis': ['flacon', 'flacon', 'doos']}

# drankwand langs de tussenwand (enkelzijdig, achterwand tegen de wand)
DW = M.DRANKWAND; dx0 = DW['x'][0]; dd = DW['x'][1] - dx0
doos(B, (dx0, 0, DW['z'][0]), (DW['x'][1], DW['h'], DW['z'][1]), 'kleur:wit')
k, b = vakken((dx0, DW['z'][1]), (0, -1), (1, 0), DW['z'][1] - DW['z'][0], dd, ['wijn', 'wijn', 'fles', 'blik'])
for j in range(k + 1): z = DW['z'][1] - b * j; doos(BI, (dx0, 0, z - 0.015), (DW['x'][1] + 0.01, DW['h'] + 0.02, z + 0.015), 'kleur:schaptop', zonder=('-x',))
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
        xa, xb = cx - hd, cx + hd; Lg = z1 - z0
        doos(B, (xa, 0, z0 - kp), (xb, gh, z1 + kp), 'kleur:wit')
        k, b = vakken((cx - 0.03, z0), (0, 1), (-1, 0), Lg, hd - 0.03, FAM[fam[r]])
        vakken((cx + 0.03, z1), (0, -1), (1, 0), Lg, hd - 0.03, FAM[fam[r + 1]])
        for j in range(k + 1): z = z0 + b * j; doos(BI, (xa, 0, z - 0.015), (xb, gh + 0.03, z + 0.015), 'kleur:schaptop')      # staanders
        for buiten, za, zb in ((-1, z0 - kp, z0), (1, z1, z1 + kp)):
            lokaal = bi == 0 and r == 0 and buiten == -1                     # de kopstelling van de binnenfoto: zuidkant van rij 0, aan de achtergang
            zr = z0 if buiten < 0 else z1                                    # achterkant van de kopstelling = kopse kant van de gondel
            p0, u = ((xb, zr), (-1, 0)) if buiten < 0 else ((xa, zr), (1, 0))
            vak(p0, u, (0, buiten), 1.0, kp - 0.03, ['sterk'] if lokaal else RND.choice([['doos', 'blik'], ['fles'], ['zak'], ['flacon']]))
            for x_, uit in ((xa, -1), (xb, 1)):                              # zijpanelen (hout; bij de binnenfoto met U-logo aan de chipskant)
                regio = 'hout-u' if (lokaal and uit > 0) else 'kleur:hout'
                BI.vlak([(x_ + uit * 0.002, 0, za), (x_ + uit * 0.002, 0, zb), (x_ + uit * 0.002, gh + 0.03, zb), (x_ + uit * 0.002, gh + 0.03, za)], regio, (uit, 0, 0))
            zf = za if buiten < 0 else zb
            if lokaal: kaart(BI, Vector(p0), Vector(u), Vector((0, buiten)), 0.02, 0.98, kp - 0.12, gh, gh + 0.22, 'kop-kist')
            else: kaart(BI, Vector(p0), Vector(u), Vector((0, buiten)), 0.0, 1.0, kp - 0.01, gh + 0.03, gh + 0.3, 'kop-header')
            if (bi == 0 and buiten < 0) or (bi == 1 and buiten > 0):          # rayonborden aan de buitenkant van elk blok
                zb_ = zf + buiten * 0.03; b_ = M.RAYONBORD['b']
                if not TEL or lokaal: rayonbord(xb - 0.25, xb - 0.25 + b_, zb_, buiten, borden[r + 1])
                if r == 0 and not TEL: rayonbord(xa + 0.25 - b_, xa + 0.25, zb_, buiten, borden[0])
        if bi == 0 and r == 0: BW.append(('kopstelling-lokaal', (cx, 0, z0 - kp - 1.4), 0.0))
# koelwand langs de westgevel: open koelmeubels (trapsgewijze legborden, verlichte achterwand, kap met lichtstrook)
KW = M.KOELWAND; kxa, kxb = KW['x']; kd = kxb - kxa - 0.05; kL = KW['z'][1] - KW['z'][0]
doos(B, (kxa, 0, KW['z'][0]), (kxb, KW['h'], KW['z'][1]), 'kleur:wit')
k, b = vakken((kxb - 0.05, KW['z'][0]), (0, 1), (-1, 0), kL, kd, ['zuivel', 'zuivel', 'doos', 'blik'], module=1.25 * MOD, niveaus=KOEL_NIVEAUS, top=1.95,
              achter='koel-achter', plint='kleur:koelwit', trap=0.1)
for j in range(k + 1):                                                   # zijwanden tussen de meubels
    z = KW['z'][0] + b * j; doos(BI, (kxa + 0.05, 0, z - 0.02), (kxb, 2.25, z + 0.02), 'kleur:koelwit', zonder=('+x',))
doos(BI, (kxa + 0.25, 1.95, KW['z'][0]), (kxb, 2.25, KW['z'][1]), {'-x': 'kleur:koelwit', 'boven': 'kleur:koelwit', 'onder': 'kleur:koelwit'}, onder=True, zonder=('+x', '-z', '+z'))
for j in range(k): kaart(BI, Vector((kxb, KW['z'][0] + b * j)), Vector((0, 1)), Vector((-1, 0)), 0, b, kxb - kxa - 0.25 + 0.002, 1.95, 2.25, 'koel-kap')
(LI if not TEL else BI).vlak([(kxa + 0.3, 1.949, KW['z'][0]), (kxa + 0.3, 1.949, KW['z'][1]), (kxa + 0.4, 1.949, KW['z'][1]), (kxa + 0.4, 1.949, KW['z'][0])], 'kleur:led', (0, -1, 0))
# groente: kratten schuin op eilanden en een rek langs de westgevel, met hobbelige bergen (raster 3 × 3, de binnenste punten omhoog)
def krat(xf, rich, diep, za, zb, yf, yb, cel):
    n_ = 1 if TEL else 3; u0, v0 = (cel % 4) / 4, 0.5 if cel < 4 else 0.0
    def P(i, j):
        h = 0.0 if TEL or i in (0, n_) or j in (0, n_) else RND.uniform(0.04, 0.1)
        return Vector((xf + rich * diep * i / n_, yf + (yb - yf) * i / n_ + h, za + (zb - za) * j / n_))
    def UV(i, j): return regio_uv('groente', u0 + 0.25 * (0.08 + 0.84 * j / n_), v0 + 0.5 * (0.08 + 0.84 * i / n_))
    for i in range(n_):
        for j in range(n_):
            q4(BI, [P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)], [UV(i, j), UV(i, j + 1), UV(i + 1, j + 1), UV(i + 1, j)], (0, 1, 0))
    if not TEL: BI.vlak([(xf, yf - 0.1, za), (xf, yf - 0.1, zb), (xf, yf + 0.06, zb), (xf, yf + 0.06, za)], 'kleur:hout', (-rich, 0, 0))
for e in M.GROENTE_EILAND:
    (x0, x1), (z0, z1) = e['x'], e['z']; xm = (x0 + x1) / 2
    blok((x0, 0, z0), (x1, 0.6, z1), 'kleur:hout', boven=False)
    BI.vlak([(xm - 0.05, 0.6, z0), (xm + 0.05, 0.6, z0), (xm + 0.05, 0.6, z1), (xm - 0.05, 0.6, z1)], 'kleur:hout', (0, 1, 0))
    nk = round((z1 - z0) / 0.75)
    for side, xf in ((1, x0), (-1, x1)):
        for j in range(nk): krat(xf, side, (x1 - x0) / 2 - 0.05, z0 + (z1 - z0) * j / nk, z0 + (z1 - z0) * (j + 1) / nk, 0.66, 0.98, RND.randrange(8))
GW = M.GROENTEWAND; gx0, gx1 = GW['x']; gz0, gz1 = GW['z']; nk = round((gz1 - gz0) / 0.7)
blok((gx0, 0, gz0), (gx1, 0.55, gz1), 'kleur:hout', boven=False); doos(B, (gx0, 0, gz0), (gx1, GW['h'], gz1), 'kleur:wit')
BI.vlak([(gx0 + 0.45, 0.8, gz0), (gx0 + 0.45, 0.8, gz1), (gx0 + 0.45, 1.06, gz1), (gx0 + 0.45, 1.06, gz0)], 'kleur:hout', (-1, 0, 0))
for j in range(nk):
    za, zb = gz0 + (gz1 - gz0) * j / nk, gz0 + (gz1 - gz0) * (j + 1) / nk
    krat(gx0, 1, 0.5, za, zb, 0.6, 0.82, RND.randrange(8)); krat(gx0 + 0.47, 1, 0.5, za, zb, 1.12, 1.38, RND.randrange(8))
BW.append(('groente', (19.6, 0, 8.6), -math.pi / 2))
# diepvrieskisten: witte bak, inhoud op 0,5 m, glazen deksel (pc)
for e in M.DIEPVRIES:
    (x0, x1), (z0, z1) = e['x'], e['z']; r_ = 0.08
    blok((x0, 0, z0), (x1, 0.9, z1), 'kleur:koelwit', boven=False)
    BI.vlak([(x0 + r_, 0.5 if not TEL else 0.85, z0 + r_), (x1 - r_, 0.5 if not TEL else 0.85, z0 + r_), (x1 - r_, 0.5 if not TEL else 0.85, z1 - r_), (x0 + r_, 0.5 if not TEL else 0.85, z1 - r_)], 'diepvries', (0, 1, 0))
    if not TEL:
        for (ax, az), (bx, bz), uit in (((x0 + r_, z0 + r_), (x1 - r_, z0 + r_), (0, 0, 1)), ((x1 - r_, z0 + r_), (x1 - r_, z1 - r_), (-1, 0, 0)),
                                        ((x1 - r_, z1 - r_), (x0 + r_, z1 - r_), (0, 0, -1)), ((x0 + r_, z1 - r_), (x0 + r_, z0 + r_), (1, 0, 0))):
            BI.vlak([(ax, 0.5, az), (bx, 0.5, bz), (bx, 0.9, bz), (ax, 0.9, az)], 'kleur:koelwit', uit)
        for xa_, xb_, za_, zb_ in ((x0, x1, z0, z0 + r_), (x0, x1, z1 - r_, z1), (x0, x0 + r_, z0 + r_, z1 - r_), (x1 - r_, x1, z0 + r_, z1 - r_)):
            BI.vlak([(xa_, 0.9, za_), (xb_, 0.9, za_), (xb_, 0.9, zb_), (xa_, 0.9, zb_)], 'kleur:koelwit', (0, 1, 0))
        GB._zet([Vector((x0 + r_, 0.88, z0 + r_)), Vector((x1 - r_, 0.88, z0 + r_)), Vector((x1 - r_, 0.88, z1 - r_)), Vector((x0 + r_, 0.88, z1 - r_))],
                [glas_uv(GLAS_HELDER, 0, 0), glas_uv(GLAS_HELDER, 1, 0), glas_uv(GLAS_HELDER, 1, 1), glas_uv(GLAS_HELDER, 0, 1)])
# vers langs de achtergevel: toonbanken met onderpaneel, schalen achter een schuin glas (pc) en een glazen legplank
tz0, tz1 = M.TOONBANK_Z
for naam, t, regio in (('toonbank-slager', M.SLAGER, 'slager'), ('toonbank-vis', M.VIS, 'vis')):
    (x0, x1) = t['x']; blok((x0, 0, tz0), (x1, 0.9, tz1), {'zij': 'kleur:koelwit', 'boven': 'kleur:koelwit'}, zonder=('+z',))
    doos(B, (x0, 0, tz0), (x1, M.TOONBANK_H, tz1), 'kleur:wit')
    nm = max(1, round((x1 - x0) / 2.75)); bm = (x1 - x0) / nm; p0 = Vector((x0, tz1)); u = Vector((1, 0)); n = Vector((0, 1))
    for j in range(nm):
        kaart(BI, p0, u, n, j * bm, (j + 1) * bm, 0.0, 0.0, 0.9, regio + '-voor')
        plat(BI, p0, u, n, j * bm, (j + 1) * bm, -0.75, -0.04, 0.93, regio + '-waar')
    plat(BI, p0, u, n, 0, x1 - x0, -1.1, -0.75, 1.0, 'kleur:koelwit')
    for x_, uit in ((x0, -1), (x1, 1)): BI.vlak([(x_, 0.9, tz0), (x_, 0.9, tz1), (x_, 1.0, tz1 - 0.35), (x_, 1.0, tz0)], 'kleur:koelwit', (uit, 0, 0))
    if not TEL:
        for P in ([(x0, 0.93, tz1 - 0.02), (x1, 0.93, tz1 - 0.02), (x1, 1.38, tz1 - 0.36), (x0, 1.38, tz1 - 0.36)], [(x0, 1.38, tz1 - 0.36), (x1, 1.38, tz1 - 0.36), (x1, 1.38, tz1 - 0.8), (x0, 1.38, tz1 - 0.8)]):
            GB._zet([Vector(p) for p in P], [glas_uv(GLAS_HELDER, 0, 0), glas_uv(GLAS_HELDER, 1, 0), glas_uv(GLAS_HELDER, 1, 1), glas_uv(GLAS_HELDER, 0, 1)])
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
N.object('winkel-vast', (0, 0, 0), wortel); GL.object('glas', (0, 0, 0), wortel, M_GLAS); _bv = BI.object('binnen-vast', (0, 0, 0), wortel, M_BINNEN)
LI.object('binnen-licht', (0, 0, 0), _bv, M_LICHT); GB.object('binnen-glas', (0, 0, 0), _bv, M_GLAS)
for naam, p_, ry in BW: leeg(naam, p_, wortel, rot_y=ry)
bo = B.object('botsing', (0, 0, 0), wortel, M_ONZ); lo = L.object('loopvlak', (0, 0, 0), wortel, M_ONZ)
leeg('ingang', (sum(D['x']) / 2, 0.0, O[9][1] + 1.5), wortel)
for k, (x, z) in enumerate([(1.25 + 2.5 * j, 35.9) for j in (0, 4)] + [(1.25 + 2.5 * j, 30.0) for j in (2, 8)]):
    leeg(f'parkeren-{k + 1}', (x, 0.0 + PY, z), wortel, rot_y=0.0 if z > 33 else math.pi)
leeg('winkelwagens', ((wx0 + wx1) / 2, 0.0, (wz0 + wz1) / 2), wortel)
leeg('binnen', (sum(M.VERKOOP['x']) / 2, 0.0, sum(M.VERKOOP['z']) / 2), wortel)
tri = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH' and o.name not in ('botsing', 'loopvlak'))
_dr = lambda nm: sum(len(p.vertices) - 2 for p in bpy.data.objects[nm].data.polygons) if nm in bpy.data.objects else 0
print(f"MAAT binnen: driehoeken binnen-vast {_dr('binnen-vast')}, licht {_dr('binnen-licht')}, glas {_dr('binnen-glas')}, botsdozen {len(B.f) // 6}")
xs = [v[0] for v in N.v]; zs = [v[2] for v in N.v]
print(f"MAAT {'tel' if TEL else 'pc'}: vlakken {tri}, X {min(xs):.2f}..{max(xs):.2f}, Z {min(zs):.2f}..{max(zs):.2f}, deuren {DEUR_S}")
bpy.ops.export_scene.gltf(filepath=UIT, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=True, export_normals=True,
                          export_animations=False, export_extras=False)
print('geschreven', UIT)
