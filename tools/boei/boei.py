# blender -b -P tools/boei/boei.py -- <uit.glb>
# MADCAT Inflatable Tubeless meerval-boei (DAM): opblaasbare pvc-boei voor het meervalvissen met het boeiensysteem. De
# boei ligt verankerd op de stek (ankertouw aan de onderste ring), de hoofdlijn wordt met een clip/afbreekelastiek aan
# de bovenste ring gehangen. "Tubeless": geen buis door het midden zoals bij andere boeien, alleen een ring boven en onder.
# Bronnen: visdeal.nl/t/dobbers/madcat-inflatable-tubeless-meerval-boei (productfoto 800 x 800, "Afmetingen: 33x31cm",
#   "hoogwaardig PVC", "ruime ringen"); leurredelapeche.fr (zelfde boei, "diameter 33 cm", zwarte onderkant en
#   felgroene bovenkant). De foto blijft buiten de repo; de opdruk is eruit gesneden met textuur.py (huid.png).
# Maten: 33 cm breed, 31 cm hoog (lijf, zonder ringen); vorm uit het foto-silhouet: superellips met exponent 3
#   (tonvormig: brede schouders, bijna rechte zijkant, vlakke boven- en onderkant). Ringen ~3,6 x 3 cm, rvs-draad 4 mm.
# Wat op de foto te zien is en hier gebouwd is:
#   - bovenhelft felgroen, onderhelft zwart pvc (licht glanzend), kleurovergang op de evenaar met een lasnaad;
#     lasnaden met kreukels op ~8 cm boven en ~11 cm onder het midden (opgelaste panelen).
#   - wit "MADCAT / DAM" op het groen, op zijn kop op het zwart (op de foto één kant; hier voor- en achterkant).
#   - bovenop een opgelaste ronde lap (~11 cm) met een groen lipje waarin een rvs D-ring staat; onderop hetzelfde in
#     zwart met een (grotere) D-ring.
#   - ventiel: niet op de foto te zien; als klein zwart dopventiel op de achterkant van het groen gezet (aanname).
# Drijven: waterlijn op y = 0; de onderste ~5 cm van het zwart ligt onder water (boei ~0,5 kg + trek van het ankertouw).
# Nodes: 'madcat-boei' (wortel, stil) > 'boei' (bewegend: clip 'dobberen', 3 s, op en neer ~1,5 cm en zacht schommelen)
#   > mesh 'boei-lijf' + lege nodes 'lijn-punt' (in de bovenste ring, waar de lijnclip vastzit) en 'anker-punt'
#   (onderin de onderste ring, waar het ankertouw vastzit).
# Assen: spel-assen (x rechts, y omhoog, z naar voren) -> Blender (x, -z, y); opdruk op de voorkant (+z).
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector

ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT = ARGS[0]
HIER = os.path.dirname(os.path.abspath(__file__))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.actions):
    for d in list(coll): coll.remove(d)
sc = bpy.context.scene

def P(x, y, z): return Vector((x, -z, y))

# ---------- materialen ----------
def mat(naam, kleur, rough, metal=0.0, spec=0.5):
    m = bpy.data.materials.new(naam); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*kleur, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal; b.inputs['Specular IOR Level'].default_value = spec
    return m
PVC = bpy.data.materials.new('pvc'); PVC.use_nodes = True
nt = PVC.node_tree; b = nt.nodes['Principled BSDF']
t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(HIER, 'huid.png'))
nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
b.inputs['Roughness'].default_value = 0.32                  # foto: brede zachte glimlichten, geen spiegeling
b.inputs['Specular IOR Level'].default_value = 0.5
RVS = mat('rvs', (0.62, 0.62, 0.60), 0.28, metal=1.0)
VENTIEL = mat('ventiel-zwart', (0.02, 0.02, 0.022), 0.45)

# ---------- onderdelen als (verts[N,3] spel-assen, faces, materiaal, uv of None) ----------
DELEN = []
def deel(v, f, m, uv=None): DELEN.append((np.asarray(v, float), list(f), m, uv))

