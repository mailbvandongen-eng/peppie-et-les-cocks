# "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/dam/dam.py -- <uit.glb> <atlas.png> <stuw|centrale|sluis|oevers> [pc|tel]
# (bouwen: sh tools/dam/bouw.sh <werkmap> <node_modules>; maten: maten.py; atlas: atlas.py + beschildering.py)
#
# Barrage du Temple op ware grootte (ronde 2 en 3, 9-12). Alle maten komen uit maten.py (geen losse maten hier: alleen aantallen
# segmenten en de kleine afstand die een plakvlak boven zijn ondergrond houdt). Assen zoals maten.py: oorsprong midden van toren 3
# op de stuwas, y = 0 = stuwpeil 39,20 m, +X oost langs de stuwas, +Z bovenstrooms (naar het meer). In het spel: rotation.y = +0,3700.
#   pc : volle uitvoering (afschuiningen, lisenen, leuningen, rails, vakwerk; grote vlakken in tegels zodat het beton niet uitrekt)
#   tel: lichte uitvoering voor de telefoon en voor ver weg (silhouet: zelfde maten en knopen, zonder kleine dingen)
# Eén materiaal 'dam' met één atlas, dus één tekenopdracht per onderdeel dat los moet bewegen. Hulpvormen: materiaal 'onzichtbaar' (R5).
#
# Knopen:
#   stuw.glb      stuw-vast (alles wat stilstaat) · kraan (lege knoop; schuift langs X: position.x) · schuif-1..4 (lege knopen op de bovenkant
#                 van de dichte schuif; open = position.y omhoog, helemaal open + 10,98 m: SCHUIF_OPEN_ONDERKANT − onderkant dicht) · uitzicht (op het looppad, kijkt +Z
#                 van de knoop = benedenstrooms over de stuw) · benedenpeil (leeg punt op de hoogte van het water onder de stuw) · botsing · water-masker
#   centrale.glb  centrale-vast · botsing · water-masker
#   sluis.glb     sluis-as (lege knoop op het snijpunt kolk-as/stuwas, gedraaid langs de kolk) met daarin: sluis-vast · sluisdeur (hefdeur
#                 benedenhoofd; open = position.y omhoog) met botsing-sluisdeur · bovendeur (klapdeur bovenhoofd, scharnier onderaan; open =
#                 rotation.x = +pi/2: hij gaat plat op de drempel) · sluis-boven, sluis-beneden (waar een boot wacht; +Z van de knoop wijst naar
#                 de sluis) · botsing · water-masker
#   oevers.glb    oevers-vast · drijflijn (lege knoop met de drijvers) · botsing · water-masker
import bpy, bmesh, math, sys, os
from mathutils import Vector
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
import maten as M
from atlas import ATLAS, REGIO, RAND, kleur_px, uv_px

argv = sys.argv[sys.argv.index('--') + 1:]
UIT, ATLASPNG, DEEL = argv[0], argv[1], argv[2]; TEL = len(argv) > 3 and argv[3] == 'tel'
y = M.y
OP = 0.03                                    # plakvlak (raam, opening, spleet) ligt zoveel voor zijn muur: geen flikkeren
BOOG = 2 if TEL else 6                       # segmenten in een afgeronde hoek
DRIJVER_ZIJDEN = 8

# ---------------------------------------------------------------- Blender
def G(x, yy, z): return Vector((x, -z, yy))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

def materiaal(naam, rgb, textuur=None):
    m = bpy.data.materials.new(naam); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = 0.85
    if textuur:
        im = m.node_tree.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.abspath(textuur))
        m.node_tree.links.new(im.outputs['Color'], b.inputs['Base Color'])
    m.use_backface_culling = True; return m
M_DAM = materiaal('dam', (1, 1, 1), ATLASPNG); M_ONZ = materiaal('onzichtbaar', (1, 0, 1))

def leeg(naam, p, ouder=None, rot_y=0.0):
    e = bpy.data.objects.new(naam, None); bpy.context.scene.collection.objects.link(e); e.location = G(*p); e.rotation_euler = (0, 0, rot_y)
    e.empty_display_size = 0.5
    if ouder: e.parent = ouder
    return e

# ---------------------------------------------------------------- net met uv's uit de atlas
def regio_uv(naam, u, v):
    """u, v in 0..1 binnen het vak -> uv in de atlas (RAND px van de rand af)."""
    x0, y0, x1, y1 = REGIO[naam][0]
    return uv_px(x0 + RAND + u * (x1 - x0 - 2 * RAND), y1 - RAND - v * (y1 - y0 - 2 * RAND))

def kleur_uv(naam):
    x0, y0, x1, y1 = kleur_px(naam); return uv_px((x0 + x1) / 2, (y0 + y1) / 2)

rng_off = [0.37]
def verschuif():
    rng_off[0] = (rng_off[0] * 9301 + 0.4927) % 1.0; return rng_off[0]

class Net:
    def __init__(s): s.v = []; s.f = []
    def vlak(s, P, regio, uit=None, tegels=True):
        """Eén vlak (punten in model-assen, in één plat vlak). regio: naam uit atlas.REGIO of 'kleur:<naam>'. uit: de kant waar de voorkant
        naar wijst. Op de pc worden tegel- en bandvlakken in stukken van de vakmaat geknipt (het beton rekt dan niet uit)."""
        P = [Vector(p) for p in P]; n = Vector()
        for a, b in zip(P, P[1:] + P[:1]): n += Vector(((a.y - b.y) * (a.z + b.z), (a.z - b.z) * (a.x + b.x), (a.x - b.x) * (a.y + b.y)))
        if n.length < 1e-9: return
        if uit is not None and n.dot(Vector(uit)) < 0: P = P[::-1]; n = -n
        n.normalize()
        if regio.startswith('kleur:'):
            uv = kleur_uv(regio[6:]); s._zet(P, [uv] * len(P)); return
        if abs(n.y) > 0.7: a1, a2 = Vector((1, 0, 0)), Vector((0, 0, -1 if n.y > 0 else 1))
        else: a1 = Vector((0, 1, 0)).cross(n).normalized(); a2 = Vector((0, 1, 0))
        c = [(p.dot(a1), p.dot(a2)) for p in P]; mn = [min(q[i] for q in c) for i in (0, 1)]; mx = [max(q[i] for q in c) for i in (0, 1)]
        ext = [max(mx[i] - mn[i], 1e-6) for i in (0, 1)]
        _, soort, maat = REGIO[regio]
        if soort == 'vlak':
            s._zet(P, [regio_uv(regio, (q[0] - mn[0]) / ext[0], (q[1] - mn[1]) / ext[1]) for q in c]); return
        band = soort == 'band' and abs(n.y) <= 0.7
        if soort == 'tegel': tu, tv = maat if isinstance(maat, tuple) else (maat, maat)
        else: tu = tv = maat[2]
        if band: tv = None
        def vv(p, q):
            if band: return min(max((p.y - maat[0]) / (maat[1] - maat[0]), 0), 1)
            return (q[1] - mn[1]) / max(ext[1], tv or ext[1])
        nu = max(1, math.ceil(ext[0] / tu - 1e-6)); nv = max(1, math.ceil(ext[1] / tv - 1e-6)) if (tv and not band) else 1
        if TEL or not tegels or len(P) != 4 or (nu == 1 and nv == 1):
            o = verschuif() * max(0.0, 1 - ext[0] / tu)
            s._zet(P, [regio_uv(regio, o + (q[0] - mn[0]) / max(ext[0], tu), vv(p, q)) for p, q in zip(P, c)]); return
        # vierhoek in tegels knippen (bilineair over de vier hoeken)
        A, B, C, D = P
        def punt(i, j): fu, fv = i / nu, j / nv; return A.lerp(B, fu).lerp(D.lerp(C, fu), fv)
        for i in range(nu):
            for j in range(nv):
                Q = [punt(i, j), punt(i + 1, j), punt(i + 1, j + 1), punt(i, j + 1)]
                cq = [(p.dot(a1), p.dot(a2)) for p in Q]; m0 = [min(q[k] for q in cq) for k in (0, 1)]
                s._zet(Q, [regio_uv(regio, min(1, (q[0] - m0[0]) / tu), vv(p, q) if band else min(1, (q[1] - m0[1]) / tv)) for p, q in zip(Q, cq)])
    def _zet(s, P, uv):
        i0 = len(s.v); s.v += P; s.f.append((tuple(range(i0, i0 + len(P))), uv))
    def object(s, naam, oorsprong=(0, 0, 0), ouder=None, materiaal=None, hoek=35):
        """oorsprong: punt dat de oorsprong van de vorm wordt; is de ouder een knoop op datzelfde punt, dan staat de vorm op 0 binnen de knoop."""
        if not s.f: return None
        o0 = Vector(oorsprong); bm = bmesh.new(); V = [bm.verts.new(G(*(p - o0))) for p in s.v]; uvl = bm.loops.layers.uv.new('UVMap')
        for idx, uv in s.f:
            try: f = bm.faces.new([V[i] for i in idx])
            except ValueError: continue
            for l, u in zip(f.loops, uv): l[uvl].uv = u
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        for f in bm.faces: f.smooth = True
        me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); me.set_sharp_from_angle(angle=math.radians(hoek))
        me.materials.append(materiaal or M_DAM)
        o = bpy.data.objects.new(naam, me); bpy.context.scene.collection.objects.link(o); o.location = G(*o0)
        if ouder:
            o.parent = ouder
            if o0.length > 0: o.location = (0, 0, 0)
        return o

