# blender -b -P tools/livescope/livescope.py -- <uitmap>
# Schrijft in <uitmap>: gls10.glb, lvs32.glb, lvs34.glb, kabel-transducer-lvs32.glb, kabel-transducer-lvs34.glb, kabel-stroom.glb,
# kabel-netwerk.glb, kabel-netwerk-adapter.glb, livescope-set.glb en livescope-plus-set.glb.
# Daarna tools/portofoon/optimaliseer.mjs (meshopt, webp, lege knopen blijven staan); alles in één keer: sh tools/livescope/bouw.sh
#
# Garmin LiveScope, nagebouwd naar de maten, tekeningen en productfoto's van Garmin zelf:
#   Panoptix LiveScope System (010-01864-00): GLS 10 + LVS32      static.garmin.com/pumac/Panoptix_Livescope_Install_EN.pdf
#   LiveScope Plus System (010-02706-00): dezelfde GLS 10 + LVS34 www8.garmin.com/manuals/webhelp/GUID-B524FC8E-.../Livescope_Plus_LVS34_Install_EN-US.pdf
# Maten van Garmin (handleidingen en garmin.com):
#   GLS 10  245 x 149 x 65 mm, 1,96 kg     LVS32  136,4 x 96,5 x 44,5 mm, 850 g     LVS34  161,7 x 77,5 x 47,8 mm, 1018 g
#   transducerkabel 6,1 m (20 ft), 21 pennen; netwerkkabel 2 m (010-12528-00); adapterkabel 0,5 m (010-12531-01);
#   stroomkabel 2,7 m (010-11425-01, de lengte uit de tabel van de handleiding); shaftbeugel 8 graden schuin, bouten M6.
# Gemeten op de foto's en tekeningen van Garmin:
#   GLS 10 recht van voren (garmin-010-12954-00, 7,43 px/mm): kast 217 mm zonder oren, frontpaneel 208 x 39 mm en iets achterover,
#       voetplaat 7 mm met vier oren (sleutelgaten), 11 koelribben in de lengte (steek 11,9 mm) en links en rechts een blok
#       dwarslamellen; bussen vanaf het midden van het paneel: aardbout -79 mm, POWER -42,5 (rood, Ø 15), NETWORK -2,8 (lichtblauw,
#       Ø 11,5), STATUS-led +15, XDCR +39 (Ø 26, 21 pennen); GARMIN verdiept op de schuine rand boven het paneel.
#   LVS32 van opzij (Panoptix_LiveScope_Perspective_Mode_Mount_Install, 4,73 px/mm): vlakke bovenkant, achterkant 35 mm recht,
#       punt 46 mm van achter en 96,5 mm onder de bovenkant, één schuine lijn (het zendvlak, 44 graden) naar de voorkant waar de
#       rand nog 8,5 mm dik is; getande naaf Ø 36 op 53 mm van achter en 28 mm onder de bovenkant; tule Ø 16,5 x 31 mm op 30 mm van
#       achter; de kabel is een dubbele kabel (twee aders naast elkaar, samen 10,8 x 5,4 mm; zo staat hij op alle beelden van Garmin).
#   LVS34 van opzij (Livescope_Plus_LVS34_Transom_Mount_Kit_Install, 4,74 px/mm): een blok met het zendvlak als platte onderkant
#       (161,6 mm lang) en daar haaks op 77,5 mm hoog: dat zijn precies de maten van Garmin. Het blok hangt 22,75 graden gekanteld
#       aan een brede rand (47,8 mm, 23 mm hoog) die in de tekening waterpas ligt; daarin zit het draaipunt met de handknop.
#       Onder de rand de wig met het zendvlak (punt 50 mm achter en 88 mm onder het draaipunt), erboven een verhoging (17 mm).
#       De geribbelde knikbeschermer (Ø 20 x 37 mm, 5 ribbels) staat boven op die verhoging, aan het eind waar de wig het
#       ondiepst is en naast het witte GARMIN: zo staat hij op de twee productbeelden van Garmin (los, en op de barrelmount).
#       LET OP: in de lijntekening van de spiegelmount staat de knikbeschermer aan het andere eind (boven de punt van de wig);
#       de twee productbeelden zijn hier gevolgd. Ronde kabel Ø 9 mm.
#   Stekkers (garmin-010-12855-00, -12528-00, -12531-10, -11425-01): 21-pens Ø 29 x 56 mm, netwerk klein Ø 14 x 45 mm met
#       lichtblauwe punt Ø 11,5, netwerk groot (RJ45 in schroefkraag) Ø 25 x 65 mm, stroom rode schroefkraag Ø 15 x 46 mm.
# Aannames (geen foto of maat te vinden): de onder- en achterkant van de GLS 10 (effen), de precieze vorm van de perspective
#   mount en de barrelmount (naar de tekeningen geschat tegen de naaf van 36 mm), de dikte van de kabels (± 1 mm), de breedte van
#   de wig van beide transducers (39-40 mm, smaller dan de bovenrand).
# Texturen: tools/livescope/atlas.png (textuur.py): de opschriften van het frontpaneel, het verdiepte en het witte GARMIN en de
#   voorkant van de drie bussen zijn uit de productfoto's van Garmin geknipt; alle effen kleuren staan als vlakje in dezelfde
#   atlas. Materialen: 'atlas' (alles), 'metaal' (RVS bouten, slangklem, koperen draadeinden; zelfde atlas) en 'led' (de
#   STATUS-led van de GLS 10: eigen materiaal dat het spel kan laten oplichten). Alle materialen zijn enkelzijdig.
# Assen: spel-assen (x rechts, y omhoog, z naar voren) -> Blender (x, -z, y).
# Knopen (lege draaipunten met de vorm als kind <naam>-vorm, want gltf-transform quantize verschuift mesh-knopen):
#   gls10:  gls10 > kast (vorm); power, network, xdcr (leeg: de punt van de bus, +z wijst uit de bus), aarde, led (vorm), greep
#   lvs32 / lvs34: wortel op de grond onder de hartlijn van de paal > paal (leeg, de as van de paal op de hoogte van het draaipunt,
#           +y langs de paal), klem (vorm: de shaftbeugel om de paal), draaipunt (leeg, 8 graden gekanteld; draai om zijn eigen x-as om de
#           transducer omlaag of vooruit te laten kijken) > huis (vorm), knop (alleen lvs34), kabel-uit (waar de kabel de tule
#           verlaat, +z langs de kabel naar buiten), bundel (midden van het zendvlak, +z = midden van de bundel), greep
#   kabels: kabel (vorm); stekker-a / stekker-b (de punt van de stekker, +z wijst uit de stekker); de transducerkabel heeft
#           stekker-gls en kabel-uit (het eind dat vast in de tule van de transducer zit); de stroomkabel stekker-gls, plus, min, zekering
#   sets:   dezelfde knopen, met de naam van het onderdeel ervoor (gls10-power, lvs32-draaipunt, kabel-stroom-plus ...)
import bpy, bmesh, sys, os, math, json
from mathutils import Vector, Matrix

UIT = sys.argv[sys.argv.index('--') + 1]
HIER = os.path.dirname(os.path.abspath(__file__))
ATLAS = json.load(open(os.path.join(HIER, 'atlas.json')))
AW, AH = ATLAS['maat']
KLEUR = {k: ((x + 0.5) / AW, 1 - (y + 0.5) / AH) for k, (x, y) in ATLAS['kleuren'].items()}   # effen kleur -> uv van zijn vlakje
METAAL = ('rvs', 'koper')                              # deze kleuren krijgen het metalen materiaal
sc = bpy.context.scene
MM = 0.001
cos, sin, rad = math.cos, math.sin, math.radians

