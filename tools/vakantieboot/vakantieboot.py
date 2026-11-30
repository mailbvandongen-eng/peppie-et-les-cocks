# "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b -P tools/vakantieboot/vakantieboot.py -- <uit.glb>
# De vakantieboot van Jan & Nicole aan de Lot: een AM 780 (AM Jacht Service, Ostróda), kajuitmotorboot van 7,80 m x 2,52 m,
# nagebouwd naar de foto's in foto/ en de maten in spec.md. Witte opbouw met lange donkere raamband, navy onderschip,
# kuip met U-bank en tafel, twee stuurstoelen, voorruit, crème bimini, motorkist op het teak zwemplatform, reling op de boeg,
# reddingsboei, antennemast. Binnen: salon met zitbank en tafel, kombuis, V-kooi, badkamer, trapje, achterkajuit.
# Assen: spel-assen (x = bakboord, y omhoog, z = voor) -> Blender (x, -z, y); de glTF-export maakt er weer Y-omhoog van.
# Oorsprong: midden van de waterlijn, y = 0 is de waterlijn. Alles in meters.
import bpy, bmesh, sys, os, math
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1]
HIER = os.path.dirname(os.path.abspath(__file__))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
sc = bpy.context.scene
D2R = math.pi / 180

def P(x, y, z): return Vector((x, -z, y))
def G(v): return (v.x, v.z, -v.y)                       # Blender -> spel
def lerp(a, b, t): return a + (b - a) * t
def clamp(x, a, b): return max(a, min(b, x))
def smooth(a, b, x): t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def interp(tab, x):                                       # stuksgewijs lineair (tab: [(x, y)])
    if x <= tab[0][0]: return tab[0][1]
    for (x0, y0), (x1, y1) in zip(tab, tab[1:]):
        if x <= x1: return lerp(y0, y1, (x - x0) / (x1 - x0))
    return tab[-1][1]
def cr(tab, x):                                           # Catmull-Rom door (x, y)-punten (glad)
    if x <= tab[0][0]: return tab[0][1]
    if x >= tab[-1][0]: return tab[-1][1]
    for i in range(len(tab) - 1):
        if tab[i][0] <= x <= tab[i + 1][0]: break
    p0 = tab[max(i - 1, 0)]; p1 = tab[i]; p2 = tab[i + 1]; p3 = tab[min(i + 2, len(tab) - 1)]
    t = (x - p1[0]) / (p2[0] - p1[0])
    m1 = (p2[1] - p0[1]) / (p2[0] - p0[0]) * (p2[0] - p1[0]); m2 = (p3[1] - p1[1]) / (p3[0] - p1[0]) * (p2[0] - p1[0])
    return (2 * t**3 - 3 * t**2 + 1) * p1[1] + (t**3 - 2 * t**2 + t) * m1 + (-2 * t**3 + 3 * t**2) * p2[1] + (t**3 - t**2) * m2

# =====================================================================================================================
# HOOFDMATEN EN ROMPVORM (spec.md v2, hoofdstuk 2 en 3; elke maat met bron in spec.md)
# =====================================================================================================================
Z_SP, Z_ST = -3.33, 3.75          # spiegel (P1: 1311 px romp bij 185 px/m), voorsteven aan dek
Z_PL = -4.05                      # achterrand zwemplatform (LOA 7,80 incl. platform)
HB = 1.226                        # halve breedte van de romphuid op de berghoutlijn: 2,52 m OVER de berghouten (interjacht
                                  # "Szerokość całkowita 2,52 m") min 2 x 0,034 berghout (D-profiel 0,03 + 0,004 vrij)
# Hek in bovenaanzicht: ronde U (superellips) over de achterste 0,58 m; fotometing in ref-mazury-am_780_houseboat.jpg
# (spec 2, "Hek in bovenaanzicht"): geen platte spiegel, de romp loopt in een boog naar het hart.
Z_HEKBOCHT, P_HEK = 0.58, 2.2
def hek_f(z):                     # 1 vóór de hekbocht, 0 op het hart van het hek
    ze = Z_SP + Z_HEKBOCHT
    if z >= ze: return 1.0
    t = clamp((ze - z) / Z_HEKBOCHT, 0, 1); return max(0.0, 1 - t ** P_HEK) ** (1 / P_HEK)
def hek_zs(n=16):                 # z-waarden over de hekbocht (gelijke hoekstappen), van ze naar Z_SP
    return [Z_SP + Z_HEKBOCHT - Z_HEKBOCHT * math.sin(math.pi / 2 * i / n) ** (2 / P_HEK) for i in range(n + 1)]
def sgnp(c, p): return math.copysign(abs(c) ** p, c)
def hb(z):                        # halve breedte op de berghoutlijn, bovenaanzicht
    z0 = -0.4
    if z >= z0: b = HB * math.sqrt(max(0.0, 1 - ((z - z0) / (3.765 - z0)) ** 2.3))
    else: b = HB - 0.07 * ((z0 - z) / (z0 - Z_SP)) ** 1.6
    return max(b * hek_f(z), 0.02)
# kiel (kanobodem -0,45, steven kruist de waterlijn op z +3,32; P1 / spec 2)
KIEL = [(-3.33, -0.30), (-2.6, -0.41), (-2.0, -0.45), (1.2, -0.45), (2.0, -0.42), (2.6, -0.31), (3.0, -0.16), (3.33, 0.0), (3.56, 0.52), (3.75, 1.02)]
def yk(z): return cr(KIEL, z)
# berghout: 0,88 bij de spiegel (P1 x440), 0,90 midscheeps (P1 x1100 = z +0,27), tot 1,02 aan de steven (dek 1,06 - 0,04)
def yr(z): return lerp(0.88, 0.90, smooth(Z_SP, 0.27, z)) + 0.12 * smooth(0.27, 3.75, z) ** 1.5
def ysd(z): return 1.12 - 0.06 * smooth(0.81, 3.75, z)     # zijdekrand 1,12 (P1 x1200 = z +0,81), steventop 1,06 (P1 y916)
Y_KB = 1.18                       # bovenkant kuipboord (P1 y893): de ronde rand ligt 0,032 boven de romprand
def yg(z):                        # bovenkant romp: kuipboord achter, dan zijdek
    return lerp(Y_KB - 0.032, ysd(z), smooth(-1.60, -1.30, z))
def expo(z): return lerp(lerp(5.5, 4.5, smooth(-3.3, -1.8, z)), 0.9, smooth(0.2, 2.9, z) ** 0.8)
def rx(y, z):                     # halve breedte van de romp op hoogte y
    k, r = yk(z), yr(z); b = hb(z)
    if y <= r:
        u = clamp((y - k) / max(r - k, 1e-4), 0, 1); return b * (1 - (1 - u) ** expo(z))
    return b * (1 - 0.035 * (y - r) / 0.45)
def hbg(z): return rx(yg(z), z)  # halve breedte op de bovenrand
def binnen(y, z, marge=0.05): return max(0.0, rx(y, z) - 0.04 - marge)
INSET = 0.22                      # breedte zijdek (~0,22, spec 3)
def wc(z):                        # halve breedte van de opbouw (buitenwand, aan de voet)
    w = hbg(min(z, 2.0)) - INSET
    if z > 2.0: w *= math.sqrt(max(0.0, 1 - ((z - 2.0) / 0.75) ** 2))
    return w
Y_DAK = 1.85                      # dakrand opzij (P1 y770); kruin +0,05 = 1,90
Y_ACHTERDAK = 1.77                # achterdak / voet voorruit / bovenkant console (P1 y785)
Z_DAK = 0.20                      # achterkant kajuitdak = voet voorruit voor
def ytop(z):                      # dakrand van de opbouw
    if z <= 1.7: return Y_DAK
    if z <= 2.25: return Y_DAK - 0.13 * ((z - 1.7) / 0.55) ** 1.5
    return lerp(Y_DAK - 0.13, yg(2.75) + 0.01, clamp((z - 2.25) / 0.5, 0, 1) ** 0.9)
Y_RUITVOET = 1.42                 # onderrand zijruit aan het achtereind (P2: 55 px = 0,24 boven het kuipboord bij x 590)
Z_VL1, Z_VL0 = -1.40, -1.60       # einde zijruit; einde holle zwaai op het kuipboord (P2 ~-1,78; -1,60 vóór de bijrijderstoel)
def ytw(z):                       # bovenkant van de vleugels (witte wang onder de zijruit) met de holle zwaai naar de kuip
    if z >= -0.75: return Y_ACHTERDAK
    if z >= Z_VL1: return lerp(Y_RUITVOET, Y_ACHTERDAK, smooth(Z_VL1, -0.75, z))
    s = clamp((Z_VL1 - z) / (Z_VL1 - Z_VL0), 0, 1); return yg(z) + (Y_RUITVOET - yg(z)) * (1 - s) ** 1.8
def vleugel_dik(z): return lerp(0.17, 0.04, smooth(-1.15, -0.95, z))
def x_vleugel(z): return wc(z) - vleugel_dik(z)     # binnenkant vleugel
# vaste maten binnen en in de kuip (spec 3, "Interior")
Y_KUIP = 0.85                     # kuipvloer
Y_KUIP_O = 0.67                   # onderkant kuipvloer + voering (i1)
Y_VLOER = -0.20                   # kajuitvloer
Y_PLAFOND = Y_VLOER + 1.90        # stahoogte 1,90
Y_BANK = 1.27                     # zitting U-bank (0,42 boven de kuipvloer, aanname)
Z_DREMPEL, Z_TRAPVOET = -1.45, -1.05   # drempel = bovenste trede; voet van de trap (vlak van de badkamerdeur)
X_TRAP = 0.20                     # hart van de kajuitingang (laag)
X_OPEN0, X_OPEN1 = X_TRAP - 0.29, X_TRAP + 0.29   # dagmaat 0,58
X_LADDER0, X_LADDER1 = X_TRAP - 0.20, X_TRAP + 0.20  # trap 0,40 breed


# =====================================================================================================================
# MATERIALEN
# =====================================================================================================================
def img(naam, kleur=True):
    im = bpy.data.images.load(os.path.join(HIER, 'tex', naam)); im.colorspace_settings.name = 'sRGB' if kleur else 'Non-Color'; return im
def dlimg(rel): im = bpy.data.images.load(os.path.join(HIER, 'dl', rel)); im.colorspace_settings.name = 'Non-Color'; return im
TEGEL = {}
def mat(naam, kleur=(1, 1, 1), rough=0.5, metal=0.0, beeld=None, normaal=None, nsterk=0.6, transm=0.0, emis=None, dubbel=False, tegel=1.0, alpha=None, ior=1.5):
    m = bpy.data.materials.new(naam); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*kleur, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if beeld:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = beeld; nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if alpha:
            nt.links.new(t.outputs['Alpha'], b.inputs['Alpha'])
            try: m.blend_method = 'CLIP'
            except Exception: pass
    if normaal:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = normaal
        nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = nsterk
        nt.links.new(t.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    if transm:
        b.inputs['Transmission Weight'].default_value = transm; b.inputs['IOR'].default_value = ior
    if emis: b.inputs['Emission Color'].default_value = (*emis, 1); b.inputs['Emission Strength'].default_value = 2.0
    m.use_backface_culling = not dubbel
    TEGEL[naam] = tegel
    return m
def srgb(h): return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (1, 3, 5))
N_PL = dlimg('Plastic010/Plastic010_1K-JPG_NormalGL.jpg')
GEL = mat('gelcoat', rough=0.28, beeld=img('gelcoat-wit.jpg'), normaal=N_PL, nsterk=0.35, tegel=1.5)
ANTISLIP = mat('gelcoat-antislip', rough=0.55, beeld=img('gelcoat-wit.jpg'), normaal=img('antislip-normaal.jpg', False), nsterk=0.8, tegel=0.25)
ROMP = mat('romp', rough=0.28, beeld=img('romp.jpg'), tegel=-1)            # u = z, v = y (zie tex.cjs)
HEMEL = mat('hemel', rough=0.6, beeld=img('hemel.jpg'), normaal=N_PL, nsterk=0.3, tegel=1.5)   # gebroken wit GVK
VOERING = mat('voering', rough=0.95, beeld=img('voering.jpg'), normaal=img('stof-normaal.jpg', False), nsterk=0.5, tegel=0.6)
TEAK = mat('teak', rough=0.72, beeld=img('teak.jpg'), normaal=img('teak-normaal.jpg', False), nsterk=0.8, tegel=1.0)
MAHONIE = mat('mahonie', rough=0.38, beeld=img('mahonie.jpg'), normaal=dlimg('Wood092/Wood092_1K-JPG_NormalGL.jpg'), nsterk=0.3, tegel=0.9)
VLOER = mat('vloer', rough=0.35, beeld=img('vloer.jpg'), tegel=1.2)
BEKL = mat('bekleding', rough=0.95, beeld=img('bekleding.jpg'), normaal=img('stof-normaal.jpg', False), nsterk=0.8, tegel=0.45)
VCREME = mat('vinyl-creme', rough=0.5, beeld=img('vinyl-creme.jpg'), normaal=dlimg('Leather035D/Leather035D_1K-JPG_NormalGL.jpg'), nsterk=0.6, tegel=0.5)
VWIT = mat('vinyl-wit', rough=0.42, beeld=img('vinyl-wit.jpg'), normaal=dlimg('Leather035D/Leather035D_1K-JPG_NormalGL.jpg'), nsterk=0.5, tegel=0.5)
CANVAS = mat('canvas', rough=0.9, beeld=img('canvas.jpg'), normaal=dlimg('Fabric082A/Fabric082A_1K-JPG_NormalGL.jpg'), nsterk=0.8, dubbel=True, tegel=0.7)
RVS = mat('rvs', srgb('#EEF0F2'), 0.2, 0.5)   # licht zilver: half metallic, zodat de blauwe lucht niet overheerst en de buis wit-zilver blijft
# raamband: buitenkant één donker rookglas (glanzend, ondoorzichtig van buiten), binnenkant een lichte doorzichtige ruit
# P2: bijna zwart #0E0D0C met een roze/mauve weerschijn waar de lucht spiegelt (witgebalanceerd ~#A294A9)
# P2 ruw #2D1C1B (donkere ruiten) tot #796564 (voorste ruit), witbalans x(1,32 1,44 1,57) uit de romp (#B6A591 -> #F1EEE4):
# donker #3B282A, voorste ruit #A0919D (~#A294A9). Achter iets donkerder dan de voorste ruit, die duidelijk mauve oogt.
GLAS = mat('glas-raam', srgb('#1F1719'), 0.10, 0.0)
GLAS_VOOR = mat('glas-raam-voor', srgb('#3B282A'), 0.12, 0.0)
def glans(m, tint, sheen=1.0):
    b = m.node_tree.nodes['Principled BSDF']
    for naam, v in (('Specular Tint', (*tint, 1)), ('Sheen Weight', sheen), ('Sheen Tint', (*tint, 1)), ('Sheen Roughness', 0.45), ('Specular IOR Level', 1.0)):
        try: b.inputs[naam].default_value = v
        except Exception as e: print('glans', naam, e)
glans(GLAS, srgb('#A294A9')); glans(GLAS_VOOR, srgb('#A294A9'))
def glas_binnen():
    m = mat('glas-raam-binnen', srgb('#A294A9'), 0.04, 0.0)          # ronde 2: licht mauve getint (spec 4), niet helder
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Alpha'].default_value = 0.42
    for a, v in (('surface_render_method', 'BLENDED'), ('blend_method', 'BLEND')):
        try: setattr(m, a, v)
        except Exception: pass
    return m
GLAS_BIN = glas_binnen()
RUIT = mat('glas-voorruit', srgb('#c3ccd0'), 0.03, 0.0, transm=0.92, dubbel=True)
ZWARTGLAS = GLAS
ACRYL = mat('acryl-rook', srgb('#1d2026'), 0.05, transm=0.35, dubbel=True)
RUBBER = mat('rubber', srgb('#141516'), 0.75)
BERG = mat('berghout', srgb('#D8D6CF'), 0.55)
FENDER = mat('fender', srgb('#22304A'), 0.45)
ORANJE = mat('boei-oranje', srgb('#E8502A'), 0.55)
BOEIWIT = mat('boei-wit', srgb('#F2F0EA'), 0.5)
GRANIET = mat('graniet', srgb('#202224'), 0.18)
ZWART = mat('kunststof-zwart', srgb('#1a1b1d'), 0.45)
TOUW = mat('touw', srgb('#e8e4d8'), 0.9)
DASH = mat('dashboard', rough=0.4, beeld=img('dashboard.jpg'), tegel=-1)
KENT = mat('kenteken', rough=0.4, beeld=img('kenteken.png'), alpha=True, tegel=-1)
GROEN = mat('lamp-groen', (0.02, 0.6, 0.1), 0.2, emis=(0.02, 0.6, 0.1))
ROOD = mat('lamp-rood', (0.7, 0.02, 0.02), 0.2, emis=(0.7, 0.02, 0.02))
LAMPWIT = mat('lamp-wit', (0.9, 0.9, 0.85), 0.2, emis=(0.6, 0.6, 0.55))
SCHERM = mat('scherm', srgb('#0d1a24'), 0.1)
ONZ = mat('onzichtbaar', (1, 0, 1), 1.0)
KOELKAST = mat('koelkast', srgb('#6f7377'), 0.35, 0.4)     # i1: grijze voorlader met zwart rooster bovenaan
PORSELEIN = mat('porselein', srgb('#F4F3EF'), 0.15)
BIES = mat('bies', srgb('#A79D88'), 0.55)                 # biezen/naden van de kussens (kleur aanname: donkerder crème)
def tentraam():
    m = mat('kuiptent-raam', srgb('#dfe7ea'), 0.05, 0.0, dubbel=True)
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Alpha'].default_value = 0.25
    for a, v in (('surface_render_method', 'BLENDED'), ('blend_method', 'BLEND')):
        try: setattr(m, a, v)
        except Exception: pass
    return m
TENTRAAM = tentraam()

# =====================================================================================================================
# HULPFUNCTIES VOOR MESHES
# =====================================================================================================================
COL = sc.collection
def maak(naam, verts, faces, mats, ouder=None, fmat=None, glad=True, oorsprong=None):
    """verts in spel-coördinaten; oorsprong (spel) = plaats van het object (scharnier)."""
    me = bpy.data.meshes.new(naam)
    o_ = Vector(oorsprong) if oorsprong else Vector((0, 0, 0))
    me.from_pydata([P(*(Vector(v) - o_)) for v in verts], [], faces)
    if not isinstance(mats, (list, tuple)): mats = [mats]
    for m in mats: me.materials.append(m)
    if fmat:
        for p, i in zip(me.polygons, fmat): p.material_index = i
    me.validate(); me.update()
    o = bpy.data.objects.new(naam, me); COL.objects.link(o)
    if oorsprong: o.location = P(*oorsprong)
    if ouder: o.parent = ouder; o.matrix_parent_inverse = ouder.matrix_world.inverted()
    for p in me.polygons: p.use_smooth = glad
    return o
def leeg(naam, pos=(0, 0, 0), ouder=None):
    o = bpy.data.objects.new(naam, None); COL.objects.link(o); o.location = P(*pos); o.empty_display_size = 0.1
    if ouder: o.parent = ouder; o.matrix_parent_inverse = ouder.matrix_world.inverted()
    bpy.context.view_layer.update()
    return o
def loft(rings, dicht=False, kap0=False, kap1=False):
    """rings: lijst van lijsten met punten (spel). Geeft (verts, faces)."""
    vs, fs = [], []; n = len(rings[0])
    for r in rings: vs.extend(r)
    for i in range(len(rings) - 1):
        for j in range(n if dicht else n - 1):
            a, b = i * n + j, i * n + (j + 1) % n
            fs.append((a, b, b + n, a + n))
    if kap0: fs.append(tuple(range(n))[::-1])
    if kap1: fs.append(tuple(range((len(rings) - 1) * n, len(rings) * n)))
    return vs, fs
def richt(o, ref):
    """normalen naar buiten: weg van ref(c) (spel-punt) per vlak"""
    me = o.data; bm = bmesh.new(); bm.from_mesh(me)
    for f in bm.faces:
        c = f.calc_center_median(); r = P(*ref(G(c)))
        if f.normal.length > 0 and f.normal.dot(c - r) < 0: f.normal_flip()
    bm.to_mesh(me); bm.free(); me.update()
def recalc(o):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
def mod_solid(o, dikte, offset=-1, mat_off=0, rim_off=0, rand=True):
    md = o.modifiers.new('solid', 'SOLIDIFY'); md.thickness = dikte; md.offset = offset; md.use_rim = rand; md.use_even_offset = False
    md.thickness_clamp = 1.0
    md.material_offset = mat_off; md.material_offset_rim = rim_off; return md
