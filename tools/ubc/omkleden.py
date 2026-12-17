# blender -b --factory-startup -P tools/ubc/omkleden.py -- <werk.glb> <uit.glb> '<json>'
# Andere kleren voor een bestaande Cock (Paul 1-12): het model gaat heel door Blender en alleen de kleren veranderen. Het lijf, het hoofd,
# het haar, het skelet en de gewichten blijven zoals ze waren (tools/ubc/omkleden.mjs pakt het model uit en weer in; zie daar waarom
# niet opnieuw bouwen met bouw.py). json = de regel "omkleden" van de persoon in tools/ubc/mensen.json:
#   kleur:   {"shirt": "#..", "broek": "#.."}            andere kleur van de bestaande kleren
#   lang:    {"enkel": z, "boord": "#..", "hoog": m}     de korte broek wordt een lange (joggingbroek) met een boord om de enkel
#   vest:    {"kleur", "rand", "boord", "open", "koord"}  een vest met rits en capuchon, open gedragen: het shirt blijft in het midden zichtbaar,
#                                                       lange mouwen met boord, een opgerolde capuchon in de nek en twee trekkoorden
#   prints:  [{"stof": "shirt"|"broek", "beeld": pad, "kant": "voor"|"achter", "vak": [x0, x1, z0, z1]}]
#            een plaatje plat op de voor- of achterkant van die stof (rusthouding, meter, Blender-assen); de rest van die stof wijst naar
#            de hoek van het plaatje (daar moet de stofkleur staan). Zo is er geen naad tussen print en stof.
#   schoenen: {"model": pad, "lengte": m}                 andere schoenen (één linkerschoen, neus naar -y), op de plek van de sneakers,
#                                                       aan de voet- en teenbotten zoals de sneakers
#   sneaker: "#.."                                        de sneakers houden, in deze kleur (vermenigvuldigd met hun textuur)
import bpy, bmesh, sys, os, json, math
import numpy as np
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; IN, OUT, C = a[0], a[1], json.loads(a[2])
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
bpy.ops.import_scene.gltf(filepath=IN)
A = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); NAAM = A.name
lijf = next(o for o in bpy.data.objects if o.type == 'MESH' and any(m and m.name.endswith('_shirt') for m in o.data.materials))
NAAM = next(m.name for m in lijf.data.materials if m and m.name.endswith('_shirt'))[:-6]
hexrgb = lambda h: [(int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)]
def mat(naam): return lijf.data.materials[mat_index(naam)]
def mat_index(naam):
    for i, m in enumerate(lijf.data.materials):
        if m and m.name == naam: return i
    return -1
def nieuw_mat(naam, kleur, rough=0.85):
    m = bpy.data.materials.new(naam); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*hexrgb(kleur), 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = 0
    lijf.data.materials.append(m); return len(lijf.data.materials) - 1
def bsdf(m): return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
def kleur_van(m): return list(bsdf(m).inputs['Base Color'].default_value)[:3]
I_HUID = next(i for i, m in enumerate(lijf.data.materials) if m and not m.name.startswith(NAAM + '_'))
I_SHIRT, I_BROEK = mat_index(NAAM + '_shirt'), mat_index(NAAM + '_broek')
print('OMKLEDEN', NAAM, [m.name for m in lijf.data.materials])

# ---------- andere kleur ----------
def zet_kleur(m, h):   # de import hangt de kleur soms aan een knoop (factor × vertexkleur); de export leest dan die knoop: los maken
    b = bsdf(m)
    for l in list(b.inputs['Base Color'].links): m.node_tree.links.remove(l)
    b.inputs['Base Color'].default_value = (*hexrgb(h), 1)
for stof, h in C.get('kleur', {}).items(): zet_kleur(mat(f'{NAAM}_{stof}'), h)

# ---------- maten van dit lijf (rusthouding: T-houding, armen langs x, voorkant -y) ----------
def V(): return np.array([list(v.co) for v in lijf.data.vertices])
def groep_gewicht(naam):
    g = lijf.vertex_groups.get(naam); w = np.zeros(len(lijf.data.vertices))
    if g is None: return w
    for v in lijf.data.vertices:
        for ge in v.groups:
            if ge.group == g.index: w[v.index] = ge.weight
    return w
HALS, ZOOM, PIJP, MOUW = 1.47, 0.95, 0.6, 0.34   # zoals tools/ubc/bouw.py
def snijd(bm, co, no, mag):
    geom = [f for f in bm.faces if mag(f.calc_center_median())]
    if geom: bmesh.ops.bisect_plane(bm, geom=list({v for f in geom for v in f.verts}) + list({e for f in geom for e in f.edges}) + geom, plane_co=co, plane_no=no)
def bewerk(fn):
    bm = bmesh.new(); bm.from_mesh(lijf.data); bm.faces.ensure_lookup_table(); fn(bm); bm.to_mesh(lijf.data); bm.free(); lijf.data.update()
def verschuif(d):   # d: (n, 3) verschuiving per punt
    for v, dv in zip(lijf.data.vertices, d):
        if dv.any(): v.co += Vector(dv)
    lijf.data.update()
