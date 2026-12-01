# blender -b --python tools/dieren/beverrat.py -- <bron.glb> <uit.glb> <werkmap> [proef]
# De beverrat (Myocastor coypus, ragondin) voor de kip-in-het-water (S8). Er bestaat geen vrij 3D-model van een hele beverrat (Sketchfab: alleen schedels;
# 1-12 gezocht op nutria, coypu, myocastor, ragondin, beaver rat), dus dit gaat uit van de best passende echte knaagdier-rig:
# "Rat" van rhcreations (Sketchfab 847629266c0f442da74fb132f46f3baf, CC BY 4.0; ophalen met `node tools/haal.mjs 847629266c0f442da74fb132f46f3baf <bron.glb>`),
# een witte labrat met skelet (36 botten, kaken apart) en een loopbeweging. Daarvan maakt dit script een beverrat:
#   - verhoudingen: lijf 20 % dikker, kop en kaken 15 % groter, oren half zo groot, achtervoeten groter (zwemvoeten), nek dikker;
#   - ware grootte: kop + romp 50 cm (snuit tot staartwortel), staart ± 35 cm, onderkant op y = 0, snuit naar +Z;
#   - vacht: de vachtfoto-textuur van het origineel herkleurd naar beverrat (donkerbruin rug, geelbruine tippen), huid (staart, poten, neus) donker grijsbruin,
#     witte snuit en kin, oranje voortanden, donkere ogen, witte snorharen;
#   - knopen: `bek` (tussen de voortanden, hangt aan de bovenkaak: daar komt de kip) en `waterlijn` (wateroppervlak bij zwemmen: alleen kop en rug erboven);
#   - bewegingen: lopen (van het origineel), zwemmen, staan, eten, bijten.
import bpy, sys, math, os
import numpy as np
from mathutils import Vector, Matrix, Euler, Quaternion

a = sys.argv[sys.argv.index("--") + 1:]
BRON, UIT, WERK = a[0], a[1], a[2]
PROEF = len(a) > 3 and a[3] == "proef"
os.makedirs(WERK, exist_ok=True)
KOP_ROMP, STAART = 0.50, 0.35

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=BRON)
sc = bpy.context.scene
bpy.data.objects.remove(bpy.data.objects["Icosphere"])
arm = bpy.data.objects["Rat Armature"]
meshes = [o for o in bpy.data.objects if o.type == "MESH"]
act = arm.animation_data.action
arm.animation_data.action = None

# --- hiërarchie plat, botnamen zonder achtervoegsel, IK-botten weg ---
for o in [arm] + meshes:
    mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
for o in list(bpy.data.objects):
    if o.type == "EMPTY": bpy.data.objects.remove(o)
for b in arm.data.bones: b.name = b.name.replace("_Rat_Armature", "").replace("Rat Armature_", "")
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="EDIT")
for eb in list(arm.data.edit_bones):
    if "_Ik_" in eb.name: arm.data.edit_bones.remove(eb)
for eb in arm.data.edit_bones: eb.inherit_scale = "NONE"
bpy.ops.object.mode_set(mode="OBJECT")
arm.data.bones["Bone.025"].name = "Kruin"
for pb in arm.pose.bones: pb.rotation_mode = "QUATERNION"

main = bpy.data.objects["Main_0"]; eyes = bpy.data.objects["Eyes_0"]

# --- oren kleiner (in de rustvorm): roze huid boven op de kop ---
def tex_van(mat):
    for n in mat.node_tree.nodes:
        if n.type == "TEX_IMAGE" and n.image: return n.image
    return None
huid_img = tex_van(main.data.materials[0])
W, H = huid_img.size
PX = np.array(huid_img.pixels[:], dtype=np.float32).reshape(H, W, 4)
uv = main.data.uv_layers.active.data
def kleur_bij(u, v):
    x = min(W - 1, max(0, int(u * W))); y = min(H - 1, max(0, int(v * H))); return PX[y, x, :3]
