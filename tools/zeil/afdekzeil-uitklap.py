# blender -b -P tools/zeil/afdekzeil-uitklap.py -- <uit.glb> [--cache <map>] [--test]
# Het witte afdekzeil 3 x 4 m (hetzelfde als afdekzeil.glb en afdekzeil-gevouwen.glb) dat je zelf uitklapt en weer opvouwt.
# Eén doek met een skelet: per baan van de vouw een scharnierbot (10 banen langs z, daaronder per z-baan 7 banen langs x,
# aan beide einden van de z-baan een eigen rij zodat het doek kan torderen). De rusthouding is het uitgespreide zeil.
#   clip "uitklappen": van het gevouwen pak (37,5 x 40 x 2,8 cm) tot het uitgespreide zeil; opvouwen = dezelfde clip achteruit.
#   botten "speler", "kijk", "greepL", "greepR": waar de speler staat, waarheen hij kijkt en waar zijn polsen zijn.
#   morph targets "relief-1".."relief-4": de kreukels, plooien en vouwlijnen van het liggende zeil per paar banen
#     (uit dezelfde stofsimulatie als afdekzeil.py); het spel zet ze aan als die banen plat liggen.
#   extras "tijdlijn" (op het skelet): JSON met duur, greep (wanneer hij vasthoudt), relief (wanneer de kreukels komen), klap (geluid).
# De beweging zelf staat in uitklap_beweging.py. Daarna: tools/zeil/bouw-uitklap.sh (texturen naar webp, meshopt).
import bpy, bmesh, sys, os, math, time, json
import numpy as np
from mathutils import Vector, Matrix, Quaternion

HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
import uitklap_beweging as U
ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT = ARGS[0]; TEST = '--test' in ARGS
CACHE = ARGS[ARGS.index('--cache') + 1] if '--cache' in ARGS else None
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
sc = bpy.context.scene
rng = np.random.default_rng(3)
def P(x, y, z): return Vector((x, -z, y))       # spel-assen -> Blender

BX, BZ, ZOOM, TEGEL = 3.0, 4.0, U.ZOOM, 0.432
OOG_IN, OOG_HOEK = 0.018, 0.026

# ---------- materialen (als afdekzeil.py) ----------
def beeld(naam, kleur=True):
    im = bpy.data.images.load(os.path.join(HIER, 'stof', naam))
    if not kleur: im.colorspace_settings.name = 'Non-Color'
    return im
