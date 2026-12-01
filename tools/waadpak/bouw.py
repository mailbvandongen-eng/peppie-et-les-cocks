# blender -b --factory-startup -P tools/waadpak/bouw.py -- <mens.glb> '<pak-json>' <gedragen.glb> <hangend.glb> <werkmap>
# Bouwt één waadpak op het lijf van de eigenaar (Paul, 1-12: "voor elke speler een eigen waadpak").
#  1. Het lijf van de eigenaar (huid + T-shirt + korte broek + sneakers) wordt één dichte vorm (voxel-remesh, 8 mm), afgeknipt onder de oksels:
#     dat is precies de vorm van het lijf van borst tot voeten. Dunner gemaakt (± 6-9k driehoeken) en gladgestreken.
#  2. Die vorm gaat naar buiten: 'ruim' meter van het lijf (strak neopreen ± 1 cm; Wim 3,5-4,5 cm met plooien en lubbers bij de laarzen).
#     Daarna wordt elk punt nagemeten tegen het lijf (BVH): nergens dichter dan 6 mm bij de huid of de kleren (dus nergens doorheen in rust).
#  3. Onder de laarsrand worden het laarzen: een ronde schacht om het scheenbeen, rubber, zool op de vloer (niet lager dan de sneakerzool).
#  4. Schouderbanden: een lint dat over het lijf van voor naar achter loopt (stralen op lijf + pak), breed neopreen of elastiek met gespen; bij
#     elastiek gekruist op de rug.
#  5. Huidgewichten: elk punt krijgt de botgewichten van het dichtstbijzijnde stukje lijf (van vóór het naar buiten zetten), max 4 botten.
#     Zo beweegt het pak met hetzelfde skelet (DEF-botten van assets/mensen/*.glb) mee.
#  6. UV: een vlakke projectie (voor/achter) op het vel van textuur.py, dat met dezelfde maten wordt getekend.
#  7. Hangend: hetzelfde pak in rust, leeg (plat), dubbelgevouwen over een railing (langs x): benen en laarzen naar beneden aan de ene kant,
#     het borststuk met de banden aan de andere kant. Knoop 'railing' = het contactpunt boven op de railing.
import bpy, bmesh, sys, json, math, subprocess, os, random
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

a = sys.argv[sys.argv.index('--') + 1:]
MENS, P, UIT, UITH, WERK = a[0], json.loads(a[1]), a[2], a[3], a[4]
HIER = os.path.dirname(os.path.abspath(__file__))
os.makedirs(WERK, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=MENS)
A = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
lijf = [o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith('RegularMale')][0]
schoenen = [o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith('Schoen')]
B = A.data.bones
def bz(n, kop=True): return (A.matrix_world @ (B[n].head_local if kop else B[n].tail_local))
LUBBER = P.get('lubber', 0)

# ---------- maten van het lijf ----------
oksel = bz('DEF-upper_arm.L').z
M = {'ztV': oksel - 0.10, 'ztA': oksel - 0.125, 'dip': 0.035, 'zool': 0.012,
     'beenX': bz('DEF-thigh.L').x + 0.004, 'knie': bz('DEF-shin.L').z + 0.01, 'kruis': bz('DEF-thigh.L').z - 0.12, 'bil': bz('DEF-hips').z - 0.06}
enkel = bz('DEF-foot.L').z
M['laarsTop'] = enkel + 0.66 * (bz('DEF-shin.L').z - enkel)
yc = 0.02

# ---------- 1. de bron: lijf + schoenen als één object (met de botgewichten) ----------
def kopie(o):
    c = o.copy(); c.data = o.data.copy(); bpy.context.scene.collection.objects.link(c); c.modifiers.clear(); c.parent = None; c.matrix_world = o.matrix_world.copy(); return c
bron = kopie(lijf); delen = [kopie(s) for s in schoenen]
bpy.ops.object.select_all(action='DESELECT')
for o in [bron] + delen: o.select_set(True)
bpy.context.view_layer.objects.active = bron; bpy.ops.object.join(); bron.name = 'bron'
# Losse pijpen vanaf het kruis (2-12). Wat onder het pak zit, verbergt het spel bij het aantrekken (src/kleding.js: korte broek, huid, shirt en
# sneakers onder de bovenrand), zoals games dat doen. Dus hoeft het pak niet meer om de wijde korte broek heen (die zat aan de binnenkant van de
# dijen aan elkaar: een rokje tot de knie). Hier: de broekpijpen onder het kruis en de platte huidrand bij de zoom (z 0,56-0,60, 11 cm breed)
# gaan eruit, en elk bovenbeen wordt een strakke ronde dij: van de echte huid net boven de knie (gemeten) tot het broekbeen net onder het
# kruis (gemeten, 8% smaller). Bovenaan (heupen, billen, buik) blijft de broek de vorm geven.
assert (bron.matrix_world.to_translation().length < 1e-6 and abs(bron.matrix_world.to_scale().x - 1) < 1e-6), 'lijf niet in de oorsprong'
_mats = [m.name for m in bron.data.materials]
_ib = {i for i, m in enumerate(_mats) if 'broek' in m}; _ih = {i for i, m in enumerate(_mats) if m.startswith('MI_')}
_bm = bmesh.new(); _bm.from_mesh(bron.data); _bm.faces.ensure_lookup_table(); _bm.verts.ensure_lookup_table()
_dl = _bm.verts.layers.deform.verify(); _gi = {g.name: g.index for g in bron.vertex_groups}
def _bvh(mi):
    b_ = bmesh.new(); b_.from_mesh(bron.data); bmesh.ops.delete(b_, geom=[f for f in b_.faces if f.material_index not in mi], context='FACES'); return BVHTree.FromBMesh(b_)
