# blender -b -P tools/curver/curver-handy-50l.py -- <dicht|open> <uit.glb>
# Curver Handy+ opbergbox 50 l, transparant (EAN 5412006789790, Curver-code 243819) — de bak waar de vissers hun spullen in doen.
# Bronnen: praxis.nl/…/5592514 (maten 60 x 40 x 29 cm, 50 l, clipdeksel; de productfoto's van praxis geven 403 voor
# niet-browsers, daar is niet omheen gewerkt), hubo.be/nl/p/curver-handy-opbergbox-50l-transparant/846520 (7 foto's,
# "transparant met grijze clipsluitingen", 60 x 40 x 29 cm) en binqer.nl (binnenmaat 51,5 x 32,7 x 26,5 cm, deksel transparant,
# grote foto 800 px). Foto's staan in tools/curver/foto/.
# Wat er op de foto's te zien is en hier gebouwd is:
#   - helder doorzichtig PP (heel licht melkig; dikke randen lijken wit) -> Transmission 1, IOR 1,49, lage ruwheid;
#     de dikke stapelrand en de dekselrand iets ruwer (melkiger), zoals op de foto's.
#   - bak loopt naar onderen iets smaller toe (nestbaar): boven 58 x 38,5 cm, onder 55,8 x 36,2 cm; afgeronde hoeken.
#   - verdikte stapel-/grijprand onder het deksel met paren verticale ribjes eronder; vier hoekvoeten (uitsparing onderaan).
#   - transparant deksel met omgezette rand, verlaagd middenveld met vijf rijen langwerpige ribbels; in de middelste rij het
#     merk in reliëf. Op de Curver-foto's is het merk te klein om te lezen (op binqer staat dezelfde mal met ALLIBERT, het
#     zustermerk); hier staat "curver" in reliëf in de middelste rij, in dezelfde stijl.
#   - twee grijze klemmen (24 cm breed) op de korte kanten: scharnier op de bak, plaat omhoog langs de dekselrand en een flap
#     over de bovenkant; in het midden een venster waar de lip van het deksel doorheen steekt (foto hubo s02).
# Nodes: 'bak', 'deksel', 'klem-links' (-x), 'klem-rechts' (+x) (lege pivot-nodes, de mesh zit in het kind '<naam>-vorm'). De klemmen draaien om hun scharnieras (evenwijdig aan z);
#   draai om de lokale z-as: rechts negatief = open (naar buiten/omlaag), links positief.
#   dicht : deksel erop, klemmen dicht.   open : klemmen 165 graden open, deksel eraf, schuin tegen de achterkant (-z).
# Assen: spel-assen (x rechts, y omhoog, z naar voren) -> Blender (x, -z, y); de glTF-export maakt er weer Y-omhoog van.
# Lange kant naar +z, bodem op y = 0, midden op x = z = 0 (bij 'open' staat de bak in het midden, het deksel erachter).
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector, Matrix

ARGS = sys.argv[sys.argv.index('--') + 1:]
MODUS, OUT = ARGS[0], ARGS[1]
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.curves, bpy.data.images):
    for d in list(coll): coll.remove(d)
sc = bpy.context.scene

def P(x, y, z): return Vector((x, -z, y))
C4 = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))   # spel -> Blender
C4i = C4.inverted()
def plaats(o, pos, hoek_x=0.0, hoek_z=0.0):
    """zet een object op spel-positie pos, gedraaid om de spel-x-as en daarna de spel-z-as (graden)."""
    M = Matrix.Translation(Vector(pos)) @ Matrix.Rotation(math.radians(hoek_z), 4, 'Z') @ Matrix.Rotation(math.radians(hoek_x), 4, 'X')
    o.matrix_world = C4 @ M @ C4i

# ---------- materialen ----------
def helder(naam, rough, tint=(0.955, 0.975, 1.0), trans=1.0):
    m = bpy.data.materials.new(naam); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*tint, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Transmission Weight'].default_value = trans; b.inputs['IOR'].default_value = 1.49
    b.inputs['Specular IOR Level'].default_value = 0.5
    m.use_backface_culling = True; return m
def ondoorzichtig(naam, kleur, rough):
    m = bpy.data.materials.new(naam); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*kleur, 1); b.inputs['Roughness'].default_value = rough
    m.use_backface_culling = True; return m
