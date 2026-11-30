# blender -b --factory-startup -P tools/whisky-glas/whisky-glas.py -- <uit.glb>
# Klein whiskyglaasje (shotglaasje) bij de Jack Daniel's (assets/drank/whisky.glb), voor in de tent (wachtrij S9). Zelf gebouwd (1-12).
# Model en maat: het Jack Daniel's "Cameo"-shotglas van Licensed Barware: 2 oz (± 59 ml tot de rand), 2 1/4 inch = 5,7 cm hoog
#   (walmart.com/ip/596444940; een andere winkel noemt 1,75 x 2,5 inch). Rond, iets taps, dikke glazen bodem.
#   De opdruk (zwart Jack Daniel's-etiket) is NIET nagemaakt: het glaasje is blank, zonder merk.
# Maten (cm): 5,7 hoog; buiten 4,0 ⌀ aan de voet en 4,6 ⌀ aan de rand; wand 2,5 mm, bodem 1,0 cm dik; inhoud tot de rand ± 53 ml.
# Nodes: 'whisky-glas' (wortel), 'glas' (mesh, doorzichtig glas: KHR_materials_transmission), 'whisky' (mesh, een vinger whisky,
#   2 cm ≈ 20 ml; ondoorzichtig donker amber (glanzend): three.js laat een doorzichtig ding achter doorzichtig glas weg; mag het spel verbergen),
#   'rand' (leeg: midden van de bovenrand, waar de mond komt; +Y omhoog).
# Assen: spel-assen (x rechts, y omhoog, z naar voren) -> Blender (x, -z, y). Onderkant op y = 0, midden op x = z = 0.
import bpy, bmesh, sys, math

OUT = sys.argv[sys.argv.index('--') + 1:][0]
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sc = bpy.context.scene
def G(x, y, z): return (x, -z, y)

H = 0.057; RV, RR = 0.020, 0.023; WAND = 0.0025; BODEM = 0.010; RI_ONDER = 0.0175; RI_BOVEN = RR - WAND
SEG = 48
def r_buiten(y): return RV + (RR - RV) * y / H
def r_binnen(y): return RI_ONDER + (RI_BOVEN - RI_ONDER) * (y - BODEM) / (H - 0.0012 - BODEM)

# profiel (r, y) van de buitenkant onder het midden, over de rand naar binnen, tot het midden van de binnenbodem
prof = [(0.0, 0.0006)]
prof += [(RV - 0.0030 + 0.0030 * math.sin(math.radians(a)), 0.0018 - 0.0018 * math.cos(math.radians(a))) for a in range(0, 91, 18)]   # afgeronde voet
prof += [(r_buiten(y), y) for y in (0.004, 0.010, 0.020, 0.030, 0.040, 0.050, H - 0.0012)]
rl = (RR + RI_BOVEN) / 2; rh = (RR - RI_BOVEN) / 2
prof += [(rl + rh * math.cos(math.radians(a)), H - 0.0012 + 0.0012 * math.sin(math.radians(a))) for a in range(20, 161, 20)]   # ronde lip
prof += [(r_binnen(y), y) for y in (H - 0.0012, 0.045, 0.035, 0.025, 0.016)]
prof += [(r_binnen(BODEM) - 0.0025 + 0.0025 * math.cos(math.radians(a)), BODEM + 0.0025 - 0.0025 * math.sin(math.radians(a))) for a in range(0, 91, 18)]   # holle hoek binnen
prof += [(0.0, BODEM)]

def draai(naam, prof, seg=SEG):
    bm = bmesh.new(); ringen = []
    for r, y in prof:
        if r < 1e-6: ringen.append([bm.verts.new(G(0, y, 0))])
        else: ringen.append([bm.verts.new(G(r * math.cos(2 * math.pi * j / seg), y, r * math.sin(2 * math.pi * j / seg))) for j in range(seg)])
    for a, b in zip(ringen, ringen[1:]):
        if len(a) == 1: [bm.faces.new((a[0], b[(j + 1) % seg], b[j])) for j in range(seg)]
        elif len(b) == 1: [bm.faces.new((a[j], a[(j + 1) % seg], b[0])) for j in range(seg)]
        else: [bm.faces.new((a[j], a[(j + 1) % seg], b[(j + 1) % seg], b[j])) for j in range(seg)]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces: f.smooth = True
    me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); me.set_sharp_from_angle(angle=math.radians(40))
    o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o); return o

def mat(naam, rgb, ruw, trans=0.0, ior=1.5):
    m = bpy.data.materials.new(naam); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = ruw
    b.inputs['Transmission Weight'].default_value = trans; b.inputs['IOR'].default_value = ior; return m

wortel = bpy.data.objects.new('whisky-glas', None); sc.collection.objects.link(wortel)
glas = draai('glas', prof); glas.data.materials.append(mat('glas', (1.0, 1.0, 1.0), 0.03, trans=1.0)); glas.parent = wortel
# een vinger whisky: 2 cm boven de binnenbodem, 0,3 mm binnen de wand (geen flikkering)
HW = BODEM + 0.020
wp = [(0.0, BODEM + 0.0003)] + [(r_binnen(BODEM) - 0.0028 + 0.0025 * math.cos(math.radians(a)), BODEM + 0.0028 - 0.0025 * math.sin(math.radians(a))) for a in range(90, -1, -30)]
wp += [(r_binnen(HW) - 0.0003, HW), (0.0, HW)]
wh = draai('whisky', wp); wh.data.materials.append(mat('whisky', (0.20, 0.065, 0.008), 0.04)); wh.parent = wortel
rand = bpy.data.objects.new('rand', None); rand.empty_display_size = 0.01; sc.collection.objects.link(rand); rand.parent = wortel; rand.location = G(0, H, 0)

# controle: maat en inhoud
co = [glas.matrix_world @ v.co for v in glas.data.vertices]
print('MAAT ⌀ %.1f x hoog %.1f cm, onderkant %.4f' % ((max(c.x for c in co) - min(c.x for c in co)) * 100, (max(c.z for c in co) - min(c.z for c in co)) * 100, min(c.z for c in co)))
inh = sum(math.pi * r_binnen(BODEM + (i + 0.5) * (H - BODEM) / 200) ** 2 * (H - BODEM) / 200 for i in range(200))
print('INHOUD tot de rand %.0f ml, whisky %.0f ml | driehoeken glas %d whisky %d' % (inh * 1e6, sum(math.pi * r_binnen(BODEM + (i + 0.5) * 0.02 / 50) ** 2 * 0.02 / 50 for i in range(50)) * 1e6,
      sum(len(p.vertices) - 2 for p in glas.data.polygons), sum(len(p.vertices) - 2 for p in wh.data.polygons)))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=False, export_animations=False, export_extras=False)
print('geschreven', OUT)