# ---------------------------------------------------------------- vormen
def zijregio(regio, kant):
    return regio.get(kant, regio.get('zij')) if isinstance(regio, dict) else regio

def doos(N, lo, hi, regio, boven=True, onder=False, afs=0.0, zonder=()):
    """Doos van lo tot hi (x, y, z). regio: naam of dict {'zij', 'boven', 'onder', '+x', '-x', '+z', '-z'}. afs: afgeschuinde staande
    hoeken (alleen pc). zonder: zijden die niet getekend hoeven ('+x' ...), omdat ze tegen iets anders aan liggen."""
    (x0, y0, z0), (x1, y1, z1) = lo, hi
    if afs > 0 and not TEL and min(x1 - x0, z1 - z0) > 4 * afs:
        poly = [(x0 + afs, z0), (x1 - afs, z0), (x1, z0 + afs), (x1, z1 - afs), (x1 - afs, z1), (x0 + afs, z1), (x0, z1 - afs), (x0, z0 + afs)]
        prisma(N, poly, y0, y1, regio, boven=boven, onder=onder); return
    for kant, P, uit in (('-z', [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)], (0, 0, -1)), ('+z', [(x1, y0, z1), (x0, y0, z1), (x0, y1, z1), (x1, y1, z1)], (0, 0, 1)),
                         ('-x', [(x0, y0, z1), (x0, y0, z0), (x0, y1, z0), (x0, y1, z1)], (-1, 0, 0)), ('+x', [(x1, y0, z0), (x1, y0, z1), (x1, y1, z1), (x1, y1, z0)], (1, 0, 0))):
        if kant not in zonder: N.vlak(P, zijregio(regio, kant), uit)
    if boven: N.vlak([(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], boven if isinstance(boven, str) else zijregio(regio, 'boven'), (0, 1, 0))
    if onder: N.vlak([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], onder if isinstance(onder, str) else zijregio(regio, 'onder'), (0, -1, 0))

def opp(poly): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(poly, poly[1:] + poly[:1]))

def prisma(N, poly, y0, y1, regio, boven=True, onder=False):
    """Staand prisma: grondvlak poly = [(x, z), ...] van y0 tot y1."""
    sg = 1 if opp(poly) > 0 else -1
    for a, b in zip(poly, poly[1:] + poly[:1]):
        dx, dz = b[0] - a[0], b[1] - a[1]
        N.vlak([(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])], zijregio(regio, 'zij'), (dz * sg, 0, -dx * sg))
    if boven: N.vlak([(x, y1, z) for x, z in poly], boven if isinstance(boven, str) else zijregio(regio, 'boven'), (0, 1, 0))
    if onder: N.vlak([(x, y0, z) for x, z in poly], onder if isinstance(onder, str) else zijregio(regio, 'onder'), (0, -1, 0))

def profiel(N, poly, x0, x1, regio, kopregio=None, zonder=()):
    """Liggend prisma langs X: doorsnede poly = [(z, y), ...] van x0 tot x1 (kopregio: de twee kopse kanten)."""
    sg = 1 if opp(poly) > 0 else -1
    for a, b in zip(poly, poly[1:] + poly[:1]):
        dz, dy = b[0] - a[0], b[1] - a[1]
        N.vlak([(x0, a[1], a[0]), (x1, a[1], a[0]), (x1, b[1], b[0]), (x0, b[1], b[0])], regio, (0, -dz * sg, dy * sg))
    for x, kant in ((x0, -1), (x1, 1)):
        if ('-x' if kant < 0 else '+x') not in zonder: N.vlak([(x, yy, z) for z, yy in poly], kopregio or regio, (kant, 0, 0))

def wig(N, xc, stations, y0, regio, boven=None, kop=True):
    """Pijlerneus of muur langs -Z: stations = [(z, halve breedte, bovenkant), ...] (z aflopend), onderkant y0, midden xc."""
    for (za, ha, ta), (zb, hb, tb) in zip(stations, stations[1:]):
        for sg in (-1, 1):
            N.vlak([(xc + sg * ha, y0, za), (xc + sg * hb, y0, zb), (xc + sg * hb, tb, zb), (xc + sg * ha, ta, za)], regio, (sg, 0, 0))
        N.vlak([(xc - ha, ta, za), (xc + ha, ta, za), (xc + hb, tb, zb), (xc - hb, tb, zb)], boven or regio, (0, 1, 0))
    if kop:
        z, h, t = stations[-1]; N.vlak([(xc - h, y0, z), (xc + h, y0, z), (xc + h, t, z), (xc - h, t, z)], regio, (0, 0, -1))

def balk(N, a, b, d, regio):
    """Vierkante balk (dikte d) van punt a naar punt b, in een willekeurige richting (vakwerk, giek, schoren)."""
    a, b = Vector(a), Vector(b); t = (b - a).normalized(); up = Vector((0, 1, 0)) if abs(t.y) < 0.9 else Vector((1, 0, 0))
    u = t.cross(up).normalized() * d / 2; v = t.cross(u).normalized() * d / 2
    R = [(-u - v), (u - v), (u + v), (-u + v)]
    for i in range(4):
        r0, r1 = R[i], R[(i + 1) % 4]; N.vlak([a + r0, a + r1, b + r1, b + r0], regio, (r0 + r1))
    N.vlak([a + r for r in R], regio, -t); N.vlak([b + r for r in R], regio, t)

def leuning(N, pad, y_voet, regio='kleur:leuning'):
    """Leuning langs een pad [(x, z), ...]: palen om de LEUNING[2] m, bovenbuis en middenbuis (alleen pc)."""
    if TEL: return
    h, d, steek = M.LEUNING
    for a, b in zip(pad, pad[1:]):
        A, B = Vector((a[0], y_voet, a[1])), Vector((b[0], y_voet, b[1])); L = (B - A).length; n = max(1, round(L / steek))
        for k in range(n + 1): p = A.lerp(B, k / n); balk(N, p, p + Vector((0, h, 0)), d, regio)
        for hh in (h, h / 2): balk(N, A + Vector((0, hh, 0)), B + Vector((0, hh, 0)), d, regio)

