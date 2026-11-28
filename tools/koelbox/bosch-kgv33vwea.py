# blender -b -P tools/koelbox/bosch-kgv33vwea.py -- <uit.glb> <bekers.json>
# Bosch Serie 4 KGV33VWEA: vrijstaande koel-vriescombinatie (wit, 289 l, LowFrost, VitaFresh), nagebouwd naar de
# productfoto's van Coolblue (coolblue.nl, product 872049: voorkant, schuin, open, binnenkant deur, bedieningsstrip,
# achterkant) en de maten uit het Bosch-specificatieblad (media3.bosch-home.com/Documents/specsheet/nl-NL/KGV33VWEA.pdf):
# 1760 x 600 x 650 mm (h x b x d), kastdiepte zonder deur 580 mm, deur rechts gescharnierd, "greeploos verticaal"
# (greep als uitsparing in de zijkant van de deur), 4 draagplateaus waarvan 2 verstelbaar, 3 deurvakken, 3 vrieslades,
# ledverlichting. Op Sketchfab staat geen bruikbare (CC0/CC BY) koel-vriescombinatie van een echt merk; daarom zelf gebouwd.
# Indeling (gemeten op de foto's, plateaus zó gezet dat de bekertjes Canadese dauwwormen (6,05 cm) gestapeld passen):
#   koelkast 0,83-1,70 m: groentelade (VitaFresh) met glazen deksel op 1,055; glasplateaus op 1,25 / 1,445 / 1,58
#   (vrije hoogte 18,7 / 18,7 / 12,7 / 12 cm = 3 / 3 / 2 / 1 bekers hoog), lampje voor in het plafond.
#   vriezer 0,085-0,745 m: drie doorzichtige lades (de middelste is de "BigBox"), rijp op de wanden (LowFrost).
# Nodes: "deur-koel" en "deur-vries" met het draaipunt precies op de scharnieras (rechts voor, x = 0,30, z = 0,325);
# clips "openen-koel" en "openen-vries": dicht -> 100 graden open in 1 s. "inhoud" (vriesspullen) en "inhoud-deur"
# (in de deurvakken, kind van deur-koel). <bekers.json>: plekken voor de bekertjes (voor koelvries-wormen.glb).
# Texturen (tools/koelbox/, gemaakt met textuur.py): atlas.png (bedieningsstrip, logo, condensor, etiketten), rijp.jpg.
# Assen: spel-assen (x rechts, y omhoog, z naar voren) -> Blender (x, -z, y); de glTF-export maakt er weer Y-omhoog van.
import bpy, bmesh, sys, os, math, json, random
from mathutils import Vector, Matrix

ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT, BEKERS = ARGS[0], ARGS[1]
HIER = os.path.dirname(os.path.abspath(__file__))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
sc = bpy.context.scene
random.seed(4)

def P(x, y, z): return Vector((x, -z, y))

# ---------- maten (meter, spel-assen) ----------
B, H = 0.600, 1.760
ZA, ZV = -0.315, 0.252            # kast: achterkant (condensor erachter tot -0,323) en voorkant
ZD = 0.325                        # voorkant deur (totale diepte 650 mm)
WI = 0.255                        # binnenwand (halve breedte van de holte)
KOEL = (0.83, 1.70); VRIES = (0.085, 0.745)
DEUR_K = (0.786, 1.754); DEUR_V = (0.022, 0.768)
AS = (0.300, ZD)                  # scharnieras (x, z), verticaal
ZPL = (-0.262, 0.145)             # plateaus en lades: achter, voor (daarvoor de deurvakken)
PLATEAUS = [1.055, 1.25, 1.445, 1.58]   # bovenkant glas; de eerste is het deksel van de groentelade
STAPEL = [3, 3, 2, 1]                   # bekers hoog per plateau

