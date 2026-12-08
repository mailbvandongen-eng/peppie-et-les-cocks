# Bouwstenen voor zelfgebouwde assets (asset manager, 8-12): één set hulpjes in Blender, zodat een nieuw voorwerp een rij maten is
# en geen nieuw script. Gebruik in een bouwscript:
#   import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../bouwstenen')); from bs import *
#   m = Model('naam'); m.doos(MAT, (x, y, z), (b, h, d), rond=0.004); m.draai(MAT, [(r, y), ...], c=(0, 0, 0)); ... m.klaar(uitmap)
# Alle maten in meter, in de assen van het spel: x = rechts, y = omhoog, z = naar voren (+z is de voorkant). Onderkant op y = 0 (R1).
# Materialen: mat(naam, kleur 0-255 of 0-1, ruw, metaal, alfa, glas). Een asset bestaat uit benoemde delen (knopen); lege knopen
# (greep, molenvoet, ...) met m.knoop(naam, plek). Export als .glb; daarna optimaliseren met tools/bouwstenen/bouw.sh (meshopt, webp).
import bpy, bmesh, math, os
from mathutils import Vector, Matrix

def P(x, y, z): return Vector((x, -z, y))                       # spel -> Blender
C_SPEL = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))

def lin(c):
    if max(c) > 1.0: c = [v / 255 for v in c]
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c)

def schoon():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for blok in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.curves):
        for d in list(blok):
            try: blok.remove(d)
            except Exception: pass

_MATS = {}
def mat(naam, kleur, ruw=0.6, metaal=0.0, alfa=None, glas=False, beeld=None, masker=False, dubbel=False):
    """kleur in sRGB (0-255 of 0-1). alfa < 1 = doorzichtig (BLEND). beeld = pad van een afbeelding (kleur, met alfa als masker=True)."""
    m = bpy.data.materials.new(naam); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*lin(kleur), 1); b.inputs['Roughness'].default_value = ruw; b.inputs['Metallic'].default_value = metaal
    if beeld:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(beeld)
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if masker: m.node_tree.links.new(t.outputs['Alpha'], b.inputs['Alpha']); m.blend_method = 'CLIP'; m.alpha_threshold = 0.5
    if alfa is not None:
        b.inputs['Alpha'].default_value = alfa; m.blend_method = 'BLEND'
    if glas: b.inputs['Transmission Weight'].default_value = 1.0; b.inputs['IOR'].default_value = 1.5
    m.use_backface_culling = not dubbel
    _MATS[naam] = m; return m

