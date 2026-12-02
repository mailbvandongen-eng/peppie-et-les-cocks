# blender -b -P ezel2schaap.py -- <ezel.glb> <schaap.glb> <uit.glb>
# Echte viervoeter-bewegingen van de ezel (WildMesh_3D: lopen, draven, eten) op het skelet van het schaap (kenchoo). Per bot de draaiing
# ten opzichte van de rustende stand (ezel: eerste beeld van H_Idle_01, schaap: eerste beeld van zijn eigen rustbeweging), in wereldassen,
# gedraaid naar de kijkrichting van het schaap; op de plek (geen verplaatsing).
import bpy, sys, math
from mathutils import Matrix, Quaternion, Vector
a = sys.argv[sys.argv.index("--") + 1:]; EZEL, SCHAAP, UIT = a[0], a[1], a[2]
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for ac in list(bpy.data.actions): bpy.data.actions.remove(ac)
bpy.ops.import_scene.gltf(filepath=SCHAAP); S = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]; s_acts = set(bpy.data.actions.keys())
bpy.ops.import_scene.gltf(filepath=EZEL); D = [o for o in bpy.data.objects if o.type == "ARMATURE" and o != S][0]
def bot(arm, begin):
    for b in arm.pose.bones:
        if b.name.startswith(begin): return b.name
    raise SystemExit("geen bot " + begin)
KAART = [("Pelvis", "Body"), ("Spine_", "Back"), ("Spine1", "Torso_"), ("Spine2", "Torso2"), ("Neck_", "Neck1"), ("Neck1", "Neck2"), ("Neck2", "Neck3"), ("Head", "Head"),
         ("L_Thigh", "BackLeg.L"), ("L_Calf", "BackUpperLeg.L"), ("L_HorseLink", "BackLowerLeg.L"), ("R_Thigh", "BackLeg.R"), ("R_Calf", "BackUpperLeg.R"), ("R_HorseLink", "BackLowerLeg.R"),
         ("L_Clavicle", "FrontShoulder.L"), ("L_UpperArm", "FrontUpperLeg.L"), ("L_Forearm", "FrontLowerLeg.L"), ("R_Clavicle", "FrontShoulder.R"), ("R_UpperArm", "FrontUpperLeg.R"), ("R_Forearm", "FrontLowerLeg.R"),
         ("Tail01", "Tail1"), ("Tail02_039", "Tail2")]
paren = [(bot(D, d), bot(S, s)) for d, s in KAART]
print("KAART", paren)
sc = bpy.context.scene
def zet_actie(arm, naam):
    arm.animation_data_create(); arm.animation_data.action = bpy.data.actions[naam]
def wq(arm, b): return (arm.matrix_world @ arm.pose.bones[b].matrix).to_quaternion()
def wpos(arm, b): return (arm.matrix_world @ arm.pose.bones[b].matrix).to_translation()
# de rustende stand
idle_d = f"H_Idle_01_{D.name}"; zet_actie(D, idle_d)   # de botten zitten in de actie met de naam van het skelet (de andere bevat alleen de bovenste knoop)
s_idle = max(s_acts, key=lambda n: len(bpy.data.actions[n].fcurves)); zet_actie(S, s_idle)
sc.frame_set(1); bpy.context.view_layer.update()
D0 = {d: wq(D, d) for d, _ in paren}; S0 = {s: wq(S, s) for _, s in paren}
# de kijkrichting: van het bekken naar de kop, plat; R draait die van de ezel naar die van het schaap
fd = (wpos(D, bot(D, "Head")) - wpos(D, bot(D, "Pelvis"))); fd.z = 0; fd.normalize()
fs = (wpos(S, bot(S, "Head")) - wpos(S, bot(S, "Body"))); fs.z = 0; fs.normalize()
R = fd.rotation_difference(fs); Ri = R.inverted()
print("RICHTING ezel", tuple(round(v, 2) for v in fd), "schaap", tuple(round(v, 2) for v in fs))
volg = []
def loop(b):
    volg.append(b.name); [loop(c) for c in b.children]
for b in S.data.bones:
    if b.parent is None: loop(b)
naarD = {s: d for d, s in paren}
for bron, naam in [("H_Walk", "lopen"), ("H_Trot", "draven"), ("H_Eat", "grazen"), ("H_Idle_02_HeadShake", "kopschudden")]:
    src = [n for n in bpy.data.actions.keys() if n == f"{bron}_{D.name}"]
    if not src: print("GEEN", bron); continue
    act_d = bpy.data.actions[src[0]]; zet_actie(D, src[0]); f0, f1 = [int(v) for v in act_d.frame_range]
    act = bpy.data.actions.new(naam); S.animation_data.action = act
    for i, fr in enumerate(range(f0, f1 + 1)):
        sc.frame_set(fr); bpy.context.view_layer.update()
        for s in volg:
            if s not in naarD: continue
            d = naarD[s]; delta = wq(D, d) @ D0[d].inverted(); doel = (R @ delta @ Ri) @ S0[s]
            pb = S.pose.bones[s]; mw = S.matrix_world @ pb.matrix; nieuw = Matrix.LocRotScale(mw.to_translation(), doel, mw.to_scale()); pb.matrix = S.matrix_world.inverted() @ nieuw
            bpy.context.view_layer.update(); pb.rotation_mode = "QUATERNION"; pb.keyframe_insert("rotation_quaternion", frame=i + 1)
    act.use_fake_user = True; print("ACTIE", naam, f1 - f0 + 1, "beelden")
    S.animation_data.action = None
    for pb in S.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
# alleen het schaap wegschrijven, met zijn eigen rustbeweging en de nieuwe
houd = set()
def onder(o):
    houd.add(o); [onder(c) for c in o.children]
top = S
while top.parent: top = top.parent
onder(top)
for o in list(bpy.data.objects):
    if o not in houd: bpy.data.objects.remove(o)
for n in list(bpy.data.actions.keys()):
    if n not in s_acts and n not in ("lopen", "draven", "grazen", "kopschudden"): bpy.data.actions.remove(bpy.data.actions[n])
S.animation_data.action = bpy.data.actions[s_idle]
bpy.ops.export_scene.gltf(filepath=UIT, export_format="GLB", export_animations=True, export_animation_mode="ACTIONS", export_force_sampling=True)
print("KLAAR", UIT)