# ---------- materialen ----------
def srgb(c): return ((c / 255) / 12.92) if c / 255 <= 0.04045 else (((c / 255) + 0.055) / 1.055) ** 2.4
def mat(naam, kleur, rough=0.5, metal=0.0, beeld=None, alpha=1.0, emissie=0.0):
    m = bpy.data.materials.new(naam); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*kleur, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if beeld:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(HIER, beeld)); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha; m.surface_render_method = 'BLENDED'
    if emissie:
        b.inputs['Emission Color'].default_value = (*kleur, 1); b.inputs['Emission Strength'].default_value = emissie
    return m
W236 = srgb(236)
WIT = mat('wit-lak', (W236, W236, W236 * 0.995), 0.25)
LINER = mat('binnenwand', (0.80, 0.81, 0.81), 0.35)
RIJP = mat('rijp', (1, 1, 1), 0.85, beeld='rijp.jpg')
GLAS = mat('glas', (0.80, 0.90, 0.90), 0.05, alpha=0.22)
HELDER = mat('helder-kunststof', (0.88, 0.92, 0.95), 0.15, alpha=0.30)
RAND = mat('plateaurand', (0.55, 0.56, 0.57), 0.4)
RUBBER = mat('deurrubber', (0.62, 0.63, 0.63), 0.75)
GREEP = mat('greep', (0.55, 0.56, 0.58), 0.3, 0.8)
ZWART = mat('zwart', (0.02, 0.02, 0.02), 0.6)
DONKER = mat('donkergrijs', (0.08, 0.08, 0.085), 0.55)
ATLAS = mat('atlas', (1, 1, 1), 0.3, beeld='atlas.png')
LAMP = mat('lamp', (1.0, 0.97, 0.92), 0.3, emissie=3.0)
EI = mat('ei', (0.75, 0.52, 0.33), 0.6)
FLES = mat('fles', (0.05, 0.35, 0.12), 0.1)
DOP = mat('dop', (0.02, 0.15, 0.06), 0.4)

# ---------- hulpfuncties (alles in spel-assen; obj() zet om naar Blender) ----------
def obj(naam, bm, mats, ouder, oorsprong=(0, 0, 0), glad=False):
    me = bpy.data.meshes.new(naam); ox, oy, oz = oorsprong
    for v in bm.verts: v.co = P(v.co.x - ox, v.co.y - oy, v.co.z - oz)
    bm.normal_update(); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o)
    o.location = P(ox, oy, oz) - wereldpos(ouder)                   # ouders draaien nog niet: alleen verschuiving aftrekken
    for m in (mats if isinstance(mats, (list, tuple)) else [mats]): me.materials.append(m)
    for p in me.polygons: p.use_smooth = glad
    o.parent = ouder; return o

def wereldpos(o):
    v = Vector((0, 0, 0))
    while o is not None: v += o.location; o = o.parent
    return v

def doos(bm, x0, x1, y0, y1, z0, z1, r=0.0, seg=2, mi=0):
    """afgeronde doos in bm (spel-assen); r = straal van de randen."""
    tmp = bmesh.new(); bmesh.ops.create_cube(tmp, size=1.0)
    for v in tmp.verts:
        v.co = Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))
    if r > 0:
        bmesh.ops.bevel(tmp, geom=tmp.edges[:], offset=r, segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True)
    for f in tmp.faces: f.material_index = mi
    me = bpy.data.meshes.new('tmp'); tmp.to_mesh(me); tmp.free(); bm.from_mesh(me); bpy.data.meshes.remove(me)

def cilinder(bm, c, r, lengte, as_='y', seg=16, mi=0, r2=None):
    tmp = bmesh.new()
    bmesh.ops.create_cone(tmp, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=lengte)
    rot = {'y': Matrix.Rotation(-math.pi / 2, 4, 'X'), 'x': Matrix.Rotation(math.pi / 2, 4, 'Y'), 'z': Matrix.Identity(4)}[as_]
    bmesh.ops.transform(tmp, matrix=Matrix.Translation(Vector(c)) @ rot, verts=tmp.verts)
    for f in tmp.faces: f.material_index = mi
    me = bpy.data.meshes.new('tmp'); tmp.to_mesh(me); tmp.free(); bm.from_mesh(me); bpy.data.meshes.remove(me)

