# Oscillerende tafelventilator naar de Clatronic VL 3602 (amazon.nl B00OUV5406): wit, rooster van 30 cm (buitenmaat 34 cm), drie witte bladen,
# ovale voet met vier drukknoppen (0 1 2 3), zuil, motorhuis met de zwaaiknop bovenop. Maat volgens de winkels: 34 x 24,5 x 48 cm (b x d x h).
# Eigen bouw: er is geen vrij model van dit type (gezocht op Sketchfab: alleen retro- of andere ventilatoren). Wit plastic: ambientCG Plastic010 (CC0).
# blender -b -P tools/ventilator/ventilator.py -- <Plastic010-map> <uit.glb> [tel]
#   tel = lichte uitvoering voor de telefoon: minder roosterdraden, minder rondingen, texturen 256.
# Nodes: 'ventilator' (wortel), 'voet', 'kop' (draait om de zuil: zwaaien), daarin 'motor', 'rooster', 'knop-zwaai' en 'bladen' (draait om de as).
# Animaties: 'bladen' (een omwenteling per 0,8 s, herhalen; het spel mag sneller afspelen) en 'zwaaien' (kop 60 graden links en rechts, 12 s heen en terug).
# Voorkant +Z (glTF), onderkant op y = 0.
import bpy, bmesh, sys, math
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index('--') + 1:]
TEX, UIT = a[0], a[1]; TEL = len(a) > 2 and a[2] == 'tel'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.fps = 30
SEG = 32 if TEL else 64

def wit_mat(naam):
    m = bpy.data.materials.new(naam); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    c = nt.nodes.new('ShaderNodeTexImage'); c.image = bpy.data.images.load(TEX + '/Plastic010_1K-JPG_Color.jpg')
    nt.links.new(c.outputs[0], b.inputs['Base Color'])
    r = nt.nodes.new('ShaderNodeTexImage'); r.image = bpy.data.images.load(TEX + '/Plastic010_1K-JPG_Roughness.jpg'); r.image.colorspace_settings.name = 'Non-Color'
    nt.links.new(r.outputs[0], b.inputs['Roughness'])
    n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(TEX + '/Plastic010_1K-JPG_NormalGL.jpg'); n.image.colorspace_settings.name = 'Non-Color'
    nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = 0.5; nt.links.new(n.outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal'])
    return m
def kleur_mat(naam, kleur, rough, metal=0.0):
    m = bpy.data.materials.new(naam); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*kleur, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return m
mWit = wit_mat('wit-plastic')
mDraad = kleur_mat('rooster-draad', (0.86, 0.86, 0.84), 0.35, 0.2)
mBlad = kleur_mat('blad', (0.90, 0.91, 0.91), 0.3)
mGrijs = kleur_mat('knop-grijs', (0.70, 0.71, 0.72), 0.4)
for im in bpy.data.images:
    t = 256 if TEL else 512
    if im.size[0] > t: im.scale(t, t)

def nieuw(naam, bm, mats, ouder=None, glad=True):
    me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o)
    for m in mats: me.materials.append(m)
    for p in me.polygons: p.use_smooth = glad
    if ouder: o.parent = ouder
    return o
