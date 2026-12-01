# "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b -P tools/karperboot/karperboot.py -- <uit.glb>
# (daarna tools/karperboot/bouw.sh: KTX2 + meshopt naar assets/boten/karperboot.glb en een lichte karperboot.tel.glb)
#
# De karperboot van Lot Experience (Le Temple-sur-Lot): de "Alu Shark", hun eigen ontwerp uit 2024 (lotexperience.com/en/the-carpboats/).
# Bronnen en foto's: tools/karperboot/bronnen.md en ref/lot-experience/ (lokaal). Wat de foto's laten zien:
#   aluminium romp met platte, rechte zijwanden en een V-bodem ("strong V-shaped hull"), een stompe boeg die schuin oploopt,
#   een grijze tent (dekzeil op een aluminium frame) over de voorste helft met een lager voorstuk waarop een zonnepaneel ligt,
#   een open achterdek met zwarte rubber matten en twee aluminium luiken, twee zwemplateaus achter de spiegel met zwarte
#   antislipstroken, en daartussen een grijze Yamaha-buitenboordmotor met helmstok (op de kap van één foto staat een "6").
#   In de tent: twee bedden in de lengte (ook de zitplek) en een keukenblok van traanplaat.
# Maten: breedte 2,54 m en stahoogte van de tent 1,95 m komen van de site. De site noemt "7 m lang"; gemeten op de drone-foto
#   recht van boven (breedte 2,54 m = 157 px) is de romp 5,4 m en de plateaus 0,85 m (samen ± 6,3 m), en op de trailerfoto
#   (VW Amarok 5,25 m ernaast) ± 5,1-5,5 m romp. Gekozen: romp 5,50 m + plateaus 0,85 m = 6,35 m over alles. Zie bronnen.md.
# Assen: spel-assen (x = links/rechts, y omhoog, z = naar de boeg) -> Blender (x, -z, y); de glTF-export maakt er weer Y-omhoog van.
# Oorsprong: midden (x, z) van het hele model, y = 0 = onderkant van de romp (kiel). De motorpoot steekt daar ± 0,1 m onder.
# Knopen: romp, dek, luiken, zwemplateaus, tent, zonnepaneel, bedden (de zitplek in de tent), keuken, bolders,
#   motor (oorsprong = draaipunt van de klem op de spiegel), botsing (onzichtbaar, R5/R15), waterlijn (leeg punt: de waterlijn).
import bpy, bmesh, sys, os, math
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1]
HIER = os.path.dirname(os.path.abspath(__file__)); DL = os.path.join(HIER, 'dl')
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.curves):
    for d in list(coll): coll.remove(d)

def P(x, y, z): return Vector((x, -z, y))                # spel -> Blender
def lerp(a, b, t): return a + (b - a) * t
def clamp(x, a, b): return max(a, min(b, x))
def smooth(a, b, x): t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---------------- materialen (ambientCG, CC0) ----------------
TEGEL = {}
def img(rel, kleur=True):
    im = bpy.data.images.load(os.path.join(DL, rel)); im.colorspace_settings.name = 'sRGB' if kleur else 'Non-Color'; return im
def mat(naam, kleur=(1, 1, 1), rough=0.5, metal=0.0, set_=None, nsterk=0.6, tegel=1.0, dubbel=False, kleurbeeld=None, ruw=1.0):
    m = bpy.data.materials.new(naam); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*kleur, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if set_:
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = img(f'../tex/{kleurbeeld}') if kleurbeeld else img(f'{set_}/{set_}_1K-JPG_Color.jpg')   # tex/: op kleur gebracht (tex.py)
        nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if ruw:
            r = nt.nodes.new('ShaderNodeTexImage'); r.image = img(f'{set_}/{set_}_1K-JPG_Roughness.jpg', False); nt.links.new(r.outputs['Color'], b.inputs['Roughness'])
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = img(f'{set_}/{set_}_1K-JPG_NormalGL.jpg', False)
        nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = nsterk
        nt.links.new(n.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    m.use_backface_culling = not dubbel
    TEGEL[naam] = tegel
    return m
def srgb(h): return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (1, 3, 5))