def vlak(bm, hoeken, uvs, uvl, mi=0):
    f = bm.faces.new([bm.verts.new(h) for h in hoeken]); f.material_index = mi
    for l, uv in zip(f.loops, uvs): l[uvl].uv = uv
    return f

def atlas_uv(px0, py0, px1, py1):        # pixelvak in atlas (1024) -> uv-hoeken (lo, ro, rb, lb) bij hoeken in die volgorde
    u0, u1 = px0 / 1024, px1 / 1024; v0, v1 = 1 - py1 / 1024, 1 - py0 / 1024
    return [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]

def boolean(o, snijders):
    for s in snijders:
        md = o.modifiers.new('b', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.solver = 'EXACT'; md.object = s
    dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev); oud = o.data; o.modifiers.clear(); o.data = me; bpy.data.meshes.remove(oud)
    for s in snijders: bpy.data.objects.remove(s)

wortel = bpy.data.objects.new('koelvries', None); sc.collection.objects.link(wortel)

# ---------- de kast ----------
bm = bmesh.new()
doos(bm, -B / 2, B / 2, 0.018, H, ZA, ZV, r=0.006, seg=2)
kast = obj('kast', bm, [WIT, LINER, RIJP, DONKER], wortel)
def snijder(x0, x1, y0, y1, z0, z1, r):
    bm = bmesh.new(); doos(bm, x0, x1, y0, y1, z0, z1, r=r, seg=3); return obj('snijder', bm, WIT, None)
snij = [snijder(-WI, WI, KOEL[0], KOEL[1], -0.265, 0.40, 0.018),                  # koelkast
        snijder(-WI, WI, 0.27, VRIES[1], -0.265, 0.40, 0.018),                     # vriezer boven
        snijder(-WI, WI, VRIES[0], 0.31, -0.150, 0.40, 0.018),                     # vriezer onder (trede boven de compressor)
        snijder(-0.28, 0.28, -0.1, 0.235, -0.40, -0.160, 0.01)]                    # compressornis achter onder
boolean(kast, snij)
# materiaal per vlak (in Blender-assen: x, -z, y)
for p in kast.data.polygons:
    c = p.center; x, y, z = c.x, c.z, -c.y
    if abs(x) < WI + 0.002 and z < ZV - 0.001:
        if KOEL[0] - 0.002 < y < KOEL[1] + 0.002: p.material_index = 1
        elif VRIES[0] - 0.002 < y < VRIES[1] + 0.002: p.material_index = 2
    if y < 0.237 and z < -0.158 and abs(x) < 0.281: p.material_index = 3
# rijp: kubus-projectie (25 cm per tegel)
uvl = kast.data.uv_layers.new(name='UV')
for p in kast.data.polygons:
    n = p.normal
    for li in p.loop_indices:
        v = kast.data.vertices[kast.data.loops[li].vertex_index].co
        a = max(range(3), key=lambda i: abs(n[i])); u, w = [v[i] for i in range(3) if i != a]
        uvl.data[li].uv = (u / 0.25, w / 0.25)

# condensor achterop + compressor in de nis
bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UV')
vlak(bm, [(0.27, 0.26, ZA - 0.008), (-0.27, 0.26, ZA - 0.008), (-0.27, 1.66, ZA - 0.008), (0.27, 1.66, ZA - 0.008)], atlas_uv(512, 90, 1024, 602), uvl)
vlak(bm, [(-0.27, 0.26, ZA - 0.0079), (0.27, 0.26, ZA - 0.0079), (0.27, 1.66, ZA - 0.0079), (-0.27, 1.66, ZA - 0.0079)], atlas_uv(512, 90, 1024, 602), uvl)
for x in (-0.27, 0.27):
    for y in (0.30, 1.62): cilinder(bm, (x, y, ZA - 0.004), 0.004, 0.008, 'z', 8)   # afstandhouders
