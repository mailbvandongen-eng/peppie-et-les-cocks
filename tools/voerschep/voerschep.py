# blender -b -P tools/voerschep/voerschep.py -- <uit.glb>
# Ultimate Bait Scoop with Handle (voerschep met handvat) — zwart plastic voerschepje op een steel met rubber greep en
# lusje aan het eind; carp-/meervalvissers gooien er voer en pellets mee.
# Bronnen: visdeal.nl/t/voerscheppen/ultimate-bait-scoop-with-handle (één productfoto 600 x 254, "lengte 25 cm, rubberen
#   handvat, lus aan het einde, tuitvormige schep voor verder gooien") en ultimateangling.com (zelfde tekst; de serie
#   "Bait Scoops & Handles" heeft handvatten van 15 en 25 cm met universele schroefdraad). De foto blijft buiten de repo.
# Maten (herzien 1-12, ware grootte; de eigenaar vond de eerste versie met een bakje van 6,5 cm veel te klein):
#   Alle winkels noemen alleen "lengte 25 cm" (ultimateangling.com en/da/ie, visdeal.nl), zonder maat van het bakje.
#   Ultimate verkoopt hetzelfde handvat ook los als "Spoon Handle 25 cm" (en 15 cm) met universele schroefdraad: de 25 cm is
#   dus het handvat (van de schroefring tot de eindkap), niet het geheel. In de productfoto is het bakje dan, langs de as gemeten
#   en gecorrigeerd voor het perspectief (het bakje ligt dichter bij de camera), ± 17 cm lang en ± 9 cm breed; dat past bij
#   vergelijkbare scheppen (Trakker Bait Scoop L: 21,8 x 8,1 cm). Bakje 17 x 9 cm, 6 cm diep achteraan, hals 2,5 cm,
#   handvat 25 cm (greep 10 cm, 2,6 cm dik): totaal 44,5 cm zonder lus, ± 19,5 cm van tuit tot schroefring.
# Wat op de foto te zien is en hier gebouwd is:
#   - glanzend zwart schepje in tuitvorm: diep en rond achteraan, de rand loopt in een S-boog af naar een lage, brede tuit
#     vooraan; dunne rand met een klein omgerold lipje; bolle bodem; geen gaatjes.
#   - wit Ultimate-logo (icoon + woordmerk) op de zijkant (textuur logo.png, afgeleid van het merklogo, zie maak_logo.py).
#   - achteraan een taps halsje (bus) naar de steel, goudkleurig ringetje bij de schroefaansluiting, zwarte bus en een dunne
#     glanzend zwarte steel.
#   - donkergrijze rubber greep met kraag aan de steelkant, lengtegroeven en een ronde eindkap; plat zwart lusje (koord).
# Nodes: 'voerschep' (mesh), lege nodes 'greep' (midden van de greep, lokale +x langs de steel) en 'schep-midden'
#   (midden van de schepholte, ~1 cm boven de binnenbodem).
#   1-12: de greep (dikte, lengte) en de knoop 'greep' liggen precies waar ze in de eerste versie lagen (zelfde plek en stand in het
#   bestand), zodat de grepen in assets/grepen.json en tools/greepbank blijven kloppen; daarvoor ligt de schep met dezelfde
#   kanteling op de grond (de hoogte van de steelas wordt zo gekozen) en is de oorsprong niet meer het midden van de buitenmaat.
# Assen: spel-assen (x rechts, y omhoog, z naar voren) -> Blender (x, -z, y). Steel naar +x, opening omhoog, ligt op de
#   grond zoals hij neervalt (bolle bodem en greepeinde raken de grond), z = 0 in het midden; x zo dat 'greep' op zijn oude plek blijft.
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector, Matrix, Quaternion

ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT = ARGS[0]
HIER = os.path.dirname(os.path.abspath(__file__))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images):
    for d in list(coll): coll.remove(d)
sc = bpy.context.scene

def P(x, y, z): return Vector((x, -z, y))

# ---------- materialen ----------
def mat(naam, kleur, rough, metal=0.0, spec=0.5):
    m = bpy.data.materials.new(naam); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*kleur, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal; b.inputs['Specular IOR Level'].default_value = spec
    return m
PLASTIC = mat('zwart-plastic', (0.014, 0.013, 0.013), 0.14)          # foto: diep zwart, sterke glimlichten
STEEL = mat('steel-zwart', (0.010, 0.010, 0.011), 0.22)
RUBBER = mat('rubber-grijs', (0.045, 0.047, 0.050), 0.78, spec=0.3)    # foto: donker leigrijs, mat
GOUD = mat('ring-goud', (0.75, 0.52, 0.22), 0.3, metal=1.0)
KOORD = mat('koord-zwart', (0.018, 0.018, 0.020), 0.85, spec=0.25)
LOGO = bpy.data.materials.new('logo'); LOGO.use_nodes = True
nt = LOGO.node_tree; b = nt.nodes['Principled BSDF']
t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(HIER, 'logo.png')); t.extension = 'EXTEND'
nt.links.new(t.outputs['Color'], b.inputs['Base Color']); nt.links.new(t.outputs['Alpha'], b.inputs['Alpha'])
b.inputs['Roughness'].default_value = 0.3
LOGO.surface_render_method = 'BLENDED'