def P(x, y, z): return Vector((x, -z, y))
C4 = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))        # spel -> Blender
def spelmatrix(pos=(0, 0, 0), ry=0.0, rx=0.0, rz=0.0):
    return Matrix.Translation(Vector(pos)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X')

# ---------- materialen ----------
MAT = {}
def maak_materialen():
    MAT.clear()
    atlas = bpy.data.images.load(os.path.join(HIER, 'atlas.png'))
    def mat(naam, rough, metal=0.0, emis=None):
        m = bpy.data.materials.new(naam); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
        b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
        if emis:
            b.inputs['Base Color'].default_value = (0.02, 0.06, 0.02, 1)
            b.inputs['Emission Color'].default_value = (*emis, 1); b.inputs['Emission Strength'].default_value = 1.0
        else:
            t = nt.nodes.new('ShaderNodeTexImage'); t.image = atlas; nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        m.use_backface_culling = True                  # enkelzijdig
        MAT[naam] = m
    mat('atlas', 0.62); mat('metaal', 0.38, 1.0); mat('led', 0.4, emis=(0.1, 1.0, 0.25))

def leeg():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for blok in (bpy.data.meshes, bpy.data.materials, bpy.data.images):
        for m in list(blok): blok.remove(m)
    maak_materialen()

def knoop(naam, ouder=None, pos=(0, 0, 0), ry=0.0, rx=0.0, rz=0.0):
    e = bpy.data.objects.new(naam, None); sc.collection.objects.link(e); e.parent = ouder
    e.matrix_local = C4 @ spelmatrix(pos, ry, rx, rz) @ C4.inverted()
    return e

class Vorm:                                           # verzamelt vlakken (spel-assen) met materiaal en uv
    def __init__(self): self.bm = bmesh.new(); self.uv = self.bm.loops.layers.uv.new('UV'); self.mats = []
    def mi(self, naam):
        if naam not in self.mats: self.mats.append(naam)
        return self.mats.index(naam)
    def vlak(self, pts, mat, uvs=None, glad=True):
        vs = [self.bm.verts.new(Vector(p)) for p in pts]
        if mat in KLEUR: uvs = [KLEUR[mat]] * len(vs); mat = 'metaal' if mat in METAAL else 'atlas'
        try: f = self.bm.faces.new(vs)
        except ValueError: return None
        f.material_index = self.mi(mat); f.smooth = glad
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
        if hasattr(me, 'set_sharp_from_angle'): me.set_sharp_from_angle(angle=rad(hoek))
        o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o); o.parent = ouder
        return o

def uv_vak(vak, inkrimp=0.0):                         # (s, t) 0..1 in het vak (t = 0 onder) -> uv in de atlas
    x, y, w, h = ATLAS['vakken'][vak]; k = inkrimp
    return lambda s, t: ((x + (k + s * (1 - 2 * k)) * w) / AW, 1 - (y + (k + (1 - t) * (1 - 2 * k)) * h) / AH)

def omtrek(w, h, r, n=6):                             # afgeronde rechthoek, tegen de klok in (u rechts, v omhoog)
    r = min(r, w / 2, h / 2); pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(n + 1):
            a = rad(a0 + 90 * k / n); pts.append((cx + r * cos(a), cy + r * sin(a)))
    uit = []
    for p in pts:
        if not uit or (abs(p[0] - uit[-1][0]) + abs(p[1] - uit[-1][1])) > 1e-7: uit.append(p)
    if abs(uit[0][0] - uit[-1][0]) + abs(uit[0][1] - uit[-1][1]) < 1e-7: uit.pop()
    return uit

def opp(poly): return 0.5 * sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))
def inzet(poly, c):                                   # veelhoek c naar binnen (verstek op de hoeken)
    s = 1 if opp(poly) > 0 else -1; n = len(poly); uit = []
    for i in range(n):
        p, v, q = Vector(poly[i - 1]), Vector(poly[i]), Vector(poly[(i + 1) % n])
        d1 = (v - p).normalized(); d2 = (q - v).normalized()
        n1 = Vector((-d1.y, d1.x)) * s; n2 = Vector((-d2.y, d2.x)) * s
        m = (n1 + n2) / max(1 + n1.dot(n2), 0.35) * c
        uit.append((v.x + m.x, v.y + m.y))
    return uit

AS = {'x': lambda a, p, q: (a, q, p),                 # veelhoek in (z, y), uitgetrokken langs x
      'y': lambda a, p, q: (p, a, q),                 # veelhoek in (x, z), uitgetrokken langs y
      'z': lambda a, p, q: (p, q, a)}                 # veelhoek in (x, y), uitgetrokken langs z
def naar_buiten(V, pts, mat, buiten, uvs=None, glad=True):
    """vlak met de normaal in de richting 'buiten' (de materialen zijn enkelzijdig)"""
    n = Vector((0, 0, 0)); q = [Vector(p) for p in pts]
    for i in range(len(q)): a, b = q[i], q[(i + 1) % len(q)]; n += Vector(((a.y - b.y) * (a.z + b.z), (a.z - b.z) * (a.x + b.x), (a.x - b.x) * (a.y + b.y)))
    if n.dot(Vector(buiten)) < 0: pts = pts[::-1]; uvs = uvs[::-1] if uvs else None
    return V.vlak(pts, mat, uvs, glad)

def prisma(V, poly, as_, a0, a1, mat, c=0.0, kap0=True, kap1=True, poly1=None, glad=False):
    """veelhoek uittrekken langs een as van a0 naar a1; c = afgeschuinde rand; poly1 = andere veelhoek aan het eind (zelfde aantal punten)"""
    f = AS[as_]; n = len(poly); pb = poly1 or poly
    if a1 < a0: a0, a1 = a1, a0; poly, pb = pb, poly
    lagen = [(a0, inzet(poly, c)), (a0 + c, poly), (a1 - c, pb), (a1, inzet(pb, c))] if c else [(a0, poly), (a1, pb)]
    ax = {'x': Vector((1, 0, 0)), 'y': Vector((0, 1, 0)), 'z': Vector((0, 0, 1))}[as_]
    for (h0, p0), (h1, p1) in zip(lagen, lagen[1:]):
        for i in range(n):
            j = (i + 1) % n; q = [f(h0, *p0[i]), f(h0, *p0[j]), f(h1, *p1[j]), f(h1, *p1[i])]
            s = 1 if opp(poly) > 0 else -1
            d = Vector(p0[j]) - Vector(p0[i]); n2 = Vector((d.y, -d.x)) * s          # buitennormaal in het vlak van de veelhoek
            nb = Vector(f(0, n2.x, n2.y)) + ax * (1e-9)
            naar_buiten(V, q, mat, nb, glad=glad)
    if kap0: naar_buiten(V, [f(lagen[0][0], *p) for p in lagen[0][1]], mat, -ax, glad=False)
    if kap1: naar_buiten(V, [f(lagen[-1][0], *p) for p in lagen[-1][1]], mat, ax, glad=False)

def blok(V, x0, x1, y0, y1, z0, z1, mat, c=0.0):
    prisma(V, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], 'y', y0, y1, mat, c)

def stelsel(n):
    n = Vector(n).normalized(); h = Vector((0, 1, 0))
    if abs(n.dot(h)) > 0.95: h = Vector((0, 0, 1))
    e1 = (h - n * h.dot(n)).normalized(); e2 = n.cross(e1); return n, e1, e2

def draai(V, c, n, prof, mat, zijden=16, begin=True, eind=True, eindvak=None, eindmat=None, fase=0.0, lob=None):
    """omwentelingsvorm langs de as n vanaf punt c. prof: [(s, r)] of [(s, r, mat)] (mat geldt voor het stuk vóór dit punt).
    lob = (aantal, diepte): de omtrek golft (handknop)."""
    n, e1, e2 = stelsel(n); c = Vector(c); ringen = []
    for pr in prof:
        s, r = pr[0], pr[1]; ring = []
        for k in range(zijden):
            a = fase + 2 * math.pi * k / zijden; rr = r
            if lob: rr = r - lob[1] * (0.5 - 0.5 * cos(lob[0] * a)) if r > lob[2] else r
            ring.append(c + n * s + (e1 * cos(a) + e2 * sin(a)) * rr)
        ringen.append(ring)
    for i in range(len(ringen) - 1):
        m = prof[i + 1][2] if len(prof[i + 1]) > 2 else mat
        for k in range(zijden):
            j = (k + 1) % zijden; V.vlak([ringen[i][k], ringen[i][j], ringen[i + 1][j], ringen[i + 1][k]], m)
    if begin: V.vlak(ringen[0][::-1], prof[0][2] if len(prof[0]) > 2 else mat, glad=False)
    if eind:
        if eindvak:
            f = uv_vak(eindvak, 0.02)
            V.vlak(ringen[-1], 'atlas', [f(0.5 - 0.5 * sin(fase + 2 * math.pi * k / zijden), 0.5 + 0.5 * cos(fase + 2 * math.pi * k / zijden)) for k in range(zijden)], glad=False)
        else: V.vlak(ringen[-1], eindmat or (prof[-1][2] if len(prof[-1]) > 2 else mat), glad=False)

