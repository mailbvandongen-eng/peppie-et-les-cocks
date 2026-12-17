# Kijken en meten in Blender, voor de straat van de asset manager (stap 2-4): één script voor elke asset.
#   blender -b --factory-startup -P tools/asset-manager/kijk.py -- <uitmap> <a.glb> [b.glb ...]   (vanuit de spelmap)
# Per model: maten (breed x hoog x diep in de assen van het spel: x, y omhoog, z naar voren), driehoeken, materialen, texturen
# (met hun pixelmaat) en drie beelden in <uitmap>: <naam>-schuin.png (van dichtbij, schuin van voren), <naam>-voor.png
# (recht van voren) en <naam>-paul.png (naast Paul, assets/mensen/paul.glb, voor de ware grootte; Paul staat 0,6 m links ervan).
# Een regel "MAAT <naam> b h d mm, tri n, tex ..." per model, zodat een script het kan nalezen.
# KIJK_SNEL=1: alleen het schuine beeld, klein (om kandidaten te keuren).
# Cycles op de processor, weinig stappen (de pc blijft rustig, R22): ± 10-20 s per beeld.
import bpy, sys, os, math
from mathutils import Vector

a = sys.argv[sys.argv.index('--') + 1:]
UIT, PADEN = a[0], a[1:]
os.makedirs(UIT, exist_ok=True)
# KIJK_MENS: een personage zonder meshopt (Blender leest geen meshopt): bv. node <ontpak> assets/mensen/paul.glb paul-plat.glb
MENS = os.environ.get('KIJK_MENS', os.path.join(os.getcwd(), 'assets/mensen/paul.glb'))

def schoon():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def importeer(p):
    voor = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=p)
    return [o for o in bpy.data.objects if o not in voor]

def kader(objs):
    mn = Vector((1e9,) * 3); mx = Vector((-1e9,) * 3)
    dg = bpy.context.evaluated_depsgraph_get()
    for o in objs:
        if o.type != 'MESH' or o.hide_render: continue
        oe = o.evaluated_get(dg); me = oe.to_mesh()
        for v in me.vertices:
            w = oe.matrix_world @ v.co; mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
        oe.to_mesh_clear()
    return mn, mx

def driehoeken(objs):
    t = 0
    for o in objs:
        if o.type == 'MESH' and not o.hide_render:
            o.data.calc_loop_triangles(); t += len(o.data.loop_triangles)
    return t

def scene_klaar(res):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 48; s.cycles.use_denoising = False
    s.cycles.device = 'CPU'; s.render.resolution_x = res[0]; s.render.resolution_y = res[1]; s.render.film_transparent = False
    s.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.82, 0.85, 0.9, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.55
    # vloer (licht grijs) en twee lampen
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0)); vl = bpy.context.object; vl.name = '_vloer'
    m = bpy.data.materials.new('_vloer'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.30, 0.31, 0.30, 1); vl.data.materials.append(m)
    bpy.ops.object.light_add(type='SUN', location=(2, -3, 5)); zon = bpy.context.object; zon.data.energy = 2.2; zon.rotation_euler = (math.radians(40), 0, math.radians(30))
    bpy.ops.object.light_add(type='AREA', location=(-3, -2, 3)); l2 = bpy.context.object; l2.data.energy = 300; l2.data.size = 4
    l2.rotation_euler = (math.radians(50), 0, math.radians(-55))

def camera(doel, afstand, hoek_h, hoek_v, lens=50):
    cam = bpy.data.objects.get('_cam')
    if not cam:
        cd = bpy.data.cameras.new('_cam'); cam = bpy.data.objects.new('_cam', cd); bpy.context.scene.collection.objects.link(cam); bpy.context.scene.camera = cam
    cam.data.lens = lens; cam.data.clip_start = 0.002
    # Blender: spel-z (voren) = -y in Blender
    r = afstand; x = doel.x + r * math.cos(hoek_v) * math.sin(hoek_h); y = doel.y - r * math.cos(hoek_v) * math.cos(hoek_h); z = doel.z + r * math.sin(hoek_v)
    cam.location = (x, y, z)
    d = doel - cam.location; cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()

def render(pad):
    bpy.context.scene.render.filepath = pad; bpy.ops.render.render(write_still=True)

for p in PADEN:
    schoon(); naam = os.path.basename(p).replace('.glb', '')
    objs = importeer(p)
    mn, mx = kader(objs); maat = mx - mn
    if mn.z < -0.002:   # hangt onder zijn oorsprong (molen, lamp): voor de beelden op de vloer zetten
        for o in objs:
            if o.parent is None: o.location.z -= mn.z
        bpy.context.view_layer.update(); mn0 = mn.z; mn, mx = kader(objs); mn.z, mx.z = mn.z, mx.z
    else: mn0 = mn.z
    tri = driehoeken(objs)
    mats = sorted({m.name for o in objs if o.type == 'MESH' for m in o.data.materials if m})
    tex = sorted({f"{i.name}:{i.size[0]}x{i.size[1]}" for i in bpy.data.images if i.size[0]})
    # spel-assen: breed = x, hoog = Blender z, diep = Blender y
    print(f"MAAT {naam} {maat.x*1000:.1f} {maat.z*1000:.1f} {maat.y*1000:.1f} mm, onder {mn0*1000:.1f} mm, tri {tri}, kb {os.path.getsize(p)//1024}, mat {len(mats)}, tex {' '.join(tex) or '-'}", flush=True)
    SNEL = os.environ.get('KIJK_SNEL') == '1'
    scene_klaar((360, 360) if SNEL else (640, 640))
    if SNEL: bpy.context.scene.cycles.samples = 8
    c = (mn + mx) / 2; grootste = max(maat.x, maat.y, maat.z)
    camera(c, grootste * 2.3 + 0.05, math.radians(35), math.radians(25)); render(os.path.join(UIT, f'{naam}-schuin.png'))
    if SNEL: continue
    camera(c, grootste * 2.3 + 0.05, 0, math.radians(5)); render(os.path.join(UIT, f'{naam}-voor.png'))
    # naast Paul
    if os.path.exists(MENS):
        mens = importeer(MENS)
        for o in mens:
            if o.parent is None: o.location.x += mn.x - 0.6
        bm, bx = kader(mens + objs); cc = (bm + bx) / 2; g = max(bx.x - bm.x, bx.z - bm.z)
        bpy.context.scene.render.resolution_x = 520; bpy.context.scene.render.resolution_y = 640
        camera(cc, g * 2.2 + 0.3, math.radians(20), math.radians(8)); render(os.path.join(UIT, f'{naam}-paul.png'))
print('KLAAR')
