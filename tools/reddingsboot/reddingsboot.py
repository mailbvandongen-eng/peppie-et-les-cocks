# "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/reddingsboot/reddingsboot.py -- <uit.glb> <atlas.png> [pc|tel]
# (bouwen: sh tools/reddingsboot/bouw.sh <werkmap> <node_modules>; maten en vlakken: maten.py; beschildering: beschildering.py)
#
# Rivier-reddingsboot van de sapeurs-pompiers (wachtrij nr. 28, 6-12): semi-rigide Sillinger 470 PRORAID (4,48 x 1,96 m, buis Ø 0,49 m)
# met een Suzuki DF50A (50 pk, lange staart), stuurconsole met kist en kussen, rvs mast met blauw zwaailicht en zoeklicht.
# Geen bruikbaar vrij model op Sketchfab (6-12: wel RIB's, maar te zwaar (120.000+ driehoeken), ander type of zonder losse motor), dus zelf gebouwd
# naar de fiche van Sillinger (maten.py) en de foto van de boot van de sapeurs-pompiers de l'Aisne op die fiche.
#   pc : volle uitvoering (fijn net, atlas 1024).
#   tel: lichte uitvoering (en voor ver weg): grover net, atlas 512, zelfde knopen.
# Eén atlas (materiaal 'boot'), dus één tekenopdracht per knoop die los moet kunnen bewegen (romp, motor, schroef, stuurwiel).
#
# Knopen (spel-assen: x links, y omhoog, z naar voren; y = 0 is de waterlijn in rust; x = 0 midden; z = 0 midden van de lengte over alles):
#   romp          buis, harde romp, dek, spiegel, console met kist, mast met lichten, klem van de motor (staat stil)
#   motor         (lege knoop met de vorm 'motor-vorm' en de schroef eronder) Suzuki DF50A; oorsprong = kantel- en stuurpunt op de klem achter de spiegel: sturen = rotation.y, kantelen = rotation.x
#                 (positief = de staart komt omhoog naar achteren; helemaal omhoog ± 1,2)
#   schroef       kind van motor (lege knoop, vorm 'schroef-vorm' eronder); oorsprong op de naaf: draait om de eigen z-as
#   stuurwiel     (lege knoop, vorm 'stuurwiel-vorm' eronder) oorsprong op de naaf, eigen z-as = de stuuras (schuin naar achteren omhoog): draait om de eigen z-as
#   staan-stuur   waar de schipper staat (voeten op het dek), achter de console, kijkt naar voren
#   zit-bank      bovenkant van het kussen voor de console, kijkt naar voren
#   zit-buis-links-1/-2, zit-buis-rechts-1/-2   bovenop de buis, kijkt naar binnen (benen in de boot)
#   instap-links, instap-rechts                 bovenop de buis, waar je voet komt als je vanaf de kant instapt, kijkt naar binnen
#   zwaailicht, zoeklicht                       plek van het blauwe zwaailicht en van het zoeklicht (voor een lichtbron in het spel)
#   waterlijn     leeg punt op y = 0 (zoals de karperboot: de waterlijn op het water)
#   botsing       onzichtbare vorm om de buis en de motor (materiaal 'onzichtbaar', R5/R15)
#   water-masker  onzichtbaar vlak op de waterlijn binnen de romp (zoals bij het stalen bootje)
import bpy, bmesh, math, sys, os
from mathutils import Vector
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HIER, '..', 'bouwstenen')); sys.path.insert(0, HIER)
from vormen import G, mat, leeg, wortel, meshes, schrijf, leeg_scene
from maten import *

argv = sys.argv[sys.argv.index('--') + 1:]
UIT, ATLASPNG = argv[0], argv[1]; TEL = len(argv) > 2 and argv[2] == 'tel'
leeg_scene()
M_BOOT = mat('boot', (1, 1, 1), 0.55, textuur=ATLASPNG); M_BOOT.use_backface_culling = True
M_ONZ = mat('onzichtbaar', (1, 0, 1), 1.0); M_ONZ.use_backface_culling = True

