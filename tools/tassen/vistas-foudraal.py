# blender -b -P tools/tassen/vistas-foudraal.py -- <uit.glb>
# Trakker NXG 3 Rod Sleeve 12ft, het hengelfoudraal voor drie opgetuigde hengels, nagebouwd naar de productfoto's van
# anglingdirect.co.uk (trakker-nxg-3-rod-sleeve-12ft en de padded-uitvoering) en de maat daar: 195 x 28 x 16 cm.
# Het foudraal ligt plat op de grond, de lengte langs x: links (-x) het brede molen-eind met de bolling van de molens en
# het grote buitenvak, naar rechts (+x) taps naar het smalle top-eind. Rits over de volle lengte langs de bovenrand
# (voorkant), webbing-draaghandvat op het balanspunt en de schouderband die er los overheen ligt, het trakker-plaatje
# op het molen-eind.
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from naaiwerk import *

UIT = sys.argv[sys.argv.index('--') + 1]
leeg()
OLIJF = (0.1, 0.098, 0.055)
STOF = mat('stof', OLIJF, 0.88)
BIES = mat('bies', (0.075, 0.075, 0.042), 0.8)
RITS = mat('rits', (0.035, 0.037, 0.022), 0.75, stof=False)
SPIR = mat('spiraal', (0.05, 0.052, 0.034), 0.45, stof=False)
BAND = mat('band', (0.08, 0.08, 0.045), 0.8, ns=0.9)
RUBBER = mat('rubber', (0.1, 0.105, 0.075), 0.55, stof=False)
KOORD = mat('koord', (0.055, 0.06, 0.036), 0.9, stof=False)
ZWART = mat('zwart', (0.014, 0.014, 0.014), 0.45, stof=False)
B = Bouwer([])

L = 1.95; X0 = -L / 2
def breed(u):       # u = 0 (molen-eind) .. 1 (top-eind): breedte (z) en dikte (y), zachte overgangen
    w = 0.28 if u < 0.28 else 0.28 - (0.28 - 0.15) * min(1, (u - 0.28) / 0.72) ** 0.9
    h = 0.16 if u < 0.3 else 0.16 - (0.16 - 0.075) * min(1, (u - 0.3) / 0.7)
    bult = 0.02 * math.exp(-((u - 0.14) / 0.07) ** 2)       # de molens bollen het stof op
    return w + bult, h + bult
class Koker:
    """zachte koker langs x; p = (u, th): u 0..1 over de lengte, th de hoek rond (0 = voorkant +z, pi/2 = boven)."""
    e = 0.45
    def kern(s, p):
        u, th = p; w, h = breed(min(1, max(0, u)))
        k = 1.0                                           # afgeronde koppen: de doorsnede krimpt aan de uiteinden
        if u < 0.04: k = math.sqrt(max(0, 1 - ((0.04 - u) / 0.04) ** 2)) * 0.75 + 0.25
        if u > 0.97: k = math.sqrt(max(0, 1 - ((u - 0.97) / 0.03) ** 2)) * 0.75 + 0.25
        se = lambda c: math.copysign(abs(c) ** s.e, c)
        z = w / 2 * k * se(math.cos(th)); y = h / 2 * k * se(math.sin(th))
        y = h / 2 + y if y > -h / 2 * 0.9 else h / 2 + y     # bodem iets plat
        y = max(y, 0.0); x = X0 + u * L
        if u < 0: x = X0 + u * 0.05
        y += 0.002 * noise.noise(Vector((x * 6, th, 1.0)))
        return V(x, y, z)
    def normaal(s, p):
        u, th = p; e = 1e-3
        a = s.kern((u + e, th)) - s.kern((u - e, th)); b = s.kern((u, th + e)) - s.kern((u, th - e)); n = b.cross(a).normalized()
        c = s.kern(p) - V(s.kern(p).x, breed(min(1, max(0, u)))[1] / 2, 0)
        return n if n.dot(c) >= 0 else -n
    randnormaal = normaal
