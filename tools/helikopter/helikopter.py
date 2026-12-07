# "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/helikopter/helikopter.py -- <uit.glb> <atlas.png> [pc|tel]
# (bouwen: sh tools/helikopter/bouw.sh <werkmap> <node_modules>; maten, vlakken en beschildering: maten.py en beschildering.py)
#
# Reddingshelikopter van de Sécurité Civile ("Dragon"): Airbus (Eurocopter) EC145 = BK117 C-2, geel met rood (wachtrij nr. 27, 6-12).
# Geen bruikbaar vrij model gevonden (Sketchfab 6-12: alleen EC135's met een ommantelde staartrotor, een MD902 en AI-modellen), dus zelf gebouwd
# naar de officiële maten (maten.py) en foto's van F-ZBPH, F-ZBPO en F-ZBQG.
#   pc : de volle uitvoering: ramen doorzichtig (glas, dubbelzijdig), interieur (bekleding, vloer, stoelen, dashboard), fijn net.
#   tel: de lichte uitvoering (en voor ver weg): grover net, ramen dicht (donker vlak in de atlas, geen doorzichtig materiaal), zelfde knopen.
# Eén atlas voor alles wat dicht is (materiaal 'romp'), dus één tekenopdracht per knoop die los moet kunnen bewegen.
#
# Knopen (spel-assen: x links, y omhoog, z naar voren; mast op x = 0, z = 0; onderkant sleden op y = 0):
#   romp                cabine, kap, staartboom, vin, stabilo, sleden, lier, interieur (staat stil)
# Kanten: links = +x, rechts = -x (de piloot, de lier en de staartrotor zitten rechts; de tankdop links).
#   rotor               hoofdrotor (4 bladen, naaf, gele kap); oorsprong op de as, 3,22 m hoog: draai om de eigen y-as
#   staartrotor         2 bladen rechts naast de vin; oorsprong op de naaf: draai om de eigen x-as
#   deur-piloot         rechts voor (de piloot zit rechts); scharnier aan de voorkant: open = rotation.y + 1,2
#   deur-voor-links     links voor; scharnier aan de voorkant: open = rotation.y - 1,2
#   schuifdeur-rechts / schuifdeur-links: open = position.z - 1,30 (eerst 6 cm naar buiten: position.x -/+ 0,06)
#   achterdeur-rechts / achterdeur-links (clamshell, de schuine achterkant onder de staartboom): scharnier aan de buitenrand voor:
#                       open = rotation.y + 1,7 (rechts) / - 1,7 (links)
#   zit-piloot, zit-naast, zit-achter-1..5   bovenkant zitting, kijkrichting = eigen +z (1 en 2 kijken naar achteren)
#   instap-piloot, instap-naast, instap-zij-rechts, instap-zij-links, instap-achter   op de grond bij de deur, kijkend naar de deur
#   lier                haak van de reddingslier (rechts boven de schuifdeur)
#   botsing             onzichtbare doos om romp en sleden (materiaal 'onzichtbaar', R5/R15); de staartboom zit boven hoofdhoogte
import bpy, bmesh, math, sys, os
from mathutils import Vector
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HIER, '..', 'bouwstenen')); sys.path.insert(0, HIER)
from vormen import G, mat, leeg, wortel, meshes, driehoeken, schrijf, leeg_scene
from maten import *

argv = sys.argv[sys.argv.index('--') + 1:]
UIT, ATLASPNG = argv[0], argv[1]; TEL = len(argv) > 2 and argv[2] == 'tel'
leeg_scene()
M_ROMP = mat('romp', (1, 1, 1), 0.5, textuur=ATLASPNG); M_ROMP.use_backface_culling = True
M_GLAS = None if TEL else mat('glas', (0.02, 0.03, 0.04), 0.12, alpha=0.6)
if M_GLAS: M_GLAS.use_backface_culling = False
M_ONZ = mat('onzichtbaar', (1, 0, 1), 1.0); M_ONZ.use_backface_culling = True