def vakwerkmast(N, voet, top_y, breed, regio='kleur:mast', dikte=0.18):
    """Vakwerkmast: vier poten van de voet (x, y, z) naar de top, op de pc met schoren in zigzag."""
    (bv, bt) = breed; x, y0, z = voet; H = top_y - y0
    hoeken = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    def p(k, f): return Vector((x + k[0] * (bv + (bt - bv) * f) / 2, y0 + H * f, z + k[1] * (bv + (bt - bv) * f) / 2))
    for k in hoeken: balk(N, p(k, 0), p(k, 1), dikte, regio)
    if TEL: return
    n = max(3, round(H / M.DETAIL['mast_schoor']))
    for i in range(n):
        for a, b in zip(hoeken, hoeken[1:] + hoeken[:1]):
            balk(N, p(a, i / n), p(b, (i + 1) / n), dikte * 0.45, regio)
            balk(N, p(a, (i + 1) / n), p(b, (i + 1) / n), dikte * 0.45, regio)

def vlak_boven(N, poly, yy, regio):
    N.vlak([(x, yy, z) for x, z in poly], regio, (0, 1, 0))

def talud(N, A, B, y_top, y_voet, helling, uit, regio='stortsteen'):
    """Schuine oever van de lijn A-B (x, z) op y_top naar beneden tot y_voet, helling 1 : helling, naar de kant uit (x, z)."""
    u = Vector((uit[0], 0, uit[1])).normalized() * (y_top - y_voet) * helling
    a, b = Vector((A[0], y_top, A[1])), Vector((B[0], y_top, B[1])); dv = Vector((0, y_voet - y_top, 0))
    N.vlak([a, b, b + u + dv, a + u + dv], regio, Vector((0, 1, 0)) + u.normalized())

# ---------------------------------------------------------------- onderdelen
PB2 = M.PIJLER_BREEDTE / 2; ZS0, ZS1 = M.TOREN_SCHACHT_Z
yF, yK = y(M.FUNDERING_GESCHAT), y(M.KRUIN)
XW, XO = M.TOREN_X[0] - PB2, M.TOREN_X[-1] + PB2            # buitenkanten van de stuw

def interp(tabel, z):
    """Lineair in een tabel [(z, w), ...] (z aflopend), buiten de tabel de eindwaarde."""
    if z >= tabel[0][0]: return tabel[0][1]
    for (za, a), (zb, b) in zip(tabel, tabel[1:]):
        if zb <= z <= za: return a + (b - a) * (za - z) / (za - zb)
    return tabel[-1][1]

