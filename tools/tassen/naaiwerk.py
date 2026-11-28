# Gedeeld naaiwerk voor de vistassen (tools/tassen/vistas-*.py): stofmaterialen, zachte "blokken" (afgeronde doos die
# in het midden van elk vlak opbolt, met wat plooien), biezen langs de naden, ritsen met schuiver en rubberen trekker,
# platte banden (webbing), gespen, D-ringen en het logoplaatje.
# Alles wordt in spel-assen gerekend (x rechts, y omhoog, z naar voren) en pas bij het maken van de mesh omgezet naar
# Blender (x, -z, y). Aan het eind voegt klaar() alles samen tot één object (weinig draw calls op telefoons) en exporteert.
import bpy, bmesh, os, math
import numpy as np
from mathutils import Vector, Matrix, noise

HIER = os.path.dirname(os.path.abspath(__file__))
def P(v): return Vector((v[0], -v[2], v[1]))
def V(x, y, z): return Vector((x, y, z))

def leeg():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
    for m in list(bpy.data.materials): bpy.data.materials.remove(m)

# ---------- materialen ----------
_stof = None
def stofbeeld(tint, naam):
    """stof.jpg (grijs weefsel uit de productfoto) gekleurd naar tint (lineaire RGB, gemiddelde)."""
    global _stof
    if _stof is None:
        im = bpy.data.images.load(os.path.join(HIER, 'stof.jpg')); px = np.empty(len(im.pixels), dtype=np.float32)
        im.pixels.foreach_get(px); _stof = (px.reshape(-1, 4), im.size[0], im.size[1])
    px, w, h = _stof; px = px.copy(); srgb = [1.055 * c ** (1 / 2.4) - 0.055 if c > 0.0031 else 12.92 * c for c in tint]   # beeldpixels zijn sRGB
    px[:, :3] *= np.array(srgb, dtype=np.float32) / px[:, :3].mean(0); px = np.clip(px, 0, 1)
    n = bpy.data.images.new(naam, w, h); n.pixels.foreach_set(px.ravel()); n.file_format = 'JPEG'; n.pack(); return n