class Vorm:
    """Een net in spel-assen met per hoek een uv."""
    def __init__(s): s.v = []; s.f = []
    def punt(s, p): s.v.append(Vector(p)); return len(s.v) - 1
    def vlak(s, idx, uv, naar=None, richting=None):
        """naar: punt binnenin (de normaal wijst ervan af); richting: de normaal wijst die kant op."""
        if isinstance(uv[0], (int, float)): uv = [uv] * len(idx)
        idx, uv = list(idx), list(uv)
        if naar is not None or richting is not None:
            P = [s.v[i] for i in idx]; n = Vector()
            for a, b in zip(P, P[1:] + P[:1]): n += Vector(((a.y - b.y) * (a.z + b.z), (a.z - b.z) * (a.x + b.x), (a.x - b.x) * (a.y + b.y)))
            w = Vector(richting) if richting is not None else sum(P, Vector()) / len(P) - Vector(naar)
            if n.dot(w) < 0: idx, uv = idx[::-1], uv[::-1]
        s.f.append((tuple(idx), uv))
    def doos(s, lo, hi, vlak):
        lo, hi = Vector(lo), Vector(hi); P = [s.punt((hi.x if i & 1 else lo.x, hi.y if i & 2 else lo.y, hi.z if i & 4 else lo.z)) for i in range(8)]
        uv = uv_vlak(vlak); m = (lo + hi) / 2
        for q in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)): s.vlak([P[i] for i in q], uv, naar=m)
    def buis(s, pad, stralen, seg, vlak, dicht=(True, True), boven=(0, 1, 0)):
        P = [Vector(p) for p in pad]; ringen = []; uv = uv_vlak(vlak) if isinstance(vlak, str) else vlak
        for i, p in enumerate(P):
            t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); up = Vector(boven)
            if abs(t.dot(up)) > 0.9: up = Vector((1, 0, 0)) if abs(t.x) < 0.9 else Vector((0, 0, 1))
            a = t.cross(up).normalized(); b = a.cross(t).normalized(); r = stralen[i] if isinstance(stralen, (list, tuple)) else stralen
            ringen.append([s.punt(p + a * r * math.cos(2 * math.pi * j / seg) + b * r * math.sin(2 * math.pi * j / seg)) for j in range(seg)])
        for k, (A, B) in enumerate(zip(ringen, ringen[1:])):
            for j in range(seg): s.vlak((A[j], B[j], B[(j + 1) % seg], A[(j + 1) % seg]), uv, naar=(P[k] + P[k + 1]) / 2)
        if dicht[0]: s.vlak(ringen[0], uv, richting=P[0] - P[1])
        if dicht[1]: s.vlak(ringen[-1], uv, richting=P[-1] - P[-2])
    def prisma(s, poly, x0, x1, vlak, zij_uv=None):
        """Plaat met omtrek poly = [(z, y), ...] tussen x0 en x1 (dwars)."""
        A = [s.punt((x1, y, z)) for z, y in poly]; B = [s.punt((x0, y, z)) for z, y in poly]; uv = uv_vlak(vlak)
        s.vlak(A, [zij_uv(z, y, True) for z, y in poly] if zij_uv else uv, richting=(1, 0, 0))
        s.vlak(B, [zij_uv(z, y, False) for z, y in poly] if zij_uv else uv, richting=(-1, 0, 0))
        n = len(poly); opp = sum(poly[i][0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * poly[i][1] for i in range(n)); sg = 1 if opp > 0 else -1
        for i in range(n):
            ez, ey = poly[(i + 1) % n][0] - poly[i][0], poly[(i + 1) % n][1] - poly[i][1]
            s.vlak((A[i], B[i], B[(i + 1) % n], A[(i + 1) % n]), uv, richting=(0, -ez * sg, ey * sg))
    def object(s, naam, oorsprong=(0, 0, 0), ouder=None, hoek=35, materiaal=None):
        o0 = Vector(oorsprong); bm = bmesh.new(); V = [bm.verts.new(G(*(p - o0))) for p in s.v]; uvl = bm.loops.layers.uv.new('UVMap')
        for idx, uv in s.f:
            try: f = bm.faces.new([V[i] for i in idx])
            except ValueError: continue
            for l, u in zip(f.loops, uv): l[uvl].uv = u
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        for f in bm.faces: f.smooth = True
        me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); me.set_sharp_from_angle(angle=math.radians(hoek))
        me.materials.append(materiaal or M_BOOT)
        o = bpy.data.objects.new(naam, me); bpy.context.scene.collection.objects.link(o); o.location = G(*o0)
        if ouder: bpy.context.view_layer.update(); o.parent = ouder; o.matrix_parent_inverse = ouder.matrix_world.inverted()
        return o

def spiegel_x(V, n0):
    """Spiegel alle punten en vlakken vanaf index-paar n0 = (punten, vlakken) in x (zelfde uv's moeten erna nog gezet worden)."""
    nv, nf = n0; m = len(V.v)
    for p in V.v[nv:m]: V.v.append(Vector((-p.x, p.y, p.z)))
    for idx, uv in V.f[nf:len(V.f)]: V.f.append((tuple(i - nv + m for i in idx)[::-1], uv[::-1]))

R_ = Vorm()                                  # alles wat stilstaat: één net, één tekenopdracht
NB = 12 if TEL else 24                       # punten rond de buis

