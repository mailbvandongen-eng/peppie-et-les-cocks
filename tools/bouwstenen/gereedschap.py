# Bouwsteen gereedschap (5-12): tuingereedschap met een houten steel en een ijzeren kop (riek, hark, schep, schop, schoffel).
# Een nieuw stuk gereedschap is een spec (JSON) met maten in millimeter; geen nieuw Blender-script.
#
#   blender -b --factory-startup -P tools/bouwstenen/gereedschap.py -- <spec.json> <uit.glb> <hout.png>
#
# Ligging in het bestand (R1): het gereedschap ligt plat op de grond, de steel langs x, de kop naar +x (het eind van de steel naar -x),
# de werkkant naar boven (+y: de holte van de schep, de voorkant van de spade, de tanden van de hark omhoog), het blad breed langs z.
# Onderkant op y = 0, midden van de omhullende doos op x = z = 0. Zo ligt het ook als los voorwerp (cannon-es-doos) op de grond,
# en draag je het met twee handen dwars voor je lijf (de lijn van de rechter- naar de linkerhand langs de steel).
#
# spec (mm):
#   "naam"     naam van de wortelknoop
#   "steel"    { "lengte": zichtbaar hout van het eind tot de dop, "d_eind": dikte aan het eind, "d_kop": dikte bij de dop, "seg": rondom (10) }
#   "handvat"  { "soort": "T" | "D" | "bol" | "geen", "breed", "d" }   T: dwarsstuk; D: beugel met dwarsstuk; bol: knop op het eind
#   "dop"      { "lengte", "d_steel", "d_kop" }   de ijzeren huls om het eind van de steel (hoort bij de kop, zelfde lak)
#   "kop"      { "soort": "vork" | "hark" | "schep" | "spade" | "schoffel", ... maten per soort, zie KOPPEN hieronder }
#   "lak"      { "kleur": [r, g, b], "metaal": 0-1, "ruw": 0-1 }   de kop (Polet: rood gelakt; blank staal: metaal 1)
#   "massa"    kg (het echte gewicht, uit de productpagina); "hout_dichtheid" kg/m3 (es: 690)
#   "grepen"   optioneel [achter, voor] in mm vanaf het eind van de steel; anders rond het zwaartepunt, 45 cm uit elkaar
# Knopen: <naam> (wortel), "steel" (hout: steel + handvat, één mesh), "kop" (ijzer: dop + kop, één mesh): twee tekenopdrachten (R17).
#   Lege knopen: "greep-achter" (rechterhand) en "greep-voor" (linkerhand) op de as van de steel, "zwaartepunt", "punt" (het werkende eind).
# Drukt af: maat, driehoeken, inhoud, of hij drijft, zwaartepunt en grepen (vanaf het eind van de steel).
import bpy, bmesh, sys, json, os, math
from mathutils import Vector
arg = sys.argv[sys.argv.index('--') + 1:]; SPEC, OUT, HOUT = arg[:3]
S = json.load(open(SPEC, encoding='utf8'))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sc = bpy.context.scene
def G(p): return Vector((p[0], -p[2], p[1]))   # spel-assen (x rechts, y omhoog, z voor) -> Blender (x, -z, y)
mm = lambda v: v / 1000.0

def mat_hout():
    m = bpy.data.materials.new('hout'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.abspath(HOUT)); nt.links.new(im.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.62; return m
def mat_lak(L):
    m = bpy.data.materials.new('ijzer'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*L['kleur'], 1); b.inputs['Roughness'].default_value = L.get('ruw', 0.4); b.inputs['Metallic'].default_value = L.get('metaal', 0.2)
    return m

HOUTDELEN, IJZERDELEN = [], []
def nieuw(naam, bm, lijst, hoek=40):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces: f.smooth = True
    me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); me.set_sharp_from_angle(angle=math.radians(hoek))
    o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o); lijst.append(o); return o