KLEUR, NORMAAL, RUW = beeld('weefsel-kleur.jpg'), beeld('weefsel-normaal.jpg', False), beeld('weefsel-ruw.jpg', False)
def mat(naam, kleur, rough=0.5, metal=0.0, textuur=False, nsterkte=1.0):
    m = bpy.data.materials.new(naam); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*kleur, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if textuur:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = KLEUR
        if kleur != (1, 1, 1):
            mu = nt.nodes.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs['Factor'].default_value = 1
            nt.links.new(t.outputs['Color'], mu.inputs['A']); mu.inputs['B'].default_value = (*kleur, 1)
            nt.links.new(mu.outputs['Result'], b.inputs['Base Color'])
        else: nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        r = nt.nodes.new('ShaderNodeTexImage'); r.image = RUW; sp = nt.nodes.new('ShaderNodeSeparateColor')
        nt.links.new(r.outputs['Color'], sp.inputs['Color']); nt.links.new(sp.outputs['Green'], b.inputs['Roughness'])
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = NORMAAL; nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = nsterkte
        nt.links.new(n.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    m.use_backface_culling = False          # dubbelzijdig: omgeklapte banen laten de onderkant zien
    return m
MATS = [mat('zeil', (0.885, 0.895, 0.9), textuur=True), mat('zoom', (1, 1, 1), textuur=True, nsterkte=0.6),
        mat('aluminium', (0.80, 0.80, 0.79), rough=0.28, metal=1.0), mat('gat', (0.05, 0.055, 0.04), rough=0.9)]

# ---------- 1. het reliëf: de stofsimulatie van afdekzeil.py (zelfde zaad), alleen de vouwlijnen in de richting van déze vouw ----------
def simuleer(STAP=0.03):
    def lijnen(L):
        n = max(2, round((L - 2 * ZOOM) / STAP)); return np.concatenate([[0.0], np.linspace(ZOOM, L - ZOOM, n + 1), [L]])
    XS, ZS = lijnen(BX), lijnen(BZ); NX, NZ = len(XS), len(ZS)
    pollen = [(rng.uniform(-1.9, 1.9), rng.uniform(-2.4, 2.4), rng.uniform(0.08, 0.35), rng.uniform(0.006, 0.03)) for _ in range(70)]
    def grond(x, z):
        h = 0.012 * math.sin(x * 1.3 + 0.4) * math.sin(z * 0.9 + 1.1)
        for (px, pz, r, a) in pollen: h += a * math.exp(-((x - px) ** 2 + (z - pz) ** 2) / (r * r))
        return h
    def obj(naam, bm):
        me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o); return o
    bm = bmesh.new(); gs = 0.03; gx, gz = int(4.0 / gs), int(5.0 / gs)
    GV = [[bm.verts.new(P(-2.0 + i * gs, grond(-2.0 + i * gs, -2.5 + j * gs), -2.5 + j * gs)) for i in range(gx + 1)] for j in range(gz + 1)]
    for j in range(gz):
        for i in range(gx): bm.faces.new((GV[j][i], GV[j + 1][i], GV[j + 1][i + 1], GV[j][i + 1]))
    gr = obj('grond', bm)
    gr.modifiers.new('botsing', 'COLLISION'); gr.collision.thickness_outer = 0.006; gr.collision.cloth_friction = 8; gr.collision.damping = 0.9
    golven = [(rng.uniform(0.6, 2.2), rng.uniform(0, math.pi), rng.uniform(0, 6.28), rng.uniform(0.01, 0.035)) for _ in range(7)] + [(rng.uniform(1.5, 3.0), rng.uniform(0, math.pi), rng.uniform(0, 6.28), 0.03) for _ in range(2)]
    VOUW_X, VOUW_Z, VOUW_H, VOUW_B = BX / 8, BZ / 10, 0.02, 0.05
    # vouw k (tussen baan k en k+1): oneven = baan k+1 is er bovenop gevouwen (dalvouw, blijft laag), even = eronder (bergvouw, staat op)
    def vouw(d, k): return (-1 if k % 2 else 1) * VOUW_H * max(0.0, 1 - abs(d) / VOUW_B) ** 1.5
    def golf(x, z):
        h = sum(a * math.sin(k * (x * math.cos(t) + z * math.sin(t)) + f) for (k, t, f, a) in golven)
        kx = round(x / VOUW_X); kz = round(z / VOUW_Z)
        if 0 < kx < 8: h += vouw(x - kx * VOUW_X, kx)
        if 0 < kz < 10: h += 0.7 * vouw(z - kz * VOUW_Z, kz)
        e = min(x, BX - x, z, BZ - z)
        h += (0.012 + 0.012 * math.sin(x * 2.3 + z * 1.7) + 0.008 * math.sin(x * 5.1 - z * 4.3)) * math.exp(-e / 0.07)
        return h
    bm = bmesh.new()
    V = [[bm.verts.new(P(XS[i] - BX / 2, 0.07 + golf(XS[i], ZS[j]), ZS[j] - BZ / 2)) for i in range(NX)] for j in range(NZ)]
    for j in range(NZ - 1):
        for i in range(NX - 1): bm.faces.new((V[j][i], V[j + 1][i], V[j + 1][i + 1], V[j][i + 1]))
    zeil = obj('simzeil', bm)
    rand = [j * NX + i for j in range(NZ) for i in range(NX) if i in (0, 1, NX - 2, NX - 1) or j in (0, 1, NZ - 2, NZ - 1)]
    vg = zeil.vertex_groups.new(name='zoom'); vg.add(rand, 1.0, 'REPLACE')
    c = zeil.modifiers.new('stof', 'CLOTH'); st = c.settings
    st.quality = 8; st.mass = 0.3; st.air_damping = 1.0
    st.tension_stiffness = st.compression_stiffness = 40; st.shear_stiffness = 20
    st.bending_stiffness = 0.4; st.vertex_group_bending = 'zoom'; st.bending_stiffness_max = 2.0
    st.shrink_min = -0.015
    cs = c.collision_settings; cs.collision_quality = 4; cs.distance_min = 0.003; cs.use_self_collision = False
    FR = 100; c.point_cache.frame_start, c.point_cache.frame_end = 1, FR; sc.frame_start, sc.frame_end = 1, FR
    t0 = time.time()
    for f in range(1, FR + 1):
        sc.frame_set(f)
        if f % 20 == 0: print('stof: beeld', f, '%.0f s' % (time.time() - t0), flush=True)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(zeil.evaluated_get(dg))
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3).astype(float)
    bpy.data.objects.remove(gr); bpy.data.objects.remove(zeil)
    co[:, 2] -= co[:, 2].min(); mid = (co[:, :2].max(0) + co[:, :2].min(0)) / 2; co[:, :2] -= mid
    co[:, 0] *= BX / np.ptp(co[:, 0]); co[:, 1] *= BZ / np.ptp(co[:, 1])
    return XS, ZS, co.reshape(NZ, NX, 3)
