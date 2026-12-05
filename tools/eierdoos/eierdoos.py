# Eierdoos van 6 eieren (5-12, wachtrij nr. 15): de gewone Franse doos van grijs geperst karton (pulp), 2 x 3, met klapdeksel en zes bruine eieren.
#   blender -b --factory-startup -P tools/eierdoos/eierdoos.py -- <pulp.png> <uit.glb>
# Maten (mm): dicht 155 x 104 x 69 (lengte x breedte x hoogte; Hartmann-dozen: breedte 104, hoogte 69), vakken 50 x 50, rand op 38 mm,
#   pulp 2 mm dik, in het midden twee kegeltjes tot 60 mm (die steunen het deksel, zoals in een echte doos). Ei: 57 x 44 mm (maat M, ± 60 g),
#   met de punt omlaag in het vakje (dat doe je met eieren).
# Bouw: het bakje en het deksel zijn elk een hoogteveld (een raster met per punt een hoogte) dat met Solidify 2 mm dik wordt; vlakke delen
#   worden samengevoegd (Decimate planar) om driehoeken te sparen. De textuur (pulp, tools/eierdoos/textuur.py) ligt er van drie kanten op
#   (per vlak de kant waar het meest naar wijst), zo rekt hij niet uit op de steile wanden.
# Knopen: "eierdoos" (wortel), "bakje" (mesh), "deksel" (scharnier op de achterste bovenrand; openen = deksel.rotation.x negatief in three.js,
#   -1,9 rad = 110 graden open, -2,6 = bijna plat), "deksel-vorm" (mesh), "plek-1" .. "plek-6" (leeg: waar de punt van het ei rust, +y omhoog;
#   1-3 voor, 4-6 achter, van links naar rechts), met daaronder "ei-1" .. "ei-6" (mesh, één gedeelde vorm: een ei weghalen = verbergen).
# Assen: spel-assen (x rechts, y omhoog, z naar voren) -> Blender (x, -z, y); voorkant +z, de lange kant langs x.
import bpy, bmesh, sys, math, os
TEX, OUT = sys.argv[sys.argv.index('--') + 1:][:2]
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sc = bpy.context.scene
def G(x, y, z): return (x, -z, y)

L, B, RAND, DIK = 0.155, 0.104, 0.038, 0.002
KOL, RIJ, VAK = 3, 2, 0.050
CUPS = [((i - (KOL - 1) / 2) * VAK, (j - (RIJ - 1) / 2) * VAK) for j in range(RIJ) for i in range(KOL)]
POSTEN = [((i + 0.5 - (KOL - 1) / 2) * VAK, 0.0) for i in range(KOL - 1)]
R_CUP, DIEP = 0.0235, RAND - DIK                                  # vakje: straal aan de bovenkant, diepte tot de bodem (2 mm boven de vloer)
def y_bak(x, z):
    """Hoogte van de bovenkant van het pulpvel van het bakje."""
    d = min(math.hypot(x - cx, z - cz) for cx, cz in CUPS)
    y = DIK + DIEP * min(1.0, (d / R_CUP) ** 2.3)
    for px, pz in POSTEN:
        dp = math.hypot(x - px, z - pz); y = max(y, RAND + 0.022 * max(0.0, 1 - dp / 0.010) ** 0.9 if dp < 0.010 else y)
    return min(y, RAND + 0.022)
DL, DB, TOP = L + 0.002, B + 0.002, 0.069                          # deksel iets groter, bovenkant op 69 mm
def y_deksel(x, z):
    """Hoogte van de bovenkant van het deksel (gesloten, in de assen van de doos)."""
    e = min(DL / 2 - abs(x), DB / 2 - abs(z))                      # afstand tot de rand
    if e < 0.003: return RAND + DIK
    t = min(1.0, (e - 0.003) / 0.007); t = t * t * (3 - 2 * t)
    return RAND + DIK + (TOP - RAND - DIK) * t

def veld(naam, f, lx, lz, stap, ox=0.0, oz=0.0):
    nx, nz = int(round(lx / stap)) + 1, int(round(lz / stap)) + 1
    bm = bmesh.new(); V = [[bm.verts.new(G(-lx / 2 + lx * i / (nx - 1) + ox, f(-lx / 2 + lx * i / (nx - 1), -lz / 2 + lz * j / (nz - 1)), -lz / 2 + lz * j / (nz - 1) + oz)) for i in range(nx)] for j in range(nz)]
    for j in range(nz - 1):
        for i in range(nx - 1): bm.faces.new((V[j + 1][i], V[j + 1][i + 1], V[j][i + 1], V[j][i]))   # normaal omhoog
    me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers): o.modifiers.remove(m)
    d = o.modifiers.new('vlak', 'DECIMATE'); d.decimate_type = 'DISSOLVE'; d.angle_limit = math.radians(1.5)
    if o.name == 'bakje': c = o.modifiers.new('minder', 'DECIMATE'); c.decimate_type = 'COLLAPSE'; c.ratio = 0.45   # de vakjes: de helft van de punten is genoeg
    s = o.modifiers.new('dik', 'SOLIDIFY'); s.thickness = DIK; s.offset = -1.0; s.use_even_offset = True
    t = o.modifiers.new('drie', 'TRIANGULATE')
    dg = bpy.context.evaluated_depsgraph_get(); me2 = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); old = o.data; o.data = me2; bpy.data.meshes.remove(old); me2.name = naam
    # textuur van drie kanten (10 cm per herhaling)
    bm = bmesh.new(); bm.from_mesh(me2); uv = bm.loops.layers.uv.new('UVMap')
    for fc in bm.faces:
        n = fc.normal; ax = max(range(3), key=lambda k: abs(n[k]))
        for l in fc.loops:
            c = l.vert.co; l[uv].uv = ((c.x, c.y) if ax == 2 else (c.y, c.z) if ax == 0 else (c.x, c.z)); l[uv].uv = (l[uv].uv[0] / 0.1, l[uv].uv[1] / 0.1)
        fc.smooth = True
    bm.to_mesh(me2); bm.free(); me2.set_sharp_from_angle(angle=math.radians(50))
    return o