_normaal = None
def mat(naam, kleur, rough=0.85, metal=0.0, stof=True, ns=0.5, beeld=None):
    global _normaal
    m = bpy.data.materials.new(naam); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*kleur, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if stof and beeld is None and naam == 'stof': beeld = stofbeeld(kleur, naam + '-kleur')   # alleen de hoofdstof krijgt het weefsel als kleurbeeld; de rest alleen de normaalkaart (kleiner bestand)
    if beeld: t = nt.nodes.new('ShaderNodeTexImage'); t.image = beeld; nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if stof:
        if _normaal is None: _normaal = bpy.data.images.load(os.path.join(HIER, 'stof-normaal.jpg')); _normaal.colorspace_settings.name = 'Non-Color'
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = _normaal; nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = ns
        nt.links.new(t.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    return m
def logomat():
    return mat('logo', (1, 1, 1), 0.6, stof=False, beeld=bpy.data.images.load(os.path.join(HIER, 'logo.jpg')))

# ---------- mesh-bouwer: verzamelt vlakken (spel-assen) met uv en materiaalnummer ----------
class Bouwer:
    def __init__(s, mats): s.bm = bmesh.new(); s.uv = s.bm.loops.layers.uv.new('UV'); s.mats = mats
    def mi(s, m):
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def vlak(s, pts, uvs, m):
        vs = [s.bm.verts.new(P(p)) for p in pts]
        try: f = s.bm.faces.new(vs)
        except ValueError: return
        f.material_index = s.mi(m); f.smooth = True
        for l, t in zip(f.loops, uvs): l[s.uv].uv = t
    def rooster(s, pts, uvs, m, dicht_u=False, mfn=None):
        """pts[j][i] en uvs[j][i]; vlakken tussen de rijen. dicht_u: i loopt rond."""
        nv, nu = len(pts), len(pts[0]); vs = [[s.bm.verts.new(P(p)) for p in r] for r in pts]
        for j in range(nv - 1):
            for i in range(nu if dicht_u else nu - 1):
                i2 = (i + 1) % nu; q = (vs[j][i], vs[j][i2], vs[j + 1][i2], vs[j + 1][i])
                try: f = s.bm.faces.new(q)
                except ValueError: continue
                f.material_index = s.mi(mfn(j, i) if mfn else m); f.smooth = True
                for l, (jj, ii) in zip(f.loops, ((j, i), (j, i2), (j + 1, i2), (j + 1, i))):
                    l[s.uv].uv = uvs[jj][ii]
        return vs
    def object(s, naam, ouder=None):
        bmesh.ops.remove_doubles(s.bm, verts=s.bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(s.bm, faces=s.bm.faces)
        me = bpy.data.meshes.new(naam); s.bm.to_mesh(me); s.bm.free(); o = bpy.data.objects.new(naam, me)
        bpy.context.scene.collection.objects.link(o)
        for m in s.mats: me.materials.append(m)
        if ouder: o.parent = ouder
        return o

# ---------- het zachte blok ----------
def _sin(t): return math.sin(t * math.pi / 2)
class Blok:
    """Afgeronde doos (halve maten h, randstraal r) rond mid. bol = opbolling per vlak (+x,-x,+y,-y,+z,-z) in meter,
    smal = (x, z) hoeveel de bovenkant smaller is (fractie), ruis = plooien (meter), vorm = extra functie (pos, p) -> pos."""
    def __init__(s, mid, h, r, bol=(0,) * 6, smal=(0, 0), ruis=0.0, zaad=0, vorm=None, n=(16, 12, 12)):
        s.mid, s.h, s.r, s.bol, s.smal, s.ruis, s.zaad, s.vorm, s.n = Vector(mid), Vector(h), r, bol, smal, ruis, zaad, vorm, n
    def kern(s, p):
        q = Vector([p[i] * s.h[i] for i in range(3)])
        inn = Vector([max(-(s.h[i] - s.r), min(s.h[i] - s.r, q[i])) for i in range(3)])
        d = q - inn
        n = d.normalized() if d.length > 1e-9 else Vector([1 if i == max(range(3), key=lambda k: abs(p[k])) else 0 for i in range(3)])
        pos = inn + n * s.r
        for i in range(3):
            w = abs(p[i]) ** 6
            for j in range(3):
                if j != i: w *= max(0.0, 1 - p[j] ** 2)
            pos[i] += math.copysign(s.bol[2 * i + (0 if p[i] >= 0 else 1)] * w, p[i])
        if s.ruis:                               # plooien: zacht, en nul op de naden
            k = max(range(3), key=lambda i: abs(p[i])); e = min(1 - p[j] ** 2 for j in range(3) if j != k)
            pos += n * s.ruis * noise.noise(pos * 9 + Vector((s.zaad * 3.1, 1.7, 0.3))) * min(1, e * 4)
        t = (p[1] + 1) / 2
        pos.x *= 1 - s.smal[0] * t; pos.z *= 1 - s.smal[1] * t
        if s.vorm: pos = s.vorm(pos, p)
        return s.mid + pos
    def normaal(s, p):
        """normaal op de buitenkant in kubuscoördinaat p (numeriek)."""
        k = max(range(3), key=lambda i: abs(p[i])); a, b = [i for i in range(3) if i != k]; e = 2e-3
        def at(i, d):
            q = list(p); q[i] = max(-1, min(1, q[i] + d)); return s.kern(q)
        ta = at(a, e) - at(a, -e); tb = at(b, e) - at(b, -e); n = ta.cross(tb).normalized()
        out = Vector([0, 0, 0]); out[k] = math.copysign(1, p[k])
        if n.dot(out) < 0: n = -n
        return n
    def randnormaal(s, p):
        """normaal op een rand/hoek: richting van de binnendoos naar het punt."""
        q = Vector([p[i] * s.h[i] for i in range(3)]); inn = Vector([max(-(s.h[i] - s.r), min(s.h[i] - s.r, q[i])) for i in range(3)])
        d = q - inn; return d.normalized() if d.length > 1e-9 else s.normaal(p)
    def punt(s, p, uit=0.0): return s.kern(p) + s.normaal(p) * uit
    def mesh(s, B, m, mfn=None, tegel=0.05, open_boven=False):
        """mfn(p) -> materiaal (bv. bodem anders); tegel = meter per herhaling van de stoftextuur."""
        for k in range(3):
            for sg in (1, -1):
                if open_boven and k == 1 and sg == 1: continue
                a, b = [i for i in range(3) if i != k]; na, nb = s.n[a], s.n[b]
                pts, uvs = [], []
                for j in range(nb + 1):
                    rij, ru = [], []
                    for i in range(na + 1):
                        p = [0, 0, 0]; p[k] = sg; p[a] = _sin(-1 + 2 * i / na); p[b] = _sin(-1 + 2 * j / nb)
                        v = s.kern(p); rij.append(v)
                        if k == 1: ru.append((v.x / tegel, v.z / tegel))
                        elif k == 0: ru.append((v.z / tegel, v.y / tegel))
                        else: ru.append((v.x / tegel, v.y / tegel))
                    pts.append(rij); uvs.append(ru)
                ff = None
                if mfn:
                    def ff(j, i, pts=pts, k=k, sg=sg):
                        c = (pts[j][i] + pts[j + 1][min(i + 1, len(pts[0]) - 1)]) / 2 - s.mid
                        return mfn(c)
                B.rooster(pts, uvs, m, mfn=ff)

# ---------- buizen, banden, doosjes ----------
def assen(t, n):
    """orthonormaal stelsel uit raaklijn t en (ongeveer) normaal n."""
    t = t.normalized(); z = (n - t * n.dot(t)); z = z.normalized() if z.length > 1e-6 else t.orthogonal().normalized(); return t, z, t.cross(z)
def buis(B, pts, r, m, zijden=10, dicht=True, plat=1.0, normals=None, tegel=0.05):
    """buis langs pts (spel-assen); plat < 1 drukt de doorsnede plat in de richting van normals (indien gegeven)."""
    ring, uvs = [], []; L = 0
    for k, p in enumerate(pts):
        t = (pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)])
        if normals: _, a, b = assen(t, normals[k])
        else: a = t.cross(V(0, 1, 0) if abs(t.normalized().y) < 0.9 else V(1, 0, 0)).normalized(); b = t.normalized().cross(a)
        if k: L += (p - pts[k - 1]).length
        ring.append([p + (a * math.cos(z / zijden * 2 * math.pi) * plat + b * math.sin(z / zijden * 2 * math.pi)) * r for z in range(zijden + 1)])
        uvs.append([(L / tegel, z / zijden * 2 * math.pi * r / tegel) for z in range(zijden + 1)])
    B.rooster(ring, uvs, m)
    if dicht:
        B.vlak(ring[0][:zijden][::-1], [(0, 0)] * zijden, m); B.vlak(ring[-1][:zijden], [(0, 0)] * zijden, m)
