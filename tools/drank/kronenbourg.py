# blender -b -P tools/drank/kronenbourg.py -- <uitmap>
# Drie Kronenbourg-assets, zelf gebouwd naar de productfoto's (op Sketchfab staat geen vrij model van deze flessen of de draagmand):
#   kronenbourg-1664-fles.glb  : Kronenbourg 1664 (blond), flesje 25 cl zoals op hellobier.nl          (node "fles": glas, etiket, dop)
#   kronenbourg-fles.glb       : Kronenbourg, flesje 33 cl (4,2 %), de fles uit de panier               (node "fles": glas, etiket, dop)
#   kronenbourg-panier-ruw.glb : de panier 6 x 33 cl: kartonnen draagmand (node "panier": karton, greep) met zes flesjes
#                                (nodes "fles-1".."fles-6" onder "flessen", één gedeelde mesh). Daarna:
#                                kronenbourg-instancing.cjs (zes flesjes = één herhaalde mesh) en gltf-transform optimize (zie bouw.sh)
# Texturen en flesomtrek: kronenbourg-textuur.py (uit de productfoto's) -> kronenbourg-*.jpg en kronenbourg-profiel.json.
#
# MATEN (mm). Fabrikant, winkels en Open Food Facts noemen geen flesmaten; alles is gemeten op de fabrikantbeelden van
# Open Food Facts (3080216039763, zes aanzichten) met de kroonkurk (29 mm over de ribbels) als maat, en gecontroleerd op inhoud.
#  Kronenbourg 33 cl : 215 hoog, 60,5 breed (buitenvolume +- 425 ml = 330 ml bier + kopruimte + +- 195 g glas).
#                      Halsetiket van 19,7 tot 64,0 mm onder de bovenkant, rondom (op de voorkantfoto gemeten: 19,5 tot 64,3).
#  1664 25 cl        : 196 hoog, 56,5 breed: de omtrek van de winkelfoto van hellobier.nl. De foto heeft de gedrongen verhouding
#                      van de fles van 25 cl (hoogte : breedte = 3,5; de 33 cl is 3,75). De doos 12 x 25 cl is 202 mm hoog
#                      (Galaxus): de fles is dus hooguit +- 198; bij 196 x 56,5 is het buitenvolume +- 325 ml = 250 ml bier +
#                      kopruimte + +- 165 g glas. Het etiket is dat van de winkelfoto, nagetekend (zie kronenbourg-textuur.py).
#  Panier            : 191 lang, 123,6 breed, 274 hoog met de greep; zijwanden 126,5 met een golfrand (124 bij de flessen, 129
#                      ertussen), kopwanden 126,5 op de hoeken en 146,5 in het midden; het middenschot loopt over de volle lengte
#                      van de bodem tot de nok (194) en gaat daarboven over in het greeppaneel (159 breed) met het greepgat van
#                      68 x 29 mm (bovenrand 24 mm onder de top). De twee schuine vlakken met de halsgaten lopen van de zijwand
#                      naar de nok. In de bodem zes gaten (de omtrek uit de foto van de onderkant).
#                      Flessen 3 x 2, hart op hart 61,5 mm in de lengte en 61,5 mm in de breedte: 0,2 mm vrij van het middenschot
#                      en van de zijwand (twee flessen van 60,5 + drie lagen karton van 0,6 = 122,8; daarom 123,6 breed en niet
#                      de 121 +- 3 van de foto's). De lijmflappen liggen plat tegen de binnenkant van de kopwanden: niet apart gemaakt.
# De gaten in de schuine vlakken zijn de doorsnede van de fles met dat vlak + 1,5 mm (zo zit het karton ook echt om de fles).
# Oorsprong: op de grond (y = 0), midden (x = z = 0), voorkant naar +z. Assen: spel-assen (x rechts, y omhoog, z naar voren)
# -> Blender (x, -z, y); de glTF-export maakt er weer Y-omhoog van. Elke node is een leeg object met de mesh als kind.
import bpy, bmesh, sys, os, math, json
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