def stof_van_punten(idx):
    s = np.full(len(lijf.data.vertices), -1)
    for p in lijf.data.polygons:
        if p.material_index in idx:
            for vi in p.vertices: s[vi] = p.material_index
    return s

# ---------- een lange broek (joggingbroek) ----------
if C.get('lang'):
    L_ = C['lang']; ENKEL, BH = L_.get('enkel', 0.10), L_.get('hoog', 0.05)
    been = lambda c: c.z < PIJP + 0.02 and abs(c.x) < 0.3
    bewerk(lambda bm: [snijd(bm, (0, 0, z_), (0, 0, 1), been) for z_ in (ENKEL + BH,)])
    I_BOORD = nieuw_mat(f'{NAAM}_broekboord', L_.get('boord', '#999999'))
    for p in lijf.data.polygons:
        c = p.center
        if p.material_index == I_HUID and abs(c.x) < 0.3 and c.z < PIJP + 0.005: p.material_index = I_BOORD if c.z < ENKEL + BH else I_BROEK
    # de pijpen 8 mm ruim bij de knie (aansluitend op de oude zoom), naar de boord toe smaller; de boord zelf strak (3 mm)
    P_ = V(); st = stof_van_punten([I_BROEK, I_BOORD]); X, Y, Z = P_[:, 0], P_[:, 1], P_[:, 2]
    nieuw = (st >= 0) & (Z < PIJP - 0.001)
    bx = np.where(X > 0, 0.1, -0.1); r = np.hypot(X - bx, Y - 0.01) + 1e-6
    wijd = np.where(Z < ENKEL + BH + 0.001, 0.003, 0.004 + 0.012 * np.clip((Z - (ENKEL + BH)) / (PIJP - ENKEL - BH), 0, 1))
    # de oude korte broek liep onderaan wijd uit (tot 1,6 cm, bouw.py); een joggingbroek valt recht: daar de helft terug
    oud = (st == I_BROEK) & (Z >= PIJP - 0.001) & (Z < 0.86); wijd = np.where(oud, -0.008 * np.clip((0.86 - Z) / 0.26, 0, 1), wijd * nieuw)
    wijd = np.where(nieuw, np.where(Z < ENKEL + BH + 0.001, 0.003, 0.003 + 0.005 * np.clip((Z - (ENKEL + BH)) / (PIJP - ENKEL - BH), 0, 1)), wijd)
    mag = nieuw | oud
    d = np.zeros_like(P_); d[:, 0] = np.where(mag, (X - bx) / r * wijd, 0); d[:, 1] = np.where(mag, (Y - 0.01) / r * wijd, 0); verschuif(d)
    print('LANG broek tot', ENKEL)

# ---------- prints (plaatje plat op een stof) ----------
def print_op(stof_i, beeld, kant, vak):
    m = lijf.data.materials[stof_i]; img = bpy.data.images.load(os.path.join(ROOT, beeld)); img.name = os.path.splitext(os.path.basename(beeld))[0]
    b = bsdf(m); t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Base Color'].default_value = (1, 1, 1, 1)
    x0, x1, z0, z1 = vak; uv = lijf.data.uv_layers.active.data; teken = -1 if kant == 'voor' else 1; n = 0
    for p in lijf.data.polygons:
        if p.material_index != stof_i: continue
        voor = p.normal.y * teken > 0.25   # naar die kant gericht
        for li in p.loop_indices:
            co = lijf.data.vertices[lijf.data.loops[li].vertex_index].co
            if voor:
                u = (co.x - x0) / (x1 - x0) if kant == 'voor' else (x1 - co.x) / (x1 - x0); v = (co.z - z0) / (z1 - z0)
                uv[li].uv = (min(max(u, 0.004), 0.996), min(max(v, 0.004), 0.996)); n += 1
            else: uv[li].uv = (0.01, 0.01)
    print('PRINT', beeld, 'op', m.name, kant, n, 'hoeken')

# ---------- de capuchon van een hoodie (Bob 9-12) ----------
# De capuchon ligt af in de nek: een dikke rol stof om de hals (achter het dikst en het hoogst, opzij over de schouders, vóór dun en laag tot
# aan de rits) en de zak van de capuchon plat op de rug. Losse vormen, op maat van dit lijf: wat in het lijf zou steken, gaat naar buiten tot
# net op de stof. De trekkoorden hangen vóór uit de capuchon over de borst. Gewichten van het lijf eronder, maar niet van het hoofd: de capuchon
# hoort bij de schouders en de nek, niet bij de kop (src/mensen.js meet de kop aan wat aan het hoofdbot hangt: kerstmuts, bril).
def los_mat(naam, kleur, rough=0.9):
    m = bpy.data.materials.new(naam); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*hexrgb(kleur), 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = 0; return m
