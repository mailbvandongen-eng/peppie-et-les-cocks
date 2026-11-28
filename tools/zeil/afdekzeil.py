# blender -b -P tools/zeil/afdekzeil.py -- <uit.glb> [rasterstap_m]
# Wit afdekzeil 3 x 4 m (Wovar WV006761: PE-weefsel HDPE/LDPE, ± 110 g/m², aluminium ogen ± 11 mm om de 100 cm),
# plat uitgespreid op het gras. Zo gemaakt:
#  1. een raster van 3 x 4 m met wat golving valt (Blender-stofsimulatie) op een licht hobbelige grond (graspollen),
#     de zoomrand is stijver; daarna gaat de grond weg en ligt het laagste punt op y = 0;
#  2. op het gesimuleerde doek komen: de omgevouwen zoom (3,5 cm, met de ingelaste koord als dikke rand),
#     witte hoekversterkingen (driehoekjes), en 14 aluminium ogen op de echte plek (hoeken + elke meter);
#  3. de fijne structuur (PE-bandjes en kreukels) zit in een naadloze textuur, zie tools/zeil/textuur.py.
# Assen: spel-assen (x rechts, y omhoog, z naar voren) -> Blender (x, -z, y); de glTF-export maakt er weer Y-omhoog van.
# Midden van het zeil op x = 0, z = 0; 3 m langs x, 4 m langs z.
import bpy, bmesh, sys, os, math, time
import numpy as np
from mathutils import Vector, Matrix

ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT = ARGS[0]
STAP = float(ARGS[1]) if len(ARGS) > 1 else 0.03      # rasterstap van de stofsimulatie (m)
HIER = os.path.dirname(os.path.abspath(__file__))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
sc = bpy.context.scene
rng = np.random.default_rng(3)

def P(x, y, z): return Vector((x, -z, y))

# ---------- maten (meter) ----------
BX, BZ = 3.0, 4.0            # zeil
ZOOM = 0.035                 # breedte van de omgevouwen zoom
TEGEL = 0.432                # meter per textuurtegel (zie textuur.py)
OOG_IN = 0.018               # oog: midden van de zoom
OOG_HOEK = 0.026             # hoekoog: iets verder naar binnen (door de hoekversterking)