def plaat(V, midden, n, v, w, h, r, dik, mat, zij=None, vak=None, inkrimp=0.02, rand=0.0, seg=6):
    """Afgerond plaatje op een vlak: midden (op het oppervlak), normaal n, 'omhoog' v, dik = hoe ver het uitsteekt."""
    n = Vector(n).normalized(); v = Vector(v); v = (v - n * v.dot(n)).normalized(); u = v.cross(n); c = Vector(midden)
    om = omtrek(w, h, r, seg); f = uv_vak(vak, inkrimp) if vak else None
    def p3(p, d, s=1.0): return c + u * p[0] * s + v * p[1] * s + n * d
    sx = (w - 2 * rand) / w if rand else 1.0
    V.vlak([p3(p, dik, sx) for p in om], mat if not vak else 'atlas', [f(p[0] / w + 0.5, p[1] / h + 0.5) for p in om] if f else None, glad=False)
    k = len(om)
    for i in range(k):
        j = (i + 1) % k
        V.vlak([p3(om[i], 0), p3(om[j], 0), p3(om[j], dik, sx), p3(om[i], dik, sx)], zij or mat)

def ribbels(s0, s1, r0, r1, n, diep, mat):            # profiel van een geribbelde knikbeschermer of kartelring
    uit = []; stap = (s1 - s0) / n
    for i in range(n):
        a = s0 + i * stap; ra = r0 + (r1 - r0) * i / n; rb = r0 + (r1 - r0) * (i + 1) / n
        uit += [(a, ra - diep, mat), (a + stap * 0.12, ra, mat), (a + stap * 0.62, rb, mat), (a + stap * 0.74, rb - diep, mat)]
    return uit + [(s1, r1 - diep, mat)]

def kabelbuis(V, pts, mat, r=None, twin=None, dop=(True, True), mats=None):
    """kabel langs een lijn. r = ronde kabel; twin = (halve breedte, halve dikte): dubbele kabel (twee aders naast elkaar, plat op de grond)."""
    if twin:
        hb, hd = twin; cx = hb - hd; dsn = []
        for k in range(4): a = rad(-90 + 180 * k / 3); dsn.append((cx + hd * cos(a), hd * sin(a)))
        dsn.append((0, hd * 0.62))
        for k in range(4): a = rad(90 + 180 * k / 3); dsn.append((-cx + hd * cos(a), hd * sin(a)))
        dsn.append((0, -hd * 0.62))
    else: z = 8 if r > 0.004 else 6; dsn = [(r * cos(2 * math.pi * k / z), r * sin(2 * math.pi * k / z)) for k in range(z)]
    ringen = []; a = None
    for k, p in enumerate(pts):
        t = (pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]).normalized()
        if a is None:
            a = Vector((0, 1, 0));
            if abs(a.dot(t)) > 0.9: a = Vector((1, 0, 0))
        a = (a - t * a.dot(t)).normalized(); b = t.cross(a)        # a blijft zoveel mogelijk omhoog wijzen: de kabel draait niet om zijn as
        ringen.append([p + b * x + a * y for x, y in dsn])
    z = len(dsn)
    for k in range(len(ringen) - 1):
        m = mats[k] if mats else mat
        for i in range(z): V.vlak([ringen[k][i], ringen[k + 1][i], ringen[k + 1][(i + 1) % z], ringen[k][(i + 1) % z]], m)
    if dop[0]: V.vlak(ringen[0], mat, glad=False)
    if dop[1]: V.vlak(ringen[-1][::-1], mats[-1] if mats else mat, glad=False)

def catmull(ctl, k=6):
    uit = []
    for i in range(len(ctl) - 1):
        p0, p1, p2, p3 = ctl[max(i - 1, 0)], ctl[i], ctl[i + 1], ctl[min(i + 2, len(ctl) - 1)]
        for j in range(k):
            t = j / k; uit.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    uit.append(ctl[-1]); return uit
def lengte(pts): return sum((pts[i + 1] - pts[i]).length for i in range(len(pts) - 1))
def op_de_grond(wortel):
    """schuif de kinderen van de wortel zo dat het laagste punt precies op y = 0 ligt (de wortel zelf blijft op de grond)"""
    bpy.context.view_layer.update(); laag = 1e9
    def rec(o):
        nonlocal laag
        if o.type == 'MESH':
            for v in o.data.vertices: laag = min(laag, (o.matrix_world @ v.co).z)
        for k in o.children: rec(k)
    rec(wortel); laag -= wortel.matrix_world.translation.z
    for k in wortel.children: k.location.z -= laag
    return laag
def glad(a, b, t): t = max(0.0, min(1.0, t)); t = t * t * (3 - 2 * t); return a + (b - a) * t

# =====================================================================================================================
# GLS 10: de zwarte doos (245 x 149 x 65 mm). x = 0 in het midden, voorkant (het paneel met de bussen) naar +z.
# =====================================================================================================================
GL_HOEK = rad(9.7)                                    # het frontpaneel helt achterover
GL_N = Vector((0, sin(GL_HOEK), cos(GL_HOEK))); GL_V = Vector((0, cos(GL_HOEK), -sin(GL_HOEK)))
GL_Y0, GL_Y1, GL_Z0 = 13.0, 51.0, 71.0                # onder- en bovenrand van het paneel (mm), z van de onderrand
def gl_punt(x, h, uit=0.0):                           # punt op het paneel: x vanaf het midden, h boven het midden van het paneel (mm)
    m = Vector((0, (GL_Y0 + GL_Y1) / 2, GL_Z0 - (GL_Y1 - GL_Y0) / 2 * math.tan(GL_HOEK))) * MM
    return m + Vector((x * MM, 0, 0)) + GL_V * h * MM + GL_N * uit * MM
GL_BUS = {'power': (-42.5, -6.5, 11.0), 'network': (-2.8, -9.5, 10.0), 'xdcr': (39.0, -3.5, 12.0), 'aarde': (-79.0, 3.0, 2.0), 'led': (15.0, -7.5, 0.6)}