UIT = sys.argv[sys.argv.index('--') + 1]
HIER = os.path.dirname(os.path.abspath(__file__))
os.makedirs(UIT, exist_ok=True)
PROF = json.load(open(os.path.join(HIER, 'kronenbourg-profiel.json')))
MM = 0.001
def P(x, y, z): return Vector((x * MM, -z * MM, y * MM))      # spel-assen in mm -> Blender in m
def uv_px(x, y): return (x / 1024, 1 - y / 1024)
sc = bpy.context.scene

def leeg():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
    for m in list(bpy.data.materials): bpy.data.materials.remove(m)

BEELD = {}
def mat(naam, beeld, rough, metal=0.0):
    m = bpy.data.materials.new(naam); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = BEELD.get(beeld) or BEELD.setdefault(beeld, bpy.data.images.load(os.path.join(HIER, beeld)))
    nt.links.new(t.outputs['Color'], b.inputs['Base Color']); m.use_backface_culling = True
    return m

def naar_mesh(naam, bm, m, scherp=35):
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(scherp): e.smooth = False
    me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); me.materials.append(m)
    return me

def knoop(naam, ouder=None, mesh=None):
    """Leeg object met naam; met mesh: de mesh als kind (zo blijven naam en draaipunt heel bij het comprimeren)."""
    o = bpy.data.objects.new(naam, None); sc.collection.objects.link(o); o.parent = ouder
    if mesh: k = bpy.data.objects.new(naam + '-vorm', mesh); sc.collection.objects.link(k); k.parent = o
    return o

def draai(bm, ringen, uv, n, th0=-180.0, th1=180.0, straal=None):
    """Omwentelingsvlak. ringen = [(r, y)] in mm van boven naar beneden; uv(th_graden, i, r, y) -> (u, v); straal(th, i, r) -> r (ribbels)."""
    ul = bm.loops.layers.uv.verify(); rij = []
    for j in range(n + 1):
        th = th0 + (th1 - th0) * j / n; a = math.radians(th); kol = []
        for i, (r, y) in enumerate(ringen):
            rr = straal(j, i, r) if straal else r
            kol.append(bm.verts.new(P(rr * math.sin(a), y, rr * math.cos(a))))
        rij.append(kol)
    for j in range(n):
        for i in range(len(ringen) - 1):
            ra, rb = ringen[i][0], ringen[i + 1][0]
            if ra < 1e-6 and rb < 1e-6: continue
            hoek = [(j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i)]       # buitenkant naar buiten bij ringen van boven naar beneden
            if ra < 1e-6: hoek = [(j, i), (j, i + 1), (j + 1, i + 1)]
            elif rb < 1e-6: hoek = [(j, i), (j, i + 1), (j + 1, i)]
            try: f = bm.faces.new([rij[a][b] for a, b in hoek])
            except ValueError: continue
            f.smooth = True
            for lp, (jj, ii) in zip(f.loops, hoek): lp[ul].uv = uv(th0 + (th1 - th0) * jj / n, ii, *ringen[ii])

# ---------------------------------------------------------------- flessen
def r_op(prof, h):
    """Straal van het glas op h mm onder de bovenkant."""
    for (h0, r0), (h1, r1) in zip(prof, prof[1:]):
        if h0 <= h <= h1: return r0 + (r1 - r0) * (h - h0) / max(1e-9, h1 - h0)
    return prof[-1][1]

