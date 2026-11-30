# "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b -P tools/stalenbootje/stalenbootje.py -- <uit.glb>
# (daarna tools/stalenbootje/bouw.sh: webp + meshopt naar assets/boten/stalen-bootje.glb)
#
# Het instabiele stalen roeibootje (wachtrij nr. 11). Naar Bobs twee foto's (git: origin/main tools/basis/foto/stalen-bootje-*.jpg):
# smal, lichtblauw geverfd staal, spitse boeg met een driehoekig voordekje, platte spiegel, grijze binnenkant, twee houten
# banken (midden en achter), een zwarte elektromotor met lange steel op de spiegel. Merk/type onbekend: waarschijnlijk een
# (lokaal) gelaste plaatstalen vissersbarque; nieuw worden zulke bootjes niet meer gemaakt (zie tools/basis/onderzoek-stalen-bootje.md).
# Onderwater niet te zien op de foto's: de diepe V-bodem met smalle kiel komt uit Pauls beschrijving ("puntige bodem die heel erg wankelt").
#
# Maten (1-12, onzeker; de foto is zonder bekende lens of afstand genomen):
#   Steigerfoto (942 x 525 px, camera schuin achter de spiegel): de kuipfauteuil (70 cm hoog, armrand voor 40 cm) geeft op
#   rij ~350 px ± 160 px/m in de breedte; met de horizon op rij ~135 schaalt dat lineair met (rij - 135), zodat de camera ± 1,35 m
#   boven het dek hing. Daarmee: spiegel bovenaan 175 px op rij ~425 -> 0,80-0,89 m; grootste breedte 190 px op rij ~385 -> 1,0-1,1 m;
#   spiegel boven water 67 px hoog -> ± 0,35 m. De lengte is het zwakst: de diepte op de foto hangt sterk af van de horizon en de
#   lens (2,9-4,5 m volgens verschillende aannames); de planken zijn gegroefd en ver weg niet te tellen. Gekozen: 3,40 m (de
#   bankindeling, het voordek van ± 0,8 m en de man op de wazige foto passen daarbij; L/B ± 3,4 zoals bij kleine roeiboten).
#   Gekozen: lengte over alles 3,40 m (± 0,5), grootste breedte 1,00 m romp / 1,04 m over de rolrand (± 0,12), spiegel 0,80 m,
#   boord midscheeps 0,37 m boven water, boeg 0,56 m; V-bodem met 24° opkimming midscheeps (heel scherp voor zo'n klein bootje),
#   kiel 0,21 m onder water + kielstrip 4 cm. 2 mm staalplaat: huid ± 90 kg, met banken en motor ± 110 kg leeg.
# Assen: spel-assen (x = bakboord/links, y omhoog, z = naar de boeg) -> Blender (x, -z, y); de glTF-export maakt er weer Y-omhoog van.
# Oorsprong: midden van de waterlijn; y = 0 is de waterlijn (leeg bootje + één man, zie de verplaatsing in de uitvoer).
# Knopen: 'romp', 'banken', 'voordek', 'dollen', 'lasnaden', 'motor' (eigen knoop, oorsprong = draaipunt van de klem op de spiegel),
#   'zit-midden' (roeier, kijkt naar achteren), 'zit-achter' (stuurman aan de motor, kijkt naar voren): plek van het heupbot (8,4 cm boven
#   de bank, zoals bij de kuipfauteuil), 'instap' (waar de eerste voet komt: midden op de bodem tussen de banken), 'botsing' en
#   'water-masker' (onzichtbaar, materiaal 'onzichtbaar', R5/R15).
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector, Matrix

OUT = sys.argv[sys.argv.index('--') + 1]
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images):
    for d in list(coll): coll.remove(d)
sc = bpy.context.scene
rng = np.random.default_rng(11)

def P(x, y, z): return (x, -z, y)                      # spel -> Blender
def lerp(a, b, t): return a + (b - a) * t
def clamp(x, a, b): return max(a, min(b, x))
def cr(tab, x):                                          # Catmull-Rom door (x, y)-punten
    if x <= tab[0][0]: return tab[0][1]
    if x >= tab[-1][0]: return tab[-1][1]
    for i in range(len(tab) - 1):
        if tab[i][0] <= x <= tab[i + 1][0]: break
    p0 = tab[max(i - 1, 0)][1]; p1 = tab[i][1]; p2 = tab[i + 1][1]; p3 = tab[min(i + 2, len(tab) - 1)][1]
    t = (x - tab[i][0]) / (tab[i + 1][0] - tab[i][0])
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3)