def stuw(wortel):
    N, B, W = Net(), Net(), Net()                       # vast, botsing, water-masker
    afs = M.TOREN_AFSCHUINING; sp_b, sp_d, sp_top = M.TOREN_SPONNING; ySp, yOB = y(sp_top), y(M.TOREN_ONDERBLOK_TOP)
    yD, R = y(M.TOREN_DAK), M.TOREN_HOEK_STRAAL; cx2 = M.TOREN_CABINE[0] / 2; zc0, zc1 = M.TOREN_CABINE_Z_ZIJ, M.TOREN_CABINE_Z[1]
    yC0, (yR0, yR1) = y(M.TOREN_CABINE_ONDER), (y(M.TOREN_RAAMBAND[0]), y(M.TOREN_RAAMBAND[1])); ins = M.TOREN_RAAM_INSPRONG
    for i, xc in enumerate(M.TOREN_X):
        # pijler + onderste deel van de toren, met de sponning (sleuf voor de schuif) in beide zijwanden op Z = 0
        for (za, zb) in ((ZS0, -sp_b / 2), (sp_b / 2, ZS1)):
            doos(N, (xc - PB2, yF, za), (xc + PB2, yK, zb), 'pijler', boven=(za > 0), afs=afs)
            doos(N, (xc - PB2, yK, za), (xc + PB2, yOB, min(zb, M.TOREN_VOOR_Z)), 'toren', boven=(za > 0), afs=afs)   # ronde 4: tot Z +1,5
        doos(N, (xc - PB2 + sp_d, yF, -sp_b / 2), (xc + PB2 - sp_d, ySp, sp_b / 2), 'kleur:donker', boven=False, zonder=('-z', '+z'))
        doos(N, (xc - PB2, ySp, -sp_b / 2), (xc + PB2, yOB, sp_b / 2), 'toren', boven=False, zonder=('-z', '+z'))
        # smal raampje in de zijwanden (bovenstrooms van de sponning)
        rb, (r0, r1), rz = M.TOREN_SPLEETRAAM_R4
        for sg in (-1, 1): N.vlak([(xc + sg * (PB2 + OP), y(r0), rz - rb / 2), (xc + sg * (PB2 + OP), y(r0), rz + rb / 2), (xc + sg * (PB2 + OP), y(r1), rz + rb / 2), (xc + sg * (PB2 + OP), y(r1), rz - rb / 2)], 'spleet', (sg, 0, 0))
        # bovenstroomse pijlerkop (afgerond, smaller naar de punt)
        zb0, zb1 = M.PIJLER_BOVEN_Z; hp = M.PIJLER_BOVEN_PUNT / 2; kop = [(xc - PB2, ZS1), (xc + PB2, ZS1), (xc + PB2, zb0)]
        for k in range(1, BOOG + 1):
            f = k / (BOOG + 1); kop.append((xc + hp + (PB2 - hp) * math.cos(f * math.pi / 2), zb0 + (zb1 - zb0) * math.sin(f * math.pi / 2)))
        kop += [(xc + hp, zb1), (xc - hp, zb1)] + [(2 * xc - x, z) for x, z in reversed(kop[3:3 + BOOG])] + [(xc - PB2, zb0)]
        prisma(N, kop, yF, y(M.PIJLER_BOVEN_TOP), 'pijler')
        prisma(B, kop, yF, y(M.PIJLER_BOVEN_TOP), 'kleur:zwart')
        # benedenstroomse kant: puntige neus (pijler 2-4), scheidingsmuur (1) of geleidemuur (5)
        if 0 < i < 4:
            zs = sorted({ZS0} | {z for z, _ in M.PIJLER_NEUS_TOP} | {z for z, _ in M.PIJLER_NEUS_BREEDTE}, reverse=True)
            st = [(z, (M.PIJLER_BREEDTE if z >= M.PIJLER_NEUS_BREEDTE[0][0] else interp(M.PIJLER_NEUS_BREEDTE, z)) / 2, y(interp(M.PIJLER_NEUS_TOP, z))) for z in zs]
        elif i == 0:
            st = [(z, M.WESTPIJLER_BREEDTE / 2, y(h)) for z, h in [(ZS0, M.WESTPIJLER_TOP[0][1])] + list(M.WESTPIJLER_TOP)]
        else:
            st = [(ZS0, M.OOSTMUUR_DIKTE / 2, y(M.OOSTMUUR_TOP)), (M.OOSTMUUR_Z, M.OOSTMUUR_DIKTE / 2, y(M.OOSTMUUR_TOP))]
        xm = xc if i < 4 else xc + PB2 - M.OOSTMUUR_DIKTE / 2
        wig(N, xm, st, yF, 'pijler', boven='beton'); prisma(B, [(xm - st[0][1], ZS0), (xm + st[0][1], ZS0), (xm + st[-1][1], st[-1][0]), (xm - st[-1][1], st[-1][0])], yF, max(t for _, _, t in st), 'kleur:zwart')
        # bovenste deel van de schacht (alleen de benedenstroomse helft), met de afgeronde bovenhoek benedenstrooms
        zb5 = M.TOREN_SCHACHT_BOVEN_Z; pr = [(ZS0, yOB), (zb5, yOB), (zb5, yD)] + [(ZS0 + R - R * math.sin(f * math.pi / 2), yD - R + R * math.cos(f * math.pi / 2)) for f in [k / BOOG for k in range(BOOG + 1)]]
        profiel(N, pr, xc - PB2, xc + PB2, 'toren')
        # cabine: onderdeel, raamband (iets terug), bovendeel met dakrand; kin eronder aan de meerkant; opbouwtje op het dak
        (kz0, kz1), kh, kb = M.TOREN_KIN_R4; doos(N, (xc - kb / 2, y(kh), kz0), (xc + kb / 2, yC0, kz1), 'beton', boven=False, onder=True, afs=afs)
        doos(N, (xc - cx2, yC0, zc0), (xc + cx2, yR0, zc1), 'beton', boven=False, onder=True, afs=afs)
        rb_ = {'-x': 'cabine-zij', '+x': 'cabine-zij', '+z': 'cabine-voor', '-z': 'beton'}   # ronde 4: één raam per gevel, het beton loopt eromheen
        doos(N, (xc - cx2 + ins, yR0, zc0), (xc + cx2 - ins, yR1, zc1 - ins), rb_, boven=False)
        dr, do = M.TOREN_DAKRAND
        doos(N, (xc - cx2, yR1, zc0), (xc + cx2, yD, zc1), 'beton', boven=False, onder=True, afs=afs)
        doos(N, (xc - cx2 - do, yD, zc0), (xc + cx2 + do, yD + dr, zc1 + do), {'zij': 'kleur:dakrand', 'boven': 'dak', 'onder': 'beton'}, onder=True)
        ob_x, ob_z, ob_t = M.TOREN_DAKOPBOUW; zm = (ZS0 + zc1) / 2
        doos(N, (xc - ob_x / 2, yD + dr, zm - ob_z / 2), (xc + ob_x / 2, y(ob_t), zm + ob_z / 2), 'beton', zonder=())
        doos(B, (xc - PB2, yF, ZS0), (xc + PB2, yK, ZS1), 'kleur:zwart', onder=True)              # pijler tot de kruin
        doos(B, (xc - PB2, yK, ZS0), (xc + PB2, yD, M.TOREN_VOOR_Z), 'kleur:zwart')               # schacht erboven (ronde 4: brug en kraan erlangs)
    # dienstbrug: twee langsliggers per vak met de kraanrails, looppad over de hele lengte met leuning
    yBO, yBT = y(M.BRUG_ONDER), y(M.BRUG_TOP); rw, rh = M.RAIL
    for za, zb in M.BRUG_BALK_Z:                                  # ronde 4: liggers en rails lopen door langs de torens (TOREN_VOOR_Z)
        doos(N, (XW, yBO, za), (XO, yBT, zb), 'beton', onder=True)
        doos(N, (XW, yBT, (za + zb) / 2 - rw / 2), (XO, yBT + rh, (za + zb) / 2 + rw / 2), 'kleur:rail', zonder=('-x', '+x'))
    (lz0, lz1), lt = M.BRUG_LOOPPAD; yL = y(lt)
    for xc in M.TOREN_X:                                          # pijlerblok onder het looppad (cargo-foto: het looppad rust op de pijlers)
        doos(N, (xc - PB2, y(M.PIJLER_BOVEN_TOP), ZS1), (xc + PB2, yL - M.LOOPPAD_DIKTE, lz1), 'pijler', boven=False, zonder=('-z',))
    doos(N, (XW, yL - M.LOOPPAD_DIKTE, max(lz0, ZS1)), (XO, yL, lz1), 'beton', onder=True)
    leuning(N, [(XW, lz1 - M.LEUNING[1]), (XO, lz1 - M.LEUNING[1])], yL)
    doos(B, (XW, yBO, M.BRUG_Z[0]), (XO, yBT + rh, M.BRUG_Z[1]), 'kleur:zwart', onder=True)
    # landhoofd oost (aansluiting op de oever) en de woelbak met drempel benedenstrooms
    (lx0, lx1), (lz0_, lz1_) = M.LANDHOOFD_OOST
    doos(N, (lx0, yF, lz0_), (lx1, yK, lz1_), 'pijler', afs=0); doos(B, (lx0, yF, lz0_), (lx1, yK, lz1_), 'kleur:zwart')
    (wz0, wz1), wd = M.WOELBAK
    for i in range(4):
        x0, x1 = M.TOREN_X[i] + PB2, M.TOREN_X[i + 1] - PB2
        N.vlak([(x0, yF, wz1), (x1, yF, wz1), (x1, yF, wz0), (x0, yF, wz0)], 'kleur:onderwater', (0, 1, 0))
        doos(N, (x0, yF, wz1 - M.DETAIL['drempel_dikte']), (x1, y(wd), wz1), 'pijler', zonder=('-x', '+x'))
    # dichte stuw als botsvorm (de schuiven staan dicht); water-masker: benedenstrooms van de stuw en binnen de pijlers
    doos(B, (XW, yF, -M.SCHUIF_DIKTE + M.SCHUIF_Z[1]), (XO, y(M.SCHUIF_TOP), M.SCHUIF_Z[1]), 'kleur:zwart')
    vlak_boven(W, [(XW, M.SCHUIF_Z[1]), (XO, M.SCHUIF_Z[1]), (XO, M.WESTPIJLER_Z), (XW, M.WESTPIJLER_Z)], OP, 'kleur:zwart')
    for xc in M.TOREN_X: vlak_boven(W, [(xc - PB2, M.SCHUIF_Z[1]), (xc + PB2, M.SCHUIF_Z[1]), (xc + PB2, M.PIJLER_BOVEN_Z[1]), (xc - PB2, M.PIJLER_BOVEN_Z[1])], OP, 'kleur:zwart')
    N.object('stuw-vast', ouder=wortel); B.object('botsing', ouder=wortel, materiaal=M_ONZ); W.object('water-masker', ouder=wortel, materiaal=M_ONZ)

    # schuiven: lege knoop op de bovenkant (midden) van de dichte schuif, vorm eronder
    yT, yb = y(M.SCHUIF_TOP), y(M.SCHUIF_TOP - M.SCHUIF_HOOGTE_GESCHAT); zb_, zt_ = M.SCHUIF_Z; yLip = y(M.SCHUIF_LIP_ONDER)
    zd = zt_ - M.SCHUIF_DIKTE; lip_d = M.DETAIL['lip_dikte']; rb_b, rb_d = M.DETAIL['schuif_rib']
    boog = [(zt_ - (zt_ - zb_) * f, yT - (yT - yLip) * f * f) for f in [k / (BOOG + 2) for k in range(BOOG + 3)]]
    onder_ = [(z, yy - lip_d) for z, yy in reversed(boog) if z <= zd + 1e-6]
    pr = [(zt_, yb)] + boog + onder_ + [(zd, yb)]
    for k, xv in enumerate(M.VAK_X):
        e = leeg(f'schuif-{k + 1}', (xv, yT, 0), ouder=wortel); S = Net(); hw = M.SCHUIF_BREEDTE / 2 + M.SCHUIF_IN_SPONNING
        profiel(S, pr, xv - hw, xv + hw, 'schuif', kopregio='kleur:staal')
        if not TEL:
            for r in range(M.SCHUIF_RIBBEN):
                xr = xv - hw + (r + 1) * 2 * hw / (M.SCHUIF_RIBBEN + 1); doos(S, (xr - rb_b / 2, yb, zd - rb_d), (xr + rb_b / 2, onder_[-1][1] if onder_ else yT, zd), 'kleur:staal', zonder=('+z',))
        S.object(f'schuif-{k + 1}-vorm', oorsprong=(xv, yT, 0), ouder=e)
    print('MAAT schuif-hef', round(y(M.SCHUIF_OPEN_ONDERKANT) - yb, 2))

    # portaalkraan (ronde 4, foto cargo): lichtgroen-grijs portaal, roodbruin bordes, lichtgroene machinekast met raamkast, gele mast + liggende giek
    kx0, kx1 = M.KRAAN_X; kz0, kz1 = M.KRAAN_Z; rails = [(za + zb) / 2 for za, zb in M.BRUG_BALK_Z]; yR = yBT + rh
    kc = ((kx0 + kx1) / 2, yR, (rails[0] + rails[1]) / 2); e = leeg('kraan', kc, ouder=wortel); K = Net(); p = M.KRAAN_POOT
    yBor = y(M.KRAAN_BORDES_R4); bd = M.KRAAN_BORDES_DIKTE; ytop = yBT + M.KRAAN[2]; wk_b, wk_h = M.DETAIL['kraan_wielkast']; kb_ = M.DETAIL['kraan_balk']
    yBal = yBor - bd                                                     # onderkant bordesplaat = bovenkant van de portaalbalken
    for xs in (kx0 + p / 2, kx1 - p / 2):
        for zr in rails: doos(K, (xs - p / 2, yR + wk_h, zr - p / 2), (xs + p / 2, yBal - kb_, zr + p / 2), 'kleur:kraangrijs', boven=False)
    for zr in rails:
        doos(K, (kx0, yR, zr - wk_b / 2), (kx1, yR + wk_h, zr + wk_b / 2), {'zij': 'kleur:kraangrijs', '-x': 'kleur:donker', '+x': 'kleur:donker'})
        if not TEL: doos(K, (kx0, yBal - kb_, zr - p / 2), (kx1, yBal, zr + p / 2), 'kleur:kraangrijs', boven=False, onder=True)
    doos(K, (kx0, yBal, kz0), (kx1, yBor, kz1), {'zij': 'kleur:roodbruin', 'boven': 'kleur:roodbruin'}, onder='kleur:kraangrijs')
    if not TEL:
        for zr in rails: balk(K, (kx0 + p, yR + wk_h, zr), (kx1 - p, yBal - kb_, zr), M.DETAIL['kraan_schoor'], 'kleur:kraangrijs')
    kxw, kzw, kh_, koff = M.KRAAN_KAST; zm = (kz0 + kz1) / 2; xk0 = kx0 + koff
    doos(K, (xk0, yBor, zm - kzw / 2), (xk0 + kxw, yBor + kh_, zm + kzw / 2), 'kleur:lichtgroen')
    rkx, rkh = M.KRAAN_RAAMKAST
    if not TEL: doos(K, (xk0 + kxw, yBor, zm - kzw / 4), (min(kx1, xk0 + kxw + rkx), yBor + rkh, zm + kzw / 4), {'zij': 'raam', 'boven': 'kleur:lichtgroen'})
    md, moff = M.KRAAN_MAST; xm = kx0 + moff; zmst = kz1 - moff - md
    doos(K, (xm - md / 2, yBor, zmst - md / 2), (xm + md / 2, ytop, zmst + md / 2), 'kleur:geel')
    gl, gd, gh = M.KRAAN_GIEK; doos(K, (xm - md / 2, y(gh) - gd, zmst - gd / 2), (xm + gl, y(gh), zmst + gd / 2), 'kleur:geel', onder=True)
    lm, lh = M.KRAAN_LIER
    if not TEL: doos(K, (xm + md / 2, ytop - lh, zmst - lm / 2), (xm + md / 2 + lm, ytop, zmst + lm / 2), 'kleur:donker', onder=True)
    K.object('kraan-vorm', oorsprong=kc, ouder=e)
    bereik = (XW + (kx1 - kx0) / 2, XO - (kx1 - kx0) / 2)              # ronde 4: over de hele stuw (de kraan past onder het blok onder de cabine)
    print('MAAT kraan-x', round(kc[0], 2), 'bereik', [round(v, 2) for v in bereik], 'speling onder het blok', round(M.TOREN_KIN_R4[1] - (M.BRUG_TOP + M.KRAAN[2]), 2))
    leeg('uitzicht', (M.UITZICHT_X, yL, (max(lz0, ZS1) + lz1) / 2), ouder=wortel, rot_y=math.pi)
    leeg('benedenpeil', (0, y(M.BENEDENPEIL), (M.WOELBAK[0][0] + M.WOELBAK[0][1]) / 2), ouder=wortel)