if CACHE and os.path.exists(os.path.join(CACHE, 'relief.npz')):
    d = np.load(os.path.join(CACHE, 'relief.npz')); SX, SZ, SG = d['XS'], d['ZS'], d['G']
else:
    SX, SZ, SG = simuleer()
    if CACHE: os.makedirs(CACHE, exist_ok=True); np.savez(os.path.join(CACHE, 'relief.npz'), XS=SX, ZS=SZ, G=SG)
print('relief: hoogte tot %.3f m' % SG[:, :, 2].max())
def sample(u, v):                              # de gesimuleerde vorm op rustplek (u langs x, v langs z, vanaf de hoek), Blender-assen
    i = int(np.clip(np.searchsorted(SX, u) - 1, 0, len(SX) - 2)); j = int(np.clip(np.searchsorted(SZ, v) - 1, 0, len(SZ) - 2))
    fu = (u - SX[i]) / (SX[i + 1] - SX[i]); fv = (v - SZ[j]) / (SZ[j + 1] - SZ[j])
    return SG[j, i] * (1 - fu) * (1 - fv) + SG[j, i + 1] * fu * (1 - fv) + SG[j + 1, i] * (1 - fu) * fv + SG[j + 1, i + 1] * fu * fv

# ---------- 2. het doek: plat raster, 8 x 8 vakjes per baan, met de zoom als eigen strook ----------
# (80 losse vakken: op elke vouw liggen de punten dubbel, zie uitklap_beweging.raster)
co, VI, VJ, VF, VIER = U.raster()
verts = [tuple(P(*c)) for c in co]; faces = [tuple(int(v) for v in q) for q in VIER]; fmat = []
for q in VIER:
    m = co[q].mean(0); fmat.append(1 if min(m[0] + 1.5, 1.5 - m[0], m[2] + 2, 2 - m[2]) < ZOOM else 0)
relief = [np.array(sample(c[0] + 1.5, c[2] + 2.0)) - np.array(P(*c)) for c in co]
paar = [min(4, int((c[0] + 1.5) / (2 * U.BW) + 1e-6) + 1) for c in co]   # een vouw tussen twee paren hoort bij het latere paar (daar ligt de stapel nog op)
vb_i, vb_j, vb_f = list(VI), list(VJ), list(VF)
# ---------- aluminium ogen: aan beide kanten van het doek een ring en het donkere gat (het zeil klapt om, je ziet beide kanten) ----------
plekken = set()
for x in (OOG_HOEK, 1.0, 2.0, BX - OOG_HOEK):
    for v in (OOG_IN, BZ - OOG_IN): plekken.add((x, v))
for z in (OOG_HOEK, 1.0, 2.03, 3.0, BZ - OOG_HOEK):          # 2,03 i.p.v. 2,00: een oog ligt niet óp een vouw (z-vouw 5|6 ligt op 2,00 m)
    for u in (OOG_IN, BX - OOG_IN): plekken.add((u, z))
plekken = sorted({(round(u if (min(u, BX - u) > 0.03 or min(v, BZ - v) > 0.03) else (OOG_HOEK if u < 1 else BX - OOG_HOEK), 4),
                   round(v if (min(u, BX - u) > 0.03 or min(v, BZ - v) > 0.03) else (OOG_HOEK if v < 1 else BZ - OOG_HOEK), 4)) for (u, v) in plekken})
