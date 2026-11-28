# blender -b -P tools/aas/madenbakje.py -- <dicht|open|made> <uit.glb>
# De ronde madendoos van Albatros ("Albatros Madendoos 1/2 Liter", EAN 8713218046303, art.nr. 341535) en maden.
# Bron: petsplace.nl/albatros-madendoos-rond-aasdozen-8713218046303-pps: inhoud 500 ml, kleur groen, secundaire kleur geel,
# plastic, en één productfoto (1500 x 1500, schuin van boven). Maten staan er niet bij (ook nergens anders gevonden), dus
# uit de foto gemeten en op de inhoud van 500 ml geschaald (0,105 mm per pixel; kijkhoek ~22 graden van boven, uit de ellips
# van het deksel):
#   geel bakje: bodem Ø 9,3 cm, schuin oplopend tot Ø 10,8 cm op 2,9 cm, dan een opstaande rand (Ø 12,1 cm) tot 5,8 cm;
#   groene dekselring: Ø 13,7 cm, rand 1,4 cm hoog, bovenop een verdiepte kom met in het midden een ronde opening (Ø 9,4 cm);
#   groen klepje: Ø 10,7 cm, ligt 4,5 mm boven de ring in de kom, met een greeplipje voor-rechts en achter-links een
#   scharnierlus (de band die klepje en ring verbindt); fijne luchtgaatjes in het klepje. Totale hoogte 6,45 cm.
#   Inhoud binnenin ~0,47 l (rekening houdend met de wand): klopt met 500 ml.
# Het klepje gaat open op de scharnierlus (de ring blijft op het bakje): zo staat het in "open".
# Maden: witte hengelsportmaden (larven van de bromvlieg), 18 mm lang, 4 mm dik: spitse kop met zwarte mondhaakjes,
# 12 ringen, dikste deel achterin, stompe achterkant met twee bruine ademvlekjes, donkere voedselvlek (made.png).
# Sketchfab had geen bruikbare made (alleen ongeriggede klodders of monsters) en geen madendoos, dus zelf gebouwd.
#   dicht : bakje + dekselring + klepje dicht.
#   open  : klepje open op het scharnier, bakje vol maden (vaste hoop van ~250 maden, één gedeelde mesh per vorm -> wordt
#           EXT_mesh_gpu_instancing met tools/aas/madenbakje-instancing.cjs), 4 woelende maden in de hoop en 8 maden die
#           uit de hoop kruipen: tegen de binnenwand op, ondersteboven onder de ring door naar de opening, door de opening
#           omhoog, over de ring, langs de buitenkant naar beneden en over de grond, en zich dan ingraven (onder y = 0: de
#           grond van het spel verbergt ze; daarna beginnen ze weer onder in de hoop). Clip "kruipen".
#   made  : één made met de kop naar +z, buik op y = 0, kruipt/kronkelt op de plaats (clip "kruipen", 2 s), zodat het spel hem
#           zelf kan verplaatsen.
# Elke bewegende made heeft een eigen skelet: losse botten langs het lijf (geen keten), per frame op het pad gezet met een
# peristaltische golf (ringen trekken samen = korter en dikker, van staart naar kop) en een zoekende kop.
# Texturen (tools/aas/, gemaakt met madenbakje-textuur.py): madenbakje-plastic.jpg (kleurloze korrel), madenbakje-deksel.jpg
# (kleurloos, met de luchtgaatjes), made.png. De kleuren staan hieronder als BAK_KLEUR en DEKSEL_KLEUR.
# Assen: spel-assen (x rechts, y omhoog, z naar voren) -> Blender (x, -z, y); de glTF-export maakt er weer Y-omhoog van.
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector, Matrix, Quaternion

# ---------- KLEUREN (sRGB 0-255) — hier aanpassen, of per bouw via de omgeving: MADENBAKJE_BAK="r,g,b" MADENBAKJE_DEKSEL="r,g,b" ----------
BAK_KLEUR = (230, 214, 70)       # bakje: geel PP (foto, belicht: (196,191,92) .. (230,220,95))
DEKSEL_KLEUR = (56, 138, 136)    # dekselring + klepje: zeegroen PP (foto, belicht: (88,155,162), schaduw (62,103,94))
def _kleur(env, std): v = os.environ.get(env); return tuple(int(x) for x in v.split(',')) if v else std
BAK_KLEUR, DEKSEL_KLEUR = _kleur('MADENBAKJE_BAK', BAK_KLEUR), _kleur('MADENBAKJE_DEKSEL', DEKSEL_KLEUR)
# De texturen madenbakje-plastic.jpg / madenbakje-deksel.jpg zijn kleurloos (wit met korrel / gaatjes); de kleur gaat als
# baseColorFactor (vermenigvuldigen) in het materiaal, zodat een andere kleur geen nieuwe textuur nodig heeft.
def lineair(c): return tuple(((v / 255) / 12.92) if v / 255 <= 0.04045 else (((v / 255) + 0.055) / 1.055) ** 2.4 for v in c)