def capuchon(CAP, VS, I_VEST, I_RITS, RITSB, achter_van, lagr, hals_z):
    from mathutils.bvhtree import BVHTree
    P0 = [v.co.copy() for v in lijf.data.vertices]; bvh = BVHTree.FromPolygons(P0, [list(p.vertices) for p in lijf.data.polygons])
    NY = CAP.get('as_y', 0.0); MARGE = CAP.get('marge', 0.004)
    def uit_lijf(pts, marge=MARGE, keer=4, vast=()):
        # punten die in het lijf (of er te dicht bij) liggen: naar buiten tot marge boven de huid, langs de normaal van het dichtste vlak
        for _ in range(keer):
            for i, q in enumerate(pts):
                if i in vast: continue
                loc, n, _i, _d = bvh.find_nearest(q)
                if loc is not None and (q - loc).dot(n) < marge: pts[i] = loc + n * marge
        return pts
    def maak(naam, verts, faces, mats, mi=None):
        me = bpy.data.meshes.new(naam); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
        o = bpy.data.objects.new(naam, me); bpy.context.scene.collection.objects.link(o)
        for m in mats: o.data.materials.append(m)
        if mi is not None:
            for p, k in zip(o.data.polygons, mi): p.material_index = k
        return o
    def glad(verts, faces, keer, f=0.35, vast=()):
        E = set()
        for fc in faces:
            for a_, b_ in zip(fc, fc[1:] + fc[:1]): E.add((min(a_, b_), max(a_, b_)))
        E = np.array(list(E)); Q = np.array([list(v) for v in verts]); deg = np.bincount(E.ravel(), minlength=len(Q)).astype(float) + 1e-9
        vrij = np.ones(len(Q), bool); vrij[list(vast)] = False
        for _ in range(keer):
            som = np.zeros_like(Q); np.add.at(som, E[:, 0], Q[E[:, 1]]); np.add.at(som, E[:, 1], Q[E[:, 0]])
            Q = np.where(vrij[:, None], Q + f * (som / deg[:, None] - Q), Q)
        return [Vector(q) for q in Q]
    stof = lijf.data.materials[I_VEST]
    # 1. de rol om de hals: per hoek een ellips (straal a naar buiten, hoogte b) die met de binnenkant net tegen de nek ligt
    R = CAP.get('rol', {}); E_ = R.get('open', 0.05); N_U, N_V = 64, 14
    A_, B_, RIN, ZC = R.get('a', [0.02, 0.037, 0.046]), R.get('b', [0.024, 0.037, 0.05]), R.get('rin', [0.056, 0.053, 0.05]), R.get('z', [1.472, 1.517, 1.54])
    verts, faces = [], []
    for i in range(N_U + 1):
        f = -math.pi + E_ + (2 * math.pi - 2 * E_) * i / N_U; t = (1 + math.cos(f)) / 2; ux, uy = math.sin(f), math.cos(f)
        a = lagr(t, *A_) * (1 + 0.06 * math.sin(9 * f) * t); b = lagr(t, *B_); rin = lagr(t, *RIN); zc = lagr(t, *ZC)
        eind = min(i, N_U - i) / 3; k = min(1.0, 0.45 + 0.55 * eind)   # de punten vóór lopen dun uit
        a *= k; b *= k; Rc = rin + 0.004 + a
        for j in range(N_V):
            be = 2 * math.pi * j / N_V; cb, sb = math.cos(be), math.sin(be)
            u = Rc + a * cb + 0.35 * a * max(0, cb) * max(0, -sb)   # de buitenkant zakt wat uit over de schouder (stof die omvalt)
            z = zc + b * sb - 0.25 * b * max(0, cb) * max(0, sb)
            verts.append(Vector((ux * u, NY + uy * u, z)))
    for i in range(N_U):
        for j in range(N_V): faces.append([i * N_V + j, i * N_V + (j + 1) % N_V, (i + 1) * N_V + (j + 1) % N_V, (i + 1) * N_V + j])
    for i, om in ((0, True), (N_U, False)):
        c = len(verts); verts.append(sum((verts[i * N_V + j] for j in range(N_V)), Vector()) / N_V)
        for j in range(N_V): faces.append([c, i * N_V + (j + 1) % N_V, i * N_V + j] if om else [c, i * N_V + j, i * N_V + (j + 1) % N_V])
    for _ in range(3): verts = uit_lijf(verts, keer=2); verts = glad(verts, faces, 2, 0.3)
    verts = uit_lijf(verts, keer=4)
    rol = maak('Capuchon', verts, faces, [stof])
    # 2. de zak van de capuchon plat op de rug: een kussen (binnen op de rug, buiten bol), de naad in het midden iets dieper
    Z_ = CAP.get('zak', {}); ZT, ZO, W0, TM = Z_.get('boven', 1.53), Z_.get('onder', 1.33), Z_.get('breed', 0.125), Z_.get('dik', 0.02)
    K, M = 9, 40; buiten, binnen = [], []
    def rug(x, z):
        loc, n, _i, _d = bvh.ray_cast(Vector((x, 0.6, z)), Vector((0, -1, 0)))
        if loc is None or n.y <= 0: return Vector((x, 0.16, z)), Vector((0, 1, 0))
        return loc, n
    for k in range(K + 1):
        s_ = k / K
        for m in range(M if k else 1):
            th = 2 * math.pi * m / M; ct, st_ = math.cos(th), math.sin(th)
            x = W0 * s_ * math.copysign(abs(ct) ** 0.85, ct); zm = ZT - 0.035
            z = zm + s_ * (st_ * (0.035 if st_ > 0 else (zm - ZO)))
            loc, n = rug(x, z); dk = TM * max(0.0, 1 - s_ ** 2) ** 0.6 * (1 - 0.14 * math.exp(-(x / 0.012) ** 2)) * (1 - 0.3 * max(0, st_) * s_)
            buiten.append(loc + n * (MARGE + 0.0015 + dk)); binnen.append(loc + n * MARGE)
    nb = len(buiten); zv = buiten + binnen; zf = []
    ringi = lambda k, m: 0 if k == 0 else 1 + (k - 1) * M + (m % M)
    for k in range(K):
        for m in range(M):
            if k == 0: q = [ringi(0, 0), ringi(1, m), ringi(1, m + 1)]
            else: q = [ringi(k, m), ringi(k + 1, m), ringi(k + 1, m + 1), ringi(k, m + 1)]
            zf.append(q); zf.append([nb + i for i in reversed(q)])
    for m in range(M): zf.append([ringi(K, m + 1), ringi(K, m), nb + ringi(K, m), nb + ringi(K, m + 1)])   # de rand
    zv = uit_lijf(glad(zv, zf, 2, 0.25), keer=3)
    zak = maak('CapuchonZak', zv, zf, [stof])
    # 3. de trekkoorden: uit de punten van de capuchon vóór, over de borst omlaag (koord in de stofkleur, metalen puntjes)
    I = [0, N_U]; bv = []; bfac = []; bmi = []; KL = CAP.get('koord', {}); ZK = KL.get('onder', 1.30); r_ = KL.get('dik', 0.0032)
    for kk, i in ((-1, 0), (1, N_U)):
        x0 = kk * (RITSB + 0.012); z0 = ZC[0] - 0.006; pad = []
        for n_ in range(12):
            t = n_ / 11; z = z0 + (ZK - z0) * t; x = x0 + kk * 0.006 * t
            loc, nrm, _i, _d = bvh.ray_cast(Vector((x, -0.6, z)), Vector((0, 1, 0)))
            y = (loc.y if loc is not None else -0.12) - (MARGE + r_ + 0.002 + 0.004 * (1 - t))
            pad.append(Vector((x, y, z)))
        pad.append(pad[-1] + Vector((0, 0, -0.016)))   # het metalen puntje
        ring0 = len(bv)
        for n_, p in enumerate(pad):
            rr = r_ if n_ < len(pad) - 2 else r_ * 1.25
            for j in range(6): bv.append(p + Vector((math.cos(2 * math.pi * j / 6) * rr, math.sin(2 * math.pi * j / 6) * rr, 0)))
        for n_ in range(len(pad) - 1):
            for j in range(6):
                a0 = ring0 + n_ * 6; bfac.append([a0 + j, a0 + (j + 1) % 6, a0 + 6 + (j + 1) % 6, a0 + 6 + j]); bmi.append(1 if n_ == len(pad) - 2 else 0)
        c = len(bv); bv.append(pad[-1] - Vector((0, 0, 0.003)))
        for j in range(6): a0 = ring0 + (len(pad) - 1) * 6; bfac.append([a0 + (j + 1) % 6, a0 + j, c]); bmi.append(1)
    koord = maak('Koorden', bv, bfac, [los_mat(f'{NAAM}_koord', VS.get('koord', VS['kleur'])), los_mat(f'{NAAM}_puntje', CAP.get('puntje', '#8a8a86'), 0.4)], bmi)
    for o in (rol, zak, koord):
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
        for g in lijf.vertex_groups: o.vertex_groups.new(name=g.name)
        dt = o.modifiers.new('dt', 'DATA_TRANSFER'); dt.object = lijf; dt.use_vert_data = True; dt.data_types_verts = {'VGROUP_WEIGHTS'}
        dt.vert_mapping = 'POLYINTERP_NEAREST'; dt.layers_vgroup_select_src = 'ALL'; dt.layers_vgroup_select_dst = 'NAME'
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='dt')
        kop, nek = o.vertex_groups.get('DEF-head'), o.vertex_groups.get('DEF-neck')
        if kop:
            for v in o.data.vertices:   # wat alleen aan het hoofd hing, hangt aan de nek
                if sum(g.weight for g in v.groups if g.group != kop.index) < 1e-6: nek.add([v.index], 1.0, 'REPLACE')
            o.vertex_groups.remove(kop)
        for v in o.data.vertices:   # zonder het hoofd weer samen 1
            som = sum(g.weight for g in v.groups)
            if som > 1e-6:
                for g in v.groups: g.weight /= som
        for p in o.data.polygons: p.use_smooth = True
        o.parent = A; md = o.modifiers.new('Armature', 'ARMATURE'); md.object = A
    print('VEST capuchon', len(rol.data.vertices), 'zak', len(zak.data.vertices), 'koorden', len(koord.data.vertices))