# ---------------- buis ----------------
pad = pad_tabel(0.42, 8) if TEL else pad_tabel(0.17, 22)
LP = pad[-1][0]
def ring(p, t, r, n_out_ref, kant):
    """Ring rond hartpunt p met raaklijn t: [(punt, vt)] met vt = 0..1 rond de buis (naad binnen-onder)."""
    up = Vector((0, 1, 0)); out = t.cross(up).normalized()
    if out.dot(n_out_ref) < 0: out = -out
    bo = t.cross(out).normalized()
    if bo.y < 0: bo = -bo
    uit = []
    for j in range(NB + 1):
        h = math.radians(NAAD + 360.0 * j / NB)
        uit.append((p + out * (r * math.cos(h)) + bo * (r * math.sin(h)), j / NB))
    return uit
def uvb(f, vt, links):
    u = f if not links else 1 - f; rij0 = 0 if not links else STROOK_H; rij = rij0 + STROOK_H * (1 - vt)
    return (min(max(u, 0.0005), 0.9995), 1 - min(max(rij, rij0 + 0.5), rij0 + STROOK_H - 0.5) / ATLAS)
for kant in (1, -1):                         # 1 = links (+x), -1 = rechts
    links = kant > 0
    ringen = []
    P = [Vector((x * kant, y, z)) for s_, (x, y, z, r) in pad]
    for i, (s_, (x, y, z, r)) in enumerate(pad):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        if i == len(P) - 1: t = Vector((-kant, 0, 0))            # op de boeg (x = 0) precies dwars: de twee helften sluiten naadloos
        ref = Vector((P[i].x, 0, max(P[i].z - Z_BOCHT, 0) * 0.5))
        ringen.append((s_, ring(P[i], t, r, ref, kant)))
    # bolle kap achter
    t0 = (P[1] - P[0]).normalized(); r0 = pad[0][1][3]; kap = []
    for a in (85, 65, 40, 18) if not TEL else (80, 45):
        a_ = math.radians(a); c = P[0] - t0 * (r0 * math.sin(a_))
        kap.append((R_KONT - R_KONT * math.sin(a_), ring(c, t0, r0 * math.cos(a_), Vector((P[0].x, 0, 0)), kant)))
    ringen = kap + ringen
    for (sa, A), (sb, B) in zip(ringen, ringen[1:]):
        for j in range(NB):
            q = [A[j], A[j + 1], B[j + 1], B[j]]; idx = [R_.punt(p) for p, _ in q]
            uv = [uvb(ss / LP, vt, links) for ss, (p, vt) in zip((sa, sa, sb, sb), q)]
            hart = sum((p for p, _ in A[:-1]), Vector()) / (len(A) - 1)
            R_.vlak(idx, uv, naar=hart)
    # punt achter (sluit de kap)
    s0, A = ringen[0]; tip = P[0] - t0 * r0
    for j in range(NB):
        idx = [R_.punt(A[j][0]), R_.punt(A[j + 1][0]), R_.punt(tip)]
        R_.vlak(idx, [uvb(s0 / LP, A[j][1], links), uvb(s0 / LP, A[j + 1][1], links), uvb(0.0, (A[j][1] + A[j + 1][1]) / 2, links)], richting=-t0)

# ---------------- harde romp ----------------
NS = 12 if TEL else 26
def stations(z0, z1, n, macht=1.0):
    return [z0 + (z1 - z0) * (k / n) ** macht for k in range(n + 1)]
ZR = stations(Z_SPIEGEL, Z_STEVEN - 0.004, NS, 0.85)
def doorsnede_punten(z):
    kiel, kx, ky, tx, ty = romp_doorsnede(z)
    mid = (kx * 0.5, kiel + (ky - kiel) * 0.5 - 0.012)              # bodem iets bol
    return [(0.0, kiel), mid, (kx, ky), (min(kx + 0.025, tx + 0.02), ky + 0.006), (tx, ty)]
def kiel_y(z): return romp_doorsnede(z)[0]
def dek_y(z): return max(DEK, kiel_y(z) + 0.09)
uvR = uv_vlak('romp')
SECT = [[Vector((x, y, z)) for x, y in doorsnede_punten(z)] for z in ZR]
n0 = (len(R_.v), len(R_.f))
for A, B in zip(SECT, SECT[1:]):
    for j in range(len(A) - 1):
        q = [A[j], A[j + 1], B[j + 1], B[j]]; idx = [R_.punt(p) for p in q]
        c = sum(q, Vector()) / 4; R_.vlak(idx, uvR, naar=Vector((0, c.y + 0.4, c.z)))
stem = Vector((0, top_y_steven(), Z_STEVEN + 0.01)); A = SECT[-1]
for j in range(len(A) - 1):
    idx = [R_.punt(A[j]), R_.punt(A[j + 1]), R_.punt(stem)]; R_.vlak(idx, uvR, richting=(0.3, 0, 1))