# ---------- hulpjes ----------
def pchip(xs, ys):
    """Monotone kubische interpolatie (geen overschot): xs oplopend."""
    n = len(xs); h = [xs[i + 1] - xs[i] for i in range(n - 1)]; d = [(ys[i + 1] - ys[i]) / h[i] for i in range(n - 1)]
    m = [d[0]] + [0.0] * (n - 2) + [d[-1]]
    for i in range(1, n - 1):
        if d[i - 1] * d[i] > 0: w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    def f(x):
        x = min(max(x, xs[0]), xs[-1]); i = max(0, min(n - 2, next((k for k in range(n - 1) if x <= xs[k + 1]), n - 2)))
        t = (x - xs[i]) / h[i]; t2, t3 = t * t, t * t * t
        return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1]
    return f
def doorsnede(tabel):
    t = sorted(tabel); zs = [s[0] for s in t]; fs = [pchip(zs, [s[k] for s in t]) for k in range(1, 5)]
    return lambda z: tuple(f(z) for f in fs)
def stations(zs_sleutel, grenzen, stap):
    """Stations van voor naar achter: de sleutels, alle grenzen (ramen, deuren) en tussenvullingen van hooguit 'stap'."""
    z = sorted(set([round(v, 4) for v in list(zs_sleutel) + [g for g in grenzen if min(zs_sleutel) < g < max(zs_sleutel)]]), reverse=True)
    uit = [z[0]]
    for a, b in zip(z, z[1:]):
        n = max(1, math.ceil((a - b) / stap - 1e-6))
        uit += [a - (a - b) * k / n for k in range(1, n + 1)]
    return uit
def se_x(hw, u, n): return hw * max(0.0, 1 - abs(u) ** n) ** (1 / n)

class Vorm:
    """Een net in spel-assen met per hoek een uv en per vlak een materiaal ('romp' of 'glas')."""
    def __init__(s): s.v = []; s.f = []
    def punt(s, p): s.v.append(Vector(p)); return len(s.v) - 1
    def vlak(s, idx, uv, m='romp', naar=None, richting=None):
        """naar: punt binnenin (de normaal wijst ervan af); richting: de normaal wijst die kant op."""
        if isinstance(uv[0], (int, float)): uv = [uv] * len(idx)
        idx, uv = list(idx), list(uv)
        if naar is not None or richting is not None:
            P = [s.v[i] for i in idx]; n = Vector()
            for a, b in zip(P, P[1:] + P[:1]): n += Vector(((a.y - b.y) * (a.z + b.z), (a.z - b.z) * (a.x + b.x), (a.x - b.x) * (a.y + b.y)))
            w = Vector(richting) if richting is not None else sum(P, Vector()) / len(P) - Vector(naar)
            if n.dot(w) < 0: idx, uv = idx[::-1], uv[::-1]
        s.f.append((tuple(idx), uv, m))
    def doos(s, lo, hi, vlak):
        lo, hi = Vector(lo), Vector(hi); P = [s.punt((hi.x if i & 1 else lo.x, hi.y if i & 2 else lo.y, hi.z if i & 4 else lo.z)) for i in range(8)]
        uv = uv_vlak(vlak); m = (lo + hi) / 2
        for q in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)): s.vlak([P[i] for i in q], uv, naar=m)
    def buis(s, pad, stralen, seg, vlak, dicht=(True, True), ruv=None):
        P = [Vector(p) for p in pad]; ringen = []; uv = uv_vlak(vlak)
        for i, p in enumerate(P):
            t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); up = Vector((0, 1, 0)) if abs(t.y) < 0.9 else Vector((1, 0, 0))
            a = t.cross(up).normalized(); b = a.cross(t).normalized(); r = stralen[i] if isinstance(stralen, (list, tuple)) else stralen
            ringen.append([s.punt(p + a * r * math.cos(2 * math.pi * j / seg) + b * r * math.sin(2 * math.pi * j / seg)) for j in range(seg)])
        for k, (A, B) in enumerate(zip(ringen, ringen[1:])):
            for j in range(seg): s.vlak((A[j], B[j], B[(j + 1) % seg], A[(j + 1) % seg]), uv_vlak(ruv[k]) if ruv else uv, naar=(P[k] + P[k + 1]) / 2)
        if dicht[0]: s.vlak(ringen[0], uv, richting=P[0] - P[1])
        if dicht[1]: s.vlak(ringen[-1], uv, richting=P[-1] - P[-2])
    def prisma(s, poly, x0, x1, zij=None, vlak='geel'):
        """Plaat met omtrek poly = [(z, y), ...] tussen x0 en x1. zij = True: de platte kanten met het zijaanzicht van de atlas."""
        A = [s.punt((x1, y, z)) for z, y in poly]; B = [s.punt((x0, y, z)) for z, y in poly]; uv = uv_vlak(vlak)
        s.vlak(A, [uv_zij(z, y, x1 > 0) for z, y in poly] if zij else uv, richting=(1, 0, 0))
        s.vlak(B, [uv_zij(z, y, x0 > 0) for z, y in poly] if zij else uv, richting=(-1, 0, 0))
        n = len(poly); opp = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n)); sg = 1 if opp > 0 else -1
        for i in range(n):
            ez, ey = poly[(i + 1) % n][0] - poly[i][0], poly[(i + 1) % n][1] - poly[i][1]
            s.vlak((A[i], B[i], B[(i + 1) % n], A[(i + 1) % n]), uv, richting=(0, -ez * sg, ey * sg))
    def object(s, naam, oorsprong=(0, 0, 0), ouder=None, hoek=35, extra_mat=None):
        o0 = Vector(oorsprong); bm = bmesh.new(); V = [bm.verts.new(G(*(p - o0))) for p in s.v]; uvl = bm.loops.layers.uv.new('UVMap')
        mats = ['romp'] + ([extra_mat] if extra_mat else [])
        for idx, uv, m in s.f:
            try: f = bm.faces.new([V[i] for i in idx])
            except ValueError: continue
            f.material_index = mats.index(m) if m in mats else 0
            for l, u in zip(f.loops, uv): l[uvl].uv = u
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        for f in bm.faces: f.smooth = True
        me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); me.set_sharp_from_angle(angle=math.radians(hoek))
        me.materials.append(M_ROMP)
        if extra_mat == 'glas': me.materials.append(M_GLAS)
        o = bpy.data.objects.new(naam, me); bpy.context.scene.collection.objects.link(o); o.location = G(*o0)
        if ouder: o.parent = ouder; o.matrix_parent_inverse = ouder.matrix_world.inverted()
        return o
