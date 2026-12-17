# Vaste telefoon Socotel S63 (wachtrij nr. 23, 5-12): de grijze Franse PTT-telefoon met draaischijf, hoorn op de haken, krulsnoer.
#   blender -b --factory-startup -P tools/telefoon/telefoon.py -- <telefoon.glb> <hoorn.glb> <nummers.png>
# Gebouwd met de gedeelde vormen (tools/bouwstenen/vormen.py). Maten (mm): toestel 214 breed x 164 diep, met de hoorn erop 136 hoog;
# hoorn 216 lang. Assen: x rechts, y omhoog, z naar voren (de draaischijf kijkt naar je toe); onderkant op y = 0.
# Knopen in telefoon.glb:
#   "lijf", "haak-links", "haak-rechts" (vormen), "nummers" (ring met cijfers), "kiesschijf" (de vingerschijf: draait om zijn eigen y-as;
#   het draaipunt is het midden van de schijf), "kiesschijf-voet" (schuin vlak van de schijf), "vingerstop",
#   "hoorn" (de hoorn met alles erop: los te pakken; zijn rustplek is "haak"), "haak" (lege knoop: waar "hoorn" ligt als hij is neergelegd),
#   "snoer" (krulsnoer in rust: hangt in een lus naast het toestel), "snoer-toestel" (waar het snoer in het toestel gaat),
#   in de hoorn: "oor" (midden van het oorstuk), "mond" (midden van het spreekstuk), "greep" (midden van de handgreep), "snoer-hoorn".
# hoorn.glb is precies de knoop "hoorn" (zelfde vormen, zelfde assen, de onderkant van de kappen op y = 0): voor de greepbank.
import bpy, bmesh, sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'bouwstenen'))
from vormen import *
from mathutils import Vector
arg = sys.argv[sys.argv.index('--') + 1:]; OUT, HOORN_OUT, TEX = arg[:3]
leeg_scene(); k = lambda v: v / 1000.0; K = lambda *p: tuple(k(v) for v in p)

GRIJS = (0.30, 0.30, 0.285)   # het lichte warme grijs van de S63 (lineair)
m_lijf = mat('kunststof', GRIJS, 0.38); m_rooster = mat('rooster', (0.035, 0.035, 0.035), 0.6)
m_metaal = mat('metaal', (0.80, 0.80, 0.78), 0.28, 1.0); m_snoer = mat('snoer', GRIJS, 0.5); m_nummers = mat('nummers', (1, 1, 1), 0.45, textuur=TEX)
W = wortel('telefoon')

# ---------- lijf: zijprofiel (z, y) langs x uitgetrokken en afgerond ----------
BX = 107; PROF = [(-82, 0), (82, 0), (82, 26), (10, 90), (-74, 90), (-82, 80)]
bm = bmesh.new(); a = [bm.verts.new(G(*K(-BX, y, z))) for z, y in PROF]; b = [bm.verts.new(G(*K(BX, y, z))) for z, y in PROF]
bm.faces.new(a); bm.faces.new(b); n = len(PROF)
for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
lijf = object_van('lijf', bm, ouder=W, materiaal=m_lijf, glad=False)
mod = lijf.modifiers.new('afronden', 'BEVEL'); mod.width = 0.010; mod.segments = 3; mod.limit_method = 'ANGLE'
bpy.context.view_layer.objects.active = lijf; bpy.ops.object.modifier_apply(modifier=mod.name)
for p in lijf.data.polygons: p.use_smooth = True
lijf.data.set_sharp_from_angle(angle=math.radians(35))

# ---------- de twee haken waar de hoorn op ligt ----------
HZ = -27; HY = 92   # midden van de hoorn (diepte) en de hoogte van de bovenkant van de haken
for x, naam in ((-80, 'haak-links'), (80, 'haak-rechts')):
    langs(naam, [K(x, HY - 10, HZ - 25), K(x, HY - 10, HZ + 25)], k(10), seg=14, ouder=W, materiaal=m_lijf)

# ---------- draaischijf op de schuine voorkant ----------
th = math.atan2(64, 72)   # helling: van (z 82, y 26) naar (z 10, y 90)
voet = leeg('kiesschijf-voet', K(0, 58, 46), W); voet.rotation_euler = (th, 0, 0)
draai('nummerring', [(0, k(-3)), (k(38), k(-3)), (k(38), k(2.5)), (0, k(2.5))], 48, ouder=voet, materiaal=m_lijf)
bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); R = 37.6; ring = []
for j in range(48):
    a_ = 2 * math.pi * j / 48; x, z = R * math.cos(a_), R * math.sin(a_); ring.append((bm.verts.new(G(*K(x, 2.55, z))), x, z))