SEG = 16; OPROF = [(0.0055, 0.0008), (0.0066, 0.0016), (0.0100, 0.0014), (0.0126, 0.0007)]
for (u, v) in plekken:
    x, z = u - 1.5, v - 2.0; i = min(8, int(u / U.BW) + 1); j = min(10, int(v / U.BD) + 1); f = (z - (-2 + (j - 1) * U.BD)) / U.BD
    rel = np.array(sample(u, v)) - np.array(P(x, 0, z)); pr = min(4, (i - 1) // 2 + 1)
    def punt(r, h, s):
        verts.append(tuple(P(x + r * math.cos(2 * math.pi * s / SEG), h, z + r * math.sin(2 * math.pi * s / SEG))))
        relief.append(rel); paar.append(pr); vb_i.append(i); vb_j.append(j); vb_f.append(f); return len(verts) - 1
    for kant in (1, -1):
        ringen = [[punt(r, h * kant, s) for s in range(SEG)] for (r, h) in OPROF]
        for q in range(len(OPROF) - 1):
            for s in range(SEG):
                vl = (ringen[q][s], ringen[q + 1][s], ringen[q + 1][(s + 1) % SEG], ringen[q][(s + 1) % SEG]); faces.append(vl if kant > 0 else vl[::-1]); fmat.append(2)
        gat = [punt(0.0057, 0.0005 * kant, s) for s in range(SEG)]; faces.append(tuple(gat[::-1]) if kant > 0 else tuple(gat)); fmat.append(3)
relief = np.array(relief); relief[:, 2] = np.maximum(relief[:, 2], 0); NV = len(verts)
me = bpy.data.meshes.new('zeil'); me.from_pydata(verts, [], faces); me.update()
for m in MATS: me.materials.append(m)
me.polygons.foreach_set('material_index', fmat); me.polygons.foreach_set('use_smooth', [True] * len(faces))
uvl = me.uv_layers.new(name='UV')
for p in me.polygons:
    for li in p.loop_indices:
        c = me.vertices[me.loops[li].vertex_index].co; uvl.data[li].uv = ((c.x + 1.5) / TEGEL + (0.37 if p.material_index == 1 else 0), (2.0 + c.y) / TEGEL + (0.21 if p.material_index == 1 else 0))
zeil = bpy.data.objects.new('zeil', me); sc.collection.objects.link(zeil)
zeil.shape_key_add(name='Basis'); basis = np.array(verts)
for k in range(1, 5):
    sk = zeil.shape_key_add(name='relief-%d' % k); sk.data.foreach_set('co', (basis + relief * (np.array(paar) == k)[:, None]).ravel()); sk.value = 0
tri = sum(len(p.vertices) - 2 for p in me.polygons); print('driehoeken', tri, 'punten', NV, 'ogen', len(plekken))

# ---------- 3. het skelet ----------
arm_d = bpy.data.armatures.new('skelet'); arm = bpy.data.objects.new('afdekzeil-uitklap', arm_d); sc.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
def bot(naam, kop, ouder=None):
    b = arm_d.edit_bones.new(naam); b.head = kop; b.tail = kop + Vector((0, 0, 0.05)); b.roll = 0
    if ouder: b.parent = arm_d.edit_bones[ouder]
    return naam
zn = lambda j: 'z%02d' % j
xn = lambda i, j, s: 'x%02d_%02d%s' % (i, j, 'ab'[s])
bot(zn(1), P(-1.3125, 0, -2))
for j in range(2, 11): y0, z0 = U.as_z(j); bot(zn(j), P(-1.3125, y0, z0), zn(j - 1))
for j in range(1, 11):
    for s in (0, 1):
        for i in range(2, 9): x0, y0 = U.as_x(i); bot(xn(i, j, s), P(x0, y0, -2 + (j - 1 + s) * U.BD), zn(j) if i == 2 else xn(i - 1, j, s))
HULP = ('speler', 'kijk', 'greepL', 'greepR')
for n in HULP: bot(n, Vector((0, 0, 0)))
bpy.ops.object.mode_set(mode='OBJECT')
for b in arm_d.bones: b.use_deform = b.name not in HULP
RUST = {b.name: b.matrix_local.copy() for b in arm_d.bones}
# gewichten: binnen een z-baan lineair tussen station a en b; over een vouw heen star
gr = {}
def gewicht(naam, idx, w):
    for v, ww in zip(idx, w):
        if ww > 1e-4: gr.setdefault(naam, zeil.vertex_groups.new(name=naam) if naam not in gr else gr[naam]).add([int(v)], float(ww), 'REPLACE')
vb_i, vb_j, vb_f = np.array(vb_i), np.array(vb_j), np.array(vb_f)
for v in range(NV):
    i, j, f = int(vb_i[v]), int(vb_j[v]), float(vb_f[v])
    if i == 1: gewicht(zn(j), [v], [1.0])
    else: gewicht(xn(i, j, 0), [v], [1 - f]); gewicht(xn(i, j, 1), [v], [f])
zeil.parent = arm; md = zeil.modifiers.new('skelet', 'ARMATURE'); md.object = arm

# ---------- 4. de beweging ----------
B = U.beweging(); TZ, TX = U.kinematica(B); S = U.speler(B, TX); N = B['N']
sc.render.fps = U.FPS; sc.frame_start = 0; sc.frame_end = N - 1
act = bpy.data.actions.new('uitklappen'); arm.animation_data_create(); arm.animation_data.action = act
try:                                            # Blender 4.4+/5.x: acties met lagen en slots
    slot = act.slots.new(id_type='OBJECT', name='zeil'); arm.animation_data.action_slot = slot
    strip = act.layers.new('laag').strips.new(type='KEYFRAME'); kanalen = strip.channelbag(slot, ensure=True).fcurves
except AttributeError: kanalen = act.fcurves
fr = np.arange(N, dtype=float)
def curve(pad, index, waarden):
    fc = kanalen.new(pad, index=index); fc.keyframe_points.add(N)
    fc.keyframe_points.foreach_set('co', np.stack([fr, waarden], 1).ravel()); fc.keyframe_points.foreach_set('interpolation', [1] * N); fc.update()
def scharnier(naam, as_bl, hoek):               # draaiing om een vaste as (door de kop van het bot): quaternion in botruimte
    for pb in (arm.pose.bones[naam],): pb.rotation_mode = 'QUATERNION'
    if np.ptp(hoek) < 1e-7 and abs(hoek[0]) < 1e-7: return
    a = RUST[naam].to_3x3().transposed() @ Vector(as_bl); q = np.stack([np.cos(hoek / 2)] + [a[k] * np.sin(hoek / 2) for k in range(3)], 1)
    for k in range(4): curve('pose.bones["%s"].rotation_quaternion' % naam, k, q[:, k])
for j in range(2, 11): scharnier(zn(j), (1, 0, 0), U.hoek_z(j, B['phi'][:, j]))
for j in range(1, 11):
    for s in (0, 1):
        for i in range(2, 9): scharnier(xn(i, j, s), (0, -1, 0), U.hoek_x(i, B['psi'][:, i, j - 1, s]))
for n in HULP:
    arm.pose.bones[n].rotation_mode = 'QUATERNION'; R = RUST[n].to_3x3().transposed()
    loc = np.array([tuple(R @ P(*p)) for p in S[n]])
    for k in range(3): curve('pose.bones["%s"].location' % n, k, loc[:, k])
arm['tijdlijn'] = json.dumps(U.extra())
print('beweging: %d beelden, %.2f s' % (N, U.DUUR))

# ---------- 5. controle: klopt het skelet met de rekensom, komt er niets door de grond? ----------
if TEST:
    p_i, p_j, p_f = vb_i, vb_j, vb_f; rust = np.array([[v[0], v[2], -v[1]] for v in verts]); fout = 0; laag = (9, 0)
    for n in list(range(0, N, 6)) + [N - 1]:
        sc.frame_set(n); dg = bpy.context.evaluated_depsgraph_get(); em = zeil.evaluated_get(dg).data
        q = np.empty(NV * 3, np.float32); em.vertices.foreach_get('co', q); q = q.reshape(-1, 3); q = np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1)
        r = U.skin(B, TZ, TX, rust, p_i, p_j, p_f, n); fout = max(fout, np.abs(q - r).max())
        if q[:, 1].min() < laag[0]: laag = (q[:, 1].min(), n)
        if n in (0, N - 1): print('TEST beeld %d: maat %s, hoogte %.4f' % (n, np.round(np.ptp(q, 0)[[0, 2]], 4), np.ptp(q[:, 1])))
    print('TEST skelet tegenover rekensom: grootste verschil %.3f mm; laagste punt %.2f mm (beeld %d)' % (fout * 1000, laag[0] * 1000, laag[1]))
    sc.frame_set(N - 1)
    for sk in zeil.data.shape_keys.key_blocks[1:]: sk.value = 1
    dg = bpy.context.evaluated_depsgraph_get(); em = zeil.evaluated_get(dg).data; q = np.empty(NV * 3, np.float32); em.vertices.foreach_get('co', q); q = q.reshape(-1, 3)
    print('TEST uitgespreid met relief: maat %.3f x %.3f m, hoogte %.3f tot %.3f m' % (np.ptp(q[:, 0]), np.ptp(q[:, 1]), q[:, 2].min(), q[:, 2].max()))
    for sk in zeil.data.shape_keys.key_blocks[1:]: sk.value = 0

# ---------- 6. exporteren ----------
sc.frame_set(0)
for o in sc.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_image_format='JPEG', export_jpeg_quality=90,
    export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True, export_optimize_animation_size=True, export_optimize_animation_keep_anim_armature=False,
    export_skins=True, export_morph=True, export_morph_normal=True, export_extras=True, export_def_bones=False)
print('klaar', OUT)