# ---------------- maten (m, spel-assen) ----------------
Z_SP, Z_KB = -1.55, 1.45          # spiegel (onderaan) en de plek waar de kiel de waterlijn raakt bij de boeg
Z_STEVEN = 1.80                   # boeg bovenaan (steven helt naar voren)
SPIEGEL_HELLING = 0.06            # spiegel bovenaan zoveel verder naar achteren
YS = [(0, 0.37), (0.35, 0.365), (0.6, 0.39), (0.8, 0.44), (1.0, 0.56)]        # boord (zeeg)
YK = [(0, -0.11), (0.25, -0.20), (0.55, -0.21), (0.75, -0.17), (0.9, -0.08), (1.0, 0.0)]   # kiellijn
YC = [(0, 0.03), (0.2, -0.01), (0.4, -0.035), (0.7, -0.01), (0.88, 0.06), (1.0, 0.22)]     # knik (kim) tussen bodem en zijwand
HB = [(0, 0.40), (0.2, 0.47), (0.4, 0.50), (0.6, 0.48), (0.78, 0.38), (0.9, 0.24), (1.0, 0.0)]  # halve breedte boord
HC = [(0, 0.35), (0.25, 0.39), (0.45, 0.39), (0.65, 0.34), (0.82, 0.20), (0.93, 0.08), (1.0, 0.0)]  # halve breedte kim
S_DEK = 0.76                      # voordek vanaf dit station
NB, NZ = 6, 9                     # segmenten bodem (kiel -> kim) en zijwand (kim -> boord)
NU = NB + NZ
DIK = 0.002                       # 2 mm plaat

def stem_z(u): return lerp(Z_KB, Z_STEVEN, (u ** 1.25))          # u: 0 = kiel, 1 = boord
def spiegel_z(u): return Z_SP - SPIEGEL_HELLING * u
def punt(s, u):
    """Romppunt (halve-breedte >= 0) voor station s (0 spiegel .. 1 boeg) en u (0 kiel .. 1 boord)."""
    yk, yc, ys = cr(YK, s), cr(YC, s), cr(YS, s); hc, hb = max(cr(HC, s), 0), max(cr(HB, s), 0)
    ub = NB / NU
    if u <= ub:
        t = u / ub; x = hc * t; y = lerp(yk, yc, t) - 0.012 * math.sin(math.pi * t) * (1 - s)
    else:
        t = (u - ub) / (1 - ub); x = lerp(hc, hb, t) + 0.018 * math.sin(math.pi * t) * (1 - s ** 2); y = lerp(yc, ys, t)
    z = lerp(spiegel_z(u), stem_z(u), s)
    return x, y, z

SS = [0.0] + [((i / 30) ** 0.92) for i in range(1, 31)]       # stations (iets dichter naar de boeg)
US = [i / NU for i in range(NU + 1)]
def s_bij_z(z, u=0.5):
    lo, hi = 0.0, 1.0
    for _ in range(40):
        m = (lo + hi) / 2
        if punt(m, u)[2] < z: lo = m
        else: hi = m
    return (lo + hi) / 2
def halve_breedte_op(z, y):
    """Binnenmaat: halve breedte van de romp op lengte z en hoogte y."""
    s = s_bij_z(z); vorige = punt(s, 0)
    for k in range(1, 201):
        p = punt(s, k / 200)
        if p[1] >= y: t = (y - vorige[1]) / max(p[1] - vorige[1], 1e-6); return lerp(vorige[0], p[0], t)
        vorige = p
    return vorige[0]

# ---------------- textures (numpy, 512 px, Bobs iPhone-regel) ----------------
N = 512
def ruis(n, cel, aniso=1.0):
    gy, gx = int(n / (cel * aniso)) + 3, int(n / cel) + 3
    g = rng.random((gy, gx))
    yy = np.linspace(0, gy - 2.001, n); xx = np.linspace(0, gx - 2.001, n)
    y0 = yy.astype(int); x0 = xx.astype(int); fy = (yy - y0)[:, None]; fx = (xx - x0)[None, :]
    fy = fy * fy * (3 - 2 * fy); fx = fx * fx * (3 - 2 * fx)
    a = g[np.ix_(y0, x0)]; b = g[np.ix_(y0, x0 + 1)]; c = g[np.ix_(y0 + 1, x0)]; d = g[np.ix_(y0 + 1, x0 + 1)]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy
def fbm(n, cel, oct=4, aniso=1.0):
    r = np.zeros((n, n)); w = 0; a = 1
    for k in range(oct): r += a * ruis(n, max(cel / 2 ** k, 1.5), aniso); w += a; a *= 0.5
    return r / w
