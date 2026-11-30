# blender -b -P tools/hengelsteun/hengelsteunen.py -- <uitmap>        (alles in één keer: sh tools/hengelsteun/bouw.sh)
# Bouwt vier assets op ware grootte (1 eenheid = 1 m, onderkant op y = 0) voor de hengels op de kant (wachtrij nrs. 5-8):
#   sand-spike.glb      Ultimate Sand Spike: aluminium strandsteun van 120 cm met twee lichtgevende groene houders
#   ragot-steun.glb     Ragot meerval-hengelsteun: zwarte stalen pen van 115 cm, V-kop met EVA, verschuifbare achtersteun
#   bigbells.glb        Black Cat Big Bells (zwart/geel): veerklem met twee bellen aan splitringen
#   madcat-mcl.glb      Mad Cat Smart Alarm MCL (single): beetmelder die met twee rubberen banden op de hengel zit
#
# Bronnen en maten (de winkels geven weinig maten; wat niet te vinden was, is gemeten op de productfoto met een bekende maat):
#   Sand Spike: visdeal.nl 3072018 — "lengte 120 cm, aluminium, twee steunpunten, het onderste verstelbaar, plastic delen lichten 's nachts op".
#     Op de foto (120 cm = 674 px): profiel ± 14 mm breed, onderste houder 55 cm boven de punt, bovenste aan het eind, punt schuin afgesneden (± 6 cm),
#     donker etiket 90-100 cm. Aanname: profiel 14 x 12 mm, houders voor een kolf tot ⌀ 46 mm.
#   Ragot: visdeal.nl ragot-meerval-hengelsteun — "115 cm, 1,7 kg, versterkte stalen pen, V-kop met EVA, grote achtersteun over de hele lengte
#     verstelbaar, voor hengels met een dik handvat". Op de foto (115 cm = 1150 px): stang ± 14 mm, kop ± 8 cm, achtersteun een buis
#     ± 11,5 cm lang en ± 5,5 cm dik met een sterknop, midden op 52 cm van de punt; de laatste 10 cm lopen taps toe.
#   Big Bells: trek-expert.nl 6700005 en leurredelapeche.fr ("een klem en twee bellen") — geen maten te vinden. Gemeten op de foto
#     (932 px) met een aangenomen bel van ⌀ 40 mm: klem 86 mm lang, handvatten 62 mm uit elkaar, totaal 127 mm hoog.
#   Mad Cat MCL: hengelsportfauna.nl 0001562346, fishing-mart.com.pl — "twee AAA-batterijen, IP56, meerkleurige led" — geen maten te vinden.
#     Gemeten op de foto (verhouding 1 : 1,58) en geschat uit de twee AAA-cellen naast elkaar (44,5 mm lang): kastje 48 x 76 x 28 mm,
#     led-koepeltje ⌀ 5 mm bovenop, twee groene rubberen banden aan de achterkant om de hengel.
#
# Assen: spel-assen (x rechts, y omhoog, z naar voren) -> Blender (x, -z, y).
# Knopen (leeg, de vorm hangt eronder als kind: gltf-transform verschuift mesh-knopen bij het comprimeren):
#   steunen:  'punt' (de punt die de grond in gaat; lokale -y = de richting de grond in),
#             'rust-achter' en 'rust-voor': op de AS van de hengel (voor een kolf van ⌀ 40-46 mm); lokale +z = langs de hengel naar de top,
#             lokale +y = de open kant van de houder (van de stang af). In de extras ook 'richting' (de lokale +z in model-assen).
#             Sand Spike: rust-achter = de bodem van de kolfhouder (daar staat het eind van de kolf), rust-voor = het midden van de bovenste houder.
#             Ragot: rust-achter = het midden van de buis (de kolf steekt erdoorheen), rust-voor = de V voor een hengel van ⌀ 46 mm.
#   bigbells: 'klem' (de as van de hengel tussen de bekken; lokale +z = langs de hengel, +y = naar de bekken), 'bel-1' en 'bel-2' (draaipunt
#             bovenin de splitring: draai deze knoop en de bel slingert/rinkelt).
#   madcat:   'op-hengel' (de as van een hengel van ⌀ 16 mm achter het kastje; lokale +z = langs de hengel naar de top = de kant van de led,
#             lokale +y = naar het kastje), 'led' (het koepeltje bovenop, eigen materiaal 'led': emissive staat uit, het spel zet hem aan).
#   allemaal: 'botsing' (onzichtbare doos om het geheel, materiaal 'onzichtbaar', R5/R15).
import bpy, bmesh, sys, os, math
from mathutils import Vector, Matrix