def glad(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
gk = main.vertex_groups["Bottom_Jaw_Bone"].index
kin_idx = [v.index for v in main.data.vertices if any(e.group == gk and e.weight > 0.5 for e in v.groups)]   # de onderkaak (kin)
roze_v = np.zeros(len(main.data.vertices), bool)
for poly in main.data.polygons:
    for li in poly.loop_indices:
        c = kleur_bij(*uv[li].uv); r, g, b = c
        if r - g > 0.07 and r > 0.5: roze_v[main.data.loops[li].vertex_index] = True
mw = main.matrix_world; mwi = mw.inverted()
co_w = [mw @ v.co for v in main.data.vertices]
for kant in (1, -1):
    oor = [i for i, p in enumerate(co_w) if roze_v[i] and p.z > 2.05 and 2.55 < p.y < 3.35 and p.x * kant > 0.12]
    if not oor: print("OOR niet gevonden", kant); continue
    zs = [co_w[i].z for i in oor]; basis = Vector((sum(co_w[i].x for i in oor) / len(oor), sum(co_w[i].y for i in oor) / len(oor), min(zs)))
    print("OOR", kant, len(oor), tuple(round(x, 2) for x in basis), round(max(zs), 2))
    # alle hoekpunten in de buurt van het oor (ook de vachtrand) mee, met een zachte overgang
    straal = max((co_w[i] - basis).length for i in oor)
    for i, p in enumerate(co_w):
        d = (p - basis).length
        if d < straal * 1.15 and p.z > basis.z - 0.05:
            w = 1.0 if i in set(oor) else max(0.0, 1 - (d / (straal * 1.15)))
            if p.z <= basis.z + 0.02 and i not in set(oor): w *= 0.3
            nieuw = basis + (p - basis) * (1 - 0.5 * w); nieuw.z -= 0.08 * w
            main.data.vertices[i].co = mwi @ nieuw

# --- stompere, bredere snuit (een rat heeft een spitse snuit, een beverrat een brede stompe): voorste deel van de kop korter en breder ---
for i, p in enumerate(co_w):
    w = glad(3.5, 4.0, p.y)
    if w > 0: main.data.vertices[i].co = mwi @ Vector((p.x * (1 + 0.15 * w), p.y - w * (p.y - 3.5) * 0.2, p.z))

# --- verhoudingen via de pose, daarna als rustvorm vastleggen ---
# staart: in het origineel 3,14 op 5,91 kop+romp (53 %); een beverrat heeft ± 70 % (35 op 50 cm), dus de staartbotten 1,3 keer zo lang
SCHAAL = {"Back_Bone_1": (1.22, 1, 1.3), "Back_Bone_2": (1.25, 1, 1.35), "Back_Bone_3": (1.22, 1, 1.3), "Tail_Bone_1": (1.6, 1.25, 1.6),
          "Tail_Bone_2": (2.1, 1.3, 2.1), "Tail_Bone_3": (1.9, 1.3, 1.9), "Tail_Bone_4": (1.6, 1.3, 1.6), "Tail_Bone_5": (1.3, 1.3, 1.3),
          "Neck_Bone": (1.3, 1, 1.3), "Head_Bone": (1.32,) * 3, "Top_Jaw_Bone": (1.32,) * 3, "Bottom_Jaw_Bone": (1.32,) * 3, "Kruin": (1.32,) * 3,
          "Right_Rear_Foot_Bone": (1.35, 1.2, 1.35), "Left_Rear_Foot_Bone": (1.35, 1.2, 1.35),
          "Right_Hip_Bone": (1.1, 1, 1.1), "Left_Hip_Bone": (1.1, 1, 1.1)}
for n, s in SCHAAL.items(): arm.pose.bones[n].scale = s
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
for o in meshes:
    e = o.evaluated_get(dg); m = e.to_mesh()
    cos = [v.co.copy() for v in m.vertices]; e.to_mesh_clear()
    for v, c in zip(o.data.vertices, cos): v.co = c
bpy.context.view_layer.objects.active = arm; arm.select_set(True)
bpy.ops.object.mode_set(mode="POSE"); bpy.ops.pose.armature_apply(selected=False); bpy.ops.object.mode_set(mode="EDIT")
for eb in arm.data.edit_bones: eb.inherit_scale = "FULL"
bpy.ops.object.mode_set(mode="OBJECT")

# --- draaien (snuit naar -Y in Blender = +Z in glTF) en op maat ---
def omtrek(objs=None, rust=True):
    arm.data.pose_position = "REST" if rust else "POSE"
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); pts = []
    for o in (objs or meshes):
        e = o.evaluated_get(dg); m = e.to_mesh(); pts += [o.matrix_world @ v.co for v in m.vertices]; e.to_mesh_clear()
    arm.data.pose_position = "POSE"
    return pts
