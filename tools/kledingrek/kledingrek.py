# Rijdend kledingrek met spijkerbroeken (wachtrij nr. 24, 6-12), en één losse spijkerbroek op een hanger.
#   blender -b --factory-startup -P tools/kledingrek/kledingrek.py -- <kledingrek.json> <atlas.png> <los.png> <rek.glb> <broek.glb>
# Gebouwd met de gedeelde vormen (tools/bouwstenen/vormen.py). Assen: x langs de stang, y omhoog, z = diepte van het rek; onderkant
# (de wieltjes) op y = 0. Je duwt het rek vanaf de -x-kant (de staanders daar zijn de duwgreep) in de richting +x.
# Zuinig (R17): één broekvorm (sjabloon) met varianten. Kleur en wassing zitten in één textuuratlas (8 vakken, denim.py), model
# (pijpbreedte) en lengte in de vorm; alle broeken zijn samen één mesh met één materiaal (één tekenopdracht), alle hangers en het
# frame samen één mesh (chroom + zwarte kunststof: twee tekenopdrachten). De vier zwenkwielen zijn eigen knopen met één gedeelde mesh.
# Knopen in kledingrek.glb:
#   "rek" (frame, haken en hangers), "broeken" (alle spijkerbroeken), "wiel-1..4" (zwenkwiel; het draaipunt = de zwenkas onder de voet,
#   draaien om de eigen y-as = zwenken; het wiel rolt langs x), "greep-rechts", "greep-links" (op de twee staanders aan de -x-kant, 1,15 m hoog: daar duw je),
#   "stang" (midden van de bovenkant van de hangstang), "botsing" (onzichtbare doos om het geheel, materiaal "onzichtbaar", R5/R15).
# Knopen in spijkerbroek.glb (de broek van "los" op dezelfde hanger, voorkant +z, onderkant op y = 0):
#   "broek", "hanger", "haak" (waar de haak op een stang rust: de binnenkant bovenin de haak).
import bpy, bmesh, sys, os, math, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'bouwstenen'))
from vormen import *
from mathutils import Vector, Matrix
arg = sys.argv[sys.argv.index('--') + 1:]; SPEC, ATLAS, LOSTEX, OUT, LOSOUT = arg[:5]
S = json.load(open(SPEC, encoding='utf8')); R, H, B = S['rek'], S['hanger'], S['broek']
UB, UL, NSEG = B['uv_breed'], B['uv_lang'], B['segmenten']
Y0 = B['pijp_begin']; TS = B['pijp_t']

# ---------- de broekvorm ----------
def pijp_w(m, t):
    P = [(0, m['dij']), (0.12, m['dij'] * 0.97), (0.45, m['knie']), (1.0, m['zoom'])]
    for (a, wa), (b, wb) in zip(P, P[1:]):
        if t <= b: return wa + (wb - wa) * (t - a) / (b - a)
    return P[-1][1]
def se(j):
    """Afgeronde rechthoek (superellips) als doorsnede: (cos, sin) per hoekpunt; j = 0 is de buitenkant (+x)."""
    a = 2 * math.pi * j / NSEG; c, s = math.cos(a), math.sin(a)
    return math.copysign(abs(c) ** 0.6, c), math.copysign(abs(s) ** 0.6, s)
def lijf_op(y):
    L = B['lijf']
    for (ya, wa, da), (yb, wb, db) in zip(L, L[1:]):
        if yb <= y <= ya: f = (ya - y) / (ya - yb); return wa + (wb - wa) * f, da + (db - da) * f
    return L[-1][1], L[-1][2]
SJ = B['modellen'][B['sjabloon']['model']]
def uv(x, y): return (0.5 + x / UB, 1 + y / UL)