UIT = sys.argv[sys.argv.index('--') + 1]
sc = bpy.context.scene
MM = 0.001

def P(x, y, z): return Vector((x, -z, y))
def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c)

MAT = {}
def mat(naam, kleur, rough=0.6, metal=0.0, gloed=None, sterk=0.0):
    m = bpy.data.materials.new(naam); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*lin(kleur), 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if gloed:
        b.inputs['Emission Color'].default_value = (*lin(gloed), 1); b.inputs['Emission Strength'].default_value = sterk
    m.use_backface_culling = False                    # dubbelzijdig: open buisjes en bellen zijn van twee kanten te zien
    MAT[naam] = m

def leeg():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for blok in (bpy.data.meshes, bpy.data.materials):
        for m in list(blok): blok.remove(m)
    MAT.clear()
    mat('onzichtbaar', '#ff00ff', 1.0)

def V3(*a): return Vector(a)

class Vorm:
    """Verzamelt vlakken in spel-assen (meters) met een materiaal per vlak."""
    def __init__(self): self.bm = bmesh.new(); self.mats = []
    def mi(self, n):
        if n not in self.mats: self.mats.append(n)
        return self.mats.index(n)
    def vlak(self, pts, m, glad=False):
        vs = [self.bm.verts.new(Vector(p)) for p in pts]; f = self.bm.faces.new(vs); f.material_index = self.mi(m); f.smooth = glad; return f
    def prisma(self, o, U, W, ring, lengte, m, glad=False, dicht=True):
        """2D-omtrek ring [(u, v)] in het vlak (o, U, V = W x U), uitgetrokken over 'lengte' langs W."""
        Vv = W.cross(U); a = [o + U * u + Vv * v for u, v in ring]; b = [p + W * lengte for p in a]; n = len(ring)
        for i in range(n): self.vlak([a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]], m, glad)
        if dicht: self.vlak(a[::-1], m); self.vlak(b, m)
    def blok(self, c, s, m, R=None):
        c = Vector(c); hx, hy, hz = s[0] / 2, s[1] / 2, s[2] / 2; R = R or Matrix.Identity(3)
        p = [c + R @ V3(x * hx, y * hy, z * hz) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
        for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)): self.vlak([p[i] for i in f], m)
    def buis(self, p0, p1, r0, r1, n, m, dicht=True, glad=True):
        p0, p1 = Vector(p0), Vector(p1); W = (p1 - p0).normalized(); U = W.orthogonal().normalized(); Vv = W.cross(U)
        a = [p0 + (U * math.cos(2 * math.pi * i / n) + Vv * math.sin(2 * math.pi * i / n)) * r0 for i in range(n)]
        b = [p1 + (U * math.cos(2 * math.pi * i / n) + Vv * math.sin(2 * math.pi * i / n)) * r1 for i in range(n)]
        for i in range(n): self.vlak([a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]], m, glad)
        if dicht:
            if r0 > 0: self.vlak(a[::-1], m)
            if r1 > 0: self.vlak(b, m)
    def sector(self, c, U, Vv, W, rin, rout, a0, a1, n, h, m):
        """Ringstuk (een C) om de as W door c: van hoek a0 tot a1 (graden, 0 = U, 90 = Vv), hoogte h langs W."""
        c = Vector(c); hoek = [math.radians(a0 + (a1 - a0) * i / n) for i in range(n + 1)]
        d = [U * math.cos(t) + Vv * math.sin(t) for t in hoek]
        bi = [c + x * rin for x in d]; bo = [c + x * rout for x in d]; ti = [p + W * h for p in bi]; to = [p + W * h for p in bo]
        rond = abs(a1 - a0) >= 360
        if rond: bi[-1], bo[-1] = bi[0], bo[0]; ti[-1], to[-1] = ti[0], to[0]
        if h == 0:                                            # alleen het platte ringvlak
            for i in range(n): self.vlak([bi[i], bi[i + 1], bo[i + 1], bo[i]], m)
            return
        for i in range(n):
            self.vlak([bo[i], bo[i + 1], to[i + 1], to[i]], m, True); self.vlak([bi[i + 1], bi[i], ti[i], ti[i + 1]], m, True)
            self.vlak([bi[i], bi[i + 1], bo[i + 1], bo[i]], m); self.vlak([ti[i + 1], ti[i], to[i], to[i + 1]], m)
        if not rond: self.vlak([bi[0], bo[0], to[0], ti[0]], m); self.vlak([bo[n], bi[n], ti[n], to[n]], m)
    def torus(self, c, as_, R, r, n1, n2, m):
        c = Vector(c); W = Vector(as_).normalized(); U = W.orthogonal().normalized(); Vv = W.cross(U); pts = []
        for i in range(n1):
            t = 2 * math.pi * i / n1; e = U * math.cos(t) + Vv * math.sin(t)
            pts.append([c + e * (R + r * math.cos(2 * math.pi * j / n2)) + W * (r * math.sin(2 * math.pi * j / n2)) for j in range(n2)])
        for i in range(n1):
            for j in range(n2): self.vlak([pts[i][j], pts[(i + 1) % n1][j], pts[(i + 1) % n1][(j + 1) % n2], pts[i][(j + 1) % n2]], m, True)
    def bol(self, c, r, nu, nv, m, sy=1.0, tot=math.pi):
        """Bol (of een stuk ervan vanaf de top tot hoek 'tot') om c, as y."""
        c = Vector(c); rings = []
        for j in range(1, nv + 1):
            t = tot * j / nv; rings.append([c + V3(r * math.sin(t) * math.cos(2 * math.pi * i / nu), r * sy * math.cos(t), r * math.sin(t) * math.sin(2 * math.pi * i / nu)) for i in range(nu)])
        top = c + V3(0, r * sy, 0)
        for i in range(nu): self.vlak([top, rings[0][(i + 1) % nu], rings[0][i]], m, True)
        for j in range(nv - 1):
            for i in range(nu): self.vlak([rings[j][i], rings[j][(i + 1) % nu], rings[j + 1][(i + 1) % nu], rings[j + 1][i]], m, True)
        return rings[-1]
    def klaar(self, naam, ouder=None):
        bm = self.bm; bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for v in bm.verts: v.co = P(*v.co)
        me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free()
        for m in self.mats: me.materials.append(MAT[m])
        o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o)
        if ouder: o.parent = ouder; o.matrix_parent_inverse = ouder.matrix_world.inverted()
        return o