pts = omtrek([main])
snuit = max(p.y for p in pts)
# staartwortel: waar de staart uit het lijf komt = kop van staartbot 2 ongeveer; meet hem als de achterkant van de romp (punten hoger dan 0,6 boven de staartas)
romp_achter = min(p.y for p in pts if p.z > 1.2)
staart_tip = min(p.y for p in pts)
s = KOP_ROMP / (snuit - romp_achter)
print(f"ORIG kop+romp {snuit - romp_achter:.2f}, staart {romp_achter - staart_tip:.2f} -> schaal {s:.4f}")
M = Matrix.Diagonal((s, s, s, 1)) @ Matrix.Rotation(math.pi, 4, "Z")
locfac = arm.matrix_world.to_scale()[0] * s
for o in [arm] + meshes: o.matrix_world = M @ o.matrix_world
for o in bpy.data.objects: o.select_set(o in [arm] + meshes)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for fc in (act.fcurves if hasattr(act, "fcurves") else [fc for l in act.layers for st in l.strips for cb in st.channelbags for fc in cb.fcurves]):
    if fc.data_path.endswith(".location"):
        for kp in fc.keyframe_points: kp.co.y *= locfac; kp.handle_left.y *= locfac; kp.handle_right.y *= locfac
pts = omtrek()
dz = -min(p.z for p in pts); dx = -(min(p.x for p in pts) + max(p.x for p in pts)) / 2
for o in [arm] + meshes: o.location += Vector((dx, 0, dz))
bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
pts = omtrek([main])
lijf = [p for p in pts if p.z > 0.05]
print(f"MAAT lengte {max(p.y for p in pts) - min(p.y for p in pts):.3f}  breed {max(p.x for p in pts) - min(p.x for p in pts):.3f}  hoog {max(p.z for p in pts):.3f}")

if PROEF:
    # proef: botassen bepalen. Elke pose apart renderen.
    sc.render.engine = "BLENDER_EEVEE"; sc.render.resolution_x = 480; sc.render.resolution_y = 300
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.75, 0.78, 0.8, 1)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = "ORTHO"; cam.data.ortho_scale = 1.0; cam.location = (2, -0.1, 0.15); cam.rotation_euler = (math.pi / 2, 0, math.pi / 2)
    for naam, bot, e in [("rust", None, None), ("achterbeen_x+", "Rear_Right_Leg_Bone_1", (40, 0, 0)), ("voorbeen_x+", "Front_Right_Leg_Bone_1", (40, 0, 0)),
                         ("staart_x+", "Tail_Bone_1", (25, 0, 0)), ("nek_x+", "Neck_Bone", (25, 0, 0)), ("kaak_x+", "Bottom_Jaw_Bone", (25, 0, 0)),
                         ("rug2_x+", "Back_Bone_2", (15, 0, 0)), ("staart_z+", "Tail_Bone_2", (0, 0, 40))]:
        for pb in arm.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0)
        if bot: arm.pose.bones[bot].rotation_quaternion = Euler([math.radians(x) for x in e]).to_quaternion()
        if naam == "staart_z+": cam.location = (0, -0.1, 2); cam.rotation_euler = (0, 0, 0)
        sc.render.filepath = os.path.join(WERK, f"proef-{naam}.png"); bpy.ops.render.render(write_still=True)
    sys.exit(0)

