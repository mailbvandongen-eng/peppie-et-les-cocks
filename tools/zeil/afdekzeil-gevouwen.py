# blender -b -P tools/zeil/afdekzeil-gevouwen.py -- <uit.glb>
# Het witte afdekzeil 3 x 4 m zoals het in de winkel ligt: gevouwen tot een plat pak van ± 37,5 x 40 x 2,8 cm
# (3 m in 8 banen, 4 m in 10 banen; een 3 x 4 m PE-zeil van 110-120 g/m² zit in een pak van ± 36-40 cm, 3 cm dik),
# met een papieren etiket bovenop, samen in een dichtgelaste doorzichtige PE-zak (zo worden deze zeilen verpakt).
# De zijkanten tonen de vouwlussen (lagen op elkaar), bovenop ligt de bovenste laag met een stukje zoom en een oog.
# Textuur: dezelfde PE-weefseltextuur als het uitgespreide zeil (tools/zeil/textuur.py), etiket: tools/zeil/etiket.py.
# Assen: spel-assen (x rechts, y omhoog, z naar voren) -> Blender (x, -z, y). Onderkant op y = 0, midden op x = z = 0.
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector, Matrix

OUT = sys.argv[sys.argv.index('--') + 1]
HIER = os.path.dirname(os.path.abspath(__file__))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
sc = bpy.context.scene
rng = np.random.default_rng(11)
def P(x, y, z): return Vector((x, -z, y))

W, D, H = 0.375, 0.40, 0.028      # pak: breedte (x), diepte (z), dikte (y)
TEGEL = 0.432

# ---------- materialen ----------
def beeld(naam, kleur=True):
    im = bpy.data.images.load(os.path.join(HIER, 'stof', naam))
    if not kleur: im.colorspace_settings.name = 'Non-Color'
    return im
KLEUR, NORMAAL, RUW = beeld('weefsel-kleur.jpg'), beeld('weefsel-normaal.jpg', False), beeld('weefsel-ruw.jpg', False)
def mat(naam, kleur, rough=0.5, metal=0.0, textuur=None, normaal=False, alpha=1.0):
    m = bpy.data.materials.new(naam); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*kleur, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if textuur:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = textuur; nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if normaal:
        r = nt.nodes.new('ShaderNodeTexImage'); r.image = RUW; sp = nt.nodes.new('ShaderNodeSeparateColor')
        nt.links.new(r.outputs['Color'], sp.inputs['Color']); nt.links.new(sp.outputs['Green'], b.inputs['Roughness'])
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = NORMAAL; nm = nt.nodes.new('ShaderNodeNormalMap')
        nt.links.new(n.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha; m.surface_render_method = 'BLENDED'
    return m
DOEK = mat('zeil', (1, 1, 1), textuur=KLEUR, normaal=True)
ETIKET = mat('etiket', (1, 1, 1), rough=0.75, textuur=beeld('etiket.jpg'))
ZAK = mat('zak', (0.95, 0.97, 1.0), rough=0.08, alpha=0.16)
OOG = mat('aluminium', (0.80, 0.80, 0.79), rough=0.28, metal=1.0)

def obj(naam, bm, m, glad=True):
    me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o)
    me.materials.append(m); o.parent = wortel
    for p in me.polygons: p.use_smooth = glad
    return o
wortel = bpy.data.objects.new('afdekzeil-gevouwen', None); sc.collection.objects.link(wortel)

# ---------- omtrek van het pak: afgeronde rechthoek, punten tegen de klok in, met bij elk punt de zijde ----------
def omtrek(w, d, r, n_zijde=(22, 24), n_hoek=4):
    pts = []
    hx, hz = w / 2 - r, d / 2 - r
    for k, (cx, cz, a0) in enumerate(((hx, -hz, -90), (hx, hz, 0), (-hx, hz, 90), (-hx, -hz, 180))):
        # rechte zijde voor deze hoek
        if k == 0: a, b = (-hx, -d / 2), (hx, -d / 2); zij = 'z'
        elif k == 1: a, b = (w / 2, -hz), (w / 2, hz); zij = 'x'
        elif k == 2: a, b = (hx, d / 2), (-hx, d / 2); zij = 'z'
        else: a, b = (-w / 2, hz), (-w / 2, -hz); zij = 'x'
        n = n_zijde[0] if zij == 'z' else n_zijde[1]
        pts += [((a[0] + (b[0] - a[0]) * t / n), (a[1] + (b[1] - a[1]) * t / n), zij) for t in range(n)]
        for t in range(n_hoek):
            h = math.radians(a0 + 90 * t / n_hoek); pts.append((cx + r * math.cos(h), cz + r * math.sin(h), 'h'))
    return pts

