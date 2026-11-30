# blender -b -P tools/portofoon/alecto-fr300oe.py -- <uitmap>
# Schrijft drie bestanden in <uitmap>: alecto-fr300oe.glb (één portofoon), alecto-fr300oe-lader.glb (laadstation met
# micro-USB-adapter en snoer) en alecto-fr300oe-set.glb (twee sets: vier portofoons in twee laadstations).
# Daarna tools/portofoon/optimaliseer.mjs (meshopt, webp, lege knopen blijven staan); alles in één keer: sh tools/portofoon/bouw.sh
#
# De Alecto FR300OE (PMR446-portofoon, oranje/zwart, IPX7), nagebouwd naar de productfoto's en maten van de fabrikant
# (alectohome.com: 205 x 60 x 60 mm incl. antenne en verpakking-afronding; datasheet v1.1 07-2021) en mediamarkt.nl (1741517).
# Eén set = 2 portofoons + 2 riemclips + 1 laadstation voor twee + adapter (micro-USB, snoer 1,80 m) + 6 AA-batterijen.
# Gemeten op de foto's (de portofoon van 205 mm als maat):
#   P14 (recht van voren, 9,42 px/mm): lijf 131 mm hoog, 61 mm breed bij schouders en voet, 56,5 mm in de taille; antenne
#       74 mm boven het lijf op x = -20,5 mm; glanzend paneel 41,3 x 55,9 mm (y 61,3-117,2); logoplaatje 30,6 x 6 mm (y 52,3-58,3);
#       speakerveld 8 rijen ovale kuiltjes (steek 7 x 5,15 mm), microfoongaatje rechtsboven.
#   P40 (zijkanten en rug, 9,33 px/mm): lijf 38,3 mm diep, met clip 44 mm; zwarte rubberen band opzij van 7,5 tot 26,8 mm vanaf
#       de voorkant; spreektoets (PTT) 11,9 x 30,5 mm op y = 87 (kant van de antenne); SOS-knop 9,2 x 8,3 mm op y = 38,8;
#       poortklep 11,8 x 30,1 mm aan de andere kant; riemclip 72 mm lang (y 51-123), 26 -> 17 mm breed, 6 mm van de rug;
#       rug: naad van het batterijdeksel op y = 104, schroef met muntgleuf (8 mm) en twee laadcontacten (4,5 mm) op y = 27.
#   P11/P13/P103 (laadstation): 135 x 85 x 38 mm (48 mm op de bult middenachter), twee zitplaatsen 58 mm uit elkaar; de
#       portofoons staan dwars in een V (15 graden uit de zuivere zijstand: van voren zie je beide displays schuin, van achteren
#       beide ruggen), de clips naar elkaar; bodemrand van 8 mm met naad, vier voetjes; micro-USB-bus midden achter.
# Aannames (geen foto of maat te vinden, handleiding niet bereikbaar): de vorm van de adapter (gewone kleine zwarte
#   stekkeradapter, 5 V), de diepte van het laadstation (ca. 85 mm, uit de schuine foto P103 en de 61 mm van de portofoon).
# Texturen: tools/portofoon/atlas.png (textuur.py: display met toetsen, logo, poortklep, PTT en SOS uit de productfoto's; de
#   voorkant van het lijf getekend naar de maten uit P14: oranje schaal met ronde schouders, zwarte kap en kin, speakerveld).
#   Alle materialen zijn enkelzijdig.
# Assen: spel-assen (x rechts, y omhoog, z naar voren = de kant van het display) -> Blender (x, -z, y).
# Knopen (lege draaipunten met de vorm als kind, want gltf-transform quantize verschuift mesh-knopen):
#   portofoon: portofoon > romp, antenne, ptt, display, riemclip (met vorm); sos, lamp, laadcontact, greep (leeg, alleen de plek)
#   lader:     lader > huis, snoer, adapter (met vorm); zit-links, zit-rechts, aansluiting, stekker (leeg)
#   set:       elke knoop een eigen naam met volgnummer: lader-1/-2 > huis-, snoer-, adapter-, aansluiting-, stekker-<1|2>;
#              zit-1 .. zit-4; portofoon-1 .. -4 > romp-, antenne-, ptt-, display-, riemclip-, sos-, lamp-, laadcontact-, greep-<1..4>
import bpy, bmesh, sys, os, math, json
from mathutils import Vector, Matrix

UIT = sys.argv[sys.argv.index('--') + 1]
HIER = os.path.dirname(os.path.abspath(__file__))
ATLAS = json.load(open(os.path.join(HIER, 'atlas.json')))
AW, AH = ATLAS['maat']
KLEUR = {k: ((x + 0.5) / AW, 1 - (y + 0.5) / AH) for k, (x, y) in ATLAS['kleuren'].items()}   # effen kleur -> uv van zijn vlakje
sc = bpy.context.scene
MM = 0.001

def P(x, y, z): return Vector((x, -z, y))
def lin(h):                                           # '#rrggbb' (sRGB) -> lineair
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c)

