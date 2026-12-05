# blender -b -P tools/mat/onthaakmat.py -- <uit.glb> [--cache <map>]
# De onthaakmat (Bob 4-12, ref/onthaakmat-1..4.jpg): een donkere, glanzende mat van 2,60 x 1,25 m van PVC-gecoat weefsel, met kreukels,
# en een wit meetlint (cm-streepjes, getallen om de 10 cm) langs de lange rand aan de +x-kant. Geen merklogo's.
# Zo gemaakt, net als het afdekzeil (tools/zeil/afdekzeil-uitklap.py):
#  1. een raster van de mat valt met wat golving (Blender-stofsimulatie) op licht hobbelig gras; de zoom is stijver;
#  2. het doek zelf is een plat raster (2 cm langs de lengte, zodat het mooi oprolt); de gesimuleerde vorm gaat erin als morph target "relief";
#  3. de fijne kreukels en het weefsel zitten in een naadloze textuur (tools/mat/textuur.py), de opdruk van het lint in lint.png (tweede UV-kaart "lint").
# Het oprollen en uitrollen doet het spel zelf (src/onthaakmat.js): het legt elk punt van het platte raster op een spiraal; zo kan de mat
# ook half open liggen en zie je hem rollen. Rusthouding hier: plat, midden op x = 0, z = 0, het kopeinde (0 cm) op z = -1,30.
# Assen: spel-assen (x, y omhoog, z) -> Blender (x, -z, y); de glTF-export maakt er weer Y-omhoog van.
import bpy, bmesh, sys, os, math, time
import numpy as np
from mathutils import Vector

ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT = ARGS[0]; CACHE = ARGS[ARGS.index('--cache') + 1] if '--cache' in ARGS else None
HIER = os.path.dirname(os.path.abspath(__file__))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
sc = bpy.context.scene
rng = np.random.default_rng(5)
def P(x, y, z): return Vector((x, -z, y))

BX, BZ = 1.25, 2.60          # breed (x), lang (z)
ZOOM = 0.025                 # de omgezette rand
LINT = (BX / 2 - ZOOM - 0.135, BX / 2 - ZOOM)   # de strook met de opdruk (x van .. tot)
TEGEL = 0.40                 # meter per textuurtegel (textuur.py)

# ---------- materialen ----------
def beeld(naam, kleur=True):
    im = bpy.data.images.load(os.path.join(HIER, 'stof', naam))
    if not kleur: im.colorspace_settings.name = 'Non-Color'
    return im
