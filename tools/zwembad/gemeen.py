# Gedeelde hulpjes voor de Blender-scripts van het zwembad (robot.py, kabel.py, voeding.py).
# Assen: spel-assen (x rechts, y omhoog, z naar voren) -> Blender (x, -z, y); de glTF-export maakt er weer Y-omhoog van.
import bpy, bmesh, math, os
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

HIER = os.path.dirname(os.path.abspath(__file__))
sc = bpy.context.scene

def leeg():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for coll in (bpy.data.meshes, bpy.data.armatures, bpy.data.actions, bpy.data.materials, bpy.data.images):
        for d in list(coll): coll.remove(d)

def P(x, y, z): return Vector((x, -z, y))
C4 = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))   # spel -> Blender
C4i = C4.inverted()
def naar_blender(Mg): return C4 @ Mg @ C4i

def lin(h):
    """'#rrggbb' (sRGB) -> lineair rgb voor Blender."""
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)

def mat(naam, kleur, rough=0.5, beeld=None, normaal=None, metaal=0.0, emissie=None):
    m = bpy.data.materials.new(naam); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*lin(kleur), 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metaal
    if beeld:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(HIER, beeld))
        nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if normaal:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(HIER, normaal))
        t.image.colorspace_settings.name = 'Non-Color'
        nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs['Color'], nm.inputs['Color'])
        nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    if emissie:
        b.inputs['Emission Color'].default_value = (*lin(emissie[0]), 1); b.inputs['Emission Strength'].default_value = emissie[1]
    m.use_backface_culling = True
    return m

def maak(naam, verts, faces, m, uvs=None, glad=True, ouder=None):
    """verts in spel-coördinaten; uvs per vertex (optioneel)."""
    me = bpy.data.meshes.new(naam)
    me.from_pydata([P(*v) for v in verts], [], [tuple(f) for f in faces])
    if uvs is not None:
        uvl = me.uv_layers.new(name='UVMap')
        for poly in me.polygons:
            for li in poly.loop_indices: uvl.data[li].uv = uvs[me.loops[li].vertex_index]
    if isinstance(m, list):
        for mm in m: me.materials.append(mm)
    else: me.materials.append(m)
    if glad: me.shade_smooth()
    o = bpy.data.objects.new(naam, me); sc.collection.objects.link(o)
    if ouder: o.parent = ouder
    return o

def normalen(o, binnen=False):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if binnen: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free()

def glad_hoek(o, hoek=40):
    """scherpe randen hard, de rest glad (normals per hoek)."""
    try:
        bpy.context.view_layer.objects.active = o; o.select_set(True)
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(hoek))
        o.select_set(False)
    except Exception as e:
        print('shade_smooth_by_angle', e)

def uv_doos(o, schaal=0.1):
    """box-projectie per vlak (u, v uit de twee assen loodrecht op de grootste normaal-component), spel-assen."""
    me = o.data
    if not me.uv_layers: me.uv_layers.new(name='UVMap')
    uvl = me.uv_layers[0]
    for poly in me.polygons:
        n = poly.normal; g = Vector((n.x, n.z, -n.y))       # blender -> spel
        a = max(range(3), key=lambda i: abs(g[i]))
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co; s = (v.x, v.z, -v.y)
            if a == 0: uv = (s[2], s[1])
            elif a == 1: uv = (s[0], s[2])
            else: uv = (s[0], s[1])
            uvl.data[li].uv = (uv[0] / schaal, uv[1] / schaal)

# ---------- vormen ----------
def sectie(hw, y0, y1, n, M, taper=0.0, taper_onder=0.0):
    yc, h = (y0 + y1) / 2, (y1 - y0) / 2; pts = []
    for j in range(M):
        t = 2 * math.pi * j / M; c, s = math.cos(t), math.sin(t)
        x = hw * math.copysign(abs(c) ** (2 / n), c); y = yc + h * math.copysign(abs(s) ** (2 / n), s)
        f = (y - yc) / h if h > 0 else 0
        x *= 1 - taper * max(0.0, f) - taper_onder * max(0.0, -f)
        pts.append((x, y))
    return pts