# ---------- materialen ----------
MAT = {}
def maak_materialen():
    MAT.clear()
    def mat(naam, kleur, rough=0.6, metal=0.0, beeld=None):
        m = bpy.data.materials.new(naam); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
        b.inputs['Base Color'].default_value = (*kleur, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
        if beeld:
            t = nt.nodes.new('ShaderNodeTexImage'); t.image = beeld; nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        m.use_backface_culling = True                  # enkelzijdig (glTF doubleSided = false): de helft minder te tekenen
        MAT[naam] = m
    atlas = bpy.data.images.load(os.path.join(HIER, 'atlas.png'))
    # Alle effen kleuren staan als vlakje in de atlas (textuur.py): zo is er maar één materiaal en tekent de telefoon een
    # portofoon in zes tekenopdrachten. Alleen het glanzende display heeft een eigen (gladder) materiaal.
    mat('atlas', (1, 1, 1), 0.62, beeld=atlas)
    mat('display', (1, 1, 1), 0.14, beeld=atlas)

def leeg():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for blok in (bpy.data.meshes, bpy.data.materials, bpy.data.images):
        for m in list(blok): blok.remove(m)
    maak_materialen()

def knoop(naam, ouder=None, pos=(0, 0, 0), rot_y=0.0):
    e = bpy.data.objects.new(naam, None); sc.collection.objects.link(e)
    e.location = P(*pos); e.rotation_euler = (0, 0, rot_y); e.parent = ouder
    return e

class Vorm:                                           # verzamelt vlakken (spel-assen) met materiaal en uv
    def __init__(self): self.bm = bmesh.new(); self.uv = self.bm.loops.layers.uv.new('UV'); self.mats = []
    def mi(self, naam):
        if naam not in self.mats: self.mats.append(naam)
        return self.mats.index(naam)
    def vlak(self, pts, mat, uvs=None, glad=True):
        vs = [self.bm.verts.new(Vector(p)) for p in pts]
        if mat in KLEUR: uvs = [KLEUR[mat]] * len(vs); mat = 'atlas'
        f = self.bm.faces.new(vs); f.material_index = self.mi(mat); f.smooth = glad
        if uvs:
            for l, uv in zip(f.loops, uvs): l[self.uv].uv = uv
        return f
    def klaar(self, naam, ouder, draaipunt=(0, 0, 0), hoek=38):
        bm = self.bm; bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)     # alle vlakken naar buiten: de materialen zijn enkelzijdig
        d = Vector(draaipunt)
        for v in bm.verts: v.co = P(*(v.co - d))
        me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free()
        for m in self.mats: me.materials.append(MAT[m])
        if hasattr(me, 'set_sharp_from_angle'): me.set_sharp_from_angle(angle=math.radians(hoek))
        o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o); o.parent = ouder
        return o

def uv_vak(vak, inkrimp=0.0):                         # (s, t) 0..1 in het vak (t = 0 onder) -> uv in de atlas
    x, y, w, h = ATLAS['vakken'][vak]; k = inkrimp
    return lambda s, t: ((x + (k + s * (1 - 2 * k)) * w) / AW, 1 - (y + (k + (1 - t) * (1 - 2 * k)) * h) / AH)

def omtrek(w, h, r, n=6):                             # afgeronde rechthoek, tegen de klok in (u rechts, v omhoog)
    r = min(r, w / 2, h / 2); pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(n + 1):
            a = math.radians(a0 + 90 * k / n); pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    uit = []
    for p in pts:
        if not uit or (abs(p[0] - uit[-1][0]) + abs(p[1] - uit[-1][1])) > 1e-7: uit.append(p)
    if abs(uit[0][0] - uit[-1][0]) + abs(uit[0][1] - uit[-1][1]) < 1e-7: uit.pop()
    return uit

def plaat(V, midden, n, v, w, h, r, dik, mat, zij=None, vak=None, inkrimp=0.02, rand=0.0, seg=6):
    """Afgerond plaatje op een vlak: midden (op het oppervlak), normaal n, 'omhoog' v, dik = hoe ver het uitsteekt.
    rand > 0: de bovenkant is iets kleiner (afgeschuinde rand)."""
    n = Vector(n).normalized(); v = Vector(v).normalized(); u = v.cross(n); c = Vector(midden)
    om = omtrek(w, h, r, seg); f = uv_vak(vak, inkrimp) if vak else None
    def p3(p, d, s=1.0): return c + u * p[0] * s + v * p[1] * s + n * d
    sx = (w - 2 * rand) / w if rand else 1.0
    top = [p3(p, dik, sx) for p in om]
    V.vlak(top, mat, [f(p[0] / w + 0.5, p[1] / h + 0.5) for p in om] if f else None, glad=False)
    k = len(om)
    for i in range(k):
        j = (i + 1) % k
        V.vlak([p3(om[i], 0), p3(om[j], 0), p3(om[j], dik, sx), p3(om[i], dik, sx)], zij or mat,
               [f(0.5, 0.5)] * 4 if (f and mat not in KLEUR and not zij) else None)

def buis(V, pts, r, mat, zijden=8, dop=True, stralen=None):
    ringen = []
    for k, p in enumerate(pts):
        t = (pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]).normalized()
        a = Vector((0, 1, 0)); a = a - t * a.dot(t)
        if a.length < 1e-4: a = Vector((1, 0, 0)) - t * t.x
        a.normalize(); b = t.cross(a); rr = stralen[k] if stralen else r
        ringen.append([p + (a * math.cos(z / zijden * 2 * math.pi) + b * math.sin(z / zijden * 2 * math.pi)) * rr for z in range(zijden)])
    for k in range(len(ringen) - 1):
        for z in range(zijden):
            V.vlak([ringen[k][z], ringen[k][(z + 1) % zijden], ringen[k + 1][(z + 1) % zijden], ringen[k + 1][z]], mat)
    if dop: V.vlak(ringen[0][::-1], mat, glad=False); V.vlak(ringen[-1], mat, glad=False)