def draai(profiel, sx=1.0, sy=1.0, seg=SEG, as_='z'):
    """Draaiprofiel [(r, h)] rond de as; as_='z' (staand) of 'y' (liggend, naar achteren). Geeft bmesh."""
    bm = bmesh.new(); rings = []
    for r, h in profiel:
        ring = []
        for i in range(seg):
            t = 2 * math.pi * i / seg; x, y = math.cos(t) * r * sx, math.sin(t) * r * sy
            ring.append(bm.verts.new((x, y, h) if as_ == 'z' else (x, h, y)))
        rings.append(ring)
    for a_, b_ in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg; f = [a_[i], a_[j], b_[j], b_[i]]
            bm.faces.new(f if as_ == 'z' else f[::-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bmesh.ops.dissolve_degenerate(bm, dist=1e-7, edges=bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm
def uvs(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.01, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')

wortel = bpy.data.objects.new('ventilator', None); sc.collection.objects.link(wortel)
# ---------- voet: ovaal 24 x 22 cm, 6,6 cm hoog, bolle bovenkant ----------
voet = nieuw('voet', draai([(0.0, 0), (0.118, 0), (0.12, 0.006), (0.12, 0.018), (0.116, 0.032), (0.104, 0.047), (0.082, 0.058), (0.05, 0.064), (0.0, 0.066)], 1.0, 1.0), [mWit], wortel)
# vier drukknoppen (0 1 2 3) op de schuine voorkant van de voet (Blender -y = voorkant)
for i in range(4):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * 0.016, v.co.y * 0.020, v.co.z * 0.010))
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.0025, segments=2, affect='EDGES')
    m = Matrix.Translation((-0.0285 + i * 0.019, -0.097, 0.0535)) @ Matrix.Rotation(math.radians(40), 4, 'X')
    bmesh.ops.transform(bm, matrix=m, verts=bm.verts)
    nieuw('drukknop-%d' % i, bm, [mGrijs if i else mWit], voet)
# ---------- zuil: trompet van de voet naar de kop, plat ovaal ----------
nieuw('zuil', draai([(0.05, 0.055), (0.042, 0.075), (0.032, 0.11), (0.026, 0.17), (0.025, 0.225), (0.028, 0.255), (0.0, 0.256)], 1.0, 0.72), [mWit], voet)
# ---------- kop: draait om de zuil (zwaaien) ----------
KZ = 0.256
kop = bpy.data.objects.new('kop', None); sc.collection.objects.link(kop); kop.parent = wortel; kop.location = (0, 0, KZ)
AS = Vector((0, 0, 0.31 - KZ))     # de as van de bladen op 31 cm hoogte (rooster 34 cm: bovenkant 48 cm)
hals = bmesh.new(); bmesh.ops.create_cube(hals, size=1.0)
for v in hals.verts: v.co = Vector((v.co.x * 0.05, v.co.y * 0.05 + 0.035, v.co.z * 0.05 + 0.02))
bmesh.ops.bevel(hals, geom=list(hals.edges), offset=0.008, segments=3, affect='EDGES')
nieuw('hals', hals, [mWit], kop)
motor = nieuw('motor', draai([(0.0, -0.035), (0.03, -0.035), (0.05, -0.028), (0.06, -0.012), (0.062, 0.03), (0.06, 0.07), (0.052, 0.095), (0.036, 0.108), (0.0, 0.112)], as_='y'), [mWit], kop)
motor.location = AS
knop = nieuw('knop-zwaai', draai([(0.0, 0.0), (0.009, 0.0), (0.009, 0.018), (0.007, 0.022), (0.0, 0.023)], seg=16), [mGrijs], kop)
knop.location = AS + Vector((0, 0.05, 0.055))
# ---------- rooster: klemring (34 cm), voorrooster bol met ruitpatroon, achterrooster met spaken ----------
R = 0.164
def buis(punten, r=0.0011, zijden=4):
    bm = bmesh.new(); ringen = []
    for i, p in enumerate(punten):
        t = (punten[min(i + 1, len(punten) - 1)] - punten[max(i - 1, 0)]).normalized()
        u = t.cross(Vector((0, 1, 0)) if abs(t.y) < 0.9 else Vector((1, 0, 0))).normalized(); w = t.cross(u)
        ringen.append([bm.verts.new(p + (u * math.cos(2 * math.pi * k / zijden) + w * math.sin(2 * math.pi * k / zijden)) * r) for k in range(zijden)])
    for a_, b_ in zip(ringen, ringen[1:]):
        for k in range(zijden): bm.faces.new([a_[k], a_[(k + 1) % zijden], b_[(k + 1) % zijden], b_[k]])
    return bm
def samen(bms):
    uit = bmesh.new()
    for b in bms:
        me = bpy.data.meshes.new('t'); b.to_mesh(me); b.free(); uit.from_mesh(me); bpy.data.meshes.remove(me)
    return uit
voorY = lambda r: -0.045 - 0.04 * (1 - (r / R) ** 2)
achterY = lambda r: -0.035 + 0.06 * (1 - (r / R) ** 1.5)
draden = []
N = 28 if TEL else 48; ST = 8 if TEL else 14
for s in (1, -1):
    for i in range(N):
        pts = []
        for k in range(ST + 1):
            r = 0.045 + (R - 0.045) * k / ST; t = 2 * math.pi * i / N + s * 0.9 * (r - 0.045) / (R - 0.045)
            pts.append(Vector((math.cos(t) * r, voorY(r), math.sin(t) * r)))
        draden.append(buis(pts))
for i in range(N // 2):
    t = 2 * math.pi * i / (N // 2); pts = []
    for k in range(ST // 2 + 1):
        r = 0.065 + (R - 0.065) * k / (ST // 2); pts.append(Vector((math.cos(t) * r, achterY(r), math.sin(t) * r)))
    draden.append(buis(pts))
def ring(r, y):
    n = SEG * 2 if r > 0.1 else SEG
    return buis([Vector((math.cos(2 * math.pi * k / n) * r, y, math.sin(2 * math.pi * k / n) * r)) for k in range(n + 1)])
for r in (0.085, 0.13): draden.append(ring(r, voorY(r)))
for r in (0.1, 0.14): draden.append(ring(r, achterY(r)))
rooster = nieuw('rooster', samen(draden), [mDraad], kop, glad=False); rooster.location = AS
kr = nieuw('klemring', draai([(R - 0.004, -0.036), (R + 0.002, -0.034), (R + 0.006, -0.04), (R + 0.006, -0.05), (R + 0.002, -0.054), (R - 0.004, -0.05)], seg=SEG * 2, as_='y'), [mWit], kop)
kr.location = AS
schild = nieuw('schild', draai([(0.0, -0.092), (0.035, -0.090), (0.045, -0.085), (0.047, -0.08), (0.0, -0.08)], as_='y'), [mWit], kop); schild.location = AS
# ---------- bladen: drie brede bladen (30 cm), 25 graden gekanteld, op een naaf ----------
bm = bmesh.new()
for b in range(3):
    vs = []
    for k in range(13):
        f = k / 12; r = 0.04 + 0.108 * f
        br = 0.8 * math.sin(math.pi * min(1, 0.15 + f * 0.95)) ** 0.5 + 0.3
        rij = []
        for j in range(5):
            u = -0.5 + j / 4; t = 2 * math.pi * b / 3 + u * br + 0.25 * f
            rij.append(bm.verts.new((math.cos(t) * r, -0.06 + u * br * r * math.tan(math.radians(25)) * 0.9, math.sin(t) * r)))
        vs.append(rij)
    for a_, b_ in zip(vs, vs[1:]):
        for j in range(4): bm.faces.new([a_[j], a_[j + 1], b_[j + 1], b_[j]])
bmesh.ops.solidify(bm, geom=list(bm.faces), thickness=0.002)
naaf = draai([(0.0, -0.085), (0.026, -0.082), (0.04, -0.072), (0.042, -0.05), (0.03, -0.04), (0.0, -0.04)], as_='y')
me = bpy.data.meshes.new('n'); naaf.to_mesh(me); naaf.free(); bm.from_mesh(me); bpy.data.meshes.remove(me)
bladen = nieuw('bladen', bm, [mBlad], kop); bladen.location = AS
for o in [o for o in bpy.data.objects if o.type == 'MESH' and o.name != 'rooster']: uvs(o)
# ---------- animaties ----------
bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
for i in range(4):
    bladen.rotation_euler = (0, math.radians(-120 * i), 0); bladen.keyframe_insert('rotation_euler', frame=1 + 8 * i)
bladen.animation_data.action.name = 'bladen'
bpy.context.preferences.edit.keyframe_new_interpolation_type = 'BEZIER'
for f, h in ((1, -60), (181, 60), (361, -60)):
    kop.rotation_euler = (0, 0, math.radians(h)); kop.keyframe_insert('rotation_euler', frame=f)
kop.animation_data.action.name = 'zwaaien'
sc.frame_start, sc.frame_end = 1, 361
bpy.context.view_layer.update()
for o, naam in ((bladen, 'bladen'), (kop, 'zwaaien')):   # elk als eigen NLA-spoor: wordt een eigen animatie in de glb
    act = o.animation_data.action; tr = o.animation_data.nla_tracks.new(); tr.name = naam
    st = tr.strips.new(naam, int(act.frame_range[0]), act); st.name = naam; o.animation_data.action = None
sc.frame_set(91)   # het midden van de zwaai: de kop recht naar voren (zo staat hij in de glb als rustand)
bpy.context.view_layer.update()
pts = [o.matrix_world @ Vector(c) for o in bpy.data.objects if o.type == 'MESH' for c in o.bound_box]
print('MAAT', [round((max(p[i] for p in pts) - min(p[i] for p in pts)) * 1000) for i in range(3)], 'mm (b, d, h)',
      'tris', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'))
bpy.ops.export_scene.gltf(filepath=UIT, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=90, export_yup=True,
                          export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True)
print('klaar')
