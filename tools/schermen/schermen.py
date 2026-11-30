# De Garmin-schermen op de bellyboten (Paul 1-12): Paul een GPSMAP 8410xsv, Bob een GPSMAP 923, Dave een ECHOMAP Plus 92sv.
# Ware grootte uit de handleidingen van Garmin (www8.garmin.com/manuals, Specifications):
#   GPSMAP 8x10 (8410xsv): toestel 259,9 x 205,1 x 75,1 mm, op de beugel 259,9 x 221,6 x 103,5 mm, beeld 218,4 x 136,9 mm (10 inch)
#   GPSMAP 9x3 (923):      toestel 233,0 x 162,3 x 75,8 mm, op de beugel met kap 256,2 x 178,1 x 104,7 mm, beeld 198,7 x 111,8 mm (9 inch)
#   ECHOMAP Plus 9x:       op de houder en beugel 303 x 178 x 65 mm, beeld 199 x 113 mm (9 inch); toestel 282 x 164 x 60 mm
#                          (dezelfde kast als de ECHOMAP UHD 9x); toetsen rechts van het beeld (Power, - +, pijlen met Select,
#                          Back, Mark, Home, Menu; volgorde in de kolom bij benadering)
# De plek van de aan/uit-knop en het logo op de twee GPSMAP's (allebei aanraakschermen) is bij benadering: rechtsonder en linksonder op de voorkant.
# Draaien:  blender -b -P tools/schermen/schermen.py -- <uitmap>     (vanuit de spelmap; schrijft <uitmap>/<naam>.glb)
# Assen in het spel: x rechts (gezien van voren), y omhoog, z naar voren (het beeld kijkt naar +z). Oorsprong = knoop 'voet':
# het midden van de onderkant van de draaivoet van de beugel (daar zit hij op de arm/kogel). Knoop 'beeld': het schermvlak,
# een vlak met uv 0..1 (links-onder = 0,0), waar het spel zijn eigen beeld op zet. Geen afbeeldingen (logo is geometrie).
import bpy, bmesh, sys, os, math
from mathutils import Vector, Matrix

UIT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '.'
def P(x, y, z): return Vector((x, -z, y))            # spel -> Blender

def schoon():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for blok in (bpy.data.meshes, bpy.data.materials, bpy.data.curves, bpy.data.fonts):
        for m in list(blok):
            try: blok.remove(m)
            except Exception: pass

def mat(naam, kleur, rough, metal=0.0):
    m = bpy.data.materials.get(naam) or bpy.data.materials.new(naam); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*kleur, 1)
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return m

class Bak:                                            # verzamelt vormen per materiaal in één bmesh (spel-assen)
    def __init__(self): self.bm = {}
    def b(self, m):
        if m not in self.bm: self.bm[m] = bmesh.new()
        return self.bm[m]
    def doos(self, m, c, s, schuin=0.0, rx=0.0):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.transform(bm, matrix=Matrix.Diagonal((*s, 1)), verts=bm.verts)   # eerst op maat, dan de schuine kant in meters
        if schuin > 0: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=schuin, segments=1, affect='EDGES')
        bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(c)) @ Matrix.Rotation(rx, 4, 'X'), verts=bm.verts); self.voeg(m, bm)
    def cil(self, m, c, r, l, as_='z', n=16):
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=l)
        R = {'z': Matrix.Identity(4), 'x': Matrix.Rotation(math.pi / 2, 4, 'Y'), 'y': Matrix.Rotation(math.pi / 2, 4, 'X')}[as_]
        bmesh.ops.transform(bm, matrix=Matrix.Translation(Vector(c)) @ R, verts=bm.verts); self.voeg(m, bm)
    def voeg(self, m, bm):
        me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); self.b(m).from_mesh(me); bpy.data.meshes.remove(me)
    def klaar(self, naam, sleutel, m, ouder):
        bm = self.bm.pop(sleutel); C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
        bmesh.ops.transform(bm, matrix=C, verts=bm.verts); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); me.materials.append(m)
        for p in me.polygons: p.use_smooth = False
        o = bpy.data.objects.new(naam, me); bpy.context.scene.collection.objects.link(o); o.parent = ouder; return o

def leeg_knoop(naam, ouder, pos=(0, 0, 0)):
    e = bpy.data.objects.new(naam, None); bpy.context.scene.collection.objects.link(e); e.parent = ouder; e.location = P(*pos); return e

def tekst(t, maat, ouder, pos, m, naam='logo'):
    cu = bpy.data.curves.new(naam, 'FONT'); cu.body = t; cu.size = maat; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.resolution_u = 2
    o = bpy.data.objects.new(naam, cu); bpy.context.scene.collection.objects.link(o)
    o.rotation_euler = (math.pi / 2, 0, 0); o.location = P(*pos)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.convert(target='MESH'); o = bpy.context.view_layer.objects.active
    o.data.materials.clear(); o.data.materials.append(m); o.parent = ouder; o.select_set(False); return o