def glad(a, b, t): t = max(0.0, min(1.0, t)); t = t * t * (3 - 2 * t); return a + (b - a) * t

# =====================================================================================================================
# De portofoon
# =====================================================================================================================
BD = 19.15 * MM                                       # halve diepte van het lijf (38,3 mm)
RV, RA = 7.5 * MM, 11.4 * MM                          # hoekstraal voor / achter: de zwarte band zit ertussen (z +11,65 .. -7,75)
HL = 131 * MM                                         # hoogte van het lijf
Y_BODEM = 0.3 * MM                                    # de lamplenzen steken 0,3 mm uit de bodem: daarop staat hij
def halve_breedte(y):                                 # 30,5 mm bij voet en schouders, 28,2 mm in de taille (P14)
    y /= MM
    if y < 22: return 30.5 * MM
    if y < 58: return glad(30.5, 28.2, (y - 22) / 36) * MM
    if y < 78: return 28.2 * MM
    if y < 108: return glad(28.2, 30.5, (y - 78) / 30) * MM
    return 30.5 * MM
NF, NC, NS = 1, 6, 1                                  # vlakke voor-, achter- en zijkant: één vlak; de hoeken rond
def doorsnede(a, b, kr):                              # punten (x, z, soort) rond het lijf; kr = krimp (afronding boven/onder)
    a -= kr; b -= kr; rv = max(RV - kr, 1.5 * MM); ra = max(RA - kr, 1.5 * MM); pts = []
    def boog(cx, cz, r, a0, soort):
        for k in range(NC): pts.append((cx + r * math.cos(math.radians(a0 + 90 * k / NC)), cz + r * math.sin(math.radians(a0 + 90 * k / NC)), soort))
    def lijn(x0, z0, x1, z1, n, soort):
        for k in range(n): pts.append((x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n, soort))
    lijn(-(a - rv), b, a - rv, b, NF, 'voor')         # voorkant, van links naar rechts
    boog(a - rv, b - rv, rv, 90, 'voor'); pts[-NC:] = [(p[0], p[1], 'voor') for p in pts[-NC:]]
    # de boog hierboven loopt van 90° naar 180° (verkeerde kant); goed zetten: van +z naar +x
    pts[-NC:] = [(a - rv + rv * math.sin(math.radians(90 * k / NC)), b - rv + rv * math.cos(math.radians(90 * k / NC)), 'voor') for k in range(NC)]
    lijn(a, b - rv, a, -(b - ra), NS, 'zij')          # rechter zijkant (zwarte band)
    for k in range(NC): pts.append((a - ra + ra * math.cos(math.radians(90 * k / NC)), -(b - ra) - ra * math.sin(math.radians(90 * k / NC)), 'achter'))
    lijn(a - ra, -b, -(a - ra), -b, NF, 'achter')
    for k in range(NC): pts.append((-(a - ra) - ra * math.sin(math.radians(90 * k / NC)), -b + ra - ra * math.cos(math.radians(90 * k / NC)), 'achter'))
    lijn(-a, -(b - ra), -a, b - rv, NS, 'zij')
    for k in range(NC): pts.append((-(a - rv) - rv * math.cos(math.radians(90 * k / NC)), b - rv + rv * math.sin(math.radians(90 * k / NC)), 'voor'))
    return pts