# ---------- materialen ----------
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
        if kleur != (1, 1, 1):              # kleurfactor: glTF baseColorFactor
            mu = nt.nodes.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs['Factor'].default_value = 1
            nt.links.new(t.outputs['Color'], mu.inputs['A']); mu.inputs['B'].default_value = (*kleur, 1)
            nt.links.new(mu.outputs['Result'], b.inputs['Base Color'])
        else: nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        r = nt.nodes.new('ShaderNodeTexImage'); r.image = RUW; sp = nt.nodes.new('ShaderNodeSeparateColor')
        nt.links.new(r.outputs['Color'], sp.inputs['Color']); nt.links.new(sp.outputs['Green'], b.inputs['Roughness'])
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = NORMAAL; nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = nsterkte
        nt.links.new(n.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    m.use_backface_culling = False          # dubbelzijdig: de opgetilde randen laten de onderkant zien
    return m
DOEK = mat("zeil", (0.885, 0.895, 0.9), textuur=True)          # enkele laag: iets grijziger (laat wat licht door)
ZOOMM = mat('zoom', (1, 1, 1), textuur=True, nsterkte=0.6)        # dubbele laag: witter
HOEK = mat('hoekversterking', (0.96, 0.96, 0.95), rough=0.3)
OOG = mat('aluminium', (0.80, 0.80, 0.79), rough=0.28, metal=1.0)
GAT = mat('gat', (0.05, 0.055, 0.04), rough=0.9)

def obj(naam, bm, m, ouder=None, glad=True, omhoog=False):
    if omhoog:                                # vlakken met de normaal naar boven (anders donker in de glTF)
        bm.normal_update()
        if sum(f.normal.z * f.calc_area() for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o)
    me.materials.append(m); o.parent = ouder
    for p in me.polygons: p.use_smooth = glad
    return o

# ---------- raster: extra lijn op de binnenkant van de zoom ----------
def lijnen(L):
    n = max(2, round((L - 2 * ZOOM) / STAP))
    return np.concatenate([[0.0], np.linspace(ZOOM, L - ZOOM, n + 1), [L]])
XS, ZS = lijnen(BX), lijnen(BZ)
NX, NZ = len(XS), len(ZS)

# ---------- de grond: zacht hobbelig gras (pollen van 10-40 cm, 1-3 cm hoog) ----------
pollen = [(rng.uniform(-1.9, 1.9), rng.uniform(-2.4, 2.4), rng.uniform(0.08, 0.35), rng.uniform(0.006, 0.03)) for _ in range(70)]
def grond(x, z):
    h = 0.012 * math.sin(x * 1.3 + 0.4) * math.sin(z * 0.9 + 1.1)                 # heel lichte golving
    for (px, pz, r, a) in pollen: h += a * math.exp(-((x - px) ** 2 + (z - pz) ** 2) / (r * r))
    return h
bm = bmesh.new(); gs = 0.03; gx, gz = int(4.0 / gs), int(5.0 / gs)
GV = [[bm.verts.new(P(-2.0 + i * gs, grond(-2.0 + i * gs, -2.5 + j * gs), -2.5 + j * gs)) for i in range(gx + 1)] for j in range(gz + 1)]
for j in range(gz):
    for i in range(gx): bm.faces.new((GV[j][i], GV[j + 1][i], GV[j + 1][i + 1], GV[j][i + 1]))   # normaal omhoog
gr = obj('grond', bm, GAT)
cm = gr.modifiers.new('botsing', 'COLLISION'); gr.collision.thickness_outer = 0.006; gr.collision.cloth_friction = 8; gr.collision.damping = 0.9

# ---------- het zeil, met wat golving erin (extra stof -> plooien als het neerkomt) ----------
golven = [(rng.uniform(0.6, 2.2), rng.uniform(0, math.pi), rng.uniform(0, 6.28), rng.uniform(0.01, 0.035)) for _ in range(7)] + [(rng.uniform(1.5, 3.0), rng.uniform(0, math.pi), rng.uniform(0, 6.28), 0.03) for _ in range(2)]
# vouwlijnen uit de verpakking (gevouwen tot ± 37,5 x 40 cm): om en om berg en dal; de stof onthoudt ze (rusthoeken)
VOUW_X, VOUW_Z, VOUW_H, VOUW_B = BX / 8, BZ / 10, 0.02, 0.05
def vouw(d, k): return (1 if k % 2 else -1) * VOUW_H * max(0.0, 1 - abs(d) / VOUW_B) ** 1.5
def golf(x, z):
    h = sum(a * math.sin(k * (x * math.cos(t) + z * math.sin(t)) + f) for (k, t, f, a) in golven)
    kx = round(x / VOUW_X); kz = round(z / VOUW_Z)
    if 0 < kx < 8: h += vouw(x - kx * VOUW_X, kx)
    if 0 < kz < 10: h += 0.7 * vouw(z - kz * VOUW_Z, kz)
    # de zoom met koord krult wat op (onthoudt de rol uit de verpakking): randen liggen hier en daar iets los van de grond
    e = min(x, BX - x, z, BZ - z)
    h += (0.012 + 0.012 * math.sin(x * 2.3 + z * 1.7) + 0.008 * math.sin(x * 5.1 - z * 4.3)) * math.exp(-e / 0.07)
    return h
bm = bmesh.new(); uv = bm.loops.layers.uv.new('UV')
V = [[bm.verts.new(P(XS[i] - BX / 2, 0.07 + golf(XS[i], ZS[j]), ZS[j] - BZ / 2)) for i in range(NX)] for j in range(NZ)]
for j in range(NZ - 1):
    for i in range(NX - 1):
        f = bm.faces.new((V[j][i], V[j + 1][i], V[j + 1][i + 1], V[j][i + 1]))
        for l, (a, b) in zip(f.loops, ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))): l[uv].uv = (XS[a] / TEGEL, ZS[b] / TEGEL)