spiegel_x(R_, n0)
# spiegel (achterwand): de doorsnede bij de spiegel, dicht tot de bovenkant waar de motor hangt
sp = [(x, y) for x, y in doorsnede_punten(Z_SPIEGEL)] + [(0.50, SPIEGEL_TOP)]
poly = [(-x, y) for x, y in reversed(sp)] + [(x, y) for x, y in sp[1:]]
for zz, rich in ((Z_SPIEGEL, -1), (Z_SPIEGEL + 0.04, 1)):
    idx = [R_.punt((x, y, zz)) for x, y in poly]; R_.vlak(idx, uv_vlak('spiegel'), richting=(0, 0, rich))
idx = [R_.punt(p) for p in ((-0.50, SPIEGEL_TOP, Z_SPIEGEL), (0.50, SPIEGEL_TOP, Z_SPIEGEL), (0.50, SPIEGEL_TOP, Z_SPIEGEL + 0.04), (-0.50, SPIEGEL_TOP, Z_SPIEGEL + 0.04))]
R_.vlak(idx, uv_vlak('spiegel'), richting=(0, 1, 0))

# ---------------- dek (loopt vooraan mee omhoog met de bodem) ----------------
def buis_binnen_x(z, y):
    """x van de binnenkant van de buis op lengte z en hoogte y (de rand van het dek)."""
    best = None
    for s_, (x, yy, zz, r) in FIJN:
        if abs(zz - z) < 0.03:
            d = y - yy
            if abs(d) < r: xb = x - math.sqrt(r * r - d * d)
            else: xb = x
            best = xb if best is None else min(best, xb)
    return max(0.05, best if best is not None else XB - R)
ZD = stations(Z_SPIEGEL + 0.04, Z_DEK_VOOR, 8 if TEL else 16)
rand = [(buis_binnen_x(z, dek_y(z)) + 0.01, dek_y(z), z) for z in ZD]
for (xa, ya, za), (xb, yb, zb) in zip(rand, rand[1:]):
    q = [(xa, ya, za), (-xa, ya, za), (-xb, yb, zb), (xb, yb, zb)]; idx = [R_.punt(p) for p in q]
    R_.vlak(idx, [uv_dek(x, z) for x, y, z in q], richting=(0, 1, 0))
xa, ya, za = rand[-1]; ytop = yc(za) - 0.05
q = [(xa, ya, za), (-xa, ya, za), (-xa * 0.85, ytop, za), (xa * 0.85, ytop, za)]
R_.vlak([R_.punt(p) for p in q], uv_vlak('dek'), richting=(0, 0, -1))      # schot voor (ankerbun)
# binnenkant spiegel boven het dek
xs = buis_binnen_x(Z_SPIEGEL + 0.04, DEK) + 0.01
q = [(-xs, DEK, Z_SPIEGEL + 0.041), (xs, DEK, Z_SPIEGEL + 0.041), (0.5, SPIEGEL_TOP, Z_SPIEGEL + 0.041), (-0.5, SPIEGEL_TOP, Z_SPIEGEL + 0.041)]
R_.vlak([R_.punt(p) for p in q], uv_vlak('spiegel'), richting=(0, 0, 1))

# ---------------- console, kist met kussen, stuurgreep, gashendel ----------------
C = CONSOLE; cx = C['x']
prof = [(C['z0'], DEK), (C['z1'], DEK), (C['z1'], C['top'] - 0.02), (C['z1'] - 0.04, C['top']), (C['dash_top'][0], C['dash_top'][1]), (C['z0'], C['kast'])]
R_.prisma(prof, -cx, cx, 'console')
# het schuine paneel opnieuw, net erboven, met het dashboard uit de atlas (display, schakelaars)
p0, p1 = Vector((0, C['kast'], C['z0'])), Vector((0, C['dash_top'][1], C['dash_top'][0])); nrm = Vector((0, p1.z - p0.z, -(p1.y - p0.y))).normalized()
q = [Vector((-cx + 0.01, 0, 0)) + p0 + nrm * 0.003, Vector((cx - 0.01, 0, 0)) + p0 + nrm * 0.003, Vector((cx - 0.01, 0, 0)) + p1 + nrm * 0.003, Vector((-cx + 0.01, 0, 0)) + p1 + nrm * 0.003]
R_.vlak([R_.punt(p) for p in q], [uv_dash(0, 0), uv_dash(1, 0), uv_dash(1, 1), uv_dash(0, 1)], richting=nrm)
B_ = BANK
R_.doos((-B_['x'], DEK, B_['z0']), (B_['x'], B_['y'], B_['z1']), 'console')
R_.doos((-B_['x'] + 0.02, B_['y'], B_['z0'] + 0.02), (B_['x'] - 0.02, B_['y'] + B_['kussen'], B_['z1'] - 0.02), 'kussen')
SR = 6 if TEL else 8
for sx in (-1, 1):
    R_.buis([(sx * 0.28, C['top'] - 0.01, 0.57), (sx * 0.28, 1.22, 0.52), (sx * 0.28, 1.22, 0.36), (sx * 0.28, C['top'] + 0.02, 0.30)], 0.0125, SR, 'rvs')