def mod_bevel(o, w, seg=2, hoek=40):
    md = o.modifiers.new('bv', 'BEVEL'); md.width = w; md.segments = seg; md.limit_method = 'ANGLE'; md.angle_limit = hoek * D2R; md.harden_normals = False; return md
def doos(naam, m, x0, x1, y0, y1, z0, z1, ouder=None, rond=0.0, seg=2, oorsprong=None):
    vs = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    fs = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    o = maak(naam, vs, fs, m, ouder, glad=False, oorsprong=oorsprong); recalc(o)
    if rond: mod_bevel(o, rond, seg)
    return o
def draai_y(o, hoek, spil):                   # draai om een verticale as door spil (spel-y), hoek tegen de klok in van boven
    from mathutils import Matrix
    s_ = P(*spil); o.data.transform(Matrix.Translation(s_) @ Matrix.Rotation(hoek, 4, 'Z') @ Matrix.Translation(-s_))
def draai(o, hoek, spil):
    from mathutils import Matrix
    s_ = P(*spil); o.data.transform(Matrix.Translation(s_) @ Matrix.Rotation(hoek, 4, 'X') @ Matrix.Translation(-s_))
def rompkast(naam, m, kant, xin, y0, y1, z0, z1, marge=0.01, dik=None, n=6, rond=0.008, ouder=None):
    """kast/bank waarvan de buitenkant de binnenkant van de romp volgt"""
    rings = []
    for i in range(n + 1):
        z = lerp(z0, z1, i / n); xo0, xo1 = binnen(y0, z, marge), binnen(y1, z, marge)
        xa0, xa1 = (xo0 - dik, xo1 - dik) if dik else (xin, xin)
        rings.append([(kant * xa0, y0, z), (kant * xa1, y1, z), (kant * xo1, y1, z), (kant * xo0, y0, z)])
    vs, fs = loft(rings, dicht=True, kap0=True, kap1=True); o = maak(naam, vs, fs, m, ouder or root, glad=False); recalc(o)
    if rond: mod_bevel(o, rond, 2)
    return o
def richt_alle(o, ref, naar):
    me = o.data; s_ = 0.0; r = P(*ref)
    for p in me.polygons: s_ += p.area * p.normal.dot(r - p.center)
    if (s_ < 0) == naar:
        bm = bmesh.new(); bm.from_mesh(me)
        for f in bm.faces: f.normal_flip()
        bm.to_mesh(me); bm.free(); me.update()
def cil(naam, m, a, b, r, n=16, ouder=None, r2=None, kap=True, oorsprong=None):
    """cilinder van punt a naar b (spel)"""
    a, b = Vector(a), Vector(b); t = (b - a).normalized(); h = Vector((0, 1, 0)) if abs(t.y) < 0.9 else Vector((1, 0, 0))
    u = t.cross(h).normalized(); v = t.cross(u)
    r2 = r if r2 is None else r2; vs = []
    for c, rr in ((a, r), (b, r2)):
        for k in range(n): f = 2 * math.pi * k / n; vs.append(c + (u * math.cos(f) + v * math.sin(f)) * rr)
    fs = [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)]
    if kap: fs += [tuple(range(n))[::-1], tuple(range(n, 2 * n))]
    o = maak(naam, vs, fs, m, ouder, oorsprong=oorsprong); recalc(o)
    if kap: mod_bevel(o, min(r, r2) * 0.25, 1, 50)
    return o
def buis_vf(pts, r, n=8, kap=True, vs=None, fs=None):
    vs = [] if vs is None else vs; fs = [] if fs is None else fs
    pts = [Vector(p) for p in pts]; m = len(pts); base = len(vs)
    T = [(pts[min(i + 1, m - 1)] - pts[max(i - 1, 0)]).normalized() for i in range(m)]
    a = Vector((0, 1, 0)) if abs(T[0].y) < 0.9 else Vector((1, 0, 0))
    N = (a - T[0] * a.dot(T[0])).normalized()
    for i, p in enumerate(pts):
        N = (N - T[i] * N.dot(T[i])).normalized(); B = T[i].cross(N)
        for k in range(n): f = 2 * math.pi * k / n; vs.append(p + (N * math.cos(f) + B * math.sin(f)) * r)
    for i in range(m - 1):
        for k in range(n):
            a_, b_ = base + i * n + k, base + i * n + (k + 1) % n; fs.append((a_, b_, b_ + n, a_ + n))
    if kap: fs.append(tuple(range(base, base + n))[::-1]); fs.append(tuple(range(base + (m - 1) * n, base + m * n)))
    return vs, fs
def buizen(naam, paden, r, m, n=8, ouder=None, oorsprong=None):
    vs, fs = [], []
    for p in paden: buis_vf(p, r, n, True, vs, fs)
    o = maak(naam, vs, fs, m, ouder, oorsprong=oorsprong); recalc(o); return o
def glad_pad(pts, n=6):
    """afgeronde polylijn (Catmull-Rom door de punten)"""
    pts = [Vector(p) for p in pts]; uit = []
    for i in range(len(pts) - 1):
        p0, p1, p2, p3 = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]
        for k in range(n):
            t = k / n; uit.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    uit.append(pts[-1]); return uit
def veeg(naam, pad, profiel, m, ref, ouder=None, dicht_profiel=True, kap=True, fmat_fn=None):
    """veeg een 2D-profiel (a = naar binnen, b = omhoog) langs een pad in het horizontale vlak; ref(p) = punt aan de binnenkant"""
    pad = [Vector(p) for p in pad]; rings = []
    for i, p in enumerate(pad):
        t = pad[min(i + 1, len(pad) - 1)] - pad[max(i - 1, 0)]; t.y = 0; t.normalize()
        inw = Vector((-t.z, 0, t.x)); rv = Vector(ref(p)) - p; rv.y = 0
        if inw.dot(rv) < 0: inw = -inw
        rings.append([p + inw * a + Vector((0, b, 0)) for a, b in profiel])
    vs, fs = loft(rings, dicht=dicht_profiel, kap0=kap, kap1=kap)
    o = maak(naam, vs, fs, m, ouder); recalc(o); return o


root = leeg('vakantieboot')
BIN = leeg('binnen', (0, 0, 0), root)          # alles wat alleen binnen zit (spec 10, `binnen`)
SPELPUNT = set()                                # lege spelpunten: precies op de spec-maat, niet mee-vervormd
def punt(naam, pos, ouder=None):
    SPELPUNT.add(naam); return leeg(naam, pos, ouder or root)
def verberg(o):                                 # standaard verborgen (glTF extras: {"verborgen": 1}); het spel/de testbank verbergt op naam
    o['verborgen'] = 1; return o
def vlak(naam, m, pts, ouder=None, dubbel=False):
    """één plat veelhoek-vlak (spel-punten, tegen de klok in van de kijkkant)"""
    o = maak(naam, pts, [tuple(range(len(pts)))], m, ouder or root, glad=False)
    if dubbel: o.data.materials[0].use_backface_culling = False
    return o
def wand(naam, m, ouder, as_, a, u0, u1, v0, v1, dik=0.018, rond=0.004, gaten=()):
    """plaat (schot) loodrecht op as_ ('x' of 'z') op positie a; u = de andere horizontale as, v = y; gaten = [(u0,u1,v0,v1)]"""
    # de plaat wordt opgedeeld in rechthoeken rond de gaten (geen booleans nodig)
    us = sorted(set([u0, u1] + [g[0] for g in gaten] + [g[1] for g in gaten]))
    vs_ = sorted(set([v0, v1] + [g[2] for g in gaten] + [g[3] for g in gaten]))
    stukken = []
    for i in range(len(us) - 1):
        for j in range(len(vs_) - 1):
            cu, cv = (us[i] + us[i + 1]) / 2, (vs_[j] + vs_[j + 1]) / 2
            if any(g[0] < cu < g[1] and g[2] < cv < g[3] for g in gaten): continue
            stukken.append((us[i], us[i + 1], vs_[j], vs_[j + 1]))
    V, F = [], []
    for (ua, ub, va, vb) in stukken:
        for (p0, p1) in ((a - dik / 2, a + dik / 2),):
            if as_ == 'z': box = [(u, v, z) for u in (ua, ub) for v in (va, vb) for z in (p0, p1)]
            else: box = [(x, v, u) for x in (p0, p1) for u in (ua, ub) for v in (va, vb)]
            b0 = len(V); V += box
            if as_ == 'z': fs_ = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
            else: fs_ = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
            F += [tuple(b0 + i for i in f) for f in fs_]
    o = maak(naam, V, F, m, ouder, glad=False); recalc(o)
    if rond: mod_bevel(o, rond, 1)
    return o

# =====================================================================================================================
# 1. ROMP (ingevuld met de berghoutlijn, dikte 4 cm, binnen voering)
# =====================================================================================================================
def stations(z0, z1, n, dicht_voor=True):
    out = []
    for i in range(n + 1):
        t = i / n
        if dicht_voor: t = 1 - (1 - t) ** 1.35            # dichter bij de boeg
        out.append(lerp(z0, z1, t))
    return out
U_ONDER = [0, .035, .08, .14, .21, .29, .38, .48, .59, .71, .84, 1.0]
def romp_ring(z, uitb=0.0):
    k, r, g = yk(z), yr(z), yg(z); half = []
    for u in U_ONDER[1:]:
        y = lerp(k, r, u); half.append((rx(y, z) + uitb, y))
    for t in (0.34, 0.67, 1.0):
        y = lerp(r, g, t); half.append((rx(y, z) + uitb, y))
    ring = [(-x, y, z) for x, y in half[::-1]] + [(0, k, z)] + [(x, y, z) for x, y in half]
    return ring
ZS = sorted(set([round(z, 4) for z in stations(Z_SP + Z_HEKBOCHT + 0.04, Z_ST - 0.004, 42)] + [round(z, 4) for z in hek_zs(16)]))
vs, fs = loft([romp_ring(z) for z in ZS], kap0=True, kap1=True)
romp = maak('romp', vs, fs, [ROMP, VOERING, GEL], root)
richt(romp, lambda c: (0, 0.45, clamp(c[2], -2.8, 3.0)))
mod_solid(romp, 0.04, -1, 1, 2)

# kiel/skeg onder het hart (tot -0,65 = diepgang), roer en schroefas (binnenboord diesel, schroef bij spelpunt 'motor')
skeg_z = [-2.85, -2.3, -1.5, -0.5, 0.4, 1.0, 1.5]
skeg_d = [0.16, 0.20, 0.20, 0.19, 0.14, 0.07, 0.0]
vs = []; fs = []
for z, d in zip(skeg_z, skeg_d):
    k = yk(z); vs += [(-0.04, k + 0.05, z), (0.04, k + 0.05, z), (0.03, k - d, z), (-0.03, k - d, z)]
for i in range(len(skeg_z) - 1):
    a = i * 4
    for j in range(4): fs.append((a + j, a + (j + 1) % 4, a + 4 + (j + 1) % 4, a + 4 + j))
fs.append((0, 3, 2, 1)); fs.append(tuple(range(len(vs) - 4, len(vs))))
skeg = maak('kiel', vs, fs, ROMP, root); recalc(skeg)
Z_SCHROEF = -3.15
cil('schroefas', RVS, (0, -0.42, -2.70), (0, -0.45, Z_SCHROEF - 0.04), 0.022, 10, root)
schroef_vs, schroef_fs = [], []
for i in range(3):
    f = i * 2 * math.pi / 3; c = Vector((0, -0.45, Z_SCHROEF)); d = Vector((math.cos(f), math.sin(f), 0)); q = Vector((-math.sin(f), math.cos(f), 0))
    base = len(schroef_vs)
    schroef_vs += [c + d * 0.03 + q * 0.04 + Vector((0, 0, 0.02)), c + d * 0.03 - q * 0.04 - Vector((0, 0, 0.02)), c + d * 0.17 - q * 0.05 - Vector((0, 0, 0.02)), c + d * 0.18 + q * 0.05 + Vector((0, 0, 0.02))]
    schroef_fs.append((base, base + 1, base + 2, base + 3))
schroef = maak('schroef', schroef_vs, schroef_fs, mat('brons', srgb('#a8834f'), 0.3, 1.0, dubbel=True), root)
cil('schroefnaaf', mat('brons2', srgb('#a8834f'), 0.3, 1.0), (0, -0.45, Z_SCHROEF + 0.05), (0, -0.45, Z_SCHROEF - 0.05), 0.035, 10, root)
roer = doos('roer', RVS, -0.012, 0.012, -0.62, -0.30, -3.42, -3.27, root, 0.008)

# berghout (rubber/pvc, D-profiel) langs beide zijden en over de spiegel
# één doorlopend berghout: stuurboord van de boeg naar achter, in de U rond het hek, bakboord terug naar de boeg
def berghout_pad():
    voor = stations(Z_SP + Z_HEKBOCHT + 0.03, Z_ST - 0.03, 34)
    hek = hek_zs(18)[:-1]
    zs = voor[::-1] + hek
    sb = [(-(rx(yr(z), z) + 0.004), yr(z), z) for z in zs]
    return sb + [(0.0, yr(Z_SP), Z_SP - 0.004)] + [(-x, y, z) for x, y, z in sb[::-1]]
prof_bh = [(0.0, -0.03), (-0.022, -0.022), (-0.03, 0.0), (-0.022, 0.022), (0.0, 0.03)]
veeg('berghout', berghout_pad(), prof_bh, BERG, lambda p: (0, p[1], clamp(p[2], -2.6, 2.6)), root, dicht_profiel=False)

# =====================================================================================================================
# 2. ZWEMPLATFORM (wit, teak inleg, één niveau 0,30) EN OPSTAPKIST (bovenkant 0,73)
# =====================================================================================================================
Y_PL = 0.30                        # bovenkant platform (P1, P3)
ZE = Z_SP + Z_HEKBOCHT             # begin van de hekbocht
def in_romp(x, z, y):              # ligt (x, z) binnen de romp op hoogte y?
    return Z_SP < z < Z_ST and abs(x) < rx(y, z)
def buiten_romp(x, z, y, m):       # minstens m buiten de romp (ook schuin achter)
    for dx, dz in ((0, 0), (m, 0), (-m, 0), (0, m), (0.7 * m, 0.7 * m), (-0.7 * m, 0.7 * m)):
        if in_romp(x + dx, z + dz, y): return False
    return True
# platform: volgt de ronde U van het hek (ref-mazury-am_780_houseboat.jpg: teak platform en kist volgen de bocht);
# buitenrand = superellips vanaf het begin van de hekbocht tot de achterrand Z_PL (0,72 achter het hek op het hart)
PL_A = hb(ZE) - 0.03; PL_D = ZE - Z_PL
def pl_buiten(f, inset=0.0):       # f = 0 (stuurboord, bij ZE) .. pi/2 (hart, Z_PL) .. pi (bakboord)
    return (-(PL_A - inset) * sgnp(math.cos(f), 2 / P_HEK), ZE - (PL_D - inset) * abs(math.sin(f)) ** (2 / P_HEK))
def romp_rand(o, y, naar_binnen=0.0):  # snijpunt van de straal (0, ZE - 0,30) -> o met de romp op hoogte y
    c = (0.0, ZE - 0.30); lo, hi = 0.0, 1.0
    for _ in range(40):
        m_ = (lo + hi) / 2
        if in_romp(c[0] + (o[0] - c[0]) * m_, c[1] + (o[1] - c[1]) * m_, y): lo = m_
        else: hi = m_
    L = math.hypot(o[0] - c[0], o[1] - c[1]); s = max(0.0, lo - naar_binnen / max(L, 1e-6))
    return (c[0] + (o[0] - c[0]) * s, c[1] + (o[1] - c[1]) * s)
NPL = 36
rings = []
for i in range(NPL + 1):
    f = math.pi * i / NPL; o = pl_buiten(f); o2 = pl_buiten(f, 0.02)
    it = romp_rand(o, Y_PL, 0.03); ib = romp_rand(o, Y_PL - 0.18, 0.03)
    rings.append([(ib[0], Y_PL - 0.18, ib[1]), (o2[0], Y_PL - 0.18, o2[1]), (o[0], Y_PL - 0.07, o[1]), (o[0], Y_PL - 0.02, o[1]), (it[0], Y_PL - 0.02, it[1])])
vs, fs = loft(rings, dicht=True, kap0=True, kap1=True)
platform = maak('zwemplatform', vs, fs, GEL, root, glad=False); recalc(platform)
V, F, T, TF = [], [], [], []
for i in range(NPL):
    f0, f1 = math.pi * i / NPL, math.pi * (i + 1) / NPL
    a0, a1, b0, b1 = pl_buiten(f0), pl_buiten(f1), pl_buiten(f0, 0.05), pl_buiten(f1, 0.05)
    k = len(V); V += [(a0[0], Y_PL - 0.02, a0[1]), (a1[0], Y_PL - 0.02, a1[1]), (b1[0], Y_PL - 0.004, b1[1]), (b0[0], Y_PL - 0.004, b0[1])]; F.append((k, k + 1, k + 2, k + 3))
    i0, i1 = romp_rand(a0, Y_PL, 0.03), romp_rand(a1, Y_PL, 0.03)
    k = len(T); T += [(b0[0], Y_PL, b0[1]), (b1[0], Y_PL, b1[1]), (i1[0], Y_PL, i1[1]), (i0[0], Y_PL, i0[1])]; TF.append((k, k + 1, k + 2, k + 3))
o = maak('platformrand', V, F, GEL, root, glad=False); richt(o, lambda c: (c[0], c[1] - 1, c[2]))
o = maak('platform-teak', T, TF, TEAK, root, glad=False); richt(o, lambda c: (c[0], c[1] - 1, c[2]))
# opstapkist (gegoten, op het hart tegen het hek): 0,70 breed x 0,40 diep (aanname v1), bovenkant 0,73 (P1); achterhoeken
# afgerond (r 0,15, houseboat-foto: deksel met ronde hoeken), voorkant loopt in de romp
Y_KIST = 0.73; KIST_W, KIST_D, KIST_R = 0.35, 0.40, 0.15; Z_KIST = Z_SP - KIST_D
def kist_omtrek(inset=0.0, n=5):
    w, za, r = KIST_W - inset, Z_KIST + inset, KIST_R - inset
    pts = [(w, Z_SP + 0.12)]
    for i in range(n + 1): a = -math.pi / 2 * i / n; pts.append((w - r + r * math.cos(a), za + r + r * math.sin(a)))
    for i in range(n + 1): a = -math.pi / 2 - math.pi / 2 * i / n; pts.append((-(w - r) + r * math.cos(a), za + r + r * math.sin(a)))
    return pts + [(-w, Z_SP + 0.12)]
def in_veelhoek(x, z, poly):
    c = False
    for (ax, az), (bx, bz) in zip(poly, poly[1:] + poly[:1]):
        if (az > z) != (bz > z) and x < ax + (z - az) * (bx - ax) / (bz - az): c = not c
    return c
KO, KO2 = kist_omtrek(), kist_omtrek(0.01)
vs, fs = loft([[(x, Y_PL - 0.02, z) for x, z in KO], [(x, Y_KIST - 0.03, z) for x, z in KO]], dicht=True, kap0=True, kap1=True)
o = maak('motorkist', vs, fs, GEL, root, glad=False); recalc(o); mod_bevel(o, 0.015, 2, 50)
buizen('motorkist-greep', [glad_pad([(-0.16, Y_KIST - 0.05, Z_KIST - 0.005), (-0.13, Y_KIST - 0.05, Z_KIST - 0.04), (0.13, Y_KIST - 0.05, Z_KIST - 0.04), (0.16, Y_KIST - 0.05, Z_KIST - 0.005)], 3)], 0.011, RVS, 8, root)
dek_kist = leeg('motorkist-deksel', (0, Y_KIST - 0.03, Z_SP - 0.03), root)      # scharnier aan de voorkant (hekzijde)
vs, fs = loft([[(x, Y_KIST - 0.03, z) for x, z in KO2], [(x, Y_KIST, z) for x, z in KO2]], dicht=True, kap0=True, kap1=True)
o = maak('motorkist-deksel-teak', vs, fs, TEAK, dek_kist, glad=False); recalc(o)
cil('scharnier', RVS, (-0.25, Y_KIST - 0.02, Z_SP - 0.025), (0.25, Y_KIST - 0.02, Z_SP - 0.025), 0.008, 8, dek_kist)
# zwemtrap (bakboord platformrand): opgeklapt op het platform, scharnier aan de achterrand
def plat_rand_z(x):
    best = None
    for i in range(240):
        a, b = pl_buiten(math.pi * i / 240), pl_buiten(math.pi * (i + 1) / 240)
        if min(a[0], b[0]) <= x <= max(a[0], b[0]) and abs(b[0] - a[0]) > 1e-9:
            z = lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); best = z if best is None else min(best, z)
    return best