def bouw(naam, W, H, D, BW, BH, beeld_dy, beeld_dx=0.0, toetsen=None, power=None, logo=(0, 0), kap=False):
    schoon()
    ZW = mat('behuizing', (0.018, 0.019, 0.021), 0.55); GL = mat('glas', (0.006, 0.007, 0.009), 0.12)
    OP = mat('opdruk', (0.55, 0.56, 0.58), 0.5); SC = mat('beeld', (0.01, 0.02, 0.05), 0.2)
    root = bpy.data.objects.new(naam, None); bpy.context.scene.collection.objects.link(root)
    leeg_knoop('voet', root)
    k = Bak()
    # beugel (bail mount): draaivoet op de arm, een U-beugel onder het toestel door, opstaande armen met draaiknoppen aan de zijkant
    VH, BD, GAP = 0.006, 0.008, 0.002                # voet 6 mm, beugelbalk 8 mm: samen 16 mm onder het toestel, zoals de maat op de beugel bij Garmin
    k.cil('ZW', (0, VH / 2, 0), 0.045, VH, 'y', 20)
    y0 = VH + BD + GAP                                # onderkant van het toestel
    zb = -D * 0.15                                   # de beugel zit iets achter het midden (zwaartepunt)
    k.doos('ZW', (0, VH + BD / 2, zb), (W + 0.014, BD, 0.026), 0.002)   # de balk onder het toestel door, tot in de opstaande armen
    hk = y0 + H * 0.42                               # hoogte van de draaiknoppen
    for s in (-1, 1):
        x = s * (W / 2 + 0.001 + 0.003)
        k.doos('ZW', (x, VH + (hk - VH) / 2, zb), (0.006, hk - VH, 0.026), 0.0015)
        k.cil('ZW', (x + s * 0.007, hk, zb), 0.015, 0.008, 'x', 16)
    # het toestel: een voorplaat met afgeschuinde randen en de achterkast
    VD = 0.026
    k.doos('ZW', (0, y0 + H / 2, D / 2 - VD / 2), (W, H, VD), 0.004)
    k.doos('ZW', (0, y0 + H / 2 + 0.004, D / 2 - VD - (D - VD) / 2), (W - 0.04, H - 0.05, D - VD), 0.008)
    # glas over de hele voorkant (aanraakscherm) of alleen voor het beeld (toetsen)
    zf = D / 2 + 0.0006
    if toetsen: k.doos('GL', (beeld_dx, y0 + H / 2 + beeld_dy, zf - 0.0008), (BW + 0.01, BH + 0.01, 0.0016))
    else: k.doos('GL', (0, y0 + H / 2, zf - 0.0008), (W - 0.008, H - 0.008, 0.0016))
    zt = zf + 0.0002
    if power: k.cil('ZW', (power[0], y0 + H / 2 + power[1], zf), 0.0045, 0.004, 'z', 14); k.cil('OP', (power[0], y0 + H / 2 + power[1], zf + 0.0021), 0.0025, 0.0004, 'z', 10)
    for (tx, ty, tw, th) in (toetsen or []):          # rubber toetsen, rechthoekig of rond (th == 0)
        if th == 0: k.cil('ZW', (tx, y0 + H / 2 + ty, zf + 0.001), tw / 2, 0.004, 'z', 14)
        else: k.doos('ZW', (tx, y0 + H / 2 + ty, zf + 0.001), (tw, th, 0.004), 0.0015)
    if kap:  # zonnekap (Dave, naar Bobs foto's): een klep boven en twee zijwangen, vast achter de voorplaat
        k.doos('KAP', (0, y0 + H + 0.008, D / 2 + 0.04), (W + 0.012, 0.004, 0.11), 0, rx=-0.12)
        for s in (-1, 1): k.doos('KAP', (s * (W / 2 + 0.004), y0 + H * 0.62, D / 2 + 0.035), (0.004, H * 0.76, 0.10))
    k.klaar('behuizing', 'ZW', ZW, root); k.klaar('glas', 'GL', GL, root)
    if 'KAP' in k.bm: kn = leeg_knoop('zonnekap', root); k.klaar('zonnekap-vorm', 'KAP', ZW, kn)
    # logo GARMIN (geometrie, geen afbeelding) en de opdruk samen in één mesh
    lg = tekst('GARMIN', 0.0075, None, (logo[0], y0 + H / 2 + logo[1], zt + 0.0003), OP)
    if 'OP' in k.bm:
        op = k.klaar('opdruk', 'OP', OP, root); lg.parent = None
        bpy.ops.object.select_all(action='DESELECT'); op.select_set(True); lg.select_set(True); bpy.context.view_layer.objects.active = op
        bpy.ops.object.join()
    else: lg.name = 'opdruk'; lg.parent = root
    # het beeld: een vlak midden op het beeldscherm, eigen knoop zonder draaiing, uv links-onder = (0, 0)
    me = bpy.data.meshes.new('beeld'); bm = bmesh.new(); w2, h2 = BW / 2, BH / 2
    vs = [bm.verts.new(P(x, y, 0)) for x, y in ((-w2, -h2), (w2, -h2), (w2, h2), (-w2, h2))]; f = bm.faces.new(vs)
    uv = bm.loops.layers.uv.new('UV')
    for l in f.loops: c = l.vert.co; l[uv].uv = ((c.x + w2) / BW, (c.z + h2) / BH)
    bm.normal_update(); bm.to_mesh(me); bm.free(); me.materials.append(SC)
    sch = bpy.data.objects.new('beeld', me); bpy.context.scene.collection.objects.link(sch); sch.parent = root
    sch.location = P(beeld_dx, y0 + H / 2 + beeld_dy, zt + 0.0002)
    # schuine kanten mogen niet glad: alles plat
    bpy.context.view_layer.update(); lo = [o for o in bpy.data.objects if o.type == 'MESH']
    for o in lo: o.data.calc_loop_triangles()
    tel = sum(len(o.data.loop_triangles) for o in lo)
    mn = Vector((9, 9, 9)); mx = Vector((-9, -9, -9))
    for o in lo:
        for v in o.data.vertices:
            w = o.matrix_world @ v.co; mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
    for o in lo:
        ws = [o.matrix_world @ v.co for v in o.data.vertices]
        if os.environ.get('SCHERM_DEBUG'): print('  ', o.name, [round(min(w[i] for w in ws) * 1000) for i in range(3)], [round(max(w[i] for w in ws) * 1000) for i in range(3)])
    print(f'MAAT {naam}: breed {(mx.x - mn.x) * 1000:.1f} hoog {(mx.z - mn.z) * 1000:.1f} diep {(mx.y - mn.y) * 1000:.1f} mm, driehoeken {tel}')
    pad = os.path.join(UIT, naam + '.glb')
    bpy.ops.export_scene.gltf(filepath=pad, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=True, export_normals=True)
    print('klaar', pad)

