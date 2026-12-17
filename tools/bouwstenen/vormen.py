# Gedeelde vormen voor de Blender-bouwstenen (5-12): draaivorm (een profiel rondom gedraaid), buis langs een pad, materiaal, lege knoop,
# meten en wegschrijven. Wordt geladen door tools/bouwstenen/draai.py en eigen scripts (tools/telefoon/telefoon.py):
#   sys.path.insert(0, <map van dit bestand>); from vormen import *
# Assen: spel-assen (x rechts, y omhoog, z naar voren) -> Blender (x, -z, y). Alle maten in meter, tenzij anders vermeld.
import bpy, bmesh, math, os
from mathutils import Vector, Matrix

def G(x, y, z): return Vector((x, -z, y))
def sc(): return bpy.context.scene
def leeg_scene():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)

def mat(naam, rgb, ruw=0.5, metaal=0.0, alpha=1.0, textuur=None):
    """Een Principled-materiaal; alpha < 1 = doorzichtig (alpha blend, geen transmission: zuinig, R17); textuur = pad naar een png."""
    m = bpy.data.materials.new(naam); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = ruw; b.inputs['Metallic'].default_value = metaal
    if textuur:
        im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.abspath(textuur)); nt.links.new(im.outputs['Color'], b.inputs['Base Color'])
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: m.blend_method = 'BLEND'
    return m

def object_van(naam, bm, hoek=40, ouder=None, materiaal=None, glad=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces: f.smooth = glad
    me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free()
    if glad: me.set_sharp_from_angle(angle=math.radians(hoek))
    o = bpy.data.objects.new(naam, me); sc().collection.objects.link(o)
    if ouder: o.parent = ouder
    if materiaal: me.materials.append(materiaal)
    return o

def draai(naam, prof, hoeken=32, hoek=40, vervorm=None, ouder=None, materiaal=None, as_=(0, 0, 0)):
    """Draaivorm: prof = [(r, y), ...] (m) rondom de staande as gedraaid. hoeken = aantal (gelijk verdeeld) of een lijst hoeken (rad,
    0 = +x, oplopend naar +z). vervorm(hoek, r, y) -> (r, y): per punt aanpassen (inkepingen in een rand). Punten met r = 0 worden één punt."""
    H = [2 * math.pi * j / hoeken for j in range(hoeken)] if isinstance(hoeken, int) else list(hoeken); n = len(H)
    bm = bmesh.new(); ringen = []; ax, ay, az = as_
    for r, y in prof:
        if r < 1e-7: ringen.append([bm.verts.new(G(ax, ay + y, az))]); continue
        ring = []
        for a in H:
            rr, yy = vervorm(a, r, y) if vervorm else (r, y)
            ring.append(bm.verts.new(G(ax + rr * math.cos(a), ay + yy, az + rr * math.sin(a))))
        ringen.append(ring)
    for a, b in zip(ringen, ringen[1:]):
        if len(a) == 1 and len(b) == 1: continue
        if len(a) == 1: [bm.faces.new((a[0], b[(j + 1) % n], b[j])) for j in range(n)]
        elif len(b) == 1: [bm.faces.new((a[j], a[(j + 1) % n], b[0])) for j in range(n)]
        else: [bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j])) for j in range(n)]
    return object_van(naam, bm, hoek, ouder, materiaal)

def langs(naam, pad, stralen, seg=8, dicht=(True, True), plat=1.0, rol=0.0, hoek=40, ouder=None, materiaal=None, boven=None):
    """Een buis langs een pad (punten in m, spel-assen) met een straal per punt; ringen dwars op het pad. plat < 1: de doorsnede is
    een ellips (korter langs de 'boven'-richting, standaard zo dicht mogelijk bij +y)."""
    bm = bmesh.new(); P = [Vector(p) for p in pad]; ringen = []
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        up = Vector(boven) if boven else Vector((0, 1, 0))
        if abs(t.dot(up)) > 0.95: up = Vector((1, 0, 0)) if abs(t.x) < 0.9 else Vector((0, 0, 1))
        u = t.cross(up).normalized(); v = u.cross(t).normalized()   # v: zo veel mogelijk 'boven'
        r = stralen[i] if isinstance(stralen, (list, tuple)) else stralen
        ringen.append([bm.verts.new(G(*(p + u * (r * math.cos(rol + 2 * math.pi * j / seg)) + v * (r * plat * math.sin(rol + 2 * math.pi * j / seg))))) for j in range(seg)])
    for a, b in zip(ringen, ringen[1:]):
        for j in range(seg): bm.faces.new((a[j], a[(j + 1) % seg], b[(j + 1) % seg], b[j]))
    if dicht[0]: bm.faces.new(list(reversed(ringen[0])))
    if dicht[1]: bm.faces.new(ringen[-1])
    return object_van(naam, bm, hoek, ouder, materiaal)

def leeg(naam, p, ouder=None, rot_y=0.0):
    """Lege knoop op p (spel-assen); rot_y = draaiing om de staande as (rad, spel-assen: +x draait naar -z bij een positieve hoek)."""
    e = bpy.data.objects.new(naam, None); sc().collection.objects.link(e); e.location = G(*p); e.rotation_euler = (0, 0, rot_y); e.empty_display_size = 0.01
    if ouder: e.parent = ouder
    return e

def wortel(naam):
    w = bpy.data.objects.new(naam, None); sc().collection.objects.link(w); return w

def voeg(lijst, naam):
    """Voeg meshes samen tot één (één tekenopdracht per materiaal, R17); de materialen blijven."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in lijst: o.select_set(True)
    bpy.context.view_layer.objects.active = lijst[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = naam; o.data.name = naam; return o

def meshes(): return [o for o in sc().objects if o.type == 'MESH']
def driehoeken(lijst=None): return sum(len(p.vertices) - 2 for o in (lijst or meshes()) for p in o.data.polygons)
def doos(lijst=None):
    """Omhullende doos in spel-assen (m): (min, max) als Vector(x, y, z)."""
    bpy.context.view_layer.update(); P = [o.matrix_world @ v.co for o in (lijst or meshes()) for v in o.data.vertices]
    mn = Vector((min(p.x for p in P), min(p.z for p in P), min(-p.y for p in P))); mx = Vector((max(p.x for p in P), max(p.z for p in P), max(-p.y for p in P)))
    return mn, mx

def inhoud(o):
    """Inhoud (m3) en zwaartepunt (Blender-assen, wereld) van een gesloten mesh (tetraëders vanaf de oorsprong)."""
    bm = bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world); bmesh.ops.triangulate(bm, faces=bm.faces); v = 0.0; c = Vector()
    for f in bm.faces:
        a, b, d = (x.co for x in f.verts); t = a.dot(b.cross(d)) / 6; v += t; c += t * (a + b + d) / 4
    bm.free(); return abs(v), (c / v if abs(v) > 1e-12 else Vector())

def schrijf(uit, texcoords=False):
    bpy.ops.export_scene.gltf(filepath=uit, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=texcoords, export_normals=True,
                              export_animations=False, export_extras=False)
    print('geschreven', uit)