def lin(c): return tuple(((v / 255) / 12.92) if v / 255 <= 0.04045 else (((v / 255) + 0.055) / 1.055) ** 2.4 for v in c)
PP = helder('pp-helder', 0.06)                       # wanden, bodem, deksel-middenveld
PP_MAT = helder('pp-rand', 0.34, (0.93, 0.95, 0.97), 0.6)  # dikke randen: melkig wit (foto), minder doorzichtig
KLEM = ondoorzichtig('klem-grijs', lin((172, 175, 179)), 0.38)   # foto: grijs (150..165) met zachte glans

# ---------- afgeronde rechthoek met vast aantal punten (zodat ringen op elkaar passen) ----------
NL, NS, NC = 16, 10, 7           # segmenten: halve lange zijde, korte zijde, hoek
def rr(hx, hz, R):
    R = max(R, 0.0015); ax, az = hx - R, hz - R; pts = []
    pts += [(ax * i / NL, hz) for i in range(NL)]
    hoeken = [((ax, az), 90, 0), ((ax, -az), 0, -90), ((-ax, -az), -90, -180), ((-ax, az), 180, 90)]
    for hi, (c, a0, a1) in enumerate(hoeken):
        for j in range(NC + 1):
            a = math.radians(a0 + (a1 - a0) * j / NC); pts.append((c[0] + R * math.cos(a), c[1] + R * math.sin(a)))
        if hi == 0: pts += [(hx, az - 2 * az * i / NS) for i in range(1, NS)]
        if hi == 1: pts += [(ax - 2 * ax * i / (2 * NL), -hz) for i in range(1, 2 * NL)]
        if hi == 2: pts += [(-hx, -az + 2 * az * i / NS) for i in range(1, NS)]
    pts += [(-ax + ax * i / NL, hz) for i in range(1, NL)]
    return pts

def afronden(pts, k=4):
    """pts = [(n, y, straal)]: profielhoeken afronden met een kwadratische bezier."""
    uit = [np.array(pts[0][:2], float)]
    for i in range(1, len(pts) - 1):
        p0, p1, p2 = (np.array(p[:2], float) for p in pts[i - 1:i + 2]); r = pts[i][2]
        if r <= 0: uit.append(p1); continue
        d1, d2 = p0 - p1, p2 - p1; l1, l2 = np.linalg.norm(d1), np.linalg.norm(d2); d1 /= l1; d2 /= l2
        hk = math.acos(max(-1, min(1, float(d1 @ d2)))); t = min(r / math.tan(hk / 2), 0.45 * l1, 0.45 * l2)
        a, b = p1 + d1 * t, p1 + d2 * t
        for j in range(k + 1): s = j / k; uit.append((1 - s) ** 2 * a + 2 * (1 - s) * s * p1 + s * s * b)
    uit.append(np.array(pts[-1][:2], float)); return np.array(uit)

def loft(naam, prof, basis, mat_van_y, y_begin, y_eind, glad_hoek=38):
    """prof (n, y): ring = rr(basis(y) + n). Begin en eind gesloten met een waaier naar het midden."""
    verts, faces, ringen, fm = [], [], [], []
    for n, y in prof:
        hx, hz, R = basis(y); ring = []
        for (x, z) in rr(hx + n, hz + n, R + n): ring.append(len(verts)); verts.append(P(x, y, z))
        ringen.append(ring)
    for a, b, (n0, y0), (n1, y1) in zip(ringen[:-1], ringen[1:], prof[:-1], prof[1:]):
        m = mat_van_y(0.5 * (y0 + y1), 0.5 * (n0 + n1))
        for j in range(len(a)): faces.append((a[j], a[(j + 1) % len(a)], b[(j + 1) % len(a)], b[j])); fm.append(m)
    for ring, y, (n, _) in ((ringen[0], y_begin, prof[0]), (ringen[-1], y_eind, prof[-1])):
        c = len(verts); verts.append(P(0, y, 0)); m = mat_van_y(y, n)
        for j in range(len(ring)): faces.append((c, ring[(j + 1) % len(ring)], ring[j])); fm.append(m)
    me = bpy.data.meshes.new(naam); me.from_pydata(verts, [], faces)
    for p, m in zip(me.polygons, fm): p.material_index = m
    o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(glad_hoek))
    return o