_tb, _th = _bvh(_ib), _bvh(_ih)
def _hits(t, o_, d_):
    hs = []
    while True:
        h_ = t.ray_cast(o_, d_, 1.0)
        if h_[0] is None: return hs
        hs.append(h_[0]); o_ = h_[0] + d_ * 0.0005
bxL = bz('DEF-thigh.L').x
ZK = 0.62   # het kruis: waar de twee broekpijpen samenkomen (een straal vanuit het midden raakt dan alleen nog de buitenkant)
while ZK < 1.0 and len(_hits(_tb, Vector((0, yc, ZK)), Vector((1, 0, 0)))) >= 2: ZK += 0.005
def sectie(t, z_):   # binnen- en buitenkant (x) en voor- en achterkant (y, op de lijn van het dijbeen) van het linkerbeen
    hx = [h_.x for h_ in _hits(t, Vector((0, yc, z_)), Vector((1, 0, 0)))]; hy = [h_.y for h_ in _hits(t, Vector((bxL, -0.5, z_)), Vector((0, 1, 0)))]
    return (min(hx) + max(hx)) / 2, (max(hx) - min(hx)) / 2, (min(hy) + max(hy)) / 2, (max(hy) - min(hy)) / 2
za = 0.55; zt = ZK - 0.03
S0, S1 = sectie(_th, za), sectie(_tb, zt); S1 = (S1[0], S1[1] * 0.92, S1[2], S1[3] * 0.92)
print('dij: kruis', round(ZK, 3), 'onder', [round(x, 3) for x in S0], 'boven', [round(x, 3) for x in S1])
M['kruis'] = ZK - 0.02
def _dom(v):
    ws = v[_dl]; return max(ws.items(), key=lambda kv: kv[1])[0] if ws else -1
_been = {_gi[k] for k in _gi if 'thigh' in k or 'shin' in k}
weg_ = [f for f in _bm.faces if (f.material_index in _ib and min(v.co.z for v in f.verts) < zt) or
        (f.material_index in _ih and max(v.co.z for v in f.verts) > za + 0.005 and min(v.co.z for v in f.verts) < ZK and any(_dom(v) in _been for v in f.verts))]
bmesh.ops.delete(_bm, geom=weg_, context='FACES')
K_ = 32
for s, k in ((1, 'L'), (-1, 'R')):
    rijen = []; zs_ = np.arange(za - 0.012, ZK + 0.025, 0.01)
    for z_ in zs_:
        t_ = min(1, max(0, (z_ - za) / (zt - za))); c_ = [S0[j] + (S1[j] - S0[j]) * t_ for j in range(4)]
        rij = []
        for j in range(K_):
            a_ = 2 * math.pi * j / K_; v = _bm.verts.new((s * (c_[0] + c_[1] * math.cos(a_)), c_[2] + c_[3] * math.sin(a_), z_))
            v[_dl][_gi[f'DEF-thigh.{k}']] = 1.0; rij.append(v)
        rijen.append(rij)
    for r0_, r1_ in zip(rijen, rijen[1:]):
        for j in range(K_):
            f = _bm.faces.new((r0_[j], r0_[(j + 1) % K_], r1_[(j + 1) % K_], r1_[j])); f.material_index = min(_ih)
            f.normal_update()
            if f.normal.dot(f.calc_center_median() - Vector((s * c_[0], c_[2], f.calc_center_median().z))) < 0: f.normal_flip()
_bm.to_mesh(bron.data); _bm.free()
groepen = [g.name for g in bron.vertex_groups]
nb = len(bron.data.vertices); Wb = np.zeros((nb, len(groepen)), np.float32)
for v in bron.data.vertices:
    for g in v.groups: Wb[v.index, g.group] = g.weight