DOP_R, DOP_H = 14.5, 6.3
def fles_delen(soort, n, grof=False, y0=0.0):
    """Geeft drie bmeshes (glas, etiket, dop) van de fles; soort = 'kronenbourg' of '1664'. y0 = hoogte van de bodem."""
    D = PROF[soort]; H = D['hoogte']; prof = [tuple(p) for p in D['grof' if grof and 'grof' in D else 'fijn']]
    Y = lambda h: y0 + H - h
    # --- glas: van onder de dop tot de bodem, daarna de ziel (de holle bodem) ---
    lijf = [(h, r) for h, r in prof if 7.5 <= h < H - 0.5]
    hiel = prof[-1][1]
    ringen = [(0.0, Y(1.2)), (12.3, Y(1.2)), (12.7, Y(6.0))] + [(r, Y(h)) for h, r in lijf] + [(hiel, Y(H)), (hiel - 5, Y(H)), (0.0, Y(H - 3.0))]
    glas = bmesh.new(); nb = len(ringen)
    def uv_glas(th, i, r, y):
        if i < 2 or i >= nb - 2: a = math.radians(th); return uv_px(320 + r / 32 * 60 * math.sin(a), 960 + r / 32 * 60 * math.cos(a))
        return uv_px((th + 180) / 360 * 1024, min(638.5, max(1.0, (y0 + H - y) / H * 640)))
    draai(glas, ringen, uv_glas, n)
    # --- etiket: een dun vlak 0,3 mm buiten het glas ---
    et = bmesh.new()
    if soort == 'kronenbourg':
        th0, th1, h0, h1 = -180.0, 180.0, 19.7, 64.0
        rr = [(r_op(prof, h) + 0.3, Y(h)) for h in (h0 + (h1 - h0) * t / 3 for t in range(4))]
        draai(et, rr, lambda th, i, r, y: uv_px(1 + (th - th0) / (th1 - th0) * 1022, 641 + i / 3 * 254), n, th0, th1)
    else:
        h0, hmax = D['etiket_boven'], D['etiket_max']; rand = D['etiket_onder']
        def onder(th):
            th = min(rand[-1][0], abs(th))            # links en rechts gelijk; de rand loopt rondom door
            for (a, ha), (b, hb) in zip(rand, rand[1:]):
                if a <= th <= b: return ha + (hb - ha) * (th - a) / (b - a)
            return rand[-1][1]
        ul = et.loops.layers.uv.verify(); K = 7; rij = []
        for j in range(n + 1):
            th = -180 + 360 * j / n; a = math.radians(th); hl = onder(th); kol = []
            for i in range(K + 1):
                h = h0 + (hl - h0) * i / K; r = r_op(prof, h) + 0.3
                kol.append((et.verts.new(P(r * math.sin(a), Y(h), r * math.cos(a))), uv_px(1 + j / n * 1022, 641 + (h - h0) / (hmax - h0) * 254)))
            rij.append(kol)
        for j in range(n):
            for i in range(K):
                hoek = [rij[j][i], rij[j][i + 1], rij[j + 1][i + 1], rij[j + 1][i]]; f = et.faces.new([v for v, _ in hoek]); f.smooth = True
                for lp, (_, uv) in zip(f.loops, hoek): lp[ul].uv = uv
    # --- dop: kroonkurk met ribbels ---
    dop = bmesh.new(); nd = 42 if not grof else 28
    dr = [(0.0, 0.0), (10.5, 0.0), (12.6, -0.5), (13.5, -1.6), (13.8, -3.0), (DOP_R, -6.0), (DOP_R - 0.2, -DOP_H), (12.9, -DOP_H)]
    amp = [0, 0, 0, 0, 0.22, 0.5, 0.5, 0]
    def uv_dop(th, i, r, y):
        a = math.radians(th)
        if i <= 3: return uv_px(64 + r / DOP_R * 61 * math.sin(a), 960 + r / DOP_R * 61 * math.cos(a))
        return uv_px(130 + (th + 180) / 360 * 124, 898 + min(1.0, (y0 + H - y) / DOP_H) * 124)
    draai(dop, [(r, Y(0) + dy) for r, dy in dr], uv_dop, nd, straal=lambda j, i, r: r + amp[i] * (1 if j % 2 else -1))
    return glas, et, dop

def losse_fles(soort, beeld, bestand):
    leeg(); glas, et, dop = fles_delen(soort, 32)
    w = knoop('fles')
    knoop('glas', w, naar_mesh('glas', glas, mat('glas', beeld, 0.06, 0.0), 80))   # glad glas (niet metaalachtig: met metallic 0,25 werd het dof olijf, 'klei'; controle 30-11): glimt in het licht van het spel, zonder ingebakken glimstrepen
    knoop('etiket', w, naar_mesh('etiket', et, mat('etiket', beeld, 0.55)))
    knoop('dop', w, naar_mesh('dop', dop, mat('dop', beeld, 0.35, 0.0)))   # gelakte witte kroonkurk: niet metaalachtig, anders wordt het wit grijs
    exporteer(bestand)