_knoop0 = knoop
def portofoon(ouder=None, pos=(0, 0, 0), rot_y=0.0, naam='portofoon', nr=None):
    """nr: volgnummer in de set; de kindknopen heten dan antenne-<nr>, ptt-<nr> ... (elke naam komt in een bestand één keer voor)."""
    sfx = '' if nr is None else '-%d' % nr
    def knoop(n, *a, **k): return _knoop0(n if n == naam else n + sfx, *a, **k)
    wortel = knoop(naam, ouder, pos, rot_y)
    V = Vorm()
    # ---- lijf: ringen omhoog ----
    RING = [(0.0, 4.0), (1.0, 2.0), (2.6, 0.7), (5.0, 0.0)] + [(y, 0.0) for y in (13, 22, 31, 40, 49, 58, 78, 88, 98, 108)] + [(123.0, 0.0), (126.5, 0.6), (129.0, 2.2), (130.5, 4.6), (131.0, 7.0)]
    ringen = []
    for y, kr in RING:
        yy = max(y * MM, Y_BODEM) if y == 0 else y * MM
        ringen.append((y, [(x, yy, z, s) for x, z, s in doorsnede(halve_breedte(y * MM), BD, kr * MM)]))
    n = len(ringen[0][1]); fv = uv_vak('voor')
    for i in range(len(ringen) - 1):
        y0, A = ringen[i]; y1, B = ringen[i + 1]
        for j in range(n):
            k = (j + 1) % n; soort = A[j][3]
            q = [A[j][:3], A[k][:3], B[k][:3], B[j][:3]]
            if soort == 'voor':                       # de voorkant en de voorhoeken: de getekende voorkant (textuur.py), recht van voren erop gelegd
                V.vlak(q, 'atlas', [fv((p[0] / MM + 31.0) / 62.0, p[1] / MM / 131.0) for p in q])
            else:
                zwart = soort == 'zij' or y1 <= 2.6 or y0 >= 126.5
                V.vlak(q, 'rubber' if zwart else 'oranje')
    V.vlak([p[:3] for p in ringen[0][1]][::-1], 'rubber', glad=False)
    V.vlak([p[:3] for p in ringen[-1][1]], 'rubber', glad=False)
    for f in V.bm.faces: f.normal_update()
    # ---- voorkant: logoplaatje (het speakerveld zit in de textuur van de voorkant) ----
    zf = BD
    plaat(V, (0, 0.0553, zf - 0.0002), (0, 0, 1), (0, 1, 0), 0.0306, 0.0060, 0.003, 0.0007, 'atlas', zij='donker', vak='logo', inkrimp=0.0)
    # ---- zijkanten: ribbels in de rubberen band, poortklep (+x) ----
    ZB = 2.0 * MM                                     # midden van de band in z
    for y in range(22, 68, 4):                        # +x: ribbels van y 22 tot 66
        plaat(V, (halve_breedte(y * MM) - 0.0004, y * MM, ZB), (1, 0, 0), (0, 1, 0), 0.0105, 0.0019, 0.0009, 0.0011, 'rubber', rand=0.0004, seg=2)
    for y in range(46, 68, 4):                        # -x: ribbels tussen SOS en PTT
        plaat(V, (-halve_breedte(y * MM) + 0.0004, y * MM, ZB), (-1, 0, 0), (0, 1, 0), 0.0105, 0.0019, 0.0009, 0.0011, 'rubber', rand=0.0004, seg=2)
    for s in (1, -1):                                 # opstaande rand om knoppen en ribbels (het kader in de band)
        plaat(V, (s * (halve_breedte(0.060) - 0.0006), 0.0620, ZB), (s, 0, 0), (0, 1, 0), 0.0150, 0.0900, 0.0045, 0.0009, 'rubber', rand=0.0006, seg=3)
    plaat(V, (halve_breedte(0.0875) - 0.0006, 0.0875, ZB + 0.0005), (1, 0, 0), (0, 1, 0), 0.0118, 0.0301, 0.0022, 0.0019, 'atlas', vak='poortklep', inkrimp=0.035, rand=0.0005)
    # ---- rug: naad batterijdeksel, kuiltjes, schroef ----
    zr = -BD
    plaat(V, (0, 0.10395, zr + 0.0001), (0, 0, -1), (0, 1, 0), 0.038, 0.0007, 0.0002, 0.00025, 'donker', seg=1)
    for s in (1, -1):
        plaat(V, (s * 0.0155, 0.1135, zr + 0.0003), (0, 0, -1), (0, 1, 0), 0.006, 0.006, 0.003, 0.0005, 'oranje', rand=0.0005, seg=5)
    plaat(V, (0, 0.028, zr + 0.0002), (0, 0, -1), (0, 1, 0), 0.008, 0.008, 0.004, 0.0006, 'metaal', rand=0.0005, seg=6)
    plaat(V, (0, 0.028, zr - 0.0003), (0, 0, -1), (0, 1, 0), 0.006, 0.001, 0.0003, 0.00015, 'donker', seg=1)
    # ---- SOS-knop (-x), lamplenzen in de bodem, laadcontacten op de rug: vorm in de romp, elk een lege knoop op zijn plek ----
    c = (-halve_breedte(0.0388) + 0.0006, 0.0388, ZB + 0.0005)
    plaat(V, c, (-1, 0, 0), (0, 1, 0), 0.0092, 0.0083, 0.002, 0.0019, 'atlas', vak='sos', inkrimp=0.05, rand=0.0005)
    knoop('sos', wortel, (c[0] - 0.0019, c[1], c[2]))
    for s in (1, -1):
        plaat(V, (s * 0.0062, 0.0008, 0.0), (0, -1, 0), (0, 0, 1), 0.008, 0.008, 0.004, 0.0008, 'lens', zij='metaal', seg=6)
        plaat(V, (s * 0.013, 0.027, zr + 0.0002), (0, 0, -1), (0, 1, 0), 0.0045, 0.0045, 0.00225, 0.0005, 'metaal', rand=0.0003, seg=5)
    knoop('lamp', wortel, (0, 0, 0)); knoop('laadcontact', wortel, (0, 0.027, zr))
    romp = V.klaar('romp' + sfx, wortel)

    # ---- antenne: kraag met ribbels, afgeplat blad ----
    AX, AZ = -20.5 * MM, -1.0 * MM
    V = Vorm(); prof = [(126, 8.3, 8.3), (131, 8.3, 8.3), (133.4, 8.0, 8.0), (133.8, 7.3, 7.3), (135.0, 7.3, 7.3), (135.4, 8.0, 8.0), (137.0, 8.0, 8.0),
                        (137.4, 7.3, 7.3), (138.6, 7.3, 7.3), (139.0, 8.0, 8.0), (141.0, 8.0, 8.0), (143.5, 7.5, 6.2), (147, 7.5, 5.6), (170, 7.3, 5.2),
                        (195, 7.0, 4.8), (201.5, 6.8, 4.6), (203.6, 6.0, 4.0), (204.7, 4.4, 2.9), (205.0, 2.6, 1.6)]
    NA = 18; rg = [[(AX + rx * MM * math.cos(2 * math.pi * k / NA), y * MM, AZ + rz * MM * math.sin(2 * math.pi * k / NA)) for k in range(NA)] for y, rx, rz in prof]
    for i in range(len(rg) - 1):
        for k in range(NA): V.vlak([rg[i][k], rg[i + 1][k], rg[i + 1][(k + 1) % NA], rg[i][(k + 1) % NA]], 'rubber')
    V.vlak(rg[-1][::-1], 'rubber', glad=False)
    e = knoop('antenne', wortel, (AX, 0.131, AZ)); V.klaar('antenne' + sfx + '-vorm', e, (AX, 0.131, AZ), hoek=50)

    # ---- PTT (spreektoets) en SOS aan de -x-kant ----
    V = Vorm(); c = (-halve_breedte(0.087) + 0.0006, 0.0871, ZB + 0.0005)
    plaat(V, c, (-1, 0, 0), (0, 1, 0), 0.0119, 0.0305, 0.0025, 0.0022, 'atlas', vak='ptt', inkrimp=0.035, rand=0.0005)
    e = knoop('ptt', wortel, (c[0] - 0.0022, c[1], c[2])); V.klaar('ptt' + sfx + '-vorm', e, (c[0] - 0.0022, c[1], c[2]))

    # ---- display: glanzend paneel met lcd en toetsen ----
    V = Vorm(); c = (0, 0.08925, zf - 0.0002)
    plaat(V, c, (0, 0, 1), (0, 1, 0), 0.0413, 0.0559, 0.0058, 0.0010, 'display', zij='donker', vak='display', inkrimp=0.0, seg=8)
    e = knoop('display', wortel, (0, 0.08925, zf + 0.0008)); V.klaar('display' + sfx + '-vorm', e, (0, 0.08925, zf + 0.0008))

    # ---- riemclip: scharnierblok boven, blad omlaag, nok onderaan tegen de rug ----
    V = Vorm()
    blad = [(124.3, 20.0, -23.6, 2.6), (123.0, 25.0, -23.65, 3.0), (112, 26.0, -23.65, 3.0), (104, 25.0, -23.65, 3.0), (90, 22.0, -23.65, 3.0),
            (70, 19.0, -23.65, 3.0), (60, 17.6, -23.6, 3.0), (55, 17.0, -23.2, 2.8), (52.2, 16.4, -22.5, 2.4), (51.0, 14.0, -22.0, 1.6)]
    sec = [[(s * w / 2 * MM, y * MM, (zc + t * d / 2) * MM) for s, t in ((-1, 1), (1, 1), (1, -1), (-1, -1))] for y, w, zc, d in blad]
    for i in range(len(sec) - 1):
        for k in range(4): V.vlak([sec[i][k], sec[i][(k + 1) % 4], sec[i + 1][(k + 1) % 4], sec[i + 1][k]], 'clip', glad=(k in (0, 2)))
    V.vlak(sec[0][::-1], 'clip', glad=False); V.vlak(sec[-1], 'clip', glad=False)
    def blok(x0, x1, y0, y1, z0, z1, mat):
        q = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        for a in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)): V.vlak([q[i] for i in a], mat, glad=False)
    blok(-0.010, 0.010, 0.1065, 0.1215, -BD - 0.0033, -BD + 0.0005, 'clip')       # scharnierblok
    blok(-0.0055, 0.0055, 0.0525, 0.0560, -BD - 0.0024, -BD + 0.0003, 'clip')     # nok onderaan
    plaat(V, (0, 0.1165, -0.02515 + 0.0002), (0, 0, -1), (0, 1, 0), 0.010, 0.005, 0.0012, 0.0003, 'donker', seg=3)   # venster
    e = knoop('riemclip', wortel, (0, 0.114, -BD)); V.klaar('riemclip' + sfx + '-vorm', e, (0, 0.114, -BD), hoek=30)

    knoop('greep', wortel, (0, 0.062, 0))             # midden van het lijf in de taille: daar pakt de hand hem
    return wortel

