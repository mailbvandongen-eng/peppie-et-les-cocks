# blender -b --python-use-system-env -P tools/ubc/bouw.py -- <uit.glb> '<json>'
# De Cocks als stijlfiguren op de Universal Base Characters van Quaternius (CC0; Regular Male; via github.com/slopwarefactory/terra),
# omgehangen aan het skelet van de Universal Animation Library (DEF-botten), zodat alle bewegingen uit bewegingen.glb werken.
# Per persoon: buik, borstbreedte, kleren (T-shirt, korte broek, sneakers) op de huidtextuur geschilderd, haar en baard
# (de haarmodellen van het kit), huidtint. json: { naam, shirt, broek, schoen, huid, haar: null|"buzzed"|"parted"|"randje",
# haarKleur, baard: null|"vol"|"stoppels", baardKleur, buik (m), borst (x-schaal), stoppels (0..1) }
import bpy, sys, json, math
import numpy as np
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; OUT = a[0]; C = json.loads(a[1]); import os; ZONDER = os.environ.get('ZONDER', '')
UBC = os.environ.get('UBC', '/tmp/ubc2'); UAL = os.environ.get('UAL', '/tmp/fbs/ual1/UAL1.glb'); MH_NPZ = '/tmp/mh/mh.npz'   # gemaakt door tools/ubc/mh.py (bouw.sh doet dat); UBC/UAL = andere map (Windows, lokaal 1-12)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

# ---------- het skelet van de bewegingen (DEF) ----------
bpy.ops.import_scene.gltf(filepath=UAL)
A = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; A.name = C['naam']; A.data.name = C['naam']
for o in [o for o in bpy.data.objects if o.type != 'ARMATURE']: bpy.data.objects.remove(o)
for ac in list(bpy.data.actions): bpy.data.actions.remove(ac)
A.animation_data_clear()

# ---------- het lijf en het haar van de UBC ----------
def importeer(pad):
    voor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=pad); return [o for o in bpy.data.objects if o not in voor]
nieuw = importeer(f"{UBC}/{'Regular_Female_FullBody' if C.get('lijf') == 'vrouw' else 'Regular_Male_FullBody'}.gltf")
haarbest = {'buzzed': 'Hair_Buzzed', 'parted': 'Hair_SimpleParted', 'randje': 'Hair_Balding'}
if C.get('haar'): nieuw += importeer(f"{UBC}/{haarbest[C['haar']]}.gltf")
if C.get('baard') == 'vol': nieuw += importeer(f'{UBC}/Hair_Beard.gltf')
MAP = {'pelvis': 'DEF-hips', 'spine_01': 'DEF-spine.001', 'spine_02': 'DEF-spine.002', 'spine_03': 'DEF-spine.003', 'neck_01': 'DEF-neck', 'Head': 'DEF-head'}
for k in ('l', 'r'):
    K = k.upper(); MAP.update({f'clavicle_{k}': f'DEF-shoulder.{K}', f'upperarm_{k}': f'DEF-upper_arm.{K}', f'lowerarm_{k}': f'DEF-forearm.{K}', f'hand_{k}': f'DEF-hand.{K}',
        f'thigh_{k}': f'DEF-thigh.{K}', f'calf_{k}': f'DEF-shin.{K}', f'foot_{k}': f'DEF-foot.{K}', f'ball_{k}': f'DEF-toe.{K}'})
    for v in ('index', 'middle', 'pinky', 'ring'):
        for i in (1, 2, 3): MAP[f'{v}_0{i}_{k}'] = f'DEF-f_{v}.0{i}.{K}'
        MAP[f'{v}_04_leaf_{k}'] = f'DEF-f_{v}.03.{K}'
    for i in (1, 2, 3): MAP[f'thumb_0{i}_{k}'] = f'DEF-thumb.0{i}.{K}'
    MAP[f'thumb_04_leaf_{k}'] = f'DEF-thumb.03.{K}'; MAP[f'ball_leaf_{k}'] = f'DEF-toe.{K}'
meshes = [o for o in nieuw if o.type == 'MESH' and o.name != 'Icosphere' and len(o.vertex_groups)]
weg = [o for o in nieuw if o.type == 'MESH' and o not in meshes]; arms = [o for o in nieuw if o.type == 'ARMATURE']
for o in weg: bpy.data.objects.remove(o)
for o in meshes:
    mw = o.matrix_world.copy()
    for md in list(o.modifiers): o.modifiers.remove(md)
    o.parent = None; o.matrix_world = mw
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.select_set(False)
    # groepen hernoemen; dubbele (leaf -> 03) samenvoegen
    for g in list(o.vertex_groups):
        doel = MAP.get(g.name)
        if not doel: o.vertex_groups.remove(g); continue
        if doel in o.vertex_groups and o.vertex_groups[doel] != g:
            d = o.vertex_groups[doel]
            for v in o.data.vertices:
                for e in v.groups:
                    if e.group == g.index: d.add([v.index], e.weight, 'ADD')
            o.vertex_groups.remove(g)
        else: g.name = doel
    o.parent = A; m = o.modifiers.new('Armature', 'ARMATURE'); m.object = A
# het lijf op het DEF-skelet passen: elk punt schuift mee met zijn botten (gewogen) naar waar die botten in het DEF-skelet staan.
# Anders draaien vingers en handen om een punt een paar cm ernaast en krijg je klauwen. (Het skelet zelf blijft zoals de
# bewegingen het kennen.)
UA = [o for o in arms if 'pelvis' in o.data.bones][0]; schuif = {}
for u, d in MAP.items():
    if 'leaf' not in u and u in UA.data.bones and d in A.data.bones: schuif[d] = (A.matrix_world @ A.data.bones[d].head_local) - (UA.matrix_world @ UA.data.bones[u].head_local)
for o in meshes:
    namen = {g.index: g.name for g in o.vertex_groups}
    for v in o.data.vertices:
        tot, dv = 0.0, Vector((0, 0, 0))
        for e in v.groups:
            if namen.get(e.group) in schuif and e.weight > 0: dv += schuif[namen[e.group]] * e.weight; tot += e.weight
        if tot > 0: v.co += dv / tot
    o.data.update()