R_.buis([(-0.28, 1.22, 0.52), (0.28, 1.22, 0.52)], 0.0125, SR, 'rvs', dicht=(False, False))
R_.doos((-0.36, 0.76, 0.14), (-0.30, 0.90, 0.30), 'zwart')                                   # gashendel rechts op de console
R_.buis([(-0.33, 0.88, 0.22), (-0.34, 1.00, 0.16)], 0.010, 6, 'zwart'); R_.doos((-0.37, 0.99, 0.13), (-0.31, 1.03, 0.19), 'rubber')

# ---------------- rvs mast met zwaailicht, zoeklicht en antenne; klem van de motor ----------------
M_ = MAST; SM = 6 if TEL else 10
for v, t in zip(M_['voet'], M_['top']):
    R_.buis([v, ((v[0] + t[0]) / 2, (v[1] + t[1]) / 2, (v[2] + t[2]) / 2), t], 0.022, SM, 'rvs')
mid = lambda a, b, f: tuple(a[i] + (b[i] - a[i]) * f for i in range(3))
R_.buis([mid(M_['voet'][0], M_['top'][0], 0.55), mid(M_['voet'][1], M_['top'][1], 0.55)], 0.016, SM, 'rvs')
x0, x1, z0, z1 = M_['plaat']; R_.doos((x0, M_['plaat_y'] - 0.02, z0), (x1, M_['plaat_y'] + 0.01, z1), 'rvs')
zl = ZWAAILICHT; R_.buis([(zl[0], M_['plaat_y'], zl[2]), (zl[0], M_['plaat_y'] + 0.03, zl[2])], 0.05, SM, 'zwart')
R_.buis([(zl[0], M_['plaat_y'] + 0.03, zl[2]), (zl[0], M_['plaat_y'] + 0.14, zl[2]), (zl[0], M_['plaat_y'] + 0.155, zl[2])], [0.045, 0.040, 0.02], SM, 'blauw')
zk = ZOEKLICHT; R_.buis([(zk[0], M_['plaat_y'] + 0.01, zk[2] - 0.02), (zk[0], zk[1] - 0.04, zk[2] - 0.02)], 0.015, 6, 'zwart')
R_.buis([(zk[0], zk[1] + 0.02, zk[2] - 0.08), (zk[0], zk[1] + 0.02, zk[2] + 0.02), (zk[0], zk[1] + 0.02, zk[2] + 0.04)], [0.05, 0.075, 0.075], SM, 'zwart', dicht=(True, False))
R_.buis([(zk[0], zk[1] + 0.02, zk[2] + 0.035), (zk[0], zk[1] + 0.02, zk[2] + 0.041)], 0.068, SM, 'lamp', dicht=(False, True))
R_.buis([(0.06, M_['plaat_y'] + 0.01, -1.72), (0.06, M_['plaat_y'] + 0.72, -1.72)], [0.008, 0.004], 5, 'zwart')
R_.doos((-0.11, SPIEGEL_TOP - 0.17, Z_SPIEGEL - 0.09), (0.11, SPIEGEL_TOP + 0.025, Z_SPIEGEL + 0.045), 'motor')     # klem over de spiegel
# handgreep (zwarte lus) bovenop de boeg en de rvs oog op de steven
bz = Z_PUNT - R - 0.05; by = yc(bz) + R
R_.buis([(0.10, by - 0.01, bz - 0.02), (0.08, by + 0.07, bz - 0.01), (-0.08, by + 0.07, bz - 0.01), (-0.10, by - 0.01, bz - 0.02)], 0.015, 6, 'zwart')

romp = None

# ---------------- motor (Suzuki DF50A) ----------------
MO = Vorm(); Mm = MOTOR; SC = 12 if TEL else 16
def superring(zc, y, a, b, n, seg):
    pts = []
    for k in range(seg):
        th = 2 * math.pi * k / seg; c, s_ = math.cos(th), math.sin(th)
        pts.append(Vector((b * math.copysign(abs(s_) ** (2 / n), s_), y, zc + a * math.copysign(abs(c) ** (2 / n), c))))
    return pts