Z_ZT = plat_rand_z(0.60) + 0.02
trap = leeg('zwemtrap-ladder', (0.60, Y_PL, Z_ZT), root)
ladder_paden = [[(0.47, Y_PL + 0.03, Z_ZT), (0.47, Y_PL + 0.03, Z_ZT + 0.43)], [(0.73, Y_PL + 0.03, Z_ZT), (0.73, Y_PL + 0.03, Z_ZT + 0.43)]]
buizen('zwemtrap-buis', ladder_paden, 0.013, RVS, 8, trap)
buizen('zwemtrap-sport', [[(0.47, Y_PL + 0.03, Z_ZT + d), (0.73, Y_PL + 0.03, Z_ZT + d)] for d in (0.12, 0.25, 0.38)], 0.016, RVS, 10, trap)
buizen('zwemtrap-scharnier', [[(0.44, Y_PL + 0.015, Z_ZT), (0.76, Y_PL + 0.015, Z_ZT)]], 0.015, RVS, 8, trap)
punt('zwemtrap', (0.60, Y_PL, Z_ZT))      # scharnier van de zwemtrap op de (ronde) platformrand

# =====================================================================================================================
# 3. KUIP: kuipboord 1,18 (rond, volgt de U van het hek), vloer 0,85 (teak), U-bank (zitting 1,27, 0,45 diep),
#    bolsters (top 1,43) met instapopeningen, tafel op een poot, stuurstoelen (bucket op een voet), opstap naar het zijdek
# =====================================================================================================================
def kuip_pad(z_voor=Z_VL0, dz=0.12):
    """bovenrand van de romp rond de kuip: stuurboord voor -> door de U van het hek -> bakboord voor"""
    zs = []; z = z_voor
    while z > ZE + 0.02: zs.append(z); z -= dz
    zs += hek_zs(24)[:-1]
    sb = [(-hbg(z), yg(z), z) for z in zs]
    return sb + [(0.0, yg(Z_SP), Z_SP)] + [(-x, y, z) for x, y, z in sb[::-1]]
KP = kuip_pad()
KP2 = [(p[0], p[2]) for p in KP]
def afst_kuip(x, z):
    """afstand tot de buitenrand van het kuipboord (positief = binnen) en het dichtstbijzijnde randpunt (xp, zp)"""
    best, bp = 9.0, (0.0, 0.0)
    for (ax, az), (bx, bz) in zip(KP2, KP2[1:]):
        dx, dz = bx - ax, bz - az; L2 = dx * dx + dz * dz
        t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1) if L2 > 0 else 0.0
        px, pz = ax + t * dx, az + t * dz; d = math.hypot(x - px, z - pz)
        if d < best: best, bp = d, (px, pz)
    return (best if (Z_SP < z and abs(x) < hbg(z)) else -best), bp
ref_kuip = lambda p: (0, p[1], clamp(p[2] + 0.8, -2.4, -1.0))
# kuipboord: profiel van buiten (a=0) over de ronde rand naar de binnenwand tot de kuipvloer (0,85)
Y_RAND = yg(Z_SP) + 0.032                         # bovenkant van de ronde rand = 1,18
prof_kb = [(0.01, -0.03), (0.0, 0.0), (0.012, 0.022), (0.04, 0.032), (0.075, 0.03), (0.095, 0.018), (0.10, 0.0), (0.10, -0.12), (0.11, Y_KUIP - yg(Z_SP))]
kb = veeg('kuipboord', KP, prof_kb, GEL, ref_kuip, root, dicht_profiel=False, kap=False)
richt_alle(kb, (0, 1.0, -2.4), True)
mod_solid(kb, 0.02, -1, 0, 0)
# kuipvloer (teak) 0,85, van het hek tot de drempel van de kajuitingang; vóór Z_VL0 tussen de vleugels
def kuip_breedte(z): return hbg(z) - 0.10 if z <= Z_VL0 else min(hbg(z) - 0.10, x_vleugel(z))
zz = stations(Z_SP + 0.1, Z_DREMPEL, 16, False)
rings = [[(lerp(-kuip_breedte(z), kuip_breedte(z), j / 6), Y_KUIP, z) for j in range(7)] for z in zz]
vs, fs = loft(rings)
kv = maak('kuipvloer', vs, fs, [TEAK, HEMEL, GEL], root, glad=False); richt(kv, lambda c: (c[0], c[1] - 1, c[2])); mod_solid(kv, 0.04, -1, 1, 2)
# afsluitplaat van de kuipzijde waar het kuipboord ophoudt en de vleugel begint (onder het zijdek)
for kant in (-1, 1):
    xa, xb = x_vleugel(Z_VL0), hbg(Z_VL0) - 0.10
    doos('kuip-eindwand', GEL, min(kant * xa, kant * xb), max(kant * xa, kant * xb), Y_KUIP, yg(Z_VL0) - 0.005, Z_VL0 - 0.005, Z_VL0 + 0.015, root)
# U-bank: één doorlopende ronde bank (ook achter langs het hek, am780b-kuip-bank-blauw.jpg). Binnenrand: rechte zijden en
# een superellips achter; buitenrand op 0,10 van de buitenrand van het kuipboord. Zitting 1,27, diepte 0,45 (spec 3).
BANK_D = 0.45; KB_IN = 0.10; A_IN = KB_IN + BANK_D
KC_Z = -2.40                                   # middelpunt van de achterste bocht; zijbanken tot z -2,30
KB_W = hbg(-2.35) - A_IN                       # halve breedte van de binnenrand
KB_R = KC_Z - (Z_SP + A_IN)                    # achterbank 0,45 diep op het hart
def binnen_bank(x, z, m=0.0):                  # ligt (x, z) op de vrije kuipvloer tussen de banken (m = marge)?
    w, r = KB_W - m, KB_R - m
    if z >= KC_Z: return abs(x) < w
    t = (KC_Z - z) / r
    return t < 1 and abs(x) < w * max(0.0, 1 - t ** P_HEK) ** (1 / P_HEK)
def bank_secties(n=28):
    pts = [(-KB_W, -2.30)] + [(-KB_W * sgnp(math.cos(math.pi * i / n), 2 / P_HEK), KC_Z - KB_R * abs(math.sin(math.pi * i / n)) ** (2 / P_HEK)) for i in range(n + 1)] + [(KB_W, -2.30)]
    secs = []
    for i, p in enumerate(pts):
        a, b = pts[max(i - 1, 0)], pts[min(i + 1, len(pts) - 1)]
        t = Vector((b[0] - a[0], 0, b[1] - a[1])).normalized(); n_ = Vector((t.z, 0, -t.x))
        if n_.x * p[0] + n_.z * (p[1] - KC_Z) < 0: n_ = -n_
        lo, hi = 0.0, 1.2
        for _ in range(30):
            m_ = (lo + hi) / 2
            if afst_kuip(p[0] + n_.x * m_, p[1] + n_.z * m_)[0] > KB_IN: lo = m_
            else: hi = m_
        secs.append((p, (p[0] + n_.x * lo, p[1] + n_.z * lo)))
    return secs
def bank_veeg(naam, prof, m, secs):
    rings = []
    for (xi, zi), (xo, zo) in secs:
        u = Vector((xi - xo, 0, zi - zo)); L = u.length; u.normalize()
        ring = []
        for a, y in prof:
            d = (a - KB_IN) if a < 0.30 else L - (A_IN - a)
            ring.append((xo + u.x * d, y, zo + u.z * d))
        rings.append(ring)
    vs, fs = loft(rings, dicht=True, kap0=True, kap1=True); o = maak(naam, vs, fs, m, root); recalc(o); return o
SECS = bank_secties()
YB0 = Y_BANK - 0.07                            # bovenkant gegoten bank onder het kussen (kussen 7 cm)
prof_bank = [(0.10, Y_KUIP), (0.10, YB0 + 0.02), (0.13, YB0 + 0.03), (0.17, YB0), (A_IN - 0.04, YB0), (A_IN - 0.01, YB0 - 0.02), (A_IN, YB0 - 0.06), (A_IN, Y_KUIP)]
prof_kussen = [(0.17, YB0), (0.15, YB0 + 0.03), (0.155, Y_BANK - 0.01), (0.19, Y_BANK), (A_IN - 0.04, Y_BANK), (A_IN - 0.005, Y_BANK - 0.02), (A_IN + 0.005, YB0 + 0.02), (A_IN + 0.005, YB0)]
for naam, prof, m in (('kuipbank', prof_bank, GEL), ('bankkussen', prof_kussen, VCREME)):
    o = bank_veeg(naam, prof, m, SECS)
    mod_bevel(o, 0.012 if m is GEL else 0.015, 2)
# bies langs de afgeronde voorkant van het zitkussen (naad, am780-kuip-naar-voor-stoelen.jpg)
buizen('bankkussen-bies', [[(xi + (xi - xo) / max(math.hypot(xi - xo, zi - zo), 1e-6) * 0.004, Y_BANK - 0.012, zi + (zi - zo) / max(math.hypot(xi - xo, zi - zo), 1e-6) * 0.004) for (xi, zi), (xo, zo) in SECS]], 0.006, BIES, 6, root)
# bolster (opgevuld rugkussen, ~0,18 dik, 1,25-1,43) op RVS-steuntjes boven het kuipboord, rondom de U. Openingen: op het
# hart (instap achter via de opstapkist) en aan elke kant van z -3,15 tot het eind van de zijbank (-2,30) rond z -2,90 (instap-links/-rechts).
# P2 toont de bolster aan de zijkant door tot z ~-2,27; een voorstuk van -2,30 tot -2,60 zou maar 0,30 lang zijn en de
# instapopening en de weg naar de trede afsluiten, dus de opening loopt door tot het eind van de zijbank (z -3,15 .. -2,30).
prof_bol = [(0.09 * (1 - math.cos(f)), 1.34 + 0.09 * math.sin(f)) for f in [i * 2 * math.pi / 12 for i in range(12)]]
BOL_X = 0.33; GAT_Z0, GAT_Z1 = -3.15, -2.30
prof_rug = [(0.10, YB0 + 0.02), (0.215, YB0 + 0.02), (0.222, Y_BANK + 0.01), (0.20, 1.30), (0.17, 1.345), (0.10, 1.345)]
def bolster_op(xp, zp): return zp <= GAT_Z0 and abs(xp) >= BOL_X - 0.01
def z_bij_x(xw):                               # z op de hekbocht waar de rand op halve breedte xw ligt
    lo, hi = Z_SP, ZE
    for _ in range(40):
        m_ = (lo + hi) / 2
        if hbg(m_) < xw: lo = m_
        else: hi = m_
    return (lo + hi) / 2
Z_BOL = z_bij_x(BOL_X)
steuntjes = []; BOL_HART = []                 # hartlijn van elke bolster (x, z), voor het loopvlak
for kant in (-1, 1):
    rp = lambda z: (kant * hbg(z), 0.0, z)
    for stuk in ([rp(GAT_Z0)] + [rp(z) for z in hek_zs(48) if Z_BOL < z < GAT_Z0 - 0.01] + [rp(Z_BOL)],):
        gp = glad_pad(stuk, 2); veeg('bolster', gp, prof_bol, VCREME, ref_kuip, root); hl = []
        # ronde 2: gestoffeerde rugleuning van de zitting (1,27) tot onder de bolster, binnen het kuipboord, zodat bank,
        # rug en bolster één doorlopende crème bank vormen (am780-kuip-naar-voor-stoelen.jpg); hoogte begrensd door de
        # gemeten bolstertop 1,43 (P1)
        o = veeg('bankrug', gp, prof_rug, VCREME, ref_kuip, root); mod_bevel(o, 0.012, 2)
        veeg('bankrug-bies', gp, [(0.205 + 0.007 * math.cos(f), Y_BANK + 0.012 + 0.007 * math.sin(f)) for f in [i * 2 * math.pi / 6 for i in range(6)]], BIES, ref_kuip, root)
        for i, p in enumerate(gp):
            t = gp[min(i + 1, len(gp) - 1)] - gp[max(i - 1, 0)]; t.y = 0; t.normalize(); inw = Vector((-t.z, 0, t.x))
            rv = Vector(ref_kuip(p)) - p; rv.y = 0
            if inw.dot(rv) < 0: inw = -inw
            c = p + inw * 0.09; hl.append((c.x, c.z))
        BOL_HART.append(hl)
        for i in range(1, len(stuk) - 1, 3):
            p = Vector(stuk[i]); q = Vector(ref_kuip(p)) - p; q.y = 0; q.normalize(); c = p + q * 0.09
            steuntjes.append([(c.x, Y_RAND - 0.01, c.z), (c.x, 1.27, c.z)])
buizen('bolster-steun', steuntjes, 0.011, RVS, 6, root)
# kuiptafel: klein rond teak blad (diam. 0,56) op één poot (am780-kuip-naar-voor-stoelen.jpg; spec ~0,80 x 0,60 of kleiner),
# vrij van de achterbank (binnenrand z -2,78) en van de stuurstoelen; scharnier = voet
# ronde 2 (aanname): 0,17 naar achteren en 0,06 naar bakboord, zodat tussen het blad (dijhoogte 0,65) en BEIDE stuurstoelen
# >= 0,36 vrij blijft (was 0,25 aan stuurboord). Het blad steekt nu 0,14 over de achterbank (0,23 boven het kussen),
# de voet blijft vóór de bank (-2,78).
TX, TZ, T_R, Y_TAFEL = 0.06, -2.64, 0.28, 1.50
tafel = leeg('tafel-kuip', (TX, Y_KUIP, TZ), root)
cil('tafelpoot', RVS, (TX, Y_KUIP, TZ), (TX, Y_TAFEL, TZ), 0.035, 16, tafel)
cil('tafelvoet', RVS, (TX, Y_KUIP, TZ), (TX, Y_KUIP + 0.02, TZ), 0.10, 16, tafel)
vs = [(TX + T_R * math.cos(2 * math.pi * i / 32), 0, TZ + T_R * math.sin(2 * math.pi * i / 32)) for i in range(32)]
vs2 = [(x, Y_TAFEL, z) for x, y, z in vs] + [(x, Y_TAFEL + 0.03, z) for x, y, z in vs]
fs = [(i, (i + 1) % 32, 32 + (i + 1) % 32, 32 + i) for i in range(32)] + [tuple(range(32))[::-1], tuple(range(32, 64))]
o = maak('tafelblad', vs2, fs, TEAK, tafel); recalc(o); mod_bevel(o, 0.008, 2)
# stuurstoelen: witte kuipstoel (bucket) met ronde schaal en zijwangen, crème kussens, op een ronde witte voet; zitting 1,30
def wig(naam, m, x0, x1, za, zb, y0, ya, yb, ouder=None, rond=0.0, seg=3):
    """blok met schuine bovenkant: hoogte ya bij za (achter), yb bij zb (voor)"""
    vs_ = [(x0, y0, za), (x1, y0, za), (x1, y0, zb), (x0, y0, zb), (x0, ya, za), (x1, ya, za), (x1, yb, zb), (x0, yb, zb)]
    o = maak(naam, vs_, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)], m, ouder or root, glad=False); recalc(o)
    if rond: mod_bevel(o, rond, seg, 50)
    return o
Z_STOEL = -1.85; Y_ZIT = 1.30
def stoel(x, naam):
    zc = Z_STOEL; RUG = -11 * D2R; spil = (x, 1.22, zc - 0.20)
    cil(naam + '-voet', GEL, (x, Y_KUIP, zc - 0.02), (x, 1.10, zc - 0.02), 0.12, 20, root, r2=0.09)          # ronde voet
    cil(naam + '-voetplaat', GEL, (x, Y_KUIP, zc - 0.02), (x, Y_KUIP + 0.03, zc - 0.02), 0.19, 20, root)
    doos(naam + '-zitbak', BIES, x - 0.235, x + 0.235, 1.08, 1.17, zc - 0.23, zc + 0.19, root, 0.05, 4)          # donkere onderschaal
    # zitkussen met een afgeronde voorrol en verhoogde zijwangen (bucket), naad langs de voorkant
    wig(naam + '-zitkussen', VCREME, x - 0.15, x + 0.15, zc - 0.20, zc + 0.17, 1.17, Y_ZIT - 0.015, Y_ZIT, None, 0.035, 3)
    for k in (-1, 1):
        wig(naam + '-zitwang', VWIT, x + k * 0.15 - (0.07 if k < 0 else 0), x + k * 0.15 + (0.07 if k > 0 else 0), zc - 0.20, zc + 0.19, 1.17, Y_ZIT + 0.045, Y_ZIT + 0.025, None, 0.03, 3)
    cil(naam + '-zitrol', VCREME, (x - 0.15, Y_ZIT - 0.035, zc + 0.175), (x + 0.15, Y_ZIT - 0.035, zc + 0.175), 0.035, 12, root)
    buizen(naam + '-bies', [[(x + 0.149, Y_ZIT + 0.004, zc + 0.17), (x + 0.149, Y_ZIT + 0.004, zc - 0.19)], [(x - 0.149, Y_ZIT + 0.004, zc + 0.17), (x - 0.149, Y_ZIT + 0.004, zc - 0.19)]], 0.006, BIES, 6, root)
    HS = [(1.10, 0.25, 0.20), (1.22, 0.265, 0.21), (1.34, 0.265, 0.14), (1.50, 0.255, 0.03), (1.66, 0.235, -0.01), (1.78, 0.20, -0.02), (1.85, 0.13, -0.02)]
    def schaal(hs, a0, a1, dw, dz, zf=True):
        rings = []
        for h, w, f in hs:
            w -= dw; ring = []
            for i in range(13):
                a = lerp(a0, a1, i / 12)
                ring.append((x - w * math.cos(a), h, zc - 0.03 - (0.24 - dz) * math.sin(a)))
            if zf: ring = [(ring[0][0], h, zc + f)] + ring + [(ring[-1][0], h, zc + f)]
            rings.append(ring)
        return loft(rings)
    vs, fs = schaal(HS, 0, math.pi, 0, 0)
    o = maak(naam + '-schaal', vs, fs, VWIT, root); richt(o, lambda c: (x, c[1], zc - 0.03)); mod_solid(o, 0.035, -1, 0, 0); draai(o, RUG, spil)
    # rugkussen in drie banen (midden verdiept, zijbanen bol: am780-kuip-naar-voor-stoelen.jpg), naden ertussen
    RH = [(h, w, f) for h, w, f in HS if 1.30 <= h <= 1.80]
    for a0, a1, dw, m_ in ((0.22, 0.385, 0.035, VWIT), (0.385, 0.615, 0.05, VCREME), (0.615, 0.78, 0.035, VWIT)):
        vs, fs = schaal(RH, a0 * math.pi, a1 * math.pi, dw, dw, False)
        o = maak(naam + '-rugkussen', vs, fs, m_, root); richt(o, lambda c: (x, c[1], zc - 0.03)); mod_solid(o, 0.03, 1, 0, 0); draai(o, RUG, spil)
    paden = []
    for a in (0.385, 0.615):
        paden.append([(x - (w - 0.048) * math.cos(a * math.pi), h, zc - 0.03 - (0.24 - 0.048) * math.sin(a * math.pi)) for h, w, f in RH])
    # bies langs de voorrand van de schaal (wangen en bovenrand) en een naad rondom de rug op 1,40
    rand = [(x - w - 0.004, h, zc + f) for h, w, f in HS] + [(x + w + 0.004, h, zc + f) for h, w, f in HS[::-1]]
    paden.append(rand)
    for a in (0.385, 0.615):                    # naden van de drie banen ook op de achterkant van de rug
        paden.append([(x - (w + 0.004) * math.cos(a * math.pi), h, zc - 0.03 - 0.244 * math.sin(a * math.pi)) for h, w, f in HS if 1.40 <= h <= 1.80])
    w40 = 0.26; paden.append([(x - (w40 + 0.004) * math.cos(a), 1.40, zc - 0.03 - (0.244) * math.sin(a)) for a in [math.pi * i / 16 for i in range(17)]])
    o = buizen(naam + '-naad', paden, 0.006, BIES, 6, root); draai(o, RUG, spil)