for o in arms: bpy.data.objects.remove(o)
lijf = [o for o in meshes if o.name.lower().startswith(('superhero', 'regular', 'female'))][0]

# ---------- vorm: buik, borst ----------
P = np.array([list(v.co) for v in lijf.data.vertices]); N = np.array([list(v.normal) for v in lijf.data.vertices])
G = lambda x, m, s: np.exp(-((x - m) / s) ** 2)
X0, Y0, Z0 = P[:, 0].copy(), P[:, 1].copy(), P[:, 2].copy(); ax0 = np.abs(X0)
if os.environ.get('MAAT'):
    for z_ in np.arange(0.5, 1.8, 0.05):
        s_ = P[(abs(P[:, 2] - z_) < 0.012) & (abs(P[:, 0]) < 0.24)]
        if len(s_): print('MAAT %.2f' % z_, 'x±%.3f' % abs(s_[:, 0]).max(), 'y %.3f..%.3f' % (s_[:, 1].min(), s_[:, 1].max()))
if C.get('zacht') and C.get('lijf') == 'vrouw': MH_NPZ = '/tmp/mh/mh-vrouw.npz'   # Nicole: van gespierd naar zacht (MakeHuman, gemeten lichamen; tools/ubc/mh.py)
if (C.get('gewicht') and C.get('lijf') != 'vrouw') or (C.get('zacht') and C.get('lijf') == 'vrouw'):
    # Bob 30-11: "karakters met een dikke buik zijn nu atleten met een bult". Het lijf naar lengte en gewicht (BMI): een zachte,
    # ronde romp in plaats van een V; de buik naar voren en opzij, een dikke taille, ronde rug, zachte borst, dikkere nek,
    # armen en dijen; daarna de spierlijnen gladgestreken. f = 0 bij een BMI van 21, 1 bij 33.
    # Bob 30-11: "een dikke buik is geen bult met inhammen, dat is gewoon een half rond lichaam. Zoek voorbeelden op." De vorm komt
    # daarom uit MakeHuman (CC0; de lichaamsvormen zijn gemeten aan echte mensen): het verschil tussen een gemiddeld en een zwaar
    # mannenlichaam (macro 'weight', half jong half oud, gemiddeld/weinig spieren), voorbereid door tools/ubc/mh.py. Dat verschil
    # wordt per punt van de romp en de benen overgezet (de dichtstbijzijnde punten van het MakeHuman-lijf, gewogen).
    MH = np.load(MH_NPZ)
    mavg, mzw = MH['avg'], MH['heavy']; grond, top = float(MH['ground'][1]), float(mavg[:, 1].max()); sc = (Z0.max() - Z0.min()) / (top - grond)
    def naarUbc(q): return np.stack([q[:, 0] * sc, -q[:, 2] * sc, (q[:, 1] - grond) * sc], 1)
    A_, Zw = naarUbc(mavg), naarUbc(mzw) - naarUbc(mavg)
    Zb = (naarUbc(MH['buik']) - naarUbc(mavg)) if 'buik' in MH.files else np.zeros_like(Zw)   # de ronde buik (MakeHuman stomach-pregnant-incr)
    # de armen van MakeHuman (A-houding) niet gebruiken: alles dicht bij de lijn schouder-elleboog-hand
    def seg(p_, a_, b_):
        ab = b_ - a_; t = np.clip(((p_ - a_) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(p_ - (a_ + t[:, None] * ab), axis=1)
    J = {k: naarUbc(MH[k][None])[0] for k in ('l_shoulder', 'l_elbow', 'l_hand', 'r_shoulder', 'r_elbow', 'r_hand')}
    darm = np.minimum.reduce([seg(A_, J[f'{k}_shoulder'] * [1.25, 1, 1], J[f'{k}_elbow']) for k in 'lr'] + [seg(A_, J[f'{k}_elbow'], J[f'{k}_hand'] + (J[f'{k}_hand'] - J[f'{k}_elbow']) * 0.6) for k in 'lr'])
    ok = darm > 0.075; A_, Zw, Zb = A_[ok], Zw[ok], Zb[ok]
    # op elkaar leggen: hoogte via kruis en schouder, diepte via het midden van de taille
    def kruis(q): s_ = q[(np.abs(q[:, 0]) < 0.025) & (q[:, 2] > 0.5) & (q[:, 2] < 1.0)]; return s_[:, 2].min()
    k_u, k_m = kruis(np.stack([X0, Y0, Z0], 1)), kruis(A_); sh_u, sh_m = 1.40, float(np.mean([J['l_shoulder'][2], J['r_shoulder'][2]]))
    zmap = lambda z: np.where(z < k_m, z * k_u / k_m, k_u + (z - k_m) * (sh_u - k_u) / (sh_m - k_m)); A_[:, 2] = zmap(A_[:, 2])
    tu = (np.abs(Z0 - 1.05) < 0.03) & (ax0 < 0.1); tm = (np.abs(A_[:, 2] - 1.05) < 0.03) & (np.abs(A_[:, 0]) < 0.1)
    A_[:, 1] += (Y0[tu].min() + Y0[tu].max()) / 2 - (A_[tm, 1].min() + A_[tm, 1].max()) / 2
    print('MH kruis', round(k_u, 3), round(k_m, 3), 'schouder', round(sh_m, 3))
    if C.get('zacht'): f = float(C['zacht']); print('zacht', f)
    # Bob 1-12: "pak de gewichten en de lengte erbij". f is de plek tussen het gemiddelde MakeHuman-lijf (BMI ± 22) en het zwaarste (f = 1 bij BMI 32, nooit verder)
    # gemeten (maxweight, BMI ± 38): binnen de echte, gemeten lichamen. Eerst f = (BMI - 20) / 7 tot 1,9: dat schoot ver voorbij het
    # zwaarste lijf (Bob 1,6, Wim 1,9 keer) en gaf de "lompe" lijven met de dikke reet van 30-11.
    else: bmi = C['gewicht'] / C.get('lengte', 1.8) ** 2; f = float(np.clip((bmi - 22) / 10, 0, 1)); g = 0.6 * float(np.clip((bmi - 24) / 9, 0, 1)); print('BMI', round(bmi, 1), 'f', round(f, 2), 'buik', round(g, 2))   # de buik: hooguit 60 % van de MakeHuman-buik (anders zwanger)
    wat = np.clip((0.27 - ax0) / 0.06, 0, 1) * ~((ax0 > 0.17) & (Z0 > 1.33)) * np.clip((1.64 - Z0) / 0.08, 0, 1) * np.where(Z0 < 0.78, 0.6, 1)   # romp, nek en benen, niet de armen en het hoofd
    sel = np.where(wat > 0)[0]; Q0 = np.stack([X0, Y0, Z0], 1)
    for i0 in range(0, len(sel), 400):
        j = sel[i0:i0 + 400]; d2 = ((Q0[j, None, :] - A_[None, :, :]) ** 2).sum(2); nb = np.argpartition(d2, 6, axis=1)[:, :6]
        dn = np.take_along_axis(d2, nb, 1); w_ = 1 / (np.sqrt(dn) + 0.004); w_ /= w_.sum(1, keepdims=True)
        dv = (w_[:, :, None] * (Zw[nb] * f + Zb[nb] * (0 if C.get('zacht') else g))).sum(1) * wat[j, None]
        if not C.get('zacht'): dv[:, 1] = np.minimum(dv[:, 1], 0.006)   # Bob 30-11: geen bult op het zitvlak en geen bochel; aan de achterkant (+y) komt er (bijna) niets bij
        P[j] = Q0[j] + dv
    romp = wat * (Z0 > 0.74)
    # armen en dijen: dikker, maar als zachte buizen in plaats van spierbundels. Per plakje langs de as: het midden en de
    # gemiddelde straal; elke punt gaat grotendeels naar die gemiddelde straal (weg met biceps en schouderbol) en dan dikker.
    def buis(sel, as_, d1, d2, w_, rond=0.75):
        idx = np.where(sel)[0]
        if not len(idx): return
        t = P[idx, as_]; bak = np.round(t / 0.02).astype(int)
        for b_ in np.unique(bak):
            m_ = bak == b_; j = idx[m_]; c1, c2 = P[j, d1].mean(), P[j, d2].mean(); v1, v2 = P[j, d1] - c1, P[j, d2] - c2; r = np.hypot(v1, v2) + 1e-6; rg = r.mean()
            nr = (r + (rg - r) * rond) * w_(t[m_].mean()); P[j, d1] = c1 + v1 / r * nr; P[j, d2] = c2 + v2 / r * nr
    for k in (1, -1):
        buis((X0 * k > 0.2) & (X0 * k < 0.6) & (Z0 > 1.28) & (Z0 < 1.62), 0, 1, 2, (lambda x: 0.9) if C.get('zacht') else (lambda x: 1 + min(f, 1.3) * (0.16 * np.clip((0.48 - abs(x)) / 0.2, 0, 1) + 0.18)), 0.9 if C.get('zacht') else 0.85)   # arm langs x (vrouw: slanker en rond, zonder spierbal)
    arm = (ax0 > 0.2) & (Z0 > 1.3) & (Z0 < 1.6) & (ax0 < 0.62); been = (Z0 < 0.78) & (Z0 > 0.3) & (ax0 < 0.25)
    # de spierlijnen gladstrijken: buren gemiddeld (punten op naden samen, anders scheurt het), alleen romp, armen, dijen
    _, groep = np.unique(np.round(np.array([list(v.co) for v in lijf.data.vertices]), 5), axis=0, return_inverse=True); groep = groep.ravel()
    ng = groep.max() + 1; ed = np.array([e.vertices[:] for e in lijf.data.edges]); ga, gb = groep[ed[:, 0]], groep[ed[:, 1]]
    glad = np.clip(romp + arm + been, 0, 1) * (Z0 < 1.6)
    gw = np.zeros(ng); np.maximum.at(gw, groep, glad)
    Q = np.zeros((ng, 3)); cnt = np.zeros(ng); np.add.at(Q, groep, P); np.add.at(cnt, groep, 1); Q /= cnt[:, None]
    n_ = np.zeros(ng); np.add.at(n_, ga, 1); np.add.at(n_, gb, 1)
    for k_ in range(12):   # Taubin: om en om gladstrijken en terugduwen, dan krimpt het lijf niet
        som = np.zeros((ng, 3)); np.add.at(som, ga, Q[gb]); np.add.at(som, gb, Q[ga])
        gem = som / np.maximum(n_, 1)[:, None]; Q = Q + (gem - Q) * ((0.5 if k_ % 2 == 0 else -0.53) * gw)[:, None]
    # de borstspieren en de schouderbollen echt weg: daar gewoon gladstrijken (dat mag wat krimpen)
    spier = np.clip(G(Z0, 1.32, 0.11) * (Y0 < 0.03) * (ax0 < 0.2) + G(Z0, 1.43, 0.08) * G(ax0, 0.22, 0.07), 0, 1)
    sw = np.zeros(ng); np.maximum.at(sw, groep, spier)
    for _ in range(6):
        som = np.zeros((ng, 3)); np.add.at(som, ga, Q[gb]); np.add.at(som, gb, Q[ga]); gem = som / np.maximum(n_, 1)[:, None]; Q = Q + (gem - Q) * (0.6 * sw)[:, None]
    P = Q[groep]
elif C.get('buik', 0) and 'buik' not in ZONDER:
    # een ronde buik naar voren (alleen op de plek van de punten, niet op de normalen: die verschillen op de naden en dan scheurt het)
    voor = np.clip(-(P[:, 1] - 0.04) / 0.14, 0, 1)
    dz = P[:, 2] - 1.0; sz = np.where(dz > 0, 0.2, 0.13)                     # boven loopt hij lang uit, onder zakt hij wat af
    w = np.exp(-(dz / sz) ** 2 - (P[:, 0] / 0.17) ** 2) * voor * (np.abs(P[:, 0]) < 0.3) * (P[:, 2] > 0.78)
    zij = np.exp(-(dz / 0.16) ** 2) * (np.abs(P[:, 0]) < 0.3) * (P[:, 2] > 0.78) * (P[:, 2] < 1.3)   # en wat breder in de zij
    P[:, 1] -= w * C['buik'] * 0.55; P[:, 0] *= 1 + zij * C['buik'] * 0.45
if C.get('borst', 1) != 1 and not C.get('gewicht'):   # breedte van romp en schouders (Dave slank, Wim breed)
    romp = (P[:, 2] > 0.9) & (P[:, 2] < 1.55) & (np.abs(P[:, 0]) < 0.24); f = 1 + (C['borst'] - 1) * np.clip((P[:, 2] - 0.9) / 0.3, 0, 1)
    P[romp, 0] *= f[romp]; P[romp, 1] *= (1 + (f[romp] - 1) * 0.6)
# minder gespierd (Bob 29-11): de borstspieren platter en de schouders smaller, voor iedereen
borst = (P[:, 2] > 1.2) & (P[:, 2] < 1.5) & (np.abs(P[:, 0]) < 0.2) & (P[:, 1] < -0.02)
w = np.exp(-((P[:, 2] - 1.36) / 0.09) ** 2) * borst; P[:, 1] = P[:, 1] + (-0.02 - P[:, 1]) * 0.3 * w
schouder = (np.abs(P[:, 0]) > 0.15) & (np.abs(P[:, 0]) < 0.34) & (P[:, 2] > 1.28) & (P[:, 2] < 1.56)
w = np.exp(-((P[:, 2] - 1.43) / 0.07) ** 2) * schouder; P[:, 0] = np.sign(P[:, 0]) * (np.abs(P[:, 0]) - (np.abs(P[:, 0]) - 0.15) * (0.4 if C.get("zacht") else 0.32 if C.get("gewicht") else 0.22) * w)   # vrouw: smallere, ronde schouders
for v, p in zip(lijf.data.vertices, P): v.co = Vector(p)
lijf.data.update()
# het haar op een vrouwenhoofd (het haar uit de kit is gemaakt voor het mannenhoofd): op de maat van haar schedel zetten
if C.get('lijf') == 'vrouw':
    LV = np.array([list(v.co) for v in lijf.data.vertices]); top = LV[:, 2].max(); kopV = LV[LV[:, 2] > top - 0.14]; klo, khi = kopV.min(0), kopV.max(0)
    for o in meshes:
        if o is lijf or not ('hair' in o.name.lower() or any('Hair' in m.name for m in o.data.materials)) or 'brow' in o.name.lower(): continue
        Hp = np.array([list(v.co) for v in o.data.vertices]); hlo, hhi = Hp.min(0), Hp.max(0)
        sx = (khi[0] - klo[0]) * 1.12 / (hhi[0] - hlo[0]); sy = (khi[1] - klo[1]) * 1.1 / (hhi[1] - hlo[1]); sz = C.get('haarHoog', 0.8) * (sx + sy) / 2
        hc = (hlo + hhi) / 2; kc = (klo + khi) / 2
        Hp = (Hp - [hc[0], hc[1], hhi[2]]) * [sx, sy, sz] + [kc[0], kc[1] + 0.004, top + 0.018]
        for v, q in zip(o.data.vertices, Hp): v.co = Vector(q)
        o.data.update()
# het haar van Wim: alleen een randje (de kruin en het voorhoofd kaal)
print('meshes', [(o.name, [m.name for m in o.data.materials]) for o in meshes])
for o in meshes:
    if False and C.get('haar') == 'randje' and o is not lijf and ('hair' in o.name.lower() or any('Hair' in m.name for m in o.data.materials)) and 'brow' not in o.name.lower():
        import bmesh
        bm = bmesh.new(); bm.from_mesh(o.data); top = max(v.co.z for v in bm.verts)
        weg = [f for f in bm.faces if f.calc_center_median().z > top - 0.055 or (f.calc_center_median().y < -0.03 and f.calc_center_median().z > top - 0.11)]; print('randje: weg', len(weg), 'van', len(bm.faces))
        bmesh.ops.delete(bm, geom=weg, context='FACES'); bm.to_mesh(o.data); bm.free()

# ---------- kleuren: de huid op de hele textuur, stoppels op de kaak; de kleren als eigen materialen ----------
hexrgb = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], dtype=np.float32) ** 2.2
mat = lijf.data.materials[0]; tex = next(n for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image and ('Superhero' in n.image.name or 'Regular' in n.image.name) and 'Normal' not in n.image.name and 'Rough' not in n.image.name)
img = tex.image; W_, H_ = img.size; px = np.array(img.pixels[:], dtype=np.float32).reshape(H_, W_, 4)
S = 1024; ys = (np.arange(S) * H_ / S).astype(int); xs = (np.arange(S) * W_ / S).astype(int); px = px[ys][:, xs].copy(); H_ = W_ = S
huid, shirt, broek, schoen = [hexrgb(C[k]) for k in ('huid', 'shirt', 'broek', 'schoen')]
huid = huid ** (1 / 1.5)   # de textuur is sRGB; iets minder ver terug, anders wordt de huid grauw (de kleren zijn materialen en die rekenen lineair)
gem = px[..., :3].reshape(-1, 3).mean(axis=0)
uvl = lijf.data.uv_layers.active.data; lum = lambda c: (c @ np.array([0.3, 0.59, 0.11], dtype=np.float32))[:, None]
stop = C.get('stoppels', 0); stopk = hexrgb(C.get('baardKleur', '#5a4a3a')) ** (1 / 2.2)
rng = np.random.default_rng(3)
px[..., :3] = huid * np.clip(lum(px[..., :3].reshape(-1, 3)).reshape(H_, W_, 1) / max(1e-3, float(lum(gem[None])[0, 0])), 0.6, 1.4) ** 0.6   # de huid in de eigen tint
for poly in (lijf.data.polygons if stop else []):   # stoppels
    li = list(poly.loop_indices)
    for tri in ([0, 1, 2], [0, 2, 3]) if len(li) == 4 else ([0, 1, 2],):
        T = [li[k] for k in tri]; uv = np.array([uvl[t].uv for t in T], dtype=np.float32) * [W_, H_]
        Q = np.array([list(lijf.data.vertices[lijf.data.loops[t].vertex_index].co) for t in T], dtype=np.float32)
        x0, y0 = np.floor(uv.min(axis=0)).astype(int); x1, y1 = np.ceil(uv.max(axis=0)).astype(int); x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, W_ - 1), min(y1, H_ - 1)
        if x1 < x0 or y1 < y0: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        d = (uv[1, 1] - uv[2, 1]) * (uv[0, 0] - uv[2, 0]) + (uv[2, 0] - uv[1, 0]) * (uv[0, 1] - uv[2, 1])
        if abs(d) < 1e-9: continue
        l0 = ((uv[1, 1] - uv[2, 1]) * (gx - uv[2, 0]) + (uv[2, 0] - uv[1, 0]) * (gy - uv[2, 1])) / d; l1 = ((uv[2, 1] - uv[0, 1]) * (gx - uv[2, 0]) + (uv[0, 0] - uv[2, 0]) * (gy - uv[2, 1])) / d; l2 = 1 - l0 - l1
        ok = (l0 >= -0.04) & (l1 >= -0.04) & (l2 >= -0.04)
        if not ok.any(): continue
        p = l0[ok][:, None] * Q[0] + l1[ok][:, None] * Q[1] + l2[ok][:, None] * Q[2]
        r, c = (gy[ok] - 0.5).astype(int), (gx[ok] - 0.5).astype(int); oud = px[r, c, :3]; L = lum(oud) / max(1e-3, float(lum(gem[None])[0, 0]))
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
        kleur = oud
        if stop:   # stoppels: kaak, kin en bovenlip
            kin = (z > 1.50) & (z < 1.62) & (y < -0.02) & (x < 0.075); m = kin & (rng.random(len(z)) < 0.7)
            kleur = np.where(m[:, None], kleur * (1 - stop) + stopk * stop, kleur)
        px[r, c, :3] = kleur