def kopie(bron, ouder, pos, rot_y, naam, hernoem):     # gekoppelde kopie (zelfde mesh-gegevens: het bestand blijft klein)
    def rec(o, p, top):
        n = o.copy(); sc.collection.objects.link(n); n.parent = p; n.name = naam if top else hernoem(o.name)
        if top: n.location = P(*pos); n.rotation_euler = (0, 0, rot_y)
        for k in o.children: rec(k, n, False)
        return n
    return rec(bron, ouder, True)

# =====================================================================================================================
# Het laadstation met adapter en snoer
# =====================================================================================================================
LB, LD = 67.5 * MM, 42.5 * MM                         # halve breedte en diepte (135 x 85 mm)
ZIT_X, ZIT_Y = 29.0 * MM, 7.0 * MM
ZIT_V = math.radians(15)                              # de portofoons staan in een V: 15 graden uit de zuivere zijstand (P11, P13, P103:
ZIT_ROT = math.pi / 2 - ZIT_V                         # van voren zie je beide displays schuin, van achteren beide ruggen)
SNOER_LANG = 1.80
def om_y(p, hoek):                                    # draai punt (x, y, z) om de staande as, zoals een knoop met rot_y = hoek
    c, s_ = math.cos(hoek), math.sin(hoek); return (p[0] * c + p[2] * s_, p[1], -p[0] * s_ + p[2] * c)