def kop(z_eind, richting, rr, hw, y0, y1, k=5):
    """stations die de doorsnede afronden naar een eind-vlak op z_eind (richting +1 = voor, -1 = achter)."""
    st = []
    for i in range(k + 1):
        phi = math.pi / 2 * i / k; d = rr * (1 - math.cos(phi)); z = z_eind - richting * rr * (1 - math.sin(phi))
        st.append((z, hw - d, y0 + d, y1 - d))
    return st

def loft(naam, stations, m, n=3.0, M=48, taper=0.0, taper_onder=0.0, vervorm=None, uvschaal=None, glad=True):
    """doorsneden (superellips) langs z. stations: [(z, hw, y0, y1)] van voor naar achter of andersom."""
    verts, faces, ringen = [], [], []
    for (z, hw, y0, y1) in stations:
        ring = []
        for (x, y) in sectie(hw, y0, y1, n, M, taper, taper_onder):
            ring.append(len(verts)); verts.append([x, y, z])
        ringen.append(ring)
    for a, b in zip(ringen[:-1], ringen[1:]):
        for j in range(M): faces.append((a[j], a[(j + 1) % M], b[(j + 1) % M], b[j]))
    for ring, (z, hw, y0, y1) in ((ringen[0], stations[0]), (ringen[-1], stations[-1])):
        c = len(verts); verts.append([0, (y0 + y1) / 2, z])
        for j in range(M): faces.append((c, ring[(j + 1) % M], ring[j]))
    if vervorm:
        for v in verts: v[:] = vervorm(*v)
    o = maak(naam, verts, faces, m, glad=glad); normalen(o)
    if uvschaal: uv_doos(o, uvschaal)
    return o

def catmull(pts, k=8):
    pts = [np.array(p, float) for p in pts]; uit = []
    for i in range(len(pts) - 1):
        p0 = pts[max(i - 1, 0)]; p1, p2 = pts[i], pts[i + 1]; p3 = pts[min(i + 2, len(pts) - 1)]
        for j in range(k):
            t = j / k
            uit.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    uit.append(pts[-1]); return uit

def veeg(naam, pad, centrum, breedte, dikte, m, n=4.0, M=24, glad=True):
    """band met afgeronde rechthoekige doorsnede langs een pad; dikte langs de 'naar buiten'-richting vanaf centrum.
    breedte mag een functie van de padfractie zijn."""
    pad0 = [np.array(p, float) for p in pad]; pad = [pad0[0]]
    for p in pad0[1:]:
        if np.linalg.norm(p - pad[-1]) > 1e-6: pad.append(p)
    cen = np.array(centrum, float); verts, faces, ringen = [], [], []
    L = len(pad)
    for i, p in enumerate(pad):
        T = pad[min(i + 1, L - 1)] - pad[max(i - 1, 0)]; T /= np.linalg.norm(T)
        N = p - cen; N -= T * (N @ T); N /= np.linalg.norm(N); B = np.cross(T, N)
        bw = breedte(i / (L - 1)) if callable(breedte) else breedte
        ring = []
        for j in range(M):
            t = 2 * math.pi * j / M; c, s = math.cos(t), math.sin(t)
            a = bw / 2 * math.copysign(abs(c) ** (2 / n), c); b = dikte / 2 * math.copysign(abs(s) ** (2 / n), s)
            ring.append(len(verts)); verts.append(p + B * a + N * b)
        ringen.append(ring)
    for a, b in zip(ringen[:-1], ringen[1:]):
        for j in range(M): faces.append((a[j], a[(j + 1) % M], b[(j + 1) % M], b[j]))
    for ring, p in ((ringen[0], pad[0]), (ringen[-1], pad[-1])):
        c = len(verts); verts.append(p)
        for j in range(M): faces.append((c, ring[(j + 1) % M], ring[j]))
    o = maak(naam, [tuple(v) for v in verts], faces, m, glad=glad); normalen(o); return o