KLEUR, NORMAAL, RUW, LINTB = beeld('mat-kleur.jpg'), beeld('mat-normaal.jpg', False), beeld('mat-ruw.jpg', False), beeld('lint.png')
def mat(naam, kleurbeeld, uvkaart='UV'):
    m = bpy.data.materials.new(naam); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = uvkaart
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = kleurbeeld; nt.links.new(uv.outputs['UV'], t.inputs['Vector']); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    r = nt.nodes.new('ShaderNodeTexImage'); r.image = RUW; sp = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(r.outputs['Color'], sp.inputs['Color']); nt.links.new(sp.outputs['Green'], b.inputs['Roughness'])
    n = nt.nodes.new('ShaderNodeTexImage'); n.image = NORMAAL; nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = 1.0
    nt.links.new(n.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    m.use_backface_culling = False          # dubbelzijdig: opgerold zie je de onderkant
    return m
MATS = [mat('mat', KLEUR), mat('lint', LINTB, 'lint')]

# ---------- 1. de stofsimulatie: de mat valt op het gras ----------
def simuleer(STAP=0.03):
    def lijnen(L): n = max(2, round((L - 2 * ZOOM) / STAP)); return np.concatenate([[0.0], np.linspace(ZOOM, L - ZOOM, n + 1), [L]])
    XS, ZS = lijnen(BX), lijnen(BZ); NX, NZ = len(XS), len(ZS)
    pollen = [(rng.uniform(-0.8, 0.8), rng.uniform(-1.5, 1.5), rng.uniform(0.06, 0.25), rng.uniform(0.004, 0.02)) for _ in range(30)]
    def grond(x, z):
        h = 0.008 * math.sin(x * 1.7 + 0.4) * math.sin(z * 1.1 + 1.1)
        for (px, pz, r, a) in pollen: h += a * math.exp(-((x - px) ** 2 + (z - pz) ** 2) / (r * r))
        return h
    def obj(naam, bm):
        me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o); return o
    bm = bmesh.new(); gs = 0.03; gx, gz = int(2.0 / gs), int(3.4 / gs)
    GV = [[bm.verts.new(P(-1.0 + i * gs, grond(-1.0 + i * gs, -1.7 + j * gs), -1.7 + j * gs)) for i in range(gx + 1)] for j in range(gz + 1)]
    for j in range(gz):
        for i in range(gx): bm.faces.new((GV[j][i], GV[j + 1][i], GV[j + 1][i + 1], GV[j][i + 1]))
    gr = obj('grond', bm)
    gr.modifiers.new('botsing', 'COLLISION'); gr.collision.thickness_outer = 0.005; gr.collision.cloth_friction = 8; gr.collision.damping = 0.9
    # golving: hij is net uitgerold (dwars op de lengte nog wat rolgolven) en met de hand rechtgetrokken
    golven = [(rng.uniform(0.8, 2.5), rng.uniform(0, math.pi), rng.uniform(0, 6.28), rng.uniform(0.008, 0.025)) for _ in range(6)]
    def golf(x, z):
        h = sum(a * math.sin(k * (x * math.cos(t) + z * math.sin(t)) + f) for (k, t, f, a) in golven)
        h += 0.02 * max(0.0, math.sin(z * 7.0 + 0.7)) ** 3                     # rolgolven (de mat lag opgerold)
        e = min(x, BX - x, z, BZ - z); h += (0.01 + 0.008 * math.sin(x * 3.1 + z * 2.3)) * math.exp(-e / 0.05)   # de zoom krult iets op
        return h
    bm = bmesh.new()
    V = [[bm.verts.new(P(XS[i] - BX / 2, 0.05 + golf(XS[i], ZS[j]), ZS[j] - BZ / 2)) for i in range(NX)] for j in range(NZ)]
    for j in range(NZ - 1):
        for i in range(NX - 1): bm.faces.new((V[j][i], V[j + 1][i], V[j + 1][i + 1], V[j][i + 1]))
    m_ = obj('simmat', bm)
    rand = [j * NX + i for j in range(NZ) for i in range(NX) if i in (0, 1, NX - 2, NX - 1) or j in (0, 1, NZ - 2, NZ - 1)]
    vg = m_.vertex_groups.new(name='zoom'); vg.add(rand, 1.0, 'REPLACE')
    c = m_.modifiers.new('stof', 'CLOTH'); st = c.settings
    st.quality = 8; st.mass = 0.4; st.air_damping = 1.0
    st.tension_stiffness = st.compression_stiffness = 60; st.shear_stiffness = 30
    st.bending_stiffness = 1.0; st.vertex_group_bending = 'zoom'; st.bending_stiffness_max = 4.0
    st.shrink_min = -0.01
    cs = c.collision_settings; cs.collision_quality = 4; cs.distance_min = 0.003; cs.use_self_collision = False
    FR = 90; c.point_cache.frame_start, c.point_cache.frame_end = 1, FR; sc.frame_start, sc.frame_end = 1, FR
    t0 = time.time()
    for f in range(1, FR + 1):
        sc.frame_set(f)
        if f % 30 == 0: print('stof: beeld', f, '%.0f s' % (time.time() - t0), flush=True)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(m_.evaluated_get(dg))
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3).astype(float)
    bpy.data.objects.remove(gr); bpy.data.objects.remove(m_)
    co[:, 2] -= co[:, 2].min(); mid = (co[:, :2].max(0) + co[:, :2].min(0)) / 2; co[:, :2] -= mid
    co[:, 0] *= BX / np.ptp(co[:, 0]); co[:, 1] *= BZ / np.ptp(co[:, 1])
    return XS, ZS, co.reshape(NZ, NX, 3)
