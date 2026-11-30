# Wims strepenkijker (Paul 1-12: "ik vermoed een Lowrance Eagle"): een Lowrance EAGLE 5 met de SplitShot HD skimmer-transducer.
# Waarom de 5: het kleine schermpje op Wims Black Cat (assets/boten/blackcat.glb, knoop 'garmin') is een liggende kast van 170 x 110 mm
# met de knoppen rechts naast het beeld. De Eagle 5 is 182,1 x 113,2 mm met een toetsenkolom rechts (7 % en 3 % groter); de Eagle 7
# (225,9 x 139,8 mm) is een derde breder en de Eagle 4x (97,6 x 167,9 mm) staat rechtop met de toetsen onder het beeld.
# In Europa wordt de Eagle 5 verkocht met de SplitShot HD (in de doos, volgens de handleiding).
# Ware grootte uit Lowrance' eigen handleidingen (Navico, cxjdfr.files.cmp.optimizely.com):
#   EAGLE 5 Installatiehandleiding en montagesjabloon (nl-nl, versie 002):
#     toestel 182,1 breed x 113,2 hoog; op de gimbalsteun 127,7 hoog; voorrand (lijst) 24,0 diep; voet 93,0 diep;
#     van voorkant toestel tot achterkant voet 110,6; met stekkers 120,8 mm. Beeld 800 x 480 (5 inch, 5:3 -> 108,9 x 65,3 mm).
#     Inbouwgat 152,5 x 76,3 mm (dat is de achterkast). Toetsen rechts: twee ronde bovenaan, een rond vierwegkruis, drie rijen van twee.
#   SplitShot HD Transducer Installatiehandleiding (nl-nl, versie 003): lengte 130,7, hoogte lijf 35,6, met beugel 60,4;
#     breedte lijf 44,0, beugel 44,7, met bout en ratel 61,1 mm.
# Bij benadering (niet in de handleiding): de diepte van de achterkast (± 41 mm), de plek van het logo, de vorm van de toetsen,
# de gimbalsteun (een voetplaat met een torentje en een draaikogel achter de onderkant van het toestel).
# Draaien:  blender -b --factory-startup -P tools/schermen/lowrance.py -- <uitmap>   (vanuit de spelmap)
# Assen zoals schermen.py: x rechts, y omhoog, z naar voren. Scherm: knoop 'voet' (midden onderkant voetplaat) en 'beeld' (uv 0..1).
# Transducer: knoop 'paal' (bovenkant van de beugel, waar de paal eindigt; as van de paal = y-as), 'bundel' (onderkant lijf, +z wijst
# recht omlaag: een gewone 2D-sonar kijkt in een kegel recht naar beneden). Neus naar voren (+z), kabel achteraan.
import bpy, bmesh, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from schermen import P, schoon, mat, Bak, leeg_knoop, tekst
from mathutils import Vector

UIT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '.'

def tel_en_schrijf(naam):
    bpy.context.view_layer.update(); lo = [o for o in bpy.data.objects if o.type == 'MESH']
    for o in lo: o.data.calc_loop_triangles()
    tel = sum(len(o.data.loop_triangles) for o in lo); mn = Vector((9, 9, 9)); mx = Vector((-9, -9, -9))
    for o in lo:
        for v in o.data.vertices: w = o.matrix_world @ v.co; mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
    print(f'MAAT {naam}: breed {(mx.x - mn.x) * 1000:.1f} hoog {(mx.z - mn.z) * 1000:.1f} diep {(mx.y - mn.y) * 1000:.1f} mm, driehoeken {tel}')
    pad = os.path.join(UIT, naam + '.glb')
    bpy.ops.export_scene.gltf(filepath=pad, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=True, export_normals=True)
    print('klaar', pad)

