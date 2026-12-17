# blender -b -P tools/molen/penn-spinfisher.py -- <uitmap>      (schrijft penn-spinfisher.glb en penn-spinfisher.tel.glb; daarna bouw.sh)
# Penn Spinfisher VII 6500 (SSVII6500): afgedichte (IPX5) zeemolen met vaste spoel, zwart met goud; 632 g, 5.6:1, 42 inch per slag.
# Bronnen: productfoto's van Penn (via tackledirect.com, zes standpunten; blijven buiten de repo) en de maattabel van Penn/BCF (alleen gewicht, overbrenging, lijninhoud en lijn per slag; geen buitenmaten).
# Maten: Penn geeft geen buitenmaten. Uit de zijfoto gemeten met 0,172 mm per beeldpunt (spoelrand 60 mm, tussen de maat die uit de
#   lijninhoud volgt (315 m van 0,36 mm) en die van even grote molens van andere merken; gesteund door Penn's eigen 107 cm lijn per slag
#   bij 5,6:1: 1067 / 5,6 / pi = 60,6 mm): voet 67 mm, spoelas 97 mm onder de voet,
#   voorkant spoel 78 mm voor en achterkant huis 72 mm achter het midden van de voet. Onzekerheid ± 8 %.
# Vaste assen (regel R10, zodat geen code meer hoeft te raden): oorsprong = midden van de bovenkant van de molenvoet;
#   +y = omhoog (naar de hengel), +z = de open voorkant van de spoel (naar de hengeltop), +x = de slinger (links van een rechtshandige).
# Knopen: voet, steel, huis, rotor (met kind beugel, daarin lijn-uit), spoel (met spoel-voor), slinger (met kind knop).
#   rotor/spoel draaien om hun eigen z-as, slinger om zijn eigen x-as (de draaipunten liggen op de assen).
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector
ARGS = sys.argv[sys.argv.index('--') + 1:]; UIT = ARGS[0]; HIER = os.path.dirname(os.path.abspath(__file__))
# (8-12, asset manager) Dezelfde vorm voor kleinere molens zonder opdruk: MOLEN_SCHAAL (1 = de Penn 6500), MOLEN_KLEUR (json
#   {"zwart": [r,g,b], "goud": [r,g,b], "lijn": [r,g,b]} in 0-255), MOLEN_OPDRUK=0 (geen tekst), MOLEN_NAAM (alleen dit bestand, zonder .tel).
#   Zonder die variabelen bouwt het script precies de Penn zoals voorheen.
import json as _json
SCHAAL = float(os.environ.get('MOLEN_SCHAAL', 1)); KLEUR = _json.loads(os.environ.get('MOLEN_KLEUR', '{}')); OPDRUK = os.environ.get('MOLEN_OPDRUK', '1') != '0'
MM = 0.001 * SCHAAL; AY = -97.0; HY, HZ = -92.0, -28.0          # spoelas (y); slingeras (y, z)
def lin(c): return tuple(((v / 255 + 0.055) / 1.055) ** 2.4 for v in c)
def P(p): return Vector((p[0] * MM, -p[2] * MM, p[1] * MM))      # spel-assen (mm) -> Blender (m)