class Model:
    def __init__(self, naam):
        # alleen de vorige voorwerpen weg; materialen blijven (die kunnen al voor dit model gemaakt zijn; de export neemt alleen wat gebruikt wordt)
        for o in list(bpy.data.objects): bpy.data.objects.remove(o)
        for d in list(bpy.data.meshes): bpy.data.meshes.remove(d)
        self.naam = naam; self.delen = {}; self.knopen = []
        self.root = bpy.data.objects.new(naam, None); bpy.context.scene.collection.objects.link(self.root)
    # ---- verzamelen: per deel (knoop) en materiaal één bmesh ----
    def _bm(self, deel, m):
        d = self.delen.setdefault(deel, {})
        if m not in d: d[m] = bmesh.new()
        return d[m]
    def _voeg(self, deel, m, bm, M=None):
        if M is not None: bmesh.ops.transform(bm, matrix=M, verts=bm.verts)
        me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); self._bm(deel, m).from_mesh(me); bpy.data.meshes.remove(me)
    def doos(self, m, c, s, rond=0.0, draai=(0, 0, 0), deel='hoofd', seg=1):
        """Doos met midden c en maat s (b, h, d); rond = afronding van de randen (m); draai = (rx, ry, rz) in radialen."""
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.transform(bm, matrix=Matrix.Diagonal((*s, 1)), verts=bm.verts)
        if rond > 0: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(rond, min(s) / 2 * 0.95), segments=seg, affect='EDGES')
        self._voeg(deel, m, bm, Matrix.Translation(Vector(c)) @ _rot(draai))
    def cil(self, m, c, r, l, as_='y', n=16, r2=None, deel='hoofd', draai=(0, 0, 0)):
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=l)
        R = {'z': Matrix.Identity(4), 'x': Matrix.Rotation(math.pi / 2, 4, 'Y'), 'y': Matrix.Rotation(-math.pi / 2, 4, 'X')}[as_]
        self._voeg(deel, m, bm, Matrix.Translation(Vector(c)) @ _rot(draai) @ R)
    def bol(self, m, c, r, schaal=(1, 1, 1), n=16, deel='hoofd', draai=(0, 0, 0)):
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=max(6, n // 2), radius=r)
        self._voeg(deel, m, bm, Matrix.Translation(Vector(c)) @ _rot(draai) @ Matrix.Diagonal((*schaal, 1)))
    def draai(self, m, prof, c=(0, 0, 0), as_='y', n=24, deel='hoofd', draai=(0, 0, 0), dicht=True, schaal=(1, 1)):
        """Draailichaam: prof = [(straal, langs-de-as), ...] van onder naar boven; dicht = dopjes als het profiel niet op de as begint/eindigt.
        schaal = (sx, sz): elliptisch (bv. een platte fles)."""
        bm = bmesh.new(); ringen = []
        for (r, h) in prof:
            if r <= 1e-6: ringen.append([bm.verts.new((0, h, 0))]); continue
            ringen.append([bm.verts.new((r * math.cos(2 * math.pi * j / n) * schaal[0], h, r * math.sin(2 * math.pi * j / n) * schaal[1])) for j in range(n)])
        for a, b in zip(ringen[:-1], ringen[1:]):
            if len(a) == 1 and len(b) == 1: continue
            if len(a) == 1:
                for j in range(n): bm.faces.new((a[0], b[(j + 1) % n], b[j]))
            elif len(b) == 1:
                for j in range(n): bm.faces.new((a[j], a[(j + 1) % n], b[0]))
            else:
                for j in range(n): bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]))
        if dicht:
            if len(ringen[0]) > 1: bm.faces.new(ringen[0])
            if len(ringen[-1]) > 1: bm.faces.new(ringen[-1][::-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        R = {'y': Matrix.Identity(4), 'z': Matrix.Rotation(math.pi / 2, 4, 'X'), 'x': Matrix.Rotation(-math.pi / 2, 4, 'Z')}[as_]
        self._voeg(deel, m, bm, Matrix.Translation(Vector(c)) @ _rot(draai) @ R)
    def buis(self, m, punten, r, n=8, deel='hoofd', dicht=True, r_eind=None):
        """Een buis (draad, hengel, kabel, hengsel) langs punten; r_eind = straal aan het eind (taps)."""
        pts = [Vector(p) for p in punten]; bm = bmesh.new(); ringen = []; vorige = None
        for i, c in enumerate(pts):
            t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            if vorige is None:
                a = t.cross(Vector((0, 1, 0)) if abs(t.y) < 0.9 else Vector((1, 0, 0))).normalized()
            else:
                a = (vorige - t * vorige.dot(t)).normalized()
            vorige = a; b = t.cross(a)
            rr = r if r_eind is None else r + (r_eind - r) * i / max(1, len(pts) - 1)
            ringen.append([bm.verts.new(c + rr * (math.cos(2 * math.pi * j / n) * a + math.sin(2 * math.pi * j / n) * b)) for j in range(n)])
        for A, B in zip(ringen[:-1], ringen[1:]):
            for j in range(n): bm.faces.new((A[j], A[(j + 1) % n], B[(j + 1) % n], B[j]))
        if dicht: bm.faces.new(ringen[0][::-1]); bm.faces.new(ringen[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); self._voeg(deel, m, bm)
    def ring(self, m, c, R, r, as_='y', n=24, nr=8, deel='hoofd', draai=(0, 0, 0)):
        """Torus: grote straal R, dikte r; as_ = de as door het gat."""
        pts = [(R * math.cos(2 * math.pi * k / n), 0, R * math.sin(2 * math.pi * k / n)) for k in range(n + 1)]
        bm = bmesh.new(); ringen = []
        for k in range(n):
            ph = 2 * math.pi * k / n; cc = Vector((R * math.cos(ph), 0, R * math.sin(ph))); a = Vector((math.cos(ph), 0, math.sin(ph))); b = Vector((0, 1, 0))
            ringen.append([bm.verts.new(cc + r * (math.cos(2 * math.pi * j / nr) * a + math.sin(2 * math.pi * j / nr) * b)) for j in range(nr)])
        for k in range(n):
            A, B = ringen[k], ringen[(k + 1) % n]
            for j in range(nr): bm.faces.new((A[j], A[(j + 1) % nr], B[(j + 1) % nr], B[j]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        R_ = {'y': Matrix.Identity(4), 'z': Matrix.Rotation(math.pi / 2, 4, 'X'), 'x': Matrix.Rotation(math.pi / 2, 4, 'Z')}[as_]
        self._voeg(deel, m, bm, Matrix.Translation(Vector(c)) @ _rot(draai) @ R_)
    def loft(self, m, doorsneden, deel='hoofd', dicht=True):
        """Huid over doorsneden (elk een lijst van evenveel punten (x, y, z))."""
        bm = bmesh.new(); S = [[bm.verts.new(p) for p in s] for s in doorsneden]; n = len(S[0])
        for A, B in zip(S[:-1], S[1:]):
            for j in range(n): bm.faces.new((A[j], A[(j + 1) % n], B[(j + 1) % n], B[j]))
        if dicht: bm.faces.new(S[0][::-1]); bm.faces.new(S[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); self._voeg(deel, m, bm)
    def vlak(self, m, hoeken, uv=None, deel='hoofd'):
        """Eén vlak (bv. een etiket of een net) door de hoeken; uv per hoek."""
        bm = bmesh.new(); f = bm.faces.new([bm.verts.new(p) for p in hoeken])
        if uv:
            l = bm.loops.layers.uv.new('UVMap')
            for lp, t in zip(f.loops, uv): lp[l].uv = t
        self._voeg(deel, m, bm)
    def mesh(self, m, bm, deel='hoofd', M=None): self._voeg(deel, m, bm, M)
    def knoop(self, naam, plek=(0, 0, 0), ouder=None):
        self.knopen.append((naam, plek, ouder))
    # ---- klaar: delen naar objecten (Blender-assen), knopen, export ----
    def klaar(self, uitmap, glad=35, bestand=None, delen_plek=None, M=None):
        """M = een matrix (spel-assen) over het hele model, bv. om iets plat neer te leggen."""
        objs = {}; tri = 0; delen_plek = delen_plek or {}
        if M is not None:
            for perm in self.delen.values():
                for b in perm.values(): bmesh.ops.transform(b, matrix=M, verts=b.verts)
            self.knopen = [(n, tuple(M @ Vector(p)), o) for n, p, o in self.knopen]
        for deel, perm in self.delen.items():
            bm = bmesh.new(); mats = []
            for m, b in perm.items():
                me = bpy.data.meshes.new('t'); b.to_mesh(me); b.free()
                for p in me.polygons: p.material_index = len(mats)
                mats.append(m); bm.from_mesh(me); bpy.data.meshes.remove(me)
            o0 = Vector(delen_plek.get(deel, (0, 0, 0)))
            bmesh.ops.transform(bm, matrix=C_SPEL @ Matrix.Translation(-o0), verts=bm.verts)
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
            me = bpy.data.meshes.new(deel); bm.to_mesh(me); bm.free()
            for m in mats: me.materials.append(m)
            for p in me.polygons: p.use_smooth = True
            if glad: me.set_sharp_from_angle(angle=math.radians(glad))
            o = bpy.data.objects.new(deel, me); bpy.context.scene.collection.objects.link(o); o.parent = self.root; o.location = P(*o0); objs[deel] = o
            me.calc_loop_triangles(); tri += len(me.loop_triangles)
        for naam, plek, ouder in self.knopen:
            e = bpy.data.objects.new(naam, None); e.empty_display_size = 0.02; bpy.context.scene.collection.objects.link(e)
            op = Vector(delen_plek.get(ouder, (0, 0, 0))) if ouder else Vector((0, 0, 0))
            e.parent = objs.get(ouder, self.root); e.location = P(*(Vector(plek) - op))
        bpy.context.view_layer.update()
        mn = Vector((9, 9, 9)); mx = Vector((-9, -9, -9))
        for o in objs.values():
            for v in o.data.vertices:
                w = o.matrix_world @ v.co; mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
        print(f'MAAT {self.naam}: breed {(mx.x - mn.x) * 1000:.1f} hoog {(mx.z - mn.z) * 1000:.1f} diep {(mx.y - mn.y) * 1000:.1f} mm '
              f'(y {mn.z * 1000:.1f}..{mx.z * 1000:.1f}), driehoeken {tri}', flush=True)
        pad = os.path.join(uitmap, (bestand or self.naam) + '.glb'); os.makedirs(uitmap, exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=pad, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=True, export_normals=True)
        return pad

def _rot(d):
    return Matrix.Rotation(d[1], 4, 'Y') @ Matrix.Rotation(d[0], 4, 'X') @ Matrix.Rotation(d[2], 4, 'Z')

def tekst(model, m, t, maat, c, normaal='z', deel='hoofd', dik=0.0004, rond=None):
    """Tekst als vorm (geen afbeelding): midden op c, leesbaar vanaf +z (normaal 'z'), +x ('x') of boven ('y'). Geen merknamen namaken."""
    import bmesh
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = t; cu.size = maat; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = dik / 2; cu.resolution_u = 2
    o = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o); bpy.data.objects.remove(o); bpy.data.curves.remove(cu)
    bm = bmesh.new(); bm.from_mesh(me); bpy.data.meshes.remove(me)
    # tekst ligt in het xy-vlak van Blender, leesbaar van +z (Blender): in spel-assen is dat het x,(-z) vlak... zet hem rechtop naar +z (spel)
    R = {'z': Matrix.Identity(4), 'x': Matrix.Rotation(math.pi / 2, 4, 'Y'), 'y': Matrix.Rotation(-math.pi / 2, 4, 'X')}[normaal]
    bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(c)) @ R, verts=bm.verts)
    if rond:   # om een fles/blik gewikkeld (as = de y-as door x = z = 0, alleen bij normaal 'z')
        for v in bm.verts:
            th = v.co.x / rond; rr = v.co.z; v.co.x = rr * math.sin(th); v.co.z = rr * math.cos(th)
    model.mesh(m, bm, deel=deel)