X_STUUR, X_BIJRIJDER = -0.55, 0.78
stoel(X_STUUR, 'stuurstoel'); stoel(X_BIJRIJDER, 'bijrijderstoel')
# opstap (gegoten trede 1,06) stuurboord vóór het eind van de zijbank, naast de stuurstoel: zijbank 1,27 -> trede 1,06 ->
# kuipboordrand 1,18 -> langs de rand naar het zijdek; kuipvloer 0,85 -> trede +0,21 vanaf de strook naast de stoel
# (spec 3 "step up from the cockpit at the windscreen"; plaats en hoogte: aanname, zie spec 10)
Y_STAP = 1.06; STAP_Z0, STAP_Z1, STAP_X1 = -2.30, -2.10, -0.86
def stap_x0(z): return -(hbg(z) - 0.095)
doos('kuiptrede', GEL, stap_x0(-2.20) - 0.01, STAP_X1, Y_KUIP, Y_STAP, STAP_Z0, STAP_Z1 - 0.003, root, 0.012)
# =====================================================================================================================
# 4. ZIJDEKKEN EN VOORDEK
# =====================================================================================================================
def dek_ring(z, kant):
    xo = hbg(z) - 0.02; xi = wc(z); y0 = yg(z)
    return [(kant * lerp(xo, xi, t), y0 + 0.015 * t, z) for t in (0, 0.5, 1.0)]
zz = stations(Z_VL0, 2.70, 40)
for kant in (-1, 1):
    vs, fs = loft([dek_ring(z, kant) for z in zz])
    o = maak('zijdek', vs, fs, [ANTISLIP, HEMEL, GEL], root); richt(o, lambda c: (c[0], c[1] - 1, c[2])); mod_solid(o, 0.03, -1, 1, 2)
# dekwelving 3,5 cm, naar de steven toe weg: het dek aan de steven ligt op 1,06 (P1 y916)
def voordek_y(x, z): return yg(z) + 0.035 * (1 - (x / max(hbg(z) - 0.02, 0.05)) ** 2) * (1 - smooth(2.9, 3.75, z))
zz = stations(2.66, Z_ST - 0.01, 14)
rings = []
for z in zz:
    w = hbg(z) - 0.02
    rings.append([(lerp(-w, w, j / 10), voordek_y(lerp(-w, w, j / 10), z), z) for j in range(11)])
vs, fs = loft(rings)
o = maak('voordek', vs, fs, [ANTISLIP, HEMEL, GEL], root); richt(o, lambda c: (c[0], c[1] - 1, c[2])); mod_solid(o, 0.03, -1, 1, 2)
# (geen zonnematrassen: die liggen niet op de boot aan de Lot)

# =====================================================================================================================
# 5. OPBOUW (kajuit) met raamband, voorramen, luik; vleugels naast het stuur; voorruit
# =====================================================================================================================
BOL = 0.05                                       # dakwelving: rand 1,85, kruin 1,90
def opbouw_ring(z, uitb=0.0):
    w = wc(z) + uitb; t = ytop(z) + uitb; b = yg(min(z, 2.75)) - 0.005
    pts = [(-w, b, z), (-(w - 0.03), t - 0.07, z), (-(w - 0.055), t - 0.012, z)]
    for j in range(9):
        x = lerp(-(w - 0.085), w - 0.085, j / 8); pts.append((x, t + BOL * (1 - (x / max(w, 0.01)) ** 2), z))
    pts += [(w - 0.055, t - 0.012, z), (w - 0.03, t - 0.07, z), (w, b, z)]
    return pts
ZO = [Z_DAK, 0.3, 0.55, 0.8, 1.05, 1.3, 1.5, 1.7, 1.85, 2.0, 2.12, 2.25, 2.35, 2.45, 2.53, 2.60, 2.66, 2.70, 2.73, 2.745]
vs, fs = loft([opbouw_ring(z) for z in ZO], kap1=True)
opbouw = maak('opbouw', vs, fs, [GEL, HEMEL], root)
richt(opbouw, lambda c: (0, 1.35, clamp(c[2], 0.4, 2.1)))
glas = maak('ramen', vs, fs, [GLAS, GLAS_BIN], root); richt(glas, lambda c: (0, 1.35, clamp(c[2], 0.4, 2.1)))
md = glas.modifiers.new('dp', 'DISPLACE'); md.strength = -0.012; md.mid_level = 0.0
md2 = mod_solid(glas, 0.008, -1, 0, 0)
lijst = maak('raamlijst', vs, fs, HEMEL, BIN); richt(lijst, lambda c: (0, 1.35, clamp(c[2], 0.4, 2.1)))
md = lijst.modifiers.new('dp', 'DISPLACE'); md.strength = -0.040; md.mid_level = 0.0
mod_solid(lijst, 0.012, -1, 0, 0)
mod_solid(opbouw, 0.035, -1, 1, 0)
# raamband (P1/P2): onderrand 1,20; bovenrand 1,53 achter tot 1,66 voor; z -0,64 (spitse staart op de vleugel) tot +2,64
Z_STAART, Z_VOL = -0.64, 0.18
Y_BAND0 = 1.20
def band_bot(z): return Y_BAND0 + 0.06 * smooth(1.9, 2.7, z)
Y_FRONT = 1.60
def band_top(z):
    if z < Z_VOL:
        t = clamp((z - Z_STAART) / (Z_VOL - Z_STAART), 0, 1); t = t * t * (3 - 2 * t)
        return Y_BAND0 + (1.53 - Y_BAND0) * t ** 1.15
    top = lerp(1.53, 1.66, smooth(Z_VOL, 2.2, z))
    return min(top, max(ytop(z) - 0.09, Y_FRONT))   # voor: vlakke lijn die over de hoek en de schuine front doorloopt
def band_top_x(x, z): return band_top(z)
def snijder_band():
    zs = [lerp(0.0, 3.2, i / 48) for i in range(49)]; xs = [lerp(-1.7, 1.7, j / 24) for j in range(25)]
    nz, nx = len(zs), len(xs); vs = []
    for z in zs:
        for x in xs: vs.append((x, max(band_top_x(x, z), band_bot(z) + 0.003), z))
    for z in zs:
        for x in xs: vs.append((x, band_bot(z), z))
    T = lambda i, j: i * nx + j; B = lambda i, j: nz * nx + i * nx + j; fs = []
    for i in range(nz - 1):
        for j in range(nx - 1):
            fs.append((T(i, j), T(i, j + 1), T(i + 1, j + 1), T(i + 1, j))); fs.append((B(i, j), B(i + 1, j), B(i + 1, j + 1), B(i, j + 1)))
    for i in range(nz - 1):
        fs.append((T(i, 0), T(i + 1, 0), B(i + 1, 0), B(i, 0))); fs.append((T(i, nx - 1), B(i, nx - 1), B(i + 1, nx - 1), T(i + 1, nx - 1)))
    for j in range(nx - 1):
        fs.append((T(0, j), B(0, j), B(0, j + 1), T(0, j + 1))); fs.append((T(nz - 1, j), T(nz - 1, j + 1), B(nz - 1, j + 1), B(nz - 1, j)))
    return vs, fs
SVS, SFS = snijder_band()
snij = maak('snijder', SVS, SFS, GEL, None, glad=False); recalc(snij)
# dakluik voor (0,50 x 0,50, hart x -0,15, z +2,05; spec 3)
LV_X0, LV_X1, LV_Z0, LV_Z1 = -0.39, 0.09, 1.82, 2.28
luik_snij = doos('luiksnijder', GEL, LV_X0, LV_X1, 1.5, 2.3, LV_Z0, LV_Z1, None)
for o_, op in ((opbouw, 'DIFFERENCE'), (glas, 'INTERSECT')):
    b = o_.modifiers.new('ramen', 'BOOLEAN'); b.object = snij; b.operation = op; b.solver = 'EXACT'
b = opbouw.modifiers.new('luik', 'BOOLEAN'); b.object = luik_snij; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'
def rr_ring(u0, u1, v0, v1, r=0.055, n=4):
    pts = []
    for cu, cv, a0 in ((u1 - r, v1 - r, 0), (u0 + r, v1 - r, 90), (u0 + r, v0 + r, 180), (u1 - r, v0 + r, 270)):
        for k in range(n + 1):
            f = (a0 + 90 * k / n) * D2R; pts.append((cu + r * math.cos(f), cv + r * math.sin(f)))
    return pts
GV, GF = [], []
def gat(as_, a0, a1, u0, u1, v0, v1):
    ring = rr_ring(u0, u1, v0, v1)
    mk = (lambda a, u, v: (a, v, u)) if as_ == 'x' else (lambda a, u, v: (u, v, a))
    rings = [[mk(a, u, v) for u, v in ring] for a in (a0, a1)]
    vs_, fs_ = loft(rings, dicht=True, kap0=True, kap1=True); o_ = len(GV); GV.extend(vs_); GF.extend([tuple(i + o_ for i in f) for f in fs_])
RAMEN_BIN = [('x', za, zb, Y_BAND0 + 0.035, (1.515 if zb < 1.0 else 1.60) if zb < 1.9 else 1.56) for za, zb in ((0.30, 0.98), (1.10, 1.84), (1.96, 2.30))]
RAMEN_BIN += [('z', u0, u1, 1.30, 1.555) for u0, u1 in ((-0.34, 0.34), (0.42, 0.80), (-0.80, -0.42))]   # binnen: dezelfde 3 voorramen als buiten
for as_, u0, u1, v0, v1 in RAMEN_BIN:
    gat(as_, -1.6 if as_ == 'x' else 2.15, 1.6 if as_ == 'x' else 3.4, u0, u1, v0, v1)
gaten = maak('ruitgaten', GV, GF, GEL, None, glad=False); recalc(gaten)
for ob_, op in ((gaten, 'DIFFERENCE'), (snij, 'INTERSECT')):        # ronde 2: eerst de gaten (andersom bleef er niets over)
    b = lijst.modifiers.new('ramen', 'BOOLEAN'); b.object = ob_; b.operation = op; b.solver = 'EXACT'
def dak_y(x, z):
    w = wc(z); return ytop(z) + BOL * (1 - (x / max(w, 0.01)) ** 2)
def zoek_z(x, f):
    a, b_ = 1.95, 2.74
    if f(a) * f(b_) > 0: return None
    for _ in range(40):
        m_ = (a + b_) / 2
        if f(a) * f(m_) <= 0: b_ = m_
        else: a = m_
    return (a + b_) / 2
stijlen = []
for x in (-0.38, 0.38):                 # 3 voorramen: één groot panoramaraam en twee schuine zijruiten
    za = zoek_z(x, lambda z: dak_y(x, z) - band_top_x(x, z)); zb = zoek_z(x, lambda z: dak_y(x, z) - band_bot(z))
    if za is None or zb is None or abs(x) > wc(zb) - 0.09: continue
    stijlen.append([(x, dak_y(x, za) + 0.006, za + 0.004), (x, dak_y(x, zb) + 0.006, zb + 0.004)])
if stijlen: buizen('raamstijl', stijlen, 0.016, ZWART, 6, root)
# spitse staart van de band op de vleugel (zelfde rookglas; binnen zit hier het kombuisraam)
def blind_staart(kant):
    zs = [Z_STAART + (Z_DAK - 0.02 - Z_STAART) * (i / 26) ** 0.8 for i in range(27)]
    rings = []
    for z in zs:
        t, b_ = band_top(z), Y_BAND0
        if t < b_ + 0.002: t = b_ + 0.002
        rings.append([(kant * (wc(z) - 0.03 * (y - yg(z)) / max(ytw(z) - yg(z), 0.1) + 0.004), y, z) for y in (b_, (b_ + t) / 2, t)])
    vs, fs = loft(rings); o = maak('raamband-staart', vs, fs, GLAS, root); richt(o, lambda c: (0, c[1], c[2]))
for kant in (-1, 1): blind_staart(kant)
# achterwand van het kajuitdak (stap van het achterdak 1,77 naar het dak 1,85-1,90), z = Z_DAK
vs = [(x, y, Z_DAK) for x in (-(wc(Z_DAK) - 0.04), wc(Z_DAK) - 0.04) for y in (Y_ACHTERDAK - 0.01, Y_DAK + BOL)]
o = maak('dakrand-achter', vs, [(0, 1, 3, 2)], HEMEL, root); o.data.materials[0].use_backface_culling = False
# vleugels: zijwanden naast het stuur met de holle zwaai naar de kuip. Achter (naast de kuip/console) massief tot de
# kuipvloer, boven de kajuit (z > -1,0) een dunne wand, zodat de kajuit tot de romp doorloopt.
def vleugel_bodem(z): return lerp(Y_KUIP, yg(z) - 0.02, smooth(-1.15, -0.95, z))
for kant in (-1, 1):
    rings = []
    for z in stations(Z_VL0, Z_DAK + 0.03, 26, False):
        w = wc(z); top = ytw(z); b_ = yg(z) - 0.005; d = vleugel_dik(z)
        rings.append([(kant * w, b_, z), (kant * (w - 0.025), top - 0.03, z), (kant * (w - 0.05), top, z), (kant * (w - d), top, z), (kant * (w - d), vleugel_bodem(z), z)])
    vs, fs = loft(rings, dicht=True, kap0=True, kap1=True)
    o = maak('vleugel', vs, fs, GEL, root); recalc(o); mod_bevel(o, 0.02, 2, 35)
# dakluik: verhoogde witte lijst, rookglazen deksel met aluminium rand, scharnieren aan de achterkant
luik = leeg('luik-voordek', (-0.15, ytop(1.80) + 0.07, 1.79), root)
y0, y1 = ytop(1.80) + 0.04, ytop(2.30) + 0.04
def yl(z): return lerp(y0, y1, (z - 1.80) / 0.5)
def schuin_blok(naam, m, xa, xb, za, zb, dy0, dy1, ouder, rond=0.0):
    vs_ = [(xa, yl(za) + dy0, za), (xb, yl(za) + dy0, za), (xb, yl(zb) + dy0, zb), (xa, yl(zb) + dy0, zb),
           (xa, yl(za) + dy1, za), (xb, yl(za) + dy1, za), (xb, yl(zb) + dy1, zb), (xa, yl(zb) + dy1, zb)]
    o = maak(naam, vs_, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)], m, ouder, glad=False); recalc(o)
    if rond: mod_bevel(o, rond, 2)
    return o
for (xa, xb, za, zb) in ((-0.45, 0.15, 1.75, 1.82), (-0.45, 0.15, 2.28, 2.35), (-0.45, -0.38, 1.75, 2.35), (0.08, 0.15, 1.75, 2.35)):
    schuin_blok('luik-lijst', GEL, xa, xb, za, zb, -0.04, 0.03, root, 0.012)
schuin_blok('luik-deksel-rand', RVS, -0.44, 0.14, 1.77, 2.33, 0.03, 0.045, luik, 0.004)
schuin_blok('luik-deksel', GLAS, -0.425, 0.125, 1.785, 2.315, 0.035, 0.052, luik, 0.006)
for x in (-0.32, 0.02): cil('luik-scharnier', RVS, (x - 0.04, yl(1.76) + 0.045, 1.76), (x + 0.04, yl(1.76) + 0.045, 1.76), 0.012, 8, luik)
# handrelingen op het dak
for kant in (-1, 1):
    x = kant * (wc(1.0) - 0.16); yd = dak_y(x, 1.0); yt = yd + 0.05
    pad = [(x, yd, 0.40), (x, yt, 0.44)] + [(x, yt, z) for z in (0.6, 0.9, 1.2)] + [(x, yt, 1.46), (x, yd, 1.50)]
    buizen('handreling', [glad_pad(pad, 3)], 0.012, RVS, 8, root)
    for z in (0.40, 0.95, 1.50): cil('handreling-voet', RVS, (x, yd - 0.005, z), (x, yd + 0.01, z), 0.025, 10, root)

# voorruit: gebogen glas rond het stuur op het achterdak (1,77), bovenrand 2,20 (P2), RVS/zwarte bovenlijst
def ruit_punten(hoogte_fn, inset, zvoor):
    pts = []; R = 0.32
    xs_ = lambda z: wc(z) - 0.075 - inset
    zs = [lerp(-1.36, zvoor - R, i / 14) for i in range(15)]
    for z in zs: pts.append(Vector((xs_(z), 0, z)))
    xc = xs_(zvoor - R) - R
    for i in range(1, 8):
        f = (math.pi / 2) * i / 8; pts.append(Vector((xc + R * math.cos(f), 0, zvoor - R + R * math.sin(f))))
    for i in range(0, 9): pts.append(Vector((lerp(xc, 0, i / 8), 0, zvoor)))
    half = pts; full = [Vector((-p.x, 0, p.z)) for p in half] + [Vector((p.x, 0, p.z)) for p in half[::-1][1:]]
    return [Vector((p.x, hoogte_fn(p), p.z)) for p in full]
Y_RUIT = 2.20
def ruit_onder(p): return ytw(p.z) + 0.003
def ruit_boven(p):              # lage, sterk hellende ruit: bovenrand zakt achter in een boog naar de vleugel
    zp = -0.55; b_ = ruit_onder(p)
    if p.z >= zp: return Y_RUIT
    t = clamp((zp - p.z) / (zp + 1.36), 0, 1); return b_ + 0.015 + (Y_RUIT - b_ - 0.015) * math.sqrt(max(0.0, 1 - t ** 2.2))
Z_RUIT = Z_DAK - 0.04
onder = ruit_punten(ruit_onder, 0.0, Z_RUIT)
boven = ruit_punten(ruit_boven, 0.07, Z_RUIT - 0.32)
midden = [Vector((lerp(a.x, b.x, 0.5) + (0.01 if a.x > 0 else -0.01), lerp(a.y, b.y, 0.5), lerp(a.z, b.z, 0.5) + 0.02)) for a, b in zip(onder, boven)]
vs, fs = loft([[(p.x, p.y, p.z) for p in r] for r in (onder, midden, boven)])
voorruit = maak('voorruit', vs, fs, RUIT, root)
buizen('voorruit-lijst', [[(p.x, p.y + 0.005, p.z) for p in boven]], 0.009, RVS, 8, root)      # dunne RVS-bovenlijst
buizen('voorruit-rubber', [[(p.x, p.y + 0.003, p.z) for p in onder]], 0.007, RUBBER, 6, root)   # smalle zwarte voetrubber

# =====================================================================================================================
# 6. CONSOLE MET KAJUITINGANG: stuurconsole (stuurboord), dagmaat 0,58 net bakboord van het hart, schuifluik naar voren
# =====================================================================================================================
# De console vult de ruimte tussen de vleugels van z -1,45 (achterkant, drempel) tot het kajuitdak; bovenkant 1,77.
# Twee blokken naast de ingang (open onderkant: eronder zitten de badkamer en de achterkajuit), schuin dashboard.
Y_DASH0, Z_DASH1 = 1.36, -1.15                 # dashboard loopt van 1,36 op de achterkant naar 1,77 bij z -1,15
                                               # (steiler dan v2: stahoogte achter de badkamerdeur, spec 3 'Bathroom')
Z_LUIK1 = Z_DREMPEL + 0.65                     # schuifluik-opening: minstens 0,65 voor de drempel (spec 10)
def y_console(z):                              # hoogte van dashboard / bovenkant console
    return lerp(Y_DASH0, Y_ACHTERDAK, clamp((z - Z_DREMPEL) / (Z_DASH1 - Z_DREMPEL), 0, 1))
ZC = sorted(set([Z_DREMPEL, Z_DASH1, Z_LUIK1, Z_DAK] + stations(Z_DREMPEL, Z_DAK, 14, False)))
def console_strook(naam, x_l, x_r, z0=Z_DREMPEL, achter=True):
    """bovenvlak (dashboard + achterdak) tussen x_l(z) en x_r(z), met de achterkant (z -1,45) van 0,85 tot het dashboard"""
    zs = [z for z in ZC if z0 - 1e-6 <= z]
    rings = [[(x_l(z), y_console(z), z), (x_r(z), y_console(z), z)] for z in zs]
    if achter: rings = [[(x_l(z0), Y_KUIP, z0), (x_r(z0), Y_KUIP, z0)]] + rings
    vs, fs = loft(rings); o = maak(naam, vs, fs, GEL, root, glad=False)
    richt(o, lambda c: (c[0], 1.0, -0.4)); mod_solid(o, 0.03, -1, 0, 0)
    return o
def x_console(z): return min(x_vleugel(z) + 0.01, wc(z) - 0.09)     # binnen de voet van de voorruit
cons = console_strook('stuurconsole', lambda z: -x_console(z), lambda z: X_OPEN0)
console_strook('console-bakboord', lambda z: X_OPEN1, lambda z: x_console(z))
for kant in (-1, 1):            # zijkant van de console boven de vleugel (waar de vleugel lager is dan het dashboard)
    zs = [z for z in ZC if z <= -0.70]
    rings = [[(kant * x_console(z), min(ytw(z), y_console(z)) - 0.04, z), (kant * x_console(z), y_console(z), z)] for z in zs]
    vs, fs = loft(rings); o = maak('console-zijkant', vs, fs, GEL, root, glad=False); o.data.materials[0].use_backface_culling = False