obj('condensor', bm, ATLAS, wortel)
bm = bmesh.new()
cilinder(bm, (0.05, 0.11, -0.235), 0.075, 0.17, 'y', 24, r2=0.06)                    # compressorbol
cilinder(bm, (0.05, 0.21, -0.235), 0.06, 0.02, 'y', 24, r2=0.03)
doos(bm, -0.20, -0.06, 0.03, 0.12, -0.30, -0.18, r=0.005)                              # relais/kastje
cilinder(bm, (0.15, 0.20, -0.30), 0.004, 0.10, 'x', 8); cilinder(bm, (-0.15, 0.20, -0.30), 0.004, 0.10, 'x', 8)
obj('compressor', bm, ZWART, wortel, glad=True)

# voetjes voor (stelpoten) en wieltjes achter
bm = bmesh.new()
for x in (-0.255, 0.255):
    cilinder(bm, (x, 0.010, 0.215), 0.016, 0.020, 'y', 16)
    cilinder(bm, (x, 0.012, -0.29), 0.012, 0.016, 'x', 12)
obj('voetjes', bm, DONKER, wortel)

# bedieningsstrip en BOSCH-logo op de bovenrand van de kast (achter de deur), middenscharnier in de naad
bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UV'); zf = ZV + 0.0006
vlak(bm, [(-0.05, 1.716, zf), (0.28, 1.716, zf), (0.28, 1.742, zf), (-0.05, 1.742, zf)], atlas_uv(0, 0, 1024, 80), uvl)
vlak(bm, [(-0.27, 1.719, zf), (-0.17, 1.719, zf), (-0.17, 1.7466, zf), (-0.27, 1.7466, zf)], atlas_uv(0, 90, 290, 170), uvl)
obj('bediening', bm, ATLAS, wortel)
bm = bmesh.new()
doos(bm, 0.228, 0.300, 0.7715, 0.7825, ZV - 0.01, ZD - 0.002, r=0.002)                # middenscharnier (zilver strip)
doos(bm, -0.300, 0.228, 0.774, 0.780, ZV - 0.005, ZV + 0.012, r=0.001)                # verbindingsstrip in de naad
doos(bm, 0.235, 0.300, H - 0.001, H + 0.000, ZV - 0.04, ZD - 0.004, r=0.0)            # bovenscharnier (plaatje)
doos(bm, 0.24, 0.30, 0.004, 0.020, ZV - 0.01, ZD - 0.004, r=0.002)                    # onderscharnier
obj('scharnieren', bm, GREEP, wortel)
bm = bmesh.new(); doos(bm, 0.215, 0.300, H, H + 0.0001, ZV - 0.08, ZV - 0.001, r=0)   # (dunne afdekking boven, wit)
doos(bm, 0.20, 0.300, H - 0.002, H, ZV - 0.09, ZV - 0.01, r=0.001)
obj('scharnierkap', bm, WIT, wortel)

# ---------- koelkast binnen ----------
bm = bmesh.new()
for y in PLATEAUS + [1.15, 1.35, 1.52]:                                  # ribbels in de zijwanden (ook de lege standen)
    for s in (-1, 1):
        doos(bm, s * WI - (0.008 if s > 0 else -0.008), s * WI, y - 0.012, y - 0.004, -0.255, 0.12, r=0.002)
        if s < 0: pass
obj('ribbels', bm, LINER, wortel)
for k, y in enumerate(PLATEAUS):
    bm = bmesh.new()
    doos(bm, -WI + 0.001, WI - 0.001, y - 0.004, y, ZPL[0], ZPL[1] - 0.004, r=0.001, seg=1)
    o = obj(f'plateau-{k}', bm, GLAS, wortel)
    bm = bmesh.new()
    doos(bm, -WI + 0.001, WI - 0.001, y - 0.008, y + 0.002, ZPL[1] - 0.012, ZPL[1], r=0.003, seg=2)    # voorrand
    doos(bm, -WI + 0.001, WI - 0.001, y - 0.006, y + 0.006, ZPL[0], ZPL[0] + 0.01, r=0.002, seg=1)   # achterrand
    obj(f'plateaurand-{k}', bm, RAND, wortel)