ARGS = sys.argv[sys.argv.index('--') + 1:]
MODUS, OUT = ARGS[0], ARGS[1]
HIER = os.path.dirname(os.path.abspath(__file__))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for coll in (bpy.data.meshes, bpy.data.armatures, bpy.data.actions, bpy.data.materials, bpy.data.images):
    for d in list(coll): coll.remove(d)
sc = bpy.context.scene
rng = np.random.default_rng(11)

def P(x, y, z): return Vector((x, -z, y))
C4 = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))   # spel -> Blender
C4i = C4.inverted()
def naar_blender(Mg): return C4 @ Mg @ C4i

# ---------- materialen ----------
def mat(naam, kleur, rough=0.5, beeld=None):
    m = bpy.data.materials.new(naam); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*kleur, 1); b.inputs['Roughness'].default_value = rough
    if beeld:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(HIER, beeld))
        if kleur == (1, 1, 1): nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        else:                                  # textuur x kleur -> glTF baseColorTexture + baseColorFactor
            mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1.0
            nt.links.new(t.outputs['Color'], mx.inputs['A']); mx.inputs['B'].default_value = (*kleur, 1)
            nt.links.new(mx.outputs['Result'], b.inputs['Base Color'])
    m.use_backface_culling = True
    return m
PLASTIC = mat('bakje-pp', lineair(BAK_KLEUR), 0.38, 'madenbakje-plastic.jpg')
DEKSEL = mat('deksel-pp', lineair(DEKSEL_KLEUR), 0.45, 'madenbakje-deksel.jpg')
MADE = mat('made', (1, 1, 1), 0.36, 'made.png')
HOOP = mat('hoop', (0.46, 0.42, 0.32), 0.8)

def maak(naam, verts, faces, uvs, m, glad=True, scherp=None):
    """verts in spel-coördinaten; uvs per vertex."""
    me = bpy.data.meshes.new(naam)
    me.from_pydata([P(*v) for v in verts], [], [tuple(f) for f in faces])
    uvl = me.uv_layers.new(name='UVMap')
    for poly in me.polygons:
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index; uvl.data[li].uv = uvs[vi]
    me.materials.append(m)
    if glad: me.shade_smooth()
    if scherp: me.set_sharp_from_angle(angle=math.radians(scherp))
    o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o); return o

def normalen_naar_buiten(o):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()

# ---------- vormen ----------
NSEG = 72                         # segmenten rondom
def plan(d):
    """cirkel met straal d: lijst (x, z, omtrek-afstand), start voor (+z), naad dubbel voor de uv."""
    return [(d * math.sin(2 * math.pi * j / NSEG), d * math.cos(2 * math.pi * j / NSEG), d * 2 * math.pi * j / NSEG) for j in range(NSEG + 1)]

def afronden(pts, k=6, dicht=False):
    """pts = [(a, b, straal)]: hoeken afronden met een kwadratische bezier. dicht = gesloten lus."""
    n = len(pts); uit = [] if dicht else [np.array(pts[0][:2], float)]
    rng_i = range(n) if dicht else range(1, n - 1)
    for i in rng_i:
        p0, p1, p2 = (np.array(pts[(i + d) % n][:2], float) for d in (-1, 0, 1)); r = pts[i][2]
        if r <= 0: uit.append(p1); continue
        d1, d2 = p0 - p1, p2 - p1; l1, l2 = np.linalg.norm(d1), np.linalg.norm(d2); d1 /= l1; d2 /= l2
        hk = math.acos(max(-1, min(1, float(d1 @ d2)))); t = min(r / math.tan(hk / 2), 0.45 * l1, 0.45 * l2)
        a, b = p1 + d1 * t, p1 + d2 * t
        for j in range(k + 1): s = j / k; uit.append((1 - s) ** 2 * a + 2 * (1 - s) * s * p1 + s * s * b)
    if not dicht: uit.append(np.array(pts[-1][:2], float))
    return np.array(uit)