bmB = bmesh.new(); bmB.from_mesh(bron.data); bmB.transform(bron.matrix_world); bmB.faces.ensure_lookup_table(); bmB.verts.ensure_lookup_table()
bvhB = BVHTree.FromBMesh(bmB)
# de gewichten: van lijf, kleren en schoenen samen (onder shirt en broek heeft het MakeHuman-lijf geen huid: die is weggesneden)
bmW, bvhW = bmB, bvhB
zoolMin = min(v.co.z for v in bmB.verts)

# ---------- remesh, afknippen, dunner ----------
r = kopie(bron); r.name = 'pakruw'
_b = bmesh.new(); _b.from_mesh(r.data); bmesh.ops.remove_doubles(_b, verts=_b.verts, dist=0.003); _b.to_mesh(r.data); _b.free()   # naden (midden op de rug van het shirt) dicht
# het lijf is geen dichte vorm (gaten bij hals, voeten, mouwen): eerst elke schil 1,5 cm dik maken (naar binnen), dan voxel-remesh;
# de holtes die daarbij binnenin ontstaan, worden weggegooid (een straal vanuit zo'n holte naar buiten raakt altijd weer iets).
sd = r.modifiers.new('dik', 'SOLIDIFY'); sd.thickness = 0.015; sd.offset = -1; sd.use_rim = True
md = r.modifiers.new('r', 'REMESH'); md.mode = 'VOXEL'; md.voxel_size = 0.007; md.use_smooth_shade = True
dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(r.evaluated_get(dg)); r.modifiers.clear(); r.data = me
def stukjes(bm):
    bm.verts.ensure_lookup_table(); gezien = set(); uit = []
    for v in bm.verts:
        if v.index in gezien: continue
        st = [v]; gezien.add(v.index); st_ = []
        while st:
            x = st.pop(); st_.append(x)
            for e in x.link_edges:
                y = e.other_vert(x)
                if y.index not in gezien: gezien.add(y.index); st.append(y)
        uit.append(st_)
    return uit
bm = bmesh.new(); bm.from_mesh(me); bm.normal_update(); bvhR = BVHTree.FromBMesh(bm); weg = []
for st_ in stukjes(bm):
    rs = random.Random(1); proef = [st_[rs.randrange(len(st_))] for _ in range(40)]
    vrij = sum(1 for v in proef if bvhR.ray_cast(v.co + v.normal * 0.002, v.normal)[0] is None)
    if vrij < 0.3 * len(proef): weg += st_
# de binnenkant van de dikke schillen (1,5 cm onder huid of kleren) hoort er niet bij: alleen wat buiten het lijf ligt blijft
for v in bm.verts:
    loc, nor, fi, dist = bvhB.find_nearest(v.co)
    if loc is not None and (v.co - loc).dot(nor) < -0.010: weg.append(v)
bmesh.ops.delete(bm, geom=list(set(weg)), context='VERTS')
bmesh.ops.holes_fill(bm, edges=bm.edges, sides=0); bmesh.ops.triangulate(bm, faces=bm.faces)   # de gaten die dat laat, weer dicht
bm.to_mesh(me); bm.free()
def snede(x, y):
    t = min(1, max(0, (y - yc + 0.06) / 0.12)); z0 = M['ztV'] * (1 - t) + M['ztA'] * t
    return z0 - M['dip'] * (x / 0.18) ** 2
print('remesh ruw', len(me.polygons))
bm = bmesh.new(); bm.from_mesh(me)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > snede(v.co.x, v.co.y)], context='VERTS')
# gaten die niet aan de bovenrand liggen (een open naad in de zij van het shirt), dicht
def randlussen(bm):
    rest = {e for e in bm.edges if e.is_boundary}; lussen = []
    while rest:
        e = rest.pop(); lus = {e}; st = [e]
        while st:
            x = st.pop()
            for v in x.verts:
                for y in v.link_edges:
                    if y in rest: rest.discard(y); lus.add(y); st.append(y)
        lussen.append(lus)
    return lussen
for lus in randlussen(bm):
    if not any(abs(v.co.z - snede(v.co.x, v.co.y)) < 0.012 for e in lus for v in e.verts): bmesh.ops.holes_fill(bm, edges=list(lus), sides=0)
# losse brokjes (vingers, oorlelletjes) weg: alleen grote stukken blijven
stukken = stukjes(bm); groot = max(len(x) for x in stukken)
print('stukken', sorted([len(x) for x in stukken])[-6:])
for x in stukken:
    if len(x) < 0.05 * groot: bmesh.ops.delete(bm, geom=x, context='VERTS')
bm.to_mesh(me); bm.free()
nf = sum(len(p_.vertices) - 2 for p_ in me.polygons)
if os.environ.get('WP_DEBUG'):
    _t = BVHTree.FromPolygons([v.co[:] for v in me.vertices], [p_.vertices[:] for p_ in me.polygons]); _tb = BVHTree.FromBMesh(bmB)
    for zz in (0.55, 0.65, 0.75, 0.85):
        for nm, tr in (('pak', _t), ('bron', _tb)):
            o_ = Vector((-0.5, yc, zz)); hs = []
            while True:
                h_ = tr.ray_cast(o_, Vector((1, 0, 0)), 1.0)
                if h_[0] is None: break
                hs.append(round(h_[0].x, 3)); o_ = h_[0] + Vector((0.0005, 0, 0))
            print('doorsnede', nm, zz, hs)