if CACHE and os.path.exists(os.path.join(CACHE, 'relief.npz')):
    d = np.load(os.path.join(CACHE, 'relief.npz')); SX, SZ, SG = d['XS'], d['ZS'], d['G']
else:
    SX, SZ, SG = simuleer()
    if CACHE: os.makedirs(CACHE, exist_ok=True); np.savez(os.path.join(CACHE, 'relief.npz'), XS=SX, ZS=SZ, G=SG)
print('relief: hoogte tot %.3f m' % SG[:, :, 2].max())
def sample(u, v):                              # de gesimuleerde vorm (u langs x, v langs z, vanaf de hoek), Blender-assen
    i = int(np.clip(np.searchsorted(SX, u) - 1, 0, len(SX) - 2)); j = int(np.clip(np.searchsorted(SZ, v) - 1, 0, len(SZ) - 2))
    fu = (u - SX[i]) / (SX[i + 1] - SX[i]); fv = (v - SZ[j]) / (SZ[j + 1] - SZ[j])
    return SG[j, i] * (1 - fu) * (1 - fv) + SG[j, i + 1] * fu * (1 - fv) + SG[j + 1, i] * (1 - fu) * fv + SG[j + 1, i + 1] * fu * fv

# ---------- 2. het platte raster ----------
def deel(a, b, stap): n = max(1, round((b - a) / stap)); return list(np.linspace(a, b, n + 1))
XL = sorted(set(round(v, 5) for v in [-BX / 2] + deel(-BX / 2 + ZOOM, LINT[0], 0.035) + deel(LINT[0], LINT[1], 0.03) + [BX / 2]))
ZL = deel(-BZ / 2, BZ / 2, 0.02)
NX, NZ = len(XL), len(ZL)
bm = bmesh.new(); uv0 = bm.loops.layers.uv.new('UV'); uv1 = bm.loops.layers.uv.new('lint')
VV = [[bm.verts.new(P(XL[i], 0, ZL[j])) for i in range(NX)] for j in range(NZ)]
for j in range(NZ - 1):
    for i in range(NX - 1):
        f = bm.faces.new((VV[j][i], VV[j + 1][i], VV[j + 1][i + 1], VV[j][i + 1]))
        xm = (XL[i] + XL[i + 1]) / 2; f.material_index = 1 if LINT[0] < xm < LINT[1] else 0; f.smooth = True
        for lp in f.loops:
            c = lp.vert.co; x, z = c.x, -c.y
            lp[uv0].uv = (x / TEGEL, z / TEGEL)
            lp[uv1].uv = ((z + BZ / 2) / BZ, 1 - (LINT[1] - x) / (LINT[1] - LINT[0]))
me = bpy.data.meshes.new('onthaakmat'); bm.to_mesh(me); bm.free()
for m in MATS: me.materials.append(m)
mo = bpy.data.objects.new('onthaakmat', me); sc.collection.objects.link(mo)
co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
rel = np.array([sample(c[0] + BX / 2, -c[1] + BZ / 2) for c in co]) - co
mo.shape_key_add(name='Basis'); sk = mo.shape_key_add(name='relief'); sk.data.foreach_set('co', (co + rel).ravel()); sk.value = 0
tri = sum(len(p.vertices) - 2 for p in me.polygons); print('driehoeken', tri, 'punten', len(me.vertices), 'raster', NX, 'x', NZ)
print('relief: dx tot %.3f, dz tot %.3f, dy %.3f..%.3f' % (np.abs(rel[:, 0]).max(), np.abs(rel[:, 1]).max(), rel[:, 2].min(), rel[:, 2].max()))
mo['mat'] = '{"breed": %.3f, "lang": %.3f, "nul": %.3f, "lint": [%.4f, %.4f]}' % (BX, BZ, -BZ / 2 + 0.05, LINT[0], LINT[1])

for o in sc.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_image_format='AUTO',
    export_morph=True, export_morph_normal=False, export_extras=True, export_animations=False)
print('klaar', OUT)