def draaiprofiel(naam, prof, m, uvf, y_begin=None, y_eind=None, dicht=False):
    """profiel (n, y) rond de as; begin/eind met een waaier naar het midden gesloten, of als gesloten lus (dicht)."""
    verts, uvs, faces, ringen = [], [], [], []
    sprof = np.r_[0, np.cumsum(np.linalg.norm(np.diff(prof, axis=0), axis=1))]
    for (n, y), sp in zip(prof, sprof):
        ring = []
        for (x, z, so) in plan(n):
            ring.append(len(verts)); verts.append((x, y, z)); uvs.append(uvf(x, y, z, so, sp))
        ringen.append(ring)
    paren = list(zip(ringen[:-1], ringen[1:])) + ([(ringen[-1], ringen[0])] if dicht else [])
    for a, b in paren:
        for j in range(len(a) - 1): faces.append((a[j], a[j + 1], b[j + 1], b[j]))
    if not dicht:
        for ring, y in ((ringen[0], y_begin), (ringen[-1], y_eind)):
            c = len(verts); verts.append((0, y, 0)); uvs.append(uvf(0, y, 0, 0, 0))
            for j in range(len(ring) - 1): faces.append((c, ring[j + 1], ring[j]))
    o = maak(naam, verts, faces, uvs, m, scherp=50); normalen_naar_buiten(o); return o

# profiel van het gele bakje (n = straal), van buiten-onder via de rand naar binnen-onder
R_BODEM, R_ONDER, H_STAP, R_RAND, H_RAND, WAND = 0.0467, 0.0540, 0.029, 0.0603, 0.0580, 0.0018
BAK = [(0.030, 0.0, 0), (R_BODEM, 0.0, 0.003), (R_ONDER, H_STAP, 0.0015), (R_RAND, H_STAP + 0.003, 0.001), (R_RAND, H_RAND, 0.0008),
       (R_RAND - WAND, H_RAND, 0.0008), (R_RAND - WAND, H_STAP + 0.0045, 0.001), (R_ONDER - WAND, H_STAP + 0.0015, 0.0015),
       (R_BODEM - WAND, 0.0020, 0.004), (0.030, 0.0020, 0)]
def bakje():
    prof = afronden(BAK, 5)
    return draaiprofiel('bakje', prof, PLASTIC, lambda x, y, z, so, sp: (so / 0.05, sp / 0.05), 0.0, 0.0020)

# dekselring (gesloten lus): binnenkant tegen de rand, onderkant, buitenrand, bovenring, kom, opening
R_DEK, H_DEK_ONDER, H_DEK, R_KOM, H_KOM, R_OPEN = 0.0685, 0.046, 0.0600, 0.0545, 0.0556, 0.0470
RING = [(R_OPEN, H_KOM - 0.0012, 0.0004), (0.0540, H_KOM - 0.0012, 0.001), (0.0556, H_RAND - 0.0002, 0.001),
        (R_RAND + 0.0003, H_RAND - 0.0002, 0.0004), (R_RAND + 0.0003, H_DEK_ONDER, 0.0004), (R_DEK, H_DEK_ONDER, 0.0008),
        (R_DEK, H_DEK, 0.003), (R_KOM + 0.0008, H_DEK, 0.0008), (R_KOM, H_KOM, 0.0008), (R_OPEN, H_KOM, 0.0004)]
def uv_top(x, y, z, so, sp): return (x / 0.14 + 0.5, z / 0.14 + 0.5)
def dekselring():
    return draaiprofiel('deksel', afronden(RING, 5, dicht=True), DEKSEL, uv_top, dicht=True)

