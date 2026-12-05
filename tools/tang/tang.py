# blender -b -P tools/tang/tang.py -- <bron.glb> <uit.glb>
# De onthaaktang (Bob 4-12, ref/meerval-landen.mp4): "Long Nose Pliers" van lemanitek (Sketchfab, CC BY 4.0).
# Geschaald naar 30 cm (een lange onthaaktang), in het spel de punt langs +z en de scharnieras langs +y, en de oorsprong in de handgreep
# (waar de hand hem vasthoudt). Het metaal iets donkerder, zoals op de video (zwart staal; de handgrepen blijven rood).
import bpy, sys, mathutils
src, uit = sys.argv[sys.argv.index("--") + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
obs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
for o in obs:
    o.data.transform(o.matrix_world); o.matrix_world = mathutils.Matrix.Identity(4)
bpy.ops.object.select_all(action="DESELECT")
for o in obs: o.select_set(True)
bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM"); bpy.ops.object.join()
o = bpy.context.view_layer.objects.active; o.name = "onthaaktang"
for x in list(bpy.context.scene.objects):
    if x.type == "EMPTY": bpy.data.objects.remove(x)
ws = [v.co.copy() for v in o.data.vertices]
xmin = min(w.x for w in ws); xmax = max(w.x for w in ws)
gem = lambda l: sum(l, mathutils.Vector()) / len(l)
tip = gem([w for w in ws if w.x < xmin + 0.03]); greep = gem([w for w in ws if w.x > xmax - 0.1])
z = (tip - greep).normalized(); y = mathutils.Vector((0, 0, 1)); y = (y - z * y.dot(z)).normalized(); x = y.cross(z)
# in het spel (glTF, y omhoog): de punt langs +z, het scharnier langs +y. Blender schrijft glTF (x, y, z) als Blender (x, -z, y),
# dus hier: Blender x = x, Blender y = -(punt), Blender z = scharnier.
R = mathutils.Matrix((x, -z, y))
k = 0.30 / (xmax - xmin)
for v in o.data.vertices: v.co = (R @ (v.co - greep)) * k
o.data.update()
# metaal donkerder: in de basiskleur-textuur, naar het metaal-kanaal (B van metallicRoughness); de handgrepen zijn niet-metaal
import numpy as np
for m in o.data.materials:
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    def bron(sock):
        n = sock.links[0].from_node if sock.links else None
        while n is not None and n.type != "TEX_IMAGE": n = n.inputs[0].links[0].from_node if n.inputs and n.inputs[0].links else None
        return n.image if n else None
    kleur, metaal = bron(b.inputs["Base Color"]), bron(b.inputs["Metallic"])
    print("BEELDEN", kleur and kleur.name, metaal and metaal.name)
    if kleur and metaal and tuple(kleur.size) == tuple(metaal.size):
        c = np.array(kleur.pixels[:]).reshape(-1, 4); mt = np.array(metaal.pixels[:]).reshape(-1, 4)[:, 2:3]
        c[:, :3] *= 1 - 0.62 * mt; kleur.pixels[:] = c.ravel(); kleur.pack()
ws = [v.co for v in o.data.vertices]; print("TANG", [round(max(w[i] for w in ws) - min(w[i] for w in ws), 3) for i in range(3)], len(o.data.polygons))
bpy.ops.export_scene.gltf(filepath=uit, export_format="GLB", export_apply=True)