def hexrgb(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def srgb2lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def maak_beeld(naam, rgb):                               # rgb: (N, N, 3) sRGB 0-1, rij 0 = v 0 (onderaan)
    im = bpy.data.images.new(naam, N, N, alpha=False)
    px = np.ones((N, N, 4), dtype=np.float32); px[..., :3] = np.clip(rgb, 0, 1)
    im.pixels.foreach_set(px.ravel()); im.file_format = 'PNG'; im.pack(); return im

V_KIM = NB / NU                    # v van de kimnaad in de romp-UV
U_NAAD = [(zn - (Z_SP - 0.03)) / 3.45 for zn in (-0.55, 0.55)]   # dwarsnaden tussen de platen (u = lengte)
vv, uu = np.mgrid[0:N, 0:N] / (N - 1)
def naadkaart(breed):
    d = np.abs(vv - V_KIM)
    for un in U_NAAD: d = np.minimum(d, np.abs(uu - un) * 2.5)
    d = np.minimum(d, np.abs(vv - 0.0) * 1.5); d = np.minimum(d, np.abs(vv - 1.0) * 1.5)
    return np.clip(1 - d / breed, 0, 1)
NAAD = naadkaart(0.012); NAAD_BREED = naadkaart(0.05)

def staal_tex(naam, verf, primer, roest, afbl, roestbias):
    v = verf[None, None, :] * (0.93 + 0.12 * fbm(N, 64)[..., None])                      # wolkige, verweerde verf
    v *= (1 - 0.05 * fbm(N, 6, 3)[..., None])
    chip = fbm(N, 28, 5) + 0.22 * roestbias + 0.18 * NAAD_BREED
    gat = chip > afbl                                    # afgebladderd
    rand = (chip > afbl - 0.03) & ~gat                   # donkere rand om de schilfer
    r = roest[None, None, :] * (0.7 + 0.5 * fbm(N, 10, 3)[..., None])
    pr = primer[None, None, :] * (0.9 + 0.15 * fbm(N, 20)[..., None])
    kern = fbm(N, 14, 3) > 0.48
    out = v.copy()
    out[gat] = np.where(kern[gat][:, None], r[gat], pr[gat])
    out[rand] = out[rand] * 0.82
    # roestvlekken die uitlopen (naar beneden = lagere v)
    streep = fbm(N, 22, 3, aniso=0.18)
    bron = np.clip(np.maximum(NAAD_BREED, roestbias) * 1.2, 0, 1)
    uitloop = np.clip((streep - 0.6) * 3, 0, 1) * bron * 0.7
    out = out * (1 - 0.55 * uitloop[..., None]) + roest[None, None, :] * 0.55 * uitloop[..., None]
    # lasnaad zelf: smalle, iets donkerdere rups met roest erlangs
    out = out * (1 - 0.35 * NAAD[..., None]) + roest[None, None, :] * 0.25 * NAAD[..., None]
    return maak_beeld(naam, out)

bias_buiten = np.clip(1 - np.abs(vv - (V_KIM + 0.03)) / 0.07, 0, 1) * 0.8 + np.clip((vv - 0.93) / 0.07, 0, 1)
bias_binnen = np.clip(1 - vv / 0.2, 0, 1) * 0.45 + np.clip((vv - 0.93) / 0.07, 0, 1) * 0.6
TEX_BUITEN = staal_tex('staal-buiten', hexrgb('#A9CCE4'), hexrgb('#7E8784'), hexrgb('#7A4222'), 0.73, bias_buiten)
TEX_BINNEN = staal_tex('staal-binnen', hexrgb('#9EA3A1'), hexrgb('#6E716D'), hexrgb('#6F3B1E'), 0.72, bias_binnen)
# hout van de banken: verweerde vurenplank, nerf in de lengte (u)
nerf = fbm(N, 40, 4, aniso=6.0); jaar = 0.5 + 0.5 * np.sin(uu * 0 + vv * 90 + nerf * 14)
hout = hexrgb('#CFA06E')[None, None, :] * (0.78 + 0.18 * jaar[..., None] + 0.12 * fbm(N, 30)[..., None])
grijs = np.clip(fbm(N, 50, 3) - 0.45, 0, 1)[..., None] * 1.4
hout = hout * (1 - grijs * 0.4) + hexrgb('#8F887C')[None, None, :] * grijs * 0.4
TEX_HOUT = maak_beeld('hout', hout)

def mat(naam, rgb=None, ruw=0.6, metaal=0.0, tex=None, alfa=1.0):
    m = bpy.data.materials.new(naam); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    if tex is not None:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = tex
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    else:
        c = srgb2lin(hexrgb(rgb)) if isinstance(rgb, str) else rgb
        b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Roughness'].default_value = ruw; b.inputs['Metallic'].default_value = metaal
    return m
M_BUITEN = mat('staal-buiten', ruw=0.62, tex=TEX_BUITEN)
M_BINNEN = mat('staal-binnen', ruw=0.7, tex=TEX_BINNEN)
M_HOUT = mat('hout', ruw=0.8, tex=TEX_HOUT)
M_RAND = mat('verf-blauw', '#A9CCE4', 0.55)
M_ZWART = mat('motor-zwart', '#161616', 0.45)
M_SCHACHT = mat('motor-schacht', '#262626', 0.35)
M_METAAL = mat('dol-staal', '#8A8C8C', 0.4, 0.8)
M_ROEST = mat('roest', '#6B3A1E', 0.9)
M_ONZ = mat('onzichtbaar', (1, 0, 1), 1.0)

root = bpy.data.objects.new('stalen-bootje', None); sc.collection.objects.link(root)
def obj(naam, bm, materialen, ouder=root):
    me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free()
    for m in materialen: me.materials.append(m)
    o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o); o.parent = ouder; return o