# klepje: schijf met korte rok, greeplipje voor-rechts, scharnierlus achter-links
R_KLEP, H_KLEP = 0.0535, 0.0652
HOEK_LIP, HOEK_LUS = math.radians(55), math.radians(-140)   # vanaf +z (voor) naar +x (rechts)
def richting(a): return np.array([math.sin(a), 0, math.cos(a)])
def klepje():
    KP = [(0.0, H_KLEP, 0), (R_KLEP - 0.004, H_KLEP, 0), (R_KLEP - 0.0008, H_KLEP, 0.0008), (R_KLEP, H_KLEP - 0.0008, 0.0004),
          (R_KLEP, H_KOM + 0.0004, 0.0003), (R_KLEP - 0.0012, H_KOM + 0.0004, 0.0003), (R_KLEP - 0.0012, H_KLEP - 0.0014, 0.0005),
          (R_KLEP - 0.004, H_KLEP - 0.0014, 0), (0.0, H_KLEP - 0.0014, 0)]
    o = draaiprofiel('klepje', afronden(KP, 4), DEKSEL, uv_top, H_KLEP, H_KLEP - 0.0014)
    bm = bmesh.new(); bm.from_mesh(o.data); uv = bm.loops.layers.uv.active
    # greeplipje: dun rond plaatje, half onder het klepje uit
    c = richting(HOEK_LIP) * 0.0525; r = bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=0.0125, radius2=0.0125, depth=0.0013)['verts']
    for v in r: v.co = P(c[0] + v.co.x, H_KLEP - 0.0030 + v.co.z, c[2] - v.co.y)
    # scharnierlus: platte band in een boog van de klepjesrand naar de ring
    w = richting(HOEK_LUS); t = np.array([w[2], 0, -w[0]]); lus = []
    for i in range(13):
        a = math.pi * (1.1 - 1.2 * i / 12); m = 0.0588 + 0.0060 * math.cos(a); y = 0.0628 + 0.0062 * math.sin(a)
        lus.append((m, y, a))
    vs = []
    for (m, y, a) in lus:
        nrm = np.array([math.cos(a), math.sin(a)])
        ring = []
        for (dt, dn) in ((-0.0013, -0.0006), (0.0013, -0.0006), (0.0013, 0.0006), (-0.0013, 0.0006)):
            q = w * (m + nrm[0] * dn) + t * dt; ring.append(bm.verts.new(P(q[0], y + nrm[1] * dn, q[2])))
        vs.append(ring)
    for a, b in zip(vs[:-1], vs[1:]):
        for j in range(4): bm.faces.new((a[j], a[(j + 1) % 4], b[(j + 1) % 4], b[j]))
    bm.faces.new(vs[0][::-1]); bm.faces.new(vs[-1])
    for f in bm.faces:
        for l in f.loops:
            g = l.vert.co; l[uv].uv = (g.x / 0.14 + 0.5, -g.y / 0.14 + 0.5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free()
    for p in o.data.polygons: p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(50))
    return o

# ---------- de made ----------
ML, MR = 0.018, 0.0020           # lengte, grootste straal
FU = np.array([0, .012, .035, .07, .13, .22, .36, .52, .68, .80, .90, .955, .98, .993, 1.0])
FR = np.array([0, .16, .30, .43, .56, .69, .82, .92, .985, 1.0, .97, .90, .76, .50, 0])
BUIK = 0.82                       # buik iets plat
def straal(u):                    # u = 0 kop .. 1 staart
    f = np.interp(u, FU, FR); seg = np.asarray(u) ** 0.9 * 12
    return MR * f * (1 - 0.055 * np.abs(np.cos(np.pi * seg)) ** 10)

def made_geo(nr, per_ring, buig=0.0, y0=0.0, fijn=True):
    """made langs +z (kop op +z), midden op z = 0, rug +y. Geeft verts, faces, uvs, b (afstand tot de kop) per vertex."""
    extra = [.004, .012, .025, .97, .985, .993, .998] if fijn else [.012, .985]
    us = np.unique(np.r_[np.linspace(0, 1, 12 * per_ring + 1), extra])
    verts, uvs, bb, faces, ringen = [], [], [], [], []
    for u in us:
        r = float(straal(u)); z = ML / 2 - u * ML; x0 = buig * z * z
        if r < 1e-6:
            ringen.append([len(verts)] * (nr + 1)); verts.append((x0, y0, z + (0.0002 if u == 0 else -0.0001)))
            uvs.append((u, 0.5)); bb.append(u * ML); continue
        ring = []
        for j in range(nr + 1):
            a = 2 * math.pi * j / nr; y = r * math.cos(a); y = y * BUIK if y < 0 else y
            ring.append(len(verts)); verts.append((x0 + r * math.sin(a), y0 + y, z)); uvs.append((u, j / nr)); bb.append(u * ML)
        ringen.append(ring)
    for a, b in zip(ringen[:-1], ringen[1:]):
        for j in range(nr):
            q = [a[j], a[j + 1], b[j + 1], b[j]]; q2 = [v for i, v in enumerate(q) if v not in q[:i]]
            if len(q2) >= 3: faces.append(q2)
    return verts, faces, uvs, np.array(bb)

def made_vast(naam, nr, per_ring, buig):
    v, f, uv, _ = made_geo(nr, per_ring, buig, fijn=False)
    o = maak(naam, v, f, uv, MADE); normalen_naar_buiten(o); return o