def gls10(ouder=None, pos=(0, 0, 0), ry=0.0, naam='gls10', voor=''):
    wortel = knoop(naam, ouder, pos, ry)
    V = Vorm()
    # ---- voetplaat met vier oren (sleutelgaten) ----
    prisma(V, [(x * MM, z * MM) for x, z in omtrek(217, 149, 5, 3)], 'y', 0, 7 * MM, 'kast', c=0.8 * MM)
    for sx in (1, -1):
        for sz in (1, -1):
            cx, cz = sx * 113.5, sz * 61.0
            prisma(V, [((cx + x) * MM, (cz + z) * MM) for x, z in omtrek(18, 24, 5, 3)], 'y', 0, 7 * MM, 'kast', c=0.8 * MM)
            plaat(V, ((cx + sx * 2.5) * MM, 7 * MM, cz * MM), (0, 1, 0), (0, 0, 1), 0.0062, 0.0062, 0.0031, 0.00015, 'donker', seg=4)
            plaat(V, ((cx - sx * 1.2) * MM, 7 * MM, cz * MM), (0, 1, 0), (0, 0, 1), 0.0064, 0.0034, 0.0017, 0.00015, 'donker', seg=3)
    prisma(V, [(x * MM, z * MM) for x, z in omtrek(213, 145, 5, 3)], 'y', 7 * MM, GL_Y0 * MM, 'kast')
    # ---- kast: ringen omhoog; het front helt achterover, boven het paneel de schuine rand met GARMIN ----
    RING = [(GL_Y0, 104.5, GL_Z0, -70.5), (GL_Y1, 103.5, GL_Z0 - (GL_Y1 - GL_Y0) * math.tan(GL_HOEK), -70.0), (57.0, 101.0, 46.0, -68.5)]
    rg = []
    for y, hw, zv, za in RING:
        om = omtrek(2 * hw, zv - za, 6, 3); rg.append([(x * MM, y * MM, (z + (zv + za) / 2) * MM) for x, z in om])
    n = len(rg[0])
    for i in range(len(rg) - 1):
        for j in range(n): k = (j + 1) % n; V.vlak([rg[i][j], rg[i + 1][j], rg[i + 1][k], rg[i][k]], 'kast')
    V.vlak(rg[-1][::-1], 'kast', glad=False); V.vlak(rg[0], 'kast', glad=False)
    # ---- koelribben: 11 in de lengte in het midden, links en rechts tien dwarslamellen die over de schouder omlaag lopen ----
    for i in range(11):
        x = (i - 5) * 11.9 * MM
        prisma(V, [(-0.0685, 0.0565), (-0.0685, 0.065), (0.040, 0.065), (0.0465, 0.0565)], 'x', x - 0.0012, x + 0.0012, 'kast')
    for sx in (1, -1):
        for i in range(10):
            z = (-63.0 + i * 11.6) * MM
            prisma(V, [(sx * 0.072, 0.0565), (sx * 0.072, 0.065), (sx * 0.097, 0.065), (sx * 0.1075, 0.053), (sx * 0.1075, 0.030), (sx * 0.1035, 0.030), (sx * 0.1005, 0.0565)],
                   'z', z - 0.0027, z + 0.0027, 'kast')
        prisma(V, [(sx * 0.0700, 0.0565), (sx * 0.0700, 0.065), (sx * 0.0735, 0.065), (sx * 0.0735, 0.0565)], 'z', -0.0685, 0.0465, 'kast')
    # ---- frontpaneel (opschriften uit de productfoto) en het verdiepte GARMIN op de schuine rand ----
    plaat(V, gl_punt(0, 0, -0.05), GL_N, GL_V, 0.208, 0.0385, 0.003, 0.0004, 'kast', vak='paneel', inkrimp=0.0, seg=3)
    bn = Vector((0, 18.5, 6.0)).normalized(); bv = Vector((0, 6.0, -18.5)).normalized()
    plaat(V, Vector((0, 0.054, 0.05525)) - bn * 0.00005, bn, bv, 0.071, 0.017, 0.002, 0.0003, 'kast', vak='garmin-relief', inkrimp=0.0, seg=2)
    # ---- de bussen ----
    x, h, L = GL_BUS['power']
    draai(V, gl_punt(x, h), GL_N, [(0, 0.0105, 'donker'), (0.004, 0.0105, 'donker')], 'donker', 6, begin=False, fase=rad(30))
    draai(V, gl_punt(x, h, 4), GL_N, [(0, 0.0075, 'rood')] + ribbels(0.001, 0.006, 0.0075, 0.0075, 4, 0.0005, 'rood') + [(0.007, 0.0072, 'rood')], 'rood', 12, begin=False, eindvak='power')
    x, h, L = GL_BUS['network']
    draai(V, gl_punt(x, h), GL_N, [(0, 0.0085, 'donker'), (0.0035, 0.0085, 'donker')], 'donker', 6, begin=False, fase=rad(30))
    draai(V, gl_punt(x, h, 3.5), GL_N, [(0, 0.00575, 'blauw')] + ribbels(0.001, 0.0055, 0.00575, 0.00575, 4, 0.0004, 'blauw') + [(0.0065, 0.0055, 'blauw')], 'blauw', 10, begin=False, eindvak='netwerk')
    x, h, L = GL_BUS['xdcr']
    draai(V, gl_punt(x, h), GL_N, [(0, 0.0155, 'donker'), (0.005, 0.0155, 'donker')], 'donker', 6, begin=False, fase=rad(30))
    draai(V, gl_punt(x, h, 5), GL_N, [(0, 0.013, 'zwart')] + ribbels(0.001, 0.006, 0.013, 0.013, 4, 0.0005, 'zwart') + [(0.007, 0.0128, 'zwart'), (0.007, 0.0098, 'zwart'), (0.0058, 0.0098, 'donker')],
          'zwart', 16, begin=False, eindvak='xdcr')
    x, h, L = GL_BUS['aarde']                         # aardbout met kabeloog
    plaat(V, gl_punt(x, h - 5.5), GL_N, GL_V, 0.0042, 0.013, 0.0015, 0.0010, 'rvs', seg=2)
    draai(V, gl_punt(x, h), GL_N, [(0, 0.0036, 'rvs'), (0.0017, 0.0036, 'rvs'), (0.0024, 0.0026, 'rvs')], 'rvs', 10, begin=False)
    V.klaar(voor + 'kast-vorm', knoop(voor + 'kast', wortel))
    # ---- STATUS-led: eigen materiaal ----
    x, h, L = GL_BUS['led']; V = Vorm(); c = gl_punt(x, h, 0.35)
    draai(V, c, GL_N, [(0, 0.0010), (0.0003, 0.0008)], 'led', 8, begin=False)
    e = knoop(voor + 'led', wortel, c); V.klaar(voor + 'led-vorm', e, c)
    for nm in ('power', 'network', 'xdcr', 'aarde'):
        x, h, L = GL_BUS[nm]; knoop(voor + nm, wortel, gl_punt(x, h, L), rx=-GL_HOEK)
    knoop(voor + 'greep', wortel, (0, 0.0325, 0))
    return wortel

# =====================================================================================================================
# Beugels
# =====================================================================================================================
B_HOEK = rad(8)                                       # de shaftbeugel is 8 graden schuin (smalle kant boven)
B_X = 0.022                                           # het voorvlak van de beugel op de hoogte van het draaipunt (vanaf de hartlijn van de paal)
B_N = Vector((cos(B_HOEK), sin(B_HOEK), 0))            # normaal van het voorvlak

def naaf(V, c, n, r=0.018, dik=0.0025, tanden=20, mat='zwart', gat=True):
    """getande naaf: schijf met tandkrans (de tanden grijpen in de beugel), in het midden het boutgat"""
    n, e1, e2 = stelsel(n); c = Vector(c)
    draai(V, c, n, [(0, r), (dik * 0.6, r), (dik, r - 0.0012)], mat, 20, begin=False)
    for k in range(tanden):
        a = 2 * math.pi * k / tanden; u = e1 * cos(a) + e2 * sin(a); w = n.cross(u)
        p0 = c + n * dik + u * 0.0068; p1 = c + n * dik + u * (r - 0.0022)
        q = [p0 - w * 0.0006, p0 + w * 0.0006, p1 + w * 0.0011, p1 - w * 0.0011]; t = [p + n * 0.0008 for p in (p0, p0, p1, p1)]
        V.vlak([q[0], q[1], t[1]], mat, glad=False); V.vlak([q[1], q[2], t[2], t[1]], mat, glad=False); V.vlak([q[2], q[3], t[2]], mat, glad=False)
        V.vlak([q[3], q[0], t[0], t[2]], mat, glad=False)
    if gat:
        draai(V, c + n * dik, n, [(0, 0.0058, 'rvs'), (0.0005, 0.0052, 'rvs')], 'rvs', 10, begin=False, eindmat='rvs')
        draai(V, c + n * (dik + 0.0005), n, [(0, 0.0031, 'donker'), (0.00005, 0.0031, 'donker')], 'donker', 8, begin=False)