def broek(bm, uvl, model, binnenbeen, vak, T, zwaai=0.0, binnen_uv=None):
    """Eén spijkerbroek in de assen van de broek (x = breedte, y = 0 bovenkant tailleband, z = voorkant), met T(p) -> spel-assen.
    vak = (kolom, rij) in de atlas of None (de hele textuur). zwaai: de pijpen buigen iets naar voren/achteren (m)."""
    m = B['modellen'][model]; hem = -0.29 - binnenbeen; hem_sj = -0.29 - B['sjabloon']['binnenbeen']
    def VUV(u, v):
        if vak is None: return (u, v)
        return ((vak[0] + u) / 4, (vak[1] + v) / 2)
    def ring(cx, hw, hd, y, cx_sj, hw_sj, y_sj, dz=0.0):
        vs, us = [], []
        for j in range(NSEG):
            c, s = se(j); vs.append(bm.verts.new(G(*T(Vector((cx + hw * c, y, hd * s + dz))))))
            us.append(VUV(*uv(cx_sj + hw_sj * c, y_sj)))
        return vs, us
    def band(a, b):
        (va, ua), (vb, ub) = a, b
        for j in range(NSEG):
            k = (j + 1) % NSEG; f = bm.faces.new((va[j], va[k], vb[k], vb[j]))
            for l, q in zip(f.loops, (ua[j], ua[k], ub[k], ub[j])): l[uvl].uv = q
    def dop(r, omlaag):
        vs = r[0] if not omlaag else list(reversed(r[0])); f = bm.faces.new(vs)
        bu = VUV(*uv(-0.25, -1.0))
        for l in f.loops: l[uvl].uv = bu
    # lijf (tailleband tot het kruis)
    ringen = []
    for y, hw, hd in B['lijf']:
        ringen.append(ring(0, hw, hd, y, 0, hw, y))
    for a, b in zip(ringen, ringen[1:]): band(a, b)
    dop(ringen[0], False)
    # twee pijpen
    for s in (-1, 1):
        rr = []
        for t in TS:
            w = pijp_w(m, t); wsj = pijp_w(SJ, t)
            if t == 0:   # bovenaan sluit de pijp aan op het lijf: niet breder dan de heup (anders een richeltje)
                hw0 = lijf_op(Y0)[0] - 0.003; w = min(w, hw0); wsj = min(wsj, hw0)
            y = Y0 + (hem - Y0) * t; ysj = Y0 + (hem_sj - Y0) * t
            hd = B['pijp_diep'][0] + (B['pijp_diep'][1] - B['pijp_diep'][0]) * t
            rr.append(ring(s * (w / 2 + 0.003), w / 2, hd, y, s * (wsj / 2 + 0.003), wsj / 2, ysj, zwaai * math.sin(math.pi * t * 0.9)))
        for a, b in zip(rr, rr[1:]): band(a, b)
        dop(rr[-1], True)

# ---------- de hanger (broekhanger met twee klemmen, haak van verchroomd draad) ----------
HAAK_C = 0.034 + 0.006 + H['steel'] + 0.94 * H['haak_r']   # midden van de haakboog boven de bovenkant van de broek (assen van de broek)
def hanger(bk, bc, T):
    """bk: bmesh voor de kunststof delen, bc: bmesh voor de haak (chroom). Assen van de broek."""
    def blok(bm, lo, hi):
        P = [Vector((x, y, z)) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]
        v = [bm.verts.new(G(*T(p))) for p in P]
        for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)): bm.faces.new([v[i] for i in f])
    hb = H['breed'] / 2
    blok(bk, (-hb, 0.028, -0.004), (hb, 0.040, 0.004))                               # balkje
    for s in (-1, 1):                                                               # twee klemmen om de tailleband
        cx = s * H['clip_z']; blok(bk, (cx - 0.015, -H['knijp'], -0.012), (cx + 0.015, 0.028, 0.012))
    # haak: recht omhoog uit het midden van het balkje, dan een boog over de stang (rond het midden HAAK_C)
    r, d = H['haak_r'], H['draad']
    pad = [Vector((0, 0.036, 0))] + [Vector((r * math.cos(math.radians(a)), HAAK_C + r * math.sin(math.radians(a)), 0)) for a in range(-70, 231, 30)]
    pad[0].x = pad[1].x
    ring_n = 5; prev = None
    for i, p in enumerate(pad):
        t = (pad[min(i + 1, len(pad) - 1)] - pad[max(i - 1, 0)]).normalized(); u = Vector((0, 0, 1)); v = t.cross(u).normalized()
        cur = [bc.verts.new(G(*T(p + u * (d * math.cos(2 * math.pi * j / ring_n)) + v * (d * math.sin(2 * math.pi * j / ring_n))))) for j in range(ring_n)]
        if prev:
            for j in range(ring_n): bc.faces.new((prev[j], prev[(j + 1) % ring_n], cur[(j + 1) % ring_n], cur[j]))
        prev = cur