def eagle5():
    schoon(); naam = 'lowrance-eagle-5'
    ZW = mat('behuizing', (0.018, 0.019, 0.021), 0.55); GL = mat('glas', (0.006, 0.007, 0.009), 0.12)
    OP = mat('opdruk', (0.55, 0.56, 0.58), 0.5); SC = mat('beeld', (0.01, 0.02, 0.05), 0.2)
    root = bpy.data.objects.new(naam, None); bpy.context.scene.collection.objects.link(root); leeg_knoop('voet', root)
    W, H, VD, D = 0.1821, 0.1132, 0.024, 0.065           # toestel; voorlijst 24 mm, achterkast tot ± 65 mm totaal
    y0 = 0.1277 - H                                       # onderkant toestel: 127,7 op de steun - 113,2 = 14,5 mm boven de voetplaat
    zf = -0.0465 + 0.1106                                 # voorkant toestel: de voet (93 diep, midden = oorsprong) eindigt 110,6 achter de voorkant
    yc = y0 + H / 2
    k = Bak()
    # gimbalsteun: voetplaat, torentje achter het toestel, draaikogel die in de onderkant van de achterkast klikt, met draaiknop opzij
    k.doos('ZW', (0, 0.005, 0), (0.072, 0.010, 0.093), 0.003)
    zt = zf - D - 0.006                                   # het torentje net achter de achterkast
    k.doos('ZW', (0, 0.010 + 0.017, zt + 0.004), (0.040, 0.034, 0.028), 0.004)
    k.cil('ZW', (0, y0 + 0.026, zt + 0.010), 0.017, 0.044, 'x', 16)
    k.cil('ZW', (0.026, y0 + 0.026, zt + 0.010), 0.013, 0.008, 'x', 16)
    # het toestel: voorlijst met dikke afgeschuinde hoeken (rubberen randen) en een kleinere achterkast (inbouwmaat 152,5 x 76,3)
    k.doos('ZW', (0, yc, zf - VD / 2), (W, H, VD), 0.007)
    k.doos('ZW', (0, yc + 0.004, zf - VD - (D - VD) / 2), (0.150, 0.080, D - VD), 0.009)
    # stekkers onder de achterkast (sonar + voeding), kort stukje kabel omlaag
    for dx in (-0.012, 0.012): k.cil('ZW', (dx, yc - 0.012, zf - D - 0.006), 0.006, 0.014, 'z', 10)
    # glas voor het beeld, links; toetsenkolom rechts
    bx, by = -0.020, 0.002; zg = zf + 0.0006
    k.doos('GL', (bx, yc + by, zg - 0.0008), (0.124, 0.082, 0.0016))
    kx = 0.067
    for dx in (-0.0085, 0.0085): k.cil('ZW', (kx + dx, yc + 0.039, zf + 0.0015), 0.0055, 0.004, 'z', 14)   # twee ronde toetsen bovenaan
    k.cil('ZW', (kx, yc + 0.013, zf + 0.0015), 0.014, 0.004, 'z', 20)                                    # vierwegkruis
    k.cil('OP', (kx, yc + 0.013, zf + 0.0036), 0.0045, 0.0006, 'z', 12)                                  # middenknop
    for dy in (-0.012, -0.026, -0.040):
        for dx in (-0.0085, 0.0085): k.doos('ZW', (kx + dx, yc + dy, zf + 0.0015), (0.0135, 0.0105, 0.004), 0.002)
    k.klaar('behuizing', 'ZW', ZW, root); k.klaar('glas', 'GL', GL, root)
    lg = tekst('LOWRANCE', 0.0052, None, (bx, yc - 0.0485, zf + 0.0005), OP)      # logo onder het beeld (bij benadering)
    op = k.klaar('opdruk', 'OP', OP, root)
    bpy.ops.object.select_all(action='DESELECT'); op.select_set(True); lg.select_set(True); bpy.context.view_layer.objects.active = op; bpy.ops.object.join()
    # het beeld: 5 inch, 800 x 480 -> 108,9 x 65,3 mm, midden in het glas
    BW, BH = 0.1089, 0.0653
    me = bpy.data.meshes.new('beeld'); bm = bmesh.new(); w2, h2 = BW / 2, BH / 2
    vs = [bm.verts.new(P(x, y, 0)) for x, y in ((-w2, -h2), (w2, -h2), (w2, h2), (-w2, h2))]; f = bm.faces.new(vs)
    uv = bm.loops.layers.uv.new('UV')
    for l in f.loops: c = l.vert.co; l[uv].uv = ((c.x + w2) / BW, (c.z + h2) / BH)
    bm.normal_update(); bm.to_mesh(me); bm.free(); me.materials.append(SC)
    sch = bpy.data.objects.new('beeld', me); bpy.context.scene.collection.objects.link(sch); sch.parent = root
    sch.location = P(bx, yc + by, zg + 0.0004)
    tel_en_schrijf(naam)

def splitshot():
    schoon(); naam = 'lowrance-splitshot-hd'
    ZW = mat('lijf', (0.02, 0.021, 0.023), 0.45); GR = mat('rooster', (0.08, 0.085, 0.09), 0.6); RVS = mat('bout', (0.6, 0.6, 0.62), 0.3, 1.0)
    root = bpy.data.objects.new(naam, None); bpy.context.scene.collection.objects.link(root)
    L, B, HL, HT = 0.1307, 0.0440, 0.0356, 0.0604        # lengte, breedte lijf, hoogte lijf, hoogte met beugel
    yb = -HT                                              # oorsprong = bovenkant beugel (daar eindigt de paal); lijf eronder
    zc = 0.022                                            # de beugel zit achteraan: het lijf steekt naar voren uit
    k = Bak()
    # lijf: een langwerpig blok met afgeschuinde randen, neus naar voren (+z), de kabel komt er achteraan uit
    k.doos('ZW', (0, yb + HL / 2, zc), (B, HL, L), 0.010)                                             # lijf: 130,7 lang, neus en staart afgeschuind
    k.doos('GR', (0, yb + HL + 0.0005, zc + 0.006), (0.022, 0.0012, L * 0.55))                        # het ribbelrooster bovenop
    k.cil('ZW', (0, yb + HL * 0.45, zc - L / 2 - 0.008), 0.005, 0.018, 'z', 8)                        # kabel achteraan
    # beugel: twee zijplaten (44,7 mm uit elkaar) met de draaibout en ratel (61,1 mm), en de montageplaat waar de paal op zit
    zb = zc - L / 2 + 0.030
    for s in (-1, 1): k.doos('ZW', (s * 0.0205, yb + HL + 0.009, zb), (0.0042, 0.024, 0.030), 0.0012)
    k.cil('RVS', (0, yb + HL + 0.008, zb), 0.0045, 0.0611, 'x', 10)
    k.cil('ZW', (0.026, yb + HL + 0.008, zb), 0.010, 0.008, 'x', 14)                                   # ratel
    k.doos('ZW', (0, -0.006, zb - 0.006), (0.0447, 0.012, 0.040), 0.002)                               # montageplaat bovenaan
    k.klaar('lijf', 'ZW', ZW, root); k.klaar('rooster', 'GR', GR, root); k.klaar('bout', 'RVS', RVS, root)
    leeg_knoop('paal', root)
    bu = leeg_knoop('bundel', root, (0, yb, zc)); bu.rotation_euler = (math.pi / 2, 0, 0)   # +z van de knoop wijst recht omlaag
    tel_en_schrijf(naam)

eagle5(); splitshot()