# groentelade (VitaFresh): doorzichtige bak onder het eerste plateau
def lade(naam, x0, x1, y0, y1, z0, z1, voor_dik=0.012, mat_=HELDER, greep_mat=RAND):
    bm = bmesh.new(); t = 0.003
    doos(bm, x0, x1, y0, y0 + t, z0, z1, r=0.0015, seg=1)                  # bodem
    doos(bm, x0, x0 + t, y0, y1, z0, z1, r=0.0015, seg=1); doos(bm, x1 - t, x1, y0, y1, z0, z1, r=0.0015, seg=1)
    doos(bm, x0, x1, y0, y1 - 0.01, z0, z0 + t, r=0.0015, seg=1)          # achterwand
    doos(bm, x0, x1, y0, y1, z1 - voor_dik, z1, r=0.004, seg=2)           # front
    o = obj(naam, bm, mat_, wortel)
    bm = bmesh.new(); doos(bm, x0 + 0.04, x1 - 0.04, y1 - 0.016, y1, z1 - 0.004, z1 + 0.006, r=0.003, seg=2)  # greeplijst
    obj(naam + '-greep', bm, greep_mat, o); return o
lade('groentelade', -0.248, 0.248, 0.835, 1.045, ZPL[0] + 0.004, ZPL[1] - 0.006)
bm = bmesh.new(); doos(bm, -0.045, 0.045, KOEL[1] - 0.007, KOEL[1] + 0.001, 0.090, 0.125, r=0.003)
obj('lampje', bm, LAMP, wortel)

# ---------- vriezer binnen: drie lades, twee rijp-plateaus ----------
for k, y in enumerate((0.578, 0.328)):
    bm = bmesh.new(); doos(bm, -WI + 0.001, WI - 0.001, y - 0.006, y, -0.262 if k == 0 else -0.148, 0.235, r=0.002, seg=1)
    obj(f'vriesplateau-{k}', bm, RIJP, wortel)
lade('vrieslade-1', -0.246, 0.246, 0.585, 0.728, -0.255, 0.232, 0.014)
lade('vrieslade-2', -0.246, 0.246, 0.335, 0.570, -0.255, 0.232, 0.014)    # BigBox
lade('vrieslade-3', -0.246, 0.246, 0.093, 0.318, -0.142, 0.232, 0.014)

# ---------- deuren ----------
def deur(naam, y0, y1, greep_y):
    ax, az = AS; bm = bmesh.new()
    doos(bm, -0.298, 0.298, y0, y1, ZV + 0.004, ZD, r=0.005, seg=3)
    o = obj(naam, bm, WIT, wortel, oorsprong=(ax, 0, az))
    # binnenkant: deurrubber, binnenpaneel (liner) met zijlatten
    bm = bmesh.new()
    def rubber(x0, x1, ya, yb):
        doos(bm, x0, x1, ya, yb, ZV - 0.0005, ZV + 0.0045, r=0.003, seg=2)
    m = 0.012; w = 0.022
    rubber(-0.298 + m, 0.298 - m, y0 + m, y0 + m + w); rubber(-0.298 + m, 0.298 - m, y1 - m - w, y1 - m)
    rubber(-0.298 + m, -0.298 + m + w, y0 + m, y1 - m); rubber(0.298 - m - w, 0.298 - m, y0 + m, y1 - m)
    obj(naam + '-rubber', bm, RUBBER, o, oorsprong=(ax, 0, az))
    bm = bmesh.new()
    doos(bm, -0.250, 0.250, y0 + 0.045, y1 - 0.045, 0.236, ZV + 0.005, r=0.012, seg=3)
    for x in (-0.250, 0.226):
        doos(bm, x, x + 0.024, y0 + 0.06, y1 - 0.06, 0.200, 0.24, r=0.008, seg=2)
    obj(naam + '-binnen', bm, LINER, o, oorsprong=(ax, 0, az))
    # greep: uitsparing in de linkerzijkant van de deur (zilvergrijze lijst met donkere schaduwgleuf)
    bm = bmesh.new(); doos(bm, -0.2995, -0.2965, greep_y[0], greep_y[1], 0.272, 0.304, r=0.0012, seg=1)
    obj(naam + '-greep', bm, GREEP, o, oorsprong=(ax, 0, az))
    bm = bmesh.new(); doos(bm, -0.2992, -0.2960, greep_y[0] + 0.004, greep_y[1] - 0.004, 0.304, 0.309, r=0.0008, seg=1)
    obj(naam + '-greepgleuf', bm, ZWART, o, oorsprong=(ax, 0, az))
    return o