# ---------- losse onderdelen (blokjes met afgeronde randen: ribjes, voeten, klemmen) ----------
def blok(bm, x0, x1, y0, y1, z0, z1, afr=0.0008, seg=2):
    r = bmesh.ops.create_cube(bm, size=1.0)['verts']
    c = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); s = (x1 - x0, y1 - y0, z1 - z0)
    for v in r:
        g = (v.co.x * s[0] + c[0], v.co.z * s[1] + c[1], -v.co.y * s[2] + c[2]); v.co = P(*g)
    if afr > 0:
        es = list({e for v in r for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=es + r, offset=min(afr, 0.45 * min(s)), segments=seg, affect='EDGES', profile=0.5)
def wig(bm, pts_xz, y0, y1, uit_boven, uit_onder, normaal):
    """ribje tegen een wand: dun plaatje, boven uit_boven en onder uit_onder van de wand af (normaal = (nx, nz))."""
    nx, nz = normaal; vs = []
    for (x, z) in pts_xz:
        for y, u in ((y0, uit_onder), (y1, uit_boven)):
            vs.append(bm.verts.new(P(x - nx * 0.002, y, z - nz * 0.002)))
            vs.append(bm.verts.new(P(x + nx * u, y, z + nz * u)))
    # vs: punt0 (onder-binnen, onder-buiten, boven-binnen, boven-buiten), punt1 idem
    a, b = vs[:4], vs[4:]
    for f in ((a[0], a[1], a[3], a[2]), (b[0], b[2], b[3], b[1]), (a[1], b[1], b[3], a[3]), (a[0], a[2], b[2], b[0]),
              (a[2], a[3], b[3], b[2]), (a[0], b[0], b[1], a[1])):
        bm.faces.new(f)
def mesh_uit(naam, bm, m, glad_hoek=35):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); me.materials.append(m)
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(glad_hoek))
    o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o); return o
def samenvoegen(doel, andere):
    with bpy.context.temp_override(active_object=doel, selected_editable_objects=[doel] + andere,
                                   object=doel, selected_objects=[doel] + andere):
        bpy.ops.object.join()
    return doel

# ================= de bak =================
Y_ONDER, Y_WAND, Y_RAND, Y_LIP = 0.010, 0.232, 0.266, 0.270
def bak_basis(y):            # buitenmaat van de wand (half), loopt naar onderen smaller (nestbaar)
    t = (y - Y_ONDER) / (Y_WAND - Y_ONDER)
    return 0.279 + 0.011 * t, 0.181 + 0.0105 * t, 0.040 + 0.006 * t
RAND = 0.0055                # stapelrand steekt zo ver buiten de wand uit
BAK = [(-0.014, Y_ONDER, 0), (0.0, Y_ONDER, 0.009), (0.0, Y_WAND, 0.0015), (RAND, Y_WAND + 0.003, 0.0012),
       (RAND, Y_RAND, 0.002), (0.0025, Y_LIP, 0.0015), (-0.0005, Y_LIP, 0.0015), (-0.0025, Y_RAND - 0.002, 0.001),
       (-0.0025, Y_ONDER + 0.0025, 0.005), (-0.016, Y_ONDER + 0.0025, 0)]

def bak():
    prof = afronden(BAK, 4)
    o = loft('bak', prof, bak_basis, lambda y, n: 1 if (y > Y_WAND + 0.001 and n > -0.002) else 0, Y_ONDER, Y_ONDER + 0.0025)
    o.data.materials.append(PP); o.data.materials.append(PP_MAT)
    # ribjes onder de stapelrand: paren bij de hoeken en in het midden (foto binqer: twee staande ribjes onder de rand)
    bm = bmesh.new(); y0, y1 = Y_WAND - 0.026, Y_WAND + 0.002
    hx, hz, _ = bak_basis(Y_WAND)
    def lang(x, kant):        # op de lange wand (kant = +1 voor, -1 achter)
        z = kant * (bak_basis(y1)[1]); wig(bm, [(x - 0.0015, z), (x + 0.0015, z)], y0, y1, RAND, 0.0, (0, kant))
    def kort(z, kant):
        x = kant * (bak_basis(y1)[0]); wig(bm, [(x, z - 0.0015), (x, z + 0.0015)], y0, y1, RAND, 0.0, (kant, 0))
    for k in (-1, 1):
        for x in (-0.215, -0.200, -0.015, 0.015, 0.200, 0.215): lang(x, k)
        for z in (-0.150, -0.137, 0.137, 0.150): kort(z, k)
    # hoekvoeten onder de bodem (op de foto's de uitsparing onderaan tussen de hoeken)
    vb = bmesh.new(); hx0, hz0, _ = bak_basis(Y_ONDER)
    def mm(a, b): return min(a, b), max(a, b)
    for sx in (-1, 1):
        for sz in (-1, 1):
            blok(vb, *mm(sx * (hx0 - 0.075), sx * (hx0 - 0.006)), 0.0, Y_ONDER + 0.002,
                 *mm(sz * (hz0 - 0.050), sz * (hz0 - 0.006)), afr=0.004, seg=3)
        blok(vb, -0.04, 0.04, 0.0, Y_ONDER + 0.002, *mm(sx * (hz0 - 0.030), sx * (hz0 - 0.006)), afr=0.004, seg=3)
    # scharnierblokjes voor de klemmen op de stapelrand (korte kanten)
    sb = bmesh.new()
    for sx in (-1, 1):
        xh = sx * (bak_basis(0.243)[0] + RAND)
        for z in (-0.124, 0.124):
            blok(sb, min(xh, xh + sx * 0.0085), max(xh, xh + sx * 0.0085), 0.2365, 0.2505, z - 0.006, z + 0.006, afr=0.0015)
    extra = [mesh_uit('ribjes', bm, PP), mesh_uit('voeten', vb, PP), mesh_uit('scharnier', sb, PP_MAT)]
    return samenvoegen(o, extra)

