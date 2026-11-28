# blender -b -P tools/voer/pellets.py -- <uit.glb> [open]
# Zak van 10 kg pellets: Deconinck "Red Halibut Pellet 6mm 10kg" (deconinck-fishing.com, product 42706), zoals Franse
# karper- en meervalvissers ze kopen: een dikke doorzichtige zak vol donkerrode halibut-pellets, met een wit etiket, de hals
# dichtgedraaid met een zwart draadje en het overschot plastic erboven. De zak staat (zo zet je hem neer); etiket naar +z.
# Vorm: omwentelingsvorm uit de omtrek op de productfoto (alfamasker, tools/voer/pellets-profiel.json, 0,95 mm/px):
# per hoogte de breedte uit de foto, de diepte ± 0,55 x de breedte (een volle zak zakt uit), ronde hoeken (superellips),
# onderkant plat op de grond, plooien waar het plastic naar de hals wordt samengeknepen, bobbels van de pellets.
# Textuur: de productfoto zelf, recht van voren op de voorkant geprojecteerd (achterkant: dezelfde foto zonder etiket).
# Met "open": de hals is losgedraaid en omgeslagen, de pellets liggen bovenin zichtbaar (pellets-boven.jpg, uit de foto).
# Assen: spel-assen (x rechts, y omhoog, z naar voren) -> Blender (x, -z, y); export met Y omhoog.
import bpy, bmesh, sys, os, math, json
import numpy as np
from mathutils import Vector, noise

ARG = sys.argv[sys.argv.index('--') + 1:]; OUT = ARG[0]; OPEN = len(ARG) > 1 and ARG[1] == 'open'
HIER = os.path.dirname(os.path.abspath(__file__))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
sc = bpy.context.scene
def P(x, y, z): return Vector((x, -z, y))

PR = json.load(open(os.path.join(HIER, 'pellets-profiel.json')))
S = PR['mm_per_px'] / 1000; GROND = PR['grond_px']; UX0, UY0, UX1, UY1 = PR['uitsnede']
R = np.array(PR['rijen']); RY = R[:, 0]
def rij(ypx):                                       # links/rechts in de foto op fotorij ypx
    return np.interp(ypx, RY, R[:, 1]), np.interp(ypx, RY, R[:, 2])
X0 = 500.0                                          # midden van de zak onderaan (px) -> x = 0
def lerp(a, b, t): return a + (b - a) * min(1, max(0, t))
def smooth(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)

# ---------- ringen van onder naar boven ----------
SCHOUDER, HALS, BINDER = 405, 368, 352               # fotorijen: begin van de plooien, smalste hals, het draadje
ringen = []                                           # (y_px, y_m, cx, hw, hd, e, plooi, ruis)
if not OPEN:
    rijen = list(range(GROND, 206, -4)) + [206]
else:
    TOP = 432; rijen = list(range(GROND, TOP, -4)) + [TOP]
for ypx in rijen:
    l, r = rij(ypx); cx = (l + r) / 2; hw = (r - l) / 2 * S
    y = max(0.0, (GROND - ypx) * S - 0.014)           # onderste 14 mm plat op de grond: de volle zak staat op een breed vlak
    if ypx > SCHOUDER:                                # lijf
        k = lerp(0.56, 0.62, (GROND - ypx) / 250); e = 0.62; plooi = 0.0; ruis = 0.004
    elif ypx > BINDER:                                # samengeknepen naar de hals: rond, met plooien
        t = smooth(SCHOUDER, HALS, SCHOUDER + HALS - ypx); k = lerp(0.62, 1.0, t); e = lerp(0.62, 1.0, t); plooi = 0.16 * (1 - abs(2 * t - 1) * 0.5); ruis = 0.003
    else:                                             # het plastic boven het draadje: plat, verfrommeld
        t = smooth(BINDER, BINDER - 40, ypx); k = lerp(1.0, 0.22, t) * lerp(1, 0.25, smooth(240, 206, ypx)); e = 0.9; plooi = 0.22; ruis = 0.005
    ringen.append([ypx, y, (cx - X0) * S, hw, hw * k, e, plooi, ruis])
if OPEN:                                              # de wand loopt nog 4 cm door boven de pellets en is omgeslagen
    b = ringen[-1]
    for i, f in enumerate((0.33, 0.66, 1.0)):
        ringen.append([b[0] - 30 * f, b[1] + 0.04 * f, b[2], b[3] * (1 + 0.04 * f), b[4] * (1 + 0.05 * f), b[5], 0.05, 0.004])