for naam, soort, inst in (('glad', 'SMOOTH', {'factor': 0.6, 'iterations': 4}), ('dun', 'DECIMATE', {'ratio': (11000 if LUBBER else 6500) / nf})):
    m_ = r.modifiers.new(naam, soort)
    for k, v in inst.items(): setattr(m_, k, v)
dg = bpy.context.evaluated_depsgraph_get(); me2 = bpy.data.meshes.new_from_object(r.evaluated_get(dg)); r.modifiers.clear(); r.data = me2
print('remesh', nf, '->', len(me2.polygons))

# ---------- 2. naar buiten ----------
bm = bmesh.new(); bm.from_mesh(me2); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.verts.ensure_lookup_table(); bm.normal_update()
n = len(bm.verts); X = np.array([v.co[:] for v in bm.verts]); Nn = np.array([v.normal[:] for v in bm.verts])
X0 = X.copy()   # op het lijf: voor de gewichten
buren = [[e.other_vert(v).index for e in v.link_edges] for v in bm.verts]
def glad(f, keer):
    for _ in range(keer): f = 0.5 * f + 0.5 * np.array([f[b].mean(axis=0) if b else f[i] for i, b in enumerate(buren)])
    return f
z = X[:, 2]; heup = bz('DEF-hips').z
def stap(a_, b_, x): return np.clip((x - a_) / (b_ - a_), 0, 1)
d = P['ruim'] + (P['ruimBoven'] - P['ruim']) * stap(heup - 0.1, heup + 0.1, z)
lt = M['laarsTop']
d = d + 0.006 * np.clip(1 - np.abs(z - M['knie']) / 0.09, 0, 1)
plooien, plooienRomp = [], []
if LUBBER:
    random.seed(3)
    d = d + 0.010 * stap(M['knie'] + 0.1, lt + 0.05, z)          # onderbenen nog wijder
    d = d + 0.012 * stap(heup + 0.05, heup - 0.08, z) * (X[:, 1] > yc)   # zitvlak hangt
    d = d * stap(lt - 0.01, lt + 0.06, z) + 0.004 * (1 - stap(lt - 0.01, lt + 0.06, z))
d = glad(d[:, None], 4)[:, 0]
# nameten: nergens dichter dan min_ bij lijf of kleren (per punt), wat dichter zit gaat langs de normaal van het lijf naar buiten
def namet(X, min_):
    duw = 0; mins = np.broadcast_to(min_, (len(X),))
    for i in range(len(X)):
        p = Vector(X[i]); loc, nor, fi, dist = bvhB.find_nearest(p)
        if loc is None: continue
        if p.z < M['kruis'] + 0.03 and abs(p.x) > 0.008 and loc.x * p.x < 0: continue   # tussen de benen: niet naar het andere been duwen
        s_ = (p - loc).dot(nor)
        if s_ < mins[i]: X[i] = (p + nor * (mins[i] - s_))[:] if s_ > -0.05 else (loc + nor * mins[i])[:]; duw += 1
    return duw
E = np.array([[e.verts[0].index, e.verts[1].index] for e in bm.edges]); deg = np.bincount(E.ravel(), minlength=n).astype(float)[:, None]
def buurgem(X):
    s_ = np.zeros_like(X); np.add.at(s_, E[:, 0], X[E[:, 1]]); np.add.at(s_, E[:, 1], X[E[:, 0]]); return s_ / np.maximum(deg, 1)
def normalen(X):
    for v, x in zip(bm.verts, X): v.co = x
    bm.normal_update(); return np.array([v.normal[:] for v in bm.verts])
