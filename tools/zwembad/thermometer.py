# blender -b --python tools/zwembad/thermometer.py -- <zeehond.glb> <uit.glb>
# De drijvende zwembadthermometer met het witte zeehondje (Bob 6-12, ref/zwembad-tegels-pad-zeehond.jpg): een glanzend wit-lila keramisch
# zeehondje dat rechtop zit op een ronde witte drijver, met eronder de doorzichtige staaf van de thermometer aan een kort koordje.
# Zeehond: "Cute Baby Seal 3D Model" van ahmed.tandt (Sketchfab 2c00578bba9c46749f9c712f408c7700, CC BY 4.0; ophalen met
#   node tools/haal.mjs 2c00578bba9c46749f9c712f408c7700 <zeehond.glb>), opnieuw gekleurd als wit geglazuurd aardewerk (de foto).
# Maten (foto, naast de tegeltjes van 5 cm): drijver ⌀ 13 cm en 3,5 cm hoog, zeehondje 13 cm hoog en 16 cm lang: samen ± 17 cm boven de staaf.
# Assen in de .glb: y omhoog, snuit naar +z; y = 0 is de waterlijn (de drijver ligt 1,5 cm diep). Knopen: "zeehond", "drijver", "staaf".
import bpy, bmesh, sys, math, mathutils
import numpy as np
argv = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=argv[0])
zh = [o for o in bpy.context.scene.objects if o.type == "MESH"][0]
# alle ouders weg, de draaiing in de hoekpunten
mw = zh.matrix_world.copy(); zh.parent = None; zh.matrix_world = mw
bpy.context.view_layer.objects.active = zh; zh.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in list(bpy.context.scene.objects):
    if o != zh: bpy.data.objects.remove(o)
zh.name = "zeehond"
# lichter: 40 % van de driehoeken (het is een klein ding in het bad) en texturen van 512 px
d = zh.modifiers.new("dec", "DECIMATE"); d.ratio = 0.4; bpy.ops.object.modifier_apply(modifier="dec")
for im in bpy.data.images:
    if im.size[0] > 512: im.scale(512, 512)
# snuit naar +x in de bron; in Blender is -y "voor" bij de glTF-uitvoer (+z in three.js): een kwartslag om z
me = zh.data; me.transform(mathutils.Matrix.Rotation(-math.pi / 2, 4, "Z"))
vs = np.array([v.co[:] for v in me.vertices]); mn, mx = vs.min(0), vs.max(0)
H = 0.13; s = H / (mx[2] - mn[2])
me.transform(mathutils.Matrix.Translation((-(mn[0] + mx[0]) / 2 * s, -(mn[1] + mx[1]) / 2 * s, 0)) @ mathutils.Matrix.Diagonal((s, s, s, 1)) @ mathutils.Matrix.Translation((0, 0, -mn[2])))
me.update()
vs = np.array([v.co[:] for v in me.vertices]); print("zeehond", (vs.max(0) - vs.min(0)).round(3))
# opnieuw kleuren: wit geglazuurd aardewerk met een lila-grijze zweem; donkere delen (ogen, neus) worden zacht grijs-lila (op de foto is het oog een ondiep kuiltje)
mat = zh.active_material; nt = mat.node_tree; bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
img = None
for l in bsdf.inputs["Base Color"].links: img = l.from_node.image
if img:
    px = np.array(img.pixels[:]).reshape(-1, 4); lum = px[:, :3] @ np.array([0.3, 0.55, 0.15])
    k = np.clip((lum - lum.min()) / max(1e-3, np.percentile(lum, 90) - lum.min()), 0, 1) ** 0.6
    donker, licht = np.array([0.42, 0.40, 0.48]), np.array([0.86, 0.85, 0.90])   # lineair (Blender rekent beelden lineair)
    px[:, :3] = donker * (1 - k[:, None]) + licht * k[:, None]; img.pixels[:] = px.ravel(); img.update()
    img.filepath_raw = "//zeehond-kleur.png"; img.file_format = "PNG"; img.pack()