ALU = mat('aluminium', metal=0.55, rough=0.45, set_='Metal011', nsterk=0.12, tegel=1.6, kleurbeeld='alu.jpg', ruw=0)
ALU_DONKER = mat('aluminium-mat', metal=0.5, rough=0.5, set_='Metal011', nsterk=0.12, tegel=1.2, kleurbeeld='alu-mat.jpg', ruw=0)
TRAAN = mat('traanplaat', metal=0.6, set_='DiamondPlate008A', nsterk=0.8, tegel=0.5)
RUBBER = mat('rubbermat', set_='Rubber004', nsterk=0.7, tegel=0.6)
DOEK = mat('tentdoek', set_='Fabric030', nsterk=0.5, tegel=0.8, dubbel=True, kleurbeeld='tentdoek.jpg')
KUSSEN = mat('kussen', set_='Fabric030', nsterk=0.6, tegel=0.5, kleurbeeld='kussen.jpg')
ZON = mat('zonnepaneel', set_='SolarPanel003', nsterk=0.5, tegel=1.0, metal=0.2)
RAAM = mat('raam', kleur=srgb('#4a5159'), rough=0.1, dubbel=True)   # getint doorzichtig pvc
ZWART = mat('antislip', kleur=srgb('#151515'), rough=0.9)
KAP = mat('motorkap', kleur=srgb('#7f868f'), rough=0.35, metal=0.35)
POOT = mat('motorpoot', kleur=srgb('#6f757c'), rough=0.45, metal=0.4)
SCHROEF = mat('schroef', kleur=srgb('#9aa0a6'), rough=0.3, metal=1.0)
ONZ = mat('onzichtbaar', kleur=(1, 0, 1), rough=1.0)

# ---------------- hulpjes ----------------
def maak(naam, bm, materiaal, tri_uv=True, scherp=32):
    me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free()
    me.materials.append(materiaal)
    ob = bpy.data.objects.new(naam, me); bpy.context.scene.collection.objects.link(ob)
    if tri_uv: uv_tri(ob, TEGEL.get(materiaal.name, 1.0))
    if scherp:
        for p in me.polygons: p.use_smooth = True
        try: me.set_sharp_from_angle(angle=math.radians(scherp))
        except Exception: pass
    return ob

def uv_tri(ob, tegel):
    """UV per vlak uit de wereldcoördinaten langs de dominante as (1 tegel = `tegel` m): naadloos tegelen van echte texturen."""
    me = ob.data
    if not me.uv_layers: me.uv_layers.new(name='UV')
    uv = me.uv_layers.active.data
    for p in me.polygons:
        n = p.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        for li in p.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            if ax == 0: u, w = v.y, v.z
            elif ax == 1: u, w = v.x, v.z
            else: u, w = v.x, v.y
            uv[li].uv = (u / tegel, w / tegel)

def bm_doos(x0, x1, y0, y1, z0, z1):
    bm = bmesh.new()
    vs = [bm.verts.new(P(x, y, z)) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    bmesh.ops.convex_hull(bm, input=vs); return bm

def doos(naam, materiaal, x0, x1, y0, y1, z0, z1, rond=0.01, seg=2):
    ob = maak(naam, bm_doos(x0, x1, y0, y1, z0, z1), materiaal, tri_uv=False, scherp=0)
    if rond > 0:
        md = ob.modifiers.new('rond', 'BEVEL'); md.width = rond; md.segments = seg; md.limit_method = 'ANGLE'
        apply(ob)
    uv_tri(ob, TEGEL.get(materiaal.name, 1.0))
    for p in ob.data.polygons: p.use_smooth = True
    try: ob.data.set_sharp_from_angle(angle=math.radians(40))
    except Exception: pass
    return ob

def apply(ob, scherp=None):
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects: o.select_set(False)
    ob.select_set(True)
    for md in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
    if scherp:
        for p in ob.data.polygons: p.use_smooth = True
        try: ob.data.set_sharp_from_angle(angle=math.radians(scherp))
        except Exception: pass

def cilinder(naam, materiaal, a, b, r, n=12, dop=True, r2=None):
    """Cilinder (of kegel met r2) van punt a naar punt b (spel-assen)."""
    A, B = P(*a), P(*b); d = (B - A); L = d.length
    bm = bmesh.new()
    res = bmesh.ops.create_cone(bm, cap_ends=dop, cap_tris=False, segments=n, radius1=r, radius2=(r if r2 is None else r2), depth=L)
    rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=rot, verts=bm.verts); bmesh.ops.translate(bm, vec=(A + B) / 2, verts=bm.verts)
    return maak(naam, bm, materiaal, scherp=50)