def lader(ouder=None, pos=(0, 0, 0), naam='lader', nr=None):
    """nr: volgnummer in de set; de kindknopen heten dan huis-<nr>, snoer-<nr>, adapter-<nr>, aansluiting-<nr>, stekker-<nr> en de
    zitplaatsen zit-<2nr-1> (links) en zit-<2nr> (rechts)."""
    sfx = '' if nr is None else '-%d' % nr
    def knoop(n, *a, **k): return _knoop0(n if n == naam or n.startswith('zit-') else n + sfx, *a, **k)
    wortel = knoop(naam, ouder, pos)
    # ---- huis: ringen van buiten naar binnen. Onderaan een rechte bodemrand van 8 mm met een naad, daarboven de kap: opzij en
    #      achter bol omhoog naar het vlakke dek op 38 mm, voor eerst hol uitlopend (een voet) en dan steil; middenachter de bult
    #      (48 mm) waar de portofoons tegenaan staan ----
    V = Vorm(); R0 = 20 * MM; NB, NL = 8, 6
    RAND = [(2.6, 2.0), (0.9, 2.6), (0.0, 4.2), (0.0, 8.4), (0.7, 8.4), (0.7, 9.3), (0.25, 9.3)]
    BOL = [(0.9, 15.0), (2.5, 21.0), (5.5, 27.0), (9.5, 32.0), (14.0, 35.6), (19.0, 37.5), (24.0, 38.0), (32.0, 38.0), (41.5, 38.0)]
    HOL = [(2.2, 11.0), (4.0, 14.5), (5.3, 21.0), (6.6, 28.0), (9.5, 33.5), (14.0, 36.6), (19.0, 37.7), (24.0, 38.0), (41.5, 38.0)]
    basis = []
    for j in range(4):
        for k in range(NB + 1): basis.append((j, 90 * j + 90 * k / NB, None))
        for k in range(1, NL): basis.append((j, None, k / NL))
    def punt(d, j, hoek, t):
        a, b, r = LB - d, LD - d, max(R0 - d, 0.6 * MM)
        cx, cz = ((a - r, b - r), (-(a - r), b - r), (-(a - r), -(b - r)), (a - r, -(b - r)))[j]
        if hoek is not None: h = math.radians(hoek); return (cx + r * math.cos(h), cz + r * math.sin(h))
        h = math.radians(90 * (j + 1)); x0, z0 = cx + r * math.cos(h), cz + r * math.sin(h)
        nx, nz = ((-(a - r), b), (-a, -(b - r)), (a - r, -b), (a, b - r))[j]
        return (x0 + (nx - x0) * t, z0 + (nz - z0) * t)
    def ring(i):
        uit = []
        for j, hoek, t in basis:
            x0, z0 = punt(0, j, hoek, t); wv = glad(0, 1, (z0 / LD - 0.25) / 0.6)       # 1 = voorkant, 0 = opzij en achter
            if i < len(RAND): d, y = RAND[i]
            else: (d1, y1), (d2, y2) = BOL[i - len(RAND)], HOL[i - len(RAND)]; d = d1 + (d2 - d1) * wv; y = y1 + (y2 - y1) * wv
            d *= MM; y *= MM; x, z = punt(d, j, hoek, t)
            bult = 10 * MM * glad(0, 1, d / (22 * MM)) * math.exp(-(x / 0.050) ** 4) * glad(0, 1, (0.012 - z) / 0.035) if y > 0.02 else 0.0
            if z < 0 and i >= len(RAND): z = max(z - 0.6 * d * glad(0, 1, -z / 0.02), -LD + 0.25 * d)   # de achterkant is steiler dan de voorkant (P13)
            uit.append((x, y + bult, z))
        return uit
    rg = [ring(i) for i in range(len(RAND) + len(BOL))]; n = len(rg[0])
    for i in range(len(rg) - 1):
        for j in range(n): V.vlak([rg[i][j], rg[i][(j + 1) % n], rg[i + 1][(j + 1) % n], rg[i + 1][j]], 'lader')
    V.vlak(rg[0], 'lader', glad=False); V.vlak(rg[-1][::-1], 'lader')
    huis = V.klaar('huis' + sfx, wortel, hoek=180)
    # ---- zitplaatsen uitsnijden (boolean): de portofoon staat dwars en 15 graden gedraaid; de kuil is 40,5 x 63,5 mm, 1,1 mm ruimer dan het lijf ----
    W = Vorm()
    for s_ in (1, -1):
        om = [om_y((p[0], 0, p[1]), s_ * ZIT_ROT) for p in omtrek(0.0635, 0.0405, 0.0085, 6)]
        lo = [(s_ * ZIT_X + p[0], ZIT_Y, p[2]) for p in om]; hi = [(x, 0.09, z) for x, y, z in lo]
        k = len(om)
        for i in range(k): W.vlak([lo[i], lo[(i + 1) % k], hi[(i + 1) % k], hi[i]], 'lader')
        W.vlak(lo[::-1], 'lader'); W.vlak(hi, 'lader')
    mes = W.klaar('mes', None)
    m = huis.modifiers.new('zit', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = mes; m.solver = 'EXACT'
    bpy.context.view_layer.objects.active = huis; bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT'); huis.select_set(True)
    bpy.ops.object.modifier_apply(modifier='zit'); bpy.data.objects.remove(mes)
    for p in huis.data.polygons: p.use_smooth = True
    huis.data.set_sharp_from_angle(angle=math.radians(40))
    # ---- kleine delen: vier rubberen voetjes (iets lichter dan het huis, 2 mm hoog), laadpennen, micro-USB-bus ----
    V = Vorm()
    for sx in (1, -1):
        for sz in (1, -1):
            plaat(V, (sx * 0.051, 0.0021, sz * 0.029), (0, -1, 0), (0, 0, 1), 0.011, 0.011, 0.0055, 0.0021, 'voet', rand=0.0006, seg=5)
        for sz in (1, -1):                            # laadpennen in de wand achter de rug van de portofoon, op de hoogte van zijn contacten
            c = om_y((sz * 0.013, 0, -0.02025), sx * ZIT_ROT); nrm = om_y((0, 0, 1), sx * ZIT_ROT)
            plaat(V, (sx * ZIT_X + c[0], ZIT_Y + 0.027, c[2]), nrm, (0, 1, 0), 0.003, 0.003, 0.0015, 0.0008, 'metaal', seg=4)
    ybus = 0.0125
    plaat(V, (0, ybus, -LD + 0.0001), (0, 0, -1), (0, 1, 0), 0.0086, 0.0036, 0.0012, 0.0003, 'metaal', seg=3)
    plaat(V, (0, ybus, -LD - 0.0002), (0, 0, -1), (0, 1, 0), 0.0070, 0.0020, 0.0008, 0.00015, 'donker', seg=3)
    klein = V.klaar('huis-delen', wortel)
    bpy.ops.object.select_all(action='DESELECT'); huis.select_set(True); klein.select_set(True)
    bpy.context.view_layer.objects.active = huis; bpy.ops.object.join(); huis.name = 'huis' + sfx; huis.data.name = 'huis'

    # hier komt de oorsprong van een portofoon; de draaiing (dwars, 15 graden naar voren open) zit erin
    knoop('zit-links' if nr is None else 'zit-%d' % (2 * nr - 1), wortel, (-ZIT_X, ZIT_Y, 0), -ZIT_ROT)
    knoop('zit-rechts' if nr is None else 'zit-%d' % (2 * nr), wortel, (ZIT_X, ZIT_Y, 0), ZIT_ROT)
    knoop('aansluiting', wortel, (0, ybus, -LD))

    # ---- micro-USB-stekker in de bus ----
    V = Vorm(); zs = -LD - 0.0005
    plaat(V, (0, ybus, zs), (0, 0, -1), (0, 1, 0), 0.0105, 0.0065, 0.0015, 0.019, 'snoer', rand=0.0006, seg=3)
    buis(V, [Vector((0, ybus, zs - 0.019)), Vector((0, ybus, zs - 0.024)), Vector((0, ybus, zs - 0.031))], 0, 'snoer', 6, stralen=[0.0029, 0.0024, 0.0019])
    knoop('stekker', wortel, (0, ybus, -LD)); VS = V   # de vorm van de stekker gaat mee in het snoer (één tekenopdracht)
    z_uit = zs - 0.031

    # ---- adapter: kleine zwarte stekkeradapter (aanname), ligt achter het laadstation ----
    AZ0 = -0.262; AX0, AX1 = -0.034, 0.016; AH, AD = 0.024, 0.038   # ligt plat: 50 lang, 24 hoog, 38 breed
    V = Vorm()
    plaat(V, (AX0, AH / 2, AZ0), (1, 0, 0), (0, 1, 0), AD, AH, 0.005, AX1 - AX0, 'snoer', rand=0.0012, seg=4)
    V.vlak([(AX0, AH / 2 + p[1], AZ0 - p[0]) for p in omtrek(AD, AH, 0.005, 4)][::-1], 'snoer', glad=False)
    plaat(V, (AX0, AH / 2, AZ0), (-1, 0, 0), (0, 1, 0), 0.0345, 0.0135, 0.0067, 0.0085, 'snoer', rand=0.0008, seg=5)   # opstaande stekkerkop (Europlug)
    for s_ in (1, -1):                                # twee pennen van 4 mm, 19 mm lang, 18,6 mm uit elkaar
        px = AX0 - 0.0085
        buis(V, [Vector((px, AH / 2, AZ0 + s_ * 0.0093)), Vector((px - 0.0175, AH / 2, AZ0 + s_ * 0.0093)), Vector((px - 0.019, AH / 2, AZ0 + s_ * 0.0093))], 0, 'metaal', 8, stralen=[0.002, 0.002, 0.0012])
    buis(V, [Vector((AX1 - 0.0005, AH / 2, AZ0)), Vector((AX1 + 0.006, AH / 2, AZ0)), Vector((AX1 + 0.013, AH / 2, AZ0))], 0, 'snoer', 6, stralen=[0.0034, 0.0028, 0.0020])   # trekontlasting
    mid = ((AX0 + AX1) / 2, 0, AZ0)
    e = knoop('adapter', wortel, mid); V.klaar('adapter' + sfx + '-vorm', e, mid)

    # ---- snoer van 1,80 m: uit de stekker, in een losse platte krul op tafel, eroverheen naar de adapter ----
    RS = 0.0015; YT = RS; ZC = -0.150
    def pad(R):
        ctl = [Vector((0, ybus, z_uit + 0.001)), Vector((0, ybus, z_uit - 0.006)), Vector((-0.004, 0.007, z_uit - 0.015)), Vector((-0.016, YT, z_uit - 0.026)),
               Vector((-0.040, YT, ZC + 0.040))]
        T = 5.25; N = int(T * 36); steek = 0.0042
        for i in range(N + 1):
            th = math.pi + 2 * math.pi * T * i / N; r = R - steek * T * i / N
            ctl.append(Vector((r * math.cos(th), YT, ZC + r * math.sin(th))))
        ri = R - steek * T; zi = ZC - ri                       # binnenste eind: achteraan, richting +x
        ctl += [Vector((0.014, YT + 0.0022, zi - 0.004)), Vector((0.024, YT + 0.0034, zi - 0.012)), Vector((0.031, YT + 0.0034, zi - 0.022)),
                Vector((0.037, YT + 0.0030, ZC - R - 0.003)), Vector((0.044, YT, ZC - R - 0.016)), Vector((0.052, YT, AZ0 + 0.022)),
                Vector((0.054, 0.004, AZ0 + 0.008)), Vector((0.046, AH / 2 - 0.002, AZ0 + 0.0005)), Vector((AX1 + 0.020, AH / 2, AZ0)), Vector((AX1 + 0.011, AH / 2, AZ0))]
        # Catmull-Rom door de stuurpunten, daarna bemonsteren
        dicht = []
        for i in range(len(ctl) - 1):
            p0, p1, p2, p3 = ctl[max(i - 1, 0)], ctl[i], ctl[i + 1], ctl[min(i + 2, len(ctl) - 1)]
            for k in range(6):
                t = k / 6; dicht.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
        dicht.append(ctl[-1])
        for p in dicht: p.y = max(p.y, YT)                # niet door het tafelblad
        L = sum((dicht[i + 1] - dicht[i]).length for i in range(len(dicht) - 1))
        return dicht, L
    lo, hi = 0.040, 0.075
    for _ in range(40):                               # de krul zo groot dat het snoer precies 1,80 m is
        R = (lo + hi) / 2; pts, L = pad(R)
        if L < SNOER_LANG: lo = R
        else: hi = R
    # bemonsteren: een ring waar het snoer 10 graden van richting veranderd is (of na 20 mm): zo weinig ringen als de bocht toelaat
    uit = [pts[0]]; vorige = (pts[1] - pts[0]).normalized(); weg = 0.0
    for i in range(1, len(pts) - 1):
        weg += (pts[i] - pts[i - 1]).length; r = (pts[i + 1] - pts[i]).normalized()
        if weg >= 0.020 or (weg >= 0.003 and r.angle(vorige) > math.radians(10)): uit.append(pts[i]); vorige = r; weg = 0.0
    uit.append(pts[-1])
    L2 = sum((uit[i + 1] - uit[i]).length for i in range(len(uit) - 1))
    V = VS; buis(V, uit, RS, 'snoer', 5)
    e = knoop('snoer', wortel, (0, ybus, -LD)); V.klaar('snoer' + sfx + '-vorm', e, (0, ybus, -LD), hoek=60)
    print('SNOER lengte %.4f m (hartlijn), %.4f m langs de %d ringen; krul straal %.4f m' % (L, L2, len(uit), R))
    return wortel

def schrijf(naam):
    bpy.context.view_layer.update()
    lo = [1e9] * 3; hi = [-1e9] * 3; tri = 0
    for o in sc.objects:
        if o.type != 'MESH': continue
        tri += sum(len(p.vertices) - 2 for p in o.data.polygons)
        for v in o.data.vertices:
            w = o.matrix_world @ v.co; g = (w.x, w.z, -w.y)
            for i in range(3): lo[i] = min(lo[i], g[i]); hi[i] = max(hi[i], g[i])
    print('MAAT', naam, 'min', [round(v * 1000, 1) for v in lo], 'max', [round(v * 1000, 1) for v in hi], 'mm; driehoeken', tri)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=os.path.join(UIT, naam), export_format='GLB', export_yup=True, export_apply=True)