# ---------- onderdelen als (verts[N,3] spel-assen, faces, materiaal, uv of None) ----------
DELEN = []
def deel(v, f, m, uv=None): DELEN.append((np.asarray(v, float), list(f), m, uv))

def raster(V, ni, nj, sluit_j=True, sluit_i=False):
    """vlakken voor een raster van ni ringen x nj punten (index i*nj+j)."""
    f = []
    for i in range(ni - 1 + (1 if sluit_i else 0)):
        i2 = (i + 1) % ni
        for j in range(nj - (0 if sluit_j else 1)):
            j2 = (j + 1) % nj
            f.append((i * nj + j, i * nj + j2, i2 * nj + j2, i2 * nj + j))
    return f

# ================= het schepje =================
CX = -0.061                      # bodempunt (diepste punt) van de schep; achterkant op x = 0
RB, RF, HW = 0.061, 0.109, 0.045 # straal naar achter, naar de tuit, halve breedte
HB, HF = 0.060, 0.014            # randhoogte achter en bij de tuit
YB = 0.0                         # onderkant bodem
T = 0.0025                       # wanddikte
NSE = 2.5                        # superellips-exponent van de doorsnede (steile wand, vlakke bodem)
NF = 72                          # punten rond
def r_plan(phi):
    c, s = math.cos(phi), math.sin(phi)
    a, n = (RB, 2.0) if c >= 0 else (RF, 2.6)       # tuit breder afgerond (superellips), achterkant rond
    return (abs(c / a) ** n + abs(s / HW) ** n) ** (-1.0 / n)
def h_rand(phi):
    return HF + (HB - HF) * ((1 + math.cos(phi)) / 2) ** 0.7
def opp(phi, al, binnen=False):
    """punt op de buiten- (of binnen)wand: al = 0 bodem, pi/2 rand."""
    r, H = r_plan(phi), h_rand(phi)
    yb = YB + (T if binnen else 0.0); Ht = H - (0.0008 if binnen else 0.0)
    r = r - (T if binnen else 0.0)
    e = 2.0 / NSE
    rho = r * math.sin(al) ** e
    y = yb + (Ht - yb) * (1 - math.cos(al) ** e)
    return (CX + rho * math.cos(phi), y, rho * math.sin(phi))
PHIS = [2 * math.pi * j / NF for j in range(NF)]
AL = [math.pi / 2 * (i / 18) ** 0.85 for i in range(1, 19)]        # van bij de bodem naar de rand
def schep():
    V = []
    # buitenwand: bodem -> rand
    for a in AL: V += [opp(p, a) for p in PHIS]
    # omgerolde rand (lipje)
    for dr, dy in ((0.0011, 0.0004), (0.0007, 0.0016), (-0.0009, 0.0020), (-0.0021, 0.0008)):
        for p in PHIS:
            r, H = r_plan(p), h_rand(p)
            V.append((CX + (r + dr) * math.cos(p), H + dy, (r + dr) * math.sin(p)))
    # binnenwand: rand -> bodem
    for a in reversed(AL): V += [opp(p, a, True) for p in PHIS]
    ni = len(V) // NF
    F = raster(V, ni, NF)
    # polen
    po = len(V); V.append((CX, YB, 0.0)); pi_ = len(V); V.append((CX, YB + T, 0.0))
    for j in range(NF):
        j2 = (j + 1) % NF
        F.append((po, j2, j)); F.append((pi_, (ni - 1) * NF + j, (ni - 1) * NF + j2))
    deel(V, F, PLASTIC)
schep()

# logo als dun plaatje net boven de buitenwand (+z-kant, achterste helft zoals op de foto, leest van tuit naar steel)
LX0, LX1, LY0, LY1 = CX - 0.006, CX + 0.045, 0.0165, 0.0275
def logo():
    ph = np.linspace(math.radians(15), math.radians(130), 56); al = np.linspace(0.35, 1.5, 22)
    V, UV = [], []
    for a in al:
        for p in ph:
            q = np.array(opp(p, a)); q2 = np.array(opp(p + 1e-4, a)); q3 = np.array(opp(p, a + 1e-4))
            n = np.cross(q3 - q, q2 - q); n /= np.linalg.norm(n)
            if n[2] < 0: n = -n
            V.append(q + n * 0.0003)
            UV.append(((q[0] - LX0) / (LX1 - LX0), (q[1] - LY0) / (LY1 - LY0)))
    F = [f for f in raster(V, len(al), len(ph), sluit_j=False)
         if any(-0.05 <= UV[k][0] <= 1.05 and -0.1 <= UV[k][1] <= 1.1 for k in f)]
    # ongebruikte punten mogen blijven; gltf-export neemt alleen gebruikte mee
    deel(V, F, LOGO, UV)