N = 64
bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UV')
rng = np.random.default_rng(3)
def doorsnede(ring, th):
    ypx, y, cx, hw, hd, e, plooi, ruis = ring
    c, s = math.cos(th), math.sin(th)
    x = hw * math.copysign(abs(c) ** e, c); z = hd * math.copysign(abs(s) ** e, s)
    f = 1 + plooi * (0.55 * math.sin(9 * th + 1.3) + 0.45 * math.sin(14 * th + ypx * 0.05)) * 0.5
    p = Vector((x * f, y, z * f))
    n = noise.noise(Vector((p.x * 22, p.y * 22, p.z * 22))) * ruis + noise.noise(Vector((p.x * 60, p.y * 60, p.z * 60))) * ruis * 0.35
    rad = Vector((x, 0, z)); rad = rad.normalized() if rad.length > 1e-6 else Vector((0, 0, 1))
    p += rad * n
    if y < 0.0005: p.y = 0.0
    return Vector((p.x + cx, p.y, p.z))
vs = [[bm.verts.new(P(*doorsnede(rg, 2 * math.pi * i / N))) for i in range(N)] for rg in ringen]

def uv(ring, th, achter):
    """projectie van voren op de foto. De zijwanden (die van voren bijna onzichtbaar zijn) krijgen een strook pellets
    van binnen de rand (0,6 x de halve breedte), anders zou de rand van de foto (licht plastic in profiel) uitgerekt worden"""
    ypx, y, cx, hw, hd, e, plooi, ruis = ring
    c, s_ = math.cos(th), math.sin(th); xg = math.copysign(abs(c) ** e, c); zg = abs(s_) ** e
    w = smooth(0.55, 0.97, abs(xg))
    xn = 0.88 * xg * (1 - w) + w * math.copysign(0.55 + 0.35 * zg, c)
    xpx = X0 + cx / S + xn * hw / S
    if achter: xpx = 2 * (X0 + cx / S) - xpx
    u = (xpx - UX0) / (UX1 - UX0) * 0.5 + (0.5 if achter else 0.0)
    v = (ypx - UY0) / (UY1 - UY0) * 0.625
    return (min(max(u, 0.001 + (0.5 if achter else 0)), (1.0 if achter else 0.5) - 0.001), 1 - v)
for j in range(len(ringen) - 1):
    for i in range(N):
        i2 = (i + 1) % N; thm = 2 * math.pi * (i + 0.5) / N; achter = thm > math.pi      # sin(th) < 0: achterkant (-z)
        f = bm.faces.new((vs[j][i], vs[j][i2], vs[j + 1][i2], vs[j + 1][i]))
        if ringen[j][0] < BINDER - 4 and not OPEN: f.material_index = 1      # het overschot plastic boven het draadje: doorschijnend
        for l, (jj, ii) in zip(f.loops, ((j, i), (j, i2), (j + 1, i2), (j + 1, i))):
            th = 2 * math.pi * ii / N
            if ii == 0 and i == N - 1: th = 2 * math.pi
            l[uvl].uv = uv(ringen[jj], th, achter)
# bodem: vlak dicht
mid = bm.verts.new(P(ringen[0][2], 0.0, 0.0))
for i in range(N):
    f = bm.faces.new((vs[0][(i + 1) % N], vs[0][i], mid))
    for l in f.loops: l[uvl].uv = (0.25, 1 - 0.62)
lijf = bm
if not OPEN:                                          # bovenkant van het overschot plastic: dicht (platgedrukt)
    top = bm.verts.new(sum((v.co for v in vs[-1]), Vector()) / N)
    for i in range(N):
        f = bm.faces.new((vs[-1][i], vs[-1][(i + 1) % N], top))
        f.material_index = 1
        for l in f.loops: l[uvl].uv = uv(ringen[-1], 0.5 * math.pi, False)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new('zak'); bm.to_mesh(me); bm.free()
for p in me.polygons: p.use_smooth = True
wortel = bpy.data.objects.new('pellets-10kg' + ('-open' if OPEN else ''), None); sc.collection.objects.link(wortel)
zak = bpy.data.objects.new('zak', me); sc.collection.objects.link(zak); zak.parent = wortel

def mat(naam, kleur, ruw, beeld=None, dubbel=False, alfa=1.0):
    m = bpy.data.materials.new(naam); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*kleur, 1); b.inputs['Roughness'].default_value = ruw
    if alfa < 1: b.inputs['Alpha'].default_value = alfa; m.surface_render_method = 'BLENDED'
    if beeld: t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(HIER, beeld)); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    m.use_backface_culling = not dubbel
    return m
me.materials.append(mat('pellets-zak', (1, 1, 1), 0.22, 'pellets.jpg', dubbel=OPEN))
me.materials.append(mat('plastic-hals', (1, 1, 1), 0.2, 'pellets.jpg', dubbel=True, alfa=0.45))
ZWART = mat('draadje', (0.01, 0.01, 0.01), 0.45)