def langs(naam, pad, stralen, seg=8, lijst=None, uv=False, dicht=(True, True), rol=0.0, plat=1.0):
    """Een buis langs een pad (punten in m, spel-assen) met een straal per punt; ringen dwars op het pad. plat < 1: de doorsnede is
    een ellips (de korte as langs y van de ring). uv: u = lengte langs het pad (1 = 1 m), v = rondom (voor de houtnerf)."""
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap') if uv else None; P = [Vector(p) for p in pad]; ringen = []; acc = [0.0]
    for i in range(1, len(P)): acc.append(acc[-1] + (P[i] - P[i - 1]).length)
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        a = Vector((0, 1, 0)) if abs(t.y) < 0.9 else Vector((1, 0, 0)); u = t.cross(a).normalized(); v = t.cross(u).normalized()
        r = stralen[i]; ring = []
        for j in range(seg):
            h = rol + 2 * math.pi * j / seg
            ring.append(bm.verts.new(G(p + u * (r * math.cos(h)) + v * (r * plat * math.sin(h)))))
        ringen.append(ring)
    for i in range(len(ringen) - 1):
        a, b = ringen[i], ringen[i + 1]
        for j in range(seg):
            f = bm.faces.new((a[j], a[(j + 1) % seg], b[(j + 1) % seg], b[j]))
            if uvl:
                for l, (uu, vv) in zip(f.loops, [(acc[i], j / seg), (acc[i], (j + 1) / seg), (acc[i + 1], (j + 1) / seg), (acc[i + 1], j / seg)]): l[uvl].uv = (uu, vv)
    for k, ring in ((0, ringen[0]), (1, ringen[-1])):
        if dicht[k]:
            f = bm.faces.new(ring)
            if uvl:
                for l in f.loops: l[uvl].uv = (acc[0 if k == 0 else -1], 0.5)
    return nieuw(naam, bm, lijst if lijst is not None else IJZERDELEN)

def plaat(naam, rooster, dikte, lijst=None, hoek=35):
    """Een plaat met dikte om een middenvlak: rooster[i][j] = punt (m, spel-assen), i langs, j dwars. De rand rondom dicht."""
    n_i, n_j = len(rooster), len(rooster[0]); R = [[Vector(p) for p in rij] for rij in rooster]
    def normaal(i, j):
        a = R[min(i + 1, n_i - 1)][j] - R[max(i - 1, 0)][j]; b = R[i][min(j + 1, n_j - 1)] - R[i][max(j - 1, 0)]
        n = b.cross(a); return n.normalized() if n.length > 1e-9 else Vector((0, 1, 0))
    bm = bmesh.new(); boven = [[bm.verts.new(G(R[i][j] + normaal(i, j) * dikte / 2)) for j in range(n_j)] for i in range(n_i)]
    onder = [[bm.verts.new(G(R[i][j] - normaal(i, j) * dikte / 2)) for j in range(n_j)] for i in range(n_i)]
    for i in range(n_i - 1):
        for j in range(n_j - 1):
            bm.faces.new((boven[i][j], boven[i][j + 1], boven[i + 1][j + 1], boven[i + 1][j])); bm.faces.new((onder[i][j], onder[i + 1][j], onder[i + 1][j + 1], onder[i][j + 1]))
    rand = [(0, j) for j in range(n_j)] + [(i, n_j - 1) for i in range(1, n_i)] + [(n_i - 1, j) for j in range(n_j - 2, -1, -1)] + [(i, 0) for i in range(n_i - 2, 0, -1)]
    for k in range(len(rand)):
        (i0, j0), (i1, j1) = rand[k], rand[(k + 1) % len(rand)]
        try: bm.faces.new((boven[i0][j0], onder[i0][j0], onder[i1][j1], boven[i1][j1]))
        except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    return nieuw(naam, bm, lijst if lijst is not None else IJZERDELEN, hoek)

# ---------------- steel, handvat, dop ----------------
ST = S['steel']; SEG = ST.get('seg', 10); L = mm(ST['lengte']); r_e, r_k = mm(ST['d_eind']) / 2, mm(ST['d_kop']) / 2
DOP = S['dop']; Ld = mm(DOP['lengte'])
n = max(2, int(L / 0.15)); pad = [(L * i / n, 0, 0) for i in range(n + 1)]
langs('steel', [(-0.002, 0, 0)] + pad + [(L + 0.012, 0, 0)], [r_e * 0.9] + [r_e + (r_k - r_e) * i / n for i in range(n + 1)] + [r_k * 0.97], SEG, HOUTDELEN, uv=True)
H = S.get('handvat', {'soort': 'geen'}); hs = H.get('soort', 'geen')
if hs == 'T':
    hb, hd = mm(H['breed']), mm(H['d'])
    langs('handvat', [(-hd / 2, 0, -hb / 2 + t * hb / 6) for t in range(7)], [hd / 2 * f for f in (0.8, 0.92, 1.0, 1.04, 1.0, 0.92, 0.8)], SEG, HOUTDELEN, uv=True)