# ---------- skelet + animatie ----------
def made_skelet(naam, nb, nr, per_ring, y0=0.0):
    """made met nb losse botten (allemaal kind van het skelet, geen keten). Rustpose: rechte made op (0, y0, 0) langs +z."""
    v, f, uv, bb = made_geo(nr, per_ring, 0.0, y0)
    o = maak(naam, v, f, uv, MADE); normalen_naar_buiten(o)
    ad = bpy.data.armatures.new(naam + '-skelet'); arm = bpy.data.objects.new('skelet_' + naam, ad); sc.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
    c = (np.arange(nb) + 0.5) * ML / nb; seg = ML / nb
    for i in range(nb):
        eb = ad.edit_bones.new(f'{naam}_{i}'); zc = ML / 2 - c[i]
        eb.head = P(0, y0, zc - seg * 0.4); eb.tail = P(0, y0, zc + seg * 0.4); eb.roll = 0
    bpy.ops.object.mode_set(mode='OBJECT')
    for i in range(nb): o.vertex_groups.new(name=f'{naam}_{i}')
    for vi, b in enumerate(bb):
        t = np.clip((b - c[0]) / seg, 0, nb - 1 - 1e-9); i = int(t); w = t - i
        o.vertex_groups[i].add([vi], 1 - w, 'REPLACE')
        if w > 1e-6: o.vertex_groups[i + 1].add([vi], w, 'REPLACE')
    o.parent = arm; md = o.modifiers.new('skelet', 'ARMATURE'); md.object = arm
    rust = [Matrix.Translation(Vector((0, y0, ML / 2 - c[i]))) for i in range(nb)]
    return arm, o, c, rust

def frame(p, T, N, sx, sr):
    """4x4 in spel-assen: kolommen zij, normaal, raaklijn (geschaald), positie p."""
    T = T / np.linalg.norm(T); s = np.cross(N, T); s /= np.linalg.norm(s); n = np.cross(T, s)
    M = Matrix.Identity(4)
    for r in range(3): M[r][0], M[r][1], M[r][2], M[r][3] = s[r] * sr, n[r] * sr, T[r] * sx, p[r]
    return M

def bak_animatie(arm, rust, frames_fn, nfr, schaal=True):
    """frames_fn(f) -> lijst van 4x4 (spel) per bot. Schrijft loc/rot/schaal-sleutels voor frame 0..nfr."""
    bones = arm.data.bones; nb = len(rust)
    MLb = [bones[i].matrix_local.copy() for i in range(nb)]; MLi = [m.inverted() for m in MLb]
    Rb = [naar_blender(r).inverted() for r in rust]
    data = [([], [], []) for _ in range(nb)]; vorig = [None] * nb
    for f in range(nfr + 1):
        Ws = frames_fn(f)
        for i in range(nb):
            basis = MLi[i] @ naar_blender(Ws[i]) @ Rb[i] @ MLb[i]
            l, q, s = basis.decompose()
            if vorig[i] is not None and vorig[i].dot(q) < 0: q = -q
            vorig[i] = q; data[i][0].append(l[:]); data[i][1].append(q[:]); data[i][2].append(s[:])
    act = bpy.data.actions.new(arm.name + '-kruipen'); ad = arm.animation_data_create(); ad.action = act
    fr = np.arange(nfr + 1, dtype=float)
    try:
        from bpy_extras import anim_utils
        slot = act.slots.new(id_type='OBJECT', name=arm.name); ad.action_slot = slot
        cb = anim_utils.action_ensure_channelbag_for_slot(act, slot); fcs = cb.fcurves
    except Exception as e:
        print('oude actie-api', e); fcs = act.fcurves
    for i in range(nb):
        bn = bones[i].name
        for pad, arr in (('location', data[i][0]), ('rotation_quaternion', data[i][1])) + ((('scale', data[i][2]),) if schaal else ()):
            arr = np.array(arr)
            for k in range(arr.shape[1]):
                fc = fcs.new(f'pose.bones["{bn}"].{pad}', index=k, group_name=bn)
                fc.keyframe_points.add(len(fr)); co = np.empty(2 * len(fr)); co[0::2] = fr; co[1::2] = arr[:, k]
                fc.keyframe_points.foreach_set('co', co)
                for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
                fc.update()
    # in een NLA-spoor "kruipen": de export voegt alle sporen met dezelfde naam samen tot één clip
    tr = ad.nla_tracks.new(); tr.name = 'kruipen'; st = tr.strips.new('kruipen', 0, act)
    try: st.action_slot = ad.action_slot
    except Exception: pass
    ad.action = None

# peristaltiek: verplaatsing langs het lijf, golf loopt van staart naar kop
def golf(b, fase, A=0.00055, lam=ML * 0.95):
    k = 2 * math.pi / lam; d = A * np.sin(fase + k * b); rek = 1 - A * k * np.cos(fase + k * b)
    return d, rek