zeil = obj('zeil', bm, DOEK)
rand = [j * NX + i for j in range(NZ) for i in range(NX) if i in (0, 1, NX - 2, NX - 1) or j in (0, 1, NZ - 2, NZ - 1)]
vg = zeil.vertex_groups.new(name='zoom'); vg.add(rand, 1.0, 'REPLACE')
c = zeil.modifiers.new('stof', 'CLOTH'); st = c.settings
st.quality = 8; st.mass = 0.3; st.air_damping = 1.0
st.tension_stiffness = st.compression_stiffness = 40; st.shear_stiffness = 20
st.bending_stiffness = 0.4; st.vertex_group_bending = "zoom"; st.bending_stiffness_max = 2.0   # PE is dun maar de zoom (met koord) is stijver
st.shrink_min = -0.015                       # iets ruimer: de extra stof plooit als het ligt
cs = c.collision_settings; cs.collision_quality = 4; cs.distance_min = 0.003; cs.use_self_collision = False
FR = 100
c.point_cache.frame_start, c.point_cache.frame_end = 1, FR
sc.frame_start, sc.frame_end = 1, FR
t0 = time.time()
for f in range(1, FR + 1):
    sc.frame_set(f)
    if f % 10 == 0: print('frame', f, '%.0f s' % (time.time() - t0), flush=True)
dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(zeil.evaluated_get(dg))
oud = zeil.data; zeil.modifiers.clear(); zeil.data = me; bpy.data.meshes.remove(oud)
bpy.data.objects.remove(gr)

# ---------- grond weg: laagste punt op y = 0 (Blender z) ----------
co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
hg = np.array([grond(x, -y) for (x, y, _) in co]); print('boven de grond: gem %.3f, max %.3f m' % ((co[:, 2] - hg).mean(), (co[:, 2] - hg).max()))
co[:, 2] -= co[:, 2].min()
mid = (co[:, :2].max(0) + co[:, :2].min(0)) / 2; co[:, :2] -= mid      # gecentreerd, en precies 3 x 4 m (de ruimte zat in de plooien)
co[:, 0] *= BX / np.ptp(co[:, 0]); co[:, 1] *= BZ / np.ptp(co[:, 1])
me.vertices.foreach_set('co', co.ravel()); me.update()
print('zeil: hoogte %.3f m, maat %.3f x %.3f m' % (co[:, 2].max(), np.ptp(co[:, 0]), np.ptp(co[:, 1])))
G = co.reshape(NZ, NX, 3)                    # gesimuleerde vorm per rasterpunt

# ---------- de vorm overal opvragen (rust-coordinaten u langs x, v langs z, in meter vanaf de hoek) ----------
def sample(u, v):
    i = int(np.clip(np.searchsorted(XS, u) - 1, 0, NX - 2)); j = int(np.clip(np.searchsorted(ZS, v) - 1, 0, NZ - 2))
    fu = (u - XS[i]) / (XS[i + 1] - XS[i]); fv = (v - ZS[j]) / (ZS[j + 1] - ZS[j])
    p = (G[j, i] * (1 - fu) * (1 - fv) + G[j, i + 1] * fu * (1 - fv) + G[j + 1, i] * (1 - fu) * fv + G[j + 1, i + 1] * fu * fv)
    return Vector(p)
def normaal(u, v, e=0.01):
    du = sample(min(u + e, BX), v) - sample(max(u - e, 0), v); dv = sample(u, min(v + e, BZ)) - sample(u, max(v - e, 0))
    n = du.cross(dv)                          # u = +x, v = +z(spel) = -y(Blender) -> du x dv wijst omhoog
    if n.z < 0: n = -n
    return n.normalized()
def op(u, v, h): return sample(u, v) + normaal(u, v) * h