# vouwlussen op de zijkanten: op de x-zijden 7 lussen, op de z-zijden 9 (dunner), met wat onregelmatigheid
LUS = {'x': (7, rng.uniform(-0.0005, 0.003, 7)), 'z': (9, rng.uniform(-0.0005, 0.0025, 9))}
def bolling(zij, t, s):          # t: 0..1 over de hoogte; s: 0..1 langs de zijde
    if zij == 'h': return 0.0018 * abs(math.sin(math.pi * t * 7))
    n, extra = LUS[zij]; k = min(int(t * n), n - 1)
    golf = max(0.0008, 0.002 + extra[k] + 0.0016 * math.sin(s * 7 + k * 1.7) + 0.0008 * math.sin(s * 23 + k * 2.9))   # lussen lopen niet overal even ver uit
    return golf * abs(math.sin(math.pi * t * n)) ** 0.6

R = 0.008
rand = omtrek(W, D, R)
NH = 28                                         # ringen over de hoogte
bm = bmesh.new(); uv = bm.loops.layers.uv.new('UV'); ringen = []
for j in range(NH + 1):
    t = j / NH; y = t * H
    rol = 0.004 * (1 - math.sin(math.pi * min(t, 1 - t) / 0.3 * 0.5)) if min(t, 1 - t) < 0.3 else 0.0   # boven- en onderrand rollen naar binnen
    ring = []
    for q, (x, z, zij) in enumerate(rand):
        nrm = Vector((x, z));
        if zij == 'x': nrm = Vector((math.copysign(1, x), 0))
        elif zij == 'z': nrm = Vector((0, math.copysign(1, z)))
        else: nrm = Vector((x - math.copysign(W / 2 - R, x), z - math.copysign(D / 2 - R, z))).normalized()
        s = (z / D + 0.5) if zij == 'x' else (x / W + 0.5)
        o = bolling(zij, t, s) - rol
        ring.append(bm.verts.new(P(x + nrm.x * o, y, z + nrm.y * o)))
    ringen.append(ring)
nq = len(rand)
omtrek_len = [0.0]
for q in range(1, nq + 1): omtrek_len.append(omtrek_len[-1] + math.hypot(rand[q % nq][0] - rand[q - 1][0], rand[q % nq][1] - rand[q - 1][1]))
for j in range(NH):
    for q in range(nq):
        f = bm.faces.new((ringen[j][q], ringen[j][(q + 1) % nq], ringen[j + 1][(q + 1) % nq], ringen[j + 1][q]))
        for l, (jj, qq) in zip(f.loops, ((j, q), (j, q + 1), (j + 1, q + 1), (j + 1, q))):
            l[uv].uv = (omtrek_len[qq] / TEGEL, jj / NH * H / TEGEL * 3)
# boven- en onderkant: concentrische ringen naar het midden (sluit precies aan op de zijkant)
def dak(y0, boven):
    def koepel(x, z): return 0.0025 * (1 - (2 * x / W) ** 2) * (1 - (2 * z / D) ** 2) + 0.0006 * math.sin(x * 40) * math.sin(z * 33)
    rand_v = ringen[-1] if boven else ringen[0]
    K = 7; prev = rand_v; mid = None
    for k in range(1, K + 1):
        f = 1 - k / K
        if k < K:
            cur = []
            for v in rand_v:
                x, z = v.co.x * f, -v.co.y * f
                cur.append(bm.verts.new(P(x, y0 + (koepel(x, z) if boven else -0.4 * koepel(x, z)), z)))
            for q in range(nq):
                a, b, c, d = prev[q], prev[(q + 1) % nq], cur[(q + 1) % nq], cur[q]
                fc = bm.faces.new((a, b, c, d) if boven else (d, c, b, a))
                for l in fc.loops: l[uv].uv = (l.vert.co.x / TEGEL + 0.3, l.vert.co.y / TEGEL + 0.6)
            prev = cur
        else:
            mid = bm.verts.new(P(0, y0 + (0.0025 if boven else -0.001), 0))
            for q in range(nq):
                fc = bm.faces.new((prev[q], prev[(q + 1) % nq], mid) if boven else (mid, prev[(q + 1) % nq], prev[q]))
                for l in fc.loops: l[uv].uv = (l.vert.co.x / TEGEL + 0.3, l.vert.co.y / TEGEL + 0.6)
dak(H, True); dak(0.0, False)
bm.normal_update()
if sum(f.normal.z * f.calc_area() for f in bm.faces if f.calc_center_median().z > H * 0.9) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
pak = obj('pak', bm, DOEK)

def koepel(x, z): return 0.0025 * (1 - (2 * x / W) ** 2) * (1 - (2 * z / D) ** 2) + 0.0006 * math.sin(x * 40) * math.sin(z * 33)

# ---------- bovenop: de zoomrand van de bovenste laag (met koord) en een oog, langs de x-zijde ----------
bm = bmesh.new(); uv2 = bm.loops.layers.uv.new('UV')
xz = W / 2 - 0.016                               # zoom loopt evenwijdig aan de rechter zijkant
prof = [(-0.018, 0.0002), (-0.012, 0.0012), (-0.004, 0.0016), (0.0, 0.0034), (0.004, 0.0030), (0.007, 0.0006)]
rijen = []
for k in range(25):
    z = -D / 2 + 0.03 + k * (D - 0.06) / 24
    rijen.append([bm.verts.new(P(xz + dx, H + koepel(xz + dx, z) + h, z)) for (dx, h) in prof])