for naam in ("Metallic", "Roughness"):
    for l in list(bsdf.inputs[naam].links): nt.links.remove(l)
bsdf.inputs["Metallic"].default_value = 0.0; bsdf.inputs["Roughness"].default_value = 0.18   # glazuur
mat.name = "zeehond-aardewerk"
# zit op de drijver
DH, DR = 0.035, 0.065
zh.location.z = DH
# de drijver: een ronde schijf met afgeronde randen (draaivorm), wit met een smalle lichtblauwe band onderaan (foto)
def draaivorm(naam, profiel, n=40):
    bm = bmesh.new(); ringen = []
    for (r, z) in profiel:
        ringen.append([bm.verts.new((r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z)) for i in range(n)])
    for a, b in zip(ringen, ringen[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    for ring, omh in ((ringen[0], False), (ringen[-1], True)):
        f = bm.faces.new(ring if omh else ring[::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    m = bpy.data.meshes.new(naam); bm.to_mesh(m); bm.free(); o = bpy.data.objects.new(naam, m); bpy.context.scene.collection.objects.link(o)
    for p in m.polygons: p.use_smooth = True
    return o
prof = [(0.012, 0.0)] + [(DR - 0.012 + 0.012 * math.sin(a), 0.012 - 0.012 * math.cos(a)) for a in np.linspace(0, math.pi / 2, 5)] + \
       [(DR, DH - 0.01)] + [(DR - 0.01 + 0.01 * math.cos(a), DH - 0.01 + 0.01 * math.sin(a)) for a in np.linspace(0, math.pi / 2, 5)] + [(0.0, DH)]
drijver = draaivorm("drijver", prof)
def stof(naam, kleur, ruw, alfa=1.0):
    m = bpy.data.materials.new(naam); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*kleur, 1); b.inputs["Roughness"].default_value = ruw
    if alfa < 1: b.inputs["Alpha"].default_value = alfa; m.blend_method = "BLEND"
    return m
wit, blauw = stof("drijver-wit", (0.88, 0.88, 0.9), 0.2), stof("drijver-blauw", (0.35, 0.62, 0.85), 0.3)
drijver.data.materials.append(wit); drijver.data.materials.append(blauw)
for p in drijver.data.polygons:
    if p.center.z < 0.011: p.material_index = 1
# de staaf: een doorzichtige buis van 16 cm met een rood vloeistofdraadje, aan een kort grijs koordje onder de drijver
bpy.ops.mesh.primitive_cylinder_add(radius=0.006, depth=0.012, location=(0, 0, -0.006)); koord = bpy.context.object; koord.name = "koord"
koord.data.materials.append(stof("koord", (0.35, 0.36, 0.36), 0.8))
bpy.ops.mesh.primitive_cylinder_add(radius=0.011, depth=0.16, vertices=16, location=(0, 0, -0.012 - 0.08)); buis = bpy.context.object; buis.name = "staaf"
buis.data.materials.append(stof("staaf-glas", (0.75, 0.8, 0.78), 0.1, 0.55))
bpy.ops.mesh.primitive_cylinder_add(radius=0.0025, depth=0.12, vertices=8, location=(0, 0.0, -0.012 - 0.09)); draad = bpy.context.object; draad.name = "draad"
draad.data.materials.append(stof("vloeistof", (0.7, 0.08, 0.06), 0.4))
for o in (koord, draad): o.parent = buis; o.matrix_parent_inverse = buis.matrix_world.inverted()
# alles in één ouder "thermometer"; de waterlijn op 0: de drijver ligt 1,5 cm diep
top = bpy.data.objects.new("thermometer", None); bpy.context.scene.collection.objects.link(top)
for o in (zh, drijver, buis): o.parent = top
top.location.z = -0.015
bpy.ops.object.select_all(action="SELECT"); bpy.context.view_layer.objects.active = top
bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
bpy.ops.export_scene.gltf(filepath=argv[1], export_format="GLB", export_image_format="WEBP", export_draco_mesh_compression_enable=False, export_apply=True)
print("geschreven", argv[1])