def exporteer(bestand):
    for o in sc.objects: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(UIT, bestand), export_format='GLB', export_yup=True, export_apply=True,
                              export_image_format='JPEG', export_jpeg_quality=92)
    for m in bpy.data.meshes: m.calc_loop_triangles()
    print('klaar', bestand, sum(len(o.data.loop_triangles) for o in sc.objects if o.type == 'MESH'), 'driehoeken')

losse_fles('1664', 'kronenbourg-1664-fles.jpg', 'kronenbourg-1664-fles.glb')
losse_fles('kronenbourg', 'kronenbourg-fles.jpg', 'kronenbourg-fles.glb')

# ---------------------------------------------------------------- de panier
leeg()
L, W, HT = 191.0, 123.6, 274.0          # lang (x), breed (z), hoog met greep
DIK = 0.6                               # karton
H_WAND, H_KOP, B_KOP = 126.5, 146.5, 40.0   # zijwand (gemiddeld; de rand golft 2,5 mm op en neer); kopwand in het midden, breedte van het vlakke stuk bovenaan
H_WT = 126.0 + 37 / (243 / 29.3)            # tot hier loopt de zijwand in de atlas (de golfrand erbij: 37 px op de foto)
H_NOK = 194.0                           # waar de schuine vlakken bij het greeppaneel komen
B_GREEP, GAT_B, GAT_O, GAT_BO = 159.0, 68.0, 221.0, 250.0   # greeppaneel breed; greepgat breed, onderrand, bovenrand
FX, FZ = 61.5, 30.75                    # flessen: hart op hart in de lengte, afstand van de rij tot het midden
KARTON = mat('karton', 'kronenbourg-panier.jpg', 0.8)
PK = [tuple(p) for p in PROF['kronenbourg']['fijn']]; H_FLES = PROF['kronenbourg']['hoogte']

def boog(cx, cy, r, a0, a1, n=5): return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]

def plaat(bm, omtrek, gaten, naar3d, normaal, uv_buiten, uv_binnen):
    """Een stuk karton: omtrek en gaten in 2D, naar3d(u, v) -> punt (mm, spel-assen) op de BUITENKANT; de binnenkant ligt DIK verder
    naar binnen (tegen de normaal in). Twee lagen driehoeken, elk met zijn eigen bedrukking."""
    lussen = [omtrek] + list(gaten); plat = [p for l in lussen for p in l]
    tri = tessellate_polygon([[Vector((u, v, 0)) for u, v in l] for l in lussen])
    ul = bm.loops.layers.uv.verify(); nrm = Vector(normaal).normalized()
    for kant, uvf in ((0, uv_buiten), (1, uv_binnen)):
        pts = [Vector(naar3d(u, v)) - nrm * (DIK * kant) for u, v in plat]; vs = [bm.verts.new(P(*p)) for p in pts]
        for t in tri:
            a, b, c = (pts[i] for i in t); n = (b - a).cross(c - a)
            if n.length < 1e-9: continue
            volg = list(t) if (n.dot(nrm) > 0) == (kant == 0) else list(reversed(t))
            try: f = bm.faces.new([vs[i] for i in volg])
            except ValueError: continue
            for lp, i in zip(f.loops, volg): lp[ul].uv = uv_px(*uvf(pts[i]))

# bedrukking: waar staat een punt (mm) in de atlas (pixels)?
A_voor = lambda p: (1 + (p.x + L / 2) / L * 488, 1 + (HT - p.y) / (HT - H_WAND) * 378)
A_achter = lambda p: (513 + (L / 2 - p.x) / L * 488, 1 + (HT - p.y) / (HT - H_WAND) * 378)
W_voor = lambda p: (1 + (p.x + L / 2) / L * 488, 385 + (H_WT - p.y) / H_WT * 326)
W_achter = lambda p: (513 + (L / 2 - p.x) / L * 488, 385 + (H_WT - p.y) / H_WT * 326)
K_links = lambda p: (1 + (p.z + W / 2) / W * 248, 717 + (H_KOP - p.y) / H_KOP * 302)        # kopkant -x (foto 7): rechts op de foto = voor
K_rechts = lambda p: (257 + (W / 2 - p.z) / W * 248, 717 + (H_KOP - p.y) / H_KOP * 302)     # kopkant +x (foto 8)
ONDER = lambda p: (513 + (L / 2 - p.x) / L * 398, 717 + (p.z + W / 2) / W * 252)
def binnen(kort, lang): return lambda p: (920 + kort(p) / 150 * 100, 720 + lang(p) / 200 * 300)