elif hs == 'bol':
    hd = mm(H['d']); x0 = 0.0
    langs('handvat', [(x0 + 0.004, 0, 0), (x0 - 0.004, 0, 0), (x0 - hd * 0.35, 0, 0), (x0 - hd * 0.75, 0, 0), (x0 - hd * 0.97, 0, 0)], [r_e, r_e * 1.08, hd / 2, hd / 2 * 0.8, hd / 2 * 0.25], SEG, HOUTDELEN, uv=True)
elif hs == 'D':
    hb, hd, hl = mm(H['breed']), mm(H['d']), mm(H.get('hoog', 120))
    for k in (-1, 1): langs('d-arm', [(0.01, 0, 0), (-hl * 0.5, 0, k * hb * 0.32), (-hl + hd / 2, 0, k * hb / 2)], [r_e * 0.8, hd * 0.42, hd * 0.4], 6, HOUTDELEN, uv=True)
    langs('d-dwars', [(-hl, 0, -hb / 2 - hd * 0.4), (-hl, 0, hb / 2 + hd * 0.4)], [hd / 2, hd / 2], SEG, HOUTDELEN, uv=True)
dk = (mm(DOP['d_kop']) / 2); dst = mm(DOP['d_steel']) / 2
langs('dop', [(L, 0, 0), (L + 0.006, 0, 0), (L + Ld, 0, 0)], [dst, dst, dk], SEG)
X0 = L + Ld   # hier begint de kop

# ---------------- de kop ----------------
K = S['kop']; ks = K['soort']; punt = None
def blad(lang, breed, wvorm, a, nrm, B0, holte=0.0, ni=10, nj=9, kromming=0.0):
    """Middenvlak van een blad: van B0 langs a (lang), dwars langs z (breed), holte = hoe ver de randen omhoog komen (langs nrm),
    wvorm(t) = halve breedte als fractie (t = 0 bovenrand, 1 punt/snijkant), kromming = hoe ver de punt langs nrm buigt."""
    R = []
    for i in range(ni + 1):
        t = i / ni; w = breed / 2 * wvorm(t); rij = []
        for j in range(nj + 1):
            s = -1 + 2 * j / nj; z = s * w
            rij.append(B0 + a * (t * lang) + Vector((0, 0, z)) + nrm * (holte * s * s * wvorm(t) + kromming * t * t))
        R.append(rij)
    return R
if ks == 'vork':
    br, tl, td, tn, hals = mm(K['breed']), mm(K['tand_lang']), mm(K['tand_d']), K.get('tanden', 4), mm(K.get('hals', 40))
    langs('hals', [(X0, 0, 0), (X0 + hals, 0, 0)], [dk, td * 0.75], 8, plat=0.7)
    w = br / 2 - td / 2
    langs('schouder', [(X0 + hals, 0, -w - td * 0.3), (X0 + hals, 0, -w * 0.5), (X0 + hals, 0, 0), (X0 + hals, 0, w * 0.5), (X0 + hals, 0, w + td * 0.3)], [td * 0.55, td * 0.75, td * 0.9, td * 0.75, td * 0.55], 6, plat=1.2)
    for i in range(tn):
        z = -w + 2 * w * i / (tn - 1); pts = [(X0 + hals + tl * t, mm(K.get('bocht', 12)) * t * t, z) for t in (0, 0.25, 0.5, 0.75, 0.94, 1.0)]
        langs('tand', pts, [td / 2 * 1.15, td / 2, td / 2 * 0.9, td / 2 * 0.75, td / 2 * 0.5, td / 2 * 0.15], 4, rol=math.pi / 4)
    punt = (X0 + hals + tl, mm(K.get('bocht', 12)), 0)