def leeg(naam, pos, ouder=root, draai_y=0.0):
    e = bpy.data.objects.new(naam, None); e.empty_display_size = 0.05; sc.collection.objects.link(e); e.parent = ouder
    e.location = P(*pos); e.rotation_euler = (0, 0, draai_y); return e

# ---------------- romp ----------------
bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UV')
rows = [(-1, u) for u in reversed(US[1:])] + [(1, u) for u in US]     # boord links .. kiel .. boord rechts
grid = []
for s in SS:
    rij = []
    for kant, u in rows:
        x, y, z = punt(s, u); rij.append(bm.verts.new(P(kant * x, y, z)))
    grid.append(rij)
def uv_romp(s, u): return ((punt(s, 0.5)[2] - (Z_SP - 0.03)) / 3.45, u)
for i in range(len(SS) - 1):
    for j in range(len(rows) - 1):
        q = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]]
        if rows[j][0] < 0: q = q[::-1]
        try: f = bm.faces.new(q if rows[j][0] > 0 else q)
        except ValueError: continue
        f.material_index = 0
        for lp in f.loops:
            ii = next(a for a in (i, i + 1) if lp.vert in grid[a]); jj = grid[ii].index(lp.vert)
            lp[uvl].uv = uv_romp(SS[ii], rows[jj][1])
# spiegel (dicht vlak op s = 0)
sp = bm.faces.new(list(reversed(grid[0])))
for lp in sp.loops:
    v = lp.vert.co; lp[uvl].uv = (0.5 + v.x / 1.0 * 0.5, (v.z + 0.25) / 0.7)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0015)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.normal_update(); fmax = max(bm.faces, key=lambda f: f.calc_center_median().x)
if fmax.normal.x < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
romp = obj('romp', bm, [M_BUITEN, M_BINNEN])
md = romp.modifiers.new('dikte', 'SOLIDIFY'); md.thickness = DIK; md.offset = -1; md.material_offset = 1; md.use_even_offset = True
# controle: buitenkant naar buiten (normaal van het vlak bij de kim rechts moet +x wijzen)
romp.data.update()