logo()

# ================= hals, steel en greep (draaiprofielen langs de x-as) =================
YA = float(os.environ.get('VS_YA', 0.0438))   # hoogte van de steelas (bovenkant hals sluit aan op de rand); zie de kanteling onderaan
def draai(prof, m, seg=32, sy=None, groef=None):
    """prof [(x, r)]; sy(x) = verhouding hoogte/breedte; groef(x, th) = factor op r."""
    V = []
    for x, r in prof:
        k = sy(x) if sy else 1.0
        for j in range(seg):
            th = 2 * math.pi * j / seg; rr = r * (groef(x, th) if groef else 1.0)
            V.append((x, YA + rr * k * math.cos(th), rr * math.sin(th)))
    F = raster(V, len(prof), seg)
    # doppen
    for i, kant in ((0, -1), (len(prof) - 1, 1)):
        if prof[i][1] < 1e-5: continue
        c = len(V); V.append((prof[i][0], YA, 0.0))
        for j in range(seg):
            a, b2 = i * seg + j, i * seg + (j + 1) % seg
            F.append((c, b2, a) if kant < 0 else (c, a, b2))
    deel(V, F, m)

def glad(pts, n=6):
    """profiel [(x, r)] met Catmull-Rom verfijnd."""
    p = np.array(pts, float); uit = []
    for i in range(len(p) - 1):
        p0, p1, p2, p3 = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)]
        for k in range(n):
            t = k / n
            uit.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    uit.append(p[-1]); return [tuple(u) for u in uit]

# hals: van plat-ovaal tegen de achterwand naar rond bij de schroefring
hals = glad([(-0.0035, 0.0125), (0.004, 0.0112), (0.012, 0.0095), (0.020, 0.0084), (0.0245, 0.0080)], 5)
draai(hals, PLASTIC, 40, sy=lambda x: 0.70 + 0.30 * min(1, max(0, (x + 0.0035) / 0.026)))
# goudkleurig ringetje
draai([(0.0245, 0.0060), (0.0246, 0.0081), (0.0252, 0.0083), (0.0262, 0.0083), (0.0268, 0.0081), (0.0269, 0.0060)], GOUD, 32)
GR1 = 0.0269 + 0.250 - 0.012      # handvat 25 cm: van de schroefring (0,0269) tot het eind van de kap (GR1 + 1,2 cm)
GR0 = GR1 - 0.089
# bus met schroefdraad (zwart), overgang naar de dunne steel
draai(glad([(0.0268, 0.0071), (0.032, 0.0070), (0.039, 0.0068), (0.0415, 0.0060), (0.0435, 0.0056)], 4)
      + [(GR0 + 0.002, 0.0056)], STEEL, 28)
# greep: kraag aan de steelkant, licht bolle greep met lengtegroeven, ronde eindkap
kraag = [(GR0, 0.0057), (GR0 + 0.0006, 0.0120), (GR0 + 0.0025, 0.0152), (GR0 + 0.0060, 0.0156), (GR0 + 0.0085, 0.0140),
         (GR0 + 0.0110, 0.0118), (GR0 + 0.016, 0.0117)]
lijf = [(GR0 + 0.024, 0.0124), (GR0 + 0.046, 0.0132), (GR0 + 0.067, 0.0130), (GR0 + 0.081, 0.0124), (GR1 - 0.002, 0.0118)]
eind = [(GR1 + 0.0015 + 0.0105 * math.sin(math.radians(a)), 0.0118 * math.cos(math.radians(a))) for a in range(15, 91, 15)]
gprof = glad(kraag + lijf, 4) + eind
def groef(x, th):
    w = min(1, max(0, (x - (GR0 + 0.018)) / 0.006)) * min(1, max(0, ((GR1 - 0.004) - x) / 0.006))
    return 1 - 0.055 * w * (0.5 + 0.5 * math.cos(14 * th)) ** 6
draai(gprof, RUBBER, 70, groef=groef)   # 70 rond (5 per groef): de schep blijft onder 20.000 driehoeken (R17)
XEIND = GR1 + 0.0015 + 0.0105

# ================= rustand: kantelen tot bodem en greepeinde op de grond liggen =================
alle = np.vstack([d[0] for d in DELEN])
def rot(th):
    c, s = math.cos(th), math.sin(th)
    return np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]])   # +x zakt bij th > 0