# de kleren als eigen materialen (vlak voor vlak), zodat ze niet door elkaar lopen op de textuur
def kleding(naam, kl, rough=0.85):
    m = bpy.data.materials.new(naam); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*kl, 1); b.inputs['Roughness'].default_value = rough; return m
slots = {}
for naam, kl in (('shirt', shirt), ('broek', broek), ('schoen', schoen), ('zool', hexrgb('#c8c8c4'))): lijf.data.materials.append(kleding(f"{C['naam']}_{naam}", kl)); slots[naam] = len(lijf.data.materials) - 1
# eerst het lijf doorsnijden langs de randen van de kleren (het lijf staat in T-houding: armen langs x, benen recht omlaag),
# zodat de randen recht en strak lopen in plaats van langs de driehoekjes te kartelen; de gewichten en uv's lopen mee
import bmesh
HALS, ZOOM, PIJP, MOUW, SCHOEN = 1.47, 0.95, 0.6, 0.34, 0.115
ZOOM = C.get('zoom', ZOOM)   # (Bob 5-12) per persoon de band van de broek; Nicole hoger, dan zit haar kont in de broek in plaats van onder een strak shirt
kraag = lambda x, y: HALS + 0.2 * y + 0.6 * max(0, abs(x) - 0.06)      # de halslijn: voor lager dan achter, naar de schouders toe omhoog
bm = bmesh.new(); bm.from_mesh(lijf.data)
def snijd(co, no, mag):
    if 'snij' in ZONDER: return
    geom = [f for f in bm.faces if mag(f.calc_center_median())]
    bmesh.ops.bisect_plane(bm, geom=list({v for f in geom for v in f.verts}) + list({e for f in geom for e in f.edges}) + geom, plane_co=co, plane_no=no)