deur_k = deur('deur-koel', *DEUR_K, (0.975, 1.335))
deur_v = deur('deur-vries', *DEUR_V, (0.530, 0.745))
ax, az = AS
# deurvakken (doorzichtig) in de koeldeur
for k, (yb, hv) in enumerate(((1.555, 0.050), (1.275, 0.050), (0.865, 0.085))):
    bm = bmesh.new(); t = 0.003; z0, z1 = 0.151, 0.236
    doos(bm, -0.226, 0.226, yb, yb + t, z0, z1, r=0.0012, seg=1)
    doos(bm, -0.226, 0.226, yb, yb + hv, z0, z0 + t, r=0.0012, seg=1)
    doos(bm, -0.226, -0.223, yb, yb + hv + 0.02, z0, z1, r=0.0012, seg=1); doos(bm, 0.223, 0.226, yb, yb + hv + 0.02, z0, z1, r=0.0012, seg=1)
    obj(f'deurvak-{k}', bm, HELDER, deur_k, oorsprong=(ax, 0, az))
# BOSCH-logo op de koeldeur
bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UV'); zf = ZD + 0.0004
vlak(bm, [(-0.05, 1.530, zf), (0.05, 1.530, zf), (0.05, 1.5576, zf), (-0.05, 1.5576, zf)], atlas_uv(0, 90, 290, 170), uvl)
obj('logo', bm, ATLAS, deur_k, oorsprong=(ax, 0, az))

# ---------- inhoud ----------
def pak(bm, uvl, x0, x1, y0, y1, z0, z1, vak, mi=0):     # doos met etiket rondom (vak = pixelvak, 4 zijden naast elkaar)
    px0, py0, px1, py1 = vak; dw = (px1 - px0) / 4
    c = [(x0, z1), (x1, z1), (x1, z0), (x0, z0)]          # voor, rechts, achter, links
    for k in range(4):
        (xa, za), (xb, zb) = c[k], c[(k + 1) % 4]
        vlak(bm, [(xa, y0, za), (xb, y0, zb), (xb, y1, zb), (xa, y1, za)], atlas_uv(px0 + k * dw, py0, px0 + (k + 1) * dw, py1), uvl, mi)
    top = atlas_uv(px0 + 2, py0 + 2, px0 + 10, py0 + 10)
    vlak(bm, [(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)], top, uvl, mi)
    vlak(bm, [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], top, uvl, mi)
inhoud = bpy.data.objects.new('inhoud', None); sc.collection.objects.link(inhoud); inhoud.parent = wortel
bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UV')
pak(bm, uvl, -0.20, 0.02, 0.590, 0.645, -0.20, 0.05, (256, 180, 512, 420))            # diepvriesfrites, bovenste la
pak(bm, uvl, 0.04, 0.22, 0.590, 0.630, -0.18, 0.08, (256, 420, 512, 600))             # zak boilies
pak(bm, uvl, -0.21, 0.03, 0.340, 0.400, -0.22, 0.02, (256, 180, 512, 420))            # BigBox
pak(bm, uvl, -0.21, 0.03, 0.400, 0.460, -0.20, 0.04, (256, 180, 512, 420))
pak(bm, uvl, 0.05, 0.22, 0.340, 0.385, -0.15, 0.10, (256, 420, 512, 600))
obj('vriesspullen', bm, ATLAS, inhoud)
inhoud_d = bpy.data.objects.new('inhoud-deur', None); sc.collection.objects.link(inhoud_d); inhoud_d.parent = deur_k
inhoud_d.location = Vector((0, 0, 0))   # zelfde plek als de deur (op de scharnieras)
bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UV')
for k, x in enumerate((0.02, 0.105)):                                                  # twee pakken melk, onderste vak
    pak(bm, uvl, x, x + 0.068, 0.868, 1.06, 0.160, 0.228, (0, 180, 256, 600))
