# blender -b -P tools/voer/zak.py -- <merk> <uit.glb>        merk: sensas | vandeneynde | dynamite | mosella
# Een gevulde, dichtgelaste zak witvisvoer (lokaas/amorce), zoals hij op de grond wordt neergelegd: plat liggend, voorkant
# (de bedrukking) naar boven, de bovenkant van de print naar -z (achter), zodat de tekst leesbaar is als je er van voren op kijkt.
# Vorm: Blender-stofsimulatie met druk. Een envelop van twee panelen (voor en achter, rondom aan elkaar; zijkanten = vouw)
# begint al bol met het volume van het voer (de drukinstelling van Blender houdt het beginvolume vast; het doelvolume zelf
# blies niets op) en zakt dan onder de zwaartekracht (+ hydrostatische druk) uit op de grond: lage stukken, ingesnoerde
# zijkanten, plooien bij de hoeken. 100 frames, ± 45 s per zak. Instelbaar via DRUK / DICHT / COMP / MASSA (omgeving).
# Daarna komen er boven en onder de platte gelaste naden (crimp) aan. Textuur: de echte bedrukking uit de productfoto
# (tools/voer/textuur.py: uitgeknipt, rechtgetrokken, glans gedempt), van bovenaf geprojecteerd en per rij/kolom
# genormaliseerd, zoals de foto van een gevulde zak ook genomen is.
# Assen: spel-assen (x rechts, y omhoog, z naar voren) -> Blender (x, -z, y); export met Y omhoog.
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector

ARG = sys.argv[sys.argv.index('--') + 1:]; MERK, OUT = ARG[0], ARG[1]
HIER = os.path.dirname(os.path.abspath(__file__))
# maten (meter): plat B x L inclusief naden; naad boven/onder; volume voer (liter) = gewicht / stortgewicht (± 0,45 kg/l)
ZAKKEN = {
    'sensas':      dict(B=0.200, L=0.350, nb=0.018, no=0.014, V=2.2, ruw=0.30),   # Sensas 3000 Gros Gardons 1 kg
    'vandeneynde': dict(B=0.265, L=0.420, nb=0.020, no=0.012, V=4.3, ruw=0.38),   # Van den Eynde Turbo Black 2 kg
    'dynamite':    dict(B=0.255, L=0.395, nb=0.020, no=0.012, V=3.9, ruw=0.32),   # Dynamite Big Fish River 1,8 kg
    'mosella':     dict(B=0.350, L=0.340, nb=0.012, no=0.010, V=5.4, ruw=0.25),   # Mosella XL Brème 2,5 kg (doorzichtig)
}
Z = ZAKKEN[MERK]; B, L, NB, NO = Z['B'], Z['L'], Z['nb'], Z['no']
LF = L - NB - NO                                   # gevuld deel
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
sc = bpy.context.scene
def P(x, y, z): return Vector((x, -z, y))

# ---------- envelop: voor- en achterpaneel, rand gedeeld ----------
STAP = 0.0075
nu, nv = max(16, round(B / STAP)), max(16, round(LF / STAP))
bm = bmesh.new(); rng = np.random.default_rng(7)
h0 = Z['V'] / 1000 * math.pi ** 2 / (8 * B * LF); z0 = h0 + 0.004     # begint al met het volume van het voer (de druk houdt het vast)
voor, achter = {}, {}
for j in range(nv + 1):
    for i in range(nu + 1):
        x, y = -B / 2 + B * i / nu, -LF / 2 + LF * j / nv
        rand_ = i in (0, nu) or j in (0, nv)
        b = math.sin(math.pi * i / nu) * math.sin(math.pi * j / nv)
        if rand_: voor[i, j] = achter[i, j] = bm.verts.new((x, y, z0))
        else:
            r = rng.normal(0, 0.0006, 2)
            voor[i, j] = bm.verts.new((x + r[0], y + r[1], z0 + h0 * b))
            achter[i, j] = bm.verts.new((x - r[1], y - r[0], z0 - h0 * b))
for j in range(nv):
    for i in range(nu):
        bm.faces.new((voor[i, j], voor[i + 1, j], voor[i + 1, j + 1], voor[i, j + 1]))
        bm.faces.new((achter[i, j + 1], achter[i + 1, j + 1], achter[i + 1, j], achter[i, j]))
bm.verts.index_update()
vidx_voor = {k: v.index for k, v in voor.items()}; vidx_achter = {k: v.index for k, v in achter.items()}
me = bpy.data.meshes.new('zak'); bm.to_mesh(me); bm.free()
zak = bpy.data.objects.new('zak', me); sc.collection.objects.link(zak)

# grond om op te liggen
bpy.ops.mesh.primitive_plane_add(size=3, location=(0, 0, 0)); grond = bpy.context.object
grond.modifiers.new('botsing', 'COLLISION'); grond.collision.thickness_outer = 0.001; grond.collision.cloth_friction = 20

cl = zak.modifiers.new('stof', 'CLOTH'); s = cl.settings
s.quality = 8; s.mass = float(os.environ.get('MASSA', 0.0004)); s.air_damping = 2.0
s.tension_stiffness = 60; s.compression_stiffness = float(os.environ.get('COMP', 2)); s.shear_stiffness = 10; s.bending_stiffness = 0.02
s.use_pressure = True; s.target_volume = Z['V'] / 1000; s.pressure_factor = float(os.environ.get('DRUK', 20)); s.uniform_pressure_force = 0.0
s.fluid_density = float(os.environ.get('DICHT', 0.45))                              # voer: hydrostatische druk -> de zak zakt uit
print('doelvolume', s.target_volume)
cl.collision_settings.use_collision = True; cl.collision_settings.distance_min = 0.0015
cl.collision_settings.use_self_collision = False
sc.frame_start, sc.frame_end = 1, 100; cl.point_cache.frame_start, cl.point_cache.frame_end = 1, 100
for f in range(1, 101):
    sc.frame_set(f)
    if f % 20 == 0:
        b_ = bmesh.new(); b_.from_object(zak, bpy.context.evaluated_depsgraph_get()); print('frame', f, 'volume (l): %.2f' % (b_.calc_volume() * 1000), 'hoogte %.3f' % max(v.co.z for v in b_.verts)); b_.free()