def klem(V, hoek=B_HOEK, mat='zwart'):
    """de twee helften van de shaftbeugel om de paal (as = y door de oorsprong), voorvlak naar +x; 60 breed, 58 hoog"""
    def helft(x_in, x_uit_onder, x_uit_boven):
        def dsn(xu):
            s = 1 if xu > 0 else -1; p = [(s * 0.001, -0.030), (xu, -0.030), (xu, 0.030), (s * 0.001, 0.030), (s * 0.001, 0.0138)]
            for k in range(1, 10): a = rad(90 - 18 * k) ; p.append((s * max(0.014 * sin(rad(18 * k)), 0.001), 0.014 * cos(rad(18 * k))))
            p.append((s * 0.001, -0.0138)); return p
        prisma(V, dsn(x_uit_onder), 'y', -0.029, 0.029, mat, poly1=dsn(x_uit_boven))
    t = 0.029 * math.tan(hoek)
    helft(0.001, B_X + t, B_X - t); helft(-0.001, -0.019, -0.019)
    # rubberen inlegstrook (voor een paal van 25 mm of dunner)
    ring = [(0.014 * cos(2 * math.pi * k / 20), 0.014 * sin(2 * math.pi * k / 20)) for k in range(20)]; bin_ = [(0.0125 * cos(2 * math.pi * k / 20), 0.0125 * sin(2 * math.pi * k / 20)) for k in range(20)]
    for y in (-0.031, 0.031):
        for k in range(20): j = (k + 1) % 20; naar_buiten(V, [(ring[k][0], y, ring[k][1]), (ring[j][0], y, ring[j][1]), (bin_[j][0], y, bin_[j][1]), (bin_[k][0], y, bin_[k][1])], 'rubber', (0, y, 0), glad=False)
    for k in range(20):
        j = (k + 1) % 20
        V.vlak([(bin_[k][0], -0.031, bin_[k][1]), (bin_[j][0], -0.031, bin_[j][1]), (bin_[j][0], 0.031, bin_[j][1]), (bin_[k][0], 0.031, bin_[k][1])], 'rubber')
        for s in (1, -1):
            a = [(ring[k][0], s * 0.031, ring[k][1]), (ring[j][0], s * 0.031, ring[j][1]), (ring[j][0], s * 0.029, ring[j][1]), (ring[k][0], s * 0.029, ring[k][1])]
            naar_buiten(V, a, 'rubber', (ring[k][0], 0, ring[k][1]))
    # vier inbusbouten M6: de koppen op de achterste helft, de gaten in de voorste
    for y in (-0.021, 0.021):
        for z in (-0.0225, 0.0225):
            draai(V, (-0.019, y, z), (-1, 0, 0), [(0, 0.005, 'rvs'), (0.0055, 0.005, 'rvs'), (0.006, 0.0045, 'rvs')], 'rvs', 10, begin=False)
            draai(V, (-0.02502, y, z), (-1, 0, 0), [(0, 0.0026, 'donker'), (0.00004, 0.0026, 'donker')], 'donker', 6, begin=False)
            xf = B_X - y * math.tan(hoek)
            plaat(V, (xf, y, z), Vector((cos(hoek), sin(hoek), 0)), (0, 1, 0), 0.0075, 0.0075, 0.00375, 0.0001, 'donker', seg=4)

def shaftbeugel(wortel, voor, yp, hoek=B_HOEK):
    """knoop 'klem' (de shaftbeugel; niet 'beugel': zo heten in de greepbank de hengsels) met de twee helften, de tandkrans waar de transducer tegenaan zit en de UP-pijlen"""
    V = Vorm(); klem(V, hoek); bn = Vector((cos(hoek), sin(hoek), 0)); bv = Vector((-sin(hoek), cos(hoek), 0))
    naaf(V, Vector((B_X, 0, 0)), bn, gat=False)
    for z in (-0.0245, 0.0245):
        plaat(V, Vector((B_X, 0, z)) - bv * 0.004, bn, bv, 0.008, 0.0176, 0.001, 0.0002, 'zwart', vak='up', inkrimp=0.03, seg=2)
    e = knoop(voor + 'klem', wortel, (0, yp, 0)); V.klaar(voor + 'klem-vorm', e)
    return e

def gaatje(V, c, n, r, ring=None):                     # verzonken schroefgat: metalen ring met een donker gat
    if ring: draai(V, c, n, [(0, ring, 'rvs'), (0.0002, ring, 'rvs')], 'rvs', 10, begin=False)
    draai(V, Vector(c) + Vector(n).normalized() * (0.00025 if ring else 0), n, [(0, r, 'donker'), (0.0001, r, 'donker')], 'donker', 8, begin=False)

# =====================================================================================================================
# LVS32. In het stelsel van het draaipunt: z naar voren (de dunne kant), y omhoog, x = de breedte (44,5 mm).
# Maten van het zijaanzicht: zb = mm vanaf de achterkant, yd = mm onder de bovenkant; het draaipunt zit op (53, 28).
# =====================================================================================================================
def k32(zb, yd): return ((zb - 53.0) * MM, (28.0 - yd) * MM)
def lvs32(ouder=None, pos=(0, 0, 0), ry=0.0, naam='lvs32', voor=''):
    YP = 0.0715                                       # hoogte van het draaipunt: de punt van de wig raakt de grond
    wortel = knoop(naam, ouder, pos, ry)
    knoop(voor + 'paal', wortel, (0, YP, 0))
    shaftbeugel(wortel, voor, YP)
    dp = knoop(voor + 'draaipunt', wortel, Vector((B_X, YP, 0)) + B_N * (0.0025 + 0.02225), rz=B_HOEK)
    V = Vorm(); HB = 0.02225
    # bovenrand (44,5 breed, afgeschuind) en de wig eronder (39 breed)
    prisma(V, [k32(0, 0), k32(136.4, 0), k32(136.4, 8.5), k32(118, 14), k32(0, 14)], 'x', -HB, HB, 'zwart', c=0.0022)
    wig = [k32(1.5, 6), k32(1.5, 35), k32(12, 37.5), k32(38.5, 91), k32(41.5, 95.3), k32(46, 96.5), k32(50.5, 95.2), k32(135.5, 9.2), k32(135.5, 6)]
    prisma(V, wig, 'x', -0.0195, 0.0195, 'zwart', c=0.0018)
    # het zendvlak: de schuine lijn van de punt naar de voorkant
    a, b = Vector((0, k32(50.5, 95.2)[1], k32(50.5, 95.2)[0])), Vector((0, k32(135.5, 9.2)[1], k32(135.5, 9.2)[0]))
    d = (b - a).normalized(); zn = Vector((0, -d.z, d.y));
    if zn.y > 0: zn = -zn
    plaat(V, (a + b) / 2, zn, d, 0.030, (b - a).length - 0.016, 0.004, 0.0004, 'zendvlak', seg=3)
    # getande naaf aan beide kanten (links tegen de beugel), gaatje bij de punt, vier schroefgaten boven
    for s in (1, -1): naaf(V, (s * 0.0195, 0, 0), (s, 0, 0), dik=0.00195, gat=(s == 1))
    for s in (1, -1): gaatje(V, (s * 0.0195, k32(47, 87)[1], k32(47, 87)[0]), (s, 0, 0), 0.003)
    for zb, x in ((62, -9), (62, 9), (112, -9), (112, 9)): gaatje(V, (x * MM, 0.028, k32(zb, 0)[0]), (0, 1, 0), 0.0015, 0.0027)
    for s in (1, -1):                                 # verdiept GARMIN op de zijkant van de bovenrand
        plaat(V, (s * (HB - 0.00005), 0.028 - 0.0070, k32(86, 0)[0]), (s, 0, 0), (0, 1, 0), 0.062, 0.0105, 0.001, 0.0002, 'zwart', vak='garmin-relief', inkrimp=0.0, seg=2)
    # tule (glad, taps) met een stukje van de dubbele kabel
    tz = k32(30, 0)[0]
    draai(V, (0, 0.028, tz), (0, 1, 0), [(0, 0.0090), (0.002, 0.00825), (0.012, 0.0070), (0.026, 0.0060), (0.031, 0.0058)], 'rubber', 14, begin=False)
    kabelbuis(V, [Vector((0, 0.028 + 0.029, tz)), Vector((0, 0.028 + 0.050, tz)), Vector((0, 0.028 + 0.070, tz))], 'rubber', twin=(0.0054, 0.0027))
    V.klaar(voor + 'huis-vorm', knoop(voor + 'huis', dp))
    knoop(voor + 'kabel-uit', dp, (0, 0.028 + 0.070, tz), rx=-math.pi / 2)
    knoop(voor + 'bundel', dp, tuple((a + b) / 2), rx=math.atan2(-zn.y, zn.z))
    knoop(voor + 'greep', dp, (0, 0.021, k32(80, 0)[0]))
    op_de_grond(wortel); return wortel