def loft(V, ringen, uvf, dicht_boven=True, dicht_onder=False):
    for A, B in zip(ringen, ringen[1:]):
        n = len(A)
        for j in range(n):
            q = [A[j], A[(j + 1) % n], B[(j + 1) % n], B[j]]; idx = [V.punt(p) for p in q]
            c = sum(q, Vector()) / 4; V.vlak(idx, [uvf(p, c) for p in q], naar=Vector((0, c.y, sum(A, Vector()).z / n)))
    for ring_, rich, doe in ((ringen[-1], (0, 1, 0), dicht_boven), (ringen[0], (0, -1, 0), dicht_onder)):
        if doe:
            m = sum(ring_, Vector()) / len(ring_); cm = V.punt(m)
            for j in range(len(ring_)):
                idx = [V.punt(ring_[j]), V.punt(ring_[(j + 1) % len(ring_)]), cm]; V.vlak(idx, uv_vlak('motor'), richting=rich)
zk_ = (Mm['z_voor'] - 0.085 + Mm['z_achter']) / 2; ak = (Mm['z_voor'] - 0.085 - Mm['z_achter']) / 2
kap = []
for y, f in ((0.40, 0.96), (0.44, 1.0), (0.62, 1.0), (0.74, 0.96), (0.79, 0.84), (Mm['kap_top'] - 0.008, 0.55), (Mm['kap_top'], 0.25)) if not TEL else ((0.40, 0.96), (0.62, 1.0), (0.77, 0.9), (Mm['kap_top'], 0.35)):
    kap.append(superring(zk_, y, ak * f, ECHT['motor_breedte'] / 2 * f, 3.0, SC))