elif ks == 'hark':
    br, tl, td, tn, hals, bd = mm(K['breed']), mm(K['tand_lang']), mm(K['tand_d']), K['tanden'], mm(K.get('hals', 60)), mm(K.get('balk_d', 12))
    langs('hals', [(X0, 0, 0), (X0 + hals * 0.5, 0, 0), (X0 + hals, 0, 0)], [dk, dk * 0.55, bd * 0.55], 8)
    langs('balk', [(X0 + hals, 0, -br / 2), (X0 + hals, 0, br / 2)], [bd / 2, bd / 2], 6, plat=0.8)
    w = br / 2 - td
    for i in range(tn):
        z = -w + 2 * w * i / (tn - 1); x = X0 + hals
        langs('tand', [(x, 0, z), (x - 0.002, tl * 0.5, z), (x - mm(K.get('bocht', 6)), tl, z)], [td / 2, td / 2 * 0.85, td / 2 * 0.45], 5)
    punt = (X0 + hals, tl, 0)
elif ks in ('schep', 'spade'):
    br, ln, dikte, lift = mm(K['breed']), mm(K['lang']), mm(K.get('dikte', 2.5)), math.radians(K.get('lift', 0))
    a = Vector((math.cos(lift), math.sin(lift), 0)); nrm = Vector((-math.sin(lift), math.cos(lift), 0))
    hals = mm(K.get('hals', 50)); B0 = Vector((X0 + hals, mm(K.get('zak', 0)), 0))
    if ks == 'schep':
        sch = K.get('schouder', 0.5)
        def wv(t): return 1.0 if t <= sch else max(0.04, math.cos((t - sch) / (1 - sch) * math.pi / 2) ** K.get('puntig', 0.75))
    else:
        def wv(t): return 1.0 - 0.03 * t - (0.0 if t < 0.93 else 0.1 * ((t - 0.93) / 0.07) ** 2)
    R = blad(ln, br, wv, a, nrm, B0, mm(K.get('holte', 0)), 12 if ks == 'schep' else 8, 10 if ks == 'schep' else 6, mm(K.get('kromming', 0)))
    plaat('blad', R, dikte)
    # de hals: de dop loopt taps uit op het blad (een strook op de rug, en bij de spade ook op de voorkant)
    langs('hals', [(X0, 0, 0), (X0 + hals * 0.5, (B0.y) * 0.5, 0), tuple(B0 + a * 0.004)], [dk, dk * 0.8, dk * 0.55], 8, plat=0.75)
    for kant in ((-1, 1) if ks == 'spade' else (-1,)):
        strook = [[B0 + a * (ln * K.get('strook', 0.3) * t) + nrm * (kant * (dikte / 2 + 0.0012) + mm(K.get('holte', 0)) * 0) + Vector((0, 0, s * (0.018 - 0.013 * t))) for s in (-1, 0, 1)] for t in (0, 0.5, 1)]
        plaat('strook', strook, 0.0024)
    if K.get('stap'):   # bovenrand van de spade omgezet: een smalle strook om op te trappen
        st = mm(K['stap']); plaat('stap', blad(st, br * 0.995, lambda t: 1.0, a, nrm, B0 + nrm * (dikte / 2 + 0.002), 0, 1, 6), 0.004)
    tip = B0 + a * ln + nrm * (mm(K.get('kromming', 0))); punt = tuple(tip)
elif ks == 'schoffel':
    br, ln, dikte, hk = mm(K['breed']), mm(K['lang']), mm(K.get('dikte', 3)), math.radians(K.get('hoek', 27))
    hals, arm_l, zak = mm(K.get('hals', 30)), mm(K.get('arm', 90)), mm(K.get('zak', 45))
    langs('hals', [(X0, 0, 0), (X0 + hals, 0, 0)], [dk, dk * 0.7], 8)
    a = Vector((math.cos(hk), -math.sin(hk), 0)); nrm = Vector((math.sin(hk), math.cos(hk), 0)); B0 = Vector((X0 + hals + arm_l, -zak, 0))
    zarm = br / 2 - 0.012
    for k in (-1, 1):
        langs('arm', [(X0 + hals - 0.005, 0, k * 0.004), (X0 + hals + arm_l * 0.45, -zak * 0.25, k * zarm * 0.55), (X0 + hals + arm_l * 0.85, -zak * 0.8, k * zarm * 0.95), tuple(B0 + a * 0.006 + Vector((0, 0, k * zarm)))],
              [0.0055, 0.005, 0.0045, 0.0045], 6)
    plaat('blad', blad(ln, br, lambda t: 1.0, a, nrm, B0, 0, 3, 4), dikte)
    punt = tuple(B0 + a * ln)