def cilinder(naam, p0, p1, r, m, k=24, r1=None, dicht=True, glad=True):
    """cilinder (of afgeknotte kegel) van p0 naar p1 (spel-coördinaten)."""
    p0, p1 = np.array(p0, float), np.array(p1, float); a = p1 - p0; a /= np.linalg.norm(a)
    h = np.array([1.0, 0, 0]) if abs(a[0]) < 0.9 else np.array([0, 1.0, 0]); u = np.cross(a, h); u /= np.linalg.norm(u); w = np.cross(a, u)
    r1 = r if r1 is None else r1; verts, faces = [], []
    for p, rr in ((p0, r), (p1, r1)):
        for j in range(k):
            t = 2 * math.pi * j / k; verts.append(tuple(p + rr * (math.cos(t) * u + math.sin(t) * w)))
    for j in range(k): faces.append((j, (j + 1) % k, k + (j + 1) % k, k + j))
    if dicht:
        verts.append(tuple(p0)); verts.append(tuple(p1)); c0, c1 = 2 * k, 2 * k + 1
        for j in range(k): faces.append((c0, (j + 1) % k, j)); faces.append((c1, k + j, k + (j + 1) % k))
    o = maak(naam, verts, faces, m, glad=glad); normalen(o)
    if glad: glad_hoek(o, 50)
    return o

def snij(o, punt, normaal):
    """haal alles weg aan de kant waar de normaal (spel-assen) naartoe wijst."""
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=P(*punt), plane_no=P(*normaal), clear_outer=True)
    bm.to_mesh(o.data); bm.free()

def stevig(o, dikte, offset=-1.0):
    md = o.modifiers.new('dik', 'SOLIDIFY'); md.thickness = dikte; md.offset = offset; md.use_even_offset = True
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='dik')