o = obj('melk', bm, ATLAS, inhoud_d, oorsprong=(ax, 0, az))
bm = bmesh.new()                                                                       # fles (spa rood-achtig groen)
cilinder(bm, (-0.15, 0.868 + 0.12, 0.193), 0.038, 0.24, 'y', 20, mi=0)
cilinder(bm, (-0.15, 0.868 + 0.27, 0.193), 0.038, 0.06, 'y', 20, mi=0, r2=0.014)
cilinder(bm, (-0.15, 0.868 + 0.31, 0.193), 0.015, 0.025, 'y', 12, mi=1)
obj('fles', bm, [FLES, DOP], inhoud_d, oorsprong=(ax, 0, az), glad=True)
bm = bmesh.new()                                                                       # eieren, bovenste vak
for k in range(5):
    t = bmesh.new(); bmesh.ops.create_uvsphere(t, u_segments=12, v_segments=8, radius=0.021)
    bmesh.ops.transform(t, matrix=Matrix.Translation(Vector((-0.19 + k * 0.048, 1.585, 0.19))) @ Matrix.Diagonal((1, 1, 1.3, 1)), verts=t.verts)
    me = bpy.data.meshes.new('tmp'); t.to_mesh(me); t.free(); bm.from_mesh(me); bpy.data.meshes.remove(me)
obj('eieren', bm, EI, inhoud_d, oorsprong=(ax, 0, az), glad=True)
# eierrekje
bm = bmesh.new(); doos(bm, -0.22, 0.04, 1.558, 1.572, 0.158, 0.228, r=0.003)
obj('eierrek', bm, LINER, inhoud_d, oorsprong=(ax, 0, az))

# ---------- plekken voor de bekertjes (koelvries-wormen.glb) ----------
R_BEKER, H_BEKER = 0.0575, 0.0605
plekken = []
xs = [-0.180, -0.060, 0.060, 0.180]; zs = [ZPL[1] - 0.064, ZPL[1] - 0.064 - 0.121, ZPL[1] - 0.064 - 0.242]
for y, n in zip(PLATEAUS, STAPEL):
    for x in xs:
        for z in zs:
            jx, jz = random.uniform(-0.004, 0.004), random.uniform(-0.004, 0.004)
            for s in range(n):
                plekken.append({'p': [round(x + jx + random.uniform(-0.002, 0.002), 4), round(y + s * H_BEKER, 4), round(z + jz + random.uniform(-0.002, 0.002), 4)],
                                'draai': round(random.uniform(0, 2 * math.pi), 3)})
json.dump(plekken, open(BEKERS, 'w'))
print('bekers:', len(plekken))

# ---------- animaties: dicht -> 100 graden open in 1 s ----------
sc.render.fps = 24
for o, naam in ((deur_k, 'openen-koel'), (deur_v, 'openen-vries')):
    o.rotation_mode = 'XYZ'
    o.rotation_euler = (0, 0, 0); o.keyframe_insert('rotation_euler', frame=0)
    o.rotation_euler = (0, 0, math.radians(100)); o.keyframe_insert('rotation_euler', frame=24)
    o.animation_data.action.name = naam
sc.frame_start, sc.frame_end = 0, 24
sc.frame_set(0)

bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_animations=True,
                          export_animation_mode='ACTIONS', export_force_sampling=True, export_frame_range=False)
print('klaar', OUT)