def band(B, pts, ns, w, d, m, tegel=0.04, dicht=True):
    """platte band (webbing) langs pts met bovenkant naar ns; breedte w, dikte d."""
    rings, uvs = [], []; L = 0
    for k, p in enumerate(pts):
        t = pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]; t, n, b = assen(t, ns[k])
        if k: L += (p - pts[k - 1]).length
        c = [p + n * d / 2 - b * w / 2, p + n * d / 2 + b * w / 2, p - n * d / 2 + b * w / 2, p - n * d / 2 - b * w / 2]
        rings.append(c + [c[0]]); uvs.append([(L / tegel, 0), (L / tegel, w / tegel), (L / tegel, (w + d) / tegel), (L / tegel, (2 * w + d) / tegel), (L / tegel, (2 * w + 2 * d) / tegel)])
    B.rooster(rings, uvs, m)
    if dicht: B.vlak(rings[0][:4][::-1], [(0, 0)] * 4, m); B.vlak(rings[-1][:4], [(0, 0)] * 4, m)
def kastje(B, mid, x, y, maten, r, m, seg=2):
    """afgerond doosje in mid; x en y = richtingen van de eerste twee maten (spel-assen)."""
    x = x.normalized(); z = x.cross(y).normalized(); y = z.cross(x)
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * maten[0], v.co.y * maten[1], v.co.z * maten[2]))
    if r > 0: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(r, min(maten) * 0.49), segments=seg, affect='EDGES', profile=0.5)
    for f in bm.faces:
        pts = [mid + x * v.co.x + y * v.co.y + z * v.co.z for v in f.verts]
        B.vlak(pts, [(v.co.x * 10, v.co.y * 10) for v in f.verts], m)
    bm.free()