console_strook('achterdak', lambda z: X_OPEN0, lambda z: X_OPEN1, Z_LUIK1, False)
XV = x_vleugel(Z_DREMPEL)
# zijwangen van de ingang (tussen drempel en dashboard/achterdak), houten kozijn in de dagmaat
for x, k in ((X_OPEN0, -1), (X_OPEN1, 1)):
    vs = [(x, Y_KUIP_O, Z_DREMPEL), (x, Y_KUIP_O, Z_TRAPVOET), (x, Y_PLAFOND, Z_TRAPVOET), (x, Y_PLAFOND, Z_LUIK1), (x, Y_ACHTERDAK, Z_LUIK1), (x, Y_ACHTERDAK, Z_DASH1), (x, Y_DASH0, Z_DREMPEL)]
    o = maak('ingang-wang', vs, [(0, 1, 2, 3, 4, 5, 6)], GEL, root, glad=False); o.data.materials[0].use_backface_culling = False
    # houten kozijnlijst vlak op de achterwand van de console (4 cm breed, 5 mm dik), geen uitstekende stijlen
    doos('ingang-kozijn', MAHONIE, min(x, x + k * 0.04), max(x, x + k * 0.04), Y_KUIP + 0.01, Y_DASH0 - 0.01, Z_DREMPEL - 0.005, Z_DREMPEL + 0.002, root, 0.002)
doos('drempel', TEAK, X_OPEN0, X_OPEN1, Y_KUIP - 0.02, Y_KUIP + 0.005, Z_DREMPEL - 0.01, Z_DREMPEL + 0.05, root, 0.005)
# luikgeleiders op het achterdak
for x in (X_OPEN0 - 0.025, X_OPEN1 + 0.025):
    doos('luik-geleider', GEL, x - 0.02, x + 0.02, Y_ACHTERDAK - 0.01, Y_ACHTERDAK + 0.02, Z_DREMPEL + 0.02, Z_DAK - 0.08, root, 0.008)
# dashboardpaneel met meters (textuur) op het schuine vlak van de stuurconsole
def dash_p(x, t): return Vector((x, lerp(Y_DASH0, Y_ACHTERDAK, t), lerp(Z_DREMPEL, Z_DASH1, t)))
# ronde 2: de normaal wees de console in (paneel 4 mm ONDER het oppervlak, onzichtbaar); nu omhoog/achteruit, 15 mm erboven
n_ = Vector((0, (Z_DASH1 - Z_DREMPEL), -(Y_ACHTERDAK - Y_DASH0))).normalized() * 0.015
a, b = dash_p(-XV + 0.05, 0.10) + Vector((0, n_.y, n_.z)), dash_p(X_OPEN0 - 0.05, 0.75) + Vector((0, n_.y, n_.z))
vs = [(a.x, a.y, a.z), (b.x, a.y, a.z), (b.x, b.y, b.z), (a.x, b.y, b.z)]
o = maak('dashboard', vs, [(0, 3, 2, 1)], DASH, root, glad=False)
uv = o.data.uv_layers.new(name='UV')
for li, l in enumerate(o.data.loops): uv.data[li].uv = [(1, 0), (0, 0), (0, 1), (1, 1)][l.vertex_index]
# verhoogde instrumentenkap (stuur-buiten.jpg): opstaande wangen links/rechts en een klep boven het paneel
n1 = n_.normalized()
def dpk(x, t, h): q = dash_p(x, t) + Vector((0, n1.y, n1.z)) * h; return (q.x, q.y, q.z)
for xk in (-XV + 0.035, X_OPEN0 - 0.035):
    vs = [dpk(xk - 0.012, 0.06, 0), dpk(xk + 0.012, 0.06, 0), dpk(xk + 0.012, 0.80, 0), dpk(xk - 0.012, 0.80, 0),
          dpk(xk - 0.012, 0.06, 0.03), dpk(xk + 0.012, 0.06, 0.03), dpk(xk + 0.012, 0.80, 0.07), dpk(xk - 0.012, 0.80, 0.07)]
    o = maak('dashboard-kap', vs, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)], GEL, root, glad=False); recalc(o)
xa_, xb_ = -XV + 0.023, X_OPEN0 - 0.023
vs = [(xa_, *dpk(xa_, 0.80, 0)[1:]), (xb_, *dpk(xb_, 0.80, 0)[1:]), (xb_, *dpk(xb_, 0.80, 0.07)[1:]), (xa_, *dpk(xa_, 0.80, 0.07)[1:]),
      (xa_, *dpk(xa_, 0.73, 0.06)[1:]), (xb_, *dpk(xb_, 0.73, 0.06)[1:]), (xb_, *dpk(xb_, 0.73, 0.075)[1:]), (xa_, *dpk(xa_, 0.73, 0.075)[1:])]
o = maak('dashboard-kap', vs, [(0, 1, 2, 3), (3, 2, 6, 7), (7, 6, 5, 4), (4, 5, 1, 0), (0, 3, 7, 4), (1, 5, 6, 2)], GEL, root, glad=False); recalc(o); mod_bevel(o, 0.008, 2)
# plotter (fishfinder, eigenaren) op het dashboard
doos('plotter', ZWART, -0.80, -0.56, Y_ACHTERDAK, Y_ACHTERDAK + 0.18, -1.10, -1.02, root, 0.012)
doos('plotter-scherm', SCHERM, -0.78, -0.58, Y_ACHTERDAK + 0.02, Y_ACHTERDAK + 0.16, -1.105, -1.10, root)
# gashendel RECHTS van het wiel (stuurboord, buitenboord tegen de zijkant van de console; stuur-buiten.jpg), hendel naar voren
pg = dash_p(0, 0.18); XG = -(x_console(pg.z) - 0.075)
doos('gashendel-kast', ZWART, XG - 0.05, XG + 0.05, pg.y - 0.02, pg.y + 0.09, pg.z - 0.09, pg.z + 0.03, root, 0.02)
cil('gashendel', ZWART, (XG, pg.y + 0.08, pg.z - 0.03), (XG, pg.y + 0.24, pg.z + 0.05), 0.012, 8, root)
cil('gashendel-knop', ZWART, (XG - 0.035, pg.y + 0.24, pg.z + 0.05), (XG + 0.035, pg.y + 0.24, pg.z + 0.05), 0.022, 10, root)
# stuurwiel Ø0,36: node "stuur" (scharnierpunt) gekanteld, kind "stuurwiel" draait om zijn lokale as (spel: lokale Z, naar voren)
TILT = 28 * D2R
stuur = punt('stuur', (X_STUUR, 1.55, -1.42))
stuur.rotation_euler = (TILT, 0, 0)
wiel = bpy.data.objects.new('stuurwiel', None); COL.objects.link(wiel)
vs, fs = [], []
ring = [Vector((0.165 * math.cos(2 * math.pi * i / 40), 0.165 * math.sin(2 * math.pi * i / 40), 0)) for i in range(41)]
buis_vf(ring, 0.016, 8, False, vs, fs)
for i in range(5):
    f = 2 * math.pi * i / 5 + math.pi / 2; buis_vf([Vector((0, 0, 0.03)), Vector((0.15 * math.cos(f), 0.15 * math.sin(f), 0))], 0.007, 6, True, vs, fs)
buis_vf([Vector((0, 0, -0.005)), Vector((0, 0, 0.07))], 0.035, 14, True, vs, fs)      # naaf
wm = bpy.data.meshes.new('stuurwiel'); wm.from_pydata([P(*v) for v in vs], [], fs); wm.materials.append(RUBBER); wm.materials.append(RVS)
for i, p in enumerate(wm.polygons): p.material_index = 0 if i < 40 * 8 else 1; p.use_smooth = True
bpy.data.objects.remove(wiel); wiel = bpy.data.objects.new('stuurwiel', wm); COL.objects.link(wiel); wiel.parent = stuur
cil('stuuras', ZWART, (X_STUUR, 1.55, -1.42), (X_STUUR, 1.55 - math.sin(TILT) * 0.16, -1.42 + math.cos(TILT) * 0.16), 0.03, 12, root)
# schuifluik boven de ingang: schuift naar voren; standaard OPEN (0,65 naar voren geschoven)
lk = leeg('luik-kajuit', (X_TRAP, Y_ACHTERDAK + 0.035, Z_DREMPEL), root)
doos('luik-kajuit-plaat', GEL, X_OPEN0 - 0.04, X_OPEN1 + 0.04, Y_ACHTERDAK + 0.02, Y_ACHTERDAK + 0.05, Z_DREMPEL - 0.015, Z_LUIK1 + 0.02, lk, 0.012)
doos('luik-kajuit-lip', GEL, X_OPEN0 - 0.04, X_OPEN1 + 0.04, Y_ACHTERDAK - 0.03, Y_ACHTERDAK + 0.05, Z_DREMPEL - 0.03, Z_DREMPEL - 0.005, lk, 0.008)
cil('luik-kajuit-greep', RVS, (X_TRAP - 0.10, Y_ACHTERDAK + 0.065, Z_DREMPEL + 0.04), (X_TRAP + 0.10, Y_ACHTERDAK + 0.065, Z_DREMPEL + 0.04), 0.01, 8, lk)
LUIK_OPEN = 0.65
# deur/steekbord van v1: blijft als verborgen onderdeel (spec: mag de dagmaat open niet versmallen)
deur = verberg(leeg('deur-kajuit', (X_OPEN1, Y_KUIP, Z_DREMPEL - 0.02), root))
doos('deur-kajuit-paneel', ACRYL, X_OPEN0 + 0.01, X_OPEN1 - 0.01, Y_KUIP + 0.02, Y_ACHTERDAK - 0.04, Z_DREMPEL - 0.04, Z_DREMPEL - 0.015, deur, 0.006)
cil('deur-kajuit-greep', RVS, (X_OPEN0 + 0.07, 1.20, Z_DREMPEL - 0.05), (X_OPEN0 + 0.07, 1.36, Z_DREMPEL - 0.05), 0.01, 8, deur)

# =====================================================================================================================
# 7. INTERIEUR (alles onder 'binnen'): vloer -0,20, trap 4 x 0,2625, badkamer sb achter, kombuis sb, lange bank bb,
#    U-dinette = V-kooi voor, achterkajuit dwars onder de kuip (spec 3 "Interior", i1/i2 en de interieurfoto's)
# =====================================================================================================================
def kv(f, *a): return f(*a) if callable(f) else f
def banden(V, F, z0, z1, xl, xr, yf, n=1):
    """vlakken tussen x = xl(z) en xr(z) van z0 tot z1 op hoogte yf(x, z); n rijen"""
    zs = [lerp(z0, z1, i / n) for i in range(n + 1)]
    for za, zb in zip(zs, zs[1:]):
        pa = [(kv(xl, za), za), (kv(xr, za), za), (kv(xr, zb), zb), (kv(xl, zb), zb)]
        if pa[1][0] - pa[0][0] < 0.005 and pa[2][0] - pa[3][0] < 0.005: continue
        i = len(V); V.extend([(x, kv(yf, x, z), z) for x, z in pa]); F.append((i, i + 1, i + 2, i + 3))
def x_zijwand(z):                                   # binnenkant van de kajuitwand boven het dek
    return x_vleugel(z) if z < Z_DAK else wc(z) - 0.035
def schot(naam, m, z, kant, x_in, y0, y1, gaten=(), ouder=None, dik=0.018):
    """dwarsschot in het vlak z, van |x| = x_in tot de romp (kant -1 = stuurboord, 1 = bakboord, 0 = beide),
    met rechthoekige gaten [(x0, x1, y0, y1)] in echte x"""
    def xo(y): return min(binnen(y, z, 0.06), (x_zijwand(z) - 0.03) if y > 1.0 else 9)       # ronde 2: ruim binnen de huid (dunne lijnen door de romp)
    ys = sorted(set([y0, y1] + [lerp(y0, y1, i / 10) for i in range(11)] + [g[2] for g in gaten] + [g[3] for g in gaten]))
    ys = [y for y in ys if y0 - 1e-9 <= y <= y1 + 1e-9]
    V, F = [], []
    for k in ((-1, 1) if kant == 0 else (kant,)):
        gk = [(min(abs(g[0]), abs(g[1])), max(abs(g[0]), abs(g[1])), g[2], g[3]) for g in gaten if (g[0] + g[1]) * k > 0]
        for ya, yb in zip(ys, ys[1:]):
            ym = (ya + yb) / 2
            us = sorted(set([x_in] + [g[0] for g in gk if g[0] > x_in] + [g[1] for g in gk if g[1] > x_in]))
            for i, ua in enumerate(us):
                ub = us[i + 1] if i + 1 < len(us) else None
                um = (ua + ub) / 2 if ub is not None else ua + 0.005
                if any(g[0] < um < g[1] and g[2] < ym < g[3] for g in gk): continue
                xb0 = xo(ya) if ub is None else min(ub, xo(ya)); xb1 = xo(yb) if ub is None else min(ub, xo(yb))
                if xb0 <= ua + 0.002 and xb1 <= ua + 0.002: continue
                xb0, xb1 = max(xb0, ua), max(xb1, ua)
                b0 = len(V); V += [(k * ua, ya, z), (k * xb0, ya, z), (k * xb1, yb, z), (k * ua, yb, z)]; F.append((b0, b0 + 1, b0 + 2, b0 + 3))
    o = maak(naam, V, F, m, ouder or BIN, glad=False); o.data.materials[0].use_backface_culling = False
    mod_solid(o, dik, 0, 0, 0)
    return o
def rompkast(naam, m, kant, xin, y0, y1, z0, z1, marge=0.01, dik=None, n=6, rond=0.008, ouder=None):
    """kast/bank waarvan de buitenkant de binnenkant van de romp volgt; xin mag een functie van z zijn"""
    rings = []
    for i in range(n + 1):
        z = lerp(z0, z1, i / n); y0z = max(y0, yk(z) + 0.07); xo0, xo1 = binnen(y0z, z, marge + 0.025), binnen(y1, z, marge + 0.025)
        if y1 > 1.05: xo1 = min(xo1, x_zijwand(z) - 0.005)
        xi = kv(xin, z)
        xa0, xa1 = (xo0 - dik, xo1 - dik) if dik else (min(xi, xo0 - 0.01), min(xi, xo1 - 0.01))
        rings.append([(kant * xa0, y0z, z), (kant * xa1, y1, z), (kant * xo1, y1, z), (kant * xo0, y0z, z)])
    vs, fs = loft(rings, dicht=True, kap0=True, kap1=True); o = maak(naam, vs, fs, m, ouder or BIN, glad=False); recalc(o)
    if rond: mod_bevel(o, rond, 2)
    return o

# ---- vloer (teak-en-holly) -0,20 van de trapvoet tot het V-plateau
Z_V = 1.95                                          # voorkant V-plateau (vloer eindigt waar de romp 0,5 m smal wordt)
zz = stations(Z_TRAPVOET - 0.20, Z_V + 0.02, 12, False)
rings = [[(lerp(-binnen(Y_VLOER - 0.035, z, 0.0), binnen(Y_VLOER - 0.035, z, 0.0), j / 4), Y_VLOER, z) for j in range(5)] for z in zz]
vs, fs = loft(rings)
o = maak('kajuitvloer', vs, fs, [VLOER, MAHONIE, MAHONIE], BIN, glad=False); richt(o, lambda c: (c[0], c[1] - 1, c[2])); mod_solid(o, 0.03, -1, 1, 2)

# ---- kajuittrap: 3 houten treden + drempel = 4 x 0,2625; voet op z -1,05, drempel op z -1,45 (spec 3)
STIJG = (Y_KUIP - Y_VLOER) / 4
def trap_z(y): return lerp(Z_TRAPVOET, Z_DREMPEL, (y - Y_VLOER) / (Y_KUIP - Y_VLOER))
for k in (1, 2, 3):
    y = Y_VLOER + k * STIJG; zt = trap_z(y)
    doos('traptrede', MAHONIE, X_LADDER0 + 0.025, X_LADDER1 - 0.025, y - 0.028, y, zt - 0.075, zt + 0.06, BIN, 0.006)
for x in (X_LADDER0 + 0.012, X_LADDER1 - 0.012):
    vs = []
    for (y, dz) in ((Y_VLOER, 0.0), (Y_KUIP - 0.03, 0.0)):
        zt = trap_z(y); vs += [(x - 0.012, y, zt - 0.06), (x + 0.012, y, zt - 0.06), (x + 0.012, y, zt + 0.07), (x - 0.012, y, zt + 0.07)]
    o = maak('trapboom', vs, [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], MAHONIE, BIN, glad=False); recalc(o)

# ---- achterkajuit: dwarse tweepersoonskooi onder de kuipvloer, matras 0,35 boven de vloer (0,15), vrij 0,52 eronder.
#      Ingang bakboord van de trap vanaf de kajuitvloer: x 0,40..0,95, van de vloer tot de onderkant van de kuipvloer (0,87);
#      de lange bank houdt daarvoor 0,55 m vóór het schot op (spec 3 "Aft cabin entrance", spec 10).
Z_AK0 = -2.60                                       # achterschot (aanname: 1,5 m diep)
Y_MATRAS = 0.15; Y_KOOIBODEM = 0.02
X_BADK = -0.092                                     # binnenwand badkamer in het vlak van het kozijn (dagmaat 0,58 blijft vrij)
Z_BADK0 = -1.85                                     # achterwand badkamer
Z_KOOI1 = trap_z(Y_VLOER + STIJG) - 0.08                 # kooi begint achter de onderste trede (trede 0,0625 < matras 0,15)
Z_KOOIV = -1.075                                    # voorrand van het matras in de ingang (net achter het schot)
for naam, za, zb, xl in (('achterkooi-matras', Z_AK0 + 0.02, Z_BADK0, None), ('achterkooi-matras', Z_BADK0, Z_KOOI1, X_BADK + 0.01), ('achterkooi-matras', Z_KOOI1, Z_KOOIV, X_LADDER1 + 0.01)):
    zz = stations(za, zb, 4, False)
    rings = [[(lerp(-binnen(Y_KOOIBODEM, z, 0.02) if xl is None else xl, binnen(Y_KOOIBODEM, z, 0.02), j / 4), Y_MATRAS, z) for j in range(5)] for z in zz]
    vs, fs = loft(rings)
    o = maak(naam, vs, fs, [BEKL, BEKL, BEKL], BIN, glad=False); richt(o, lambda c: (c[0], c[1] - 1, c[2])); mod_solid(o, Y_MATRAS - Y_KOOIBODEM, -1, 0, 0); mod_bevel(o, 0.02, 2)
# voorkant kooibodem onder de onderste trede (met 230 V-contactdozen) en in de ingang bakboord van de trap
doos('achterkooi-front', MAHONIE, X_BADK, X_LADDER1, Y_VLOER, Y_KOOIBODEM + 0.02, Z_KOOI1 - 0.02, Z_KOOI1, BIN, 0.004)
doos('achterkooi-front', MAHONIE, X_LADDER1 - 0.02, X_LADDER1, Y_VLOER, Y_KOOIBODEM + 0.02, Z_KOOI1, Z_KOOIV, BIN, 0.004)
doos('achterkooi-front', MAHONIE, X_LADDER1, binnen(Y_KOOIBODEM, Z_KOOIV, 0.01), Y_VLOER, Y_KOOIBODEM + 0.02, Z_KOOIV - 0.02, Z_KOOIV, BIN, 0.004)
for x in (X_TRAP - 0.07, X_TRAP + 0.07): doos('stopcontact', VWIT, x - 0.035, x + 0.035, -0.12, -0.05, Z_KOOI1, Z_KOOI1 + 0.012, BIN, 0.004)
schot('achterkajuit-schot', MAHONIE, Z_AK0, 0, 0.0, Y_VLOER - 0.15, Y_KUIP_O)
# plafond (voering onder de kuipvloer, 0,67) boven achterkajuit en badkamer
V, F = [], []
banden(V, F, Z_AK0, Z_DREMPEL, lambda z: -binnen(Y_KUIP_O, z, 0.0), lambda z: binnen(Y_KUIP_O, z, 0.0), Y_KUIP_O, 6)
o = maak('kuip-voering', V, F, HEMEL, BIN, glad=False); richt(o, lambda c: (c[0], c[1] + 1, c[2]))
# dwarsschot achterkajuit/salon (bakboord van de trap, vlak van de trapvoet): opening x +0,40..+0,95 van de vloer tot 0,67;
# boven 0,67 begint het schot pas bij de wang van de kajuitingang (x 0,49), zodat de trap 0,58 vrij blijft
X_AKO0, X_AKO1 = X_LADDER1, 0.95
schot('schot-achter', MAHONIE, Z_TRAPVOET - 0.01, 1, X_LADDER1, Y_VLOER, Y_PLAFOND, [(X_AKO0, X_AKO1, Y_VLOER - 0.01, Y_KUIP_O), (X_AKO0, X_OPEN1, Y_KUIP_O - 0.01, Y_PLAFOND + 0.01)])
# schuifdeur achterkajuit (marigo: "za rozsuwanymi drzwiami"; vorm aanname): drie telescopische bladen boven het kooifront,
# standaard OPEN (opgeschoven naar bakboord achter het schot). Node 'deur-achterkajuit' = rustpunt; de bladen schuiven in +x.
ad = leeg('deur-achterkajuit', (X_AKO1, Y_MATRAS, Z_TRAPVOET - 0.03), BIN)
BLAD = (X_AKO1 - X_AKO0) / 3 + 0.01
for i in range(3):
    z_ = Z_TRAPVOET - 0.035 - i * 0.013
    doos('deur-achterkajuit-blad', MAHONIE, X_AKO1 - 0.005, X_AKO1 - 0.005 + BLAD, Y_MATRAS + 0.02, Y_KUIP_O - 0.01, z_ - 0.006, z_ + 0.006, ad, 0.003)