os.makedirs(UIT, exist_ok=True)
leeg(); portofoon(); schrijf('alecto-fr300oe.glb')
leeg(); lader(); schrijf('alecto-fr300oe-lader.glb')
# De set: twee sets naast elkaar, in elk laadstation twee portofoons (in een V, de clips naar elkaar). Elke knoop heeft een eigen
# naam met een volgnummer: lader-1/-2 (met huis-, snoer-, adapter-, aansluiting-, stekker-<nr>), zit-1 .. zit-4, portofoon-1 .. -4
# (met antenne-, ptt-, display-, riemclip-, greep-, sos-, lamp-, laadcontact-<nr>). De kopieën delen hun vorm (het bestand blijft klein).
leeg(); wortel = knoop('alecto-fr300oe-set'); p0 = None; l0 = None; nr = 0
def ander_nr(n, oud, nieuw):                          # 'antenne-1' -> 'antenne-3', 'antenne-1-vorm' -> 'antenne-3-vorm'
    delen = n.split('.')[0].split('-'); i = max(k for k, d in enumerate(delen) if d.isdigit()); delen[i] = str(int(delen[i]) - oud + nieuw); return '-'.join(delen)
for i, x in enumerate((-0.0775, 0.0775)):
    if l0 is None: l0 = lader(wortel, (x, 0, 0), 'lader-1', 1)
    else: kopie(l0, wortel, (x, 0, 0), 0.0, 'lader-%d' % (i + 1), lambda n: ander_nr(n, 1, 2 * i + 1) if n.startswith('zit-') else ander_nr(n, 1, i + 1))
    for zx, rot in ((-ZIT_X, -ZIT_ROT), (ZIT_X, ZIT_ROT)):
        nr += 1
        if p0 is None: p0 = portofoon(wortel, (x + zx, ZIT_Y, 0), rot, 'portofoon-1', 1)
        else: kopie(p0, wortel, (x + zx, ZIT_Y, 0), rot, 'portofoon-%d' % nr, lambda n, nr=nr: ander_nr(n, 1, nr))
schrijf('alecto-fr300oe-set.glb')
print('klaar')