def centrale(wortel):
    N, B, W = Net(), Net(), Net()
    (hx0, hx1), (hz0, hz1) = M.HAL_X, M.HAL_Z; yDB, yID, yH = y(M.DEK_BENEDEN), y(M.INLAAT_DEK), y(M.HAL_DAK)
    xT = XW                                                      # westkant van toren 1: daar houdt de centrale op
    # machinehal: gevels uit de atlas, dak in drie delen met opstanden, kroonlijst
    N.vlak([(hx1, yID, hz1), (hx0, yID, hz1), (hx0, yH, hz1), (hx1, yH, hz1)], 'gevel-boven', (0, 0, 1))
    N.vlak([(hx0, yDB, hz0), (hx1, yDB, hz0), (hx1, yH, hz0), (hx0, yH, hz0)], 'gevel-beneden', (0, 0, -1))
    N.vlak([(hx0, yDB, hz1), (hx0, yDB, hz0), (hx0, yH, hz0), (hx0, yH, hz1)], 'wit', (-1, 0, 0))
    ko, kh = M.HAL_KROONLIJST
    doos(N, (hx0 - ko, yH - kh, hz0 - ko), (hx1 + ko, yH, hz1 + ko), 'wit', boven=False, onder=True)
    naden = (hx0 - ko,) + M.HAL_DAKDELEN_X + (hx1 + ko,)
    for a, b in zip(naden, naden[1:]): N.vlak([(a, yH, hz0 - ko), (b, yH, hz0 - ko), (b, yH, hz1 + ko), (a, yH, hz1 + ko)], 'dak', (0, 1, 0))
    ob, oh = M.HAL_OPSTAND
    for X in M.HAL_DAKDELEN_X: doos(N, (X - ob / 2, yH, hz0 - ko), (X + ob / 2, yH + oh, hz1 + ko), 'kleur:dakrand', zonder=('-z', '+z') if TEL else ())
    if not TEL:
        for (a, b) in (((hx0 - ko, hz0 - ko), (hx1 + ko, hz0 - ko + ob)), ((hx0 - ko, hz1 + ko - ob), (hx1 + ko, hz1 + ko))): doos(N, (a[0], yH, a[1]), (b[0], yH + oh, b[1]), 'kleur:dakrand')
        for x0_, x1_ in ((hx0 - ko, hx0 - ko + ob), (hx1 + ko - ob, hx1 + ko)): doos(N, (x0_, yH, hz0 - ko), (x1_, yH + oh, hz1 + ko), 'kleur:dakrand')
        # lisenen en penanten op de bovenstroomse gevel (relief bij de geschilderde raamstroken)
        sw, sh, steek = M.HAL_RAAMSTROOK; ond = M.HAL_RAAMSTROOK_ONDER; paar = 2 * sw + M.HAL_PENANT; ld = M.HAL_LISENE_DIEPTE
        lm, lg = M.DETAIL['lisene_marge']; paren = M.hal_paren(); y0_, y1_ = y(ond) - lm, y(ond + sh) + lm
        for xp in paren:
            doos(N, (xp + sw, y0_, hz1), (xp + sw + M.HAL_PENANT, y1_, hz1 + ld), 'wit', zonder=('-z',))
            for xl in (xp - (steek - paar) + lg, xp + paar):
                doos(N, (xl, y0_, hz1), (xl + steek - paar - lg, y1_, hz1 + ld), 'wit', zonder=('-z',))
        for X in M.HAL_DAKDELEN_X:
            for z_, sg in ((hz1, 1), (hz0, -1)): balk(N, (X, y(M.DEK_BENEDEN) + M.DETAIL['regenpijp_voet'], z_ + sg * (ld + M.REGENPIJP)), (X, yH - kh, z_ + sg * (ld + M.REGENPIJP)), M.REGENPIJP, 'kleur:rail')
    lz, lh = M.HAL_LUIFEL; doos(N, (M.AANBOUW_X[1], y(lh) - M.DETAIL['luifel_dikte'], lz[0]), (hx1, y(lh), lz[1]), 'beton', onder=True, zonder=('+z',))
    # tussenstuk naar toren 1, aanbouw, dekken
    tx, th = M.HAL_TUSSENSTUK; doos(N, (tx[0], yDB, hz0), (xT, y(th), hz1), {'zij': 'wit', 'boven': 'dak'}, zonder=('+x',))
    ax0, ax1 = M.AANBOUW_X; az0, az1 = M.AANBOUW_Z
    doos(N, (ax0, yDB, az0), (ax1, y(M.AANBOUW_DAK), az1), {'zij': 'wit', '-z': 'aanbouw', '-x': 'aanbouw', 'boven': 'dak'}, zonder=('+z',))
    doos(B, (ax0, yDB, az0), (ax1, y(M.AANBOUW_DAK), az1), 'kleur:zwart')
    (ix0, ix1), (iz0, iz1) = (M.INLAAT_X[0], min(M.INLAAT_X[1], xT)), M.INLAAT_Z
    doos(N, (ix0, y(M.INLAAT_DAMWAND_ONDER), iz0), (ix1, yID, iz1), {'zij': 'beton', '+z': 'roest', 'boven': 'beton'}, zonder=('+x', '-z'))
    doos(B, (ix0, yF, iz0), (ix1, yID, iz1), 'kleur:zwart')
    dz0, dz1 = M.DEK_BENEDEN_Z; dx0 = M.DEK_BENEDEN_X[0]; dd_ = M.DETAIL['dek_dikte']
    doos(N, (dx0, yDB - dd_, dz0), (xT, yDB, hz0), {'zij': 'beton', 'boven': 'beton'}, onder=True, zonder=('+x',))
    N.vlak([(xT, yF, dz0), (dx0, yF, dz0), (dx0, yDB - dd_, dz0), (xT, yDB - dd_, dz0)], 'pijler', (0, 0, -1))
    n_u, ub, uh = M.UITLAAT; naden3 = (hx0,) + M.HAL_DAKDELEN_X + (hx1,)
    for a, b in zip(naden3, naden3[1:]):
        xm = (a + b) / 2; N.vlak([(xm + ub / 2, yF, dz0 - OP), (xm - ub / 2, yF, dz0 - OP), (xm - ub / 2, yF + uh, dz0 - OP), (xm + ub / 2, yF + uh, dz0 - OP)], 'kleur:donker', (0, 0, -1))
    doos(B, (dx0, yF, dz0), (xT, yH, hz1), 'kleur:zwart')
    # roosterreiniger op het inlaatdek (portaal)
    (rx0, rx1), (rz0, rz1), rt = M.ROOSTERREINIGER; yRt = y(rt); rbk = M.ROOSTERREINIGER_BALK
    for xs in (rx0, rx1 - 0.5):
        for zs in (rz0, rz1 - 0.5): doos(N, (xs, yID, zs), (xs + 0.5, yRt - rbk, zs + 0.5), 'kleur:staal')
    doos(N, (rx0, yRt - rbk, rz0), (rx1, yRt, rz1), 'kleur:staal', onder=True)
    # schakelstation: portalen, trafo's, schakelaars; vakwerkmast voor de gevel
    (pxs, (pz0, pz1), pd) = M.SCHAKEL_PORTALEN; yS = y(M.SCHAKELSTATION_TOP)
    for xs in pxs:
        for zs in (pz0, pz1): balk(N, (xs, yDB, zs), (xs, yS, zs), pd, 'kleur:mast')
        pb_o, pb_f = M.DETAIL['portaal_balk']; balk(N, (xs, yS - pb_o, pz0 - pd), (xs, yS - pb_o, pz1 + pd), pd * pb_f, 'kleur:mast')
        if not TEL:
            rl, rd = M.DETAIL['rail_schakel']; sa, ss, sh_, sd_ = M.DETAIL['schakelaar']
            for zs in (pz0, pz1): balk(N, (xs, yS - pb_o, zs), (xs + rl if xs < pxs[-1] else xs, yS - pb_o, zs), rd, 'kleur:alu')
            for k in range(3): balk(N, (xs + sa, yDB, pz0 + sa + ss * k), (xs + sa, yDB + sh_, pz0 + sa + ss * k), sd_, 'kleur:alu')
    (tps, (tx_, tz_, th_)) = M.SCHAKEL_TRAFO
    for tx0, tz0 in tps: doos(N, (tx0 - tx_ / 2, yDB, tz0 - tz_ / 2), (tx0 + tx_ / 2, yDB + th_, tz0 + tz_ / 2), 'kleur:trafo', afs=0.2)
    doos(B, (M.SCHAKELSTATION_X[0], yDB, M.SCHAKELSTATION_Z[0]), (M.SCHAKELSTATION_X[1], yS, M.SCHAKELSTATION_Z[1]), 'kleur:zwart')
    (mx, mz), mt, mb = M.VAKWERKMAST; vakwerkmast(N, (mx, yDB, mz), y(mt), mb)
    vlak_boven(W, [(dx0, iz1), (dx0, M.UITLAAT_KANAAL_Z), (xT, M.UITLAAT_KANAAL_Z), (xT, iz1)], OP, 'kleur:zwart')
    N.object('centrale-vast', ouder=wortel); B.object('botsing', ouder=wortel, materiaal=M_ONZ); W.object('water-masker', ouder=wortel, materiaal=M_ONZ)