uvzij = lambda p, c: uv_motor(p.z, p.y, c.x > 0) if abs(c.x) > 0.13 else uv_vlak('motor')   # alleen de echte zijkanten (geen opschrift om de hoek)
loft(MO, kap, uvzij)
onder = [superring(zk_ + 0.02, y, ak * f, 0.16 * f / 0.96, 2.6, SC) for y, f in ((0.22, 0.80), (0.30, 0.90), (0.40, 0.96))]
loft(MO, onder, uvzij, dicht_boven=False, dicht_onder=True)
schacht = [superring(-1.86, y, 0.13 * f, 0.065 * f, 2.2, SC) for y, f in ((-0.43, 0.75), (-0.30, 0.85), (0.0, 0.95), (0.23, 1.0))]
loft(MO, schacht, lambda p, c: uv_vlak('motor'), dicht_boven=False, dicht_onder=False)
MO.doos((-0.14, Mm['plaat'] - 0.008, -2.09), (0.14, Mm['plaat'], -1.74), 'motor')            # anticavitatieplaat
MO.buis([(0, Mm['as_y'], -1.73), (0, Mm['as_y'], -1.78), (0, Mm['as_y'], -1.92), (0, Mm['as_y'], -2.06), (0, Mm['as_y'], -2.10)], [0.02, 0.05, 0.06, 0.055, 0.04], SC // 2 + 2, 'motor')
MO.prisma([(-1.90, Mm['as_y'] - 0.04), (-2.07, Mm['as_y'] - 0.04), (-2.10, Mm['voet']), (-1.97, Mm['voet'])], -0.012, 0.012, 'motor')
MO.prisma([(-1.80, Mm['plaat']), (-1.95, Mm['plaat']), (-1.95, Mm['as_y'] - 0.03), (-1.82, Mm['as_y'] - 0.03)], -0.035, 0.035, 'motor')   # poot tussen plaat en torpedo
MO.doos((-0.09, 0.05, -1.80), (0.09, 0.24, -1.70), 'motor')                                     # zwenkbeugel
MO.doos((-0.15, 0.40, Mm['z_voor'] - 0.10), (0.15, 0.43, Mm['z_voor'] - 0.055), 'motorgrijs')  # grijze naad tussen kap en onderkap (voorkant)
motor = leeg('motor', MOTOR_SCHARNIER)                       # lege knoop: kantelen en sturen; de vorm en de schroef hangen eronder
motor_vorm = MO.object('motor-vorm', MOTOR_SCHARNIER, ouder=motor)

# ---------------- schroef (3 bladen) ----------------
SO = Vorm(); c = Vector(SCHROEF['c']); rs = SCHROEF['r']
SO.buis([(0, c.y, c.z + 0.04), (0, c.y, c.z - 0.03), (0, c.y, c.z - 0.06)], [0.04, 0.038, 0.015], 8 if TEL else 12, 'schroef')
for k in range(SCHROEF['bladen']):
    f0 = 2 * math.pi * k / SCHROEF['bladen']; pts = []
    for (rr, br, sp) in ((0.035, 0.035, 0.0), (0.08, 0.06, 0.25), (0.125, 0.055, 0.45), (rs, 0.02, 0.6)):
        for side in (-1, 1):
            a = f0 + side * br / rr * 0.7 + sp * 0.3; dz = side * 0.025 * (1 - rr / rs * 0.5)
            pts.append(Vector((rr * math.cos(a), c.y + rr * math.sin(a), c.z + dz)))
    for i in range(0, len(pts) - 2, 2):
        q = [pts[i], pts[i + 2], pts[i + 3], pts[i + 1]]; idx = [SO.punt(p) for p in q]; SO.vlak(idx, uv_vlak('schroef'))
        idx2 = [SO.punt(p + Vector((0, 0, 0.004))) for p in q[::-1]]; SO.vlak(idx2, uv_vlak('schroef'))
schroef = leeg('schroef', SCHROEF['c']); bpy.context.view_layer.update(); schroef.parent = motor; schroef.matrix_parent_inverse = motor.matrix_world.inverted()
SO.object('schroef-vorm', SCHROEF['c'], ouder=schroef)       # de vorm onder een lege knoop: het inpakken (meshopt) verschuift de knoop met de vorm niet naar het midden van de bladen

# ---------------- stuurwiel (eigen knoop, eigen z-as = stuuras) ----------------
SW = Vorm(); sr = STUUR['r']; NW = 10 if TEL else 16
SW.buis([(sr * math.cos(2 * math.pi * k / NW), sr * math.sin(2 * math.pi * k / NW), 0) for k in range(NW)] + [(sr, 0, 0)], 0.014, 6, 'rubber', dicht=(False, False), boven=(0, 0, 1))
for k in range(3):
    a = 2 * math.pi * k / 3 + math.pi / 2; SW.buis([(0, 0, 0), (sr * math.cos(a), sr * math.sin(a), 0)], 0.009, 5, 'rvs', dicht=(False, False))
SW.buis([(0, 0, -0.09), (0, 0, 0.0), (0, 0, 0.025)], [0.022, 0.03, 0.02], 8, 'zwart')
stuur_c = Vector(STUUR['c']) + nrm * 0.10
sw = leeg('stuurwiel', tuple(stuur_c))
alpha = math.atan2(-nrm.y, nrm.z)         # draai om x zodat de eigen +z langs de stuuras (nrm) wijst: (0, -sin a, cos a) = nrm
sw.rotation_euler = (alpha, 0, 0)
swv = SW.object('stuurwiel-vorm', (0, 0, 0)); swv.parent = sw     # vorm in de eigen assen van het stuurwiel (onder een lege knoop, zie de schroef)

# ---------------- objecten en knopen ----------------
W = wortel('reddingsboot')
romp = R_.object('romp', ouder=None)
for o in (romp, motor, sw): o.parent = W
for naam, p, rot in PUNTEN: leeg(naam, p, ouder=W, rot_y=rot)
leeg('zwaailicht', (ZWAAILICHT[0], MAST['plaat_y'] + 0.09, ZWAAILICHT[2]), ouder=W)
leeg('zoeklicht', (ZOEKLICHT[0], ZOEKLICHT[1] + 0.02, ZOEKLICHT[2] + 0.04), ouder=W)
leeg('waterlijn', (0, 0, 0), ouder=W)

# botsvorm: de omtrek van de buis (van boven) plus de motor, van 0,32 m onder tot 0,60 m boven de waterlijn
omtrek = []
for s_, (x, y, z, r) in FIJN[::6]:
    if z < Z_BOCHT: omtrek.append((x + r, z))
    else:
        i = FIJN.index((s_, (x, y, z, r))); j = min(i + 1, len(FIJN) - 1); k = max(i - 1, 0)
        tz, tx = FIJN[j][1][2] - FIJN[k][1][2], FIJN[j][1][0] - FIJN[k][1][0]; L = math.hypot(tz, tx) or 1
        omtrek.append((x + r * tz / L, z - r * tx / L))
omtrek.append((0.0, Z_PUNT))
omtrek = [(ECHT['motor_breedte'] / 2, MOTOR['z_achter'] - 0.01), (XB, Z_KONT)] + omtrek
omtrek = omtrek + [(-x, z) for x, z in reversed(omtrek[:-1])]
BO = Vorm()
onder_ = [BO.punt((x, -0.32, z)) for x, z in omtrek]; boven_ = [BO.punt((x, 0.60, z)) for x, z in omtrek]; n = len(omtrek)
for i in range(n):
    j = (i + 1) % n; BO.vlak((onder_[i], onder_[j], boven_[j], boven_[i]), uv_vlak('rood'), naar=(0, 0.14, 0))
BO.vlak(onder_, uv_vlak('rood'), richting=(0, -1, 0)); BO.vlak(boven_, uv_vlak('rood'), richting=(0, 1, 0))
bo = BO.object('botsing', materiaal=M_ONZ); bo.parent = W
# watermasker: vlak op y = 0 binnen de romp (waar de romp onder water zit)
WM = Vorm(); rij = []
for z in stations(Z_SPIEGEL + 0.002, Z_STEVEN, 24):
    pts = doorsnede_punten(z)
    if pts[0][1] >= -0.003: break
    x0 = None
    for (xa, ya), (xb, yb) in zip(pts, pts[1:]):
        if ya <= 0 <= yb: x0 = xa + (xb - xa) * (0 - ya) / max(yb - ya, 1e-9); break
    if x0 is None: x0 = pts[-1][0]
    rij.append((x0 - 0.006, z))
for (xa, za), (xb, zb) in zip(rij, rij[1:]):
    WM.vlak([WM.punt(p) for p in ((xa, 0, za), (-xa, 0, za), (-xb, 0, zb), (xb, 0, zb))], uv_vlak('rood'), richting=(0, 1, 0))
wm = WM.object('water-masker', materiaal=M_ONZ); wm.parent = W

# ---------------- meten ----------------
bpy.context.view_layer.update()
def spel(p): return Vector((p.x, p.z, -p.y))
def wereld(o): return [spel(o.matrix_world @ v.co) for v in o.data.vertices]
zicht = [o for o in meshes() if o.name not in ('botsing', 'water-masker')]
bootpts = wereld(romp)
lo = Vector((min(p.x for p in bootpts), min(p.y for p in bootpts), min(p.z for p in bootpts))); hi = Vector((max(p.x for p in bootpts), max(p.y for p in bootpts), max(p.z for p in bootpts)))
mpts = wereld(motor_vorm)
def af(m, e): return '%.3f m (echt %.3f, %+.1f %%)' % (m, e, (m / e - 1) * 100)
binnen_l = Z_DEK_VOOR - (Z_SPIEGEL + 0.04)
binnen_b = 2 * buis_binnen_x(-0.6, (yc(-0.6)))
# verplaatsing: oppervlak van de doorsnede onder y = h, over de lengte
def opp_onder(z, h):
    pts = doorsnede_punten(z); poly = [(-x, y) for x, y in reversed(pts)] + pts[1:]
    if Z_SPIEGEL <= z: pass
    clip = []
    for (xa, ya), (xb, yb) in zip(poly, poly[1:] + poly[:1]):
        ina, inb = ya <= h, yb <= h
        if ina: clip.append((xa, ya))
        if ina != inb: t = (h - ya) / (yb - ya); clip.append((xa + (xb - xa) * t, h))
    return abs(sum(clip[i][0] * clip[(i + 1) % len(clip)][1] - clip[(i + 1) % len(clip)][0] * clip[i][1] for i in range(len(clip)))) / 2 if len(clip) > 2 else 0.0
def inhoud(h):
    zs = stations(Z_SPIEGEL, Z_STEVEN, 80); return sum((opp_onder(a, h) + opp_onder(b, h)) / 2 * (b - a) for a, b in zip(zs, zs[1:]))
print('MAAT %s: lengte %s | breedte %s | buis Ø %s | binnen lengte %s | binnen breedte %s' % ('tel' if TEL else 'pc', af(hi.z - lo.z, ECHT['lengte']), af(hi.x - lo.x, ECHT['breedte']),
      af(2 * R, ECHT['buis']), af(binnen_l, ECHT['binnen_lengte']), af(binnen_b, ECHT['binnen_breedte'])))
print('MAAT motor: hoogte %s | lengte %s | breedte %s | kap boven water %.3f | schroef Ø %.3f' % (af(max(p.y for p in mpts) - min(p.y for p in mpts), ECHT['motor_hoogte']),
      af(MOTOR['z_voor'] - min(p.z for p in mpts), ECHT['motor_lengte']), af(max(p.x for p in mpts) - min(p.x for p in mpts), ECHT['motor_breedte']), max(p.y for p in mpts), 2 * SCHROEF['r']))
print('MAAT verplaatsing (kg zoet water) bij waterlijn -0,04 / -0,02 / 0 / +0,02 / +0,04: %s (last in rust %d kg) | onderkant romp %.3f | buis achter onderkant %.3f' % (
      ' / '.join('%.0f' % (inhoud(h) * 1000) for h in (-0.04, -0.02, 0.0, 0.02, 0.04)), LAST, lo.y, YC_ACHTER - R))
tri = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in zicht}
print('MAAT driehoeken: %s = %d; tekenopdrachten %d' % (', '.join('%s %d' % kv for kv in tri.items()), sum(tri.values()), len(zicht)))
schrijf(UIT, texcoords=True)