def bouw(naam, N, NK, WS, WZ, opdruk):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images):
        for d in list(coll): coll.remove(d)
    sc = bpy.context.scene
    img = bpy.data.images.load(os.path.join(HIER, opdruk))
    def mat(n, kleur, rough, metal=0.0, tex=False):
        m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
        b.inputs['Base Color'].default_value = (*kleur, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
        if tex:
            t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
        return m
    ZWART = mat('zwart', lin(KLEUR.get('zwart', (38, 38, 40))), 0.42, 0.2)             # huis, steel, voet, rotor: zijdeglans zwart
    RUBBER = mat('knop-zwart', lin((30, 30, 31)), 0.85)
    GOUD = mat('goud', lin(KLEUR.get('goud', (235, 150, 35))), 0.34, 0.55 if 'goud' not in KLEUR else 0.75)             # het oranje-goud van de Spinfisher
    LIJN = mat('lijn', lin(KLEUR.get('lijn', (120, 138, 70))), 0.6)                    # groene nylon lijn op de spoel
    STAAL = mat('staal', lin((190, 192, 196)), 0.3, 0.8)
    OPG = mat('opdruk-goud', (1, 1, 1), 0.34, 0.55, True); OPZ = mat('opdruk-zwart', (1, 1, 1), 0.45, 0.0, True)
    if not OPDRUK: OPG, OPZ = GOUD, ZWART
    DELEN = {}                                                      # naam -> [(punten, materiaal, uv of None)]
    def voeg(obj, faces, mats, uvs=None, normaal=None):
        """faces: lijst van lijsten punten. Dichte vormen: buitenkant uit het volume; losse vlakken: normaal opgeven."""
        faces = [[np.asarray(p, float) for p in f] for f in faces]
        if normaal is None:
            vol = sum(np.dot(f[0], np.cross(f[k], f[k + 1])) for f in faces for k in range(1, len(f) - 1)); om = vol < 0
        else:
            f = faces[0]; om = np.dot(np.cross(f[1] - f[0], f[2] - f[0]), normaal) < 0
        for i, f in enumerate(faces):
            u = uvs[i] if uvs else None
            if om:
                f = f[::-1]; u = u[::-1] if u else None
            DELEN.setdefault(obj, []).append((f, mats[i] if isinstance(mats, list) else mats, u))
    def draai(obj, prof, O, A, U, W, mats, n=N, uv=None):
        """Draailichaam: prof = [(langs, straal)], dicht (begint en eindigt op de as of op zichzelf). uv = {segment: (v0, v1)} voor de wikkel."""
        O, A, U, W = (np.asarray(v, float) for v in (O, A, U, W)); F, M, T = [], [], []
        def pt(k, j):
            h = 2 * math.pi * j / n - math.pi / 2
            return O + prof[k][0] * A + prof[k][1] * (math.cos(h) * U + math.sin(h) * W)
        for k in range(len(prof) - 1):
            for j in range(n):
                q = [pt(k, j), pt(k, j + 1), pt(k + 1, j + 1), pt(k + 1, j)]; t = None
                if uv and k in uv:
                    v0, v1 = uv[k]; t = [(j / n, v0), ((j + 1) / n, v0), ((j + 1) / n, v1), (j / n, v1)]
                F.append(q); M.append(mats[k] if isinstance(mats, list) else mats); T.append(t)
        voeg(obj, F, M, T if uv else None)
    def loft(obj, S, m):
        """Huid over een rij even grote doorsneden, met dopjes."""
        S = [[np.asarray(p, float) for p in s] for s in S]; n = len(S[0]); F = []
        for a, b in zip(S[:-1], S[1:]): F += [[a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]] for j in range(n)]
        F += [S[0][::-1], S[-1]]; voeg(obj, F, m)
    def buis(obj, pad, r, m, n=WZ):
        pad = [np.asarray(p, float) for p in pad]; S = []
        for i, c in enumerate(pad):
            t = pad[min(i + 1, len(pad) - 1)] - pad[max(i - 1, 0)]; t /= np.linalg.norm(t)
            a = np.cross(t, [0, 0, 1.0]); a = a / np.linalg.norm(a) if np.linalg.norm(a) > 1e-3 else np.array([1.0, 0, 0]); b = np.cross(t, a)
            S.append([c + r * (math.cos(2 * math.pi * j / n) * a + math.sin(2 * math.pi * j / n) * b) for j in range(n)])
        loft(obj, S, m)
    X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)

    # ---- voet: het platte plaatje dat in de reelhouder klemt; bovenkant op y = 0, 67 mm lang ----
    S = []
    for z, w, t in ((-33.5, 4.5, 1.6), (-30, 5.5, 2.0), (-18, 6.5, 3.4), (-8, 7, 4.6), (8, 7, 4.6), (18, 6.5, 3.4), (30, 5.5, 2.0), (33.5, 4.5, 1.6)):
        S.append([(-w, -1, z), (-w * 0.5, 0, z), (w * 0.5, 0, z), (w, -1, z), (w, -t, z), (-w, -t, z)])
    loft('voet', S, ZWART)
    # ---- steel: van de voet schuin naar achteren omlaag naar het huis ----
    S = []
    for zc, y, hz, hx in ((-6, -2.5, 17, 5.5), (-7, -7, 10, 4.6), (-8, -14, 7.5, 4.0), (-9, -28, 7, 3.8), (-13, -44, 8, 3.8), (-20, -56, 11, 4.6), (-28, -67, 17, 7)):
        S.append([(sx * hx * fx, y, zc + sz * hz * fz) for sx, fx, sz, fz in ((-1, 1, -1, .6), (-1, .6, -1, 1), (1, .6, -1, 1), (1, 1, -1, .6), (1, 1, 1, .6), (1, .6, 1, 1), (-1, .6, 1, 1), (-1, 1, 1, .6))])
    loft('steel', S, ZWART)
    # ---- huis: het tandwielhuis (wigvorm van opzij), gouden ring om de slingeras, gouden dop aan de andere kant ----
    prof = [(-6, -64), (-30, -60), (-46, -64), (-70, -86), (-72, -97), (-62, -116), (-40, -124), (-6, -124)]
    cz, cy = np.mean([p[0] for p in prof]), np.mean([p[1] for p in prof])
    for _ in range(2 if N > 30 else 1):   # hoeken afsnijden (Chaikin): het echte huis is rond gegoten, geen zeshoekige doos
        prof = [q for i in range(len(prof)) for q in (tuple(.75 * np.array(prof[i]) + .25 * np.array(prof[(i + 1) % len(prof)])), tuple(.25 * np.array(prof[i]) + .75 * np.array(prof[(i + 1) % len(prof)])))]
    S = [[(x, cy + (y - cy) * f, cz + (z - cz) * f) for z, y in prof] for x, f in ((-21, .78), (-19.5, .93), (-16, 1), (16, 1), (19.5, .93), (21, .78))]
    loft('huis', S, ZWART)
    Oh = (0, HY, HZ); NR = max(12, N * 2 // 3)
    draai('huis', [(19, 0), (19, 16.5), (22, 16.5), (24.5, 15), (25.5, 12.5), (25.5, 0)], Oh, X, Y, Z, [ZWART, GOUD, GOUD, GOUD, ZWART], n=NR)
    draai('huis', [(-19, 0), (-19, 15), (-22, 15), (-22, 12.5), (-30, 12.5), (-31, 11), (-31, 7), (-32.5, 6), (-32.5, 0)], Oh, X, Y, Z, [ZWART, GOUD, GOUD, GOUD, GOUD, GOUD, ZWART, ZWART], n=NR)
    # "PENN" op beide zijkanten, achter de slingeras (van opzij gezien leesbaar van links naar rechts)
    U0, U1, V0, V1 = 0.25, 0.5, 0.25, 0.5
    for sx in (1, -1):
        za, zb = (-43, -62) if sx > 0 else (-62, -43); x = sx * 21.12
        voeg('huis', [[(x, -94, za), (x, -94, zb), (x, -89, zb), (x, -89, za)]], OPZ, [[(U0 + .02, V0 + .03), (U1 - .02, V0 + .03), (U1 - .02, V1 - .03), (U0 + .02, V1 - .03)]], normaal=(sx, 0, 0))
    if N > 30:   # schroeven van de zijplaat
        for z, y in ((-12, -72), (-12, -116), (-58, -106)): draai('huis', [(20.9, 0), (20.9, 2.4), (21.7, 2.0), (21.7, 0)], (0, y, z), X, Y, Z, STAAL, n=8)
    # ---- rotor: de kom achter de spoel met twee armen langs de spoel (boven en onder) ----
    Oa = (0, AY, 0)
    draai('rotor', [(-5, 18), (-5, 34), (-2, 36.5), (10, 36.5), (12.5, 34), (12.5, 29), (-1, 29), (-1, 18), (-5, 18)], Oa, Z, X, Y, ZWART)
    for s in (1, -1):
        S = [[(sx * w, AY + s * r, z) for sx, r in ((-1, r0), (-0.6, r1), (0.6, r1), (1, r0))] for z, w, r0, r1 in ((-3, 12, 33, 38), (8, 10, 34.5, 40.5), (30, 7.5, 37, 43), (43, 6.5, 37.5, 43.5))]
        loft('rotor', S, ZWART)
    # ---- beugel: beugelarm met gouden lijnrol (boven) en de draad om de voorkant van de spoel heen naar de andere arm ----
    RY, RZ = AY + 41.5, 56.0
    loft('beugel', [[(4, RY - 5, 42), (9, RY - 5, 42), (9, RY + 2.5, 42), (4, RY + 2.5, 42)], [(4, RY - 5, 54), (9.5, RY - 5, 54), (9.5, RY + 3, 54), (4, RY + 3, 54)], [(4, RY - 4, 61), (8.5, RY - 4, 61), (8.5, RY + 3.5, 61), (4, RY + 3.5, 61)]], ZWART)
    loft('beugel', [[(-6, RY - 5, 42), (6, RY - 5, 42), (6, RY + 2, 42), (-6, RY + 2, 42)], [(-5, RY - 6.5, 49.5), (5, RY - 6.5, 49.5), (5, RY + 1, 49.5), (-5, RY + 1, 49.5)]], ZWART)
    NB = max(8, N // 4)
    draai('beugel', [(-4.5, 0), (-4.5, 5), (-3.5, 5), (-2, 3.6), (2, 3.6), (3.5, 5), (4.5, 5), (4.5, 0)], (0, RY, RZ), X, Y, Z, GOUD, n=NB)
    draai('beugel', [(-10, 0), (-10, 2.2), (-4.5, 5.2), (-4.5, 0)], (0, RY, RZ), X, Y, Z, ZWART, n=NB)
    pad = [(-7 - 39 * math.sin(t), AY + 41.5 * math.cos(t), RZ - 8 * t / math.pi + 3 * math.sin(t)) for t in np.linspace(0, math.pi, WS)]
    pad[-1] = (-2, AY - 41.5, 48)
    buis('beugel', pad, 1.6, ZWART)      # de draad is bij deze molen zwart
    loft('beugel', [[(-6, AY - 37.5, 42), (6, AY - 37.5, 42), (6, AY - 44, 42), (-6, AY - 44, 42)], [(-5, AY - 38, 52), (5, AY - 38, 52), (5, AY - 45, 52), (-5, AY - 45, 52)]], ZWART)
    # ---- spoel: gouden rok met opdruk, lijn, open voorrand (goud met zwarte rand) en de zwarte slipknop met greep ----
    prof = [(13, 0), (13, 31), (14.5, 31.2), (36, 31.2), (37.5, 31.2), (38.5, 29), (39, 25.5), (62, 25.5), (62, 30), (63, 30.6), (64.3, 30), (64.6, 22), (65.5, 20.5), (72, 18), (73.5, 15.5), (73.5, 0)]
    mats = [ZWART, ZWART, OPG, ZWART, GOUD, GOUD, LIJN, GOUD, ZWART, ZWART, GOUD, ZWART, ZWART, ZWART, ZWART]
    draai('spoel', prof, Oa, Z, X, Y, mats, uv={2: (0.5 + 0.03, 1 - 0.02)})
    loft('spoel', [[(-15, AY - 3.5, 73), (15, AY - 3.5, 73), (15, AY + 3.5, 73), (-15, AY + 3.5, 73)], [(-14, AY - 3, 78), (14, AY - 3, 78), (14, AY + 3, 78), (-14, AY + 3, 78)]], ZWART)
    voeg('spoel', [[(-13, AY - 2.8, 78.1), (13, AY - 2.8, 78.1), (13, AY + 2.8, 78.1), (-13, AY + 2.8, 78.1)]], OPZ, [[(0.03, 0.29), (0.22, 0.29), (0.22, 0.46), (0.03, 0.46)]], normaal=Z)
    # ---- slinger: as uit de gouden ring, arm naar voren (langs de spoel), knop opzij ----
    draai('slinger', [(25, 0), (25, 6), (44, 5.5), (46, 8), (53, 8), (55, 5), (55, 0)], Oh, X, Y, Z, ZWART, n=max(8, N // 3))
    # de arm is 74 mm lang en hangt recht omlaag (-90 graden vanaf 'naar voren'): zo valt een losse slinger door het gewicht van de knop,
    # en van opzij blijven de spoel, de tekst op de spoelrok en "PENN" op het huis vrij
    HOEK = math.radians(float(os.environ.get('PENN_HOEK', -90))); ca, sa = math.cos(HOEK), math.sin(HOEK); KY, KZ = HY + 74.0 * sa, HZ + 74.0 * ca
    arm = lambda l, x, dy: (x, HY + l * sa + dy * ca, HZ + l * ca - dy * sa)        # l langs de arm, dy dwars erop
    S = [[arm(l, x + dx, dy) for dx, dy in ((-a, -b), (a, -b), (a + 1, 0), (a, b), (-a, b), (-a - 1, 0))] for l, x, a, b in ((0, 49.5, 3, 7), (25, 50.5, 2.6, 5.5), (55, 52, 2.4, 4.6), (79, 53, 2.6, 5.5))]
    loft('slinger', S, ZWART)
    draai('slinger', [(49, 0), (49, 5.5), (56, 5.5), (57, 3.4), (66, 3.4), (66, 0)], (0, KY, KZ), X, Y, Z, ZWART, n=max(8, N // 4))
    # ---- knop: de afgeplatte eivormige greep (30 x 27 x 50 mm), lang langs de hengel; draait vrij om zijn eigen as ----
    KX = 80.0; F = []
    def pk(i, j):
        a, b = math.pi * i / NK, math.pi * j / NK
        return (KX - 15 * math.cos(a), KY + 13.5 * math.sin(a) * math.cos(b), KZ + 25 * math.sin(a) * math.sin(b))
    for i in range(NK):
        for j in range(2 * NK): F.append([pk(i, j), pk(i, j + 1), pk(i + 1, j + 1), pk(i + 1, j)])
    voeg('knop', F, RUBBER)

    # De rotor staat een kwartslag gedraaid (hij blijft in het echt in elke stand staan): de armen opzij in plaats van boven en onder,
    # de lijnrol aan de kant tegenover de slinger, de beugeldraad bovenlangs. Zo steekt er niets onder de kom uit: de kom reikt tot 13,4 cm onder de voet; met de armen boven en onder (de stand van de productfoto) is dat 14,2 cm. De slinger hangt tot 18 cm.
    kwart = lambda p: np.array([-(p[1] - AY), AY - p[0], p[2]])
    for nm in ('rotor', 'beugel'): DELEN[nm] = [([kwart(p) for p in f][::-1], m, u) for f, m, u in DELEN[nm]]
    LIJNUIT = kwart((0, RY, RZ))

    # ================= naar Blender: elk onderdeel een eigen benoemde knoop =================
    DRAAI = {'rotor': Oa, 'spoel': Oa, 'slinger': Oh, 'knop': (KX, KY, KZ), 'beugel': Oa}; OUDER = {'beugel': 'rotor', 'knop': 'slinger'}; OB = {}; tri = 0
    for nm in ('voet', 'steel', 'huis', 'rotor', 'beugel', 'spoel', 'slinger', 'knop'):
        o0 = np.array(DRAAI.get(nm, (0, 0, 0)), float); bm = bmesh.new(); heeft_uv = any(u for _, _, u in DELEN[nm]); uvl = bm.loops.layers.uv.new('UVMap') if heeft_uv else None; mats = []
        for f, m, u in DELEN[nm]:
            pts, uu = [], []
            for i, p in enumerate(f):           # ontaarde hoekpunten (op de as) eruit
                if any(np.allclose(p, q, atol=1e-7) for q in pts): continue
                pts.append(p); uu.append(u[i] if u else None)
            if len(pts) < 3: continue
            if m not in mats: mats.append(m)
            face = bm.faces.new([bm.verts.new(P(p - o0)) for p in pts])
            face.material_index = mats.index(m); face.smooth = True
            if uvl and u:
                for lp, t in zip(face.loops, uu): lp[uvl].uv = t
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
        me = bpy.data.meshes.new(nm); bm.to_mesh(me); bm.free()
        for m in mats: me.materials.append(m)
        me.set_sharp_from_angle(angle=math.radians(38))
        o = bpy.data.objects.new(nm, me); sc.collection.objects.link(o); OB[nm] = o; o.location = P(o0)
        tri += sum(len(p.vertices) - 2 for p in me.polygons)
    for k, ou in OUDER.items(): OB[k].parent = OB[ou]; OB[k].location = P(np.array(DRAAI[k], float) - np.array(DRAAI[ou], float))
    def leeg(nm, p, ouder):
        e = bpy.data.objects.new(nm, None); e.empty_display_size = 0.01; sc.collection.objects.link(e); e.parent = OB[ouder]
        e.location = P(np.array(p, float) - np.array(DRAAI.get(ouder, (0, 0, 0)), float))
    leeg('lijn-uit', LIJNUIT, 'beugel'); leeg('spoel-voor', (0, AY, 78), 'spoel')
    bpy.context.view_layer.update()
    A = np.array([list(o.matrix_world @ v.co) for o in OB.values() for v in o.data.vertices]) * 1000
    print('MAAT', naam, 'x', A[:, 0].min().round(1), A[:, 0].max().round(1), 'y', A[:, 2].min().round(1), A[:, 2].max().round(1), 'z', (-A[:, 1]).min().round(1), (-A[:, 1]).max().round(1), 'driehoeken', tri)
    bpy.ops.export_scene.gltf(filepath=os.path.join(UIT, naam), export_format='GLB', export_yup=True, export_apply=True)

if os.environ.get('MOLEN_NAAM'): bouw(os.environ['MOLEN_NAAM'], 36, 10, 28, 7, 'opdruk.png')
else:
    bouw('penn-spinfisher.glb', 48, 12, 36, 8, 'opdruk.png')
    bouw('penn-spinfisher.tel.glb', 20, 8, 14, 5, 'opdruk-tel.png')
print('klaar')