def buis(naam, pts, r, m, zijden=8, dicht=False):
    bm = bmesh.new(); rr = []
    for k, p in enumerate(pts):
        t = (pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]).normalized(); a = t.cross(Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))).normalized(); b = t.cross(a)
        rr.append([bm.verts.new(p + (a * math.cos(z / zijden * 2 * math.pi) + b * math.sin(z / zijden * 2 * math.pi)) * r) for z in range(zijden)])
    for k in range(len(rr) - 1):
        for z in range(zijden): bm.faces.new((rr[k][z], rr[k][(z + 1) % zijden], rr[k + 1][(z + 1) % zijden], rr[k + 1][z]))
    if dicht: bm.faces.new(rr[0][::-1]); bm.faces.new(rr[-1])
    me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o)
    me.materials.append(m); o.parent = wortel
    for p in me.polygons: p.use_smooth = True
    return o

if not OPEN:
    # het zwarte draadje om de hals, met het oogje dat naar voren/boven uitsteekt (zoals op de foto)
    rb = min(ringen, key=lambda r: abs(r[0] - BINDER)); y, cx, hw, hd = rb[1], rb[2], rb[3], rb[4]
    buis('draadje', [P(cx + (hw + 0.0012) * math.cos(a), y, (hd + 0.0012) * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 25)], 0.0009, ZWART, 6)
    # (het gedraaide eind en het oogje staan al in de fototextuur op de hals)
else:
    # omgeslagen rand: een ronde rol plastic langs de bovenrand, iets naar buiten
    rt = ringen[-1]
    rol = [P(*(doorsnede(rt, a) + Vector((0, -0.004, 0)) + Vector((math.cos(a), 0, math.sin(a))) * 0.006)) for a in np.linspace(0, 2 * math.pi, N + 1)]
    o = buis('rol', rol, 0.005, mat('rol', (0.6, 0.6, 0.62), 0.2, dubbel=True, alfa=0.7), 10)
    # de pellets bovenin: licht bol, iets onder de rand, met bobbels; naadloze pellettegel (± 57 mm per tegel)
    rp = ringen[-4]; bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UV'); NR = 10
    rad = [[None] * N for _ in range(NR + 1)]
    for k in range(NR + 1):
        t = k / NR
        for i in range(N):
            a = 2 * math.pi * i / N; p = doorsnede(rp, a); c = Vector((rp[2], rp[1], 0))
            q = c + (p - c) * (1 - t) * 0.97
            q.y = rp[1] + 0.018 * (1 - (1 - t) ** 2) + noise.noise(Vector((q.x * 30, q.z * 30, 0.3))) * 0.004 * t
            rad[k][i] = bm.verts.new(P(*q))
    mid_ = bm.verts.new(P(rp[2], rp[1] + 0.02, 0))
    def tuv(v): return (v.co.x / 0.057, v.co.y / 0.057)
    for k in range(NR):
        for i in range(N):
            f = bm.faces.new((rad[k][i], rad[k][(i + 1) % N], rad[k + 1][(i + 1) % N], rad[k + 1][i]))
            for l in f.loops: l[uvl].uv = tuv(l.vert)
    for i in range(N):
        f = bm.faces.new((rad[NR][i], rad[NR][(i + 1) % N], mid_))
        for l in f.loops: l[uvl].uv = tuv(l.vert)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:                                 # normalen omhoog
        if f.normal.z < 0: f.normal_flip()
    me2 = bpy.data.meshes.new('pellets'); bm.to_mesh(me2); bm.free()
    for p in me2.polygons: p.use_smooth = True
    o2 = bpy.data.objects.new('pellets', me2); sc.collection.objects.link(o2); o2.parent = wortel
    me2.materials.append(mat('pellets-boven', (1, 1, 1), 0.55, 'pellets-boven.jpg'))

# centreren: x=z=0 op het midden van het grondvlak, onderkant y=0
alle = [o for o in sc.objects if o.type == 'MESH']
co = np.array([(o.matrix_world @ v.co)[:] for o in alle for v in o.data.vertices])
mid = (co.min(0) + co.max(0)) / 2
for o in alle:
    for v in o.data.vertices: v.co = Vector((v.co.x - mid[0], v.co.y - mid[1], v.co.z - co[:, 2].min()))
co = np.array([v.co[:] for o in alle for v in o.data.vertices])
print('maat (B x D x H, m):', (co.max(0) - co.min(0)).round(3))
for o in sc.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, use_selection=True,
                          export_image_format='JPEG', export_jpeg_quality=90)
print('klaar', OUT)