kok = Koker()
NU, NT = 90, 28
us = [0.0, 0.002, 0.006, 0.012, 0.02, 0.03] + [0.04 + 0.92 * k / (NU - 12) for k in range(NU - 11)] + [0.97, 0.98, 0.99, 0.996, 1.0]
rijen, uvs = [], []
for u in us:
    r, t = [], []
    for i in range(NT + 1):
        th = 2 * math.pi * i / NT; v = kok.kern((u, th)); r.append(v); t.append((v.x / 0.05, th * 0.1 / 0.05))
    rijen.append(r); uvs.append(t)
B.rooster(rijen, uvs, STOF)
B.vlak([r for r in rijen[0][:NT]], [(0, 0)] * NT, STOF); B.vlak([r for r in rijen[-1][:NT]], [(0, 0)] * NT, STOF)
# biezen langs de zijranden (voor en achter, op halve hoogte) en de rits langs de bovenvoorrand
for th in (0.0, math.pi):
    pts, ns = op_pad(kok, [(0.03 + 0.94 * k / 80, th) for k in range(81)], 0.002); buis(B, pts, 0.0035, BIES, zijden=8, dicht=False)
pts, ns = op_pad(kok, [(0.035 + 0.93 * k / 90, 0.55) for k in range(91)]); rits(B, pts, ns, RITS, SPIR)
for i in (4, 88): trekker(B, pts[i], ns[i], pts[i + 1] - pts[i], RUBBER, RUBBER, KOORD, hang=V(0, -0.2, 1), lang=0.025)

# groot buitenvak op de voorkant van het molen-eind, met U-rits
vak = Blok((X0 + 0.34, 0.074, 0.13), (0.22, 0.062, 0.028), 0.024, bol=(0.004, 0.004, 0.004, 0, 0.016, 0), ruis=0.003, zaad=31, n=(18, 10, 6))
vak.mesh(B, STOF)
for sa in (1, -1): randbies(B, vak, 0, 1, sa, 2, 1, BIES, 30); randbies(B, vak, 1, 0, sa, 2, 1, BIES, 16)
pts, ns = op_pad(vak, [(s, t, 1) for s, t in u_pad(-0.9, 0.9, -0.75, 0.8, 0.15, n=72)]); rits(B, pts, ns, RITS, SPIR)
trekker(B, pts[40], ns[40], pts[41] - pts[40], RUBBER, RUBBER, KOORD)
p = [0.6, 0.45, 1]; plaatje(B, vak.punt(p, 0.0005), vak.normaal(p), V(1, 0, 0), 0.05, 0.0135, logomat())

# draaghandvat op het balanspunt (bovenop) en de schouderband die los over het foudraal ligt
ub = 0.42
a = kok.kern((ub - 0.03, math.pi / 2)) + V(0, 0.002, 0); b = kok.kern((ub + 0.03, math.pi / 2)) + V(0, 0.002, 0)
for q in (a, b): band(B, [q + V(-0.02, 0, 0), q + V(0.02, 0, 0)], [V(0, 1, 0)] * 2, 0.03, 0.003, BAND)
lus = boog(a, b, 0.035, 14); band(B, lus, [V(0, 0, 1)] * len(lus), 0.03, 0.003, BAND)
ellipsoide(B, (a + b) / 2 + V(0, 0.034, 0), 0.04, 0.012, 0.018, ZWART, e_v=0.5, e_h=0.35)         # handvatbuis
sch = []
for k in range(41):
    u = 0.2 + 0.45 * k / 40; th = math.pi / 2 + 0.25 * math.sin(k / 40 * math.pi * 1.3) - 0.1
    sch.append((kok.kern((u, th)) + kok.normaal((u, th)) * 0.004, kok.normaal((u, th))))
band(B, [q for q, _ in sch], [n for _, n in sch], 0.038, 0.003, BAND)
for q, n in (sch[0], sch[-1]): kastje(B, q + n * 0.004, sch[1][0] - sch[0][0], n.cross(sch[1][0] - sch[0][0]), (0.05, 0.016, 0.009), 0.003, ZWART)
q, n = sch[20]; ellipsoide(B, q + n * 0.008, 0.1, 0.008, 0.03, STOF, e_v=0.45, e_h=0.3)

klaar(B, 'vistas-foudraal', UIT)