pulp = bpy.data.materials.new('pulp'); pulp.use_nodes = True; nt = pulp.node_tree; bs = nt.nodes['Principled BSDF']
im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.abspath(TEX)); nt.links.new(im.outputs['Color'], bs.inputs['Base Color'])
bs.inputs['Roughness'].default_value = 0.95
schaal = bpy.data.materials.new('eierschaal'); schaal.use_nodes = True; b2 = schaal.node_tree.nodes['Principled BSDF']
b2.inputs['Base Color'].default_value = (0.56, 0.31, 0.16, 1); b2.inputs['Roughness'].default_value = 0.55

wortel = bpy.data.objects.new('eierdoos', None); sc.collection.objects.link(wortel)
bak = veld('bakje', y_bak, L, B, 0.003); bak.parent = wortel; bak.data.materials.append(pulp)
sch = bpy.data.objects.new('deksel', None); sc.collection.objects.link(sch); sch.parent = wortel; sch.location = G(0, RAND, -DB / 2)
dk = veld('deksel-vorm', lambda x, z: y_deksel(x, z) - RAND, DL, DB, 0.004, 0.0, DB / 2); dk.parent = sch; dk.data.materials.append(pulp)

# het ei: 57 mm lang, 44 mm dik, de punt (smalle kant) onder
EL, ER, SEG, RING = 0.057, 0.022, 16, 12
def ei_r(t): return math.sin(t) * (1 - 0.11 * math.cos(t))
mx = max(ei_r(k * math.pi / 400) for k in range(401))
prof = [(ER * ei_r(math.pi * k / RING) / mx, EL / 2 * (1 - math.cos(math.pi * k / RING))) for k in range(RING + 1)]
bm = bmesh.new(); ringen = []
for r, y in prof:
    ringen.append([bm.verts.new(G(0, y, 0))] if r < 1e-6 else [bm.verts.new(G(r * math.cos(2 * math.pi * j / SEG), y, r * math.sin(2 * math.pi * j / SEG))) for j in range(SEG)])
for a, b in zip(ringen, ringen[1:]):
    if len(a) == 1: [bm.faces.new((a[0], b[(j + 1) % SEG], b[j])) for j in range(SEG)]
    elif len(b) == 1: [bm.faces.new((a[j], a[(j + 1) % SEG], b[0])) for j in range(SEG)]
    else: [bm.faces.new((a[j], a[(j + 1) % SEG], b[(j + 1) % SEG], b[j])) for j in range(SEG)]
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
for f in bm.faces: f.smooth = True
ei = bpy.data.meshes.new('ei'); bm.to_mesh(ei); bm.free(); ei.materials.append(schaal)
# hoe diep zakt het ei in het vakje: de laagste stand waarbij de onderkant van het ei nergens door het vel van het bakje gaat
fijn = [(ER * ei_r(math.pi * k / 200) / mx, EL / 2 * (1 - math.cos(math.pi * k / 200))) for k in range(101)]   # onderste helft
def cup_y(d): return DIK + DIEP * min(1.0, (d / R_CUP) ** 2.3)
ZAK = max(cup_y(r) - y for r, y in fijn) + 0.0005
for n, (cx, cz) in enumerate(CUPS, 1):
    p = bpy.data.objects.new('plek-%d' % n, None); sc.collection.objects.link(p); p.parent = wortel; p.location = G(cx, ZAK, cz)
    e = bpy.data.objects.new('ei-%d' % n, ei); sc.collection.objects.link(e); e.parent = p

# controle: maat dicht, ruimte tussen ei en deksel (onderkant van het pulpvel), driehoeken
bpy.context.view_layer.update()
pts = [o.matrix_world @ v.co for o in sc.objects if o.type == 'MESH' for v in o.data.vertices]
ruimte = min(y_deksel(cx + r * math.cos(a), cz + r * math.sin(a)) - DIK - (ZAK + y) for cx, cz in CUPS for r, y in prof for a in [k * math.pi / 8 for k in range(16)])
print('MAAT eierdoos dicht: %.1f x %.1f x hoog %.1f mm, onderkant %.4f | ei-punt op %.1f mm, ei-top op %.1f mm, kleinste ruimte ei-deksel %.1f mm | driehoeken bakje %d deksel %d ei %d (x6)' % (
    (max(p.x for p in pts) - min(p.x for p in pts)) * 1000, (max(p.y for p in pts) - min(p.y for p in pts)) * 1000, (max(p.z for p in pts) - min(p.z for p in pts)) * 1000, min(p.z for p in pts),
    ZAK * 1000, (ZAK + EL) * 1000, ruimte * 1000, len(bak.data.polygons), len(dk.data.polygons), len(ei.polygons)))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=True, export_normals=True, export_animations=False, export_extras=False)
print('geschreven', OUT)