snijd((0, 0, HALS), (0, -0.2, 1), lambda c: abs(c.x) < 0.07 and c.z > 1.3)                       # de kraag: het midden
for k in (-1, 1): snijd((k * 0.06, 0, HALS), (-0.6 * k, -0.2, 1), lambda c: 0.05 < k * c.x < 0.2 and c.z > 1.3)   # en de zijkanten
for k in (-1, 1): snijd((k * MOUW, 0, 0), (1, 0, 0), lambda c: c.z > 1.25 and abs(c.x) > 0.2)      # de mouwen
snijd((0, 0, ZOOM), (0, 0, 1), lambda c: abs(c.x) < 0.35 and 0.7 < c.z < 1.2)                       # de zoom van het shirt / de band van de broek
snijd((0, 0, PIJP), (0, 0, 1), lambda c: c.z < 0.8)                                                  # de broekspijpen
snijd((0, 0, SCHOEN), (0, 0, 1), lambda c: c.z < 0.3)                                                # de schoenen
LOGO = (0.05, 0.12, 1.30, 1.37)   # een klein vlakje op de linkerborst (x, z): het logo van een werkshirt, zonder tekst (Wouter, lokaal 1-12)
if C.get('logo'):
    borstvoor = lambda c: c.y < -0.04 and 0.02 < c.x < 0.16 and 1.25 < c.z < 1.42
    for x_ in LOGO[:2]: snijd((x_, 0, 0), (1, 0, 0), borstvoor)
    for z_ in LOGO[2:]: snijd((0, 0, z_), (0, 0, 1), borstvoor)
