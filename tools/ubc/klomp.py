# blender -b --factory-startup -P tools/ubc/klomp.py -- <uit.glb>
# Een zwarte Zweedse klomp naar de Husta 500 (Paul 1-12: "zwarte klompen voor Wim, maatje 44"), op ware grootte (meter, één linkerklomp):
#   - zwart glad leer (bovenwerk), dichte hiel, geen bandje of gaatjes; binnenkant licht (de voering op de productfoto);
#   - een zwarte PU-loopzool die de vorm van een houten klompzool heeft: dik hielblok, een inham onder de wreef, een bal die plat ligt en
#     een neus die iets omhoog loopt; rondom op de rand een rij lichte stiksels (de spijkertjes/steken op de foto);
#   - maat 44: buitenlengte 290 mm (zelfde maat als een gelijke Zweedse klomp, Gevavi 900 maat 44: lengte 290 mm; Husta geeft zelf geen
#     maten), breedte bij de bal 110 mm. Hoogten van de zijfoto (Husta 500 bij Aworkx, schaal uit de lengte): hiel 115 mm, wreef 125 mm,
#     neus 75 mm, zool bij de hiel 45 mm en bij de bal 25 mm.
# Oorsprong: midden onder de hiel; de neus wijst naar -Y (Blender), na export naar +Z in glTF (de voorkant van de Cocks).
import bpy, bmesh, sys, math
from mathutils import Vector
OUT = sys.argv[sys.argv.index('--') + 1]
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
L, BAL = 0.290, 0.110   # buitenlengte en breedte bij de bal (maat 44)
N_T, N_RL, N_RZ = 24, 14, 12                    # doorsneden over de lengte, punten per doorsnede (leer, zool): zo licht als een sneaker (± 2300 driehoeken)

def smooth(a, b, t): t = min(max((t - a) / (b - a), 0), 1); return t * t * (3 - 2 * t)
def lerp(pts, t):
    """door (t, waarde)-paren, recht tussen de punten en dan uitgevlakt over ±6 % van de lengte (geen knikken of bulten)"""
    def recht(t):
        t = min(max(t, 0), 1)
        for (t0, v0), (t1, v1) in zip(pts, pts[1:]):
            if t <= t1: return v0 + (v1 - v0) * (t - t0) / (t1 - t0)
        return pts[-1][1]
    return sum(recht(t + 0.012 * k) for k in range(-5, 6)) / 11
# halve breedte van de zool (t: 0 = hiel, 1 = neus); de hiel en de neus rond (bovenaanzicht), maar niet spits: daar sluit een kap
HALF = [(0, 0.038), (0.15, 0.042), (0.38, 0.041), (0.62, BAL / 2), (0.80, 0.052), (0.93, 0.042), (1, 0.030)]
def half(t):
    w = lerp(HALF, t)
    if t < 0.07: w *= 0.55 + 0.45 * math.sqrt(max(0.0, 1 - ((0.07 - t) / 0.07) ** 2))
    if t > 0.90: w *= 0.45 + 0.55 * math.sqrt(max(0.0, 1 - ((t - 0.90) / 0.10) ** 2))
    return w
ZB = lambda t: lerp([(0, 0), (0.70, 0), (1, 0.024)], t)                      # onderkant: plat tot de bal, dan loopt de neus op (de "afrol" van een klompzool; zo ligt het laagste punt onder de bal, zoals bij de sneaker)
ZS = lambda t: lerp([(0, 0.045), (0.30, 0.042), (0.62, 0.025), (0.84, 0.025), (1, 0.033)], t)   # bovenkant zool (de rand)
ZU = lambda t: 0.135 - 0.007 * t / 0.4 if t < 0.4 else 0.128 - 0.074 * ((t - 0.4) / 0.6) ** 1.7  # bovenkant leer
Y = lambda t: -t * L

