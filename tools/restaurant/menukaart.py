# Menukaart voor op de picknicktafel: een A5-kaart (14,8 x 21 cm, 1,2 mm karton) rechtop in een eiken houdertje (12 x 2,5 x 2,2 cm, gleuf 12 mm diep),
# zoals in een eenvoudig Frans restaurant aan de rivier. Eigen bouw: er is geen vrij model met een eigen tekst.
# blender -b -P tools/restaurant/menukaart.py -- <menu.png> <papier.png> <oak_veneer_01-map> <uit.glb>
# Texturen: voorkant uit tools/restaurant/menukaart-tekst.py (ambientCG Paper002, CC0, met de tekst), achterkant hetzelfde papier,
# houder Poly Haven "oak_veneer_01" (CC0). Voorkant +Z (glTF), onderkant op y = 0. Nodes: 'menukaart', 'houder'.
import bpy, bmesh, sys
a = sys.argv[sys.argv.index('--') + 1:]
MENU, PAPIER, EIK, UIT = a
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(naam, kleur, rough=0.8, normal=None, ruw=None):
    m = bpy.data.materials.new(naam); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(kleur); nt.links.new(t.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    if ruw:
        r = nt.nodes.new('ShaderNodeTexImage'); r.image = bpy.data.images.load(ruw); r.image.colorspace_settings.name = 'Non-Color'; nt.links.new(r.outputs[0], b.inputs['Roughness'])
    if normal:
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(normal); n.image.colorspace_settings.name = 'Non-Color'
        nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(n.outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal'])
    return m
mMenu = mat('menu', MENU, 0.75); mPap = mat('papier', PAPIER, 0.8)
mHout = mat('eiken', EIK + '/oak_diff.jpg', 0.6, EIK + '/oak_nor_gl.jpg', EIK + '/oak_rough.jpg')
for im in bpy.data.images:
    if im.size[0] > 512 and 'oak' in im.filepath: im.scale(512, 512)

def doos(naam, x0, x1, y0, y1, z0, z1, mats, uvf):
    me = bpy.data.meshes.new(naam); o = bpy.data.objects.new(naam, me); bpy.context.scene.collection.objects.link(o)
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co.x = x0 if v.co.x < 0 else x1; v.co.y = y0 if v.co.y < 0 else y1; v.co.z = z0 if v.co.z < 0 else z1
    uv = bm.loops.layers.uv.new()
    for f in bm.faces:
        n = f.normal; f.material_index = uvf(f, n, uv)
    bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    return o
B, HK, D, T, IN = 0.148, 0.210, 0.0012, 0.0025, 0.012   # kaart breed, hoog, dik; gleuf; zo diep zit de kaart in de houder
HB, HH, HD = 0.120, 0.025, 0.022                        # houder breed, hoog, diep
# kaart: voorkant naar -y (Blender) = +Z (glTF)
def uvKaart(f, n, uv):
    for l in f.loops:
        x, z = l.vert.co.x, l.vert.co.z
        if n.y < -0.5: l[uv].uv = ((x + B / 2) / B, (z - (HH - IN)) / HK); continue
        l[uv].uv = (1 - (x + B / 2) / B, (z - (HH - IN)) / HK) if n.y > 0.5 else ((x + B / 2) / B * 0.02, (z - (HH - IN)) / HK)
    return 0 if n.y < -0.5 else 1
kaart = doos('menukaart', -B / 2, B / 2, -D / 2, D / 2, HH - IN, HH - IN + HK, [mMenu, mPap], uvKaart)
# houder: blok met een gleuf (twee helften naast de gleuf + een bodem), eik met de nerf in de lengte
def uvHout(f, n, uv):
    for l in f.loops:
        c = l.vert.co
        l[uv].uv = (c.x * 3 + 0.5, (c.z if abs(n.z) < 0.5 else c.y) * 3 + 0.5)
    return 0
delen = [doos('h1', -HB / 2, HB / 2, -HD / 2, -T / 2, 0, HH, [mHout], uvHout), doos('h2', -HB / 2, HB / 2, T / 2, HD / 2, 0, HH, [mHout], uvHout),
         doos('h3', -HB / 2, HB / 2, -T / 2, T / 2, 0, HH - IN, [mHout], uvHout)]
bpy.ops.object.select_all(action='DESELECT')
for o in delen: o.select_set(True)
bpy.context.view_layer.objects.active = delen[0]; bpy.ops.object.join(); delen[0].name = delen[0].data.name = 'houder'
# afgeronde randen van het blok (2 mm), zoals een geschuurd houtje
bv = delen[0].modifiers.new('rand', 'BEVEL'); bv.width = 0.002; bv.segments = 2; bv.limit_method = 'ANGLE'
bpy.context.view_layer.objects.active = delen[0]; bpy.ops.object.modifier_apply(modifier='rand')
for o in (kaart, delen[0]):
    for p in o.data.polygons: p.use_smooth = False
bpy.context.view_layer.update()
for o in bpy.data.objects: print('MAAT', o.name, [round(x * 1000, 1) for x in o.dimensions], 'mm')
bpy.ops.export_scene.gltf(filepath=UIT, export_format='GLB', export_image_format='AUTO', export_yup=True)
print('klaar')