f = bm.faces.new([v for v, _, _ in ring])
for l in f.loops:
    v = l.vert; x, z = v.co.x * 1000, -v.co.y * 1000; l[uv].uv = (0.5 + x / (2 * 38), 0.5 - z / (2 * 38))   # v omhoog = 12 uur = -z
object_van('nummers', bm, ouder=voet, materiaal=m_nummers, glad=False)
# vingerschijf: een ring met tien gaten (boolean), het midden open zodat het kaartje te zien is
plaat = draai('kiesschijf', [(k(12.5), k(3.2)), (k(35), k(3.2)), (k(35), k(5.6)), (k(34), k(6.6)), (k(12.5), k(6.6)), (k(12.5), k(3.2))], 64, hoek=50, materiaal=m_metaal)
gaten = []
for i in range(10):
    phi = math.radians(60 - 30 * i); cx, cz = 26 * math.sin(phi), -26 * math.cos(phi)
    gaten.append(draai('gat', [(0, k(2.6)), (k(6.3), k(2.6)), (k(6.3), k(8)), (0, k(8))], 20, as_=K(cx, 0, cz)))
gat = voeg(gaten, 'gaten')
mb = plaat.modifiers.new('gaten', 'BOOLEAN'); mb.operation = 'DIFFERENCE'; mb.object = gat; mb.solver = 'EXACT'
bpy.context.view_layer.objects.active = plaat; bpy.ops.object.modifier_apply(modifier=mb.name); bpy.data.objects.remove(gat)
for p in plaat.data.polygons: p.use_smooth = False   # na de boolean: vlak, anders sterpatronen in de glans
plaat.parent = voet
phi = math.radians(112)
langs('vingerstop', [K(37 * math.sin(phi), 3.5, -37 * math.cos(phi)), K(36 * math.sin(phi), 8, -36 * math.cos(phi)), K(31 * math.sin(phi), 9.5, -31 * math.cos(phi))], k(1.6), seg=6, ouder=voet, materiaal=m_metaal)

# ---------- de hoorn ----------
# (5-12) de handgreep in het midden 36 mm boven de onderkant van de kappen: aan het oor passen de vingers dan tussen de greep en de wang
# (bij 22 mm zat de hand 2-5 cm in het hoofd, greepbank "bellen")
hoorn = leeg('hoorn', K(0, HY, HZ), W); leeg('haak', K(0, HY, HZ), W)
KAP = [(0, 1.2), (16, 1.2), (17, 0), (22, 0), (24.5, 1.5), (25, 5), (25, 15), (23, 20), (16, 23.5), (0, 24)]
for x in (-80, 80):
    draai('kap', [(k(r), k(y)) for r, y in KAP], 28, as_=K(x, 0, 0), ouder=hoorn, materiaal=m_lijf)
    draai('rooster', [(0, k(1.0)), (k(16.2), k(1.0)), (k(16.2), k(1.3)), (0, k(1.3))], 28, as_=K(x, 0, 0), ouder=hoorn, materiaal=m_rooster)
langs('handgreep', [K(x, 14 + 22 * math.sin(math.pi * (x + 80) / 160), 0) for x in range(-80, 81, 16)], k(12), seg=14, plat=0.68, ouder=hoorn, materiaal=m_lijf)
langs('snoerhuls-hoorn', [K(-103, 7, 0), K(-111, 7, 0)], [k(3.4), k(2.6)], seg=8, ouder=hoorn, materiaal=m_lijf)
leeg('oor', K(80, 0, 0), hoorn); leeg('mond', K(-80, 0, 0), hoorn); leeg('greep', K(0, 36, 0), hoorn); leeg('snoer-hoorn', K(-111, 7, 0), hoorn)

# ---------- krulsnoer: een schroefveer om een lus van de hoorn naar het toestel ----------
langs('snoerhuls', [K(-104, 30, 30), K(-114, 30, 30)], [k(4.2), k(3.0)], seg=8, ouder=W, materiaal=m_lijf); leeg('snoer-toestel', K(-114, 30, 30), W)
def catmull(P, n=40):
    P = [Vector(p) for p in P]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; uit = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for s in range(n):
            t = s / n; uit.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    return uit + [P[-2]]