def samen(naam, obs):
    obs = [o for o in obs if o]
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active; ob.name = naam; ob.data.name = naam
    return ob

# ---------------- romp ----------------
LH, HB0 = 5.50, 1.27          # romplengte, halve breedte (2,54 m)
S_TENT_ACHTER, S_TENT_VOOR = 0.52, 0.985
Y_DEK = 0.40                  # vloer achterdek en tent (boven de kiel)
Y_SPIEGEL = 0.52              # bovenkant lage spiegel achter
WATERLIJN = 0.20

def Z(s): return s * LH
def H(s): return 0.88 + 0.07 * s * s                                  # boord
def K(s): return 0.0 if s < 0.78 else 0.52 * ((s - 0.78) / 0.22) ** 1.6   # kiel loopt op naar de boeg
def C(s): return 0.20 + 0.85 * K(s)                                   # knik (kim) bodem/zijwand
def hb(s): return HB0 if s < 0.80 else HB0 - 0.20 * ((s - 0.80) / 0.20) ** 2.2
def hc(s): return hb(s) - 0.06

NB, NZ = 4, 4
def profiel(s):
    """Punten van bakboord-boord via de kiel naar stuurboord-boord (x, y)."""
    k, c, h, b, bc = K(s), C(s), H(s), hb(s), hc(s)
    half = []
    for i in range(NB + 1):       # kiel -> kim (licht bol)
        t = i / NB; half.append((bc * t, lerp(k, c, t) - 0.02 * math.sin(math.pi * t)))
    for i in range(1, NZ + 1):    # kim -> boord
        t = i / NZ; half.append((lerp(bc, b, t), lerp(c, h, t)))
    links = [(-x, y) for (x, y) in reversed(half[1:])]
    return links + half

SS = sorted(set([i / 20 for i in range(21)] + [0.74, 0.78, 0.82, 0.86, 0.9, 0.93, 0.96, 0.98, 0.99]))
bm = bmesh.new(); rij = []
for s in SS:
    rij.append([bm.verts.new(P(x, y, Z(s))) for (x, y) in profiel(s)])
for a, b in zip(rij, rij[1:]):
    for i in range(len(a) - 1): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
# boeg dicht (stompe boeg)
bm.faces.new(list(reversed(rij[-1])))
# lage spiegel achter: profiel tot Y_SPIEGEL
pr = profiel(0.0); sp = [v for v, (x, y) in zip(rij[0], pr) if y <= Y_SPIEGEL]
xs = HB0 - 0.06 + 0.06 * (Y_SPIEGEL - C(0)) / (H(0) - C(0))
l_top = bm.verts.new(P(-xs, Y_SPIEGEL, 0)); r_top = bm.verts.new(P(xs, Y_SPIEGEL, 0))
bm.faces.new([l_top] + sp + [r_top])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
rompvel = maak('rompvel', bm, ALU, scherp=28)
md = rompvel.modifiers.new('dik', 'SOLIDIFY'); md.thickness = 0.006; md.offset = -1; apply(rompvel, scherp=28); uv_tri(rompvel, TEGEL['aluminium'])