X = X0 + Nn * d[:, None]
# als een vlies over het lijf: gladstrijken en weer naar buiten duwen, een paar keer. Zo loopt de stof strak over de zoom van broek
# en shirt heen in plaats van elke rand van de kleren te volgen.
rand = np.array([v.is_boundary for v in bm.verts])
# omgekeerd nameten: elk punt van lijf en kleren (romp en benen, zonder armen en hoofd) moet binnen het pak liggen, minstens 6 mm onder de stof.
# Ligt er een buiten (de zoom van de korte broek, de schoenneus), dan gaan de punten van het pak daar naar buiten.
WEGB = ('arm', 'hand', 'f_', 'thumb', 'head', 'neck', 'shoulder')
bmB.normal_update()
bp = [(v.co.copy(), v.normal.copy()) for v in bmB.verts if not (v.co.z > 0.1 and v.co.z < 0.2 and v.normal.z > 0.5) and v.co.z < snede(v.co.x, v.co.y) - 0.02 and not any(k in groepen[int(np.argmax(Wb[v.index]))] for k in WEGB)]
bm.faces.ensure_lookup_table()
def omvat(X, min_=0.006, straal=0.03):
    from mathutils.kdtree import KDTree
    for v, x in zip(bm.verts, X): v.co = x
    bm.normal_update(); bvh = BVHTree.FromBMesh(bm); kd = KDTree(len(X))
    for i, x in enumerate(X): kd.insert(x, i)
    kd.balance(); Nv = np.array([v.normal[:] for v in bm.verts]); duw = np.zeros(len(X)); tel = 0
    global UITSTEEK, UITP; UITSTEEK = []; UITP = []
    for p, nb_ in bp:
        # binnen of buiten: een straal langs de normaal van het lijf naar buiten moet de stof van binnen raken
        h = bvh.ray_cast(p + nb_ * 0.0005, nb_, 0.25)
        if h[0] is not None and h[1].dot(nb_) > 0:
            gat = h[3]
            if gat >= min_: continue
            nood, waar = min_ - gat, h[0]
        else:
            h2 = bvh.ray_cast(p, -nb_, 0.25)
            if h2[0] is None or h2[1].dot(nb_) <= 0 or h2[3] > 0.03: continue   # verder weg = een straal door een kier, geen echte doorsteek
            UITSTEEK.append(h2[3]); UITP.append((round(p.x, 2), round(p.y, 2), round(p.z, 2), round(h2[3] * 1000)))
            nood, waar = h2[3] + min_, p
        tel += 1
        for (co, i, dd) in kd.find_range(waar, straal):
            if p.z < M['kruis'] + 0.03 and abs(p.x) > 0.008 and co.x * p.x < 0: continue   # alleen het pak van hetzelfde been
            duw[i] = max(duw[i], min(0.015, nood) * (1 - dd / straal) ** 0.5)
    return X + Nv * duw[:, None], tel
for k in range(18):
    G = buurgem(X); G[rand, 2] = X[rand, 2]; X = 0.4 * X + 0.6 * G
    namet(X, np.maximum(0.006, 0.75 * d))
    if k >= 10: X, tel = omvat(X)
print('lijf buiten het pak (laatste ronde):', tel)
if LUBBER:
    Nn = normalen(X); z = X[:, 2]
    # plooien: horizontale golven over de benen (lubberig), en een harmonica net boven de laarzen
    ruis = np.sin(X[:, 0] * 37 + X[:, 1] * 23) * 0.6
    been = stap(lt + 0.02, lt + 0.10, z) * stap(M['kruis'] - 0.02, M['kruis'] - 0.12, z)
    golf = 0.011 * np.sin(2 * np.pi * (z - lt) / 0.085 + ruis) * been
    harm = 0.013 * np.maximum(0, np.sin(2 * np.pi * (z - lt) / 0.034)) * stap(lt - 0.005, lt + 0.02, z) * stap(lt + 0.16, lt + 0.10, z)
    romp = 0.008 * np.sin(2 * np.pi * (z - heup) / 0.11 + ruis) * stap(heup - 0.05, heup + 0.02, z) * stap(heup + 0.25, heup + 0.15, z)
    X = X + Nn * (golf + harm + romp)[:, None]
    zz = lt + 0.085 * (np.arange(0, 12) + 0.75); plooien = [float(x) for x in zz if lt + 0.06 < x < M['kruis'] - 0.06]
    plooien += [float(lt + 0.034 * (k + 0.75)) for k in range(4)]
    plooienRomp = [float(heup + 0.11 * 0.75), float(heup + 0.11 * 1.75)]

# ---------- 3. laarzen: ronde schacht om het scheenbeen, zool op de vloer ----------
for k, s in (('L', 1), ('R', -1)):
    a0, a1 = bz(f'DEF-shin.{k}'), bz(f'DEF-shin.{k}', False)
    for i in range(n):
        if X[i, 0] * s < 0.01 or X[i, 2] > lt + 0.004: continue
        zz = X[i, 2]
        if zz > enkel + 0.03:
            t = (zz - a1.z) / (a0.z - a1.z); ax = a1.lerp(a0, t); v = Vector((X[i, 0] - ax.x, X[i, 1] - ax.y, 0)); rr = v.length
            Rb = 0.058 + 0.008 * stap(enkel + 0.03, lt, np.array([zz]))[0]
            if zz > lt - 0.02: Rb += 0.006   # de rand bovenaan de laars
            if rr > 1e-4: v = v / rr * max(rr + 0.006, Rb); X[i, 0], X[i, 1] = ax.x + v.x, ax.y + v.y
        else:
            X[i] = X0[i] + Nn[i] * 0.010
        if X[i, 2] < zoolMin + 0.004: X[i, 2] = max(X[i, 2], zoolMin - 0.002)