# ================= vacht, tanden, ogen =================
snuit_y = min(p.y for p in pts)                      # de snuit ligt nu op -Y (= +Z in het spel)
neus = min(pts, key=lambda p: p.y); NEUS_Z = neus.z
print(f"SNUIT y {snuit_y:.3f} neus z {NEUS_Z:.3f}")
co_w = [main.matrix_world @ v.co for v in main.data.vertices]
def glad(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
# witte snuit: voorste 5 cm van de kop, onder de neus, plus kin en lippen
wit = np.array([glad(snuit_y + 0.045, snuit_y + 0.02, p.y) * glad(NEUS_Z - 0.006, NEUS_Z - 0.02, p.z) for p in co_w], np.float32)
# neusspiegel donker: het puntje
neusw = np.array([glad(snuit_y + 0.02, snuit_y + 0.006, p.y) * glad(NEUS_Z - 0.028, NEUS_Z - 0.012, p.z) for p in co_w], np.float32)

def rasteren(gewicht):
    """per-hoekpunt gewicht -> masker in uv-ruimte (driehoeken van de mesh)."""
    msk = np.zeros((H, W), np.float32)
    for poly in main.data.polygons:
        vi = list(poly.vertices); li = list(poly.loop_indices)
        if max(gewicht[v] for v in vi) <= 0.01: continue
        for k in range(1, len(vi) - 1):
            idx = [0, k, k + 1]
            P = np.array([[uv[li[j]].uv[0] * W, uv[li[j]].uv[1] * H] for j in idx]); g = np.array([gewicht[vi[j]] for j in idx])
            x0, y0 = np.floor(P.min(0)).astype(int); x1, y1 = np.ceil(P.max(0)).astype(int)
            x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, W - 1), min(y1, H - 1)
            if x1 < x0 or y1 < y0: continue
            X, Y = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
            (ax, ay), (bx, by), (cx, cy) = P; den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
            if abs(den) < 1e-9: continue
            l1 = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / den; l2 = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / den; l3 = 1 - l1 - l2
            binnen = (l1 >= -0.02) & (l2 >= -0.02) & (l3 >= -0.02)
            val = l1 * g[0] + l2 * g[1] + l3 * g[2]
            sub = msk[y0:y1 + 1, x0:x1 + 1]; sub[binnen] = np.maximum(sub[binnen], val[binnen])
    for _ in range(3):   # zachte rand
        m2 = msk.copy(); m2[1:] += msk[:-1]; m2[:-1] += msk[1:]; m2[:, 1:] += msk[:, :-1]; m2[:, :-1] += msk[:, 1:]; msk = np.maximum(msk, m2 / 5)
    return msk

rgb = PX[..., :3]; r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
L = 0.3 * r + 0.59 * g + 0.11 * b
mx_ = rgb.max(-1); mn_ = rgb.min(-1); sat = (mx_ - mn_) / (mx_ + 1e-4)
huid = np.clip((r - g - 0.05) / 0.1, 0, 1) * np.clip((sat - 0.12) / 0.1, 0, 1)
Ln = np.clip((L - 0.40) / 0.5, 0, 1)[..., None]
# beverrat (foto's Wikimedia, 1-12): grijsbruine onderwol, lange dekharen met olijfgele tot geelbruine punten
DONKER = np.array([0.075, 0.06, 0.045]); LICHT = np.array([0.50, 0.41, 0.25])
vacht = DONKER + (LICHT - DONKER) * Ln ** 1.25
HUID = np.array([0.13, 0.115, 0.105]) * (0.6 + 0.9 * Ln)          # staart en poten: donker grijsbruin, geschubd
kleur = vacht * (1 - huid[..., None]) + HUID * huid[..., None]
mw_ = rasteren(wit)[..., None]
WIT = np.array([0.70, 0.68, 0.62]) * (0.75 + 0.4 * Ln)
kleur = kleur * (1 - 0.6 * mw_) + WIT * 0.6 * mw_
mneus = rasteren(neusw)[..., None]
kleur = kleur * (1 - 0.9 * mneus) + np.array([0.07, 0.06, 0.055]) * (0.8 + 0.4 * Ln) * 0.9 * mneus
def nieuw_beeld(naam, arr):
    im = bpy.data.images.new(naam, arr.shape[1], arr.shape[0], alpha=False)
    full = np.ones((arr.shape[0], arr.shape[1], 4), np.float32); full[..., :3] = np.clip(arr, 0, 1)
    im.pixels.foreach_set(full.ravel()); im.filepath_raw = os.path.join(WERK, naam + ".png"); im.file_format = "PNG"; im.save()
    return im