def knoop(naam, pos, z=(0, 0, 1), y=(0, 1, 0), ouder=None, extra=None):
    """Lege knoop op pos (spel-assen) met lokale +z langs z en +y langs y (spel-assen)."""
    Z = Vector(z).normalized(); Y = (Vector(y) - Z * Vector(y).dot(Z)).normalized(); X = Y.cross(Z)
    # de exporteur zet een Blender-draaiing q om in C q C^-1 (Blender -> glTF: (x, y, z) -> (x, z, -y)); daarom gaan de kolommen
    # voor de Blender-assen x, y, z naar P(X), -P(Z), P(Y): in het glTF-bestand wijst de lokale +z van de knoop dan langs Z
    Xb, Yb, Zb = P(*X), -P(*Z), P(*Y); M = Matrix(((Xb.x, Yb.x, Zb.x), (Xb.y, Yb.y, Zb.y), (Xb.z, Yb.z, Zb.z))).to_4x4(); M.translation = P(*pos)
    e = bpy.data.objects.new(naam, None); e.empty_display_size = 0.02; sc.collection.objects.link(e)
    if ouder: e.parent = ouder
    e.matrix_world = M if not ouder else M
    if ouder: e.matrix_parent_inverse = ouder.matrix_world.inverted(); e.matrix_basis = Matrix.Identity(4); e.matrix_world = M
    for k, v in (extra or {}).items(): e[k] = v
    bpy.context.view_layer.update()
    return e

def botsing(lo, hi):
    v = Vorm(); v.blok(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2), (hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), 'onzichtbaar'); v.klaar('botsing')