def raster(ni, nj, sluit_j=True):
    f = []
    for i in range(ni - 1):
        for j in range(nj - (0 if sluit_j else 1)):
            j2 = (j + 1) % nj
            f.append((i * nj + j, i * nj + j2, (i + 1) * nj + j2, (i + 1) * nj + j))
    return f

# ================= het lijf =================
R, H, N = 0.165, 0.155, 3.0            # zelfde als textuur.py
ONDER = 0.05                           # zo diep ligt het lijf onder water
YC = H - ONDER                         # hoogte van het midden boven de waterlijn
NAADEN = (0.08, -0.11)                 # opgelaste panelen (hoogte t.o.v. midden)
LAP_B, LAP_O = 0.055, 0.050            # stralen van de opgelaste lappen boven en onder
LAPDIK = 0.0030

def prof(phi):
    """punt (r, h) op de superellips, phi = -pi/2 (onder) .. pi/2 (boven)."""
    c, s = math.cos(phi), math.sin(phi)
    r = R * abs(c) ** (2 / N); h = H * math.copysign(abs(s) ** (2 / N), s)
    return r, h
def normaal2(phi):
    e = 1e-4; r1, h1 = prof(phi - e); r2, h2 = prof(phi + e)
    tr, th = r2 - r1, h2 - h1; l = math.hypot(tr, th); return th / l, -tr / l      # naar buiten

# hoogtes van de ringen: gelijkmatig in phi, extra fijn rond naden, evenaar en lapranden
def phi_bij_h(h):
    lo, hi = -math.pi / 2, math.pi / 2
    for _ in range(60):
        m = 0.5 * (lo + hi)
        if prof(m)[1] < h: lo = m
        else: hi = m
    return 0.5 * (lo + hi)
def phi_bij_r(r, boven):
    lo, hi = (0.0, math.pi / 2) if boven else (-math.pi / 2, 0.0)
    for _ in range(60):
        m = 0.5 * (lo + hi)
        if (prof(m)[0] > r) == boven: lo = m
        else: hi = m
    return 0.5 * (lo + hi)
phis = set(np.round(np.linspace(-math.pi / 2, math.pi / 2, 47), 6))
for hn in NAADEN + (0.0,):
    p0 = phi_bij_h(hn)
    for d in (-0.05, -0.025, -0.01, 0, 0.01, 0.025, 0.05): phis.add(round(p0 + d, 6))
for rl, boven in ((LAP_B, True), (LAP_O, False)):
    p0 = phi_bij_r(rl, boven)
    for d in (-0.012, -0.005, 0, 0.005, 0.012): phis.add(round(p0 + d, 6))
PHIS = sorted(p for p in phis if -math.pi / 2 + 0.004 < p < math.pi / 2 - 0.004)

NA = 80
rng = np.random.default_rng(3)
KREUK = [(rng.uniform(0, 2 * math.pi), rng.uniform(0, 2 * math.pi)) for _ in range(4)]
def kreuk(th, d, hn):
    """kreukels bij een lasnaad: onregelmatige golfjes rondom, uitdovend van de naad af."""
    a = 0.0
    for k, (f1, f2) in zip((17, 23, 11, 7), KREUK):
        a += math.sin(k * th + f1 + 6 * math.sin(2 * th + f2)) / k ** 0.5
    golf = 0.0030 if hn < 0 else 0.0020
    return golf * a * 0.45 * math.exp(-abs(d) / 0.022) * (1 if d * hn <= 0 else 0.55)