delen = [rompvel]
# boordkap achter (rand bovenop de zijwand, achterdek)
for kant in (-1, 1):
    bm = bmesh.new(); r1, r2 = [], []
    for s in [i / 20 for i in range(0, 11)] + [S_TENT_ACHTER]:
        r1.append(bm.verts.new(P(kant * (hb(s) + 0.01), H(s) + 0.012, Z(s))))
        r2.append(bm.verts.new(P(kant * (hb(s) - 0.07), H(s) + 0.012, Z(s))))
    for i in range(len(r1) - 1): bm.faces.new((r1[i], r1[i + 1], r2[i + 1], r2[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        if f.normal.z < 0: f.normal_flip()
    ob = maak('boordkap', bm, ALU); m2 = ob.modifiers.new('dik', 'SOLIDIFY'); m2.thickness = 0.012; apply(ob, scherp=30); uv_tri(ob, TEGEL['aluminium']); delen.append(ob)
# gangboorden langs de tent en voordek
W_TENT = 0.95
def dekplaat(punten_fn, ss):
    bm = bmesh.new(); r1, r2 = [], []
    for s in ss:
        a, b = punten_fn(s); r1.append(bm.verts.new(a)); r2.append(bm.verts.new(b))
    for i in range(len(r1) - 1): bm.faces.new((r1[i], r1[i + 1], r2[i + 1], r2[i]))
    for f in bm.faces:
        if f.normal.z < 0: f.normal_flip()
    ob = maak('dekplaat', bm, ALU_DONKER); m2 = ob.modifiers.new('dik', 'SOLIDIFY'); m2.thickness = 0.01; apply(ob, scherp=30); uv_tri(ob, TEGEL['aluminium-mat']); return ob
ss_tent = [s for s in SS if S_TENT_ACHTER <= s <= 1.0]
if ss_tent[0] > S_TENT_ACHTER: ss_tent = [S_TENT_ACHTER] + ss_tent
for kant in (-1, 1):
    delen.append(dekplaat(lambda s, k=kant: (P(k * (hb(s) + 0.005), H(s) + 0.012, Z(s)), P(k * min(W_TENT, hb(s) - 0.02), H(s) + 0.012, Z(s))), ss_tent))
# voordek: van de voorkant van de tent tot de boeg, over de hele breedte
ss_voor = [S_TENT_VOOR] + [s for s in SS if s > S_TENT_VOOR]
delen.append(dekplaat(lambda s: (P(-(hb(s) + 0.005), H(s) + 0.012, Z(s)), P(hb(s) + 0.005, H(s) + 0.012, Z(s))), ss_voor))
# achterwand van het gangboord (verticaal stukje van gangboord naar dek, achterkant tent) en binnenwand achterdek
for kant in (-1, 1):
    delen.append(doos('schot', ALU, *sorted((kant * W_TENT, kant * (HB0 - 0.01))), Y_DEK, H(S_TENT_ACHTER) + 0.012, Z(S_TENT_ACHTER) - 0.01, Z(S_TENT_ACHTER) + 0.005, rond=0.004))
# handgrepen/sleuven in het gangboord (donkere rechthoeken, zie de drone-foto's)
for kant in (-1, 1):
    for s0 in (0.12, 0.22, 0.32, 0.42, 0.55, 0.65, 0.75):
        delen.append(doos('sleuf', ZWART, *sorted((kant * (HB0 + 0.001), kant * (HB0 - 0.004))), H(s0) - 0.11, H(s0) - 0.05, Z(s0), Z(s0) + 0.36, rond=0.003, seg=1))
romp = samen('romp', delen)

# dek (rubber matten) over achterdek en tentvloer
def dekbreedte(y): return HB0 - 0.06 + 0.06 * (y - C(0)) / (H(0) - C(0)) - 0.012
dek = doos('dek', RUBBER, -dekbreedte(Y_DEK), dekbreedte(Y_DEK), Y_DEK - 0.03, Y_DEK, 0.012, Z(0.78), rond=0.003, seg=1)
# luiken (aluminium platen op het dek)
luiken = samen('luiken', [doos('luik', ALU_DONKER, -0.43, 0.43, Y_DEK, Y_DEK + 0.012, Z(0.41) - 0.24, Z(0.41) + 0.24, rond=0.004),
                          doos('luik', ALU_DONKER, -0.45, 0.45, Y_DEK, Y_DEK + 0.012, Z(0.05) - 0.27, Z(0.05) + 0.27, rond=0.004),
                          doos('greep', ZWART, -0.08, 0.08, Y_DEK + 0.012, Y_DEK + 0.02, Z(0.41) + 0.12, Z(0.41) + 0.15, rond=0.002, seg=1),
                          doos('greep', ZWART, -0.08, 0.08, Y_DEK + 0.012, Y_DEK + 0.02, Z(0.05) + 0.14, Z(0.05) + 0.17, rond=0.002, seg=1)])

# zwemplateaus achter de spiegel
pl = []
for kant in (-1, 1):
    x0, x1 = sorted((kant * 0.33, kant * 1.16))
    pl.append(doos('plateau', ALU_DONKER, x0, x1, Y_DEK - 0.05, Y_DEK, -0.85, 0.0, rond=0.012))
    for dx in (-0.17, 0.17):
        xm = (x0 + x1) / 2 + dx
        pl.append(doos('antislip', ZWART, xm - 0.035, xm + 0.035, Y_DEK, Y_DEK + 0.004, -0.72, -0.12, rond=0.002, seg=1))
    pl.append(doos('steun', ALU, (x0 + x1) / 2 - 0.02, (x0 + x1) / 2 + 0.02, Y_DEK - 0.25, Y_DEK - 0.05, -0.35, 0.0, rond=0.004))
zwemplateaus = samen('zwemplateaus', pl)

# ---------------- tent ----------------
R_HOEK = 0.24
def tenthoogte(s):                     # dak: hoog achter (stahoogte 1,95 m boven de vloer), lager voorstuk met zonnepaneel
    return lerp(Y_DEK + 1.95 + 0.03, 1.62, smooth(0.78, 0.87, s)) - 0.05 * smooth(0.95, S_TENT_VOOR, s)
def tentbreedte(s): return W_TENT - 0.07 * smooth(0.86, S_TENT_VOOR, s)
def ring(s, n_boog=5):
    w, h, yb, r = tentbreedte(s), tenthoogte(s), H(s) + 0.02, R_HOEK
    pts = [(w, yb)]
    for i in range(n_boog + 1):
        a = (math.pi / 2) * i / n_boog; pts.append((w - r + r * math.cos(a), h - r + r * math.sin(a)))
    for i in range(n_boog + 1):
        a = math.pi / 2 + (math.pi / 2) * i / n_boog; pts.append((-w + r + r * math.cos(a), h - r + r * math.sin(a)))
    pts.append((-w, yb)); return pts
TS = [S_TENT_ACHTER + (S_TENT_VOOR - S_TENT_ACHTER) * i / 24 for i in range(25)]
bm = bmesh.new(); rr = []
for s in TS: rr.append([bm.verts.new(P(x, y, Z(s))) for (x, y) in ring(s)])
for a, b in zip(rr, rr[1:]):
    for i in range(len(a) - 1): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
bm.faces.new(rr[-1])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
doek = maak('tentdoek', bm, DOEK, scherp=50)
# frame achter (aluminium boog), opgerold achterzeil, ramen
frame = []
rp = ring(S_TENT_ACHTER, 6); zA = Z(S_TENT_ACHTER) - 0.02
for (x0, y0), (x1, y1) in zip(rp, rp[1:]):
    frame.append(cilinder('boog', ALU, (x0 * 0.995, y0, zA), (x1 * 0.995, y1, zA), 0.022, n=8))
frame.append(cilinder('rol', DOEK, (-tentbreedte(S_TENT_ACHTER) + 0.1, tenthoogte(S_TENT_ACHTER) - 0.09, zA - 0.04), (tentbreedte(S_TENT_ACHTER) - 0.1, tenthoogte(S_TENT_ACHTER) - 0.09, zA - 0.04), 0.065, n=12))
for kant in (-1, 1):   # zijramen in het hoge deel en in het schuine voorstuk
    for (sa, sb, ya, yb_) in ((0.66, 0.76, 1.55, 2.02),):
        bm = bmesh.new(); vs = []
        for (s, y) in ((sa, ya), (sb, ya), (sb, min(yb_, tenthoogte(sb) - 0.18)), (sa, min(yb_, tenthoogte(sa) - 0.18))):
            vs.append(bm.verts.new(P(kant * (tentbreedte(s) + 0.004), y, Z(s))))
        f = bm.faces.new(vs if kant > 0 else list(reversed(vs)))
        frame.append(maak('raam', bm, RAAM, tri_uv=False))
# voorraam (schuin stuk vooraan in de tent, zoals op de trailerfoto)
bm = bmesh.new(); vs = []
for (x, s) in ((-0.65, 0.79), (0.65, 0.79), (0.6, 0.855), (-0.6, 0.855)):
    vs.append(bm.verts.new(P(x, tenthoogte(s) + 0.006, Z(s))))
bm.faces.new(vs); frame.append(maak('raam', bm, RAAM, tri_uv=False))
for o in frame:
    if o.data.materials[0] == RAAM: o.data.materials[0] = RAAM
tent = samen('tent', [doek] + frame)
for p in tent.data.polygons:
    pass
zon = doos('zonnepaneel', ZON, -0.50, 0.50, tenthoogte(0.93) + 0.005, tenthoogte(0.93) + 0.035, Z(0.893), Z(0.973), rond=0.006, seg=1)
# zonnepaneel: één heel paneel op de UV (geen tegel)
me = zon.data
for p in me.polygons:
    for li in p.loop_indices:
        v = me.vertices[me.loops[li].vertex_index].co
        me.uv_layers.active.data[li].uv = ((v.x + 0.5) / 1.0, (-v.y - Z(0.893)) / (Z(0.973) - Z(0.893)))

# ---------------- in de tent: bedden (de zitplek) en keuken ----------------
bd = []
for kant in (-1, 1):
    x0, x1 = sorted((kant * 0.13, kant * 0.84))
    bd.append(doos('bedkast', ALU_DONKER, x0, x1, Y_DEK, Y_DEK + 0.30, Z(0.625), Z(0.975), rond=0.008))
    bd.append(doos('matras', KUSSEN, x0 + 0.01, x1 - 0.01, Y_DEK + 0.30, Y_DEK + 0.45, Z(0.627), Z(0.972), rond=0.04, seg=3))
    bd.append(doos('kussen', KUSSEN, x0 + 0.06, x1 - 0.06, Y_DEK + 0.45, Y_DEK + 0.56, Z(0.635), Z(0.635) + 0.38, rond=0.045, seg=3))
bedden = samen('bedden', bd)
keuken = samen('keuken', [doos('keukenblok', TRAAN, -0.84, -0.24, Y_DEK, Y_DEK + 0.92, Z(0.535), Z(0.615), rond=0.008),
                          doos('snijplank', ALU_DONKER, -0.82, -0.26, Y_DEK + 0.92, Y_DEK + 0.94, Z(0.537), Z(0.613), rond=0.004)])

# ---------------- bolders ----------------
bo = []
def bolder(x, y, z, langs=True):
    bo.append(doos('boldervoet', ALU, x - 0.03, x + 0.03, y, y + 0.04, z - 0.03, z + 0.03, rond=0.006))
    a = (x, y + 0.055, z - 0.09) if langs else (x - 0.09, y + 0.055, z)
    b = (x, y + 0.055, z + 0.09) if langs else (x + 0.09, y + 0.055, z)
    bo.append(cilinder('bolderhoorn', ALU, a, b, 0.016, n=8))
for kant in (-1, 1): bolder(kant * (HB0 - 0.03), H(0.03) + 0.024, Z(0.03))
bolder(0.0, H(0.995) + 0.022, Z(0.993) - 0.06, langs=False)
bolders = samen('bolders', bo)

# ---------------- motor (grijze Yamaha met helmstok, ± 6 pk) ----------------
MZ = -0.04          # klem op de spiegel
mo = []
def rondevorm(naam, materiaal, c, maat, sub=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(maat[0], maat[2], maat[1]), verts=bm.verts); bmesh.ops.translate(bm, vec=P(*c), verts=bm.verts)
    ob = maak(naam, bm, materiaal, tri_uv=False, scherp=0)
    m = ob.modifiers.new('sub', 'SUBSURF'); m.levels = sub; m.render_levels = sub; apply(ob)
    for p in ob.data.polygons: p.use_smooth = True
    uv_tri(ob, 1.0); return ob
mo.append(doos('klem', POOT, -0.08, 0.08, Y_SPIEGEL - 0.12, Y_SPIEGEL + 0.05, MZ - 0.06, 0.05, rond=0.015))
mo.append(doos('kap', KAP, -0.155, 0.155, 0.80, 1.08, MZ - 0.50, MZ - 0.06, rond=0.085, seg=4))
mo.append(doos('kapnaad', ZWART, -0.137, 0.137, 0.796, 0.808, MZ - 0.455, MZ - 0.085, rond=0.004, seg=1))
mo.append(doos('onderkap', POOT, -0.135, 0.135, 0.66, 0.80, MZ - 0.46, MZ - 0.08, rond=0.05, seg=3))
mo.append(doos('poot', POOT, -0.05, 0.05, 0.02, 0.67, MZ - 0.34, MZ - 0.14, rond=0.04, seg=3))
mo.append(doos('anti-cavitatieplaat', POOT, -0.11, 0.11, 0.0, 0.012, MZ - 0.42, MZ - 0.10, rond=0.005))
mo.append(cilinder('staartstuk', POOT, (0, -0.07, MZ - 0.10), (0, -0.07, MZ - 0.42), 0.045, n=12))
mo.append(cilinder('neus', POOT, (0, -0.07, MZ - 0.10), (0, -0.07, MZ - 0.04), 0.045, n=12, r2=0.012))
mo.append(doos('vin', POOT, -0.008, 0.008, -0.16, -0.07, MZ - 0.34, MZ - 0.16, rond=0.004))
# schroef: naaf + drie bladen
za = MZ - 0.43
mo.append(cilinder('naaf', SCHROEF, (0, -0.07, za + 0.01), (0, -0.07, za - 0.08), 0.03, n=10, r2=0.02))
for i in range(3):
    a = 2 * math.pi * i / 3; bm = bmesh.new()
    c = Vector((0, -0.07, za - 0.03)); d = Vector((math.cos(a), math.sin(a), 0))
    q = Vector((-math.sin(a), math.cos(a), 0))
    pts = [c + d * 0.03 + q * 0.03 + Vector((0, 0, 0.012)), c + d * 0.10 + q * 0.04 + Vector((0, 0, 0.0)), c + d * 0.10 - q * 0.03 + Vector((0, 0, -0.02)), c + d * 0.03 - q * 0.025 + Vector((0, 0, -0.015))]
    vs = [bm.verts.new(P(p.x, p.y, p.z)) for p in pts]; bm.faces.new(vs)
    ob = maak('blad', bm, SCHROEF, tri_uv=False); m = ob.modifiers.new('dik', 'SOLIDIFY'); m.thickness = 0.006; apply(ob); uv_tri(ob, 1.0); mo.append(ob)
# helmstok naar voren (de boot in), met handvat
mo.append(cilinder('helmstok', POOT, (0.0, 0.74, MZ - 0.10), (0.03, 0.80, MZ + 0.36), 0.022, n=10))
mo.append(cilinder('handvat', ZWART, (0.03, 0.80, MZ + 0.36), (0.035, 0.82, MZ + 0.52), 0.026, n=10))
motor = samen('motor', mo)

# ---------------- botsvorm (onzichtbaar) en waterlijn ----------------
botsing = doos('botsing', ONZ, -HB0, HB0, 0.0, H(1.0), -0.85, LH, rond=0)

# ---------------- centreren: midden (x, z) van het hele model, kiel op y = 0 ----------------
zichtbaar = [romp, dek, luiken, zwemplateaus, tent, zon, bedden, keuken, bolders, motor]
mn = Vector((1e9,) * 3); mx = Vector((-1e9,) * 3)
for o in zichtbaar:
    for v in o.data.vertices: mn = Vector(map(min, mn, v.co)); mx = Vector(map(max, mx, v.co))
mid = Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, 0.0))   # Blender x, y (= -z spel); kiel staat al op hoogte 0
for o in zichtbaar + [botsing]:
    o.data.transform(__import__('mathutils').Matrix.Translation(-mid))
# motor: oorsprong op het draaipunt van de klem
piv = P(0, Y_SPIEGEL, MZ) - mid
motor.data.transform(__import__('mathutils').Matrix.Translation(-piv)); motor.location = piv
wl = bpy.data.objects.new('waterlijn', None); bpy.context.scene.collection.objects.link(wl); wl.location = (0, 0, WATERLIJN)

# maten in de uitvoer
mn = Vector((1e9,) * 3); mx = Vector((-1e9,) * 3)
for o in zichtbaar:
    for v in o.data.vertices:
        w = o.matrix_world @ v.co; mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
print(f"MAAT lengte {mx.y - mn.y:.3f} breedte {mx.x - mn.x:.3f} hoogte {mx.z - mn.z:.3f} (laagste punt {mn.z:.3f}: motorpoot)")
tri = 0
for o in bpy.context.scene.objects:
    if o.type == 'MESH': tri += sum(len(p.vertices) - 2 for p in o.data.polygons)
print('KLAAR driehoeken', tri)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_extras=True, export_image_format='JPEG')