# =====================================================================================================================
# LVS34. In het stelsel van het draaipunt, de brede rand waterpas zoals in de tekening van Garmin (px van de tekening / 4,74).
# =====================================================================================================================
def k34(px, py): return ((px - 517) / 4.74 * MM, -(py - 540) / 4.74 * MM)
L34_TULE = (Vector((0, k34(822, 459)[1], k34(822, 459)[0])), Vector((0, cos(rad(14)), sin(rad(14)))))    # op de verhoging aan de kabelkant, iets naar buiten hellend
def lvs34(ouder=None, pos=(0, 0, 0), ry=0.0, naam='lvs34', voor=''):
    YP = -k34(278, 955)[1] + 0.0004
    wortel = knoop(naam, ouder, pos, ry)
    knoop(voor + 'paal', wortel, (0, YP, 0))
    shaftbeugel(wortel, voor, YP)
    dp = knoop(voor + 'draaipunt', wortel, Vector((B_X, YP, 0)) + B_N * (0.0025 + 0.0239), rz=B_HOEK)
    V = Vorm(); HB = 0.0239
    # de brede rand (47,8 mm), de wig met het zendvlak eronder en de verhoging erboven (beide 40 mm)
    prisma(V, [k34(177, 600), k34(285, 547), k34(930, 553), k34(985, 660), k34(196, 666), k34(190, 640)], 'x', -HB, HB, 'zwart', c=0.0022)
    prisma(V, [k34(197, 664), k34(981, 664), k34(310, 943), k34(290, 954), k34(278, 955), k34(270, 946)], 'x', -0.020, 0.020, 'zwart', c=0.0018)
    prisma(V, [k34(290, 548), k34(440, 492), k34(505, 458), k34(865, 460), k34(928, 550)], 'x', -0.020, 0.020, 'zwart', c=0.003)
    a, b = Vector((0, k34(300, 948)[1], k34(300, 948)[0])), Vector((0, k34(978, 666)[1], k34(978, 666)[0]))
    d = (b - a).normalized(); zn = Vector((0, -d.z, d.y))
    if zn.y > 0: zn = -zn
    plaat(V, (a + b) / 2, zn, d, 0.032, (b - a).length - 0.014, 0.004, 0.0004, 'zendvlak', seg=3)
    # naaf: links tegen de beugel, rechts onder de knop
    for s in (1, -1):
        draai(V, (s * 0.020, 0, 0), (s, 0, 0), [(0, 0.021), (HB - 0.020 + 0.0002, 0.021), (HB - 0.020 + 0.0002, 0.018)], 'zwart', 20, begin=False)
    naaf(V, (-HB - 0.0002, 0, 0), (-1, 0, 0), dik=0.0001, gat=False)
    # wit GARMIN op de zijkant van de verhoging (voor het draaipunt, zoals in de tekening van de handleiding), aan beide kanten
    for s in (1, -1):
        plaat(V, (s * 0.01995, k34(0, 506)[1], k34(770, 0)[0]), (s, 0, 0), (0, 1, 0), 0.036, 0.0076, 0.001, 0.0002, 'zwart', vak='garmin-wit', inkrimp=0.0, seg=2)
    # knikbeschermer: 5 ribbels, boven op de verhoging aan de kant van het GARMIN-opschrift (zoals op de productbeelden); een stukje ronde kabel
    tc, tn = L34_TULE
    draai(V, tc - tn * 0.002, tn, [(0, 0.0100, 'rubber'), (0.004, 0.0100, 'rubber')] + ribbels(0.004, 0.034, 0.0098, 0.0066, 5, 0.0016, 'rubber') + [(0.039, 0.0052, 'rubber')], 'rubber', 14, begin=False)
    kabelbuis(V, [tc + tn * 0.036, tc + tn * 0.055, tc + tn * 0.075], 'rubber', r=0.0045)
    V.klaar(voor + 'huis-vorm', knoop(voor + 'huis', dp))
    # handknop: 7 lobben, Ø 40, met een gladde dop
    V = Vorm(); kx = HB + 0.0004
    draai(V, (kx, 0, 0), (1, 0, 0), [(0, 0.012), (0.004, 0.012), (0.004, 0.0195), (0.006, 0.0205), (0.0165, 0.0205), (0.019, 0.0185), (0.019, 0.0138), (0.0202, 0.0132)],
          'zwart', 28, begin=False, lob=(7, 0.0032, 0.016))
    e = knoop(voor + 'knop', dp, (kx, 0, 0)); V.klaar(voor + 'knop-vorm', e, (kx, 0, 0))
    knoop(voor + 'kabel-uit', dp, tuple(tc + tn * 0.075), rx=-math.atan2(tn.y, tn.z))
    knoop(voor + 'bundel', dp, tuple((a + b) / 2), rx=math.atan2(-zn.y, zn.z))
    knoop(voor + 'greep', dp, (0, k34(0, 607)[1], k34(600, 0)[0]))
    op_de_grond(wortel); return wortel

# =====================================================================================================================
# Losse beugels voor in de sets: barrelmount (zadel met slangklem) en perspective mount (LVS34)
# =====================================================================================================================
def barrelmount(ouder, pos, ry, naam):
    wortel = knoop(naam, ouder, pos, ry); V = Vorm()
    # zadelblok 60 x 46 x 26: holle onderkant (ligt op de motor), tandkrans op de zijkant, gleuf voor de slangklem
    R = 0.045; dsn = [(-0.030, 0.026), (-0.030, 0.0)]
    for k in range(1, 8): x = -0.030 + 0.060 * k / 8; dsn.append((x, math.sqrt(R * R - x * x) - math.sqrt(R * R - 0.030 ** 2)))
    dsn += [(0.030, 0.0), (0.030, 0.026)]
    prisma(V, dsn, 'z', -0.023, 0.023, 'zwart', c=0.0015)
    naaf(V, (0, 0.027, 0), (0, 1, 0), dik=0.002, gat=False)
    for x in (-0.024, 0.024): plaat(V, (x, 0.0265, 0), (0, 1, 0), (0, 0, -1), 0.008, 0.0176, 0.001, 0.0002, 'zwart', vak='up', inkrimp=0.03, seg=2)
    V.klaar(naam + '-vorm', wortel)
    # RVS slangklem Ø 95, ligt plat ernaast
    V = Vorm(); n = 40; Rk = 0.0475
    for k in range(n):
        a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
        for r, s in ((Rk, 1), (Rk - 0.0007, -1)):
            q = [(r * cos(a0), 0, r * sin(a0)), (r * cos(a1), 0, r * sin(a1)), (r * cos(a1), 0.012, r * sin(a1)), (r * cos(a0), 0.012, r * sin(a0))]
            naar_buiten(V, q, 'rvs', (s * cos(a0), 0, s * sin(a0)))
        for y, s in ((0, -1), (0.012, 1)):
            naar_buiten(V, [(Rk * cos(a0), y, Rk * sin(a0)), (Rk * cos(a1), y, Rk * sin(a1)), ((Rk - 0.0007) * cos(a1), y, (Rk - 0.0007) * sin(a1)), ((Rk - 0.0007) * cos(a0), y, (Rk - 0.0007) * sin(a0))], 'rvs', (0, s, 0), glad=False)
    blok(V, Rk - 0.001, Rk + 0.008, 0.0, 0.013, -0.008, 0.008, 'rvs', c=0.001)
    draai(V, (Rk + 0.0035, 0.0065, -0.008), (0, 0, -1), [(0, 0.004, 'rvs'), (0.006, 0.004, 'rvs')], 'rvs', 6, begin=False)
    e = knoop(naam + '-slangklem', wortel, (0.0, 0, 0.085)); V.klaar(naam + '-slangklem-vorm', e)
    op_de_grond(wortel); return wortel

def perspective(ouder, pos, ry, naam):
    """perspective mount van de LVS34: klem (11 graden), korte knop, L-arm, ronde voet met tandkrans en de lange knop. Ligt plat."""
    wortel = knoop(naam, ouder, pos, ry); lig = knoop(naam + '-lig', wortel, (0, 0.030, 0), rx=math.pi / 2)
    V = Vorm(); h = rad(11); klem(V, h); bn = Vector((cos(h), sin(h), 0))
    naaf(V, Vector((B_X, 0, 0)), bn, gat=False)
    # arm: korte poot omlaag, lange poot opzij (30 breed, 9 dik), aan het eind de ronde voet Ø 44
    x0 = B_X + 0.004
    arm = [(x0, 0.020), (x0 + 0.010, 0.020), (x0 + 0.010, -0.050), (x0 + 0.105, -0.050), (x0 + 0.105, -0.060), (x0, -0.060)]
    V.klaar(naam + '-klem-vorm', lig)
    V = Vorm()                                        # de arm is in (z, y) getekend en langs x uitgetrokken; de knoop draait hem een kwartslag
    prisma(V, [(z, y) for z, y in arm], 'x', -0.015, 0.015, 'zwart', c=0.0015)
    draai(V, (0, -0.050, x0 + 0.105), (0, 1, 0), [(0, 0.022), (0.003, 0.022), (0.003, 0.018)], 'zwart', 20, begin=False)
    draai(V, (0, -0.060, x0 + 0.105), (0, -1, 0), [(0, 0.022), (0.002, 0.021)], 'zwart', 20, begin=False)
    naaf(V, (0, -0.047, x0 + 0.105), (0, 1, 0), dik=0.0005, gat=True)
    # korte knop op het scharnier bij de klem, lange knop onder de voet
    draai(V, (0.0155, 0, x0 + 0.005), (1, 0, 0), [(0, 0.010), (0.003, 0.010), (0.003, 0.0195), (0.005, 0.0205), (0.0145, 0.0205), (0.017, 0.0185), (0.017, 0.0138), (0.018, 0.0132)],
          'zwart', 28, begin=False, lob=(7, 0.0032, 0.016))
    draai(V, (0, -0.062, x0 + 0.105), (0, -1, 0), [(0, 0.006), (0.010, 0.006), (0.010, 0.0195), (0.012, 0.0205), (0.022, 0.0205), (0.0245, 0.0185), (0.0245, 0.0138), (0.0255, 0.0132)],
          'zwart', 28, begin=False, lob=(7, 0.0032, 0.016))
    e = knoop(naam + '-arm', lig, (0, 0, 0), ry=math.pi / 2); V.klaar(naam + '-arm-vorm', e)
    op_de_grond(wortel); return wortel