# ---------------- boordrand: buitenste rolrand en een binnenflens van 4 cm (foto: brede lichtblauwe rand) ----------------
def buis(naam, pad, r, mat_, n=6, ouder=root, dicht=False):
    bm = bmesh.new(); ringen = []
    for k, p in enumerate(pad):
        p = Vector(p); a = Vector(pad[min(k + 1, len(pad) - 1)]) - Vector(pad[max(k - 1, 0)]); a.normalize()
        h = Vector((0, 0, 1)) if abs(a.z) < 0.9 else Vector((1, 0, 0)); b1 = a.cross(h).normalized(); b2 = a.cross(b1)
        ringen.append([bm.verts.new(p + r * (math.cos(2 * math.pi * i / n) * b1 + math.sin(2 * math.pi * i / n) * b2)) for i in range(n)])
    for k in range(len(ringen) - 1):
        for i in range(n): bm.faces.new([ringen[k][i], ringen[k][(i + 1) % n], ringen[k + 1][(i + 1) % n], ringen[k + 1][i]])
    if dicht: bm.faces.new(ringen[0][::-1]); bm.faces.new(ringen[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj(naam, bm, [mat_], ouder)
S_RAND = [s for s in SS if s < 0.995] + [0.995]
rand_r = [P(punt(s, 1)[0] + 0.006, punt(s, 1)[1] - 0.004, punt(s, 1)[2]) for s in S_RAND]
rand_l = [P(-punt(s, 1)[0] - 0.006, punt(s, 1)[1] - 0.004, punt(s, 1)[2]) for s in S_RAND]
spieg_top = [P(lerp(-punt(0, 1)[0], punt(0, 1)[0], t), punt(0, 1)[1] - 0.004, punt(0, 1)[2] - 0.004) for t in np.linspace(0, 1, 6)]
buis('rolrand', list(reversed(rand_l)) + rand_r, 0.011, M_RAND, 6)
buis('rolrand-spiegel', spieg_top, 0.011, M_RAND, 6, dicht=True)
# binnenflens: horizontaal strookje 4 cm naar binnen langs het boord (tot het voordek)
bm = bmesh.new()
for kant in (-1, 1):
    vs = []
    for s in [s for s in SS if s <= S_DEK]:
        x, y, z = punt(s, 1); vs.append((bm.verts.new(P(kant * x, y, z)), bm.verts.new(P(kant * (x - 0.04), y - 0.004, z))))
    for a, b in zip(vs, vs[1:]):
        f = [a[0], b[0], b[1], a[1]]; bm.faces.new(f if kant > 0 else f[::-1])
x0, y0, z0 = punt(0, 1)
bm.faces.new([bm.verts.new(P(-x0 + 0.04, y0 - 0.004, z0 + 0.04)), bm.verts.new(P(x0 - 0.04, y0 - 0.004, z0 + 0.04)),
              bm.verts.new(P(x0, y0, z0)), bm.verts.new(P(-x0, y0, z0))])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
flens = obj('boordflens', bm, [M_RAND]); m2 = flens.modifiers.new('d', 'SOLIDIFY'); m2.thickness = 0.003

# ---------------- kielstrip (smalle stalen kiel: platstaal 4 cm hoog, 8 mm dik) en lasnaden ----------------
bm = bmesh.new(); kl = []
for s in [s for s in SS if s <= 0.97]:
    x, y, z = punt(s, 0)
    kl.append([bm.verts.new(P(-0.004, y + 0.005, z)), bm.verts.new(P(0.004, y + 0.005, z)), bm.verts.new(P(0.004, y - 0.04 * (1 - s ** 4), z)), bm.verts.new(P(-0.004, y - 0.04 * (1 - s ** 4), z))])
for a, b in zip(kl, kl[1:]):
    for i in range(4): bm.faces.new([a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]])
bm.faces.new(kl[0][::-1]); bm.faces.new(kl[-1])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
kiel = obj('kiel', bm, [M_BUITEN])
for f in kiel.data.polygons: pass
naden = []
S_N = [s for s in SS if s <= 0.985]
for kant in (-1, 1):
    naden.append([P(kant * (punt(s, NB / NU)[0] + 0.002), punt(s, NB / NU)[1], punt(s, NB / NU)[2]) for s in S_N])       # kimnaad
    naden.append([P(kant * (punt(0, u)[0] + 0.0), punt(0, u)[1], punt(0, u)[2] - 0.003) for u in US])                  # hoeknaad spiegel
    for zn in (-0.55, 0.55):                                                                                          # dwarsnaden
        sn = s_bij_z(zn); naden.append([P(kant * (punt(sn, u)[0] + 0.002), punt(sn, u)[1], punt(sn, u)[2]) for u in US[NB:]])
naden.append([P(0, punt(1, u)[1], punt(1, u)[2] + 0.002) for u in US])                                                # steven
bm_all = []
for k, pad in enumerate(naden): buis('las-%d' % k, pad, 0.0035, M_ROEST, 4)
las = [o for o in sc.objects if o.name.startswith('las-')]
bpy.ops.object.select_all(action='DESELECT')
for o in las: o.select_set(True)
bpy.context.view_layer.objects.active = las[0]; bpy.ops.object.join(); las[0].name = 'lasnaden'

# ---------------- voordek: driehoekig plaatje vanaf s = 0.74, met een opstaand randje en een naad in het midden ----------------
S_DEK = 0.76
bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UV')
dk = [s for s in SS if s >= S_DEK]
if dk[0] > S_DEK: dk = [S_DEK] + dk
rij = []
for s in dk:
    x, y, z = punt(s, 1); rij.append((bm.verts.new(P(-x, y - 0.002, z)), bm.verts.new(P(0, y + 0.02 * (x / 0.4), z)), bm.verts.new(P(x, y - 0.002, z))))
for a, b in zip(rij, rij[1:]):
    for f in ([a[0], a[1], b[1], b[0]], [a[1], a[2], b[2], b[1]]):
        try:
            ff = bm.faces.new(f)
            for lp in ff.loops: lp[uvl].uv = (0.2 + lp.vert.co.x * 0.5, 0.92 + (lp.vert.co.y - punt(S_DEK, 1)[2] * -1) * 0.02)
        except ValueError: pass
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.001)
for f in bm.faces:
    if f.normal.z < 0: f.normal_flip()