# ---------- omtrek (rust-coordinaten), tegen de klok in, met punten om de ± 2,5 cm ----------
def omtrek(inz, stap=0.025):
    hoeken = [(inz, inz), (BX - inz, inz), (BX - inz, BZ - inz), (inz, BZ - inz)]
    pts = []
    for k in range(4):
        a, b = hoeken[k], hoeken[(k + 1) % 4]; n = round((BX if k % 2 == 0 else BZ) / stap)   # zelfde aantal voor elke inzet
        pts += [(a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n) for t in range(n)]
    return pts

wortel = bpy.data.objects.new('afdekzeil', None); sc.collection.objects.link(wortel); zeil.parent = wortel

# ---------- de zoom: dubbele laag (strook) + de ingelaste koord in de vouw (dikke ronde rand) ----------
buiten, binnen = omtrek(0.0), omtrek(ZOOM)
bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UV'); n = len(buiten)
# de omgeslagen rand: van de onderkant (rand) over de koord naar boven en terug naar de binnenkant van de zoom
PROF = [(0.0, 0.0008, 0.0014), (0.0, 0.0042, 0.0006), (0.0012, 0.0060, 0.0), (0.0040, 0.0052, 0.0), (0.0085, 0.0022, 0.0),
        (ZOOM - 0.004, 0.0019, 0.0), (ZOOM - 0.0015, 0.0016, 0.0), (ZOOM, 0.0008, 0.0)]
#        (afstand vanaf de rand, hoogte boven het doek, uitsteek buiten de rand); koord ± 6 mm, lasnaad aan de binnenkant
ringen = []
for (a, b) in zip(buiten, binnen):
    d = (Vector((b[0] - a[0], b[1] - a[1]))).normalized()    # naar binnen
    ring = []
    for (w, h, uit) in PROF:
        u, v = a[0] + d.x * (w - uit), a[1] + d.y * (w - uit)
        u, v = min(max(u, 0), BX), min(max(v, 0), BZ)
        p = op(u, v, h)
        if uit: p = p + (P(-d.x, 0, -d.y) * uit)            # koord steekt een fractie buiten het doek uit
        ring.append((bm.verts.new(p), u, v))
    ringen.append(ring)
for k in range(n):
    r0, r1 = ringen[k], ringen[(k + 1) % n]
    for q in range(len(PROF) - 1):
        f = bm.faces.new((r0[q][0], r1[q][0], r1[q + 1][0], r0[q + 1][0]))
        for l, (rr, qq) in zip(f.loops, ((r0, q), (r1, q), (r1, q + 1), (r0, q + 1))): l[uvl].uv = (rr[qq][1] / TEGEL + 0.37, rr[qq][2] / TEGEL + 0.21)
zoom = obj('zoom', bm, ZOOMM, wortel, omhoog=True)

# ---------- hoekversterkingen: witte driehoeken (benen 10 cm) op de vier hoeken ----------
def plaatje(hu, hv, su, sv, been=0.10, dik=0.0038, nn=10):
    bm = bmesh.new(); rij = []
    for a in range(nn + 1):                             # driehoek in barycentrische rijen
        r = []
        for b in range(nn + 1 - a):
            du, dv = a / nn * been, b / nn * been
            r.append(bm.verts.new(op(hu + su * du, hv + sv * dv, dik)))
        rij.append(r)
    for a in range(nn):
        for b in range(nn - a):
            f = (rij[a][b], rij[a + 1][b], rij[a][b + 1]); bm.faces.new(f if su * sv > 0 else f[::-1])
            if b < nn - a - 1:
                f = (rij[a + 1][b], rij[a + 1][b + 1], rij[a][b + 1]); bm.faces.new(f if su * sv > 0 else f[::-1])
    # zijkantje langs de schuine rand (de dikte zichtbaar)
    rr = [rij[a][nn - a] for a in range(nn + 1)]
    onder = [bm.verts.new(op(hu + su * a / nn * been, hv + sv * (nn - a) / nn * been, 0.0024)) for a in range(nn + 1)]
    for a in range(nn):
        f = (rr[a], rr[a + 1], onder[a + 1], onder[a]); bm.faces.new(f if su * sv > 0 else f[::-1])
    bm.normal_update()
    return obj('hoekversterking', bm, HOEK, wortel, omhoog=True)