def maat():
    bpy.context.view_layer.update(); lo = [1e9] * 3; hi = [-1e9] * 3; tri = 0
    for o in sc.objects:
        if o.type != 'MESH' or o.name == 'botsing': continue
        tri += sum(len(p.vertices) - 2 for p in o.data.polygons)
        for v in o.data.vertices:
            w = o.matrix_world @ v.co; g = (w.x, w.z, -w.y)
            for i in range(3): lo[i] = min(lo[i], g[i]); hi[i] = max(hi[i], g[i])
    return lo, hi, tri

def schrijf(naam, botsvorm=True):
    lo, hi, tri = maat()
    if botsvorm: botsing(lo, hi)
    print('MAAT', naam, 'min', [round(v * 1000, 1) for v in lo], 'max', [round(v * 1000, 1) for v in hi], 'mm; driehoeken', tri)
    for o in sc.objects:
        if o.type == 'EMPTY':
            w = o.matrix_world.translation; print('  KNOOP', o.name, [round(c * 1000, 1) for c in (w.x, w.z, -w.y)], 'mm')
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=os.path.join(UIT, naam), export_format='GLB', export_yup=True, export_apply=True,
                              export_texcoords=False, export_animations=False, export_extras=True)

X_, Y_, Z_ = V3(1, 0, 0), V3(0, 1, 0), V3(0, 0, 1)

# =====================================================================================================
# 1. Ultimate Sand Spike
# =====================================================================================================
def sand_spike():
    mat('aluminium', '#d6dade', 0.35, 0.55); mat('glow', '#9be84a', 0.45, 0.0, gloed='#7dff3a', sterk=0.35)
    mat('etiket', '#3b2a1e', 0.5); mat('messing', '#b8923e', 0.35, 0.9)
    L, B, D, PUNT = 1.20, 14 * MM, 12 * MM, 0.06              # lengte, profiel breed (x) en diep (z), schuine punt
    v = Vorm(); hb, hd = B / 2, D / 2
    v.prisma(V3(0, PUNT, 0), X_, Y_, [(-hb, -hd), (hb, -hd), (hb, hd), (-hb, hd)][::-1], L - PUNT, 'aluminium')
    # de schuine punt: onderaan alleen een snijkant aan de voorkant (z = +hd), zoals op de foto
    a = [V3(-hb, PUNT, -hd), V3(hb, PUNT, -hd), V3(hb, PUNT, hd), V3(-hb, PUNT, hd)]; s = [V3(-hb * 0.4, 0, hd), V3(hb * 0.4, 0, hd)]
    v.vlak([a[0], a[1], s[1], s[0]], 'aluminium'); v.vlak([a[1], a[2], s[1]], 'aluminium'); v.vlak([a[3], a[0], s[0]], 'aluminium'); v.vlak([a[2], a[3], s[0], s[1]], 'aluminium')
    v.blok((hb + 0.3 * MM, 0.95, 0), (0.6 * MM, 0.10, 10 * MM), 'etiket')             # het donkere etiket op de zijkant
    RIN, RUIT = 23 * MM, 26 * MM; AS_Z = hd + 1.5 * MM + RUIT                         # houders voor een kolf tot ⌀ 46 mm, net naast de stang
    # onderste houder: een kolfbakje (dichte bodem) op 55 cm boven de punt, met een stelschroef (verstelbaar)
    y0 = 0.55 - 0.0225; c = V3(0, y0, AS_Z)
    v.buis(c, c + V3(0, 0.045, 0), RUIT, RUIT, 20, 'glow', dicht=False); v.buis(c + V3(0, 0.003, 0), c + V3(0, 0.045, 0), RIN, RIN, 20, 'glow', dicht=False)
    v.buis(c, c + V3(0, 0.003, 0), RUIT, RUIT, 20, 'glow')                            # bodem
    v.sector(c + V3(0, 0.045, 0), X_, -Z_, -Y_, RIN, RUIT, 0, 360, 20, 0.0, 'glow')   # bovenrand (plat ringvlak)
    v.blok((0, y0 + 0.0225, hd + 1.5 * MM), (B + 6 * MM, 0.045, 4 * MM), 'glow')         # klemstuk tegen de stang
    v.blok((0, y0 + 0.0225, -hd - 2 * MM), (B + 6 * MM, 0.03, 4 * MM), 'glow')
    v.buis(V3(-hb - 3 * MM, y0 + 0.0225, -hd - 2 * MM), V3(-hb - 9 * MM, y0 + 0.0225, -hd - 2 * MM), 3 * MM, 3 * MM, 8, 'messing')   # stelschroef
    # bovenste houder: een open C (270°) aan het eind, open naar voren (van de stang af)
    c2 = V3(0, L - 0.035, AS_Z)
    v.sector(c2, Z_, X_, Y_, RIN, RUIT, 50, 310, 18, 0.035, 'glow')
    v.blok((0, L - 0.0175, hd + 1.5 * MM), (B + 6 * MM, 0.035, 4 * MM), 'glow')
    v.blok((0, L - 0.0175, -hd - 1.5 * MM), (B + 6 * MM, 0.035, 3 * MM), 'glow')
    v.klaar('sand-spike-vorm')
    extra = {'richting': [0, 1, 0]}
    knoop('punt', (0, 0, hd), z=(0, -1, 0), y=(0, 0, 1), extra={'richting': [0, -1, 0]})
    knoop('rust-achter', (0, y0 + 0.003, AS_Z), z=(0, 1, 0), y=(0, 0, 1), extra=extra)
    knoop('rust-voor', (0, L - 0.0175, AS_Z), z=(0, 1, 0), y=(0, 0, 1), extra=extra)