# =====================================================================================================================
# Stekkers (omwentelingsvormen langs de kabel: s = 0 waar de kabel de stekker in gaat) en kabels
# =====================================================================================================================
def stekker_21(V, c, n):                               # 21-pens transducerstekker, Ø 29 x 56 mm
    draai(V, c, n, [(0, 0.0050, 'rubber')] + ribbels(0.0008, 0.020, 0.0056, 0.0085, 5, 0.0010, 'rubber') + [(0.021, 0.0100, 'zwart'), (0.032, 0.0105, 'zwart'), (0.032, 0.0145, 'zwart')]
          + ribbels(0.033, 0.051, 0.0145, 0.0145, 6, 0.0007, 'zwart') + [(0.052, 0.0138, 'zwart'), (0.052, 0.0098, 'zwart'), (0.056, 0.0098, 'zwart'), (0.056, 0.0080, 'donker')], 'zwart', 14, begin=False, eindmat='donker')
    return 0.056, 0.0145
def stekker_klein(V, c, n):                            # kleine Garmin Marine Network-stekker, Ø 14 x 45 mm, lichtblauwe punt
    draai(V, c, n, [(0, 0.0030, 'rubber')] + ribbels(0.0008, 0.015, 0.0036, 0.0052, 5, 0.0006, 'rubber') + [(0.016, 0.0060, 'zwart'), (0.027, 0.0062, 'zwart'), (0.027, 0.0070, 'zwart')]
          + ribbels(0.028, 0.037, 0.0070, 0.0070, 4, 0.0004, 'zwart') + [(0.038, 0.0066, 'zwart'), (0.038, 0.00575, 'blauw'), (0.045, 0.00575, 'blauw'), (0.045, 0.0045, 'blauw')], 'zwart', 10, begin=False, eindmat='donker')
    return 0.045, 0.0070
def stekker_groot(V, c, n):                            # grote netwerkstekker: RJ45 in een schroefkraag Ø 25, 65 mm
    draai(V, c, n, [(0, 0.0031, 'rubber')] + ribbels(0.0008, 0.022, 0.0040, 0.0068, 6, 0.0008, 'rubber') + [(0.023, 0.0082, 'zwart'), (0.036, 0.0085, 'zwart'), (0.036, 0.0125, 'zwart')]
          + ribbels(0.037, 0.050, 0.0125, 0.0125, 5, 0.0006, 'zwart') + [(0.052, 0.0118, 'zwart'), (0.052, 0.0090, 'zwart')], 'zwart', 14, begin=False, eindmat='donker')
    nn, e1, e2 = stelsel(n); c = Vector(c)             # de doorzichtige RJ45-plug steekt 13 mm uit
    hk = [(-0.0058, -0.004), (0.0058, -0.004), (0.0058, 0.004), (-0.0058, 0.004)]
    q0 = [c + nn * 0.052 + e2 * a + e1 * b for a, b in hk]; q1 = [c + nn * 0.065 + e2 * a + e1 * b for a, b in hk]
    for i in range(4): j = (i + 1) % 4; naar_buiten(V, [q0[i], q0[j], q1[j], q1[i]], 'helder', (q0[i] + q0[j]) / 2 - (c + nn * 0.052), glad=False)
    naar_buiten(V, q1, 'helder', nn, glad=False)
    naar_buiten(V, [p + nn * 0.00005 for p in (q1[0] + e1 * 0.001, q1[1] + e1 * 0.001, q1[1] + e1 * 0.004, q1[0] + e1 * 0.004)], 'geel', nn, glad=False)   # de acht contacten
    return 0.065, 0.0125
def stekker_stroom(V, c, n):                           # stroomstekker: rode schroefkraag Ø 15, 46 mm
    draai(V, c, n, [(0, 0.0032, 'rubber')] + ribbels(0.0008, 0.016, 0.0038, 0.0050, 5, 0.0006, 'rubber') + [(0.017, 0.0056, 'zwart'), (0.031, 0.0058, 'zwart'), (0.031, 0.0075, 'rood')]
          + ribbels(0.032, 0.044, 0.0075, 0.0075, 5, 0.0005, 'rood') + [(0.045, 0.0070, 'rood'), (0.045, 0.0058, 'rood'), (0.046, 0.0058, 'rood')], 'zwart', 10, begin=False, eindmat='donker')
    return 0.046, 0.0075
STEKKER = {'21': stekker_21, 'klein': stekker_klein, 'groot': stekker_groot, 'stroom': stekker_stroom}
STEKKER_MAAT = {'21': (0.056, 0.0145), 'klein': (0.045, 0.0070), 'groot': (0.065, 0.0125), 'stroom': (0.046, 0.0075)}

def krans(L, r, R, toeren, rho, staart, ha, hb, aanloop=None):
    """Hartlijn van een opgerolde kabel van precies L meter: staart a -> krans van 'toeren' slagen (de slagen draaien om elkaar
    heen in een bundel met straal rho) -> staart b. Beide staarten wijzen naar +z. ha/hb = hoogte van het eind (de straal van de
    stekker: die ligt op de grond). aanloop = punten (in dit stelsel) die staart a vervangen (de kabel komt van de transducer).
    De straal R wordt zo gekozen dat de lengte klopt."""
    def pad(R):
        T = toeren; dl = math.pi * 1.5 / (T + 1.5); yc = rho + r; pts = []
        def punt(th):
            ph = dl + th * (2 * math.pi - 2 * dl) / (2 * math.pi * T); rr = R + rho * cos(ph)
            return Vector((rr * cos(th), yc + rho * sin(ph), -rr * sin(th)))
        p0 = punt(0); p1 = punt(2 * math.pi * T)
        def staartpunten(p, h, n=14):
            uit = []
            for i in range(1, n + 1):
                s = staart * i / n; y = glad(p.y, r, (s - 0.03) / 0.10)
                if s > staart - 0.07: y = glad(r, h, (s - (staart - 0.07)) / 0.05)
                uit.append(Vector((p.x, max(y, r), p.z + s)))
            return uit
        A = aanloop(p0, r) if aanloop else staartpunten(p0, ha)[::-1]
        N = int(T * 20)
        mid = [punt(2 * math.pi * T * i / N) for i in range(N + 1)]
        B = staartpunten(p1, hb)
        pts = (catmull(A + mid[:3], 5)[:-11] if aanloop else A) + mid + B
        for p in pts: p.y = max(p.y, r)
        return pts
    lo, hi = 0.02, 0.40
    for _ in range(40):
        R = (lo + hi) / 2; pts = pad(R)
        if lengte(pts) < L: lo = R
        else: hi = R
    return pts, R