kar = bmesh.new()
# bodem, zijwanden, kopwanden
rh = [(-L / 2, -W / 2), (L / 2, -W / 2), (L / 2, W / 2), (-L / 2, W / 2)]
# (de zes gaten in de bodem: de omtrek uit de foto van de onderkant, als deel van de lengte en de breedte)
bodemgaten = [[(L / 2 - fx * L, -W / 2 + fy * W) for fx, fy in g] for g in PROF.get('bodemgaten', [])]
plaat(kar, rh, bodemgaten, lambda u, v: (u, 0, v), (0, -1, 0), ONDER, binnen(lambda p: p.z + W / 2, lambda p: p.x + L / 2))
# zijwanden: de bovenrand golft (laag bij elke fles, hoog ertussen)
NGOLF = 36; golf = lambda x: H_WAND - 2.5 * math.cos(2 * math.pi * x / FX)
wand = [(-L / 2, 0), (L / 2, 0)] + [(L / 2 - L * i / NGOLF, golf(L / 2 - L * i / NGOLF)) for i in range(NGOLF + 1)]
plaat(kar, wand, [], lambda u, v: (u, v, W / 2), (0, 0, 1), W_voor, binnen(lambda p: p.y, lambda p: p.x + L / 2))
plaat(kar, wand, [], lambda u, v: (u, v, -W / 2), (0, 0, -1), W_achter, binnen(lambda p: p.y, lambda p: p.x + L / 2))
kop = [(-W / 2, 0), (W / 2, 0), (W / 2, H_WAND), (B_KOP / 2, H_KOP), (-B_KOP / 2, H_KOP), (-W / 2, H_WAND)]
plaat(kar, kop, [], lambda u, v: (-L / 2, v, u), (-1, 0, 0), K_links, binnen(lambda p: p.z + W / 2, lambda p: p.y))
plaat(kar, kop, [], lambda u, v: (L / 2, v, u), (1, 0, 0), K_rechts, binnen(lambda p: p.z + W / 2, lambda p: p.y))
# de schuine vlakken met de halsgaten: van de bovenrand van de zijwand (s = 0) naar de nok (s = LS)
DY, DZ = H_NOK - H_WAND, W / 2 - DIK; LS = math.hypot(DY, DZ)
def schuin(kant): return lambda u, s: (u, H_WAND + s / LS * DY, kant * (W / 2 - s / LS * DZ))
def halsgat(bx, marge=1.5, n=28):
    """De doorsnede van een fles (as op x = bx, z = FZ) met het schuine vlak, + marge: omtrek in (x, s)."""
    def erin(u, s):
        if s < 1.0 or s > LS - 2.0: return False
        y = H_WAND + s / LS * DY; z = W / 2 - s / LS * DZ; h = H_FLES + DIK - y
        if h < 0: return False
        r = max(r_op(PK, h), DOP_R + 0.6 if h < DOP_H + 0.5 else 0, r_op(PK, h) + 0.3) + marge
        return (u - bx) ** 2 + (z - FZ) ** 2 < r * r
    sc_ = (W / 2 - FZ) / DZ * LS; uit = []
    for k in range(n):
        a = 2 * math.pi * k / n; d = 0.0
        while d < 60 and erin(bx + (d + 0.25) * math.cos(a), sc_ + (d + 0.25) * math.sin(a)): d += 0.25
        uit.append((bx + d * math.cos(a), sc_ + d * math.sin(a)))
    return uit