for _ in range(8): X, tel = omvat(X)
if os.environ.get('WP_DEBUG'):
    _t = BVHTree.FromPolygons([tuple(x) for x in X], [[v.index for v in f.verts] for f in bm.faces])
    for zz in (0.55, 0.65, 0.75):
        o_ = Vector((-0.5, yc, zz)); hs = []
        while True:
            h_ = _t.ray_cast(o_, Vector((1, 0, 0)), 1.0)
            if h_[0] is None: break
            hs.append(round(h_[0].x, 3)); o_ = h_[0] + Vector((0.0005, 0, 0))
        print('doorsnede pak eind', zz, hs)
print('nagemeten', namet(X, 0.006), 'punten naar buiten geduwd; lijf binnen 6 mm of buiten het pak', tel, '; echt erbuiten', len(UITSTEEK), 'max', round(max(UITSTEEK + [0]) * 1000, 1), 'mm')
if os.environ.get('WP_DEBUG'): print(sorted(UITP, key=lambda q: -q[3])[:40])
# de bovenrand recht afgesneden (geen kartels van de voxels)
for i in np.nonzero(rand)[0]:
    if abs(X[i, 2] - snede(X[i, 0], X[i, 1])) < 0.03: X[i, 2] = snede(X[i, 0], X[i, 1])
RAND = float(min(X[i, 2] for i in np.nonzero(rand)[0] if X[i, 2] > M['ztV'] - 0.2))   # laagste punt van de bovenrand: daaronder verbergt het spel het lijf
for v, x in zip(bm.verts, X): v.co = x
bm.normal_update()

# ---------- 4. schouderbanden ----------
bvhP = BVHTree.FromBMesh(bm)
bd = P['band']; Bb = bd['breed']
def raak(o, r_):
    hs = [h for h in (bvhB.ray_cast(o, r_), bvhP.ray_cast(o, r_)) if h[0] is not None]
    return min(hs, key=lambda h: h[3]) if hs else (None, None, None, None)
banden = []   # lijst van (punten, normalen, bronpunten)
xs = 0.118
for s in (1, -1):
    xf = s * 0.085 if bd['soort'] == 'elastiek' else s * 0.10
    xb = -s * 0.06 if bd.get('kruis') else s * 0.10
    zc = M['ztV'] - 0.045; C0 = Vector((0, yc, zc))
    pts, nrs, afst = [], [], []
    for j in range(0, 61):
        th = math.pi * j / 60
        x = xf + (xs * s - xf) * math.sin(th) if th <= math.pi / 2 else xs * s + (xb - xs * s) * (1 - math.sin(th))
        zcj = zc if th <= math.pi / 2 else (M['ztA'] - 0.045)
        C = Vector((x, yc, zcj)); r_ = Vector((0, -math.cos(th), math.sin(th)))
        loc, nor, fi, dist = raak(C + r_ * 0.8, -r_)
        if loc is None: continue
        pts.append((C, r_)); nrs.append(nor); afst.append((loc - C).length)
    af = np.array(afst); af = np.convolve(np.pad(af, 3, mode='edge'), np.ones(7) / 7, mode='valid')
    af = np.maximum(af, np.array(afst))   # nooit dieper dan het oppervlak
    Q = [C + r_ * (a_ + 0.004 + (0.003 if s < 0 else 0)) for (C, r_), a_ in zip(pts, af)]
    banden.append((Q, nrs))

def lint(bm, Q, nrs, breed, v0, v1):
    L = 0; uv = bm.loops.layers.uv.verify(); rijen = []
    for i, q in enumerate(Q):
        t = (Q[min(i + 1, len(Q) - 1)] - Q[max(i - 1, 0)]).normalized(); b = t.cross(nrs[i]).normalized() * breed / 2
        if i: L += (Q[i] - Q[i - 1]).length
        rijen.append((bm.verts.new(q - b), bm.verts.new(q + b), L))
    for (a1, b1, l1), (a2, b2, l2) in zip(rijen, rijen[1:]):
        f = bm.faces.new((a1, a2, b2, b1))
        for lp, (u, v) in zip(f.loops, ((l1, v0), (l2, v0), (l2, v1), (l1, v1))): lp[uv].uv = (0.01 + u * 0.98, v)
    return [x for r_ in rijen for x in r_[:2]]
def blokje(bm, c, nr, t, maat):   # een gesp: plat doosje op de band
    b = t.cross(nr).normalized(); t = nr.cross(b).normalized(); uv = bm.loops.layers.uv.verify(); vs = []
    for dx in (-1, 1):
        for dy in (-1, 1):
            for dz in (0, 1): vs.append(bm.verts.new(c + b * dx * maat[0] / 2 + t * dy * maat[1] / 2 + nr * (0.002 + dz * maat[2])))
    for idx in ((0, 2, 6, 4), (1, 5, 7, 3), (0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6)):
        f = bm.faces.new([vs[i] for i in idx])
        for lp in f.loops: lp[uv].uv = (0.03, 1 - 110 / 1024)
    return vs