cil('deur-achterkajuit-greep', RVS, (X_AKO1 + 0.02, 0.35, Z_TRAPVOET - 0.025), (X_AKO1 + 0.02, 0.50, Z_TRAPVOET - 0.025), 0.008, 8, ad)
# 12 V-paneel en radio op het schot naast de ingang (i1)
doos('paneel-12v', MAHONIE, 0.97, 1.13, 0.72, 1.00, Z_TRAPVOET - 0.01, Z_TRAPVOET + 0.01, BIN, 0.004)
doos('paneel-12v-scherm', SCHERM, 0.99, 1.11, 0.80, 0.94, Z_TRAPVOET + 0.01, Z_TRAPVOET + 0.016, BIN)

# ---- badkamer (stuurboord achter, onder de stuurconsole): deur 0,53 x 1,77 naar voren in het vlak van de trapvoet.
#      Rechtop staan kan alleen in het voorste deel onder het (steile) dashboard; wc achter onder de kuipvloer (zittend).
Y_BADV = Y_VLOER + 0.03                             # drempel 0,03
DEUR_X0, DEUR_X1 = X_BADK - 0.53, X_BADK            # i1: knop aan de buitenboordzijde -> scharnier binnenboord (naast de trap)
schot('badkamer-voorwand', MAHONIE, Z_TRAPVOET, -1, -X_BADK, Y_VLOER, Y_PLAFOND, [(DEUR_X0, DEUR_X1, Y_VLOER - 0.01, Y_VLOER + 1.77)])
V, F = [], []                                       # binnenwand naast de trap: bovenkant volgt de onderkant van het dashboard
zs = [lerp(Z_DREMPEL, Z_TRAPVOET, i / 8) for i in range(9)]
for za, zb in zip(zs, zs[1:]):
    ya, yb = min(Y_PLAFOND, y_console(za) - 0.035), min(Y_PLAFOND, y_console(zb) - 0.035)
    k = len(V); V += [(X_BADK - 0.011, Y_VLOER, za), (X_BADK - 0.011, Y_VLOER, zb), (X_BADK - 0.011, yb, zb), (X_BADK - 0.011, ya, za)]; F.append((k, k + 1, k + 2, k + 3))
o = maak('badkamer-binnenwand', V, F, MAHONIE, BIN, glad=False); mod_solid(o, 0.018, 0, 0, 0)
wand('badkamer-binnenwand', MAHONIE, BIN, 'x', X_BADK - 0.011, Z_BADK0, Z_DREMPEL, Y_VLOER, Y_KUIP_O)
schot('badkamer-achterwand', VWIT, Z_BADK0, -1, -X_BADK, Y_VLOER, Y_KUIP_O)
V, F = [], []
banden(V, F, Z_BADK0, Z_TRAPVOET + 0.025, lambda z: -binnen(Y_BADV - 0.035, z, 0.0), X_BADK, Y_BADV, 3)   # met drempel in de deuropening
o = maak('badkamer-vloer', V, F, VWIT, BIN, glad=False); richt(o, lambda c: (c[0], c[1] - 1, c[2])); mod_solid(o, 0.03, -1, 0, 0)
# toilet (pomp-wc) binnenboord achter onder de kuipvloer (zittend), wastafel buitenboord voor onder de console (staand)
XT, ZT = -0.30, -1.62
cil('toilet', PORSELEIN, (XT, Y_BADV, ZT), (XT, Y_BADV + 0.36, ZT), 0.14, 16, BIN, r2=0.17)
cil('toilet-bril', VWIT, (XT, Y_BADV + 0.36, ZT), (XT, Y_BADV + 0.39, ZT), 0.17, 16, BIN)
cil('toilet-pomp', ZWART, (XT + 0.17, Y_BADV + 0.25, ZT + 0.05), (XT + 0.17, Y_BADV + 0.45, ZT + 0.05), 0.02, 8, BIN)
doos('wastafel', PORSELEIN, -0.86, -0.62, Y_VLOER + 0.78, Y_VLOER + 0.84, -1.32, -1.10, BIN, 0.02)
cil('kraan', RVS, (-0.80, Y_VLOER + 0.84, -1.21), (-0.76, Y_VLOER + 0.98, -1.21), 0.01, 8, BIN)
cil('douchekop', RVS, (-0.72, 1.45, -1.30), (-0.66, 1.42, -1.30), 0.03, 10, BIN)
# ronde 2: de deur staat standaard DICHT (review: 90 graden open naar voren stond het blad in het gangpad voor de kombuis;
# naar binnen draaien kan niet: achter z -1,28 zit de onderkant van het dashboard lager dan de deur en achter -1,45 de
# kuipvoering op 0,67). Het spel draait 'deur-badkamer' open (lokale y, tot 90 graden naar voren) als iemand de badkamer in gaat.
bd = leeg('deur-badkamer', (DEUR_X1, Y_BADV, Z_TRAPVOET), BIN)       # scharnier binnenboord (knop buitenboord, i1)
doos('deur-badkamer-paneel', MAHONIE, DEUR_X0 + 0.005, DEUR_X1 - 0.005, Y_VLOER + 0.01, Y_VLOER + 1.77, Z_TRAPVOET + 0.010, Z_TRAPVOET + 0.030, bd, 0.006)
cil('deur-badkamer-knop', RVS, (DEUR_X0 + 0.07, Y_VLOER + 0.95, Z_TRAPVOET + 0.030), (DEUR_X0 + 0.07, Y_VLOER + 0.95, Z_TRAPVOET + 0.058), 0.018, 10, bd)
DEUR_OPEN = 0.0

# ---- kombuis (stuurboord, z -0,95..+0,40): kast, zwart werkblad 0,83 boven de vloer, spoelbak, 2-pits kookplaat,
#      koelkast laag aan het achtereind, tv aan een arm, kastjes erboven
Z_KOMB0, Z_KOMB1 = -0.95, 0.40
X_KOMB = -0.60                                      # front (ronde 2): in i1 loopt de voorkant van het werkblad in perspectief
                                                    # (lijn (85,520)-(355,420) naar het verdwijnpunt) uit op x 355 px in het deurvlak
                                                    # = de buitenboordrand van de badkamerdeur (0,81 m van het hart van de trap bij
                                                    # 240 px/m) -> -0,61; de koelkast staat naast de deur, niet ervoor. Gangpad 0,90.
Y_WERK = Y_VLOER + 0.83
rompkast('kombuis', MAHONIE, -1, -X_KOMB, Y_VLOER, Y_WERK - 0.03, Z_KOMB0, Z_KOMB1, 0.0)
rompkast('werkblad', GRANIET, -1, -X_KOMB + 0.02, Y_WERK - 0.03, Y_WERK, Z_KOMB0 - 0.01, Z_KOMB1 + 0.02, -0.02, rond=0.006)
o = cil('spoelbak', mat('rvs-spoelbak', srgb('#D9DCDF'), 0.25, 0.6, dubbel=True), (-0.86, Y_WERK + 0.005, -0.05), (-0.86, Y_WERK - 0.13, -0.05), 0.16, 20, BIN, r2=0.14, kap=False)
cil('spoelbak-bodem', RVS, (-0.86, Y_WERK - 0.135, -0.05), (-0.86, Y_WERK - 0.125, -0.05), 0.14, 20, BIN)
cil('kraan', RVS, (-1.06, Y_WERK, -0.05), (-1.03, Y_WERK + 0.22, -0.05), 0.012, 8, BIN)
for z in (0.17, 0.32): cil('brander', ZWART, (-0.86, Y_WERK, z), (-0.86, Y_WERK + 0.015, z), 0.07, 14, BIN)
# koelkast (i1: grijze voorlader laag aan het achtereind, zwart rooster bovenaan), deur 1,5 cm vóór het kastfront
KZ0, KZ1 = Z_KOMB0 + 0.04, Z_KOMB0 + 0.46
doos('koelkast', KOELKAST, X_KOMB - 0.004, X_KOMB + 0.012, Y_VLOER + 0.05, Y_VLOER + 0.60, KZ0, KZ1, BIN, 0.004)
doos('koelkast-rooster', ZWART, X_KOMB + 0.010, X_KOMB + 0.015, Y_VLOER + 0.50, Y_VLOER + 0.57, KZ0 + 0.03, KZ1 - 0.03, BIN)
for k_ in range(5): doos('koelkast-rooster', KOELKAST, X_KOMB + 0.013, X_KOMB + 0.016, Y_VLOER + 0.51 + k_ * 0.013, Y_VLOER + 0.516 + k_ * 0.013, KZ0 + 0.035, KZ1 - 0.035, BIN)
doos('koelkast-greep', ZWART, X_KOMB + 0.010, X_KOMB + 0.016, Y_VLOER + 0.15, Y_VLOER + 0.45, KZ1 - 0.05, KZ1 - 0.03, BIN)
for (za, zb) in ((-0.42, -0.02), (0.02, 0.38)):
    for (ya, yb) in ((Y_VLOER + 0.06, Y_VLOER + 0.40), (Y_VLOER + 0.44, Y_WERK - 0.06)):
        doos('kombuislade', MAHONIE, X_KOMB - 0.004, X_KOMB + 0.008, ya, yb, za, zb, BIN, 0.004)
cil('kombuis-stijl', MAHONIE, (X_KOMB - 0.02, Y_VLOER, Z_KOMB1), (X_KOMB - 0.02, Y_WERK + 0.02, Z_KOMB1), 0.04, 12, BIN)
# tv (i1: linksboven boven het achtereind van de kombuis, voor het raam, naast de badkamerdeur) aan een arm van de
# stuurboordwand; kijkt schuin naar de salon (45 graden naar bakboord-voor)
TVC = (-0.78, 1.40, -0.70)                   # ronde 2: 0,10 naar voren, uit de schouderruimte van de badkamerdeur
for naam, m, x0, x1, y0, y1, z0, z1 in (('tv', ZWART, -0.20, 0.20, -0.125, 0.125, -0.015, 0.015), ('tv-scherm', SCHERM, -0.19, 0.19, -0.115, 0.115, 0.015, 0.018)):
    o = doos(naam, m, TVC[0] + x0, TVC[0] + x1, TVC[1] + y0, TVC[1] + y1, TVC[2] + z0, TVC[2] + z1, BIN, 0.006 if naam == 'tv' else 0.0)
    draai_y(o, 45 * D2R, TVC)
xw = -(x_zijwand(-0.76) - 0.01)
cil('tv-arm', ZWART, (xw, TVC[1], -0.76), (TVC[0] - 0.02, TVC[1], TVC[2] - 0.03), 0.014, 8, BIN)
doos('tv-arm-voet', ZWART, xw - 0.01, xw + 0.01, TVC[1] - 0.05, TVC[1] + 0.05, -0.80, -0.72, BIN, 0.003)

# ---- lange bank bakboord (= eenpersoonskooi), zitting 0,45 boven de vloer (0,25), van z -0,50 tot de dinette (2,45 m)
X_BANK = 0.30
Y_ZIT_BIN = Y_VLOER + 0.45
Z_ZIT0 = -0.50                                      # bank houdt 0,55 vóór het schot op: vloer voor de ingang van de achterkajuit
def x_bank_bb(z): return min(X_BANK, binnen(Y_VLOER, z, 0.02))
def x_bank_sb(z): return min(0.40, binnen(Y_VLOER, z, 0.02))
rompkast('zitbank', MAHONIE, 1, x_bank_bb, Y_VLOER, Y_ZIT_BIN - 0.12, Z_ZIT0, Z_V, 0.0, n=10)
rompkast('zitbank-kussen', BEKL, 1, lambda z: x_bank_bb(z) - 0.01, Y_ZIT_BIN - 0.12, Y_ZIT_BIN, Z_ZIT0, Z_V, 0.0, n=10, rond=0.03)
rompkast('rugkussen', BEKL, 1, 0, Y_ZIT_BIN + 0.02, 0.78, Z_ZIT0 + 0.02, Z_V - 0.05, 0.0, dik=0.11, n=10, rond=0.035)
# stuurboord V-zitting (na de kombuisstijl tot het V-plateau)
rompkast('zitbank', MAHONIE, -1, x_bank_sb, Y_VLOER, Y_ZIT_BIN - 0.12, Z_KOMB1 + 0.04, Z_V, 0.0, n=6)
rompkast('zitbank-kussen', BEKL, -1, lambda z: x_bank_sb(z) - 0.01, Y_ZIT_BIN - 0.12, Y_ZIT_BIN, Z_KOMB1 + 0.04, Z_V, 0.0, n=6, rond=0.03)
rompkast('rugkussen', BEKL, -1, 0, Y_ZIT_BIN + 0.02, 0.78, Z_KOMB1 + 0.06, Z_V - 0.05, 0.0, dik=0.11, n=6, rond=0.035)
# V-plateau (U-dinette voor; met de tafel omlaag en een vulkussen één V-tweepersoonskooi)
Z_VEIND = 3.25
for kant in (-1, 1): rompkast('vkooi-plaat', MAHONIE, kant, 0.0, Y_VLOER, Y_ZIT_BIN - 0.12, Z_V, Z_VEIND, 0.0, n=6, rond=0)
zz = stations(Z_V, Z_VEIND, 8, False)
rings = [[(lerp(-binnen(Y_ZIT_BIN - 0.12, z, 0.02), binnen(Y_ZIT_BIN - 0.12, z, 0.02), j / 4), Y_ZIT_BIN, z) for j in range(5)] for z in zz]
vs, fs = loft(rings)
o = maak('vkooi-matras', vs, fs, [BEKL, BEKL, BEKL], BIN, glad=False); richt(o, lambda c: (c[0], c[1] - 1, c[2])); mod_solid(o, 0.12, -1, 0, 0); mod_bevel(o, 0.02, 2)
# dinettetafel op het hart (kan zakken tot de zittinghoogte); maat aanname
TS_Z0, TS_Z1, TS_X = 1.40, Z_V, 0.30
ts = leeg('tafel-salon', (0, Y_VLOER, (TS_Z0 + TS_Z1) / 2), BIN)
cil('salontafel-poot', RVS, (0, Y_VLOER, (TS_Z0 + TS_Z1) / 2), (0, Y_VLOER + 0.69, (TS_Z0 + TS_Z1) / 2), 0.03, 12, ts)
doos('salontafel', MAHONIE, -TS_X, TS_X, Y_VLOER + 0.69, Y_VLOER + 0.72, TS_Z0, TS_Z1, ts, 0.012)
# kastjes onder de ramen (boven bank en kombuis) en voor boven het V-plateau
for kant, za, zb in ((1, Z_ZIT0 + 0.02, 0.15), (1, 0.15, Z_V - 0.25), (-1, Z_KOMB0, Z_KOMB1)):
    rompkast('kastje', MAHONIE, kant, 0.78, 0.84, 1.10, za, zb, 0.0, n=4, rond=0.008)
    zm = (za + zb) / 2; xf = kant * 0.775
    doos('kastje-deur', MAHONIE, min(xf, xf - kant * 0.012), max(xf, xf - kant * 0.012), 0.87, 1.07, za + 0.06, zb - 0.06, BIN, 0.004)
    cil('kastje-knop', RVS, (xf - kant * 0.010, 1.03, zm), (xf - kant * 0.028, 1.03, zm), 0.016, 10, BIN)
doos('kastje-voor', MAHONIE, -0.40, 0.40, 0.80, 1.04, 2.70, 2.95, BIN, 0.01)

# ---- plafond (witte voering) op 1,70 = 1,90 stahoogte; sleuf voor het schuifluik en gat voor het dakluik
def y_plafond(x, z): return min(Y_PLAFOND, ytop(z) - 0.10)
Z_PL1 = 2.40
V, F = [], []
xs_l = lambda z: -x_zijwand(z); xs_r = lambda z: x_zijwand(z)
banden(V, F, Z_DASH1, Z_LUIK1, xs_l, X_OPEN0, y_plafond, 2)        # achter Z_DASH1 is de onderkant van het dashboard het plafond
banden(V, F, Z_DASH1, Z_LUIK1, X_OPEN1, xs_r, y_plafond, 2)
banden(V, F, Z_LUIK1, LV_Z0, xs_l, xs_r, y_plafond, 8)
banden(V, F, LV_Z0, LV_Z1, xs_l, LV_X0, y_plafond, 2)
banden(V, F, LV_Z0, LV_Z1, LV_X1, xs_r, y_plafond, 2)
banden(V, F, LV_Z1, Z_PL1, xs_l, xs_r, y_plafond, 2)
o = maak('plafond', V, F, HEMEL, BIN, glad=False); richt(o, lambda c: (c[0], c[1] + 1, c[2]))
# koker van het dakluik tussen plafond en dak
for (xa, xb, za, zb) in ((LV_X0, LV_X1, LV_Z0, LV_Z0), (LV_X0, LV_X1, LV_Z1, LV_Z1), (LV_X0, LV_X0, LV_Z0, LV_Z1), (LV_X1, LV_X1, LV_Z0, LV_Z1)):
    vs = [(xa, y_plafond(xa, za), za), (xb, y_plafond(xb, zb), zb), (xb, ytop(zb) + 0.03, zb), (xa, ytop(za) + 0.03, za)]
    o = maak('dakluik-koker', vs, [(0, 1, 2, 3)], HEMEL, BIN, glad=False); o.data.materials[0].use_backface_culling = False
for z in (0.5, 1.4):
    for x in (-0.45, 0.45): cil('plafondlamp', RVS, (x, Y_PLAFOND - 0.012, z), (x, Y_PLAFOND + 0.002, z), 0.04, 12, BIN)
cil('plafondlamp', RVS, (0, Y_PLAFOND - 0.012, -0.55), (0, Y_PLAFOND + 0.002, -0.55), 0.04, 12, BIN)
# =====================================================================================================================
# 8. RELING, BOLDERS, ANKER, LICHTEN, PATRIJSPOORTEN, KENTEKEN
# =====================================================================================================================
def reling_h(z): return 0.57 * smooth(1.05, 1.75, z)          # preekstoel 0,57 boven het dek (P1)
XR = 0.035                                                     # reling op de buitenrand van het zijdek
def reling_pad(kant):
    pts = []
    for z in stations(1.05, 3.55, 16, False):
        pts.append(Vector((kant * (hbg(z) - XR), yg(z) + 0.02 + reling_h(z), z)))
    return pts
pb = reling_pad(1); ps = reling_pad(-1)
yv = yg(Z_ST) + 0.57
voor = [Vector((0.30, yv, 3.92)), Vector((0.12, yv, 4.05)), Vector((0, yv, 4.07)), Vector((-0.12, yv, 4.05)), Vector((-0.30, yv, 3.92))]
reling = glad_pad([*pb, *voor[:2], voor[2], *voor[3:], *ps[::-1]], 3)
paden = [reling]
for kant, pr in ((1, pb), (-1, ps)):
    for z in (1.85, 2.45, 3.05):
        x = kant * (hbg(z) - XR); paden.append([(x, yg(z) + 0.0, z), (x, yg(z) + 0.02 + reling_h(z), z)])
    # middenrelinkje
    paden.append(glad_pad([(kant * (hbg(z) - XR), yg(z) + 0.02 + reling_h(z) * 0.5, z) for z in (1.55, 2.0, 2.6, 3.2, 3.55)] + [(kant * 0.22, yv - 0.28, 3.95)], 3))
for x in (0.22, -0.22): paden.append([(x, yg(3.62) + 0.01, 3.62), (x, yv, 3.97)])
buizen('reling', paden, 0.0125, RVS, 8, root)
for kant in (-1, 1):
    for z in (1.85, 2.45, 3.05): cil('relingvoet', RVS, (kant * (hbg(z) - XR), yg(z) - 0.01, z), (kant * (hbg(z) - XR), yg(z) + 0.02, z), 0.025, 10, root)