# =====================================================================================================
# 2. Ragot meerval-hengelsteun
# =====================================================================================================
def ragot():
    mat('staal-zwart', '#1d1e20', 0.55, 0.6); mat('eva', '#141414', 0.9); mat('kunststof-zwart', '#202224', 0.45)
    L, B, TAPS = 1.15, 14 * MM, 0.10; hb = B / 2
    v = Vorm()
    v.prisma(V3(0, TAPS, 0), X_, Y_, [(-hb, -hb), (hb, -hb), (hb, hb), (-hb, hb)][::-1], L - TAPS - 0.012, 'staal-zwart')
    a = [V3(-hb, TAPS, -hb), V3(hb, TAPS, -hb), V3(hb, TAPS, hb), V3(-hb, TAPS, hb)]; s = V3(0, 0, -hb)      # taps naar een punt aan de achterkant
    for i in range(4): v.vlak([a[i], a[(i + 1) % 4], s], 'staal-zwart')
    # de V-kop bovenaan: een stalen plaat van de stang naar voren die zich splitst in twee armen van 45°, bekleed met EVA
    YK = L - 0.012; AS = 42 * MM; RH = 23 * MM                       # as van de hengel 42 mm voor de stang; hengel ⌀ 46 mm ligt in de V
    top = AS - RH * math.sqrt(2)                                       # punt van de V
    v.blok((0, YK + 0.006, (hb + top) / 2), (B, 0.012, top - hb + 0.004), 'staal-zwart')
    for k in (-1, 1):
        R = Matrix.Rotation(math.radians(45) * k, 3, 'Y'); arm = 0.08
        mid = V3(0, YK - 0.0005, top) + R @ V3(0, 0, arm / 2)
        v.blok(mid, (0.016, 0.026, arm), 'eva', R)
    # de achtersteun: een buis (± 11,5 cm, ⌀ 55 mm) op een klem om de stang, verschuifbaar, met een sterknop aan de achterkant
    YB = 0.52; c = V3(0, YB - 0.0575, AS)
    v.buis(c, c + V3(0, 0.115, 0), 27.5 * MM, 27.5 * MM, 22, 'kunststof-zwart', dicht=False)
    v.buis(c + V3(0, 0.115, 0), c, 24.5 * MM, 24.5 * MM, 22, 'kunststof-zwart', dicht=False)
    v.sector(c, X_, -Z_, -Y_, 24.5 * MM, 27.5 * MM, 0, 360, 22, 0.0, 'kunststof-zwart'); v.sector(c + V3(0, 0.115, 0), X_, -Z_, -Y_, 24.5 * MM, 27.5 * MM, 0, 360, 22, 0.0, 'kunststof-zwart')
    v.blok((0, YB, 0), (B + 8 * MM, 0.05, B + 8 * MM), 'kunststof-zwart')                         # klem om de stang
    v.blok((0, YB, (hb + 4 * MM + AS - 27 * MM) / 2), (B, 0.04, AS - 27 * MM - hb), 'kunststof-zwart')   # brug naar de buis
    v.buis(V3(0, YB, -hb - 4 * MM), V3(0, YB, -hb - 14 * MM), 3 * MM, 3 * MM, 8, 'staal-zwart')
    v.buis(V3(0, YB, -hb - 14 * MM), V3(0, YB, -hb - 24 * MM), 15 * MM, 15 * MM, 10, 'kunststof-zwart')   # sterknop
    v.klaar('ragot-vorm')
    extra = {'richting': [0, 1, 0]}
    knoop('punt', (0, 0, -hb), z=(0, -1, 0), y=(0, 0, 1), extra={'richting': [0, -1, 0]})
    knoop('rust-achter', (0, YB, AS), z=(0, 1, 0), y=(0, 0, 1), extra=extra)
    knoop('rust-voor', (0, YK, AS), z=(0, 1, 0), y=(0, 0, 1), extra=extra)