def plakker(naam, doel, centrum, richting, rechts, breedte, hoogte, uvrect, m, nx=12, ny=6, afstand=0.0006):
    """vlakje dat op het oppervlak van 'doel' geprojecteerd wordt (alle vectoren in spel-assen).
    uvrect = (u0, v0, u1, v1) in de textuur (v van boven naar beneden, pixels/grootte)."""
    bm = bmesh.new(); bm.from_mesh(doel.data); bm.transform(doel.matrix_world); bvh = BVHTree.FromBMesh(bm); bm.free()
    mis = 0
    c = np.array(centrum, float); d = np.array(richting, float); d /= np.linalg.norm(d)
    r = np.array(rechts, float); r /= np.linalg.norm(r); up = np.cross(-d, r)
    verts, uvs, faces = [], [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            s, t = i / nx, j / ny; p = c + r * (s - 0.5) * breedte + up * (0.5 - t) * hoogte
            hit = bvh.ray_cast(P(*(p - d * 0.05)), P(*d), 0.2)
            if hit[0] is None: q = p; mis += 1
            else:
                loc, nor = hit[0], hit[1]; q = np.array((loc.x, loc.z, -loc.y)) + np.array((nor.x, nor.z, -nor.y)) * afstand
            verts.append(tuple(q)); uvs.append((uvrect[0] + (uvrect[2] - uvrect[0]) * s, 1 - (uvrect[1] + (uvrect[3] - uvrect[1]) * t)))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; faces.append((a, a + nx + 1, a + nx + 2, a + 1))
    if mis: print('plakker', naam, 'mis:', mis)
    o = maak(naam, verts, faces, m, uvs=uvs); return o

# ---------- animatie ----------
def kanalen(act, obj):
    from bpy_extras import anim_utils
    ad = obj.animation_data_create(); ad.action = act
    try:
        slot = act.slots.new(id_type='OBJECT', name=obj.name); ad.action_slot = slot
        cb = anim_utils.action_ensure_channelbag_for_slot(act, slot); return cb.fcurves
    except Exception as e:
        print('oude actie-api', e); return act.fcurves

def curve(fcs, pad, index, frames, waarden, groep=None):
    fc = fcs.new(pad, index=index, group_name=groep) if groep else fcs.new(pad, index=index)
    fc.keyframe_points.add(len(frames)); co = np.empty(2 * len(frames)); co[0::2] = frames; co[1::2] = waarden
    fc.keyframe_points.foreach_set('co', co)
    for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
    fc.update()

def naar_nla(obj, clip):
    ad = obj.animation_data; act = ad.action
    tr = ad.nla_tracks.new(); tr.name = clip; st = tr.strips.new(clip, 0, act)
    try: st.action_slot = ad.action_slot
    except Exception: pass
    ad.action = None

def draai_x(obj, hoek_totaal, nfr, clip):
    """object draait lineair om zijn eigen x-as (spel-x = Blender-x)."""
    obj.rotation_mode = 'XYZ'
    act = bpy.data.actions.new(obj.name + '-' + clip); fcs = kanalen(act, obj)
    fr = np.arange(nfr + 1, dtype=float)
    curve(fcs, 'rotation_euler', 0, fr, hoek_totaal * fr / nfr)
    naar_nla(obj, clip)

def bak_botten(arm, rust, frames_fn, nfr, clip, schaal=False):
    """frames_fn(f) -> lijst van 4x4 (spel) per bot (zelfde volgorde als arm.data.bones). rust = 4x4 (spel) rustpose."""
    bones = arm.data.bones; nb = len(rust)
    MLb = [bones[i].matrix_local.copy() for i in range(nb)]; MLi = [m.inverted() for m in MLb]
    Rb = [naar_blender(r).inverted() for r in rust]
    data = [([], [], []) for _ in range(nb)]; vorig = [None] * nb
    for f in range(nfr + 1):
        Ws = frames_fn(f)
        for i in range(nb):
            l, q, s = (MLi[i] @ naar_blender(Ws[i]) @ Rb[i] @ MLb[i]).decompose()
            if vorig[i] is not None and vorig[i].dot(q) < 0: q = -q
            vorig[i] = q; data[i][0].append(l[:]); data[i][1].append(q[:]); data[i][2].append(s[:])
    act = bpy.data.actions.new(arm.name + '-' + clip); fcs = kanalen(act, arm)
    fr = np.arange(nfr + 1, dtype=float)
    for i in range(nb):
        bn = bones[i].name
        for pad, arr in (('location', data[i][0]), ('rotation_quaternion', data[i][1])) + ((('scale', data[i][2]),) if schaal else ()):
            arr = np.array(arr)
            for k in range(arr.shape[1]): curve(fcs, f'pose.bones["{bn}"].{pad}', k, fr, arr[:, k], bn)
    naar_nla(arm, clip)

def frame(p, T, N):
    """4x4 in spel-assen: kolommen zij (N x T), normaal N, raaklijn T, positie p."""
    T = np.array(T, float); T /= np.linalg.norm(T); N = np.array(N, float); s = np.cross(N, T); s /= np.linalg.norm(s); n = np.cross(T, s)
    M = Matrix.Identity(4)
    for r in range(3): M[r][0], M[r][1], M[r][2], M[r][3] = s[r], n[r], T[r], p[r]
    return M

def skelet(naam, posities):
    """armatuur met losse botten (geen keten) op de gegeven posities (spel), bot wijst langs +z."""
    ad = bpy.data.armatures.new(naam + '-skelet'); arm = bpy.data.objects.new(naam, ad); sc.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
    for nm, p in posities:
        eb = ad.edit_bones.new(nm); eb.head = P(*p); eb.tail = P(p[0], p[1], p[2] + 0.01); eb.roll = 0
    bpy.ops.object.mode_set(mode='OBJECT')
    return arm

def huid(o, arm, gewichten):
    """gewichten: lijst per vertex van [(botnaam, w), ...]."""
    groepen = {}
    for vi, ws in enumerate(gewichten):
        for nm, w in ws:
            if w <= 1e-6: continue
            g = groepen.get(nm) or o.vertex_groups.new(name=nm); groepen[nm] = g
            g.add([vi], w, 'REPLACE')
    o.parent = arm; md = o.modifiers.new('skelet', 'ARMATURE'); md.object = arm

def leeg_punt(naam, p, ouder=None):
    e = bpy.data.objects.new(naam, None); e.empty_display_size = 0.02; e.location = P(*p); sc.collection.objects.link(e)
    if ouder: e.parent = ouder
    return e

def exporteer(uit, anim):
    bpy.ops.export_scene.gltf(filepath=uit, export_format='GLB', export_yup=True, export_apply=True, export_animations=anim,
                              export_animation_mode='NLA_TRACKS', export_image_format='AUTO', export_skins=True,
                              export_optimize_animation_size=False, export_def_bones=False)

def driehoeken():
    n = 0
    for o in bpy.data.objects:
        if o.type == 'MESH': n += sum(len(p.vertices) - 2 for p in o.data.polygons)
    return n