def made_frames_vlak(c, t, T, oorsprong, kop_richting, opp_y, pers=1, zwaai=1, zwaai_a=0.0016, krul=0.0, krul_fase=0.0, til=0.0, golf_a=0.00055):
    """made op een (bijna) vlakke ondergrond, op de plaats: lijst 4x4 per bot. opp_y(x, z) = hoogte van de ondergrond."""
    nb = len(c); w = 2 * math.pi * t / T
    d, rek = golf(c, w * pers, A=golf_a)
    h = np.array(kop_richting, float); h /= np.linalg.norm(h); zij = np.array([h[2], 0, -h[0]])
    ps = []
    for i in range(nb):
        langs = ML / 2 - c[i] + d[i]; bk = c[i] / ML
        lat = zwaai_a * math.sin(w * zwaai - 2.2 * bk) * max(0, 1 - bk / 0.55) ** 2       # zoekende kop
        lat += 0.0009 * math.sin(w * zwaai + 1.0 - 4.0 * bk) * 0.6                        # lichte S-golf door het lijf
        lat += krul * ((bk - 0.5) / 0.5) ** 2 * math.sin(w + krul_fase)                    # C-krul (woelen)
        p = np.array(oorsprong, float) + h * langs + zij * lat
        r = float(straal(bk)); sr = 1 / math.sqrt(rek[i])
        lift = til * max(0.0, math.sin(w * zwaai * 0.5 + 0.7)) * max(0, 1 - bk / 0.4) ** 2
        p[1] = opp_y(p[0], p[2]) + r * BUIK * sr + lift
        ps.append((p, rek[i], sr))
    out = []
    for i in range(nb):
        a = ps[max(i - 1, 0)][0]; b = ps[min(i + 1, nb - 1)][0]; T_ = a - b
        out.append(frame(ps[i][0], T_, np.array([0, 1.0, 0]), ps[i][1], ps[i][2]))
    return out

def exporteer(anim):
    bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_animations=anim,
                              export_animation_mode='NLA_TRACKS', export_image_format='AUTO', export_skins=True,
                              export_optimize_animation_size=True, export_def_bones=False)

# =====================================================================
if MODUS == 'made':
    FPS, TL = 24, 2.0; NF = int(FPS * TL)
    sc.render.fps = FPS; sc.frame_start = 0; sc.frame_end = NF; sc.name = 'kruipen'
    arm, o, c, rust = made_skelet('made', 8, 14, 5)
    bak_animatie(arm, rust, lambda f: made_frames_vlak(c, f / FPS, TL, (0, 0, 0), (0, 0, 1), lambda x, z: 0.0,
                                                       pers=2, zwaai=1, til=0.0012), NF)
    exporteer(True)
    sys.exit(0)

bakje(); dekselring(); kl = klepje()
if MODUS == 'dicht':
    exporteer(False); sys.exit(0)

# ---------------- open: klepje open op het scharnier, maden erin en eruit ----------------
FPS, TL = 10, 16.0; NF = int(FPS * TL)
sc.render.fps = FPS; sc.frame_start = 0; sc.frame_end = NF; sc.name = 'kruipen'
# klepje draait om de scharnierlus (raaklijn aan de rand, achter-links) ~110 graden omhoog en naar buiten
w = richting(HOEK_LUS); as_ = Vector((w[2], 0, -w[0])); spil = Vector((*(w * 0.0588)[:1], 0.0628, (w * 0.0588)[2]))
Mg = Matrix.Translation(spil) @ Matrix.Rotation(math.radians(110), 4, as_) @ Matrix.Translation(-spil)
kl.matrix_world = naar_blender(Mg)

HN = R_RAND - WAND                                  # binnenstraal van de opstaande rand
HY0, HYD = 0.0435, 0.004                            # hoop: 4,35 cm aan de wand, 4,75 cm in het midden (opening op 5,45 cm)
def hoop_y(x, z):
    q = math.hypot(x, z) / HN; return HY0 + HYD * max(0.0, 1 - q * q)
def binnen(x, z, d): return math.hypot(x, z) <= d

# hoop-oppervlak (donker: de schaduw tussen de maden)
ring0 = plan(HN + 0.0004); verts, uvs, faces = [], [], []; ringen = []
for s in np.linspace(0, 1, 9):
    ring = []
    for (x, z, so) in ring0:
        ring.append(len(verts)); verts.append((x * s, hoop_y(x * s, z * s) - 0.0012, z * s)); uvs.append((x, z))
    ringen.append(ring)
for a, b in zip(ringen[:-1], ringen[1:]):
    for j in range(len(a) - 1): faces.append((a[j], a[j + 1], b[j + 1], b[j]))
hp = maak('hoop', verts, faces, uvs, HOOP)
bm = bmesh.new(); bm.from_mesh(hp.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-7); bm.to_mesh(hp.data); bm.free()

