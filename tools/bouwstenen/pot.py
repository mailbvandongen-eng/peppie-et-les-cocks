# Bouwsteen pot (5-12): een ronde glazen pot (jampot, potje, bokaal) met een schroefdeksel, eventueel gevuld en met een etiket.
# Een nieuwe pot is een spec (JSON) met profielen in millimeter; geen nieuw Blender-script.
#
#   blender -b --factory-startup -P tools/bouwstenen/pot.py -- <spec.json> <uit.glb> [etiket.png]
#
# spec (alle maten in mm, (r, y): straal en hoogte, y = 0 is de onderkant):
#   "naam"        naam van de wortelknoop
#   "segmenten"   rondom (standaard 32: zuinig, R17)
#   "buiten"      profiel van de buitenkant van het glas, van het midden van de bodem tot de bovenrand
#   "binnen"      profiel van de binnenkant, van de bovenrand naar het midden van de binnenbodem (sluit aan op "buiten")
#   "deksel"      profiel van het deksel (rondom gedraaid, gesloten), van het midden van de bovenkant naar buiten, langs de rok omlaag,
#                 en binnen weer omhoog tot het midden van de onderkant; "deksel_kleur" [r, g, b], "deksel_metaal" 0-1, "deksel_ruw"
#   "vulling"     optioneel { "hoogte": mm, "kleur": [r, g, b], "ruw": 0-1 }: volgt de binnenkant op 0,4 mm afstand
#   "basis"       optioneel: pad (vanaf deze spec) naar een spec waarvan deze alleen afwijkt
#   "etiket"      optioneel { "y0", "y1": mm, "boog": graden rondom, gecentreerd op de voorkant (+z) }; de textuur als derde argument
# Glas (zuinig, R17): geen "transmission" (dat kost in three.js een extra tekenronde van de hele scène), maar gewoon doorzichtig
# (alpha blend, dekking "glas_dekking", standaard 0,22), glad en glanzend.
# Knopen: <naam> (wortel), "glas", "deksel" (draaipunt op de as, op de onderrand van het deksel; eraf = draaien om y en omhoog),
#   "deksel-vorm" (mesh), "vulling" en "etiket" als die er zijn, "rand" (leeg: midden van de bovenrand van het glas, waar een lepel in gaat).
# Assen: spel-assen (x rechts, y omhoog, z naar voren) -> Blender (x, -z, y).
import bpy, bmesh, sys, json, os, math
arg = sys.argv[sys.argv.index('--') + 1:]; SPEC, OUT = arg[:2]; ETIKET = arg[2] if len(arg) > 2 else None
S = json.load(open(SPEC, encoding='utf8'))
if S.get('basis'):   # "basis": een andere spec (pad vanaf deze spec) waarvan deze alleen afwijkt (zelfde pot, gevuld en met etiket)
    B = json.load(open(os.path.join(os.path.dirname(os.path.abspath(SPEC)), S['basis']), encoding='utf8')); B.update(S); S = B
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sc = bpy.context.scene
def G(x, y, z): return (x, -z, y)
SEG = S.get('segmenten', 32); mm = lambda p: [(r / 1000, y / 1000) for r, y in p]

def draai(naam, prof, seg=SEG, hoek=40):
    bm = bmesh.new(); ringen = []
    for r, y in prof:
        if r < 1e-7: ringen.append([bm.verts.new(G(0, y, 0))])
        else: ringen.append([bm.verts.new(G(r * math.cos(2 * math.pi * j / seg), y, r * math.sin(2 * math.pi * j / seg))) for j in range(seg)])
    for a, b in zip(ringen, ringen[1:]):
        if len(a) == 1 and len(b) == 1: continue
        if len(a) == 1: [bm.faces.new((a[0], b[(j + 1) % seg], b[j])) for j in range(seg)]
        elif len(b) == 1: [bm.faces.new((a[j], a[(j + 1) % seg], b[0])) for j in range(seg)]
        else: [bm.faces.new((a[j], a[(j + 1) % seg], b[(j + 1) % seg], b[j])) for j in range(seg)]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces: f.smooth = True
    me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); me.set_sharp_from_angle(angle=math.radians(hoek))
    o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o); return o

def mat(naam, rgb, ruw, metaal=0.0, alpha=1.0):
    m = bpy.data.materials.new(naam); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = ruw; b.inputs['Metallic'].default_value = metaal
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: m.blend_method = 'BLEND'
    return m

wortel = bpy.data.objects.new(S['naam'], None); sc.collection.objects.link(wortel)
buiten, binnen = mm(S['buiten']), mm(S['binnen'])
glas = draai('glas', buiten + binnen); glas.parent = wortel
glas.data.materials.append(mat('glas', (0.92, 0.96, 0.95), 0.04, alpha=S.get('glas_dekking', 0.22)))