voordek = obj('voordek', bm, [M_BUITEN]); m3 = voordek.modifiers.new('d', 'SOLIDIFY'); m3.thickness = 0.002; m3.offset = -1
x, y, z = punt(S_DEK, 1)
bm = bmesh.new()
a = [bm.verts.new(P(-x + 0.01, y, z)), bm.verts.new(P(0, y + 0.02, z)), bm.verts.new(P(x - 0.01, y, z))]
b = [bm.verts.new(P(v_[0], v_[1] - 0.05, v_[2])) for v_ in [(-x + 0.03, y, z), (0, y + 0.02, z), (x - 0.03, y, z)]]
bm.faces.new([a[0], a[1], b[1], b[0]]); bm.faces.new([a[1], a[2], b[2], b[1]])
lip = obj('voordek-rand', bm, [M_RAND]); m4 = lip.modifiers.new('d', 'SOLIDIFY'); m4.thickness = 0.003
buis('voordek-naad', [P(0, punt(s, 1)[1] + 0.02 * (punt(s, 1)[0] / 0.4) + 0.001, punt(s, 1)[2]) for s in dk], 0.003, M_RAND, 4)
buis('boegoog', [P(0, punt(1, 1)[1] - 0.06 + 0.025 * math.sin(a_), punt(1, 1)[2] + 0.012 + 0.025 * math.cos(a_)) for a_ in np.linspace(0.3, 2 * math.pi - 0.3, 10)], 0.004, M_METAAL, 5)

# ---------------- banken (los op een stalen draaglat langs de zijkant) ----------------
Y_BANK = 0.215                    # bovenkant van de bank boven water
BANKEN = {'achter': -1.00, 'midden': 0.42}   # foto: de middenbank vlak achter het voordek, de achterbank ± 0,5 m voor de spiegel
bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UV')
def blok(bm, cx, cy, cz, bx, by, bz, uvs=True):
    r = bmesh.ops.create_cube(bm, size=1.0)['verts']
    for v in r: v.co = Vector((cx + v.co.x * bx, -(cz + v.co.y * bz), cy + v.co.z * by))
    return r
for naam, zb in BANKEN.items():
    hw = min(halve_breedte_op(zb - 0.11, Y_BANK - 0.03), halve_breedte_op(zb + 0.11, Y_BANK - 0.03)) - 0.004
    blok(bm, 0, Y_BANK - 0.0125, zb, 2 * hw, 0.025, 0.22)
bm.normal_update()
for f in bm.faces:
    for lp in f.loops:
        c = lp.vert.co; n = f.normal
        lp[uvl].uv = ((c.x * 0.9 + 0.5), (c.y * 2.2 + c.z * 1.5)) if abs(n.z) > 0.5 else (c.x * 0.9 + 0.5, (c.z + c.y) * 3)
obj('banken', bm, [M_HOUT])
bm = bmesh.new()
for kant in (-1, 1):
    pad = []
    for zz in np.linspace(-1.22, 0.62, 12):
        pad.append((kant * (halve_breedte_op(zz, Y_BANK - 0.035) - 0.012), Y_BANK - 0.035, zz))
    for p, q in zip(pad, pad[1:]):
        vs = [bm.verts.new(P(p[0], p[1] - 0.015, p[2])), bm.verts.new(P(q[0], q[1] - 0.015, q[2])), bm.verts.new(P(q[0], q[1] + 0.008, q[2])), bm.verts.new(P(p[0], p[1] + 0.008, p[2]))]
        bm.faces.new(vs)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
dr = obj('bankdragers', bm, [M_BINNEN]); m5 = dr.modifiers.new('d', 'SOLIDIFY'); m5.thickness = 0.03
# spiegelplank (hout binnen op de spiegel, waar de motorklem op knijpt)
x0, y0, z0 = punt(0, 1)
bm = bmesh.new(); blok(bm, 0, y0 - 0.085, Z_SP - 0.06 * 0.85 + 0.02, 0.30, 0.15, 0.022)
bm.normal_update(); uvl = bm.loops.layers.uv.new('UV')
for f in bm.faces:
    for lp in f.loops: lp[uvl].uv = (lp.vert.co.x + 0.5, lp.vert.co.z * 2)
obj('spiegelplank', bm, [M_HOUT])