# ================= het deksel =================
# lokaal: oorsprong midden onder (onderkant dekselrand); dicht op y = 0,262
Y_DEK = 0.262
LHX, LHZ, LR = 0.301, 0.2015, 0.054
def dek_basis(y): return LHX, LHZ, LR
T = 0.0260                   # hoogte van de dekselrand tot de bovenkant van de rand
DEK = [(-0.034, T - 0.0015, 0), (-0.031, T - 0.0015, 0.0015), (-0.029, T, 0.0015), (0.0, T, 0.0045), (0.0006, 0.0, 0.0012),
       (-0.0024, 0.0, 0.0008), (-0.0024, T - 0.0035, 0.0015), (-0.0125, T - 0.0035, 0.001), (-0.0125, 0.0095, 0.0008),
       (-0.0150, 0.0095, 0.0008), (-0.0150, T - 0.0035, 0.001), (-0.030, T - 0.0035, 0)]
def deksel():
    prof = afronden(DEK, 4)
    o = loft('deksel', prof, dek_basis, lambda y, n: 1 if n > -0.031 else 0, T - 0.0015, T - 0.0035)
    o.data.materials.append(PP); o.data.materials.append(PP_MAT)
    bm = bmesh.new(); yp = T - 0.0015
    # vijf rijen langwerpige ribbels op het middenveld (foto: lange afgeronde staven, middelste rij met merk)
    for zc in (-0.118, -0.059, 0.059, 0.118):
        blok(bm, -0.222, 0.222, yp - 0.001, yp + 0.0035, zc - 0.016, zc + 0.016, afr=0.0016, seg=3)
    for sx in (-1, 1):
        blok(bm, min(sx * 0.165, sx * 0.222), max(sx * 0.165, sx * 0.222), yp - 0.001, yp + 0.0035, -0.016, 0.016, afr=0.0016, seg=3)
    # lip in het midden van de korte kanten (steekt door het venster van de klem)
    for sx in (-1, 1):
        blok(bm, min(sx * (LHX - 0.003), sx * (LHX + 0.0045)), max(sx * (LHX - 0.003), sx * (LHX + 0.0045)), 0.0045, 0.0205,
             -0.046, 0.046, afr=0.002, seg=2)
    extra = [mesh_uit('ribbels', bm, PP)]
    # merk in reliëf
    cu = bpy.data.curves.new('merk', 'FONT'); cu.body = 'curver'; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    cu.size = 0.052; cu.extrude = 0.0012; cu.bevel_depth = 0.0004; cu.bevel_resolution = 1
    t = bpy.data.objects.new('merk', cu); sc.collection.objects.link(t)
    t.location = P(0, yp + 0.0009, 0); bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(t.evaluated_get(dg))
    bpy.data.objects.remove(t); me.transform(Matrix.Translation(P(0, yp + 0.0009, 0)))
    me.materials.clear(); me.materials.append(PP_MAT)
    tm = bpy.data.objects.new('merk', me); sc.collection.objects.link(tm); extra.append(tm)
    return samenvoegen(o, extra)