def L(s, t, yy=0.0): return (t, yy, -s)                          # sluis-assen -> lokale assen van de knoop sluis-as

def sluis(wortel):
    ax = leeg('sluis-as', (M.SLUIS_S0[0], 0, M.SLUIS_S0[1]), ouder=wortel, rot_y=math.radians(M.SLUIS_HOEK))
    N, B, W = Net(), Net(), Net(); kb = M.KOLK_BREEDTE / 2; wd = M.KOLK_WAND_DIKTE; yW, yBo = y(M.KOLK_WAND_TOP), y(M.KOLK_BODEM)
    s0, s1 = M.KOLK_BEGIN, M.KOLK_EIND; ni, lk = M.DETAIL['nis'], M.DETAIL['leuning_kolk']
    for sg in (-1, 1):                                            # kolkwanden: binnenkant met de waterlijnen, bovenkant beton (kade)
        a, b = sg * kb, sg * (kb + wd)
        doos(N, (min(a, b), yBo, -s1), (max(a, b), yW, -s0), {'zij': 'pijler', 'boven': 'beton'})
        doos(B, (min(a, b), yF, -s1), (max(a, b), yW, -s0), 'kleur:zwart')
        if not TEL:                                               # ladders/nissen in de kolkwand
            for s_ in range(int(M.BOVENHOOFD_S[1]) + 4, int(M.BENEDENHOOFD_S[0]), 8):
                N.vlak([(sg * (kb - OP), yBo, -(s_ - ni / 2)), (sg * (kb - OP), yBo, -(s_ + ni / 2)), (sg * (kb - OP), yW, -(s_ + ni / 2)), (sg * (kb - OP), yW, -(s_ - ni / 2))], 'kleur:donker', (-sg, 0, 0))
        leuning(N, [(sg * (kb + lk), -s0), (sg * (kb + lk), -s1)], yW)
    N.vlak([L(s0, -kb, yBo), L(s0, kb, yBo), L(s1, kb, yBo), L(s1, -kb, yBo)], 'kleur:onderwater', (0, 1, 0))
    # bovenhoofd: drempel, loopbrug; klapdeur als knoop
    bh0, bh1 = M.BOVENHOOFD_S; bs, bdh, bd_s, bd_d = M.BOVENDEUR; yDr = y(bs)
    doos(N, (-kb, yBo, -bd_s), (kb, yDr, -s0), 'pijler', zonder=('-x', '+x'))
    (lb0, lb1), lbt, lbd = M.BOVENHOOFD_LOOPBRUG
    lo_ = M.DETAIL['loopbrug_over']; doos(N, (-kb - lo_, y(lbt) - lbd, -lb1), (kb + lo_, y(lbt), -lb0), 'beton', onder=True)
    leuning(N, [(-kb, -lb0), (kb, -lb0)], y(lbt)); leuning(N, [(-kb, -lb1), (kb, -lb1)], y(lbt))
    e = leeg('bovendeur', L(bd_s, 0, yDr), ouder=ax); D = Net()
    doos(D, (-kb + 0.05, yDr, -bd_s - bd_d / 2), (kb - 0.05, yDr + bdh, -bd_s + bd_d / 2), {'zij': 'schuif', '-x': 'kleur:staal', '+x': 'kleur:staal'})
    D.object('bovendeur-vorm', oorsprong=L(bd_s, 0, yDr), ouder=e)
    # benedenhoofd: portaal (twee poten per kant + balk), sleuven, hefdeur als knoop
    sm_ = M.DETAIL['sleuf_marge']; pd, pt, pbh = M.BENEDENHOOFD_PORTAAL; yPt = y(pt); hs = M.HEFDEUR_S; hd = M.HEFDEUR_DIKTE
    for sg in (-1, 1):
        for s_ in (hs - hd / 2 - pd, hs + hd / 2):
            doos(N, (sg * (kb + lo_) - pd / 2, yW, -(s_ + pd)), (sg * (kb + lo_) + pd / 2, yPt, -s_), 'toren', boven=False)
            doos(B, (sg * (kb + lo_) - pd / 2, yW, -(s_ + pd)), (sg * (kb + lo_) + pd / 2, yPt, -s_), 'kleur:zwart')
        N.vlak([(sg * (kb - OP), yBo, -(hs - hd / 2 - sm_)), (sg * (kb - OP), yBo, -(hs + hd / 2 + sm_)), (sg * (kb - OP), yW, -(hs + hd / 2 + sm_)), (sg * (kb - OP), yW, -(hs - hd / 2 - sm_))], 'kleur:donker', (-sg, 0, 0))
    for s_ in (hs - hd / 2 - pd, hs + hd / 2): doos(N, (-kb - 0.2 - pd / 2, yPt - pbh, -(s_ + pd)), (kb + lo_ + pd / 2, yPt, -s_), 'beton', onder=True)
    hb, hh = M.HEFDEUR; yDt = yW; e = leeg('sluisdeur', L(hs, 0, yDt), ouder=ax); D = Net(); Bd = Net()
    doos(D, (-hb / 2, yDt - hh, -(hs + hd / 2)), (hb / 2, yDt, -(hs - hd / 2)), {'zij': 'hefdeur', '-x': 'kleur:staal', '+x': 'kleur:staal', 'boven': 'kleur:donker'}, onder=True)
    doos(Bd, (-hb / 2, yDt - hh, -(hs + hd / 2)), (hb / 2, yDt, -(hs - hd / 2)), 'kleur:zwart', onder=True)
    D.object('sluisdeur-vorm', oorsprong=L(hs, 0, yDt), ouder=e); Bd.object('botsing-sluisdeur', oorsprong=L(hs, 0, yDt), ouder=e, materiaal=M_ONZ)
    print('MAAT sluisdeur-hef', round(y(M.HEFDEUR_OPEN_ONDERKANT) - (yDt - hh), 2))
    # remmingpalen bovenstrooms
    ms, mt_, (md, mtop) = M.MEERPALEN
    for s_ in ms: doos(N, (mt_ - md / 2, y(M.BENEDENPEIL), -s_ - md / 2), (mt_ + md / 2, y(mtop), -s_ + md / 2), 'pijler', afs=M.TOREN_AFSCHUINING); doos(B, (mt_ - md / 2, yF, -s_ - md / 2), (mt_ + md / 2, y(mtop), -s_ + md / 2), 'kleur:zwart')
    # bedieningshuisje (zadeldak, nok langs de kolk) en de vakwerkmast ernaast; maten in X/Z omgerekend naar de sluis-assen
    (hx0, hx1), (hz0, hz1), hv, hn = M.HUISJE; sh_, th_ = M.sluis_assen((hx0 + hx1) / 2, (hz0 + hz1) / 2); hbx, hbz = (hx1 - hx0) / 2, (hz1 - hz0) / 2
    yv, yg, yn = y(hv), y(M.HUISJE_GOOT), y(hn); so, ov = M.DETAIL['huisje_sokkel'], M.DETAIL['huisje_overstek']; dw, dh = M.DETAIL['huisje_deur']
    doos(N, (th_ - hbx, yv - so, -sh_ - hbz), (th_ + hbx, yg, -sh_ + hbz), {'zij': 'huisje'}, boven=False)
    for sg in (-1, 1):                                            # twee dakschilden (nok langs s)
        N.vlak([(th_ + sg * (hbx + ov), yg, -sh_ - hbz - ov), (th_ + sg * (hbx + ov), yg, -sh_ + hbz + ov), (th_, yn, -sh_ + hbz + ov), (th_, yn, -sh_ - hbz - ov)], 'dakplaat', (sg, 1, 0))
    for sg in (-1, 1): N.vlak([(th_ - hbx, yg, -sh_ + sg * hbz), (th_ + hbx, yg, -sh_ + sg * hbz), (th_, yn, -sh_ + sg * hbz)], 'huisje', (0, 0, sg))
    N.vlak([(th_ - hbx - OP, yv, -sh_ + dw), (th_ - hbx - OP, yv, -sh_), (th_ - hbx - OP, yv + dh, -sh_), (th_ - hbx - OP, yv + dh, -sh_ + dw)], 'kleur:deur', (-1, 0, 0))
    doos(B, (th_ - hbx, yv - so, -sh_ - hbz), (th_ + hbx, yn, -sh_ + hbz), 'kleur:zwart')
    ma, mh = M.HUISJE_MAST; vakwerkmast(N, (th_ + hbx + ma, yv - so, -sh_), yv + mh, M.DETAIL['huisje_mast'][0], dikte=M.DETAIL['huisje_mast'][1])
    # wachtplekken en water-masker (de kolk en de uitvaart: daar staat geen meerwater)
    ws_b, ws_o = M.SLUIS_WACHT
    leeg('sluis-boven', L(ws_b, 0, 0.0), ouder=ax, rot_y=math.pi); leeg('sluis-beneden', L(ws_o, 0, y(M.BENEDENPEIL)), ouder=ax)
    vlak_boven(W, [(-kb, -bh1), (kb, -bh1), (kb, -(ws_o + 10)), (-kb, -(ws_o + 10))], OP, 'kleur:zwart')
    N.object('sluis-vast', ouder=ax); B.object('botsing', ouder=ax, materiaal=M_ONZ); W.object('water-masker', ouder=ax, materiaal=M_ONZ)

