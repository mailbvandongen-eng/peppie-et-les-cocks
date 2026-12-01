# blender -b -P overzet.py -- <in.bvh> <van> <tot> <naam> <figuur.glb> <uit.glb>
# LET OP: noem de beweging "Breaststroke_Loop" (met de naam "schoolslag" bewaarde de exporter alleen de beginhouding). Daarna: node tools/zwemmen/kaal.mjs (lijf eruit) en gltf-transform meshopt.
# Zet een CMU-opname (BVH, rusthouding T) over op het skelet van het spel (DEF-botten, rusthouding T): per bot de draaiing
# ten opzichte van de rusthouding, in wereldassen. Eén beweging, op de plek (de heup draait mee, verschuift niet).
import bpy, sys, math
from mathutils import Matrix, Quaternion
a = sys.argv[sys.argv.index("--") + 1:]; BVH, VAN, TOT, NAAM, FIG, UIT = a[0], int(a[1]), int(a[2]), a[3], a[4], a[5]
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
bpy.ops.import_scene.gltf(filepath=FIG)
T = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
for ac in list(bpy.data.actions): bpy.data.actions.remove(ac)
bpy.ops.import_anim.bvh(filepath=BVH, axis_forward="Z", axis_up="Y", global_scale=1.0, frame_start=1, use_fps_scale=False, rotate_mode="NATIVE")
S = [o for o in bpy.data.objects if o.type == "ARMATURE" and o != T][0]
KAART = {"root": "DEF-hips", "lowerback": "DEF-spine.001", "upperback": "DEF-spine.002", "thorax": "DEF-spine.003", "lowerneck": "DEF-neck", "head": "DEF-head"}
for k, K in (("l", "L"), ("r", "R")):
    KAART.update({f"{k}clavicle": f"DEF-shoulder.{K}", f"{k}humerus": f"DEF-upper_arm.{K}", f"{k}radius": f"DEF-forearm.{K}", f"{k}hand": f"DEF-hand.{K}",
                  f"{k}femur": f"DEF-thigh.{K}", f"{k}tibia": f"DEF-shin.{K}", f"{k}foot": f"DEF-foot.{K}", f"{k}toes": f"DEF-toe.{K}"})
namen = [b.name for b in T.data.bones]
KAART = {s: t for s, t in KAART.items() if t in namen and s in S.data.bones}
print("KAART", len(KAART), [t for t in KAART.values()])
# rusthoudingen in wereldassen
def rust(arm, b): return (arm.matrix_world @ arm.data.bones[b].matrix_local).to_quaternion()
S0 = {s: rust(S, s) for s in KAART}; T0 = {t: rust(T, t) for t in KAART.values()}
# hiërarchie-volgorde van het doel
volg = [];
def loop(b):
    volg.append(b.name); [loop(c) for c in b.children]
for b in T.data.bones:
    if b.parent is None: loop(b)
omgekeerd = {t: s for s, t in KAART.items()}
OMDRAAI = Quaternion((1, 0, 0), math.pi) if "--om" in sys.argv else Quaternion()   # buik naar beneden en de kop vooruit
act = bpy.data.actions.new(NAAM); T.animation_data_create(); T.animation_data.action = act
sc = bpy.context.scene; stap = 4; n = 0
for fr in range(VAN, TOT + 1, stap):
    sc.frame_set(fr); bpy.context.view_layer.update()
    for t in volg:
        if t not in omgekeerd: continue
        s = omgekeerd[t]; Sw = (S.matrix_world @ S.pose.bones[s].matrix).to_quaternion()
        doel = OMDRAAI @ Sw @ S0[s].inverted() @ T0[t]
        pb = T.pose.bones[t]; mw = T.matrix_world @ pb.matrix; loc = mw.to_translation()
        nieuw = Matrix.LocRotScale(loc, doel, mw.to_scale()); pb.matrix = T.matrix_world.inverted() @ nieuw
        bpy.context.view_layer.update()
        pb.rotation_mode = "QUATERNION"; pb.keyframe_insert("rotation_quaternion", frame=n + 1)
    n += 1
print("SLEUTELS", n)
# alleen het skelet met deze ene beweging wegschrijven
for o in list(bpy.data.objects):
    if o != T and o.parent != T: bpy.data.objects.remove(o)   # het lijf gaat mee (anders bewaart de exporter de beweging niet); tools/zwemmen/kaal.mjs haalt het er daarna uit
sc.frame_start, sc.frame_end = 1, n; sc.render.fps = int(120 / stap)
bpy.ops.export_scene.gltf(filepath=UIT, export_format="GLB", export_animations=True, export_animation_mode="ACTIVE_ACTIONS", export_force_sampling=True, export_skins=True, export_def_bones=False)
print("KLAAR", UIT)