def buiten(f_idx, V, as_y):
    """Zet de draairichting van een vlak zo dat de normaal van de as (0, as_y, z) af wijst."""
    a, b, c = (V[i] for i in f_idx[:3]); n = (b - a).cross(c - a); m = sum((V[i] for i in f_idx), Vector()) / len(f_idx)
    return f_idx if n.dot(Vector((m.x, m.y - as_y, 0))) >= 0 else f_idx[::-1]

# ---------- romp (cabine) ----------
SEC = doorsnede(ROMP); RIJ = RIJEN_TEL if TEL else RIJEN
GRENZEN = [v for d in (DEUR_PILOOT, RAAM_PILOOT, SCHUIFDEUR, RAAM_SCHUIF, RAAM_ACHTER) for v in d[:2]] + [3.10, 3.12, 3.58, 3.62]
ZS = stations([s[0] for s in ROMP], GRENZEN, 0.34 if TEL else 0.15)
ring_t = [0.0] + RIJ[1:-1] + [1.0] + RIJ[1:-1][::-1]           # bodem, linkerkant omhoog, dak, rechterkant omlaag
ring_k = [0] + [1] * (len(RIJ) - 2) + [0] + [-1] * (len(RIJ) - 2)
NR = len(ring_t)
def ringpunt(z, t, k, krimp=0.0):
    yb, yt, hw, n = SEC(z); yc, b = (yb + yt) / 2, (yt - yb) / 2; y = yb + t * (yt - yb); u = (y - yc) / b; x = k * se_x(hw, u, n)
    if krimp:                                       # naar binnen langs de normaal van de doorsnede
        gx = n * abs(x / hw) ** (n - 1) / hw * (1 if x >= 0 else -1); gy = n * abs(u) ** (n - 1) / b * (1 if u >= 0 else -1)
        L = math.hypot(gx, gy) or 1; x, y = x - krimp * gx / L, y - krimp * gy / L
    return Vector((x, y, z))
GRID = [[ringpunt(z, ring_t[j], ring_k[j]) for j in range(NR)] for z in ZS]
DIK = 0.035
BINNEN = [[ringpunt(z, ring_t[j], ring_k[j], DIK) for j in range(NR)] for z in ZS]