# =====================================================================================================
# 3. Black Cat Big Bells
# =====================================================================================================
def bigbells():
    mat('klem-zwart', '#17181a', 0.5); mat('klem-geel', '#f2c418', 0.6); mat('bel-zwart', '#161616', 0.35, 0.7); mat('ring', '#b9bcc0', 0.3, 0.9)
    H = 0.127; T = 12 * MM                                    # totaal hoog, dikte van de klem (langs de hengel)
    yt = H                                                    # bovenkant bekken
    v = Vorm()
    # twee armen die elkaar in het scharnier kruisen: boven de bekken (naar elkaar toe), onder de handvatten (uit elkaar)
    SCH = yt - 0.038                                          # scharnier 38 mm onder de top
    for k in (-1, 1):
        bek_top = V3(k * 8.5 * MM, yt - 0.004, 0); bek_onder = V3(-k * 9 * MM, SCH + 0.004, 0)
        hand = V3(-k * 31 * MM, yt - 0.079, 0)
        for p0, p1, w in ((bek_onder, bek_top, 7 * MM), (bek_onder, hand, 8 * MM)):
            d = (p1 - p0); R = Matrix(((0, 0, 0), (0, 0, 0), (0, 0, 0)))
            ax = d.normalized(); zx = V3(0, 0, 1); xx = ax.cross(zx)
            R = Matrix(((xx.x, ax.x, zx.x), (xx.y, ax.y, zx.y), (xx.z, ax.z, zx.z)))
            v.blok((p0 + p1) / 2, (w, d.length + 4 * MM, T), 'klem-zwart', R)
        v.blok(V3(k * 7 * MM, yt - 0.007, 0), (4 * MM, 14 * MM, T + 1 * MM), 'klem-geel')    # gele rubberen bekjes (open voor een top van ⌀ 10 mm)
    v.buis(V3(0, SCH, -T / 2 - 1 * MM), V3(0, SCH, T / 2 + 1 * MM), 9 * MM, 9 * MM, 14, 'klem-zwart')   # scharnier met de veer
    v.klaar('klem-vorm')
    knoop('klem', (0, yt - 0.009, 0), z=(0, 0, 1), y=(0, 1, 0))
    RB = 20 * MM
    for i, k in ((1, -1), (2, 1)):
        oog = V3(k * 31 * MM, yt - 0.083, 0)
        piv = knoop('bel-%d' % i, (oog.x, oog.y, 0), z=(0, 0, 1), y=(0, 1, 0))
        b = Vorm()
        b.torus(oog + V3(0, -0.0045, 0), (0, 0, 1), 5.5 * MM, 0.9 * MM, 12, 5, 'ring')                     # splitring
        cb = oog + V3(0, -0.0085 - RB, 0)
        b.torus(cb + V3(0, RB + 2 * MM, 0), (1, 0, 0), 2.5 * MM, 1.2 * MM, 8, 5, 'bel-zwart')            # oogje op de bel
        b.bol(cb, RB, 16, 10, 'bel-zwart', tot=math.pi * 0.86)                                            # de bel (onderaan open: de gleuf)
        b.torus(cb, (0, 1, 0), RB, 1.0 * MM, 20, 4, 'bel-zwart')                                          # naad rond het midden
        b.klaar('bel-%d-vorm' % i, piv)
    # alles omhoog zodat de onderkant van de bellen op y = 0 ligt
    lo, hi, tri = maat(); dy = -lo[1]
    for o in sc.objects:
        if o.parent is None: o.location = o.location + P(0, dy, 0)
    bpy.context.view_layer.update()