vacht_img = nieuw_beeld("beverrat_vacht", kleur)

def materiaal(naam, img, rough, kl=None):
    m = bpy.data.materials.new(naam); m.use_nodes = True; nt = m.node_tree; bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = rough
    if img is not None:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = img; nt.links.new(t.outputs["Color"], bsdf.inputs["Base Color"])
    elif kl: bsdf.inputs["Base Color"].default_value = (*kl, 1)
    return m
main.data.materials[0] = materiaal("vacht", vacht_img, 0.88)
eyes.data.materials[0] = materiaal("oog", None, 0.45, (0.025, 0.018, 0.012))

# ================= snijtanden en mondholte =================
# De mond van het origineel (tandvlees, gebit, tong) zit verkeerd in het bestand (achter het lijf, gedraaid): weg, en vervangen door
# de vier snijtanden die je bij een beverrat ziet (fel oranje: ijzer in het glazuur) en een donkere mondholte, vast aan de kaken.
# Maten naar de schedels op Sketchfab (RISD Nature Lab, MRI PAS): bovenste snijtanden samen ± 13 mm breed, ± 15 mm zichtbaar.
weg = [x for x in meshes if x.name.startswith("Mouth inner")]
meshes = [x for x in meshes if x not in weg]
for o in weg: bpy.data.objects.remove(o)
import bmesh
def blok(naam, midden, maat, kantel, bot, mat):
    me = bpy.data.meshes.new(naam); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=2, use_grid_fill=True)
    for v in bm.verts:
        v.co = Vector((v.co.x * maat[0], v.co.y * maat[1], v.co.z * maat[2]))
        v.co.y += 0.5 * (v.co.z / maat[2] + 0.5) ** 2 * maat[1] * kantel     # licht gebogen, zoals een knaagtand
    bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(naam, me); sc.collection.objects.link(ob)
    ob.location = midden; me.materials.append(mat)
    vg = ob.vertex_groups.new(name=bot); vg.add(range(len(me.vertices)), 1.0, "REPLACE")
    return ob
TAND = materiaal("tanden", None, 0.3, (0.80, 0.33, 0.04)); MOND = materiaal("mond", None, 0.7, (0.12, 0.04, 0.04))
# waar boven- en ondertanden elkaar raken: de mondspleet, de onderrand van de bovenlip vooraan (gemeten op het profiel van de snuit)
arm.data.pose_position = "REST"; bpy.context.view_layer.update()
_e = main.evaluated_get(bpy.context.evaluated_depsgraph_get()); _m = _e.to_mesh(); rust = [main.matrix_world @ v.co for v in _m.vertices]; _e.to_mesh_clear()
arm.data.pose_position = "POSE"
kin = [rust[i] for i in kin_idx if abs(rust[i].x) < 0.012]
KIN_Y = min(p.y for p in kin); LIP = max(p.z for p in kin if p.y < KIN_Y + 0.008)
print(f"LIP {LIP:.3f} kin {KIN_Y:.3f} (neus {NEUS_Z:.3f}, snuit {snuit_y:.3f})")
delen = []
TANDY = KIN_Y - 0.004   # bovenste snijtanden net voor de kin, onder de bovenlip
for kant in (-1, 1):
    delen.append(blok("tand", Vector((kant * 0.0042, TANDY - 0.003, LIP + 0.004)), (0.0082, 0.0045, 0.028), -1.6, "Top_Jaw_Bone", TAND))
    delen.append(blok("tand", Vector((kant * 0.0028, TANDY + 0.0045, LIP - 0.003)), (0.005, 0.003, 0.012), 0.8, "Bottom_Jaw_Bone", TAND))