def doorsnede_mesh(naam, sectie, n_t=N_T):
    """Een gesloten vorm uit doorsneden: sectie(t) geeft een gesloten ring punten (x, z); de eind worden met een waaier dichtgemaakt."""
    bm = bmesh.new(); ringen = []
    for i in range(n_t + 1):
        t = i / n_t; ringen.append([bm.verts.new((x, Y(t), z)) for x, z in sectie(t)])
    for a, b in zip(ringen, ringen[1:]):
        n = len(a)
        for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    for ring, om in ((ringen[0], True), (ringen[-1], False)):
        c = bm.verts.new(sum((v.co for v in ring), Vector()) / len(ring)); n = len(ring)
        for k in range(n): bm.faces.new((c, ring[(k + 1) % n], ring[k]) if om else (c, ring[k], ring[(k + 1) % n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(naam, me); bpy.context.scene.collection.objects.link(o); return o

def zool_sectie(t):
    w = half(t) + 0.003; zb, zs = ZB(t), ZS(t); r = min(0.008, (zs - zb) / 2.5); pts = []
    # een afgeronde rechthoek: onder plat, opzij recht, boven de rand
    for k in range(N_RZ):
        a = 2 * math.pi * k / N_RZ; cx, cz = math.cos(a), math.sin(a)
        x = math.copysign(max(abs(cx) ** 0.25, 1e-3), cx) * w if abs(cx) > 1e-6 else 0.0
        z = (zb + zs) / 2 + math.copysign(abs(cz) ** 0.25, cz) * (zs - zb) / 2
        pts.append((x, z))
    return pts
def leer_sectie(t):
    w = half(t) - 0.001; zs, zu = ZS(t) - 0.008, ZU(t); pts = []
    # boven een ronde boog (superellips, wat hoekig zoals een klomp), onder dicht net in de zool
    for k in range(N_RL):
        a = 2 * math.pi * k / N_RL; cx, cz = math.cos(a), math.sin(a)
        if cz >= 0: x = math.copysign(abs(cx) ** 0.7, cx) * w; z = zs + (zu - zs) * abs(cz) ** 0.55
        else: x = cx * w; z = zs + cz * 0.004
        pts.append((x, z))
    return pts

def mat(naam, kleur, rough, metal=0.0):
    m = bpy.data.materials.new(naam); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*[c ** 2.2 for c in kleur], 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; return m
LEER, VOERING, ZOOL, STIK = mat('klomp_leer', (0.07, 0.07, 0.075), 0.38), mat('klomp_voering', (0.36, 0.37, 0.38), 0.8), mat('klomp_zool', (0.10, 0.10, 0.10), 0.85), mat('klomp_stiksel', (0.78, 0.78, 0.74), 0.7)
zool = doorsnede_mesh('zool', zool_sectie)
leer = doorsnede_mesh('leer', leer_sectie)

def boolean(o, snij, mats, op='DIFFERENCE'):
    m = o.modifiers.new('b', 'BOOLEAN'); m.object = snij; m.operation = op; m.solver = 'EXACT'
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='b'); bpy.data.objects.remove(snij)
    o.data.materials.clear(); [o.data.materials.append(x) for x in mats]   # de snijvorm laat een leeg materiaalvak achter
    for p in o.data.polygons: p.material_index = 0

# de inham onder de wreef: tussen het hielblok en de bal ligt de zool 20 mm hoger (de "brug" van een klompzool)
bpy.ops.mesh.primitive_cube_add(size=1); k = bpy.context.object; k.scale = (0.14, 0.075, 0.040); k.location = (0, Y(0.43), 0.0)
k.rotation_euler = (math.radians(-4), 0, 0); boolean(zool, k, [ZOOL])
# de instap: alles van het leer boven de rand weg, van de hiel tot 42 % van de lengte (daar begint de dichte kap over de wreef).
# De rand ligt bij de hiel op 113 mm en loopt naar de wreef op tot 120 mm (zijfoto); vooraan loopt hij recht dwars (langs een doorsnede).
RAND = lambda t, x: 0.113 + 0.007 * t / 0.42
bm = bmesh.new(); bm.from_mesh(leer.data)
gebied = lambda f: f.calc_center_median().y > Y(0.46)
g = [f for f in bm.faces if gebied(f)]; vs = list({v for f in g for v in f.verts}); es = list({e for f in g for e in f.edges})
k_ = 0.007 / (0.42 * L)   # eerst langs de schuine rand snijden, dan is de rand recht in plaats van getand
bmesh.ops.bisect_plane(bm, geom=vs + es + g, plane_co=(0, 0, 0.113), plane_no=Vector((0, k_, 1)).normalized())
weg = [f for f in bm.faces if (lambda c: c.y > Y(0.44) and c.z > RAND(-c.y / L, c.x))(f.calc_center_median())]
bmesh.ops.delete(bm, geom=weg, context='FACES'); bm.to_mesh(leer.data); bm.free()
leer.data.materials.append(LEER); leer.data.materials.append(VOERING)
# het leer dik maken (2,5 mm), de binnenkant krijgt de voering
md = leer.modifiers.new('s', 'SOLIDIFY'); md.thickness = 0.0025; md.offset = -1; md.material_offset = 1; md.use_rim = True
bpy.context.view_layer.objects.active = leer; bpy.ops.object.modifier_apply(modifier='s')
# buiten leer, binnen voering: per vlak naar de kant waar de normaal heen wijst (van de as van de leest af = buiten)
for p in leer.data.polygons:
    c = p.center; t = min(max(-c.y / L, 0), 1); as_ = Vector((0, c.y if abs(p.normal.y) < 0.6 else -L / 2, ZS(t) + 0.3 * (ZU(t) - ZS(t))))   # de kappen voor en achter: naar het midden
    p.material_index = 0 if p.normal.dot(c - as_) > 0 else 1
# een binnenzool (voetbed) zodat je in de klomp geen gat ziet
fb = doorsnede_mesh('voetbed', lambda t: [(math.cos(2 * math.pi * k / 8) * (half(t) - 0.006), ZS(t) - 0.004 + max(0, math.sin(2 * math.pi * k / 8)) * 0.003) for k in range(8)], 12)

fb.data.materials.append(VOERING)

# de stiksels: korte lichte streepjes rondom op de zoolrand, net buiten de zool
bm = bmesh.new(); stap = 0.0075; t = 0.01
omtrek = []
for kant in (1, -1):
    for i in range(400):
        tt = i / 399; omtrek.append((kant, tt))
def punt(kant, tt): return Vector((kant * (half(tt) + 0.0034), Y(tt), ZS(tt) - 0.010))
for kant in (1, -1):
    s, vorige = 0.0, punt(kant, 0.04)
    for i in range(1, 400):
        tt = 0.04 + 0.92 * i / 399; p = punt(kant, tt); s += (p - vorige).length; vorige = p
        if s >= stap:
            s = 0.0; q = punt(kant, min(tt + 0.012, 0.97)); r = (q - p).normalized() * 0.0035; n = Vector((kant, 0, 0)) * 0.0003
            h = Vector((0, 0, 0.0008)); vs = [bm.verts.new(p + n - h), bm.verts.new(p + r + n - h), bm.verts.new(p + r + n + h), bm.verts.new(p + n + h)]
            bm.faces.new(vs if kant > 0 else vs[::-1])
me = bpy.data.meshes.new('stiksel'); bm.to_mesh(me); bm.free(); st = bpy.data.objects.new('stiksel', me); bpy.context.scene.collection.objects.link(st); st.data.materials.append(STIK)

# samenvoegen tot één klomp, glad tekenen waar het rond is
bpy.ops.object.select_all(action='DESELECT')
for o in (leer, zool, fb, st): o.select_set(True)
bpy.context.view_layer.objects.active = leer; bpy.ops.object.join(); k = bpy.context.object; k.name = 'klomp'
for p in k.data.polygons: p.use_smooth = True
k.data.set_sharp_from_angle(angle=math.radians(50)) if hasattr(k.data, 'set_sharp_from_angle') else None
co = [v.co for v in k.data.vertices]; lo = [min(c[i] for c in co) for i in range(3)]; hi = [max(c[i] for c in co) for i in range(3)]
print('KLOMP maat (m) breed %.3f lang %.3f hoog %.3f, vlakken %d' % (hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], len(k.data.polygons)))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_apply=True)
print('KLAAR', OUT)