dg = bpy.context.evaluated_depsgraph_get()
uit = bpy.data.meshes.new_from_object(zak.evaluated_get(dg))
co = np.array([v.co[:] for v in uit.vertices])
uit.calc_loop_triangles(); vol = sum(Vector(co[t.vertices[0]]).dot(Vector(co[t.vertices[1]]).cross(Vector(co[t.vertices[2]]))) for t in uit.loop_triangles) / 6
print('maat na simulatie (m):', co.max(0) - co.min(0), 'onderkant', co[:, 2].min(), 'volume (l):', abs(vol) * 1000)
bpy.data.objects.remove(zak); bpy.data.objects.remove(grond)

# ---------- textuurcoordinaten: projectie van boven, per rij/kolom genormaliseerd ----------
VA, VB = NO / L, 1 - NB / L                        # het gevulde deel in de foto (v van onder naar boven)
def uvs(idx, achterkant):
    U, Vv = {}, {}
    for (i, j), k in idx.items():
        x, y = co[k, 0], co[k, 1]
        xl, xr = co[idx[0, j], 0], co[idx[nu, j], 0]; yo, yb = co[idx[i, 0], 1], co[idx[i, nv], 1]
        u = (x - xl) / (xr - xl); v = (y - yo) / (yb - yo)
        v = VA + (VB - VA) * v
        U[i, j] = ((1 - u) * 0.375 + 0.625, v) if achterkant else (u * 0.625, v)
    return U
UV_V, UV_A = uvs(vidx_voor, False), uvs(vidx_achter, True)

bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UV')
V = [bm.verts.new(c) for c in co]
def vlak(ks, uv):
    f = bm.faces.new([V[k] for k in ks])
    for l, t in zip(f.loops, uv): l[uvl].uv = t
    return f
for j in range(nv):
    for i in range(nu):
        q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
        vlak([vidx_voor[a] for a in q], [UV_V[a] for a in q])
        q = q[::-1]; vlak([vidx_achter[a] for a in q], [UV_A[a] for a in q])

# ---------- gelaste naden boven en onder: plat, naar buiten, iets hangend; twee laagjes (voor/achter) ----------
def naad(j, binnen_j, breedte, boven):
    rij = []
    for i in range(nu + 1):
        p = Vector(co[vidx_voor[i, j]]); q = (Vector(co[vidx_voor[i, binnen_j]]) + Vector(co[vidx_achter[i, binnen_j]])) / 2
        d = p - q; d.z *= 0.25; d.x *= 0.3; d.normalize()
        rij.append((p, d))
    NS = 4
    for laag, dz in ((0, 0.0004), (1, -0.0004)):
        pts = []
        for k in range(NS + 1):
            t = k / NS; r = []
            for (p, d) in rij:
                c = p + d * (breedte * t); c.z = max(0.0012, c.z + dz - 0.18 * (breedte * t) ** 1.0 * 0.6)
                r.append(bm.verts.new(c))
            pts.append(r)
        for k in range(NS):
            for i in range(nu):
                t0, t1 = k / NS, (k + 1) / NS
                def tv(i_, t):
                    u = i_ / nu
                    v = (VB + (1 - VB) * t) if boven else (VA - VA * t)
                    return (u * 0.625, v) if laag == 0 else ((1 - u) * 0.375 + 0.625, v)
                ks = [pts[k][i], pts[k][i + 1], pts[k + 1][i + 1], pts[k + 1][i]]
                uv = [tv(i, t0), tv(i + 1, t0), tv(i + 1, t1), tv(i, t1)]
                if (laag == 0) != boven: ks, uv = ks[::-1], uv[::-1]
                f = bm.faces.new(ks)
                for l, t in zip(f.loops, uv): l[uvl].uv = t
naad(nv, nv - 1, NB, True); naad(0, 1, NO, False)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

me = bpy.data.meshes.new('witvisvoer-' + MERK); bm.to_mesh(me); bm.free()
for p in me.polygons: p.use_smooth = True
o = bpy.data.objects.new('witvisvoer-' + MERK, me); sc.collection.objects.link(o)
# centreren op x=z=0, onderkant op y=0; Blender-y = -spel-z
c = np.array([v.co[:] for v in me.vertices]); mid = (c.max(0) + c.min(0)) / 2
for v in me.vertices: v.co = Vector((v.co.x - mid[0], v.co.y - mid[1], v.co.z - c[:, 2].min()))

m = bpy.data.materials.new('zak-' + MERK); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes['Principled BSDF']
t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(HIER, MERK + '.jpg'))
nt.links.new(t.outputs['Color'], bs.inputs['Base Color'])
bs.inputs['Roughness'].default_value = Z['ruw']; bs.inputs['Metallic'].default_value = 0.0
me.materials.append(m)
c = np.array([v.co[:] for v in me.vertices]); print('eindmaat (B x L x H, m):', (c.max(0) - c.min(0)).round(3))
o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_apply=True, use_selection=True,
                          export_image_format='JPEG', export_jpeg_quality=90)
print('klaar', OUT)