def transform(pos, yaw):
    """Assen van de broek -> spel-assen: de breedte van de broek dwars op de stang (langs z), de voorkant naar +x, dan yaw om y."""
    def T(p):
        q = Vector((p.x, p.y, p.z)); a = math.pi / 2 + yaw
        x = q.x * math.cos(a) + q.z * math.sin(a); z = -q.x * math.sin(a) + q.z * math.cos(a)
        return (pos[0] + x, pos[1] + q.y, pos[2] + z)
    return T

leeg_scene()
m_chroom = mat('chroom', (0.80, 0.80, 0.80), 0.22, 1.0); m_kunst = mat('kunststof', (0.025, 0.025, 0.027), 0.55)
m_denim = mat('denim', (1, 1, 1), 0.92, textuur=ATLAS); m_onz = mat('onzichtbaar', (1, 0, 1), 1.0)

# ================= het rek =================
W = wortel('kledingrek')
X = R['stang_lengte'] / 2; HY = R['stang_hoogte']; r = R['buis']; ZS = R['staander_z']; VY = R['voet_y']
buizen = []
for x in (-X, X):
    for z in (-ZS, ZS): buizen.append(langs('staander', [(x, VY, z), (x, HY, z)], r, seg=12))
    buizen.append(langs('dwars', [(x, HY, -ZS - r), (x, HY, ZS + r)], r, seg=12))
    buizen.append(langs('voet', [(x, VY, -R['voet_z']), (x, VY, R['voet_z'])], r, seg=12))
for z in (-ZS, ZS): buizen.append(langs('onder', [(-X, VY, z), (X, VY, z)], r, seg=12))
buizen.append(langs('stang', [(-X, HY, 0), (X, HY, 0)], r, seg=12))
for o in buizen: o.data.materials.append(m_chroom)

# hangers en broeken
bk = bmesh.new(); bc = bmesh.new(); bb = bmesh.new(); uvl = bb.loops.layers.uv.new('UVMap')
rail_top = HY + r; yc = rail_top + H['draad'] - H['haak_r']; ytop = yc - HAAK_C
N = len(S['broeken']); x0 = -0.62
for i, (vak, model, bb_len) in enumerate(S['broeken']):
    x = x0 + 1.24 * i / (N - 1) + 0.006 * math.sin(i * 2.7); yaw = math.radians(4.5 * math.sin(i * 1.1 + 0.4))
    T = transform((x, ytop, 0), yaw)
    broek(bb, uvl, model, bb_len, (vak % 4, vak // 4), T, zwaai=0.012 * math.sin(i * 1.9 + 1))
    hanger(bk, bc, T)
o_broeken = object_van('broeken', bb, 50, ouder=W, materiaal=m_denim)
o_kunst = object_van('hangers', bk, 30, materiaal=m_kunst, glad=False); o_haak = object_van('haken', bc, 60, materiaal=m_chroom)
rek = voeg(buizen + [o_haak, o_kunst], 'rek'); rek.parent = W

# zwenkwielen: één mesh, vier knopen; het draaipunt is de zwenkas (bovenkant van het wiel-plaatje, tegen de onderkant van de voet)
zy = R['zwenk_y']; wr = R['wiel_d'] / 2; wb = R['wiel_breed'] / 2; ay = -(zy - wr); nl = -R['naloop']
wb_m = bmesh.new()
def kblok(lo, hi):
    P = [(x, y, z) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]; v = [wb_m.verts.new(G(*p)) for p in P]
    for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)): wb_m.faces.new([v[i] for i in f])