# ---------- een vest met rits en capuchon, open gedragen ----------
if C.get('vest'):
    VS = C['vest']; OPEN = VS.get('open', 0.05) / 2; RITS = VS.get('rits', 0.012); BOORD = 0.05
    I_VEST, I_RITS, I_VBOORD = nieuw_mat(f'{NAAM}_vest', VS['kleur']), nieuw_mat(f'{NAAM}_rits', VS.get('rand', '#2a2a2a'), 0.6), nieuw_mat(f'{NAAM}_vestboord', VS.get('boord', VS['kleur']))
    hand = np.maximum(groep_gewicht('DEF-hand.L'), groep_gewicht('DEF-hand.R')); P_ = V()
    POLS = float(np.abs(P_[hand > 0.5, 0]).min()) - 0.012 if (hand > 0.5).any() else 0.66   # de mouw tot vlak voor de hand
    voorkant = lambda c: c.y < -0.01 and ZOOM - 0.05 < c.z < HALS + 0.06 and abs(c.x) < 0.2
    arm = lambda c: c.z > 1.2 and abs(c.x) > 0.28
    def sn(bm):
        for k in (-1, 1):
            for x_ in (OPEN, OPEN + RITS): snijd(bm, (k * x_, 0, 0), (1, 0, 0), voorkant)
            for x_ in (POLS, POLS - BOORD): snijd(bm, (k * x_, 0, 0), (1, 0, 0), arm)
        snijd(bm, (0, 0, ZOOM + BOORD), (0, 0, 1), lambda c: abs(c.x) < 0.3 and 0.85 < c.z < 1.1)
    bewerk(sn)
    for p in lijf.data.polygons:
        c = p.center; ax = abs(c.x)
        if p.material_index == I_SHIRT:
            if c.y < -0.01 and ax < OPEN: continue                                  # het shirt in de opening
            p.material_index = I_RITS if (c.y < -0.01 and ax < OPEN + RITS and c.z > ZOOM) else I_VBOORD if (c.z < ZOOM + BOORD and ax < MOUW) else I_VEST
        elif p.material_index == I_HUID and c.z > 1.2 and MOUW - 0.02 < ax < POLS:    # lange mouwen
            p.material_index = I_VBOORD if ax > POLS - BOORD else I_VEST
    CAP = VS.get('capuchon')   # (Bob 9-12) een echte hoodie: de hals dicht tot tegen de nek, een dikke capuchon in de nek, ruim gesneden
    if CAP:
        NY = CAP.get('as_y', 0.0)   # de as van de nek (x = 0, y = NY); achter = 1 achter de nek, 0 vóór de keel
        achter_van = lambda x, y: (1 + (y - NY) / (math.hypot(x, y - NY) + 1e-9)) / 2
        lagr = lambda t, f, s_, b: f * (1 - t) * (1 - 2 * t) + s_ * 4 * t * (1 - t) + b * t * (2 * t - 1)   # vóór (t=0), opzij (0,5), achter (1)
        HZ = CAP.get('hals', [1.5, 1.527, 1.548])   # de halslijn: tot hier is het lijf stof (onder de capuchon), daarboven huid
        hals_z = lambda x, y: lagr(achter_van(x, y), *HZ)
        # de halslijn als schuin vlak door de keel (vóór) en de nek (achter): de huid wordt daar recht doorgesneden, geen zaagrand
        HF, HB = Vector((0, NY - 0.055, HZ[0])), Vector((0, NY + 0.06, HZ[2])); HN = Vector((1, 0, 0)).cross(HB - HF).normalized()
        if HN.z < 0: HN = -HN
        onder_hals = lambda c: (Vector(c) - HF).dot(HN) < 0
        bewerk(lambda bm: snijd(bm, HF, HN, lambda c: abs(c.x) < 0.14 and 1.4 < c.z < 1.6 and abs((Vector(c) - HF).dot(HN)) < 0.03))
        for p in lijf.data.polygons:   # het decolleté van het shirt dicht: de huid onder de halslijn wordt stof (rits in het midden vóór)
            c = p.center; ax = abs(c.x)
            if p.material_index == I_HUID and ax < MOUW - 0.02 and c.z > 1.3 and onder_hals(c):
                p.material_index = I_RITS if (c.y < -0.01 and ax < OPEN + RITS) else I_VEST
    # het vest staat wat van het lijf af (dikkere stof), de mouwen ruim, de boorden strak
    P_ = V(); st = stof_van_punten([I_VEST, I_RITS, I_VBOORD]); X, Y, Z = P_[:, 0], P_[:, 1], P_[:, 2]; ax = np.abs(X); d = np.zeros_like(P_)
    romp = (st >= 0) & (ax < 0.26) & (Z < HALS + 0.1); r = np.hypot(X, Y - 0.02) + 1e-6
    if not CAP:
        dik = np.where(st == I_VBOORD, 0.004, 0.009) * np.clip((HALS + 0.02 - Z) / 0.06, 0, 1)
        d[:, 0] += np.where(romp, X / r * dik, 0); d[:, 1] += np.where(romp, (Y - 0.02) / r * dik, 0)
    else:
        # ruim: de stof staat RUIM m van het lijf af (langs de normaal) en valt glad over de spieren (gladstrijken en dan nooit dichter
        # dan die afstand bij het lijf: de holtes tussen borst en buik lopen vol, de bollingen blijven). Naar de halslijn toe tegen de nek.
        romp = (st >= 0) & (ax < 0.26) & (Z < 1.62)
        RUIM = CAP.get('ruim', 0.014); N0 = np.array([list(v.normal) for v in lijf.data.vertices])
        # punten op dezelfde plek (naden in de uv) bewegen samen, anders scheurt de stof: één normaal en één verschuiving per plek
        _, REP = np.unique(np.round(P_ * 1e5).astype(np.int64), axis=0, return_inverse=True); REP = REP.ravel()
        som_n = np.zeros((REP.max() + 1, 3)); np.add.at(som_n, REP, N0); N0 = (som_n / (np.linalg.norm(som_n, axis=1, keepdims=True) + 1e-9))[REP]
        HZv = np.array([hals_z(x_, y_) for x_, y_ in zip(X, Y)])
        afst = np.where(st == I_VBOORD, 0.004, RUIM) * np.clip((HZv - 0.012 - Z) / 0.08, 0, 1)
        d += np.where(romp[:, None], N0 * afst[:, None], 0)
        ander = np.zeros(len(P_), bool); vst = {I_VEST, I_RITS}
        for p in lijf.data.polygons:
            if p.material_index not in vst:
                for vi in p.vertices: ander[vi] = True
    armp = (st >= 0) & (ax >= 0.26) & (Z > 1.2)
    # de as van de arm per stukje x: het midden van de armpunten daar
    for k in (-1, 1):
        sel = armp & (np.sign(X) == k)
        for x_ in np.arange(0.24, POLS + 0.02, 0.02):
            s = sel & (np.abs(ax - x_) < 0.012)
            if not s.any(): continue
            alle = (np.sign(X) == k) & (np.abs(ax - x_) < 0.012) & (Z > 1.2); cy, cz = P_[alle, 1].mean(), P_[alle, 2].mean()
            ry, rz = P_[s, 1] - cy, P_[s, 2] - cz; rr = np.hypot(ry, rz) + 1e-6; w_ = np.where(st[s] == I_VBOORD, 0.002, CAP.get('mouw', 0.011) if CAP else 0.007)
            d[s, 1] += ry / rr * w_; d[s, 2] += rz / rr * w_
    if CAP:
        # gladstrijken (alle stof, ook de mouwen): niet de punten aan de huid, de broek of een boord
        an_r = np.zeros(REP.max() + 1, bool); np.add.at(an_r, REP, ander); ander = an_r[REP]
        mag = (st >= 0) & ~ander & (Z > ZOOM + BOORD + 0.01) & (Z < HZv - 0.02)
        E = np.unique(np.sort(REP[np.array([list(e.vertices) for e in lijf.data.edges])], axis=1), axis=0); E = E[E[:, 0] != E[:, 1]]
        nR = REP.max() + 1; deg = np.bincount(E.ravel(), minlength=nR).astype(float) + 1e-9
        eerste = np.zeros(nR, int); eerste[REP[::-1]] = np.arange(len(REP))[::-1]
        Q = (P_ + d)[eerste]; magR = mag[eerste]; NR = N0[eerste]
        for _ in range(CAP.get('glad', 10)):   # alleen naar buiten: de holtes lopen vol, de bollingen blijven (stof die eroverheen valt)
            som = np.zeros_like(Q); np.add.at(som, E[:, 0], Q[E[:, 1]]); np.add.at(som, E[:, 1], Q[E[:, 0]])
            ln = ((som / deg[:, None] - Q) * NR).sum(1); Q = np.where(magR[:, None], Q + NR * (0.5 * np.clip(ln, 0, None))[:, None], Q)
        Q = Q[REP]
        print('VEST glad', int(mag.sum()), 'van', int((st >= 0).sum()), 'stofpunten; holtes gevuld tot %.3f m' % ((Q - P_ - d) * N0).sum(1)[mag].max())
        d = Q - P_
    verschuif(d)
    if CAP:
        # de normalen: het model heeft eigen normalen (de import), die de spieren van het lijf nog lieten zien op de stof. Op de stof nieuwe
        # normalen van de verschoven vorm (over de naden heen, per plek), op de huid de oude.
        me = lijf.data; oud = [tuple(c.vector) for c in me.corner_normals]; stofm = {I_VEST, I_RITS, I_VBOORD}
        som_n = np.zeros((REP.max() + 1, 3))
        for p in me.polygons:
            if p.material_index in stofm:
                for vi in p.vertices: som_n[REP[vi]] += np.array(p.normal) * p.area
        som_n /= np.linalg.norm(som_n, axis=1, keepdims=True) + 1e-12
        nieuw = list(oud)
        for p in me.polygons:
            if p.material_index in stofm:
                p.use_smooth = True
                for li in p.loop_indices: nieuw[li] = tuple(som_n[REP[me.loops[li].vertex_index]])
        me.normals_split_custom_set(nieuw); me.update()
    if CAP: capuchon(CAP, VS, I_VEST, I_RITS, OPEN + RITS, achter_van, lagr, hals_z)
    else:
        # de capuchon (opgerold in de nek) en de trekkoorden: losse vormen, met de gewichten van het lijf eronder
        P_ = V(); nek = P_[(np.abs(P_[:, 2] - 1.52) < 0.012) & (np.abs(P_[:, 0]) < 0.09)]   # de hals boven de kraag
        ncx, ncy = float(nek[:, 0].mean()), float(nek[:, 1].mean()); nr = float(np.median(np.hypot(nek[:, 0] - ncx, nek[:, 1] - ncy)))
        bm = bmesh.new(); N_U, N_V = 28, 8
        rijen = []
        for i in range(N_U + 1):
            # rond de nek van links-voor via achter naar rechts-voor (de opening blijft vrij), achter dikker en lager (de capuchon)
            hoek = math.radians(-145 + 290 * i / N_U)          # 0 = achter (+y), ±180 = voor; vooraan 70° open
            achter = (1 + math.cos(hoek)) / 2                    # 1 achter, 0 voor
            R = nr + 0.035 + 0.045 * achter; dik = 0.02 + 0.03 * achter ** 2; laag = 0.025 + 0.045 * achter ** 2   # ligt op de schouders en de rug, niet erin
            ux, uy = math.sin(hoek), math.cos(hoek); cx, cy = ncx + ux * R, ncy + uy * R
            ring = []
            for j in range(N_V):
                b_ = 2 * math.pi * j / N_V
                ring.append(bm.verts.new((cx + ux * math.cos(b_) * dik, cy + uy * math.cos(b_) * dik * 1.2, HALS - 0.015 - laag + math.sin(b_) * (dik + 0.6 * laag))))
            rijen.append(ring)
        for r0, r1 in zip(rijen, rijen[1:]):
            for j in range(N_V): bm.faces.new((r0[j], r0[(j + 1) % N_V], r1[(j + 1) % N_V], r1[j]))
        for ring, om in ((rijen[0], False), (rijen[-1], True)):
            c = bm.verts.new(sum((v.co for v in ring), Vector()) / N_V)
            for j in range(N_V): bm.faces.new((c, ring[j], ring[(j + 1) % N_V]) if om else (c, ring[(j + 1) % N_V], ring[j]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new('Capuchon'); bm.to_mesh(me); bm.free(); cap = bpy.data.objects.new('Capuchon', me); bpy.context.scene.collection.objects.link(cap)
        cap.data.materials.append(lijf.data.materials[I_VEST])
        # trekkoorden: uit de capuchon vooraan, over de borst naar beneden
        bm = bmesh.new()
        for k in (-1, 1):
            x_ = k * (OPEN + RITS + 0.012); top = Vector((x_, ncy - nr - 0.03, HALS - 0.04)); P2 = V()
            borst = P2[(np.abs(P2[:, 0] - x_) < 0.015) & (np.abs(P2[:, 2] - 1.30) < 0.02) & (P2[:, 1] < 0)]
            onder = Vector((x_ + k * 0.004, float(borst[:, 1].min()) - 0.008 if len(borst) else -0.13, 1.28))
            ringen = []
            for i in range(9):
                t = i / 8; p = top.lerp(onder, t); r = 0.0035 if i < 8 else 0.0045
                ringen.append([bm.verts.new(p + Vector((math.cos(2 * math.pi * j / 6) * r, math.sin(2 * math.pi * j / 6) * r, 0))) for j in range(6)])
            for r0, r1 in zip(ringen, ringen[1:]):
                for j in range(6): bm.faces.new((r0[j], r0[(j + 1) % 6], r1[(j + 1) % 6], r1[j]))
            c = bm.verts.new(onder - Vector((0, 0, 0.01)))
            for j in range(6): bm.faces.new((ringen[-1][j], ringen[-1][(j + 1) % 6], c))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new('Koorden'); bm.to_mesh(me); bm.free(); koord = bpy.data.objects.new('Koorden', me); bpy.context.scene.collection.objects.link(koord)
        koord.data.materials.append(lijf.data.materials[I_RITS])
        for o in (cap, koord):
            # gewichten van het dichtste stuk lijf (gegevensoverdracht), dan aan het skelet
            for g in lijf.vertex_groups: o.vertex_groups.new(name=g.name)
            dt = o.modifiers.new('dt', 'DATA_TRANSFER'); dt.object = lijf; dt.use_vert_data = True; dt.data_types_verts = {'VGROUP_WEIGHTS'}
            dt.vert_mapping = 'POLYINTERP_NEAREST'; dt.layers_vgroup_select_src = 'ALL'; dt.layers_vgroup_select_dst = 'NAME'
            bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='dt')
            for p in o.data.polygons: p.use_smooth = True
            o.parent = A; md = o.modifiers.new('Armature', 'ARMATURE'); md.object = A
    print('VEST pols', round(POLS, 3))

for pr in C.get('prints', []): print_op({'shirt': I_SHIRT, 'broek': I_BROEK}[pr['stof']], pr['beeld'], pr.get('kant', 'voor'), pr['vak'])

# ---------- schoenen ----------
oude = [o for o in bpy.data.objects if o.type == 'MESH' and o.data.materials and any(m and m.name == 'Material.001' for m in o.data.materials) and o is not lijf]
if C.get('sneaker'):
    for o in oude:
        for m in o.data.materials:   # de textuur blijft (reliëf en naden), de kleur vermenigvuldigt
            b = bsdf(m); l = next(iter(b.inputs['Base Color'].links), None)
            if l and l.from_node.type == 'MIX': l.from_node.inputs[7].default_value = (*hexrgb(C['sneaker']), 1)
            elif l and l.from_node.type == 'TEX_IMAGE':
                mx = m.node_tree.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
                m.node_tree.links.new(l.from_node.outputs['Color'], mx.inputs[6]); mx.inputs[7].default_value = (*hexrgb(C['sneaker']), 1); m.node_tree.links.new(mx.outputs[2], b.inputs['Base Color'])
            else: b.inputs['Base Color'].default_value = (*hexrgb(C['sneaker']), 1)
if C.get('schoenen'):
    S_ = C['schoenen']; plek = {}
    # de rand van de sneaker was op het lijf geschilderd (enkel, 10-11,5 cm): een klomp is lager, dus daar weer huid
    I_SCH = mat_index(NAAM + '_schoen')
    for p in lijf.data.polygons:
        if p.material_index == I_SCH: p.material_index = I_HUID
    for o in oude:
        co = np.array([list(o.matrix_world @ v.co) for v in o.data.vertices]); plek['L' if co[:, 0].mean() > 0 else 'R'] = (co.min(0), co.max(0))
        bpy.data.objects.remove(o)
    voor = set(bpy.data.objects); pad_ = os.path.join(ROOT, S_['model'])
    try: bpy.ops.import_scene.gltf(filepath=pad_)
    except RuntimeError as e_:   # Blender zonder meshopt (4.x op Linux): eerst uitpakken (tools/ubc/uitpakken.mjs)
        if 'meshopt' not in str(e_): raise
        import subprocess, tempfile; los = os.path.join(tempfile.gettempdir(), 'los-' + os.path.basename(pad_)); subprocess.run(['node', os.path.join(ROOT, 'tools/ubc/uitpakken.mjs'), pad_, los], check=True); bpy.ops.import_scene.gltf(filepath=los)
    nieuw = [o for o in bpy.data.objects if o not in voor]; sm = next(o for o in nieuw if o.type == 'MESH')
    mw = sm.matrix_world.copy(); sm.parent = None; sm.matrix_world = mw
    for o in nieuw:
        if o is not sm: bpy.data.objects.remove(o)
    S = np.array([list(sm.matrix_world @ v.co) for v in sm.data.vertices]); lang0 = np.ptp(S[:, 1]); k = S_['lengte'] / lang0
    S = S * k; S[:, 2] -= S[:, 2].min(); S[:, 0] -= (S[:, 0].min() + S[:, 0].max()) / 2   # neus naar -y, hiel bij y = max
    for K in ('L', 'R'):
        lo, hi = plek[K]
        # de klomp staat waar de sneaker stond: zelfde midden opzij, zelfde onderkant; de bal (68 % van achter) onder het teenbot
        bal = A.matrix_world @ A.data.bones[f'DEF-toe.{K}'].head_local
        P = S.copy(); P[:, 0] += (lo[0] + hi[0]) / 2; P[:, 2] += lo[2]; P[:, 1] += bal.y - (S[:, 1].max() - 0.68 * np.ptp(S[:, 1]))
        me = sm.data.copy(); o = bpy.data.objects.new(f'Schoen{K}', me); bpy.context.scene.collection.objects.link(o)
        for v, q in zip(me.vertices, P): v.co = Vector(q)
        gv, gt = o.vertex_groups.new(name=f'DEF-foot.{K}'), o.vertex_groups.new(name=f'DEF-toe.{K}')
        f = (P[:, 1] - P[:, 1].max()) / (P[:, 1].min() - P[:, 1].max())   # 0 = hiel, 1 = neus; zoals de sneakers in bouw.py
        for i, fi in enumerate(f): t = float(np.clip((fi - 0.62) / 0.3, 0, 1)); gv.add([i], 1 - t, 'REPLACE'); (gt.add([i], t, 'REPLACE') if t > 0 else None)
        o.parent = A; md = o.modifiers.new('Armature', 'ARMATURE'); md.object = A
        print('SCHOEN', K, 'lengte %.3f' % np.ptp(P[:, 1]), 'onder %.3f' % P[:, 2].min(), 'sneaker was %.3f lang' % (hi[1] - lo[1]))
    bpy.data.objects.remove(sm)

# ---------- wegschrijven (zoals bouw.py) ----------
bpy.ops.object.select_all(action='DESELECT'); A.select_set(True)
for o in bpy.data.objects:
    if o.type == 'MESH': o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_image_format='AUTO',
                          export_animations=False, export_skins=True, export_def_bones=False, export_apply=False)
print('KLAAR', OUT)