# ankerrol en boegbeslag
doos('boegbeslag', RVS, -0.06, 0.06, yg(Z_ST) - 0.01, yg(Z_ST) + 0.03, 3.45, 4.25, root, 0.008)     # tot +4,25 (spec 3)
cil('ankerrol', ZWART, (-0.04, 1.11, 4.05), (0.04, 1.11, 4.05), 0.04, 14, root)
doos('anker', RVS, -0.05, 0.05, 0.92, 1.10, 4.08, 4.14, root, 0.01)
# bolders (kikkers)
def bolder(naam, x, y, z, rot=0.0, pos=None):
    e = punt(naam, pos or (x, y, z))
    vs, fs = [], []
    buis_vf(glad_pad([(-0.10, 0.025, 0), (-0.06, 0.045, 0), (0.06, 0.045, 0), (0.10, 0.025, 0)], 3), 0.014, 8, True, vs, fs)
    for xx in (-0.03, 0.03): buis_vf([(xx, 0.0, 0), (xx, 0.045, 0)], 0.016, 8, True, vs, fs)
    c, s = math.cos(rot), math.sin(rot)
    vs = [Vector((v.x * c + v.z * s + x, v.y + y, -v.x * s + v.z * c + z)) for v in vs]
    o = maak(naam + '-mesh', vs, fs, RVS, root); recalc(o)
bolder('bolder-voor', 0, voordek_y(0, 3.45), 3.45, math.pi / 2, (0, 1.08, 3.45))
for kant, nm in ((1, 'links'), (-1, 'rechts')):
    # springbolders op de dekrand (gangboord) bij z +0,40, binnen het berghout: x +-1,18 (spec); y = dekrand 1,12
    zb = 0.40; xb = kant * 1.18
    bolder('bolder-midden-' + nm, xb, yg(zb) + 0.002, zb, math.pi / 2, (xb, yg(zb) + 0.002, zb))
    # achter: op de ronde rand van het kuipboord bij z -3,20, langs de rand gericht (de rand ligt daar door de ronde U van
    # het hek op x +-(hbg - 0,05), niet meer op de v2-maat 1,05)
    zb = -3.20; xb = kant * (hbg(zb) - 0.05); e_ = 0.01
    tx, tz = kant * (hbg(zb + e_) - hbg(zb - e_)), 2 * e_
    bolder('bolder-achter-' + nm, xb, Y_RAND - 0.005, zb, math.atan2(-tz, tx), (xb, Y_RAND + 0.02, zb))
# navigatielichten op de vleugels (groen = stuurboord, rood = bakboord)
for kant, m in ((-1, GROEN), (1, ROOD)):
    z = -0.70; x = kant * (wc(z) - 0.02 + 0.01)
    doos('navlicht', m, min(x, x + kant * 0.02), max(x, x + kant * 0.02), 1.52, 1.58, z - 0.04, z + 0.04, root, 0.006)
# handgreep en tankdop op de vleugel (zoals op de foto)
for kant in (-1, 1):
    z = -0.35; x = kant * (wc(z) - 0.01)
    buizen('greep-vleugel', [glad_pad([(x, 1.60, z - 0.12), (x + kant * 0.03, 1.61, z - 0.09), (x + kant * 0.03, 1.61, z + 0.09), (x, 1.60, z + 0.12)], 3)], 0.01, RVS, 6, root)
# patrijspoorten (ovaal, achterkajuit) en ronde ventilatierooster
def ovaal(naam, kant, z, y, a, b, m, rand=None):
    n = 20; vs = []
    for i in range(n):
        f = 2 * math.pi * i / n; zz_ = z + a * math.cos(f); yy = y + b * math.sin(f); vs.append((kant * (rx(yy, zz_) + 0.003), yy, zz_))
    c = (kant * (rx(y, z) + 0.004), y, z); vs.append(c)
    fs = [(i, (i + 1) % n, n) for i in range(n)]
    o = maak(naam, vs, fs, m, root); richt(o, lambda c_: (0, c_[1], c_[2]))
    if rand:
        pad = [Vector(v) for v in vs[:n]] + [Vector(vs[0])]
        buizen(naam + '-rand', [pad], 0.012, rand, 6, root)
for kant in (-1, 1):
    ovaal('patrijspoort', kant, -1.42, 0.68, 0.155, 0.10, ZWARTGLAS, RVS)     # 0,31 x 0,20 (P1)
    ovaal('ventilatie', kant, -2.25, 0.74, 0.035, 0.035, RVS)
# kenteken AC F39010 op beide zijden achter (zwart, hoogte 0,10 m)
def kenteken(kant):
    zc, yc, L, H = -2.65, 0.72, 0.65, 0.111   # P2: registratie x 265-345, y ~1040 (0,18 onder het berghout)   # letterhoogte 0,12 m (tekst beslaat 0,675 van de hoogte)
    nz, ny = 12, 2; vs = []; uvs = []
    for j in range(ny + 1):
        for i in range(nz + 1):
            u = i / nz; v = j / ny; z = zc - kant * (u - 0.5) * L
            y = yc + (v - 0.5) * H * 1.6
            vs.append((kant * (rx(y, z) + 0.005), y, z)); uvs.append((u, v))
    fs = [(j * (nz + 1) + i, j * (nz + 1) + i + 1, (j + 1) * (nz + 1) + i + 1, (j + 1) * (nz + 1) + i) for j in range(ny) for i in range(nz)]
    o = maak('kenteken', vs, fs, KENT, root); richt(o, lambda c: (0, c[1], c[2]))
    uv = o.data.uv_layers.new(name='UV')
    for li, l in enumerate(o.data.loops): uv.data[li].uv = uvs[l.vertex_index]
for kant in (-1, 1): kenteken(kant)

# =====================================================================================================================
# 9. BIMINI (crème, 2 bogen), ANTENNEMAST, REDDINGSBOEI, FENDERS
# =====================================================================================================================
# voeten op de buitenkant van de romprand bij z -2,05 (P2: de bogen komen op de rand bij de stuurstoelen samen); de buizen
# lopen eerst bijna verticaal buiten de rand omhoog, zodat rand, zijdek en instapopeningen vrij blijven
Z_BV = -2.05; XBV = hbg(Z_BV) + 0.015; YBV = yg(Z_BV) - 0.04
bim = leeg('bimini', (0, YBV, Z_BV), root)
def boog(z_top, x_top=0.98, y_top=2.70):
    links = [(XBV, YBV, Z_BV), (XBV - 0.005, YBV + 0.60, lerp(Z_BV, z_top, 0.15)), (XBV - 0.02, YBV + 1.15, lerp(Z_BV, z_top, 0.50)), (x_top - 0.06, y_top + 0.03, z_top)]
    top = [(lerp(x_top - 0.15, -(x_top - 0.15), i / 8), y_top + 0.07 * math.sin(math.pi * i / 8) + 0.04, z_top) for i in range(9)]
    rechts = [(-x, y, z) for x, y, z in links[::-1]]
    return glad_pad(links + top + rechts, 3)
B_VOOR, B_ACHTER = -1.25, -3.18
bimini_frame = buizen('bimini-frame', [boog(B_VOOR), boog(B_ACHTER)], 0.013, RVS, 8, bim)
for kant in (-1, 1):
    cil('bimini-voet', RVS, (kant * (XBV - 0.02), YBV, Z_BV), (kant * (XBV + 0.012), YBV, Z_BV), 0.022, 10, bim)
# steunstangen van de bimini naar de voorruit en naar de romprand achter
steun = []
for kant in (-1, 1):
    steun.append([(kant * 0.95, 2.73, B_VOOR + 0.02), (kant * (wc(-1.0) - 0.08), ruit_boven(Vector((0, 0, -1.0))) + 0.01, -1.0)])
    steun.append([(kant * 0.95, 2.73, B_ACHTER - 0.02), (kant * (hbg(-3.05) + 0.012), yg(-3.05) - 0.04, -3.05)])
buizen('bimini-steun', steun, 0.009, RVS, 6, bim)
# doek: tussen de bogen, licht doorhangend, met een valletje aan de zijkanten
NU, NV = 12, 10
rings = []
for i in range(NV + 1):
    t = i / NV; z = lerp(B_ACHTER - 0.06, B_VOOR + 0.06, t)
    row = []
    for j in range(NU + 1):
        s = lerp(-1, 1, j / NU); x = s * 0.93
        y = 2.757 + 0.075 * math.cos(math.pi / 2 * s) - 0.03 * math.sin(math.pi * t) * (1 - s * s * 0.6)   # tonvorm, licht doorhangend
        row.append((x, y, z))
    rows = [(row[0][0] * 0.99, row[0][1] - 0.05, z)] + row + [(row[-1][0] * 0.99, row[-1][1] - 0.05, z)]
    rings.append(rows)
vs, fs = loft(rings)
canvas = maak('bimini-doek', vs, fs, CANVAS, bim); richt(canvas, lambda c: (0, c[1] - 1, c[2])); mod_solid(canvas, 0.012, -1, 0, 0)
# valletjes met geschulpte onderrand aan voor- en achterkant
for zr, rij in ((B_VOOR + 0.06, rings[-1]), (B_ACHTER - 0.06, rings[0])):
    top = [Vector(p) for p in rij[1:-1]]; top = glad_pad(top, 3); n_ = len(top)
    onder_ = []
    for i, p in enumerate(top):
        u = i / (n_ - 1); sch = 0.5 - 0.5 * math.cos(2 * math.pi * u * 7)          # 7 schulpen
        onder_.append(Vector((p.x, p.y - 0.05 - 0.035 * sch, p.z)))
    vs, fs = loft([[tuple(p) for p in top], [tuple(p) for p in onder_]])
    o = maak('bimini-val', vs, fs, CANVAS, bim)
# antennemast (klapt naar achteren), op de stuurboordvleugel
am = leeg('antennemast', (-0.92, 1.80, -0.18), root)
AL = (2.75 - 0.05 - 1.80) / math.cos(20 * D2R)                 # top 2,75 (P2) incl. toplicht
MT = (-0.92, 1.80 + AL * math.cos(20 * D2R), -0.18 - AL * math.sin(20 * D2R))
cil('antennemast-paal', BOEIWIT, (-0.92, 1.80, -0.18), MT, 0.018, 10, am, r2=0.012)
cil('antennemast-voet', RVS, (-0.92, 1.78, -0.18), (-0.92, 1.86, -0.18), 0.03, 10, am)
cil('toplicht', LAMPWIT, MT, (MT[0], MT[1] + 0.05, MT[2] - 0.018), 0.025, 10, am)
doos('antennemast-houder', GEL, -0.97, -0.86, 1.76, 1.82, -0.26, -0.10, root, 0.01)
# reddingsboei aan de preekstoel
rb = leeg('reddingsboei', (0, 1.55, 3.95), root)
vs, fs = [], []
ring = [Vector((0.215 * math.cos(2 * math.pi * i / 32), 0.215 * math.sin(2 * math.pi * i / 32), 0)) for i in range(33)]
buis_vf(ring, 0.05, 12, False, vs, fs)
ca, sa = math.cos(35 * D2R), math.sin(35 * D2R)
me = bpy.data.meshes.new('reddingsboei-ring'); me.from_pydata([P(v.x * ca + v.z * sa, v.y + 1.55, -v.x * sa + v.z * ca + 3.95) for v in vs], [], fs)
me.materials.append(ORANJE); me.materials.append(BOEIWIT)
for i, p in enumerate(me.polygons): p.use_smooth = True; p.material_index = 1 if (i // 12) % 8 in (0,) else 0
o = bpy.data.objects.new('reddingsboei-ring', me); COL.objects.link(o); o.parent = rb; o.matrix_parent_inverse = rb.matrix_world.inverted()
# fenders: 3 per zijde, navy, aan een lijntje naar de dekrand. Eigen groep 'fenders' met een mesh per kant; standaard
# verborgen (P2: aan de steiger hangen er geen fenders aan stuurboord), het spel toont ze per kant
fen_groep = verberg(leeg('fenders', (0, 0, 0), root))
for kant, nm in ((-1, 'stuurboord'), (1, 'bakboord')):
    fvs, ffs, lijnen = [], [], []
    for z in (1.5, -0.3, -2.4):
        x = kant * (rx(0.55, z) + 0.11); n = 14
        prof = [(0.0, -0.30), (0.05, -0.29), (0.085, -0.25), (0.10, -0.18), (0.10, 0.18), (0.085, 0.25), (0.05, 0.29), (0.0, 0.30)]
        base = len(fvs)
        for r, h in prof:
            for k in range(n): f = 2 * math.pi * k / n; fvs.append(Vector((x + r * math.cos(f), 0.55 + h, z + r * math.sin(f))))
        for a_ in range(len(prof) - 1):
            for k in range(n): ffs.append((base + a_ * n + k, base + a_ * n + (k + 1) % n, base + (a_ + 1) * n + (k + 1) % n, base + (a_ + 1) * n + k))
        top_y = yg(z) + 0.02
        lijnen.append([(x, 0.85, z), (x, top_y + 0.02, z), (kant * (hbg(z) - 0.05), top_y + 0.03, z)])
    nf = len(ffs)
    for l in lijnen: buis_vf(l, 0.006, 5, True, fvs, ffs)
    fen = maak('fenders-' + nm, fvs, ffs, [FENDER, TOUW], fen_groep, fmat=[0] * nf + [1] * (len(ffs) - nf)); recalc(fen)


# kuiptent (eigenaren: "afsluitbare kuip"): optioneel, standaard verborgen. Doek-randen + heldere pvc-ramen onder de bimini.
kt = verberg(leeg('kuiptent', (0, Y_RAND, -2.20), root))
TV, TF, CV, CF = [], [], [], []
def tent_paneel(onder, boven, n=8):
    """paneel tussen twee lijnen (lijsten punten); onderste 8 cm doek, rest raam"""
    for i in range(len(onder) - 1):
        a, b, c, d = Vector(onder[i]), Vector(onder[i + 1]), Vector(boven[i + 1]), Vector(boven[i])
        a2, b2 = a.lerp(d, 0.10), b.lerp(c, 0.10)
        k = len(CV); CV.extend([a, b, b2, a2]); CF.append((k, k + 1, k + 2, k + 3))
        k = len(TV); TV.extend([a2, b2, c, d]); TF.append((k, k + 1, k + 2, k + 3))
ond = [p for p in KP if p[2] <= B_VOOR][::2]
tent_paneel([(p[0] * 0.95, Y_RAND + 0.05, p[2] + 0.04) for p in ond], [(math.copysign(min(abs(p[0]), 0.93), p[0]), 2.70, clamp(p[2], B_ACHTER - 0.05, B_VOOR)) for p in ond])
xs = [lerp(-1.0, 1.0, i / 8) for i in range(9)]
tent_paneel([(x * 0.85, ruit_boven(Vector((x, 0, -1.10))) + 0.02, -1.10) for x in xs], [(x * 0.93, 2.70, B_VOOR + 0.05) for x in xs])
maak('kuiptent-raam', TV, TF, TENTRAAM, kt, glad=False)
o = maak('kuiptent-doek', CV, CF, CANVAS, kt, glad=False); o.data.materials[0].use_backface_culling = False

# =====================================================================================================================
# 10. SPELPUNTEN, LOOPVLAK, BOTSING, WATERMASKER
# =====================================================================================================================
punt('stoel-stuur', (X_STUUR, Y_ZIT, Z_STOEL))
punt('stoel-bijrijder', (X_BIJRIJDER, Y_ZIT, Z_STOEL))
# instappunten op de rand van het kuipboord (1,18) in de bolsteropeningen. De spec-x +-1,20 ligt bij z -2,90 buiten de
# (ronde, smallere) romp; het punt ligt nu midden op de rand.
# ronde 2: de instappunten liggen aan het voorste eind van de bolsteropening (z -2,40): daar is de weg over de zijbank naar
# de kuipvloer het kortst (één pas over de voorhoek van de bank) en hangt de achterste biminiboog naast in plaats van boven
# de rand. Een staande route zonder bank onder het doek bestaat niet (zie looptoets 'rechtop').
Z_INSTAP = -2.40
X_INSTAP = hbg(Z_INSTAP) - 0.07
punt('instap-links', (X_INSTAP, Y_RAND, Z_INSTAP))
punt('instap-rechts', (-X_INSTAP, Y_RAND, Z_INSTAP))
punt('instap-achter', (0, Y_PL, -3.85))
punt('opstap-achter', (0, Y_KIST, -3.45))
punt('opstap-spiegel', (0, Y_RAND, Z_SP + 0.04))        # kist 0,73 -> rand 1,18 (+0,45) in de bolsteropening op het hart
punt('opstap-kuip', (-0.96, Y_STAP, -2.20))              # trede 1,06 naast de stuurstoel naar rand en zijdek
punt('trap-boven', (X_TRAP, Y_KUIP, Z_DREMPEL))
punt('trap-onder', (X_TRAP, Y_VLOER, Z_TRAPVOET))
punt('badkamer', (-0.36, Y_BADV, -1.16))                # staand deel achter de deur (stahoogte >= 1,77)
punt('kooi-achter', (0.30, Y_MATRAS, -1.90))
punt('kooi-voor', (0, Y_ZIT_BIN, 2.6))
punt('zit-salon', (0.55, Y_ZIT_BIN, 0.5))
punt('motor', (0, -0.45, Z_SCHROEF))
punt('boegschroef', (0, -0.20, 2.55))
punt('hekschroef', (0, -0.25, -3.00))
punt('anker-voor', (0, 1.11, 4.05))

# ---- loopvlak (onzichtbaar): het beloopbare gebied (2D-omtrek) met de hoogte per zone (spec 10). Gerasterd op 0,025 m:
#      rijen in z, stroken in x, gelijke opeenvolgende rijen samengevoegd. Zones die op elkaar aansluiten (trede, bank,
#      kist) delen dezelfde rasterlijn en sluiten dus precies aan; elders ligt de rand 3-8 cm van wanden en onderdelen.
G_LV = 0.025
LV, LF = [], []
def lv_quad(a, b, c, d):
    i = len(LV); LV.extend([a, b, c, d]); LF.append((i, i + 1, i + 2, i + 3))
def lv_zone(z0, z1, x0, x1, pred, yf, maxl=0.30):
    i0, i1 = math.floor(z0 / G_LV + 1e-6), math.ceil(z1 / G_LV - 1e-6)
    j0, j1 = math.floor(x0 / G_LV + 1e-6), math.ceil(x1 / G_LV - 1e-6)
    rijen = []
    for i in range(i0, i1):
        zm = (i + 0.5) * G_LV; runs = []; st = None
        for j in range(j0, j1 + 1):
            ok = j < j1 and pred((j + 0.5) * G_LV, zm)
            if ok and st is None: st = j
            if not ok and st is not None: runs.append((st, j)); st = None
        rijen.append((i, tuple(runs)))
    k = 0
    while k < len(rijen):
        i, runs = rijen[k]; m = k + 1
        while m < len(rijen) and rijen[m][1] == runs and (m + 1 - k) * G_LV <= maxl: m += 1
        za, zb = i * G_LV, (i + m - k) * G_LV
        for (a, b) in runs:
            xa, xb = a * G_LV, b * G_LV; n = max(1, math.ceil((xb - xa) / maxl - 1e-6))
            for q in range(n):
                u0, u1 = lerp(xa, xb, q / n), lerp(xa, xb, (q + 1) / n)
                lv_quad((u0, yf(u0, za), za), (u1, yf(u1, za), za), (u1, yf(u1, zb), zb), (u0, yf(u0, zb), zb))
        k = m
def yc(v): return lambda x, z: v
AK = {}
def ak(x, z):
    k_ = (round(x, 4), round(z, 4))
    if k_ not in AK: AK[k_] = afst_kuip(x, z)
    return AK[k_]
def pl_binnen(x, z, inset):
    if z > ZE: return False
    t = (ZE - z) / (PL_D - inset)
    return t < 1 and abs(x) < (PL_A - inset) * max(0.0, 1 - t ** P_HEK) ** (1 / P_HEK)
# 1. zwemplatform 0,30 rond de kist (niet onder de opgeklapte zwemtrap) en kistdeksel 0,73
# (4 cm buiten romp + berghout op 0,90; niet onder de opgeklapte zwemtrap, de greep van de kist en de achterste biministang)
lv_zone(Z_PL, ZE, -1.25, 1.25, lambda x, z: pl_binnen(x, z, 0.03) and abs(x) <= 0.90 and buiten_romp(x, z, 0.90, 0.075) and not in_veelhoek(x, z, KO)
        and not (0.42 <= x <= 0.78 and Z_ZT - 0.04 <= z <= Z_ZT + 0.48) and not (abs(x) <= 0.20 and Z_KIST - 0.07 <= z), yc(Y_PL))
lv_zone(Z_KIST - 0.05, Z_SP + 0.10, -0.40, 0.40, lambda x, z: in_veelhoek(x, z, KO) and buiten_romp(x, z, 0.90, 0.06), yc(Y_KIST))
# 2. rand van het kuipboord 1,18 (alleen waar geen bolster boven hangt: instapopeningen, het hart, en vóór de bolsters)
def onder_bolster(x, z, m=0.13):                 # binnen 0,09 (straal) + 0,04 van de hartlijn van een bolster?
    for hl in BOL_HART:
        for (ax, az), (bx, bz) in zip(hl, hl[1:]):
            dx, dz = bx - ax, bz - az; L2 = dx * dx + dz * dz
            t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1) if L2 > 0 else 0.0
            if math.hypot(x - ax - t * dx, z - az - t * dz) <= m: return True
    return False