def ellipsoide(B, mid, a, b, c, m, e_v=0.4, e_h=0.3, assen_=None, nu=32, nv=16, vorm=None, tegel=0.05):
    """superellipsoïde (kussen) met halve assen a (x), b (y), c (z); assen_ = (X, Y, Z) richtingen."""
    X, Y, Z = assen_ or (V(1, 0, 0), V(0, 1, 0), V(0, 0, 1))
    se = lambda x, e: math.copysign(abs(x) ** e, x); rij, ru = [], []
    for j in range(nv + 1):
        phi = -math.pi / 2 + math.pi * j / nv; r, u = [], []
        for i in range(nu + 1):
            th = 2 * math.pi * i / nu
            lx = a * se(math.cos(phi), e_v) * se(math.cos(th), e_h); lz = c * se(math.cos(phi), e_v) * se(math.sin(th), e_h); ly = b * se(math.sin(phi), e_v)
            l = V(lx, ly, lz)
            if vorm: l = vorm(l)
            r.append(mid + X * l.x + Y * l.y + Z * l.z); u.append((l.x / tegel, (l.z + l.y) / tegel))
        rij.append(r[::-1]); ru.append(u[::-1])
    B.rooster(rij, ru, m)
def dring(B, mid, X, Y, w, h, r, m):
    """D-ring: recht stuk langs X (breedte w), boog naar +Y (hoogte h)."""
    pts = [mid - X * w / 2 + Y * 0.0]
    for k in range(13): a = math.pi * k / 12; pts.append(mid + X * (-math.cos(a) * w / 2) + Y * (math.sin(a) * h))
    pts.append(mid - X * w / 2); buis(B, pts, r, m, zijden=6)

# ---------- naden, ritsen, trekkers ----------
def op_pad(blok, ps, uit=0.0, rand=False):
    """punten en normalen op het blok voor een lijst kubuscoördinaten."""
    pts = [blok.kern(p) for p in ps]; ns = [blok.randnormaal(p) if rand else blok.normaal(p) for p in ps]
    return [q + n * uit for q, n in zip(pts, ns)], ns
def lijn(a, b, n=24): return [[a[i] + (b[i] - a[i]) * k / n for i in range(3)] for k in range(n + 1)]
def bies(B, blok, ps, m, r=0.0035):
    pts, ns = op_pad(blok, ps, uit=r * 0.4, rand=True); buis(B, pts, r, m, zijden=6, dicht=False)
def rits(B, pts, ns, mband, mspiraal, w=0.011):
    """rits: platte band met een verhoogde spiraal in het midden."""
    band(B, [p + n * 0.0012 for p, n in zip(pts, ns)], ns, w, 0.0018, mband)
    buis(B, [p + n * 0.0026 for p, n in zip(pts, ns)], 0.0019, mspiraal, zijden=4, plat=0.6, normals=ns)
def trekker(B, p, n, t, mschuif, mrubber, mkoord, hang=V(0, -1, 0), lang=0.05):
    """schuiver op de rits in p (normaal n, rits-richting t) met de rubberen NXG-trekker en een koordje (foto c7)."""
    t, n, b = assen(t, n)
    kastje(B, p + n * 0.004, t, b, (0.016, 0.011, 0.006), 0.002, mschuif)
    d = hang - n * hang.dot(n); d = d.normalized() if d.length > 1e-4 else -b       # trekker valt langs de stof naar beneden
    a = p + n * 0.007; tab = a + d * 0.018
    kastje(B, tab, d, d.cross(n), (0.03, 0.011, 0.004), 0.003, mrubber)
    k0 = a + d * 0.033; pts = [k0 + d * (lang * k / 8) + n * (0.004 * math.sin(k / 8 * math.pi)) for k in range(9)]
    buis(B, pts, 0.0018, mkoord, zijden=6)
    ellipsoide(B, k0 + d * lang, 0.004, 0.004, 0.004, mkoord, nu=8, nv=4)