# =====================================================================================================
# 4. Mad Cat Smart Alarm MCL
# =====================================================================================================
def madcat():
    mat('kast', '#151617', 0.4); mat('kast-mat', '#232527', 0.7); mat('groen', '#86c51c', 0.6); mat('wit', '#e8e8e8', 0.5)
    mat('led', '#e9eef2', 0.15, 0.0, gloed='#000000', sterk=1.0)    # het koepeltje: eigen materiaal, het spel zet de emissive aan bij een beet
    B, H, D, RO = 48 * MM, 76 * MM, 28 * MM, 22 * MM; ROD = 8 * MM      # kastje; hengel ⌀ 16 mm achter de rug
    def stadion(w, h, r, n=8):
        pts = []
        for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
            for k in range(n + 1):
                a = math.radians(a0 + 90 * k / n); pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
        return pts
    v = Vorm(); c = V3(0, H / 2, 0)
    # rug (z = 0) tot 22 mm recht, dan afgerond naar een iets kleiner voorvlak op 28 mm
    ring = stadion(B, H, RO); klein = stadion(B - 5 * MM, H - 5 * MM, RO - 2.5 * MM)
    a = [c + V3(u, w, 0) for u, w in ring]; b = [c + V3(u, w, 0.022) for u, w in ring]; f = [c + V3(u, w, D) for u, w in klein]; n = len(ring)
    for i in range(n):
        j = (i + 1) % n; v.vlak([a[j], a[i], b[i], b[j]][::-1], 'kast', True); v.vlak([b[i], b[j], f[j], f[i]], 'kast', True)
    v.vlak(a[::-1], 'kast'); v.vlak(f, 'kast')
    v.buis(c + V3(0, 0.014, D), c + V3(0, 0.014, D + 4 * MM), 14 * MM, 13 * MM, 20, 'kast-mat')          # draaiknop (4 3 2 1 M OFF)
    v.buis(c + V3(0, -0.017, D - 0.5 * MM), c + V3(0, -0.017, D + 0.6 * MM), 14 * MM, 14 * MM, 20, 'kast-mat')   # luidspreker
    v.torus(c + V3(0, -0.017, D + 0.6 * MM), (0, 0, 1), 14.5 * MM, 0.7 * MM, 24, 4, 'wit')
    for dy in (0.002, -0.006): v.blok(c + V3(-0.015, dy, D + 0.5 * MM), (7 * MM, 6.5 * MM, 2.5 * MM), 'kast-mat')   # + en -
    for k in (-1, 1): v.blok(c + V3(k * (B / 2 + 1.5 * MM), 0.004, 0.012), (4 * MM, 20 * MM, 14 * MM), 'groen')     # groene klemmetjes opzij
    # twee groene rubberen banden achterlangs om de hengel (as op z = -ROD)
    for dy in (-0.014, 0.014): v.sector(c + V3(0, dy - 2 * MM, -ROD), X_, -Z_, Y_, ROD, ROD + 2.2 * MM, -60, 240, 16, 4 * MM, 'groen')
    v.blok(c + V3(0, 0, -0.0015), (10 * MM, 0.04, 3 * MM), 'groen')                                               # groene schuif in de rug
    v.buis(c + V3(0, H / 2 - 2 * MM, 0.014), c + V3(0, H / 2 + 3 * MM, 0.014), 4 * MM, 3 * MM, 10, 'kast')       # voetje van de led
    v.klaar('mcl-vorm')
    led = knoop('led', (0, H + 3 * MM, 0.014), z=(0, 1, 0), y=(0, 0, 1))
    l = Vorm(); l.buis(V3(0, H + 3 * MM, 0.014), V3(0, H + 6 * MM, 0.014), 2.5 * MM, 2.5 * MM, 12, 'led', dicht=False)
    l.bol(V3(0, H + 6 * MM, 0.014), 2.5 * MM, 12, 4, 'led', tot=math.pi / 2); l.klaar('led-vorm', led)
    knoop('op-hengel', (0, H / 2, -ROD), z=(0, 1, 0), y=(0, 0, 1))

os.makedirs(UIT, exist_ok=True)
for f, naam in ((sand_spike, 'sand-spike.glb'), (ragot, 'ragot-steun.glb'), (bigbells, 'bigbells.glb'), (madcat, 'madcat-mcl.glb')):
    leeg(); f(); schrijf(naam)
print('klaar')