def soort(c, t):
    """Wat is het vlak met middelpunt c (t = hoogte als fractie van de doorsnede): ('romp'|deurnaam, glas?)"""
    x, y, z = c.x, c.y, c.z; zij = abs(x) > 0.5; L = x > 0
    if z < ACHTERDEUR[0] and y < ACHTERDEUR[1]: return ('achterdeur-links' if L else 'achterdeur-rechts'), False
    glas = ruit_voor(z, t) or (zij and any(in_vlak(r, z, y) for r in (RAAM_PILOOT, RAAM_SCHUIF, RAAM_ACHTER)))
    if zij and in_vlak(DEUR_PILOOT, z, y): return ('deur-voor-links' if L else 'deur-piloot'), glas
    if zij and in_vlak(SCHUIFDEUR, z, y): return ('schuifdeur-links' if L else 'schuifdeur-rechts'), glas
    return 'romp', glas

DELEN = {n: Vorm() for n in ('romp', 'deur-piloot', 'deur-voor-links', 'schuifdeur-rechts', 'schuifdeur-links', 'achterdeur-rechts', 'achterdeur-links')}
INTERIEUR = Vorm()
def uv_voor(vs, glas, links):
    if glas and TEL: return [uv_vlak('glas')] * len(vs)
    return [uv_zij(p.z, p.y, links) for p in vs]
cel = {}
for i in range(len(ZS) - 1):
    for j in range(NR):
        q = [GRID[i][j], GRID[i][(j + 1) % NR], GRID[i + 1][(j + 1) % NR], GRID[i + 1][j]]
        c = sum(q, Vector()) / 4; naam, glas = soort(c, (ring_t[j] + ring_t[(j + 1) % NR]) / 2); cel[i, j] = (naam, glas, c)
        V = DELEN[naam]; idx = [V.punt(p) for p in q]; yc = (SEC(c.z)[0] + SEC(c.z)[1]) / 2
        idx = list(buiten(idx, V.v, yc)); V.vlak(idx, uv_voor([V.v[k] for k in idx], glas, c.x >= 0), 'glas' if glas and not TEL else 'romp')
# neuspunt
nz, ny = NEUSPUNT; R = DELEN['romp']; top = R.punt((0, ny, nz))
for j in range(NR):
    a, b = R.punt(GRID[0][j]), R.punt(GRID[0][(j + 1) % NR]); idx = list(buiten([a, b, top], R.v, ny)); R.vlak(idx, [uv_zij(R.v[k].z, R.v[k].y, R.v[a].x + R.v[b].x >= 0) for k in idx])