def lijf():
    V, UV = [], []
    for phi in PHIS:
        r, h = prof(phi); nr, nh = normaal2(phi)
        # opgelaste lap: dun verhoogd randje bovenop en onderop, rond afgewerkt
        off = 0.0
        for rl, boven in ((LAP_B, True), (LAP_O, False)):
            if (h > 0) == boven:
                x = (rl - r) / 0.0025; off += LAPDIK * (0.5 + 0.5 * math.tanh(x))
        # lasnaden: smalle insnoering
        for hn in NAADEN + (0.0,):
            d = h - hn; off -= {0.08: 0.0005, -0.11: 0.0011, 0.0: 0.0008}[hn] * math.exp(-(d / 0.004) ** 2)
        for j in range(NA + 1):
            th = -math.pi / 2 + 2 * math.pi * j / NA                       # uv-naad aan de linkerkant (-x)
            o2 = off
            for hn in NAADEN: o2 += kreuk(th, h - hn, hn)
            if 0.0 < abs(h) < 0.05: o2 += kreuk(th + 1.3, h, 0.001) * 0.6      # kreukel langs de kleurovergang
            rr, hh = r + nr * o2, h + nh * o2
            V.append((rr * math.sin(th), YC + hh, rr * math.cos(th)))
            UV.append((j / NA, min(max((hh + H) / (2 * H), 0.002), 0.998)))     # lap niet over de rand laten lopen
    ni, nj = len(PHIS), NA + 1
    F = raster(ni, nj, sluit_j=False)
    # polen
    for i, (hp, kant) in ((0, (-H - LAPDIK, -1)), (ni - 1, (H + LAPDIK, 1))):
        c = len(V); V.append((0.0, YC + hp, 0.0)); UV.append((0.5, 0.998 if kant > 0 else 0.002))
        for j in range(nj - 1):
            a, b2 = i * nj + j, i * nj + j + 1
            F.append((c, a, b2) if kant > 0 else (c, b2, a))
    deel(V, F, PVC, UV)
lijf()
YTOP, YBOT = YC + H + LAPDIK, YC - H - LAPDIK

# ================= lipjes met D-ringen =================
def buis(pad, rd, m, seg=12, dicht=True, uv=None):
    """buis met straal rd langs pad (N x 3); dicht = gesloten lus."""
    p = np.asarray(pad, float); n = len(p); V = []
    for i in range(n):
        tg = p[(i + 1) % n] - p[i - 1] if dicht else p[min(i + 1, n - 1)] - p[max(i - 1, 0)]
        tg /= np.linalg.norm(tg)
        a = np.cross(tg, [0, 0, 1.0]) if abs(tg[2]) < 0.9 else np.cross(tg, [1.0, 0, 0])
        a /= np.linalg.norm(a); b2 = np.cross(tg, a)
        for k in range(seg):
            w = 2 * math.pi * k / seg; V.append(p[i] + rd * (math.cos(w) * a + math.sin(w) * b2))
    F = []
    for i in range(n if dicht else n - 1):
        i2 = (i + 1) % n
        for k in range(seg):
            k2 = (k + 1) % seg; F.append((i * seg + k, i * seg + k2, i2 * seg + k2, i2 * seg + k))
    deel(V, F, m, None if uv is None else [uv] * len(V))

def d_ring(y0, breed, hoog, rd, kant):
    """D-ring in het x-y-vlak: rechte stang op hoogte y0 (langs x), boog naar kant (+1 omhoog, -1 omlaag)."""
    hb = breed / 2; rh = 0.004; pad = []
    # rechte stang met afgeronde hoeken, dan de boog (halve ellips over de volle breedte)
    for k in range(9):
        x = -hb + rh + (2 * hb - 2 * rh) * k / 8; pad.append((x, y0, 0.0))
    for k in range(1, 6):
        a = -math.pi / 2 + math.pi / 2 * k / 5; pad.append((hb - rh + rh * math.cos(a), y0 + kant * (rh + rh * math.sin(a)), 0.0))
    for k in range(1, 28):
        a = math.pi * k / 28
        pad.append((hb * math.cos(a), y0 + kant * (rh + (hoog - rh) * math.sin(a) ** 0.85), 0.0))
    for k in range(0, 5):
        a = math.pi + math.pi / 2 * k / 5; pad.append((-hb + rh + rh * math.cos(a), y0 + kant * (rh + rh * math.sin(a)), 0.0))
    buis(pad, rd, RVS, 12, True)