# ================= de klemmen =================
# lokaal (rechter klem, +x): oorsprong op de scharnieras. Plaat omhoog, flap naar binnen (-x) over het deksel.
XH, YH = 0.3000, 0.2435
KB = 0.120                   # halve breedte (24 cm)
def klem(naam, kant):
    bm = bmesh.new()
    xi, xu = LHX + 0.0012 - XH, LHX + 0.0042 - XH          # plaat binnen/buiten (lokaal x)
    ytop = Y_DEK + T - YH                                  # flap ligt op de dekselrand
    def b(x0, x1, y0, y1, z0, z1, afr=0.0009): blok(bm, x0, x1, y0, y1, z0, z1, afr)
    b(xi, xu, 0.0, ytop + 0.0022, -KB, -0.048)              # plaat links van het venster
    b(xi, xu, 0.0, ytop + 0.0022, 0.048, KB)                # plaat rechts
    b(xi, xu, 0.0, 0.0125, -0.050, 0.050)                   # onderstrook onder het venster
    b(xi, xu, ytop - 0.003, ytop + 0.0022, -0.050, 0.050)   # bovenstrook
    b(-0.020, xu, ytop, ytop + 0.0022, -KB, KB, 0.0011)     # flap over de dekselrand
    b(-0.020, -0.0165, ytop - 0.0018, ytop + 0.0022, -KB + 0.004, KB - 0.004)   # neusje dat achter de rand haakt
    for zz in (-0.092, -0.068, 0.068, 0.092):               # verstevigingsribjes aan de buitenkant
        b(xu - 0.0005, xu + 0.0018, 0.004, ytop - 0.002, zz - 0.0012, zz + 0.0012, 0.0005)
    # scharnierbus
    r = bmesh.ops.create_cone(bm, cap_ends=True, segments=18, radius1=0.0042, radius2=0.0042, depth=2 * (KB - 0.012))['verts']
    # create_cone ligt langs Blender-z; draaien naar spel-z (= Blender -y)
    bmesh.ops.transform(bm, matrix=Matrix.Rotation(math.radians(90), 4, 'X'), verts=r, space=Matrix.Identity(4))
    o = mesh_uit(naam, bm, KLEM)
    if kant < 0:   # spiegel voor de linker klem
        o.data.transform(Matrix.Scale(-1, 4, Vector((1, 0, 0)))); o.data.flip_normals()
    return o

# ---------- in elkaar zetten ----------
o_bak = bak()
o_dek = deksel(); o_kr = klem('klem-rechts', 1); o_kl = klem('klem-links', -1)
if MODUS == 'dicht':
    plaats(o_dek, (0, Y_DEK, 0)); plaats(o_kr, (XH, YH, 0)); plaats(o_kl, (-XH, YH, 0))
else:
    OPEN = 165
    plaats(o_kr, (XH, YH, 0), hoek_z=-OPEN); plaats(o_kl, (-XH, YH, 0), hoek_z=OPEN)
    # deksel op zijn lange kant tegen de achterkant (-z) van de bak, bovenkant naar buiten, 72 graden schuin
    a = 72; s, c = math.sin(math.radians(a)), math.cos(math.radians(a))
    y_laag = LHZ * s                                       # laagste punt (achterste rand van de dekselrand) op y = 0
    z_raak = -(bak_basis(Y_RAND)[1] + RAND) - 0.0015       # raakt de stapelrand van de bak
    zn = z_raak - c * ((Y_RAND + 0.002 - y_laag) / s)
    plaats(o_dek, (0, y_laag + 0.0005, zn), hoek_x=-a)
# Elke node is een leeg object (pivot) met de vorm als kind: gltf-transform quantize verschuift/schaalt de mesh-node,
# zo blijft de pivot (scharnieras van de klemmen, onderkant van het deksel) toch op zijn plek.
for o in (o_bak, o_dek, o_kr, o_kl):
    naam = o.name; o.name = naam + '-vorm'; o.data.name = naam
    e = bpy.data.objects.new(naam, None); sc.collection.objects.link(e); e.matrix_world = o.matrix_world.copy()
    o.parent = e; o.matrix_parent_inverse = Matrix.Identity(4); o.matrix_basis = Matrix.Identity(4)

bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=False)
b = [o.matrix_world @ Vector(v) for o in (o_bak,) for v in o.bound_box]
print('BAK', [round(min(v[i] for v in b), 4) for i in range(3)], [round(max(v[i] for v in b), 4) for i in range(3)])