schep_m, greep_m = alle[:, 0] < 0.0, alle[:, 0] > 0.14
lo, hi = -0.3, 0.3
for _ in range(60):
    th = 0.5 * (lo + hi); q = alle @ rot(th).T
    if q[schep_m, 1].min() < q[greep_m, 1].min(): lo = th
    else: hi = th
TH = 0.5 * (lo + hi); R = rot(TH)
q = alle @ R.T
# de greep blijft waar hij in de eerste versie lag: kanteling 5,74 graden en 'greep' op x = 0,1279 (zie de kop)
TH_OUD, GX_OUD = math.asin(0.100), 0.1279
print('KANTELING_AFWIJKING %.3f graden' % math.degrees(TH - TH_OUD))
dy = -q[:, 1].min(); dx = GX_OUD - (np.array([GR0 + 0.047, YA, 0.0]) @ R.T)[0]
def zet(v): return np.asarray(v, float) @ R.T + np.array([dx, dy, 0.0])
print('kanteling %.2f graden' % math.degrees(TH))

# ================= koordlusje (plat bandje dat van de eindkap op de grond valt) =================
def koord():
    a = zet([XEIND - 0.003, YA, 0.0])
    xe = a[0]
    # pad: twee strengen uit de eindkap, langs de grond een langwerpige lus, licht naar +z gebogen
    pad = [(xe - 0.001, a[1] + 0.001, 0.003), (xe + 0.010, a[1] - 0.004, 0.006), (xe + 0.022, 0.006, 0.010),
           (xe + 0.040, 0.0009, 0.016), (xe + 0.070, 0.0009, 0.024), (xe + 0.100, 0.0009, 0.028),
           (xe + 0.118, 0.0009, 0.022), (xe + 0.122, 0.0009, 0.010), (xe + 0.112, 0.0009, 0.002),
           (xe + 0.085, 0.0009, -0.003), (xe + 0.055, 0.0009, -0.004), (xe + 0.030, 0.0012, -0.004),
           (xe + 0.016, 0.005, -0.004), (xe + 0.006, a[1] - 0.004, -0.004), (xe - 0.001, a[1] + 0.001, -0.003)]
    p = np.array(pad); fijn = []
    n = len(p)
    for i in range(n - 1):
        p0, p1, p2, p3 = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, n - 1)]
        for k in range(6):
            t = k / 6
            fijn.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    fijn.append(p[-1]); fijn = np.array(fijn)
    W, D = 0.0050, 0.0007      # halve breedte, halve dikte
    V = []
    for i in range(len(fijn)):
        tg = fijn[min(i + 1, len(fijn) - 1)] - fijn[max(i - 1, 0)]; tg /= np.linalg.norm(tg)
        b2 = np.cross(tg, [0, 1, 0]); b2 /= np.linalg.norm(b2); nrm = np.cross(b2, tg)
        c = fijn[i]
        for sb, sn in ((-1, -1), (1, -1), (1, 1), (-1, 1)): V.append(c + sb * W * b2 + sn * D * nrm)
    F = raster(V, len(fijn), 4)
    deel(V, F, KOORD, None)
    return True

# ================= naar Blender =================
DELEN = [(zet(v), f, m, uv) for v, f, m, uv in DELEN]
koord()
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
bm.verts.ensure_lookup_table()
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
me = bpy.data.meshes.new('voerschep'); bm.to_mesh(me); bm.free()
for m in mats: me.materials.append(m)
me.set_sharp_from_angle(angle=math.radians(50))
o = bpy.data.objects.new('voerschep', me); sc.collection.objects.link(o)

def leeg(naam, p, q=None):
    e = bpy.data.objects.new(naam, None); e.empty_display_size = 0.02; e.location = P(*p)
    if q is not None: e.rotation_mode = 'QUATERNION'; e.rotation_quaternion = q
    sc.collection.objects.link(e)
gp = zet([GR0 + 0.047, YA, 0.0])
leeg('greep', gp, Quaternion((0, -1, 0), -TH))    # kanteling -TH om spel-z (= Blender -y): lokale +x langs de steel
sm = zet([CX - 0.010, YB + T + 0.010, 0.0])
leeg('schep-midden', sm)
print('greep', gp.round(4), 'schep-midden', sm.round(4))
bb = np.array([list(o.matrix_world @ vv.co) for vv in me.vertices])
print('maten (spel x, y, z):', round(bb[:, 0].max() - bb[:, 0].min(), 4), round(bb[:, 2].max() - bb[:, 2].min(), 4),
      round(bb[:, 1].max() - bb[:, 1].min(), 4), 'driehoeken', sum(len(p.vertices) - 2 for p in me.polygons))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True)