delen.append(blok("mond", Vector((0, KIN_Y + 0.022, LIP + 0.001)), (0.02, 0.035, 0.01), 0, "Bottom_Jaw_Bone", MOND))
for ob in delen:
    for o_ in bpy.data.objects: o_.select_set(o_ in delen)
bpy.context.view_layer.objects.active = delen[0]; bpy.ops.object.join()
gebit = delen[0]; gebit.name = "gebit"
md = gebit.modifiers.new("arm", "ARMATURE"); md.object = arm
meshes.append(gebit)
print(f"GEBIT snijtanden op {100 * (LIP):.1f} cm hoogte, {100 * (snuit_y + 0.011):.1f} cm")

# ================= knopen: bek =================
BEK = Vector((0, TANDY - 0.008, LIP))
print(f"BEK {tuple(round(x, 3) for x in BEK)}  (snuit {snuit_y:.3f})")
bek = bpy.data.objects.new("bek", None); sc.collection.objects.link(bek); bek.empty_display_size = 0.02
bek.parent = arm; bek.parent_type = "BONE"; bek.parent_bone = "Top_Jaw_Bone"
bpy.context.view_layer.update(); bek.matrix_world = Matrix.Translation(BEK)

# ================= bewegingen =================
act.name = "lopen"
FPS = 24; sc.render.fps = FPS
def q(x=0, y=0, z=0): return Euler((math.radians(x), math.radians(y), math.radians(z))).to_quaternion()
def nieuwe_clip(naam, frames, pose_bij):
    a_ = bpy.data.actions.new(naam); a_.use_fake_user = True
    arm.animation_data.action = a_
    for f in frames:
        for pb in arm.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
        for bot, rot in pose_bij(f).items(): arm.pose.bones[bot].rotation_quaternion = q(*rot)
        for pb in arm.pose.bones: pb.keyframe_insert("rotation_quaternion", frame=f, group=pb.name)
    return a_
S = lambda f, n, fase=0: math.sin(2 * math.pi * (f - 1) / n + fase)
# zwemmen (1 s): kop omhoog, voorpoten tegen de borst, achterpoten trappen om en om (zwemvliezen), staart sleept en zwiept zacht
def zwem(f):
    n = 24; p = {"Back_Bone_1": (-7, 0, 0), "Neck_Bone": (28, 0, 0), "Head_Bone": (6, 0, 0),
                 "Front_Right_Leg_Bone_1": (-55, 0, 0), "Front_Left_Leg_Bone_1": (-55, 0, 0), "Front_Right_Leg_Bone_2": (50, 0, 0), "Front_Left_Leg_Bone_2": (50, 0, 0),
                 "Rear_Right_Leg_Bone_1": (-25 + 35 * S(f, n), 0, 0), "Rear_Left_Leg_Bone_1": (-25 + 35 * S(f, n, math.pi), 0, 0),
                 "Rear_Right_Leg_Bone_2": (15 * S(f, n, -1.0), 0, 0), "Rear_Left_Leg_Bone_2": (15 * S(f, n, math.pi - 1.0), 0, 0),
                 "Right_Rear_Foot_Bone": (-30 + 30 * S(f, n, -2.0), 0, 0), "Left_Rear_Foot_Bone": (-30 + 30 * S(f, n, math.pi - 2.0), 0, 0)}
    for k in range(1, 6): p[f"Tail_Bone_{k}"] = ((10 if k == 1 else -4 if k == 2 else 0), 0, 7 * S(f, n, -0.9 * k))
    return p