# ---------------- roeidollen (NIET op de foto's te zien; aangenomen: een paar dolpennen in een buisje op het boord) ----------------
Z_DOL = BANKEN['midden'] - 0.30
dollen = bpy.data.objects.new('dollen', None); sc.collection.objects.link(dollen); dollen.parent = root
for kant in (-1, 1):
    x, y, z = punt(s_bij_z(Z_DOL, 1.0), 1)
    buis('dolbus', [P(kant * (x + 0.018), y - 0.10, z), P(kant * (x + 0.018), y + 0.012, z)], 0.011, M_METAAL, 8, dollen, True)
    hoef = [P(kant * (x + 0.018), y + 0.03 + 0.045 * (1 - math.cos(a_)) * 0.9, z + 0.04 * math.sin(a_) * -1) for a_ in []]
    pad = [P(kant * (x + 0.018), y + 0.012 + 0.0, z)]
    pad += [P(kant * (x + 0.018), y + 0.035 + 0.04 * (1 - math.cos(a_)), z + 0.04 * math.sin(a_)) for a_ in np.linspace(-math.pi * 0.5, math.pi * 0.5, 9)]
    buis('dol', [P(kant * (x + 0.018), y + 0.012, z), P(kant * (x + 0.018), y + 0.035, z)], 0.006, M_METAAL, 6, dollen)
    buis('dolbeugel', [P(kant * (x + 0.018), y + 0.035 + 0.04 * (1 - math.cos(a_)), z + 0.04 * math.sin(a_)) for a_ in np.linspace(-math.pi * 0.5, math.pi * 0.5, 9)], 0.005, M_METAAL, 6, dollen)

# ---------------- elektromotor (eigen knoop 'motor'): klem op de spiegel, lange steel, kop met helmstok, motorgondel met schroef ----------------
xs, ys, zs = 0.0, punt(0, 1)[1], punt(0, 1)[2]
motor = bpy.data.objects.new('motor', None); sc.collection.objects.link(motor); motor.parent = root
motor.location = P(xs, ys, zs)                  # draaipunt van de klem, bovenop het midden van de spiegel
def M(x, y, z): return (x, -z, y)               # lokaal in de motorknoop (zelfde assen)
ZS = -0.085                                     # de steel staat 8,5 cm achter de spiegel
bm = bmesh.new()
blok(bm, 0, 0.0, -0.03, 0.10, 0.05, 0.09)       # klembeugel over de spiegelrand
blok(bm, 0, -0.06, 0.035, 0.08, 0.14, 0.02)     # klemplaat binnen
blok(bm, 0, -0.06, -0.075, 0.07, 0.12, 0.035)   # houder buiten
for k in (-1, 1): blok(bm, k * 0.03, -0.07, 0.065, 0.012, 0.012, 0.05)   # klemschroeven
obj('motor-klem', bm, [M_ZWART], motor)
buis('motor-steel', [M(0, -0.92, ZS), M(0, 0.36, ZS)], 0.0165, M_SCHACHT, 10, motor, True)
buis('motor-gondel', [M(0, -0.90, ZS + 0.11)] + [M(0, -0.90, ZS + 0.11 - 0.24 * t) for t in (0.08, 0.5, 0.92)] + [M(0, -0.90, ZS - 0.13)], 0.045, M_ZWART, 12, motor, True)
bm = bmesh.new()
blok(bm, 0, -0.97, ZS - 0.04, 0.008, 0.10, 0.10)                     # vin onder de gondel
r = bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=0.02, radius2=0.004, depth=0.05)['verts']
for v in r: v.co = Vector((v.co.x, -(ZS - 0.15 + v.co.z * -1), -0.90 + v.co.y))
for i in range(3):                                                    # schroef: drie bladen, diameter 25 cm
    a_ = i * 2 * math.pi / 3; blad = bmesh.ops.create_cube(bm, size=1.0)['verts']
    for v in blad:
        lx, ly, lz = v.co.x * 0.05, v.co.y * 0.006, v.co.z * 0.10 + 0.075
        rx = lx * math.cos(0.5) - ly * math.sin(0.5); ry = lx * math.sin(0.5) + ly * math.cos(0.5)
        y_ = lz * math.cos(a_) - rx * math.sin(a_); x_ = lz * math.sin(a_) + rx * math.cos(a_)
        v.co = Vector((x_, -(ZS - 0.14 + ry), -0.90 + y_))
obj('motor-schroef', bm, [M_ZWART], motor)
bm = bmesh.new()
blok(bm, 0, 0.42, ZS - 0.02, 0.13, 0.12, 0.26)                       # kop
blok(bm, 0, 0.385, ZS, 0.06, 0.05, 0.08)                             # kraag om de steel
obj('motor-kop', bm, [M_ZWART], motor)
h0 = Vector((0, 0.45, ZS + 0.10)); hr = Vector((0, math.sin(math.radians(30)), math.cos(math.radians(30))))
buis('motor-helmstok', [M(*(h0 + hr * t)) for t in (0, 0.2, 0.42)], 0.019, M_ZWART, 8, motor, True)
for o in motor.children:
    sm = o.modifiers.new('glad', 'BEVEL') if o.name in ('motor-kop', 'motor-klem') else None
    if sm: sm.width = 0.008; sm.segments = 2