RN = 13.0
vlak = [(-L / 2, 0), (L / 2, 0)] + boog(L / 2 - RN, LS - RN, RN, 0, 90) + boog(-L / 2 + RN, LS - RN, RN, 90, 180)
gaten = [halsgat(bx) for bx in (-FX, 0, FX)]
nv = Vector((0, DZ, DY)).normalized()
plaat(kar, vlak, gaten, schuin(1), (0, nv.y, nv.z), A_voor, binnen(lambda p: p.y - H_WAND + 20, lambda p: p.x + L / 2))
plaat(kar, vlak, gaten, schuin(-1), (0, nv.y, -nv.z), A_achter, binnen(lambda p: p.y - H_WAND + 20, lambda p: p.x + L / 2))
# het greeppaneel (op z = 0, twee bedrukte kanten); het stuk boven het greepgat is de greep zelf (eigen node "greep")
RG, RH = 7.0, 10.0; g2 = GAT_B / 2; b2 = B_GREEP / 2
# (onder de nok is het het middenschot over de volle lengte, met ronde schouders naar het smallere greeppaneel)
l2 = L / 2 - DIK; RS = 10.0
plaat(kar, [(-l2, DIK), (l2, DIK), (l2, H_WAND), (-l2, H_WAND)], [], lambda u, v: (u, v, DIK / 2), (0, 0, 1), binnen(lambda p: p.y, lambda p: p.x + L / 2), binnen(lambda p: p.y, lambda p: p.x + L / 2))
paneel = ([(-l2, H_WAND), (l2, H_WAND)] + boog(l2 - RS, H_NOK - RS, RS, 0, 90) + [(b2, H_NOK)] + boog(b2 - RG, HT - RG, RG, 0, 90) + [(g2, HT), (g2, GAT_O + RH)] + boog(g2 - RH, GAT_O + RH, RH, 0, -90)[1:]
          + boog(-g2 + RH, GAT_O + RH, RH, -90, -180) + [(-g2, HT)] + boog(-b2 + RG, HT - RG, RG, 90, 180) + [(-b2, H_NOK)] + boog(-l2 + RS, H_NOK - RS, RS, 90, 180))
def twee_kanten(bm, omtrek):
    plaat(bm, omtrek, [], lambda u, v: (u, v, DIK / 2), (0, 0, 1), A_voor, A_achter)
twee_kanten(kar, paneel)
# (met tussenpunten: de greepbank herkent een greep aan zijn naam en meet hem op aan zijn punten)
NG = 8; gr = bmesh.new()
twee_kanten(gr, [(-g2 + GAT_B * i / NG, GAT_BO) for i in range(NG + 1)] + [(g2 - GAT_B * i / NG, HT) for i in range(NG + 1)])

wortel = knoop('panier')
knoop('karton', wortel, naar_mesh('karton', kar, KARTON, 60))
knoop('greep', wortel, naar_mesh('greep', gr, KARTON, 60))
# zes flesjes: één mesh (glas, etiket en dop samen, één materiaal), voorste rij met het etiket naar voren, achterste naar achteren
# (het glas heeft een eigen materiaal "fles-glas": in de mand staan de flessen in elkaars schaduw en valt er geen licht door het
#  bier; kronenbourg-instancing.cjs maakt dat materiaal donkerder, zoals op de fabrikantfoto van de mand)
glas, et, dop = fles_delen('kronenbourg', 24)
fm = bmesh.new(); n_glas = 0
for b in (glas, et, dop):
    tmp = bpy.data.meshes.new('tmp'); b.to_mesh(tmp); b.free(); fm.from_mesh(tmp); bpy.data.meshes.remove(tmp)
    if not n_glas: n_glas = len(fm.faces)
fm.faces.ensure_lookup_table()
for i, f in enumerate(fm.faces): f.material_index = 0 if i < n_glas else 1
FLES = naar_mesh('fles', fm, mat('fles-glas', 'kronenbourg-fles.jpg', 0.06, 0.0), 80); FLES.materials.append(mat('fles', 'kronenbourg-fles.jpg', 0.45))   # 80: de schouder blijft rond (geen harde ringen)
fl = knoop('flessen', wortel); k = 0
for rij, kant in ((FZ, 0.0), (-FZ, math.pi)):
    for bx in (-FX, 0, FX):
        k += 1; o = bpy.data.objects.new('fles-%d' % k, FLES); sc.collection.objects.link(o); o.parent = fl
        o.location = P(bx, DIK, rij); o.rotation_euler = (0, 0, kant)
exporteer('kronenbourg-panier-ruw.glb')