nieuwe_clip("zwemmen", range(1, 26, 2), zwem)
def staan(f):
    n = 96; return {"Neck_Bone": (3 + 3 * S(f, n / 2), 0, 0), "Head_Bone": (0, 0, 10 * S(f, n)), "Back_Bone_2": (1.5 * S(f, n / 4), 0, 0),
                    "Tail_Bone_4": (0, 0, 6 * S(f, n)), "Tail_Bone_5": (0, 0, 8 * S(f, n, -0.6))}
nieuwe_clip("staan", range(1, 98, 4), staan)
def eten(f):
    n = 8; return {"Neck_Bone": (-22, 0, 0), "Head_Bone": (-12, 0, 0), "Bottom_Jaw_Bone": (5 + 5 * S(f, n), 0, 0), "Back_Bone_1": (-4, 0, 0)}
nieuwe_clip("eten", range(1, 34, 1), eten)
# bijten (0,8 s, niet herhalen): bek open, uitvallen naar voren-omlaag, dichtklappen, kop weer op (met de buit)
BIJT = {1: (0, 0, 0), 6: (12, 2, 22), 11: (-18, -8, 26), 14: (-16, -6, 0), 20: (2, 0, 0)}
def bijten(f): n_, h_, k_ = BIJT[f]; return {"Neck_Bone": (n_, 0, 0), "Head_Bone": (h_, 0, 0), "Bottom_Jaw_Bone": (k_, 0, 0)}
nieuwe_clip("bijten", list(BIJT), bijten)

# waterlijn: in de zwemhouding steken alleen de kop (ogen, neus, oren) en een streep rug boven water
arm.animation_data.action = bpy.data.actions["zwemmen"]; sc.frame_set(1)
romp = omtrek([main], rust=False); ogen = omtrek([eyes], rust=False)
rug = max(p.z for p in romp if p.y > snuit_y + 0.12)
oog_onder = min(p.z for p in ogen)
WL = min(rug - 0.035, oog_onder - 0.008)
print(f"WATERLIJN {WL:.3f}  (rug {rug:.3f}, onderkant ogen {oog_onder:.3f}; boven water: rug {100 * (rug - WL):.1f} cm)")
wl = bpy.data.objects.new("waterlijn", None); sc.collection.objects.link(wl); wl.location = (0, 0, WL)
arm.animation_data.action = act; sc.frame_set(1)

# snorharen: losse dunne eilandjes in de mesh vooraan de kop; hun stuk textuur wordt wit (beverrat: lange witte snorharen)
import bmesh as _bm
bm = _bm.new(); bm.from_mesh(main.data); bm.verts.ensure_lookup_table(); gezien = set(); snor = np.zeros(len(main.data.vertices), np.float32)
for v in bm.verts:
    if v.index in gezien: continue
    eil = []; stapel = [v]; gezien.add(v.index)
    while stapel:
        x = stapel.pop(); eil.append(x.index)
        for e in x.link_edges:
            o_ = e.other_vert(x)
            if o_.index not in gezien: gezien.add(o_.index); stapel.append(o_)
    if len(eil) < 40:
        P = [co_w[i] for i in eil]; lang = max((P[i] - P[j]).length for i in range(len(P)) for j in range(i + 1, len(P))) if len(P) > 1 else 0
        if lang > 0.02 and min(p.y for p in P) < snuit_y + 0.08:
            for i in eil: snor[i] = 1
bm.free(); print("SNORHAREN hoekpunten", int(snor.sum()))
if snor.sum():
    ms = rasteren(snor)[..., None]; kl = np.array(vacht_img.pixels[:], np.float32).reshape(H, W, 4)[..., :3]
    kl = kl * (1 - ms) + np.array([0.85, 0.84, 0.80]) * ms; full = np.ones((H, W, 4), np.float32); full[..., :3] = kl
    vacht_img.pixels.foreach_set(full.ravel()); vacht_img.save()

# ================= weg =================
arm.name = "beverrat"; main.name = "vacht"
bpy.ops.export_scene.gltf(filepath=UIT, export_format="GLB", export_animation_mode="ACTIONS", export_yup=True, export_skins=True,
                          export_image_format="WEBP", export_cameras=False, export_lights=False)
print("geschreven", UIT)