else:
    raise SystemExit('onbekende kop: ' + ks)

# ---------------- samenvoegen: één mesh hout, één mesh ijzer (R17: twee tekenopdrachten) ----------------
def voeg(lijst, naam, m):
    bpy.ops.object.select_all(action='DESELECT')
    for o in lijst: o.select_set(True)
    bpy.context.view_layer.objects.active = lijst[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = naam; o.data.name = naam
    o.data.materials.clear(); o.data.materials.append(m); return o
steel = voeg(HOUTDELEN, 'steel', mat_hout()); kop = voeg(IJZERDELEN, 'kop', mat_lak(S['lak']))

def inhoud(o):
    """Inhoud (m3) en zwaartepunt (Blender-assen) van een gesloten mesh (tetraëders vanaf de oorsprong)."""
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=bm.faces); v = 0.0; c = Vector()
    for f in bm.faces:
        a, b, d = (x.co for x in f.verts); t = a.dot(b.cross(d)) / 6; v += t; c += t * (a + b + d) / 4
    bm.free(); return abs(v), (c / v if abs(v) > 1e-12 else Vector())
v_h, c_h = inhoud(steel); v_k, c_k = inhoud(kop)
m_h = v_h * S.get('hout_dichtheid', 690); m_k = max(0.05, S['massa'] - m_h)
zp = (c_h * m_h + c_k * m_k) / (m_h + m_k)   # Blender-assen
zp_x = zp.x
if S.get('grepen'): g_a, g_v = mm(S['grepen'][0]), mm(S['grepen'][1])
else:
    g_v = min(zp_x + 0.2, L - 0.05); g_a = g_v - 0.45
r_op = lambda x: r_e + (r_k - r_e) * max(0, min(1, x / L))

# ---------------- op zijn plek: onderkant y = 0, midden x = z = 0 ----------------
wortel = bpy.data.objects.new(S['naam'], None); sc.collection.objects.link(wortel)
bpy.context.view_layer.update()
pts = [o.matrix_world @ v.co for o in (steel, kop) for v in o.data.vertices]
mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))); mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
schuif = Vector((-(mn.x + mx.x) / 2, -(mn.y + mx.y) / 2, -mn.z))
for o in (steel, kop): o.location = schuif; o.parent = wortel
def leeg(naam, p):
    e = bpy.data.objects.new(naam, None); sc.collection.objects.link(e); e.parent = wortel; e.location = G(p) + schuif; e.empty_display_size = 0.02; return e
leeg('greep-achter', (g_a, 0, 0)); leeg('greep-voor', (g_v, 0, 0)); leeg('punt', punt)
e = bpy.data.objects.new('zwaartepunt', None); sc.collection.objects.link(e); e.parent = wortel; e.location = zp + schuif

tri = sum(len(p.vertices) - 2 for o in (steel, kop) for p in o.data.polygons)
dicht = S['massa'] / (v_h + v_k)
print('MAAT %s: lang %.0f x breed %.0f x hoog %.0f mm | driehoeken %d | hout %.2f l (%.2f kg), ijzer %.2f l (%.2f kg), %.0f kg/m3: %s | zwaartepunt %.0f mm van het eind | grepen %.0f en %.0f mm (steel %.1f en %.1f mm dik)' % (
    S['naam'], (mx.x - mn.x) * 1000, (mx.y - mn.y) * 1000, (mx.z - mn.z) * 1000, tri, v_h * 1000, m_h, v_k * 1000, m_k, dicht, 'drijft' if dicht < 1000 else 'zinkt',
    zp_x * 1000, g_a * 1000, g_v * 1000, r_op(g_a) * 2000, r_op(g_v) * 2000))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=True, export_normals=True, export_animations=False, export_extras=False)
print('geschreven', OUT)