# ---------------- benoemde punten ----------------
ZIT_HOOG = 0.084                                                     # heupbot boven de bank (zoals de kuipfauteuil)
leeg('zit-midden', (0, Y_BANK + ZIT_HOOG, BANKEN['midden'] + 0.02), draai_y=math.pi)   # roeier: gezicht naar achteren
leeg('zit-achter', (0, Y_BANK + ZIT_HOOG, BANKEN['achter'] - 0.02))                     # aan de helmstok: gezicht naar voren
Z_INSTAP = (BANKEN['achter'] + BANKEN['midden']) / 2
y_bodem = punt(s_bij_z(Z_INSTAP, 0.0), 0.0)[1] + DIK + 0.06          # bodem binnen, net boven de kiel (voet staat in de V)
leeg('instap', (0, y_bodem, Z_INSTAP))

# ---------------- botsvorm (R15): de plattegrond op het boord als prisma, van kiel tot boord ----------------
omtrek = [(punt(s, 1)[0] + 0.012, punt(s, 1)[2]) for s in SS[::2]] + [(0, Z_STEVEN)]
omtrek = omtrek + [(-x, z) for x, z in reversed(omtrek[:-1])]
bm = bmesh.new(); onder = [bm.verts.new(P(x, -0.25, z)) for x, z in omtrek]; boven = [bm.verts.new(P(x, 0.45, z)) for x, z in omtrek]
for i in range(len(omtrek)):
    j = (i + 1) % len(omtrek); bm.faces.new([onder[i], onder[j], boven[j], boven[i]])
bm.faces.new(onder); bm.faces.new(boven[::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
obj('botsing', bm, [M_ONZ])
# watermasker: dicht vlak op de waterlijn binnen de romp (het water mag niet in de boot te zien zijn)
bm = bmesh.new(); wm = []
for s in SS:
    p = punt(s, 0.0)
    if p[1] >= -0.005: continue
    x = halve_breedte_op(punt(s, 0.5)[2], 0.0) - 0.006
    wm.append((bm.verts.new(P(-x, 0.0, punt(s, 0.5)[2])), bm.verts.new(P(x, 0.0, punt(s, 0.5)[2]))))
for a, b in zip(wm, wm[1:]): bm.faces.new([a[0], a[1], b[1], b[0]])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
obj('water-masker', bm, [M_ONZ])

# ---------------- meten: verplaatsing en gewicht ----------------
def opp_onder(s, ywl):                     # oppervlak van de doorsnede onder de waterlijn: 2 * integraal x dy
    pts = [punt(s, u) for u in np.linspace(0, 1, 160)]; tot = 0
    for p, q in zip(pts, pts[1:]):
        if p[1] >= ywl: break
        yb = min(q[1], ywl); t = (yb - p[1]) / max(q[1] - p[1], 1e-9); xb = lerp(p[0], q[0], t)
        tot += (p[0] + xb) * (yb - p[1])
    return tot
def volume(ywl):
    ss = np.linspace(0.0, 0.98, 50); zs_ = [punt(s, 0.0)[2] for s in ss]; v = 0
    for i in range(len(ss) - 1):
        if punt(ss[i], 0)[1] < ywl: v += 0.5 * (opp_onder(ss[i], ywl) + opp_onder(ss[i + 1], ywl)) * (zs_[i + 1] - zs_[i])
    return v
bpy.context.view_layer.update()
huid = sum(p.area for p in romp.data.polygons) + sum(p.area for p in voordek.data.polygons)
print('MAAT huid %.2f m2, staal 2 mm %.0f kg' % (huid, huid * 0.002 * 7850))
for ywl in (-0.06, -0.03, 0.0, 0.03):
    print('MAAT waterlijn %+.2f: verplaatsing %.0f kg' % (ywl, volume(ywl) * 1000))
print('MAAT banken', {k: round(2 * min(halve_breedte_op(z - 0.11, Y_BANK - 0.03), halve_breedte_op(z + 0.11, Y_BANK - 0.03)), 3) for k, z in BANKEN.items()})

# ---------------- modifiers toepassen en exporteren ----------------
for o in list(sc.objects):
    if o.type != 'MESH': continue
    bpy.context.view_layer.objects.active = o
    for m_ in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m_.name)
    for p in o.data.polygons: p.use_smooth = o.name.startswith(('romp', 'rolrand', 'motor-steel', 'motor-gondel', 'motor-helmstok', 'dol', 'voordek-naad', 'boegoog', 'lasnaden'))
tri = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in sc.objects if o.type == 'MESH' and o.name not in ('botsing', 'water-masker'))
print('MAAT driehoeken', tri)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_extras=False, export_animations=False)
print('KLAAR', OUT)