def oevers(wortel):
    N, B, W = Net(), Net(), Net(); yk = y(M.WESTKADE_BOVEN[1]); yMW, yMO = y(M.MAAIVELD_WEST), y(M.MAAIVELD_OOST); bereik = M.OEVER_BEREIK
    yWater = y(M.BENEDENPEIL)
    # west, bovenstrooms: kade met damwand langs het meer, grasland erachter
    lijn = list(M.WESTOEVER_BOVEN)
    for a, b in zip(lijn, lijn[1:]):
        N.vlak([(a[0], yk, a[1]), (b[0], yk, b[1]), (b[0], y(M.DAMWAND_ONDER), b[1]), (a[0], y(M.DAMWAND_ONDER), a[1])], 'roest', (1, 0, 0))
        doos(B, (min(a[0], b[0]) - M.DETAIL['damwand_botsing'], y(M.DAMWAND_ONDER), a[1]), (max(a[0], b[0]), yk, b[1]), 'kleur:zwart')
    land = [(x - M.WESTKADE_BREEDTE, z) for x, z in lijn]; lb = M.DETAIL['land_breed']
    vlak_boven(N, [lijn[0], lijn[1], land[1], land[0]], yk, 'beton'); vlak_boven(N, [lijn[1], lijn[2], land[2], land[1]], yk, 'beton')
    vlak_boven(N, [land[0], land[1], (land[1][0] - lb, land[1][1]), (land[0][0] - lb, land[0][1])], yk, 'gras')
    vlak_boven(N, [land[1], land[2], (land[2][0] - lb, land[2][1]), (land[1][0] - lb, land[1][1])], yk, 'gras')
    # west: parkeerplaats naast de centrale
    vlak_boven(N, [(M.PARKEER_X, M.DEK_BENEDEN_Z[0]), (M.DEK_BENEDEN_X[0], M.DEK_BENEDEN_Z[0]), (M.DEK_BENEDEN_X[0], M.INLAAT_Z[1]), (M.PARKEER_X, M.INLAAT_Z[1])], yMW, 'asfalt')
    # west, benedenstrooms: beklede helling, voetpad, stortsteen tot het water (dwarsprofiel WESTTALUD_BENEDEN)
    prof = [(M.PARKEER_X, M.WESTTALUD_BENEDEN[0][1])] + list(M.WESTTALUD_BENEDEN); z0, z1 = M.DEK_BENEDEN_Z[0], -bereik
    for (xa, ha), (xb, hb), r in zip(prof, prof[1:], ('gras', 'beton', 'beton', 'stortsteen')):
        N.vlak([(xa, y(ha), z0), (xb, y(hb), z0), (xb, y(hb), z1), (xa, y(ha), z1)], r, (0, 1, 0))
    # oost, bovenstrooms: landtong (scheidingsdam) tussen meer en voorhaven, stortsteen naar beide kanten
    sd = list(M.SCHEIDINGSDAM); ysd = y(M.SCHEIDINGSDAM_BOVEN[1]); vlak_boven(N, sd, ysd, 'gras')
    yt = y(M.TALUD_VOET); talud(N, sd[0], sd[1], ysd, yt, M.DIJK_TALUD, (-1, -0.3)); talud(N, sd[1], sd[2], ysd, yt, M.DIJK_TALUD, (0, 1))
    talud(N, sd[2], sd[3], ysd, yt, M.DIJK_TALUD, (1, 0))
    prisma(B, sd, yF, ysd, 'kleur:zwart', onder=True)
    # oost, benedenstrooms: landtong tussen rivier en sluis, met stortsteen naar de rivier
    lt = list(M.LANDTONG_BENEDEN); vlak_boven(N, lt, yMO, 'gras')
    for a, b in zip(lt, lt[1:3]): talud(N, a, b, yMO, yWater - 0.5, M.DIJK_TALUD, (-1, -0.4))
    prisma(B, lt, yF, yMO, 'kleur:zwart', onder=True)
    # oost: terrein rond de sluis (oostkant van de kolk) en de oostoever benedenstrooms (OOSTTALUD_BENEDEN)
    t0 = M.KOLK_BREEDTE / 2 + M.KOLK_WAND_DIKTE
    tb, sv = M.TERREIN_OOST; vlak_boven(N, [M.sluis_punt(M.KOLK_BEGIN, t0), M.sluis_punt(M.KOLK_BEGIN, tb), M.sluis_punt(M.KOLK_EIND + sv, tb), M.sluis_punt(M.KOLK_EIND + sv, t0)], yMO, 'gras')
    ot = list(M.OOSTTALUD_BENEDEN) + [(M.OOSTTALUD_BENEDEN[-1][0] + lb, M.OOSTTALUD_BENEDEN[-1][1])]
    za, zb = M.sluis_punt(M.KOLK_EIND + sv, 0)[1], -bereik
    for (xa, ha), (xb, hb), r in zip(ot, ot[1:], ('stortsteen', 'gras', 'gras')):
        N.vlak([(xa, y(ha), za), (xb, y(hb), za), (xb, y(hb), zb), (xa, y(ha), zb)], r, (0, 1, 0))
    # drijflijn: drijvers langs een gebogen lijn door de drie punten (kwadratische boog)
    A, Mi, Bp = [Vector((x, 0, z)) for x, z in M.DRIJFLIJN]; C = 2 * Mi - (A + Bp) / 2
    def bez(t): return A * (1 - t) ** 2 + C * 2 * (1 - t) * t + Bp * t * t
    pts = [bez(k / 400) for k in range(401)]; lengte = sum((b - a).length for a, b in zip(pts, pts[1:]))
    dl, dd, ds = M.DRIJVER; e = leeg('drijflijn', tuple(A), ouder=wortel); D = Net()
    if TEL:
        n = 12; P = [bez(k / n) for k in range(n + 1)]
        for a, b in zip(P, P[1:]): balk(D, a, b, dd, 'kleur:boei')
    else:
        n = int(lengte / ds); dist = [0.0]
        for a, b in zip(pts, pts[1:]): dist.append(dist[-1] + (b - a).length)
        for i in range(n):
            d0 = (i + 0.5) * lengte / n; j = next(j for j, v in enumerate(dist) if v >= d0); p = pts[j]; t = (pts[min(j + 1, 400)] - pts[max(j - 1, 0)]).normalized()
            kleur = 'kleur:oranje' if i % 5 == 0 else 'kleur:boei'
            ring = lambda c: [c + Vector((0, dd / 2 * math.sin(2 * math.pi * q / DRIJVER_ZIJDEN), 0)) + t.cross(Vector((0, 1, 0))).normalized() * dd / 2 * math.cos(2 * math.pi * q / DRIJVER_ZIJDEN) for q in range(DRIJVER_ZIJDEN)]
            r0, r1 = ring(p - t * dl / 2), ring(p + t * dl / 2)
            for q in range(DRIJVER_ZIJDEN):
                q1 = (q + 1) % DRIJVER_ZIJDEN; mid = (r0[q] + r0[q1]) / 2 - p
                D.vlak([r0[q], r0[q1], r1[q1], r1[q]], kleur, mid)
            D.vlak(r0, kleur, -t); D.vlak(r1, kleur, t)
    D.object('drijflijn-vorm', oorsprong=tuple(A), ouder=e)
    P = [bez(k / 8) for k in range(9)]
    for a, b in zip(P, P[1:]): balk(B, a, b, dd, 'kleur:zwart')
    print('MAAT drijflijn', round(lengte, 1), 'm')
    # water-masker: de rivier benedenstrooms van de stuw (daar ligt het water 8,6 m lager dan het meer)
    xw = M.WESTTALUD_BENEDEN[0][0]; vlak_boven(W, [(xw, M.DEK_BENEDEN_Z[0]), (M.LANDTONG_BENEDEN[-1][0], M.DEK_BENEDEN_Z[0]), (M.LANDTONG_BENEDEN[-1][0], -bereik), (xw, -bereik)], OP, 'kleur:zwart')
    N.object('oevers-vast', ouder=wortel); B.object('botsing', ouder=wortel, materiaal=M_ONZ); W.object('water-masker', ouder=wortel, materiaal=M_ONZ)