if __name__ == '__main__':   # (tools/schermen/lowrance.py gebruikt de hulpjes hierboven)
    # Paul: GPSMAP 8410xsv. Rand onder het beeld ± 40 mm, boven ± 28 mm. Aan/uit rechtsonder, logo linksonder (bij benadering).
    W, H = 0.2599, 0.2051
    bouw('garmin-gpsmap-8410xsv', W, H, 0.0751, 0.2184, 0.1369, beeld_dy=0.006, power=(W / 2 - 0.022, -H / 2 + 0.02), logo=(-W / 2 + 0.04, -H / 2 + 0.02))
    # Bob: GPSMAP 923. Rand onder ± 30 mm, boven ± 20 mm.
    W, H = 0.2330, 0.1623
    bouw('garmin-gpsmap-923', W, H, 0.0758, 0.1987, 0.1118, beeld_dy=0.005, power=(W / 2 - 0.02, -H / 2 + 0.015), logo=(-W / 2 + 0.035, -H / 2 + 0.015))
    # Dave: ECHOMAP Plus 92sv. Beeld links (rand 12 mm), toetsenkolom rechts (± 70 mm breed).
    W, H = 0.282, 0.164
    bx = -W / 2 + 0.012 + 0.199 / 2; kx = W / 2 - 0.036
    T = [(kx, 0.06, 0.012, 0),                                                  # Power
         (kx - 0.014, 0.036, 0.022, 0.011), (kx + 0.014, 0.036, 0.022, 0.011),  # - +
         (kx, 0.0, 0.016, 0), (kx, 0.022, 0.016, 0.009), (kx, -0.022, 0.016, 0.009),  # Select, pijl op, pijl neer
         (kx - 0.022, 0.0, 0.009, 0.016), (kx + 0.022, 0.0, 0.009, 0.016),     # pijl links, rechts
         (kx - 0.014, -0.045, 0.022, 0.011), (kx + 0.014, -0.045, 0.022, 0.011),  # Back, Mark
         (kx - 0.014, -0.062, 0.022, 0.011), (kx + 0.014, -0.062, 0.022, 0.011)]  # Home, Menu
    bouw('garmin-echomap-plus-92sv', W, H, 0.060, 0.199, 0.113, beeld_dy=0.003, beeld_dx=bx, toetsen=T, logo=(bx, -H / 2 + 0.013), kap=True)