# achterkant (onder de staartboom): ring op 72 % en een middelpunt; het deel onder y = 1,95 hoort bij de achterdeuren (links/rechts)
za, zm = ACHTER_Z; ylast = [(SEC(ZS[-1])[0] + SEC(ZS[-1])[1]) / 2]
ring2 = [Vector((p.x * 0.72, ylast[0] + (p.y - ylast[0]) * 0.72, za)) for p in GRID[-1]]; mid = Vector((0, ylast[0] + 0.02, zm))
for j in range(NR):
    p1, p2 = GRID[-1][j], GRID[-1][(j + 1) % NR]; r1, r2 = ring2[j], ring2[(j + 1) % NR]
    links = (p1.x + p2.x) / 2 > 0 or ((p1.x + p2.x) == 0 and j < NR // 2)
    for q in ([p1, p2, r2, r1], [r1, r2, mid]):
        c = sum(q, Vector()) / len(q); deur = c.y < ACHTERDEUR[1]
        D = DELEN[('achterdeur-links' if links else 'achterdeur-rechts')] if deur else DELEN['romp']
        idx = [D.punt(p) for p in q]; a, b, cc = q[0], q[1], q[2]
        if ((b - a).cross(cc - a)).z > 0: idx = idx[::-1]
        D.vlak(idx, [uv_zij(D.v[k].z, D.v[k].y, links) for k in idx])
        I = D if deur else INTERIEUR; ni = [I.punt(D.v[k] + Vector((0, 0, DIK))) for k in idx]; I.vlak(ni[::-1], uv_vlak('interieur'))

# binnenkant van de cabine: bekleding (zonder ramen en deuropeningen), randen van de openingen, binnenkant van de deuren
ZB = (ZS[-1], DEUR_PILOOT[1])
uvI = uv_vlak('interieur')
def binnenvlak(V, q, qn=None):
    idx = [V.punt(p) for p in q]; V.vlak(idx[::-1], uvI)
for i in range(len(ZS) - 1):
    for j in range(NR):
        naam, glas, c = cel[i, j]
        if not (ZB[0] <= c.z <= NEUS_Z) or (c.y < VLOER - 0.02 and c.z < ZB[1]): continue   # ook de neus van binnen dicht (door de voorruit zichtbaar)
        b4 = [BINNEN[i][j], BINNEN[i][(j + 1) % NR], BINNEN[i + 1][(j + 1) % NR], BINNEN[i + 1][j]]
        o4 = [GRID[i][j], GRID[i][(j + 1) % NR], GRID[i + 1][(j + 1) % NR], GRID[i + 1][j]]
        yc = (SEC(c.z)[0] + SEC(c.z)[1]) / 2
        if naam == 'romp' and not glas:
            V = INTERIEUR; idx = list(buiten([V.punt(p) for p in b4], V.v, yc)); V.vlak(idx[::-1], uvI)
            # randen naar elk buurvlak dat een opening is (raam of deur)
            for (di, dj, e) in ((0, -1, (0, 3)), (0, 1, (1, 2)), (-1, 0, (0, 1)), (1, 0, (3, 2))):
                nb = cel.get((i + di, (j + dj) % NR))
                if not nb or (nb[0] == 'romp' and not nb[1]) or not (ZB[0] <= nb[2].z <= NEUS_Z): continue
                a, b = e; q = [o4[a], o4[b], b4[b], b4[a]]; idx = [V.punt(p) for p in q]
                n = (q[1] - q[0]).cross(q[3] - q[0])
                if n.dot(nb[2] - (q[0] + q[1]) / 2) < 0: idx = idx[::-1]
                V.vlak(idx, uv_vlak('zwart' if nb[1] else 'interieur'))
        elif naam != 'romp':
            V = DELEN[naam]
            if glas: continue
            idx = list(buiten([V.punt(p) for p in b4], V.v, yc)); V.vlak(idx[::-1], uvI)
            for (di, dj, e) in ((0, -1, (0, 3)), (0, 1, (1, 2)), (-1, 0, (0, 1)), (1, 0, (3, 2))):
                nb = cel.get((i + di, (j + dj) % NR))
                if not nb or (nb[0] == naam and not nb[1]): continue
                a, b = e; q = [o4[a], o4[b], b4[b], b4[a]]; idx = [V.punt(p) for p in q]
                n = (q[1] - q[0]).cross(q[3] - q[0])
                if n.dot(nb[2] - (q[0] + q[1]) / 2) < 0: idx = idx[::-1]
                V.vlak(idx, uv_vlak('zwart') if nb[0] == naam else uvI)

# vloer (volgt de breedte van de cabine op vloerhoogte), dashboard, stoelen
def breedte_op(z, y, krimp=0.06):
    yb, yt, hw, n = SEC(z); yc, b = (yb + yt) / 2, (yt - yb) / 2; return se_x(hw, (y - yc) / b, n) - krimp
vz = [v for v in ZS if -1.80 <= v <= 2.80]
for a, b in zip(vz, vz[1:]):
    q = [(breedte_op(a, VLOER), VLOER, a), (-breedte_op(a, VLOER), VLOER, a), (-breedte_op(b, VLOER), VLOER, b), (breedte_op(b, VLOER), VLOER, b)]
    idx = [INTERIEUR.punt(p) for p in q]; INTERIEUR.vlak(idx, uv_vlak('vloer'), richting=(0, 1, 0))
INTERIEUR.doos((-0.62, 1.02, 2.95), (0.62, 1.45, 3.25), 'paneel')            # dashboard
INTERIEUR.doos((-0.08, VLOER, 2.70), (0.08, 1.16, 3.10), 'paneel')           # middenconsole
for naam, (x, y, z), rot in ZITTEN:
    r = 1 if rot == 0 else -1
    INTERIEUR.doos((x - 0.23, y - 0.09, z - 0.23), (x + 0.23, y, z + 0.23), 'stoel')
    INTERIEUR.doos((x - 0.23, y, z - r * 0.29), (x + 0.23, y + 0.62, z - r * 0.21), 'stoel')
    INTERIEUR.doos((x - 0.04, VLOER, z - 0.04), (x + 0.04, y - 0.09, z + 0.04), 'metaal')

# ---------- kap en staartboom ----------
KS = doorsnede(KAP); KZ = stations([s[0] for s in KAP], [], 0.45 if TEL else 0.22); NK = 14 if TEL else 24
def kring(z):
    yb, yt, hw, n = KS(z); yc, b = (yb + yt) / 2, (yt - yb) / 2; P = []
    for k in range(NK):
        th = 2 * math.pi * k / NK; c, s_ = math.cos(th), math.sin(th)
        P.append(Vector((hw * math.copysign(abs(c) ** (2 / n), c), yc + b * math.copysign(abs(s_) ** (2 / n), s_), z)))
    return P, yc
KR = [kring(z) for z in KZ]
for (A, ya), (B, yb_) in zip(KR, KR[1:]):
    for j in range(NK):
        q = [A[j], A[(j + 1) % NK], B[(j + 1) % NK], B[j]]; idx = [R.punt(p) for p in q]; idx = list(buiten(idx, R.v, (ya + yb_) / 2))
        links = sum(p.x for p in q) >= 0; R.vlak(idx, [uv_zij(R.v[k].z, R.v[k].y, links) for k in idx])
for (P, yc), dz in ((KR[0], 0.04), (KR[-1], -0.06)):
    m = R.punt((0, yc, P[0].z + dz))
    for j in range(NK):
        idx = [R.punt(P[j]), R.punt(P[(j + 1) % NK]), m]; a, b, c = (R.v[k] for k in idx)
        if ((b - a).cross(c - a)).z * dz < 0: idx = idx[::-1]
        R.vlak(idx, [uv_zij(R.v[k].z, R.v[k].y, (P[j].x + P[(j + 1) % NK].x) >= 0) for k in idx])

# ---------- vin, stabilo, staartrotorkast ----------
R.prisma(VIN, -0.045, 0.045, zij=True)
z1, z2 = STAB['z']; h = STAB['span'] / 2
R.prisma([(z1, STAB['y'] + 0.01), (z1 - 0.12, STAB['y'] + 0.045), (z2, STAB['y'] + 0.025), (z2, STAB['y'] - 0.005), (z1 - 0.12, STAB['y'] - 0.02), (z1, STAB['y'] - 0.01)], -h, h)
for s in (-1, 1):
    ez, ey = STAB['eind']['z'], STAB['eind']['y']
    R.prisma([(ez[0], 2.00), (ez[0] - 0.30, ey[1]), (ez[1], ey[1]), (ez[1] + 0.12, ey[0]), (ez[0] - 0.22, ey[0])], s * h - 0.018, s * h + 0.018)
sx = 1 if STAART[0] > 0 else -1
R.buis([(0.0, STAART[1], STAART[2]), (STAART[0] - sx * 0.10, STAART[1], STAART[2]), (STAART[0] - sx * 0.06, STAART[1], STAART[2])], [0.08, 0.075, 0.045], 8 if TEL else 12, 'geel')

# ---------- sleden, drijvers, lier, draadsnijders ----------
SEG = 6 if TEL else 10
for s in (-1, 1):
    x = s * (ECHT['sleden'] / 2 - 0.045)
    R.buis([(x, 0.10, -2.16), (x, 0.06, -2.06), (x, 0.045, -1.90), (x, 0.045, 1.85), (x, 0.07, 2.07), (x, 0.17, 2.23), (x, 0.32, 2.35)], 0.045, SEG, 'slede')
    for z1, z2 in ((-1.85, -0.35), (0.55, 1.75)):
        R.buis([(x * 0.985, 0.165, z1), (x * 0.985, 0.165, z1 + 0.10), (x * 0.985, 0.165, z2 - 0.10), (x * 0.985, 0.165, z2)], [0.035, 0.075, 0.075, 0.035], SEG, 'drijver')
for zc in (1.10, -1.15):
    pad = [(1.155, 0.05, zc), (1.13, 0.22, zc), (1.05, 0.40, zc), (0.85, 0.50, zc), (0.40, 0.525, zc), (-0.40, 0.525, zc), (-0.85, 0.50, zc), (-1.05, 0.40, zc), (-1.13, 0.22, zc), (-1.155, 0.05, zc)]
    R.buis(pad, 0.05, SEG, 'slede')
R.doos((-0.92, 2.22, 1.45), (-0.72, 2.42, 2.05), 'zwart')                       # reddingslier rechts boven de schuifdeur
R.buis([(-0.86, 2.38, 1.75), (-1.10, 2.38, 1.75), (-1.10, 2.24, 1.75)], 0.035, 6, 'zwart', dicht=(True, True))
R.prisma([(2.70, 2.44), (3.05, 2.44), (2.75, 2.69)], -0.012, 0.012)              # draadsnijder boven
R.prisma([(3.15, 0.74), (3.42, 0.82), (3.46, 0.52)], -0.012, 0.012)              # draadsnijder onder de neus
def kleur_laatste(V, n, vlak):
    for k in range(len(V.f) - n, len(V.f)): idx, uv, m = V.f[k]; V.f[k] = (idx, [uv_vlak(vlak)] * len(idx), m)
kleur_laatste(R, 10, 'rood')

# ---------- objecten ----------
W = wortel('helikopter')
romp = R.object('romp', extra_mat='glas' if not TEL else None, ouder=W)
# interieur in hetzelfde object als de romp (zelfde atlas: één tekenopdracht)
io = INTERIEUR.object('interieur', ouder=W)
bpy.ops.object.select_all(action='DESELECT'); romp.select_set(True); io.select_set(True); bpy.context.view_layer.objects.active = romp; bpy.ops.object.join()
yb0, yt0, hw0, n0 = SEC(DEUR_PILOOT[1])
SCHARNIER = {
    'deur-piloot': (-se_x(hw0, 0, n0), 1.50, DEUR_PILOOT[1]), 'deur-voor-links': (se_x(hw0, 0, n0), 1.50, DEUR_PILOOT[1]),
    'schuifdeur-rechts': (-0.865, 1.55, (SCHUIFDEUR[0] + SCHUIFDEUR[1]) / 2), 'schuifdeur-links': (0.865, 1.55, (SCHUIFDEUR[0] + SCHUIFDEUR[1]) / 2),
    'achterdeur-rechts': (-SEC(ACHTERDEUR[0])[2], 1.30, ACHTERDEUR[0]), 'achterdeur-links': (SEC(ACHTERDEUR[0])[2], 1.30, ACHTERDEUR[0]),
}
for naam, sp in SCHARNIER.items():
    DELEN[naam].object(naam, sp, ouder=W, extra_mat=('glas' if not TEL and any(m == 'glas' for _, _, m in DELEN[naam].f) else None))

# hoofdrotor: as op x = 0, z = 0; bladen op 45 graden (zoals een geparkeerde EC145)
RO = Vorm(); o = Vector((0, NAAF_Y, 0))
RO.buis([(0, 2.88, 0), (0, NAAF_Y + 0.02, 0)], 0.09, SEG, 'metaal', dicht=(False, False))
RO.buis([(0, NAAF_Y - 0.05, 0), (0, NAAF_Y + 0.03, 0)], 0.32, 8 if TEL else 16, 'metaal')
kap = [(0, KAP_TOP - 0.22 + d, 0) for d in (0.0, 0.08, 0.15, 0.20, 0.22)]; RO.buis(kap, [0.22, 0.205, 0.16, 0.09, 0.005], 8 if TEL else 16, 'geel', dicht=(True, False))
def blad(V, as_, lengte_van, lengte_tot, koorde, dik, tip, vlak, tipvlak, y0=0.0, as2=None, z0=None):
    """Rotorblad langs de horizontale richting as_ (eenheidsvector), dwars as2; lensvormige doorsnede (6 punten)."""
    a = Vector(as_); d = Vector(as2); up = a.cross(d).normalized(); ringen = []
    for r in (lengte_van, lengte_van + 0.25, lengte_tot - tip, lengte_tot):
        k = koorde * (0.75 if r == lengte_van else 1.0); c = Vector(z0) + a * r
        ringen.append([V.punt(c + d * (k / 2 * u) + up * (dik / 2 * w)) for u, w in ((1, 0), (0.35, 1), (-0.6, 0.6), (-1, 0), (-0.6, -0.6), (0.35, -1))])
    rr = (lengte_van, lengte_van + 0.25, lengte_tot - tip, lengte_tot)
    for k, (A, B) in enumerate(zip(ringen, ringen[1:])):
        uv = uv_vlak(tipvlak if k == 2 else vlak)
        for j in range(6): V.vlak((A[j], B[j], B[(j + 1) % 6], A[(j + 1) % 6]), uv, naar=Vector(z0) + a * (rr[k] + rr[k + 1]) / 2)
    V.vlak(ringen[-1], uv_vlak(tipvlak), richting=a); V.vlak(ringen[0], uv_vlak(vlak), richting=-a)
for k in range(4):
    ph = math.radians(45 + 90 * k); a = (math.sin(ph), 0, math.cos(ph)); d = (math.cos(ph), 0, -math.sin(ph))
    blad(RO, a, 0.30, R_ROTOR, 0.32, 0.04, 0.40, 'blad', 'geel', as2=d, z0=(0, NAAF_Y, 0))
rotor = RO.object('rotor', (0, NAAF_Y, 0), ouder=W)
# staartrotor: 2 bladen in het y-z-vlak, links van de vin; draait om de eigen x-as
SR = Vorm(); c = Vector(STAART)
SR.buis([(c.x - sx * 0.07, c.y, c.z), (c.x + sx * 0.05, c.y, c.z), (c.x + sx * 0.09, c.y, c.z)], [0.06, 0.06, 0.02], 8, 'metaal')
for s in (-1, 1): blad(SR, (0, s, 0), 0.06, R_STAART, 0.18, 0.025, 0.14, 'wit', 'oranje', as2=(0, 0, s), z0=tuple(c))
SR.object('staartrotor', STAART, ouder=W)

# knopen
for naam, p, rot in ZITTEN + INSTAP: leeg(naam, p, ouder=W, rot_y=rot)
leeg('lier', (-1.10, 2.22, 1.75), ouder=W)
B = Vorm(); B.doos((-1.20, 0.0, -2.80), (1.20, 2.95, NEUS_Z), 'geel')
bo = B.object('botsing', ouder=W); bo.data.materials.clear(); bo.data.materials.append(M_ONZ)

# ---------- meten ----------
bpy.context.view_layer.update()
def wereld(o): return [o.matrix_world @ v.co for v in o.data.vertices]
def spel(p): return Vector((p.x, p.z, -p.y))
zicht = [o for o in meshes() if o.name != 'botsing']
romp_pts = [spel(p) for o in zicht if o.name not in ('rotor', 'staartrotor') for p in wereld(o)]
lo = Vector((min(p.x for p in romp_pts), min(p.y for p in romp_pts), min(p.z for p in romp_pts))); hi = Vector((max(p.x for p in romp_pts), max(p.y for p in romp_pts), max(p.z for p in romp_pts)))
ro_pts = [spel(p) for p in wereld(bpy.data.objects['rotor'])]; rmax = max(math.hypot(p.x, p.z) for p in ro_pts); kapt = max(p.y for p in ro_pts)
sr_pts = [spel(p) for p in wereld(bpy.data.objects['staartrotor'])]; srmax = max(math.hypot(p.y - STAART[1], p.z - STAART[2]) for p in sr_pts)
lengte = rmax - min(STAART[2] - srmax, lo.z)                  # met draaiende rotoren: voorste bladpunt tot achterkant staartrotorschijf
tri = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in zicht}
def af(m, e): return '%.3f m (echt %.2f, %+.1f %%)' % (m, e, (m / e - 1) * 100)
print('MAAT %s: lengte over alles %s | romp %s | rotor Ø %s | staartrotor Ø %s | naafkap %s | bovenkant staartrotor %s | sleden %s | romp breed %.3f m (zonder sleden, met lier) | onderkant %.4f' % (
    'tel' if TEL else 'pc', af(lengte, ECHT['lengte']), af(hi.z - lo.z, ECHT['romp']), af(2 * rmax, ECHT['rotor']), af(2 * srmax, ECHT['staartrotor']), af(kapt, ECHT['mast']),
    af(STAART[1] + srmax, ECHT['staart_boven']), af(2 * max(abs(p.x) for p in romp_pts if p.y < 0.12), ECHT['sleden']), max(abs(p.x) for p in romp_pts if 0.7 < p.y < 2.45 and p.z > -3.4) * 2, lo.y))
print('MAAT driehoeken: %s = %d; tekenopdrachten %d' % (', '.join('%s %d' % kv for kv in tri.items()), sum(tri.values()),
      sum(len({p.material_index for p in o.data.polygons}) for o in zicht)))
schrijf(UIT, texcoords=True)