bm.to_mesh(lijf.data); bm.free(); lijf.data.update()
if C.get('logo'): lijf.data.materials.append(kleding(f"{C['naam']}_logo", hexrgb(C['logo']), 0.8)); slots['logo'] = len(lijf.data.materials) - 1
for poly in lijf.data.polygons:
    c = poly.center; x, z = abs(c.x), c.z
    if z < 0.03: poly.material_index = slots['zool']
    elif z < SCHOEN: poly.material_index = slots['schoen']
    elif 'logo' in slots and c.y < -0.04 and LOGO[0] < c.x < LOGO[1] and LOGO[2] < z < LOGO[3]: poly.material_index = slots['logo']
    elif z > ZOOM and x < MOUW and z < min(1.6, kraag(c.x, c.y)): poly.material_index = slots['shirt']
    elif PIJP < z <= ZOOM and x < 0.35: poly.material_index = slots['broek']
# losse kleren en gewone armen (Bob 29-11: "geen fietsbroek", minder gespierd). Alles op de plek van de punten (niet op de
# normalen: die verschillen op de naden en dan scheurt het): het shirt staat iets van het lijf af en valt wijd over de
# heupen, de mouwen zijn ruim, de broekspijpen wijd; de blote armen worden wat dunner.
V_ = np.array([list(v.co) for v in lijf.data.vertices]); stof = np.zeros(len(V_), dtype=np.int8)   # 1 = shirt, 2 = broek
for poly in lijf.data.polygons:
    soort = 1 if poly.material_index in (slots['shirt'], slots.get('logo')) else 2 if poly.material_index == slots['broek'] else 0
    if soort:
        for vi in poly.vertices: stof[vi] = max(stof[vi], soort)