kblok((-0.022, -0.004, -0.022), (0.022, 0, 0.022))                                   # plaatje
for s in (-1, 1): kblok((nl - 0.012, ay - 0.008, s * 0.0165 - 0.002), (0.010, -0.004, s * 0.0165 + 0.002))   # vork (de as van het wiel loopt langs z: het rolt langs x)
wiel_vorm = object_van('wielvorm', wb_m, 30, glad=False)
wiel_band = langs('band', [(nl, ay, -wb), (nl, ay, wb)], wr, seg=16)
wiel = voeg([wiel_vorm, wiel_band], 'wiel-1'); wiel.data.materials.clear(); wiel.data.materials.append(m_kunst); wiel.parent = W
wielen = [wiel]
for i, (x, z) in enumerate([(-X, -R['wiel_z']), (-X, R['wiel_z']), (X, -R['wiel_z']), (X, R['wiel_z'])]):
    o = wiel if i == 0 else bpy.data.objects.new('wiel-%d' % (i + 1), wiel.data)
    if i: sc().collection.objects.link(o); o.parent = W
    # in rust staan de wielen naar binnen gedraaid (geparkeerd): dan steekt er niets buiten het frame, ook niet aan de duwkant waar je voeten staan
    o.location = G(x, zy, z); o.rotation_euler = (0, 0, math.pi if x < 0 else 0)
    wielen.append(o)

gy = R['greep_y']
leeg('greep-rechts', (-X, gy, ZS), W); leeg('greep-links', (-X, gy, -ZS), W); leeg('stang', (0, rail_top, 0), W)
mn, mx = doos([o for o in meshes()])
bz = bmesh.new(); P = [(x, y, z) for x in (mn.x, mx.x) for y in (0.0, mx.y) for z in (mn.z, mx.z)]; v = [bz.verts.new(G(*p)) for p in P]
for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)): bz.faces.new([v[i] for i in f])
object_van('botsing', bz, ouder=W, materiaal=m_onz, glad=False)
bpy.context.view_layer.update()
zicht = [o for o in meshes() if o.name != 'botsing']
mn, mx = doos(zicht)
tri_b = driehoeken([o_broeken]); tri_r = driehoeken([rek]); tri_w = driehoeken([wiel])
massa = R['massa_rek'] + N * B['massa']
print('MAAT kledingrek: %.0f x %.0f x %.0f mm (b x h x d), onderkant %.4f | stang bovenkant %.3f m | broeken %d (onderkant broeken %.3f-%.3f m) | driehoeken: broeken %d, rek+hangers %d, wiel %d x 4 = totaal %d | massa %.1f kg' % (
    (mx.x - mn.x) * 1000, (mx.y - mn.y) * 1000, (mx.z - mn.z) * 1000, mn.y, rail_top, N,
    min(ytop - 0.29 - b[2] for b in S['broeken']), max(ytop - 0.29 - b[2] for b in S['broeken']), tri_b, tri_r, tri_w, tri_b + tri_r + 4 * tri_w, massa))
schrijf(OUT, texcoords=True)

# ================= losse spijkerbroek op een hanger =================
leeg_scene()
m_chroom = mat('chroom', (0.80, 0.80, 0.80), 0.22, 1.0); m_kunst = mat('kunststof', (0.025, 0.025, 0.027), 0.55)
m_denim = mat('denim', (1, 1, 1), 0.92, textuur=LOSTEX)
vak, model, bb_len = S['los']; hem = -0.29 - bb_len
T = lambda p: (p.x, p.y - hem, p.z)    # voorkant +z, onderkant (de zoom) op y = 0
W = wortel('spijkerbroek')
bb = bmesh.new(); uvl = bb.loops.layers.uv.new('UVMap'); broek(bb, uvl, model, bb_len, None, T)
object_van('broek', bb, 50, ouder=W, materiaal=m_denim)
bk = bmesh.new(); bc = bmesh.new(); hanger(bk, bc, T)
hg = voeg([object_van('h', bk, 30, materiaal=m_kunst, glad=False), object_van('haakvorm', bc, 60, materiaal=m_chroom)], 'hanger'); hg.parent = W
leeg('haak', T(Vector((0, HAAK_C + H['haak_r'] - H['draad'], 0))), W)
mn, mx = doos()
print('MAAT spijkerbroek: %.0f x %.0f x %.0f mm (b x h x d), onderkant %.4f | haak op %.3f m | driehoeken %d | massa %.2f kg' % (
    (mx.x - mn.x) * 1000, (mx.y - mn.y) * 1000, (mx.z - mn.z) * 1000, mn.y, HAAK_C + H['haak_r'] - H['draad'] - hem, driehoeken(), B['massa'] + 0.05))
schrijf(LOSOUT, texcoords=True)