def lipje(ybasis, kant, ystang, breed, uvkleur):
    """pvc-lipje dat vanaf de lap om de rechte stang van de ring slaat (dubbel gelegd bandje)."""
    t = 0.0011; rs = 0.0042                    # halve dikte, straal om de stang
    # pad in (z, y): voet voor, omhoog, om de stang, omlaag, voet achter
    pad = []
    for k in range(6):                          # voorzijde omhoog
        f = k / 5; pad.append((0.0075 - 0.0035 * f ** 0.7, ybasis + (ystang - ybasis) * f))
    for k in range(1, 12):
        a = math.pi * k / 12; pad.append((0.004 * math.cos(a), ystang + kant * rs * math.sin(a)))
    for k in range(6):
        f = 1 - k / 5; pad.append((-(0.0075 - 0.0035 * f ** 0.7), ybasis + (ystang - ybasis) * f))
    pad = np.array(pad)
    nx = 9; V = []
    for i in range(len(pad)):
        a = pad[max(i - 1, 0)]; b2 = pad[min(i + 1, len(pad) - 1)]; tg = b2 - a; tg /= np.linalg.norm(tg)
        nrm = np.array([-tg[1], tg[0]])
        for kx in range(nx):
            x = -breed / 2 + breed * kx / (nx - 1)
            rond = 1 - (abs(x) / (breed / 2)) ** 8                          # afgeronde zijkanten
            for s in (1, -1):
                q = pad[i] + s * t * max(rond, 0.25) * nrm
                V.append((x, q[1], q[0]))
    F = []
    w = nx * 2
    for i in range(len(pad) - 1):
        for kx in range(nx - 1):
            a0 = i * w + kx * 2; a1 = a0 + 2; b0 = a0 + w; b1 = a1 + w
            F.append((a0, a1, b1, b0)); F.append((a0 + 1, b0 + 1, b1 + 1, a1 + 1))
        for kx, s in ((0, -1), (nx - 1, 1)):
            a0 = i * w + kx * 2; b0 = a0 + w
            F.append((a0, b0, b0 + 1, a0 + 1) if s < 0 else (a0, a0 + 1, b0 + 1, b0))
    if kant < 0: F = [f[::-1] for f in F]
    deel(V, F, PVC, [uvkleur] * len(V))

UV_GROEN, UV_ZWART = (0.07, 0.93), (0.07, 0.07)
# boven: lipje 1,2 cm hoog, ring 3,6 x 3,0 cm (foto)
YS_B = YTOP + 0.011
lipje(YTOP - 0.001, 1, YS_B, 0.028, UV_GROEN)
d_ring(YS_B, 0.036, 0.031, 0.002, 1)
# onder: zelfde opbouw, ring iets ruimer (foto: ~4 cm), hangt recht omlaag aan het ankertouw
YS_O = YBOT - 0.011
lipje(YBOT + 0.001, -1, YS_O, 0.028, UV_ZWART)
d_ring(YS_O, 0.040, 0.034, 0.002, -1)

# ================= ventiel (achterkant, op het groen) =================
def ventiel():
    th = math.pi; hv = 0.06
    phi = phi_bij_h(hv); r, h = prof(phi); nr, nh = normaal2(phi)
    o = np.array([r * math.sin(th), YC + h, r * math.cos(th)])
    n = np.array([nr * math.sin(th), nh, nr * math.cos(th)]); n /= np.linalg.norm(n)
    a = np.cross(n, [0, 1.0, 0]); a /= np.linalg.norm(a); b2 = np.cross(n, a)
    # draaiprofiel (afstand langs n, straal): voetflens, hals, dop met ribbels
    pr = [(-0.002, 0.0135), (0.0008, 0.0135), (0.0016, 0.0125), (0.0020, 0.0085), (0.0040, 0.0075), (0.0045, 0.0082),
          (0.0105, 0.0082), (0.0115, 0.0074), (0.0118, 0.0)]
    seg = 24; V = []
    for d, rr in pr:
        for k in range(seg):
            w = 2 * math.pi * k / seg
            rib = 1 + (0.06 if 0.0045 < d < 0.0105 and k % 2 else 0)
            V.append(o + n * d + rr * rib * (math.cos(w) * a + math.sin(w) * b2))
    F = raster(len(pr), seg)
    deel(V, F, VENTIEL)
ventiel()