X, Y, Z = V_[:, 0], V_[:, 1], V_[:, 2]; ax = np.abs(X)
romp = (ax < 0.24) & (Z > 0.5); arm = (ax >= 0.2) & (Z > 1.2) & ~((ax < 0.24) & (Z < 1.35))
# de romp: van de as af (iets voor het midden), meer naar de zoom toe
my = 0.02; dx, dy = X, Y - my; r = np.hypot(dx, dy) + 1e-6
los = np.where(stof == 1, 0.005 + 0.007 * np.clip((1.12 - Z) / 0.2, 0, 1), 0) * romp   # Bob 30-11: geen pofkleren meer, het shirt volgt het lijf
kz = np.array([kraag(x_, y_) for x_, y_ in zip(X, Y)]); los *= np.clip((kz - Z) / 0.07, 0, 1)   # bij de kraag sluit het shirt aan (geen gaatjes)
# de broek: elke pijp om zijn eigen as, wijder naar de pijp toe; boven bij de band iets ruimer
been = (stof == 2) & (Z < ZOOM); bx = np.where(X > 0, 0.1, -0.1); br = np.hypot(X - bx, Y - 0.01) + 1e-6
wijd = np.where(been & (Z < 0.86), 0.006 + 0.01 * np.clip((0.86 - Z) / 0.26, 0, 1), np.where(been, 0.005, 0))
# de mouwen (shirt op de arm) en de blote armen (om de as van de arm: langs x, op schouderhoogte)
ay, az = 0.06, 1.44; ar = np.hypot(Y - ay, Z - az) + 1e-6
mouw = (stof == 1) & arm; bloot = (stof == 0) & arm & (ax < 0.66)
armR = np.where(mouw, 0.005 + 0.004 * np.clip((ax - 0.22) / 0.1, 0, 1), 0) - np.where(bloot, ar * (0 if C.get('gewicht') else 0.1), 0)
P2 = V_.copy()
# (Bob 5-12, Nicole "loopt bijna in haar blote reet") de bilnaad onder de stof dicht: stof spant over de naad, net als echte kleren.
if C.get('naadDicht'):
    neus = (ax < 0.02) & (Z > 1.55) & (Z < 1.7); ymid = float(np.median(Y[(Z > 0.8) & (Z < 1.1) & (ax < 0.2)]))
    voor = 1.0 if np.mean(Y[neus] - ymid) > 0 else -1.0; ach = -voor   # de kant van het gezicht is voor; de billen zitten achter
    for z0 in np.arange(0.74, 1.12, 0.01):
        rij = (Z >= z0) & (Z < z0 + 0.01) & (stof > 0) & ((Y - ymid) * ach > 0)
        wang = rij & (ax > 0.05) & (ax < 0.13)
        if wang.sum() < 3: continue
        diep = float(np.percentile((Y[wang] - ymid) * ach, 85))   # hoe ver de billen naar achter steken
        naad = rij & (ax <= 0.06)
        nu_ = (Y[naad] - ymid) * ach; P2[naad, 1] = np.where(nu_ < diep, ymid + ach * diep, Y[naad])
P2[:, 0] += np.where(romp, dx / r * los, 0) + np.where(been, (X - bx) / br * wijd, 0)
P2[:, 1] += np.where(romp, dy / r * los, 0) + np.where(been, (Y - 0.01) / br * wijd, 0) + np.where(arm, (Y - ay) / ar * armR, 0)
P2[:, 2] += np.where(arm, (Z - az) / ar * armR, 0)
for v, p_ in zip(lijf.data.vertices, P2): v.co = Vector(p_)
lijf.data.update()
nieuwImg = bpy.data.images.new(f"huid_{C['naam']}", W_, H_); nieuwImg.pixels.foreach_set(px.ravel()); nieuwImg.pack(); tex.image = nieuwImg
# haar en baard kleuren (de haarkleur over de textuur, met behoud van licht en donker)
for o in meshes:
    if o is lijf: continue
    for m in o.data.materials:
        b = m.node_tree.nodes.get('Principled BSDF')
        if not b: continue
        if 'Eye' in m.name and 'brow' not in o.name.lower(): continue
        kl = C.get('baardKleur') if 'Beard' in o.name else C.get('wenkbrauw', C.get('haarKleur', '#3a2a20')) if 'brow' in o.name.lower() else C.get('haarKleur', '#3a2a20')
        for l in list(b.inputs['Base Color'].links): m.node_tree.links.remove(l)
        b.inputs['Base Color'].default_value = (*hexrgb(kl or '#3a2a20'), 1)