for (hu, hv, su, sv) in ((0, 0, 1, 1), (BX, 0, -1, 1), (BX, BZ, -1, -1), (0, BZ, 1, -1)):
    plaatje(hu, hv, su, sv)

# ---------- aluminium ogen (± 11 mm gat, ± 25 mm buiten), om de 100 cm en op de hoeken ----------
SEG = 20
OPROF = [(0.0055, -0.0008), (0.0055, 0.0016), (0.0062, 0.0027), (0.0078, 0.0030), (0.0100, 0.0021), (0.0122, 0.0009), (0.0126, 0.0002)]
def oog(u, v, dik):
    p0 = sample(u, v); nrm = normaal(u, v)
    rot = nrm.to_track_quat('Z', 'Y').to_matrix()
    bm = bmesh.new(); ringen = []
    for (r, h) in OPROF:
        ringen.append([bm.verts.new(p0 + rot @ Vector((r * math.cos(2 * math.pi * s / SEG), r * math.sin(2 * math.pi * s / SEG), h + dik))) for s in range(SEG)])
    for q in range(len(OPROF) - 1):
        for s in range(SEG):
            bm.faces.new((ringen[q][s], ringen[q][(s + 1) % SEG], ringen[q + 1][(s + 1) % SEG], ringen[q + 1][s]))
    o = obj('oog', bm, OOG, wortel)
    bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=SEG, radius=0.0056)
    bmesh.ops.transform(bm, matrix=Matrix.Translation(p0 + nrm * (dik - 0.0004)) @ rot.to_4x4(), verts=bm.verts)
    obj('gat', bm, GAT, wortel, omhoog=True)
plekken = set()
for x in (OOG_HOEK, 1.0, 2.0, BX - OOG_HOEK):
    for v in (OOG_IN, BZ - OOG_IN): plekken.add((x, v))
for z in (OOG_HOEK, 1.0, 2.0, 3.0, BZ - OOG_HOEK):
    for u in (OOG_IN, BX - OOG_IN): plekken.add((u, z))
plekken = {(round(u if (min(u, BX - u) > 0.03 or min(v, BZ - v) > 0.03) else (OOG_HOEK if u < 1 else BX - OOG_HOEK), 4),
            round(v if (min(u, BX - u) > 0.03 or min(v, BZ - v) > 0.03) else (OOG_HOEK if v < 1 else BZ - OOG_HOEK), 4)) for (u, v) in plekken}
for (u, v) in sorted(plekken):
    hoek = (min(u, BX - u) < 0.03 and min(v, BZ - v) < 0.03)
    oog(u, v, 0.0050 if hoek else 0.0018)
print('ogen', len(plekken))

# ---------- het doek lichter maken (fijne kreukels zitten in de normal map) ----------
dec = zeil.modifiers.new('minder', 'DECIMATE'); dec.ratio = 0.5
bpy.context.view_layer.objects.active = zeil
dg = bpy.context.evaluated_depsgraph_get(); me2 = bpy.data.meshes.new_from_object(zeil.evaluated_get(dg))
oud = zeil.data; zeil.modifiers.clear(); zeil.data = me2; bpy.data.meshes.remove(oud)
for p in me2.polygons: p.use_smooth = True

# ---------- kleine onderdelen per materiaal samenvoegen (minder draw calls op de telefoon) ----------
for naam in ('oog', 'gat', 'hoekversterking'):
    delen = [o for o in sc.objects if o.type == 'MESH' and o.name.split('.')[0] == naam]
    bpy.ops.object.select_all(action='DESELECT')
    for o in delen: o.select_set(True)
    bpy.context.view_layer.objects.active = delen[0]; bpy.ops.object.join(); delen[0].name = naam + 'en' if naam != 'gat' else 'gaten'

# ---------- exporteren ----------
for o in list(sc.objects):
    o.select_set(o.type in ('MESH', 'EMPTY'))
tri = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in sc.objects if o.type == 'MESH')
print('driehoeken', tri)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_image_format='JPEG', export_jpeg_quality=90)
print('klaar', OUT)