def kabel(ouder=None, pos=(0, 0, 0), ry=0.0, naam='kabel', voor='', L=2.0, dik=0.0055, twin=None, toeren=3.5, rho=0.008, staart=0.22,
          a='klein', b='klein', namen=('stekker-a', 'stekker-b'), aanloop=None, splits=False):
    """Opgerolde kabel. a / b = soort stekker (of None: kaal eind). splits: het eind b splitst in een rode (met zekeringhouder) en een zwarte draad."""
    wortel = knoop(naam, ouder, pos, ry); r = dik / 2 if not twin else twin[1]
    la, ra = STEKKER_MAAT[a] if a else (0, r); lb, rb = STEKKER_MAAT[b] if b else (0, r)
    Lk = L - la - lb - (0.30 if splits else 0)
    pts, R = krans(Lk, r, 0.1, toeren, rho, staart, ra, rb, aanloop)
    V = Vorm(); kabelbuis(V, pts, 'rubber', r=None if twin else r, twin=twin)
    n0 = (pts[0] - pts[1]).normalized(); n1 = (pts[-1] - pts[-2]).normalized()
    if a: STEKKER[a](V, pts[0], n0)
    if b: STEKKER[b](V, pts[-1], n1)
    def eindknoop(nm, p, n): return knoop(voor + nm, wortel, tuple(p), ry=math.atan2(n.x, n.z), rx=-math.asin(max(-1, min(1, n.y))))
    eindknoop(namen[0], pts[0] + n0 * la, n0)
    if splits:
        e = pts[-1]                                   # krimpkous, dan rood (+) met zekeringhouder en zwart (-), kale vertinde einden
        draai(V, e - n1 * 0.004, n1, [(0, r + 0.0006, 'zwart'), (0.022, r + 0.0003, 'zwart'), (0.024, 0.0030, 'zwart')], 'zwart', 8, begin=False)
        for s, kl, nm in ((1, 'draadrood', 'plus'), (-1, 'zwart', 'min')):
            lijn = [e + Vector((0, 0.0016 - r, 0)) * 0 + n1 * 0.018 + Vector((s * 0.0016, 0, 0))]
            for i in range(1, 13):
                t = i / 12; lijn.append(Vector((e.x + s * (0.0016 + 0.030 * glad(0, 1, t * 1.6)), glad(e.y, 0.0016, t * 4), e.z + 0.018 + 0.262 * t)))
            kabelbuis(V, lijn, kl, r=0.0016)
            draai(V, lijn[-1], (0, 0, 1), [(0, 0.0009, 'rvs'), (0.008, 0.0009, 'rvs')], 'rvs', 6, begin=False)
            knoop(voor + nm, wortel, tuple(lijn[-1] + Vector((0, 0, 0.008))))
            if s == 1:                                # zekeringhouder (steekzekering 7,5 A) in de rode draad
                m = lijn[6]
                prisma(V, [(m.x + x, m.z + z) for x, z in omtrek(0.012, 0.034, 0.003, 2)], 'y', 0.0, 0.010, 'zwart', c=0.001)
                blok(V, m.x - 0.0045, m.x + 0.0045, 0.010, 0.0125, m.z - 0.008, m.z + 0.008, 'zwart', c=0.0006)
                knoop(voor + 'zekering', wortel, (m.x, 0.0125, m.z))
    else: eindknoop(namen[1], pts[-1] + n1 * lb, n1)
    V.klaar(voor + 'kabel-vorm', knoop(voor + 'kabel', wortel), hoek=50)
    op_de_grond(wortel)
    print('KABEL %s: hartlijn %.3f m + stekkers %.3f m%s = %.3f m; krans straal %.3f m, %s slagen' % (naam, lengte(pts), la + lb, ' + draden 0,300' if splits else '', lengte(pts) + la + lb + (0.3 if splits else 0), R, toeren))
    return wortel

def kabel_transducer(soort, **kw):                     # LVS32: dubbele kabel 10,8 x 5,4 mm; LVS34: ronde kabel Ø 9 mm; 6,1 m met het stukje in de tule
    if soort == 32: return kabel(L=6.1 - 0.070, twin=(0.0054, 0.0027), toeren=7.5, rho=0.019, staart=0.26, a=None, b='21', namen=('kabel-uit', 'stekker-gls'), **kw)
    return kabel(L=6.1 - 0.075, dik=0.009, toeren=7.5, rho=0.0155, staart=0.26, a=None, b='21', namen=('kabel-uit', 'stekker-gls'), **kw)
def kabel_stroom(**kw): return kabel(L=2.7, dik=0.0062, toeren=4.5, rho=0.0085, staart=0.20, a='stroom', b=None, namen=('stekker-gls', ''), splits=True, **kw)
def kabel_netwerk(**kw): return kabel(L=2.0, dik=0.0055, toeren=3.5, rho=0.0065, staart=0.20, a='klein', b='klein', **kw)
def kabel_adapter(**kw): return kabel(L=0.5, dik=0.0055, toeren=0.5, rho=0.0, staart=0.12, a='klein', b='groot', **kw)

# =====================================================================================================================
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

def aanloop_van(knoopnaam, kabel_pos):
    """De kabel zit vast aan de transducer: stuurpunten (in het stelsel van de kabel, die een halve slag gedraaid ligt) van het
    kabeleind in de tule, met een boog omlaag naar de grond en dan naar het begin van de krans."""
    bpy.context.view_layer.update(); m = bpy.data.objects[knoopnaam].matrix_world
    def spel(v): return Vector((v.x, v.z, -v.y))
    def lok(v): return Vector((-(v.x - kabel_pos[0]), v.y, -(v.z - kabel_pos[2])))
    u = lok(spel(m.translation)); d = spel(m.to_3x3() @ Vector((0, -1, 0))); d = Vector((-d.x, d.y, -d.z))     # +z van de knoop (Blender: -y)
    def f(p0, r):
        g = Vector((p0.x, r, p0.z + 0.17)); h = Vector((g.x - u.x, 0, g.z - u.z)); hl = h.length; h.normalize()
        return [u, u + d * 0.04, u + d * 0.085 + h * 0.02, u + d * 0.10 + h * 0.07 - Vector((0, 0.03, 0)),
                Vector((u.x, 0, u.z)) + h * (hl * 0.55) + Vector((0, max(u.y * 0.35, r), 0)), Vector((u.x, r, u.z)) + h * (hl * 0.85),
                g, Vector((p0.x, glad(p0.y, r, 0.8), p0.z + 0.09)), Vector((p0.x, glad(p0.y, r, 0.3), p0.z + 0.04))]
    return f

os.makedirs(UIT, exist_ok=True)
leeg(); gls10(); schrijf('gls10.glb')
leeg(); lvs32(); schrijf('lvs32.glb')
leeg(); lvs34(); schrijf('lvs34.glb')
leeg(); kabel_transducer(32, naam='kabel-transducer-lvs32'); schrijf('kabel-transducer-lvs32.glb')
leeg(); kabel_transducer(34, naam='kabel-transducer-lvs34'); schrijf('kabel-transducer-lvs34.glb')
leeg(); kabel_stroom(naam='kabel-stroom'); schrijf('kabel-stroom.glb')
leeg(); kabel_netwerk(naam='kabel-netwerk'); schrijf('kabel-netwerk.glb')
leeg(); kabel_adapter(naam='kabel-netwerk-adapter'); schrijf('kabel-netwerk-adapter.glb')

# De sets: alles wat in de doos zit, naast elkaar op de grond. Elke knoop heeft de naam van zijn onderdeel ervoor.
def set_(naam, soort):
    leeg(); w = knoop(naam)
    gls10(w, (0.10, 0, -0.16), naam='gls10', voor='gls10-')
    tr = 'lvs%d' % soort
    (lvs32 if soort == 32 else lvs34)(w, (-0.27, 0, -0.16), ry=-math.pi / 2, naam=tr, voor=tr + '-')
    kp = (-0.30, 0, 0.17)
    kabel_transducer(soort, ouder=w, pos=kp, ry=math.pi, naam='kabel-transducer', voor='kabel-transducer-', aanloop=aanloop_van(tr + '-kabel-uit', kp))
    kabel_stroom(ouder=w, pos=(0.02, 0, 0.08), naam='kabel-stroom', voor='kabel-stroom-')
    kabel_netwerk(ouder=w, pos=(0.22, 0, 0.08), naam='kabel-netwerk', voor='kabel-netwerk-')
    kabel_adapter(ouder=w, pos=(0.36, 0, 0.06), naam='kabel-netwerk-adapter', voor='kabel-netwerk-adapter-')
    barrelmount(w, (-0.46, 0, -0.16), 0.0, 'barrelmount')
    if soort == 34: perspective(w, (-0.67, 0, 0.14), 0.0, 'perspective-mount')
    schrijf(naam + '.glb')
set_('livescope-set', 32); set_('livescope-plus-set', 34)
print('klaar')