# ---------- de pet (Dave): een echt petmodel ("Baseball Cap" van neutralize, Sketchfab, CC BY), vast aan het hoofdbot ----------
if C.get('pet'):
    import os
    voor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bron', 'pet.glb'))
    pm = [o for o in bpy.data.objects if o not in voor and o.type == 'MESH']
    for o in [o for o in bpy.data.objects if o not in voor and o.type != 'MESH']: o.select_set(False)
    for o in pm:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw; bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.select_set(False)
    for o in [o for o in bpy.data.objects if o not in voor and o.type != 'MESH']: bpy.data.objects.remove(o)
    if len(pm) > 1:
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in pm]; bpy.context.view_layer.objects.active = pm[0]; bpy.ops.object.join()
    pet = pm[0]; pet.name = 'Pet'; V_ = np.array([list(v.co) for v in pet.data.vertices])
    lo, hi = V_.min(0), V_.max(0)
    # de klep: het lage deel steekt uit naar één kant van de lange as; die kant moet naar voren (-y)
    as_ = int(np.argmax((hi - lo)[:2])); laag = V_[V_[:, 2] < lo[2] + 0.25 * (hi - lo)[2]]; kant = np.sign(laag[:, as_].mean() - (lo[as_] + hi[as_]) / 2)
    # het hoofd van het lijf: breedte en kruin
    H = np.array([list(v.co) for v in lijf.data.vertices]); kop = H[H[:, 2] > 1.6]; top = kop[:, 2].max(); bk = kop[:, 0].max() - kop[:, 0].min()
    dz = kop[:, 1]; midy = (dz.min() + dz.max()) / 2
    for v in pet.data.vertices:
        p = np.array(list(v.co)) - (lo + hi) / 2
        if as_ == 0: p = np.array([-p[1], p[0], p[2]])          # de lange as langs y
        v.co = Vector(p)
    V_ = np.array([list(v.co) for v in pet.data.vertices]); kruin = V_[V_[:, 2] > V_[:, 2].max() - 0.4 * np.ptp(V_[:, 2]), 1].mean()
    if V_[:, 1].max() - kruin > kruin - V_[:, 1].min():           # de klep (het verste uitsteeksel) wijst naar achteren: omdraaien
        for v in pet.data.vertices: v.co.x, v.co.y = -v.co.x, -v.co.y
    V_ = np.array([list(v.co) for v in pet.data.vertices]); lo, hi = V_.min(0), V_.max(0)
    # de bol (zonder klep) om het hoofd: breedte van de pet = 1,12 x het hoofd
    k = bk * 0.98 / (hi[0] - lo[0])   # niet breder dan het hoofd (Bob 29-11: de pet was te groot)
    for v in pet.data.vertices: v.co = Vector((v.co.x * k, v.co.y * k + midy + 0.02, (v.co.z - lo[2]) * k + top - 0.128 + 0.12 * v.co.y * k))   # de klep iets omlaag
    V_ = np.array([list(v.co) for v in pet.data.vertices]); print('PET', [round(x, 3) for x in V_.min(0)], [round(x, 3) for x in V_.max(0)], 'kop', round(top, 3), round(bk, 3))
    pet.data.materials.clear(); pet.data.materials.append(kleding(f"{C['naam']}_pet", hexrgb(C['pet']), 0.8))
    g = pet.vertex_groups.new(name='DEF-head'); g.add(list(range(len(pet.data.vertices))), 1.0, 'REPLACE')
    pet.parent = A; md = pet.modifiers.new('Armature', 'ARMATURE'); md.object = A; meshes.append(pet)

# ---------- de GoPro op een hoofdband (Paul): een echt model ("GoPro Camera" van edwincgstudio, Sketchfab CC BY), en een band die
# strak om zijn hoofd en haar loopt (gemeten aan de vorm van hoofd en haar op die hoogte) ----------
if C.get('gopro'):
    import os, bmesh
    alle = np.concatenate([np.array([list(v.co) for v in o.data.vertices]) for o in meshes if o.type == 'MESH' and 'brow' not in o.name.lower() and 'eye' not in o.name.lower()])
    top = np.array([list(v.co) for v in lijf.data.vertices])[:, 2].max(); NZ = 48
    hoogte = lambda a: top - 0.066 + 0.016 * (1 - np.cos(a)) / 2   # achter iets hoger dan voor
    pts = []
    for i in range(NZ):
        a = i / NZ * 2 * math.pi; d = np.array([math.sin(a), -math.cos(a)])   # a = 0: voor (-y)
        z0 = hoogte(a); band = alle[np.abs(alle[:, 2] - z0) < 0.02][:, :2]; c = np.array([0, (band[:, 1].min() + band[:, 1].max()) / 2]) if len(band) else np.zeros(2)
        rel = band - c; hoek = np.abs(np.arctan2(rel @ np.array([d[1], -d[0]]), rel @ d)); smal = rel[hoek < 0.25]   # de punten in deze richting
        r = (smal @ d).max() if len(smal) else 0.095
        pts.append((c + d * (r + 0.005), z0))
    me = bpy.data.meshes.new('Hoofdband'); bm = bmesh.new(); boven, onder = [], []
    for (xy, z0) in pts: boven.append(bm.verts.new((xy[0], xy[1], z0 + 0.011))); onder.append(bm.verts.new((xy[0], xy[1], z0 - 0.011)))
    for i in range(NZ): j = (i + 1) % NZ; bm.faces.new((onder[i], onder[j], boven[j], boven[i]))
    bm.to_mesh(me); bm.free(); band = bpy.data.objects.new('Hoofdband', me); bpy.context.scene.collection.objects.link(band)
    band.data.materials.append(kleding(f"{C['naam']}_band", hexrgb('#141516'), 0.7))
    mod = band.modifiers.new('dik', 'SOLIDIFY'); mod.thickness = 0.003; bpy.context.view_layer.objects.active = band; bpy.ops.object.modifier_apply(modifier='dik')
    voor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bron', 'gopro.glb'))
    gm = [o for o in bpy.data.objects if o not in voor and o.type == 'MESH']
    for o in gm: mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw; bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.select_set(False)
    for o in [o for o in bpy.data.objects if o not in voor and o.type != 'MESH']: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in gm]; bpy.context.view_layer.objects.active = gm[0]; bpy.ops.object.join(); cam = gm[0]
    G = np.array([list(v.co) for v in cam.data.vertices]); glo, ghi = G.min(0), G.max(0); k = 0.062 / (ghi[0] - glo[0]); G = (G - (glo + ghi) / 2) * k
    if (ghi - glo)[1] > (ghi - glo)[2]: G = G[:, [0, 2, 1]] * [1, -1, 1]   # de lens naar voren (-y)
    voorkant = pts[0][0]; G += [0, voorkant[1] - (G[:, 1].max()) - 0.002, hoogte(0)]
    for v, q in zip(cam.data.vertices, G): v.co = Vector(q)
    for o in (band, cam):
        g = o.vertex_groups.new(name='DEF-head'); g.add(list(range(len(o.data.vertices))), 1.0, 'REPLACE'); o.parent = A; md = o.modifiers.new('Armature', 'ARMATURE'); md.object = A; meshes.append(o)