# vaste maden: 5 vormen (recht, licht gebogen, krom), elk één mesh die door veel nodes gedeeld wordt
vormen = [made_vast(f'made_vorm_{i}', 6, 1, b) for i, b in enumerate((0.0, 9.0, -9.0, 20.0, -24.0))]
for v in vormen: sc.collection.objects.unlink(v)
geplaatst = []
def plaats(n, laag, mind):
    k = 0; pogingen = 0
    while k < n and pogingen < 40000:
        pogingen += 1
        x, z = rng.uniform(-HN, HN, 2); a = rng.uniform(0, 2 * math.pi); h = np.array([math.sin(a), 0, math.cos(a)])
        e1, e2 = np.array([x, 0, z]) + h * ML / 2, np.array([x, 0, z]) - h * ML / 2
        if not (binnen(e1[0], e1[2], HN - 0.0012) and binnen(e2[0], e2[2], HN - 0.0012)): continue
        if any((x - gx) ** 2 + (z - gz) ** 2 < mind ** 2 for gx, gz, gl in geplaatst if gl == laag): continue
        geplaatst.append((x, z, laag)); k += 1
        y = hoop_y(x, z) + (0.0004 if laag == 0 else -0.0013)
        kant = rng.uniform(-0.25, 0.25); helling = rng.uniform(-0.2, 0.2)
        o = bpy.data.objects.new(f'made_hoop_{len(geplaatst):03d}', vormen[rng.integers(len(vormen))].data); sc.collection.objects.link(o)
        Mg = Matrix.Translation(Vector((x, y, z))) @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Rotation(helling, 4, 'X') @ Matrix.Rotation(kant, 4, 'Z')
        o.matrix_world = naar_blender(Mg)
plaats(100, 1, 0.0062)
plaats(150, 0, 0.0052)
print('hoop:', len(geplaatst), 'maden')

# woelende maden in de hoop (in het zicht door de opening)
WOEL = [(-0.018, 0.008, 0.6), (0.020, -0.014, 2.4), (0.004, 0.026, 4.0), (-0.024, -0.020, 1.2)]
for k, (x, z, a) in enumerate(WOEL):
    arm, o, c, rust = made_skelet(f'made_woel_{k + 1}', 5, 10, 3, y0=0.02)
    h = (math.sin(a), 0, math.cos(a)); per = int(rng.integers(12, 18)); zw = int(rng.integers(5, 9)); kf = rng.uniform(0, 6.28)
    bak_animatie(arm, rust, lambda f, x=x, z=z, h=h, per=per, zw=zw, kf=kf:
                 made_frames_vlak(c, f / FPS, TL, (x, 0, z), h, hoop_y, pers=per, zwaai=zw, krul=0.0022, krul_fase=kf, til=0.0015, golf_a=0.0), NF, schaal=False)

# ---------- kruipende maden: pad over het oppervlak ----------
def pad_profiel(G):
    """(n, y)-hoekpunten van het pad op het oppervlak, van diep in de hoop tot onder de grond."""
    pts = [(0.0, 0.020, 0), (0.024, hoop_y(0.024, 0) - 0.004, 0.004)]
    for n in np.linspace(0.034, HN - 0.003, 4): pts.append((n, hoop_y(n, 0) + 0.0002, 0))
    pts += [(HN, HY0, 0.003),                                     # voet van de binnenwand
            (HN, H_RAND - 0.0003, 0.0015),                        # omhoog tot onder de ring
            (0.0556, H_RAND - 0.0003, 0.0012), (0.0540, H_KOM - 0.0012, 0.0012),   # ondersteboven onder de ring door
            (R_OPEN, H_KOM - 0.0012, 0.0005), (R_OPEN, H_KOM, 0.0005),            # om de rand van de opening
            (R_KOM, H_KOM, 0.0010), (R_KOM + 0.0008, H_DEK, 0.0010),             # over de kom omhoog
            (R_DEK, H_DEK, 0.0030), (R_DEK, H_DEK_ONDER, 0.0008),                 # over de ring en langs de rand omlaag
            (R_RAND + 0.0003, H_DEK_ONDER, 0.0008),                              # ondersteboven onder de rand door
            (R_RAND, H_STAP + 0.003, 0.0012), (R_ONDER, H_STAP, 0.0015),           # langs het geel omlaag
            (R_BODEM + 0.0004, 0.0, 0.003), (R_BODEM + G, 0.0, 0.006), (R_BODEM + G + 0.020, -0.018, 0.004),
            (R_BODEM + G + 0.035, -0.032, 0)]
    return afronden(pts, 6)