# ---------------------------------------------------------------- bouwen en wegschrijven
DELEN = {'stuw': stuw, 'centrale': centrale, 'sluis': sluis, 'oevers': oevers}
if DEEL == 'dam':                       # ronde 4: de vier delen als knopen in één bestand, met één atlas (zie plan.md, 'zuiniger')
    top = bpy.data.objects.new('dam', None); bpy.context.scene.collection.objects.link(top)
    for d, f in DELEN.items():
        wortel = bpy.data.objects.new(d, None); bpy.context.scene.collection.objects.link(wortel); wortel.parent = top; f(wortel)
        for o in list(bpy.context.scene.objects):
            if o.name in ('botsing', 'water-masker'): o.name = f'{o.name}-{d}'
        dz = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.data.materials[0] is M_DAM and (o.parent is wortel or (o.parent and (o.parent.parent is wortel or (o.parent.parent and o.parent.parent.parent is wortel))))]
        print('MAAT deel', d, 'driehoeken', sum(len(p.vertices) - 2 for o in dz for p in o.data.polygons), 'tekenopdrachten', len(dz))
else:
    wortel = bpy.data.objects.new(DEEL, None); bpy.context.scene.collection.objects.link(wortel); DELEN[DEEL](wortel)
bpy.context.view_layer.update()
zicht = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.data.materials[0] is M_DAM]
tri = sum(len(p.vertices) - 2 for o in zicht for p in o.data.polygons)
P = [o.matrix_world @ v.co for o in zicht for v in o.data.vertices]
mn = (min(p.x for p in P), min(p.z for p in P), min(-p.y for p in P)); mx = (max(p.x for p in P), max(p.z for p in P), max(-p.y for p in P))
print('MAAT', DEEL, 'tel' if TEL else 'pc', 'driehoeken', tri, 'tekenopdrachten', len(zicht), 'min', [round(v, 2) for v in mn], 'max', [round(v, 2) for v in mx])
bpy.ops.export_scene.gltf(filepath=UIT, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=True, export_normals=True,
                          export_animations=False, export_extras=False)
print('geschreven', UIT)