def plaatje(B, mid, n, x, L, H, m, dik=0.0016):
    """het rubberen logoplaatje (stadionvorm) met logo.jpg bovenop."""
    x, n, y = assen(x, n); y = n.cross(x); omtrek = []; R = H / 2
    for k in range(10): a = -math.pi / 2 + math.pi * k / 9; omtrek.append((L / 2 - R + R * math.cos(a), R * math.sin(a)))
    for k in range(10): a = math.pi / 2 + math.pi * k / 9; omtrek.append((-L / 2 + R + R * math.cos(a), R * math.sin(a)))
    uv = lambda u, v: (0.5 + u / L * 0.94, 0.5 + v / H * 0.82)
    top = [mid + n * dik + x * u + y * v for u, v in omtrek]; bot = [mid - n * 0.001 + x * u + y * v for u, v in omtrek]
    B.vlak(top, [uv(u, v) for u, v in omtrek], m)
    for k in range(len(omtrek)):
        k2 = (k + 1) % len(omtrek); B.vlak([bot[k], bot[k2], top[k2], top[k]], [uv(*omtrek[k])] * 4, m)

def u_pad(s0, s1, t0, t1, rc, n=60):
    """U-vormig pad in vlakcoördinaten: links omhoog, bovenlangs, rechts omlaag, met ronde hoeken (rc)."""
    pts = []
    def seg(a, b, k):
        for i in range(k): pts.append((a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k))
    seg((s0, t0), (s0, t1 - rc), n // 6)
    for i in range(8): a = math.pi - math.pi / 2 * i / 8; pts.append((s0 + rc + rc * math.cos(a), t1 - rc + rc * math.sin(a)))
    seg((s0 + rc, t1), (s1 - rc, t1), n // 3)
    for i in range(8): a = math.pi / 2 - math.pi / 2 * i / 8; pts.append((s1 - rc + rc * math.cos(a), t1 - rc + rc * math.sin(a)))
    seg((s1, t1 - rc), (s1, t0), n // 6); pts.append((s1, t0)); return pts
def randbies(B, blok, k, a, sa, b, sb, m, n=32, r=0.0035):
    """bies langs de rand van een blok waar as k loopt en de assen a, b vast op sa, sb staan."""
    if not blok.vorm: n = min(n, 8)          # zonder vorm-functie zijn de randen recht: weinig punten volstaan
    ps = []
    for t in range(n + 1):
        p = [0, 0, 0]; p[k] = -1 + 2 * t / n; p[a] = sa; p[b] = sb; ps.append(p)
    bies(B, blok, ps, m, r)

def boog(a, b, hoogte, n=16, omhoog=V(0, 1, 0)):
    """hangende/staande lus van a naar b die hoogte boven de lijn uitsteekt (sinusboog)."""
    return [a.lerp(b, k / n) + omhoog * hoogte * math.sin(math.pi * k / n) for k in range(n + 1)]
def glad(pts, n=48):
    """Catmull-Rom door de punten, n stappen."""
    pts = [pts[0]] + list(pts) + [pts[-1]]; uit = []
    seg = len(pts) - 3
    for k in range(n + 1):
        t = k / n * seg; i = min(int(t), seg - 1); u = t - i; p0, p1, p2, p3 = pts[i:i + 4]
        uit.append(0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3))
    return uit

def klaar(B, naam, uit, centreer=True):
    o = B.object(naam)
    # plaatsen: onderkant op y=0, midden op x=z=0 (spel-assen); centreer=False: alleen op de grond zetten
    # (als een losse band achter de tas het midden zou verschuiven; de tas zelf is dan al rond x=z=0 gebouwd)
    me = o.data; xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]; zs = [v.co.z for v in me.vertices]
    d = Vector((-(min(xs) + max(xs)) / 2, -(min(ys) + max(ys)) / 2, -min(zs)))
    if not centreer: d.x = d.y = 0
    for v in me.vertices: v.co += d
    print('maten (b x h x d, m): %.3f x %.3f x %.3f' % (max(xs) - min(xs), max(zs) - min(zs), max(ys) - min(ys)), 'vlakken', len(me.polygons))
    for ob in bpy.context.scene.objects: ob.select_set(ob == o)
    bpy.ops.export_scene.gltf(filepath=uit, export_format='GLB', export_yup=True, export_apply=True, use_selection=True,
                              export_image_format='JPEG', export_jpeg_quality=88)
    print('klaar', uit)