class Pad:
    def __init__(self, w, G, drift):
        prof = pad_profiel(G); w = np.array(w, float); l = np.array([-w[2], 0, w[0]]); up = np.array([0, 1.0, 0])
        ps, ns = [], []
        for i, (n, y) in enumerate(prof):
            a, b = prof[max(i - 1, 0)], prof[min(i + 1, len(prof) - 1)]; t2 = np.array(b) - np.array(a); t2 /= np.linalg.norm(t2)
            nn = np.array([-t2[1], t2[0]])                         # links van de looprichting = van het oppervlak af
            u = drift * max(0.0, n - R_BODEM) ** 1.3 * 6 if y < 0.001 else 0.0
            ps.append(n * w + u * l + y * up); ns.append(nn[0] * w + nn[1] * up)
        ps = np.array(ps); ns = np.array(ns)
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ps, axis=0), axis=1))]; S = np.arange(0, s[-1], 0.0004)
        self.p = np.stack([np.interp(S, s, ps[:, k]) for k in range(3)], 1)
        nn = np.stack([np.interp(S, s, ns[:, k]) for k in range(3)], 1)
        self.n = nn / np.linalg.norm(nn, axis=1)[:, None]; self.s = S; self.lengte = S[-1]
        self.s_uit = S[np.argmax([pp[1] >= hoop_y(pp[0], pp[2]) - 0.0001 for pp in self.p])]
        ond = np.where((self.p[:, 1] < -0.004) & (S > S[-1] / 2))[0]; self.s_onder = S[ond[0]]
    def op(self, s):
        s = min(max(s, 0), self.lengte - 1e-6); i = int(s / 0.0004); i = min(i, len(self.s) - 2); t = (s - self.s[i]) / 0.0004
        p = self.p[i] * (1 - t) + self.p[i + 1] * t; n = self.n[i] * (1 - t) + self.n[i + 1] * t; return p, n / np.linalg.norm(n)

# richting (graden vanaf voor naar rechts), afstand over de grond, zijwaartse drift; niet langs het scharnier (-140) of lipje (55)
KRUIP = [(-20, 0.040, 0.6), (12, 0.028, -0.3), (32, 0.046, 0.5), (85, 0.036, -0.5), (118, 0.022, 0.4), (152, 0.040, 0.3),
         (-62, 0.030, -0.6), (-95, 0.018, -0.2)]
for k, (gr, G, drift) in enumerate(KRUIP):
    pad = Pad(richting(math.radians(gr)), G, drift * 0.01)
    arm, o, c, rust = made_skelet(f'made_kruip_{k + 1}', 6, 10, 3, y0=0.02)
    nb = len(c)
    s_a = max(pad.s_uit - 0.002, ML + 0.003)              # kop nog net onder de hoop
    s_b = pad.s_onder + ML + 0.004                       # staart net onder de grond
    fase = (k * 0.37 + rng.uniform(0, 0.05)) % 1.0
    per = int(rng.integers(13, 18)); zw = int(rng.integers(6, 11)); print(f'kruip {k + 1}: pad {pad.lengte * 100:.1f} cm, '
                                                                          f'{(s_b - s_a) / TL * 1000:.1f} mm/s')
    def fr(f, pad=pad, c=c, s_a=s_a, s_b=s_b, fase=fase, per=per, zw=zw):
        t = f / FPS; tau = (t / TL + fase) % 1.0; w = 2 * math.pi * t / TL
        sk = s_a + (s_b - s_a) * tau; d, rek = golf(c, w * per)
        ps, ns, info = [], [], []
        for i in range(nb):
            si = sk - c[i] + d[i]; p, n = pad.op(si); bk = c[i] / ML
            r = float(straal(bk)); sr = 1 / math.sqrt(rek[i])
            p = p + n * (r * BUIK * sr + 0.0001); ps.append(p); ns.append(n); info.append((rek[i], sr, bk))
        out = []
        for i in range(nb):
            a = ps[max(i - 1, 0)]; b = ps[min(i + 1, nb - 1)]; T_ = a - b; T_ /= np.linalg.norm(T_)
            zij = np.cross(ns[i], T_); zij /= np.linalg.norm(zij); bk = info[i][2]
            lat = 0.0012 * math.sin(w * zw - 2.2 * bk) * max(0, 1 - bk / 0.55) ** 2
            out.append((ps[i] + zij * lat, ns[i], info[i]))
        res = []
        for i in range(nb):
            a = out[max(i - 1, 0)][0]; b = out[min(i + 1, nb - 1)][0]
            res.append(frame(out[i][0], a - b, out[i][1], out[i][2][0], out[i][2][1]))
        return res
    bak_animatie(arm, rust, fr, NF)

exporteer(True)