# ---------- 6. UV van het pak (vlakke projectie, dezelfde som als textuur.py) ----------
uv = bm.loops.layers.uv.verify()
for f in bm.faces:
    voor = f.normal.y < -0.25 or (f.normal.y < 0.25 and f.calc_center_median().y < yc)
    for lp in f.loops:
        x, z_ = lp.vert.co.x, lp.vert.co.z
        col = (256 + x * 640) if voor else (768 - x * 640); row = 1023 - z_ * 640
        lp[uv].uv = (col / 1024, 1 - row / 1024)
npak = len(bm.verts)
r0, r1 = 8, 56
extra = []
for Q, nrs in banden:
    extra += lint(bm, Q, nrs, Bb, 1 - r1 / 1024, 1 - r0 / 1024)
    if bd.get('gesp'):
        i = next(k for k, q in enumerate(Q) if q.z > M['ztV'] + 0.03)
        extra += blokje(bm, Q[i], nrs[i], (Q[i + 1] - Q[i - 1]).normalized(), (Bb + 0.01, 0.028, 0.006))
bm.verts.ensure_lookup_table()

# ---------- 5. huidgewichten: van het dichtstbijzijnde stukje lijf ----------
def gewichten(p):
    loc, nor, fi, dist = bvhW.find_nearest(Vector(p))
    f = bmW.faces[fi]; vs = [v.index for v in f.verts]; ds = np.array([(bmW.verts[k].co - loc).length for k in vs]) + 1e-4
    w = (1 / ds) / (1 / ds).sum(); return (Wb[vs] * w[:, None]).sum(axis=0)
Wp = np.zeros((len(bm.verts), len(groepen)), np.float32)
for i, v in enumerate(bm.verts):
    Wp[i] = gewichten(X0[i] if i < npak else v.co[:])
# de benen (2-12): tussen laarsrand en kruis niet van het dichtstbijzijnde stukje lijf (dat gaf scheuren achter knie en dij), maar van de botten
# zelf: dijbeen boven, scheenbeen onder, met een zachte overgang van 11 cm om de knie; naar het kruis en de laarzen toe weer de gewone gewichten.
# Daarna alles een paar keer met de buren gemiddeld, zodat de stof geleidelijk rekt in plaats van op één naad open te gaan.
def ss(a_, b_, x): t_ = np.clip((x - a_) / (b_ - a_), 0, 1); return t_ * t_ * (3 - 2 * t_)
gi_ = {g: j for j, g in enumerate(groepen)}; kz = bz('DEF-shin.L').z
for i in range(npak):
    x0, z0 = X0[i, 0], X0[i, 2]
    b_ = ss(ZK + 0.01, ZK - 0.08, z0) * ss(lt - 0.02, lt + 0.04, z0)
    if b_ <= 0: continue
    k = 'L' if x0 > 0 else 'R'; g = np.zeros(len(groepen), np.float32); ws_ = ss(kz + 0.055, kz - 0.055, z0)
    g[gi_[f'DEF-shin.{k}']] = ws_; g[gi_[f'DEF-thigh.{k}']] = 1 - ws_
    Wp[i] = b_ * g + (1 - b_) * Wp[i]
# het kruis zelf (midden tussen de benen, de onderste 12 cm): half heup, een kwart elk dijbeen, zodat de stof daar meegaat met beide benen
# en niet op de middellijn openscheurt als de benen uit elkaar gaan
for i in range(npak):
    c_ = ss(0.04, 0.0, abs(X0[i, 0])) * ss(ZK - 0.13, ZK - 0.04, X0[i, 2]) * ss(ZK + 0.08, ZK + 0.02, X0[i, 2])
    if c_ <= 0: continue
    g = np.zeros(len(groepen), np.float32); g[gi_['DEF-hips']] = 0.5; g[gi_['DEF-thigh.L']] = 0.25; g[gi_['DEF-thigh.R']] = 0.25
    Wp[i] = c_ * g + (1 - c_) * Wp[i]
Ep = E[(E[:, 0] < npak) & (E[:, 1] < npak)]; dp = np.bincount(Ep.ravel(), minlength=npak).astype(np.float32)[:, None]
for _ in range(4):
    s_ = np.zeros((npak, len(groepen)), np.float32); np.add.at(s_, Ep[:, 0], Wp[Ep[:, 1]]); np.add.at(s_, Ep[:, 1], Wp[Ep[:, 0]])
    Wp[:npak] = np.where(dp > 0, 0.5 * Wp[:npak] + 0.5 * s_ / np.maximum(dp, 1), Wp[:npak])