AS = catmull([K(-111, 105, HZ), K(-123, 72, -16), K(-128, 30, 2), K(-123, 9, 22), K(-116, 18, 32), K(-114, 30, 30)])
L = [0.0]
for i in range(1, len(AS)): L.append(L[-1] + (AS[i] - AS[i - 1]).length)
def op(s):   # punt en raaklijn op afstand s langs de as
    for i in range(1, len(L)):
        if L[i] >= s: f = (s - L[i - 1]) / max(1e-9, L[i] - L[i - 1]); return AS[i - 1].lerp(AS[i], f), (AS[i] - AS[i - 1]).normalized()
    return AS[-1], (AS[-1] - AS[-2]).normalized()
SPOED, RV, RD, PER = k(3.1), k(4.6), k(1.45), 8   # spoed (afstand per winding), straal van de veer, dikte van de draad, punten per winding
def transport(punten):
    """Ringassen langs een pad zonder te verdraaien (parallel transport): [(punt, raak, u, v)]."""
    uit = []; t0 = (punten[1] - punten[0]).normalized(); u = t0.cross(Vector((0, 1, 0)) if abs(t0.y) < 0.9 else Vector((1, 0, 0))).normalized()
    for i, p in enumerate(punten):
        t = (punten[min(i + 1, len(punten) - 1)] - punten[max(i - 1, 0)]).normalized(); u = (u - t * u.dot(t)).normalized(); uit.append((p, t, u, t.cross(u)))
    return uit
assen = transport([op(L[-1] * i / 400)[0] for i in range(401)])
n_pt = int(L[-1] / SPOED * PER); veer = []
for i in range(n_pt + 1):
    s = L[-1] * i / n_pt; j = min(400, round(s / L[-1] * 400)); p, t, u, v = assen[j]; h = 2 * math.pi * i / PER
    eind = min(1.0, i / PER, (n_pt - i) / PER)   # de eerste en laatste winding lopen naar het midden (de draad gaat de huls in)
    veer.append(p + (u * math.cos(h) + v * math.sin(h)) * RV * eind)
bm = bmesh.new(); seg = 5; ringen = []
for p, t, u, v in transport(veer):
    ringen.append([bm.verts.new(G(*(p + (u * math.cos(2 * math.pi * j / seg) + v * math.sin(2 * math.pi * j / seg)) * RD))) for j in range(seg)])
for a_, b_ in zip(ringen, ringen[1:]):
    for j in range(seg): bm.faces.new((a_[j], a_[(j + 1) % seg], b_[(j + 1) % seg], b_[j]))
bm.faces.new(list(reversed(ringen[0]))); bm.faces.new(ringen[-1])
object_van('snoer', bm, hoek=80, ouder=W, materiaal=m_snoer)

# ---------- meten en wegschrijven ----------
bpy.context.view_layer.update()
mn, mx = doos(); hoorn_delen = [o for o in meshes() if o.parent == hoorn]; hm, hx = doos(hoorn_delen)
vol = sum(inhoud(o)[0] for o in meshes() if o.name.startswith('lijf'))
print('MAAT telefoon: breed %.0f x hoog %.0f x diep %.0f mm, onderkant %.4f | hoorn %.0f lang x %.0f hoog x %.0f breed | snoer %.0f mm as, %d windingen | driehoeken %d (hoorn %d, snoer %d) | lijf %.2f l' % (
    (mx.x - mn.x) * 1000, (mx.y - mn.y) * 1000, (mx.z - mn.z) * 1000, mn.y, (hx.x - hm.x) * 1000, (hx.y - hm.y) * 1000, (hx.z - hm.z) * 1000,
    L[-1] * 1000, n_pt // PER, driehoeken(), driehoeken(hoorn_delen), driehoeken([sc().objects['snoer']]), vol * 1000))
schrijf(OUT, texcoords=True)
# hoorn.glb: alleen de hoorn, op de oorsprong
hoorn.parent = None; hoorn.location = (0, 0, 0); bpy.ops.object.select_all(action='DESELECT')
for o in [hoorn] + list(hoorn.children_recursive): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=HOORN_OUT, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=False, export_normals=True,
                          export_animations=False, export_extras=False, use_selection=True)
print('geschreven', HOORN_OUT)
