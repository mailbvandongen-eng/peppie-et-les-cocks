# Blender: de cobra (vuurwerk) op ware grootte. blender -b -P tools/cobra/maak.py -- <in.glb> <uit.glb>
# Bron: "Dynamite stick" van bumstrum (Sketchfab, CC BY 4.0), zoals in Fatbike Sniper. Een Cobra 6 is een koker van ± 10 cm
# met een doorsnede van ± 2 cm en een kort lontje. Het model is een staaf met lont (koker 5 : 1, net als een cobra): de koker
# wordt 10 cm. Uitkomst: liggend, de koker langs Z met de lont aan de +Z-kant, het midden van de koker op x = z = 0, onderkant op y = 0.
import bpy, sys, math
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index("--") + 1:]; IN, UIT = a[0], a[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=IN)
mesh = [o for o in bpy.context.scene.objects if o.type == "MESH"]
for o in mesh: o.select_set(True)
bpy.context.view_layer.objects.active = mesh[0]
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM"); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in list(bpy.context.scene.objects):
    if o.type != "MESH": bpy.data.objects.remove(o)
vs = [v.co.copy() for o in mesh for v in o.data.vertices]
# de koker: alle punten met de volle straal (de lont is dunner)
R = max(math.hypot(v.x, v.y) for v in vs)
koker = [v.z for v in vs if math.hypot(v.x, v.y) > R * 0.92]
z0, z1 = min(koker), max(koker); s = 0.10 / (z1 - z0); mid = (z0 + z1) / 2
M = Matrix.Rotation(math.radians(90), 4, "X") @ Matrix.Diagonal((s, s, s, 1)) @ Matrix.Translation((0, 0, -mid))
for o in mesh: o.data.transform(M); o.data.update()
vs = [v.co for o in mesh for v in o.data.vertices]
zmin = min(v.z for v in vs)
for o in mesh: o.data.transform(Matrix.Translation((0, 0, -zmin))); o.data.update()
for o in mesh: o.name = "cobra"; o.data.name = "cobra"
vs = [v.co for o in mesh for v in o.data.vertices]
lo = [min(v[i] for v in vs) for i in range(3)]; hi = [max(v[i] for v in vs) for i in range(3)]
print("KLAAR koker", round((z1 - z0) * s, 4), "doorsnede", round(2 * R * s, 4), "maat (blender xyz)", [round(hi[i] - lo[i], 4) for i in range(3)])
bpy.ops.export_scene.gltf(filepath=UIT, export_format="GLB", export_yup=True)