rand_y = max(y for r, y in buiten)
dk = bpy.data.objects.new('deksel', None); sc.collection.objects.link(dk); dk.parent = wortel
dprof = mm(S['deksel']); dy = min(y for r, y in dprof); dk.location = G(0, dy, 0)
dv = draai('deksel-vorm', [(r, y - dy) for r, y in dprof], hoek=30); dv.parent = dk
dv.data.materials.append(mat('deksel', S.get('deksel_kleur', [0.75, 0.6, 0.25]), S.get('deksel_ruw', 0.3), S.get('deksel_metaal', 1.0)))

def r_binnen(y):
    """Straal van de binnenkant op hoogte y (lineair tussen de punten van "binnen")."""
    P = sorted((yy, rr) for rr, yy in binnen if rr > 0)
    for (y0, r0), (y1, r1) in zip(P, P[1:]):
        if y0 <= y <= y1: return r0 + (r1 - r0) * (y - y0) / max(1e-9, y1 - y0)
    return P[-1][1] if y > P[-1][0] else P[0][1]
vol_ml = 0.0
if S.get('vulling'):
    V = S['vulling']; top = V['hoogte'] / 1000; bodem = min(y for r, y in binnen) + 0.0004
    ys = sorted(set([bodem, top] + [y for r, y in binnen if bodem < y < top]))
    prof = [(0.0, bodem)] + [(max(0.0, r_binnen(y) - 0.0004), y) for y in ys] + [(0.0, top)]
    vu = draai('vulling', prof, hoek=50); vu.parent = wortel; vu.data.materials.append(mat('vulling', V['kleur'], V.get('ruw', 0.25)))
    vol_ml = sum(math.pi * r_binnen(bodem + (i + 0.5) * (top - bodem) / 400) ** 2 * (top - bodem) / 400 for i in range(400)) * 1e6

if S.get('etiket') and ETIKET:
    E = S['etiket']; y0, y1 = E['y0'] / 1000, E['y1'] / 1000; boog = math.radians(E['boog'])
    def r_buiten(y):
        P = sorted((yy, rr) for rr, yy in buiten if rr > 0)
        for (a, ra), (b, rb) in zip(P, P[1:]):
            if a <= y <= b: return ra + (rb - ra) * (y - a) / max(1e-9, b - a)
        return P[-1][1]
    r = max(r_buiten(y0), r_buiten(y1)) + 0.0003; n = max(4, int(SEG * E['boog'] / 360) * 2)
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap'); kol = []
    for i in range(n + 1):
        a = -boog / 2 + boog * i / n   # a = 0 is de voorkant (+z); links in beeld (-x) is a < 0
        x, z = r * math.sin(a), r * math.cos(a); kol.append((bm.verts.new(G(x, y0, z)), bm.verts.new(G(x, y1, z)), i / n))
    for (a0, a1, u0), (b0, b1, u1) in zip(kol, kol[1:]):
        f = bm.faces.new((a0, b0, b1, a1))
        for l, t in zip(f.loops, [(u0, 0), (u1, 0), (u1, 1), (u0, 1)]): l[uvl].uv = t
        f.smooth = True
    for f in bm.faces:   # de bedrukte kant naar buiten (Blender x, y = horizontaal)
        f.normal_update(); c = f.calc_center_median()
        if f.normal.x * c.x + f.normal.y * c.y < 0: f.normal_flip()
    me = bpy.data.meshes.new('etiket'); bm.to_mesh(me); bm.free()
    m = bpy.data.materials.new('etiket'); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes['Principled BSDF']
    im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.abspath(ETIKET)); nt.links.new(im.outputs['Color'], bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value = 0.85; me.materials.append(m)
    et = bpy.data.objects.new('etiket', me); sc.collection.objects.link(et); et.parent = wortel

rand = bpy.data.objects.new('rand', None); sc.collection.objects.link(rand); rand.parent = wortel; rand.location = G(0, rand_y, 0)

bpy.context.view_layer.update()
pts = [o.matrix_world @ v.co for o in sc.objects if o.type == 'MESH' for v in o.data.vertices]
inh = 0.0; bodem = min(y for r, y in binnen); N = 600
for i in range(N): y = bodem + (i + 0.5) * (rand_y - bodem) / N; inh += math.pi * r_binnen(y) ** 2 * (rand_y - bodem) / N
print('MAAT %s: Ø %.1f x hoog %.1f mm, onderkant %.4f | inhoud tot de rand %.0f ml%s | driehoeken %d' % (S['naam'], (max(p.x for p in pts) - min(p.x for p in pts)) * 1000,
      (max(p.z for p in pts) - min(p.z for p in pts)) * 1000, min(p.z for p in pts), inh * 1e6, (', vulling %.0f ml' % vol_ml) if vol_ml else '',
      sum(len(p.vertices) - 2 for o in sc.objects if o.type == 'MESH' for p in o.data.polygons)))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=bool(ETIKET), export_normals=True, export_animations=False, export_extras=False)
print('geschreven', OUT)