# ---------- sneakers ----------
if C.get('schoenen', True):
    import os, bmesh
    voor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bron', 'sneaker.glb'))
    sm = [o for o in bpy.data.objects if o not in voor and o.type == 'MESH']
    for o in sm:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw; bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.select_set(False)
    for o in [o for o in bpy.data.objects if o not in voor and o.type != 'MESH']: bpy.data.objects.remove(o)
    if len(sm) > 1:
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in sm]; bpy.context.view_layer.objects.active = sm[0]; bpy.ops.object.join()
    schoen = sm[0]
    # licht maken: de kleuren van de schoen grijs en wit (zoals de sneakers van de Cocks), het reliëf blijft
    for m in schoen.data.materials:
        for n in (m.node_tree.nodes if m and m.use_nodes else []):
            if n.type == 'TEX_IMAGE' and n.image and not any(w in n.image.name.lower() for w in ('normal', 'rough', 'metal', 'orm')):
                im = n.image; px = np.array(im.pixels[:], dtype=np.float32).reshape(-1, 4); g = px[:, :3] @ np.array([0.3, 0.59, 0.11], dtype=np.float32)
                px[:, :3] = (0.5 + 0.48 * g)[:, None] * np.array(hexrgb(C.get('schoen', '#ecebe6')), dtype=np.float32) ** (1 / 2.2); im.pixels.foreach_set(px.ravel()); im.pack()
    S = np.array([list(v.co) for v in schoen.data.vertices]); slo, shi = S.min(0), S.max(0)
    lang = int(np.argmax((shi - slo)[:2])); S = S - (slo + shi) / 2; S[:, 2] = S[:, 2] - S[:, 2].min()
    if lang == 0: S = S[:, [1, 0, 2]]
    # de neus naar voren (-y): de hiel is het hoge eind
    voorH = S[S[:, 1] < S[:, 1].min() + 0.25 * np.ptp(S[:, 1]), 2].mean(); achterH = S[S[:, 1] > S[:, 1].max() - 0.25 * np.ptp(S[:, 1]), 2].mean()
    if voorH > achterH: S[:, 1] = -S[:, 1]; S[:, 0] = -S[:, 0]
    L = np.array([list(v.co) for v in lijf.data.vertices])
    for kant, K in ((1, 'L'), (-1, 'R')):
        voet = L[(L[:, 2] < 0.13) & (L[:, 0] * kant > 0.02)]; vl, vh = voet.min(0), voet.max(0)
        k = (vh[1] - vl[1]) * 1.12 / np.ptp(S[:, 1]); P = S * k; spiegel = K == 'R'
        if spiegel: P[:, 0] *= -1   # dezelfde schoen gespiegeld voor de rechtervoet
        P += [(vl[0] + vh[0]) / 2, (vl[1] + vh[1]) / 2 - 0.006, vl[2] - 0.012]
        me = schoen.data.copy(); o = bpy.data.objects.new(f"Schoen{K}", me); bpy.context.scene.collection.objects.link(o)
        for v, q in zip(me.vertices, P): v.co = Vector(q)
        if spiegel:   # spiegelen keert de vlakken om: normalen weer naar buiten
            bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        gv, gt = o.vertex_groups.new(name=f'DEF-foot.{K}'), o.vertex_groups.new(name=f'DEF-toe.{K}')
        f = (P[:, 1] - P[:, 1].max()) / (P[:, 1].min() - P[:, 1].max())   # 0 = hiel, 1 = neus
        for i, fi in enumerate(f): t = float(np.clip((fi - 0.62) / 0.3, 0, 1)); gv.add([i], 1 - t, 'REPLACE'); (gt.add([i], t, 'REPLACE') if t > 0 else None)
        o.parent = A; md = o.modifiers.new('Armature', 'ARMATURE'); md.object = A; meshes.append(o)
    bpy.data.objects.remove(schoen)
    # de voeten zelf weg waar de schoen zit (anders prikken de tenen erdoor)
    bm = bmesh.new(); bm.from_mesh(lijf.data); weg = [fc for fc in bm.faces if fc.calc_center_median().z < 0.1]; bmesh.ops.delete(bm, geom=weg, context='FACES'); bm.to_mesh(lijf.data); bm.free()

# ---------- wegschrijven ----------
tel = sum(len(o.data.polygons) for o in meshes); print('vlakken', tel)
bpy.ops.object.select_all(action='DESELECT'); A.select_set(True)
for o in meshes: o.select_set(True)
try:
    bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_image_format='WEBP', export_image_quality=82,
                              export_animations=False, export_skins=True, export_def_bones=False, export_apply=False)
except Exception:   # een textuur die niet naar webp kan (16 bit): dan zoals hij is
    bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_image_format='AUTO',
                              export_animations=False, export_skins=True, export_def_bones=False, export_apply=False)
print('KLAAR', OUT)