def rand_pred(x, z):
    d, (xp, zp) = ak(x, z)
    if d > KB_IN or onder_bolster(x, z): return False
    return d >= (0.0 if (abs(xp) < BOL_X and zp < Z_SP + 0.3) else 0.035)
lv_zone(Z_SP - 0.01, Z_VL0, -1.25, 1.25, rand_pred, yc(Y_RAND))
# 3. U-bank 1,27 (onder de bolster pas vanaf 0,20 van de buitenrand)
def bank_pred(x, z):
    if z > -2.30 or binnen_bank(x, z): return False
    d, (xp, zp) = ak(x, z)
    return d > KB_IN and not onder_bolster(x, z) and math.hypot(x - TX, z - TZ) > T_R + 0.03
lv_zone(Z_SP - 0.01, -2.30, -1.25, 1.25, bank_pred, yc(Y_BANK))
# 4. opstap 1,01 naast de stuurstoel en kuipvloer 0,85 (tussen de banken, om tafel, stoelen en trede heen, tot de drempel)
def stap_pred(x, z): return STAP_Z0 <= z <= STAP_Z1 - 0.015 and x <= STAP_X1 - 0.015 and ak(x, z)[0] > KB_IN
lv_zone(STAP_Z0, STAP_Z1, -1.25, 0.0, stap_pred, yc(Y_STAP))
def onder_stoel(x, z, sx, m=0.03):
    """ronde 2: voetafdruk van een stuurstoel (schaal + kussens, incl. de 11 graden achterover hellende rug) + marge m,
    in plaats van een blok van 0,60 x 0,75: vrije kuipvloer tussen tafel, bijrijderstoel en bankeinde"""
    u = abs(x - sx); w = 0.265 + 0.035 + m
    if u >= w: return False
    zb = Z_STOEL - 0.03 - (0.24 + 0.035) * math.sqrt(max(0.0, 1 - (u / w) ** 2)) - 0.63 * math.sin(11 * D2R) - m
    return zb <= z <= Z_STOEL + 0.21 + m
def kuip_pred(x, z):
    if z <= -2.30:
        if not binnen_bank(x, z, 0.035): return False
    elif z <= -2.275 and abs(x) > KB_W - 0.02: return False      # 2,5 cm voor de voorkant van de zijbanken
    elif z <= -1.65:
        if abs(x) > hbg(z) - 0.13: return False
    else:
        if abs(x) > x_vleugel(z) - 0.03: return False
        if z > -1.575 and not (X_OPEN0 + 0.03 <= x <= X_OPEN1 - 0.03): return False   # voor de stoelen: wiel en gashendel
    if any(onder_stoel(x, z, sx) for sx in (X_STUUR, X_BIJRIJDER)): return False
    if -2.30 < z < -1.575 and abs(x) > KB_W - 0.02: return False   # ronde 2: geen vloer naast/achter de stoelen buiten de banklijn (0,18-0,25 smal)
    if math.hypot(x - TX, z - TZ) <= T_R + 0.03: return False
    return not stap_pred(x, z)
lv_zone(Z_SP, Z_DREMPEL, -1.25, 1.25, kuip_pred, yc(Y_KUIP))
# 5. kajuittrap als helling (tussen de trapbomen) van de drempel naar de trapvoet
lv_zone(Z_DREMPEL, Z_TRAPVOET, X_LADDER0, X_LADDER1, lambda x, z: X_LADDER0 + 0.05 <= x <= X_LADDER1 - 0.05,
        lambda x, z: lerp(Y_KUIP, Y_VLOER, (z - Z_DREMPEL) / (Z_TRAPVOET - Z_DREMPEL)))
# 6. zijdekken (1,12-1,16, binnen de reling en 5 cm van de opbouw), voordek (tot de bolder) en kajuitdak (eiland, zonder
#    sprong niet bereikbaar)
def zijdek_pred(x, z):
    ax = abs(x); w = wc(z) if z < 2.745 else 0.0
    return w + 0.05 <= ax <= hbg(z) - (0.08 if z > 1.0 else 0.05)
lv_zone(Z_VL0, 2.775, -1.25, 1.25, zijdek_pred, lambda x, z: yg(z) + 0.015)
lv_zone(2.775, 3.30, -1.25, 1.25, lambda x, z: abs(x) <= hbg(z) - 0.12, voordek_y)
lv_zone(0.25, 2.25, -1.25, 1.25, lambda x, z: abs(x) <= wc(z) - (0.24 if 0.35 <= z <= 1.55 else 0.10) and not (-0.50 <= x <= 0.20 and 1.70 <= z <= 2.40), dak_y, 0.25)
# 7. kajuitvloer -0,20: gangpad tussen kombuis en bank, vloer voor de ingang van de achterkajuit (ook onder het schot door
#    tot het matras), om de open badkamerdeur heen, tot de dinettetafel
def vloer_pred(x, z):
    if z < Z_TRAPVOET: return 0.45 <= x <= X_AKO1 - 0.025
    if z < -0.97 and (-0.025 <= x <= X_LADDER0 + 0.05 or X_LADDER1 - 0.05 <= x <= X_LADDER1 + 0.025): return False   # voet trapbomen
    if x < -0.07 and z < Z_TRAPVOET + 0.035: return False                        # drempel badkamer / kopse kant binnenwand
    if x > X_LADDER1 and z < Z_TRAPVOET + 0.025 and not (0.45 <= x <= X_AKO1 - 0.025): return False
    xl = DEUR_X0 + 0.04 if z < -0.985 else (X_KOMB + 0.04 if z < Z_KOMB1 + 0.05 else -x_bank_sb(z) + 0.015)
    xr = binnen(Y_VLOER, z, 0.04) if z < Z_ZIT0 else x_bank_bb(z) - 0.015
    return xl <= x <= xr
lv_zone(Z_KOOIV, TS_Z0 - 0.025, -1.25, 1.25, vloer_pred, yc(Y_VLOER))
# 8. badkamervloer -0,17 (drempel +0,03): alleen het voorste deel, waar je onder het dashboard rechtop staat (>= 1,77)
lv_zone(-1.225, Z_TRAPVOET + 0.025, -0.60, -0.10, lambda x, z: DEUR_X0 + 0.045 <= x <= DEUR_X1 - 0.055, yc(Y_BADV))
# 9. zittingen 0,25 (lange bank bb, V-zitting sb, V-plateau) en het matras van de achterkooi 0,15 (alleen via de ingang)
def x_rug(z): return binnen(Y_ZIT_BIN, z, 0.0) - 0.12
def naast_tafel(x, z): return z < TS_Z0 - 0.03 or abs(x) > TS_X + 0.03
# ronde 2: de lange bank is geen looppad meer (de route naar de V-kooi liep 1,5 m over de kussens). Alleen: een zitplek
# rond 'zit-salon' (z 0,30..0,70, los eiland) en de dinettezittingen naast de tafel (z 1,35..1,95), die aan het eind van de
# kajuitvloer (z 1,375) met één benoemde sprong +0,45 bereikt worden; daarover naar het V-plateau / kooi-voor.
lv_zone(0.30, 0.70, 0.0, 1.25, lambda x, z: x_bank_bb(z) <= x <= min(0.74, x_rug(z) - 0.03), yc(Y_ZIT_BIN))
lv_zone(TS_Z0 - 0.05, Z_V, 0.0, 1.25, lambda x, z: x_bank_bb(z) <= x <= min(0.74, x_rug(z) - 0.03) and naast_tafel(x, z), yc(Y_ZIT_BIN))
lv_zone(TS_Z0 - 0.05, Z_V, -1.25, 0.0, lambda x, z: -min(0.74, x_rug(z) - 0.03) <= x <= -x_bank_sb(z) and naast_tafel(x, z), yc(Y_ZIT_BIN))
lv_zone(Z_V, Z_VEIND - 0.05, -1.25, 1.25, lambda x, z: abs(x) <= binnen(Y_ZIT_BIN, z, 0.04), yc(Y_ZIT_BIN))
def kooi_pred(x, z):
    if abs(x) > binnen(Y_MATRAS, z, 0.06): return False
    if z > Z_BADK0 - 0.025 and x < -0.05: return False
    if z > Z_DREMPEL - 0.025 and x < 0.45: return False
    if z > Z_TRAPVOET - 0.075 and x > X_AKO1 - 0.025: return False
    return True
lv_zone(Z_AK0 + 0.05, Z_KOOIV, -1.25, 1.25, kooi_pred, yc(Y_MATRAS))
lv = maak('loopvlak', LV, LF, ONZ, root, glad=False)
richt(lv, lambda c: (c[0], c[1] - 1, c[2]))
# romp-botsing: grove gesloten romp + opbouwblok (alleen voor botsingen van buitenaf)
zz = [Z_SP, -3.20, -2.98, -2.4, -1.0, 0.5, 1.6, 2.4, 2.95, 3.38, Z_ST - 0.01]
def grove_ring(z, uit=0.05):
    k, r, g = yk(z), yr(z), yg(z)
    half = [(rx(lerp(k, r, u), z) + (uit if u >= 1.0 else uit + 0.04), lerp(k, r, u)) for u in (0.12, clamp((0.0 - k) / max(r - k, 0.01), 0.25, 0.6), 0.75, 1.0)] + [(rx(g, z) + uit, g + 0.01)]
    return [(-x, y, z) for x, y in half[::-1]] + [(0, k - 0.03, z)] + [(x, y, z) for x, y in half]
vs, fs = loft([grove_ring(z) for z in zz], dicht=True, kap0=True, kap1=True)
vs = [(x, y, z - 0.03) if z == Z_SP else ((x, y, z + 0.03) if z == Z_ST - 0.01 else (x, y, z)) for x, y, z in vs]
zz2 = [-1.55, -0.75, Z_DAK, 1.7, 2.25, 2.74]
ob = []
for z in zz2:
    w = wc(z); t = ytop(z) + BOL if z >= Z_DAK else ytw(z); b_ = yg(z)
    ob.append([(-w, b_ - 0.05, z), (-w, t, z), (w, t, z), (w, b_ - 0.05, z)])
v2, f2 = loft(ob, dicht=True, kap0=True, kap1=True)
o_ = len(vs); vs += v2; fs += [tuple(i + o_ for i in f) for f in f2]
bots = maak('romp-botsing', vs, fs, ONZ, root, glad=False); recalc(bots)
# watermasker: dicht vlak op de waterlijn binnen de romp (diepte-only in het spel); dekt kuip, platform-openingen en het
# hele interieur (kajuitvloer -0,20, badkamer en achterkajuit liggen onder de waterlijn)
zz = [z for z in stations(Z_SP, 3.0, 16, False)]
rings = [[(lerp(-rx(0.0, z) + 0.02, rx(0.0, z) - 0.02, j / 4), 0.0, z) for j in range(5)] for z in zz if rx(0.0, z) > 0.03]
vs, fs = loft(rings)
wm_ = maak('water-masker', vs, fs, ONZ, root, glad=False); richt(wm_, lambda c: (c[0], c[1] - 1, c[2]))

# =====================================================================================================================
# 11. MODIFIERS TOEPASSEN, UV'S (doosprojectie in meters), SCHERPE RANDEN, EXPORT
# =====================================================================================================================
HULPOBJ = ('snijder', 'luiksnijder', 'ruitgaten')
bpy.context.view_layer.update()
for o in list(bpy.data.objects):
    if o.type != 'MESH' or o.name in HULPOBJ: continue
    bpy.context.view_layer.objects.active = o
    for md in list(o.modifiers):
        try: bpy.ops.object.modifier_apply(modifier=md.name)
        except Exception as e: print('modifier', o.name, md.name, e); o.modifiers.remove(md)
print('ramen-vlakken', len(glas.data.polygons), 'opbouw', len(opbouw.data.polygons), 'snijder', len(snij.data.polygons))
for n in HULPOBJ: bpy.data.objects.remove(bpy.data.objects[n])
# ronde 2: voering + witte, verhoogde raamlijsten binnen (interieur-salon.jpg: losse ramen met ronde hoeken in een witte
# opstaande lijst in de voering). De oude booleaanse voering (raamlijst) bleef na de modifiers vrijwel leeg (alleen een strook
# boven de band): nu per raam een voeringtegel die de band tussen de ramen dicht maakt, met een lijst van 3 cm breed en
# 1,3 cm hoog en een dagkant tot tegen de binnenruit. Diepte analytisch: binnenkant van de opbouwwand (wand 0,035).
bpy.data.objects.remove(lijst)
def x_wand(y, z):
    b_ = yg(min(z, 2.75)) - 0.005; t_ = ytop(z) - 0.07
    return wc(z) - 0.03 * clamp((y - b_) / max(t_ - b_, 0.05), 0, 1) - 0.035
def z_wand(x, y):                                # binnenkant van de schuine voorkant op halve breedte |x|
    lo, hi = 2.0, 2.745
    if x_wand(y, hi) >= abs(x): return hi - 0.035
    for _ in range(40):
        m_ = (lo + hi) / 2
        if x_wand(y, m_) > abs(x): lo = m_
        else: hi = m_
    return (lo + hi) / 2 - 0.035 * 0.7
RLV, RLF, RLM = [], [], []
TEGELS = [('x', 0.30, 0.98, Z_DAK + 0.01, 1.04), ('x', 1.10, 1.84, 1.04, 1.90), ('x', 1.96, 2.30, 1.90, 2.40),
          ('z', -0.34, 0.34, -0.38, 0.38), ('z', 0.42, 0.80, 0.38, 0.88), ('z', -0.80, -0.42, -0.88, -0.38)]
for (as_, u0, u1, v0, v1), (_, _, _, U0, U1) in zip(RAMEN_BIN, TEGELS):
    for kant in ((-1, 1) if as_ == 'x' else (1,)):
        def pt(u, v, off):
            if as_ == 'x': return (kant * (x_wand(v, u) - off), v, u)
            return (u, v, z_wand(u, v) - off)
        def vb(u): return (band_bot(u) - 0.006, band_top(u) + 0.02) if as_ == 'x' else (1.255, 1.605)
        ri = rr_ring(u0, u1, v0, v1, 0.055, 4); rf = rr_ring(u0 - 0.03, u1 + 0.03, v0 - 0.03, v1 + 0.03, 0.085, 4)
        rr = rr_ring(u0 - 0.025, u1 + 0.025, v0 - 0.025, v1 + 0.025, 0.08, 4)
        uc, vc = (u0 + u1) / 2, (v0 + v1) / 2; buiten = []
        for uf, vf in rf:                          # straal vanuit het raammidden naar de rand van de tegel
            du, dv = uf - uc, vf - vc; t = 9.0
            if du > 1e-6: t = min(t, (U1 - uc) / du)
            if du < -1e-6: t = min(t, (U0 - uc) / du)
            lo_, hi_ = vb(uf)
            if dv > 1e-6: t = min(t, (hi_ - vc) / dv)
            if dv < -1e-6: t = min(t, (lo_ - vc) / dv)
            buiten.append((uc + du * t, vc + dv * t))
        rings = [[pt(u, v, 0.004) for u, v in buiten], [pt(u, v, 0.004) for u, v in rf], [pt(u, v, 0.017) for u, v in rr],
                 [pt(u, v, 0.017) for u, v in ri], [pt(u, v, -0.013) for u, v in ri]]   # dagkant tot net binnen de ruit (ruit op wand +0,015..+0,023)
        vs_, fs_ = loft(rings, dicht=True); o_ = len(RLV); RLV.extend(vs_)
        n_r = len(ri); RLF.extend([tuple(i + o_ for i in f) for f in fs_]); RLM.extend([0] * n_r + [1] * (len(fs_) - n_r))
rl_ = maak('raamlijst', RLV, RLF, [HEMEL, GEL], BIN, fmat=RLM, glad=False); recalc(rl_)
# raamband: vlakken die naar buiten wijzen = donker rookglas, naar binnen = lichte ruit. De binnenruit wordt een eigen
# object onder 'binnen' (verbergen van 'binnen' laat de band van buiten dicht).
me = glas.data
for p in me.polygons:
    c = G(p.center); r = P(0, 1.35, clamp(c[2], 0.4, 2.1))
    p.material_index = 0 if p.normal.dot(p.center - r) >= 0 else 1
rb_ = glas.copy(); rb_.data = glas.data.copy(); rb_.name = 'ramen-binnen'; COL.objects.link(rb_)
for ob_, houd in ((glas, 0), (rb_, 1)):
    bm = bmesh.new(); bm.from_mesh(ob_.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index != houd], context='FACES'); bm.to_mesh(ob_.data); bm.free()
mw_ = rb_.matrix_world.copy(); rb_.parent = BIN; rb_.matrix_world = mw_
# voorste ruiten (vanaf z +1,28 = P2 x 1200) van buiten in het lichtere mauve rookglas (spec 4)
glas.data.materials[1] = GLAS_VOOR                 # slot 1 (de binnenruit is al apart gezet)
for p in glas.data.polygons:
    if G(glas.matrix_world @ p.center)[2] > 1.28: p.material_index = 1
def diepte(o): return 0 if o.parent is None else 1 + diepte(o.parent)
bpy.context.view_layer.update()
U0, U1, V0, V1 = -4.1, 3.9, -0.75, 1.5          # romp.jpg
for o in bpy.data.objects:
    if o.type != 'MESH': continue
    me = o.data; mw = o.matrix_world
    if not me.uv_layers: me.uv_layers.new(name='UV')
    elif me.uv_layers[0].name == 'UV' and all(m.name in ('dashboard', 'kenteken') for m in me.materials if m): continue
    uv = me.uv_layers[0]
    for p in me.polygons:
        m = me.materials[p.material_index] if me.materials else None
        tg = TEGEL.get(m.name, 1.0) if m else 1.0
        if tg < 0 and m.name in ('dashboard', 'kenteken'): continue
        n = (mw.to_3x3() @ p.normal); ax = max(range(3), key=lambda i: abs(n[i]))
        for li in p.loop_indices:
            w = G(mw @ me.vertices[me.loops[li].vertex_index].co)
            if m and m.name in ('romp', 'kiel'):
                uv.data[li].uv = ((w[2] - U0) / (U1 - U0), (w[1] - V0) / (V1 - V0))
            elif ax == 2: uv.data[li].uv = (w[2] / tg, w[0] / tg)
            elif ax == 0: uv.data[li].uv = (w[2] / tg, w[1] / tg)
            else: uv.data[li].uv = (w[0] / tg, w[1] / tg)
    try: me.set_sharp_from_angle(angle=38 * D2R)
    except Exception as e: print('scherp', e)
# standaardstand in het spelbestand: schuifluik open (0,65 naar voren)
lk.location = lk.location + P(0, 0, LUIK_OPEN) - P(0, 0, 0)
bd.rotation_euler = (0, 0, DEUR_OPEN)            # badkamerdeur 90 graden open (naar voren, tegen de trapzijde)
bpy.context.view_layer.update()
for o in bpy.data.objects:
    if o.type == 'MESH': o.data.calc_loop_triangles()
tel = sum(len(o.data.loop_triangles) for o in bpy.data.objects if o.type == 'MESH')
tel_bin = sum(len(o.data.loop_triangles) for o in bpy.data.objects if o.type == 'MESH' and diepte(o) and any(p.name == 'binnen' for p in [o.parent, getattr(o.parent, 'parent', None)] if p))
print('driehoeken', tel, 'waarvan binnen', tel_bin, 'loopvlak', len(lv.data.loop_triangles))
for o in sorted([o for o in bpy.data.objects if o.type == 'MESH'], key=lambda o: -len(o.data.loop_triangles))[:20]:
    print('  ', o.name, len(o.data.loop_triangles))
for o in sorted([o for o in bpy.data.objects if o.type == 'EMPTY'], key=lambda o: o.name):
    g = G(o.matrix_world.translation); print('punt', o.name, '(%.3f, %.3f, %.3f)' % g)
print('maten: hb(Z_SP)', round(hb(Z_SP), 3), 'hbg(Z_SP)', round(hbg(Z_SP), 3), 'KB_W', round(KB_W, 3), 'KB_R', round(KB_R, 3), 'XV', round(XV, 3))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_extras=True)
print('KLAAR', OUT)