# ================= naar Blender =================
mats = []
bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')
for v, f, m, uv in DELEN:
    if m not in mats: mats.append(m)
    mi = mats.index(m)
    bv = [bm.verts.new(P(*p)) for p in v]
    for fc in f:
        try: face = bm.faces.new([bv[k] for k in fc])
        except ValueError: continue
        face.material_index = mi; face.smooth = True
        if uv is not None:
            for lp, k in zip(face.loops, fc): lp[uvl].uv = uv[k]
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
me = bpy.data.meshes.new('boei-lijf'); bm.to_mesh(me); bm.free()
for m in mats: me.materials.append(m)
me.set_sharp_from_angle(angle=math.radians(60))

wortel = bpy.data.objects.new('madcat-boei', None); sc.collection.objects.link(wortel)
boei = bpy.data.objects.new('boei', None); sc.collection.objects.link(boei); boei.parent = wortel
o = bpy.data.objects.new('boei-lijf', me); sc.collection.objects.link(o); o.parent = boei

def leeg(naam, p):
    e = bpy.data.objects.new(naam, None); e.empty_display_size = 0.02; e.location = P(*p)
    sc.collection.objects.link(e); e.parent = boei
leeg('lijn-punt', (0.0, YS_B + 0.031 - 0.002, 0.0))        # binnenkant top van de bovenste ring
leeg('anker-punt', (0.0, YS_O - 0.034 + 0.002, 0.0))       # binnenkant onderin de onderste ring

# ================= clip 'dobberen': 3 s, naadloos (alleen grond- en eerste boventoon) =================
from bpy_extras import anim_utils
FPS, NFR = 30, 90
sc.render.fps = FPS; sc.frame_start = 0; sc.frame_end = NFR
boei.rotation_mode = 'XYZ'
act = bpy.data.actions.new('dobberen'); ad = boei.animation_data_create(); ad.action = act
try:
    slot = act.slots.new(id_type='OBJECT', name=boei.name); ad.action_slot = slot
    fcs = anim_utils.action_ensure_channelbag_for_slot(act, slot).fcurves
except Exception as e:
    print('oude actie-api', e); fcs = act.fcurves
fr = np.arange(NFR + 1, dtype=float); w = 2 * math.pi * fr / NFR
# spel: y op en neer (+-1,5 cm), kantelen om spel-x (Blender x) en spel-z (Blender -y)
dy = 0.012 * np.sin(w) + 0.003 * np.sin(2 * w + 0.7)
rx = math.radians(3.5) * np.sin(w + 0.9) + math.radians(1.0) * np.sin(2 * w + 2.1)
rz = math.radians(2.5) * np.sin(w + 2.4) + math.radians(0.8) * np.sin(2 * w + 0.3)
dxz = 0.004 * np.sin(w + 1.5)                                           # klein beetje heen en weer drijven
for pad, idx, val in (('location', 0, 0 * fr), ('location', 1, -dxz), ('location', 2, dy),
                      ('rotation_euler', 0, rx), ('rotation_euler', 1, -rz), ('rotation_euler', 2, 0 * fr)):
    fc = fcs.new(pad, index=idx); fc.keyframe_points.add(len(fr))
    co = np.empty(2 * len(fr)); co[0::2] = fr; co[1::2] = val; fc.keyframe_points.foreach_set('co', co)
    for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
    fc.update()
tr = ad.nla_tracks.new(); tr.name = 'dobberen'; st = tr.strips.new('dobberen', 0, act)
try: st.action_slot = ad.action_slot
except Exception: pass
ad.action = None

bb = np.array([list(o.matrix_world @ vv.co) for vv in me.vertices])
print('maten (spel x, y, z):', round(bb[:, 0].max() - bb[:, 0].min(), 4), round(bb[:, 2].max() - bb[:, 2].min(), 4),
      round(bb[:, 1].max() - bb[:, 1].min(), 4), 'y van', round(bb[:, 2].min(), 4), 'tot', round(bb[:, 2].max(), 4),
      'driehoeken', sum(len(p.vertices) - 2 for p in me.polygons))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_animations=True)