for k in range(24):
    for q in range(len(prof) - 1):
        f = bm.faces.new((rijen[k][q], rijen[k + 1][q], rijen[k + 1][q + 1], rijen[k][q + 1]))
        for l in f.loops: l[uv2].uv = (l.vert.co.x / TEGEL + 0.1, l.vert.co.y / TEGEL)
bm.normal_update()
if sum(f.normal.z for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
obj('zoom', bm, DOEK)
SEG = 20
OPROF = [(0.0055, -0.0006), (0.0055, 0.0014), (0.0062, 0.0025), (0.0078, 0.0028), (0.0100, 0.0019), (0.0122, 0.0008), (0.0126, 0.0001)]
bm = bmesh.new(); rr = []
ox, oz = xz - 0.002, -D / 2 + 0.11
for (r, h) in OPROF:
    rr.append([bm.verts.new(P(ox + r * math.cos(2 * math.pi * s / SEG), H + koepel(ox, oz) + 0.0024 + h, oz + r * math.sin(2 * math.pi * s / SEG))) for s in range(SEG)])
for q in range(len(OPROF) - 1):
    for s in range(SEG): bm.faces.new((rr[q][s], rr[q + 1][s], rr[q + 1][(s + 1) % SEG], rr[q][(s + 1) % SEG]))
bm.normal_update()
obj('oog', bm, OOG)

# ---------- het etiket: kaartje 18 x 26 cm bovenop, iets scheef ----------
bm = bmesh.new(); uv3 = bm.loops.layers.uv.new('UV'); EW, ED, hoek = 0.18, 0.26, math.radians(2.5)
NE = 8; G = []
for j in range(NE + 1):
    rij = []
    for i in range(NE + 1):
        lx, lz = (i / NE - 0.5) * EW, (j / NE - 0.5) * ED
        x = -0.025 + lx * math.cos(hoek) - lz * math.sin(hoek); z = 0.0 + lx * math.sin(hoek) + lz * math.cos(hoek)
        rij.append((bm.verts.new(P(x, H + koepel(x, z) + 0.0009, z)), i / NE, 1 - j / NE))
    G.append(rij)
for j in range(NE):
    for i in range(NE):
        f = bm.faces.new((G[j][i][0], G[j + 1][i][0], G[j + 1][i + 1][0], G[j][i + 1][0]))
        for l, (a, b) in zip(f.loops, ((j, i), (j + 1, i), (j + 1, i + 1), (j, i + 1))): l[uv3].uv = (G[a][b][1], G[a][b][2])
bm.normal_update()
if sum(f.normal.z for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
obj('etiket', bm, ETIKET)

# ---------- de doorzichtige zak: strak om het pak, met dichtgelaste flappen aan voor- en achterkant ----------
bm = bmesh.new(); zr = omtrek(W + 0.012, D + 0.004, 0.012, (14, 14), 4); ZN = 6; zr_ringen = []
for j in range(ZN + 1):
    t = j / ZN; y = -0.0005 + t * (H + 0.0055)
    ins = 0.006 * (1 - math.sin(math.pi * t)) ** 2                   # boven en onder strak om de randen
    ring = []
    for (x, z, zij) in zr:
        f = 1 - ins / max(abs(x), abs(z), 0.01)
        ring.append(bm.verts.new(P(x * f, y, z * f)))
    zr_ringen.append(ring)
n2 = len(zr)
for j in range(ZN):
    for q in range(n2): bm.faces.new((zr_ringen[j][q], zr_ringen[j][(q + 1) % n2], zr_ringen[j + 1][(q + 1) % n2], zr_ringen[j + 1][q]))
for (rg, yy) in ((zr_ringen[-1], H + 0.0052), (zr_ringen[0], -0.0005)):
    c = bm.verts.new(P(0, yy, 0))
    for q in range(n2): bm.faces.new((rg[q], rg[(q + 1) % n2], c) if yy > 0 else (c, rg[(q + 1) % n2], rg[q]))
# lasflappen: 1,5 cm plat plastic aan de korte kanten, iets golvend
for sz in (-1, 1):
    rij0 = [bm.verts.new(P(-W / 2 - 0.004 + i * (W + 0.008) / 10, H * 0.5, sz * (D / 2 + 0.006))) for i in range(11)]
    rij1 = [bm.verts.new(P(-W / 2 - 0.004 + i * (W + 0.008) / 10, H * 0.5 + 0.002 * math.sin(i * 1.3), sz * (D / 2 + 0.022))) for i in range(11)]
    for i in range(10): bm.faces.new((rij0[i], rij0[i + 1], rij1[i + 1], rij1[i]))
bm.normal_update()
obj('zak', bm, ZAK)
ZAK.use_backface_culling = False

for o in sc.objects: o.select_set(True)
tri = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in sc.objects if o.type == 'MESH'); print('driehoeken', tri)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_image_format='JPEG', export_jpeg_quality=90)
print('klaar', OUT)