# vier grootste, opnieuw naar 1
idx = np.argsort(-Wp, axis=1)[:, :4]; W4 = np.zeros_like(Wp)
for i in range(len(Wp)): W4[i, idx[i]] = Wp[i, idx[i]]
W4 /= W4.sum(axis=1, keepdims=True) + 1e-9

pakme = bpy.data.meshes.new(f"Waadpak_{P['naam']}"); bm.to_mesh(pakme)
pak = bpy.data.objects.new(f"Waadpak_{P['naam']}", pakme); bpy.context.scene.collection.objects.link(pak)
for p_ in pakme.polygons: p_.use_smooth = True
vg = {g: pak.vertex_groups.new(name=g) for g in groepen if g in B}
for gi, g in enumerate(groepen):
    if g not in vg: continue
    nz = np.nonzero(W4[:, gi] > 1e-4)[0]
    for i in nz: vg[g].add([int(i)], float(W4[i, gi]), 'REPLACE')
print('pak', len(pakme.vertices), 'punten', sum(len(p_.vertices) - 2 for p_ in pakme.polygons), 'driehoeken')

# ---------- textuur en materiaal ----------
png = os.path.join(WERK, f"waadpak-{P['naam']}.png")
M['plooien'], M['plooienRomp'] = plooien, plooienRomp
subprocess.run(['python', os.path.join(HIER, 'textuur.py'), json.dumps(P), json.dumps(M), png], check=True)
mat = bpy.data.materials.new(f"waadpak_{P['naam']}"); mat.use_nodes = True; mat.use_backface_culling = False
bsdf = mat.node_tree.nodes['Principled BSDF']; im = mat.node_tree.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(png)
mat.node_tree.links.new(im.outputs['Color'], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 0.85 if P['stof'] == 'neopreen' else 0.5
pakme.materials.append(mat)
pak.parent = A; am = pak.modifiers.new('Armature', 'ARMATURE'); am.object = A
pak['rand'] = round(RAND, 4); pak['kleding'] = 'waadpak'   # glTF extras -> userData in three (src/kleding.js)

def exporteer(pad, objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=pad, export_format='GLB', use_selection=True, export_yup=True, export_image_format='WEBP', export_image_quality=85,
                              export_animations=False, export_skins=True, export_def_bones=False, export_apply=False, export_morph=False, export_extras=True)
for pb in A.pose.bones: pb.custom_shape = None   # de botvorm (Icosphere) hoort niet in het bestand
for o in list(bpy.data.objects):
    if o not in (A, pak): bpy.data.objects.remove(o)
exporteer(UIT, [A, pak])
json.dump(M, open(os.path.join(WERK, f"maten-{P['naam']}.json"), 'w'), indent=1)

# ---------- 7. hangend over een railing ----------
hm = pakme.copy(); hm.name = f"Waadpak_{P['naam']}_hangend"
bmH = bmesh.new(); bmH.from_mesh(hm)
v0 = heup + 0.06          # vouw in de taille
R = 0.035                 # straal van de railing + stof
pts = np.array([v.co[:] for v in bmH.verts])
flatK = 0.30 + 0.70 * (1 - stap(lt + 0.02, lt + 0.12, pts[:, 2]))   # leeg pak wordt plat; laarzen blijven rond
w = (pts[:, 1] - yc) * flatK
wmax = float(np.percentile(w[pts[:, 2] > lt + 0.15], 99))
dik = float(np.percentile(-w[pts[:, 2] > lt + 0.15], 99)) + wmax
Rm = R + dik / 2
random.seed(5)
for i, v in enumerate(bmH.verts):
    x, y, zz = pts[i]; rho = R + (wmax - w[i])
    if zz <= v0:
        Y = -rho; Z = -(v0 - zz)
    else:
        th = (zz - v0) / Rm
        if th <= math.pi: Y = -rho * math.cos(th); Z = rho * math.sin(th)
        else: Y = rho; Z = -(zz - v0 - math.pi * Rm)
    v.co = Vector((x, Y, Z + 0.004 * math.sin(x * 40 + zz * 17)))
laag = min(v.co.z for v in bmH.verts)
for v in bmH.verts: v.co.z -= laag
bmH.to_mesh(hm); bmH.free()
h = bpy.data.objects.new(hm.name, hm); bpy.context.scene.collection.objects.link(h)
rail = bpy.data.objects.new('railing', None); rail.location = (0, 0, -laag); bpy.context.scene.collection.objects.link(rail)
rail.empty_display_type = 'ARROWS'
print('hangend: railing op', round(-laag, 3), 'm boven de laarszolen')
for o in list(bpy.data.objects):
    if o not in (h, rail): bpy.data.objects.remove(o)
exporteer(UITH, [h, rail])
print('KLAAR', UIT, UITH)
