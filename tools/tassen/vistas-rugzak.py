# blender -b -P tools/tassen/vistas-rugzak.py -- <uit.glb>
# Trakker NXG 45 Litre Rucksack, nagebouwd naar de productfoto's van anglingdirect.co.uk (trakker-nxg-45-litre-rucksack)
# en de maat daar: H48 x B30 x D21 cm (zonder de buitenvakken). Olijfgroen 600D, naar boven iets smaller, met een bolle
# klep met het trakker-logo die met twee webbing-banden en zwarte klikgespen aan de voorkant vastzit, een groot voorvak,
# twee zijvakken (allemaal met rits en NXG-trekker), een gecoate bodem, een gevoerd rugpaneel van grijsgroen gaas,
# twee gevoerde schouderbanden met verstelbare webbing naar de onderhoeken en een draaglus bovenop.
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from naaiwerk import *

UIT = sys.argv[sys.argv.index('--') + 1]
leeg()
OLIJF = (0.15, 0.15, 0.085)
STOF = mat('stof', OLIJF, 0.88)
BIES = mat('bies', (0.1, 0.1, 0.06), 0.8)
BODEM = mat('bodem', (0.08, 0.082, 0.05), 0.6, ns=0.35)
RITS = mat('rits', (0.05, 0.052, 0.035), 0.75, stof=False)
SPIR = mat('spiraal', (0.07, 0.072, 0.05), 0.45, stof=False)
BAND = mat('band', (0.11, 0.112, 0.062), 0.8, ns=0.9)
RUBBER = mat('rubber', (0.13, 0.135, 0.095), 0.55, stof=False)
KOORD = mat('koord', (0.07, 0.075, 0.045), 0.9, stof=False)
ZWART = mat('zwart', (0.014, 0.014, 0.014), 0.45, stof=False)
GAAS = mat('gaas', (0.1, 0.11, 0.085), 0.95, ns=1.2)
LOGO = logomat()
B = Bouwer([])

H = 0.215; W2 = 0.15; D2 = 0.1
lijf = Blok((0, H, 0), (W2, H, D2), 0.055, bol=(0.016, 0.016, 0.0, 0.0, 0.028, 0.004), smal=(0.2, 0.3), ruis=0.009, zaad=7, n=(16, 26, 14))
lijf.mesh(B, STOF, mfn=lambda c: BODEM if c.y < -H + 0.03 else STOF)
for sa in (1, -1):
    randbies(B, lijf, 1, 0, sa, 2, 1, BIES, 40); randbies(B, lijf, 1, 0, sa, 2, -1, BIES, 40)
    for sb in (1, -1): randbies(B, lijf, 0, 1, -1, 2, sb, BIES); randbies(B, lijf, 2, 1, -1, 0, sb, BIES)

# klep: bol kussen bovenop dat aan de voorkant overhangt
def hang(pos, p):
    v = max(0.0, pos.z / 0.09); pos.y -= 0.035 * v ** 2.2; return pos
klep = Blok((0, 2 * H + 0.006, -0.004), (0.122, 0.03, 0.085), 0.03, bol=(0.004, 0.004, 0.01, -0.008, 0.006, 0.0), ruis=0.005, zaad=8, vorm=hang, n=(16, 8, 14))
klep.mesh(B, STOF)
for sa in (1, -1): randbies(B, klep, 0, 1, -1, 2, sa, BIES); randbies(B, klep, 2, 1, -1, 0, sa, BIES)
p = [0.0, 0.4, 1]; plaatje(B, klep.punt(p, 0.0005), klep.normaal(p), V(1, 0, 0), 0.05, 0.0135, LOGO)
# trekkoord-kraag tussen lijf en klep (net zichtbaar)
ellipsoide(B, V(0, 2 * H - 0.005, 0.0), 0.12, 0.02, 0.075, STOF, e_v=0.6, e_h=0.4)

# voorvak (groot, met U-rits) en zijvakken
vak = Blok((0, 0.17, D2 + 0.03), (0.118, 0.14, 0.034), 0.04, bol=(0.008, 0.008, 0.006, 0, 0.022, 0), ruis=0.007, zaad=9, n=(14, 20, 8))
vak.mesh(B, STOF, mfn=lambda c: BODEM if c.y < -0.13 else STOF)
for sa in (1, -1): randbies(B, vak, 0, 1, sa, 2, 1, BIES, 20); randbies(B, vak, 1, 0, sa, 2, 1, BIES, 30)
pts, ns = op_pad(vak, [(s, t, 1) for s, t in u_pad(-0.86, 0.86, -0.82, 0.86, 0.15, n=72)]); rits(B, pts, ns, RITS, SPIR)
trekker(B, pts[16], ns[16], pts[17] - pts[16], RUBBER, RUBBER, KOORD)
for sx in (-1, 1):
    zij = Blok((sx * (W2 + 0.016), 0.16, -0.005), (0.025, 0.13, 0.072), 0.024, bol=(0.012, 0.012, 0.004, 0, 0.004, 0.004), ruis=0.005, zaad=10 + sx, n=(8, 16, 12))
    zij.mesh(B, STOF, mfn=lambda c: BODEM if c.y < -0.1 else STOF)
    randbies(B, zij, 1, 0, sx, 2, 1, BIES, 20); randbies(B, zij, 1, 0, sx, 2, -1, BIES, 20); randbies(B, zij, 2, 0, sx, 1, 1, BIES, 20)
    pts, ns = op_pad(zij, [(sx, t, s * sx) for s, t in u_pad(-0.84, 0.84, -0.8, 0.84, 0.2)]); rits(B, pts, ns, RITS, SPIR)
    trekker(B, pts[28], ns[28], pts[29] - pts[28], RUBBER, RUBBER, KOORD, lang=0.035)

# klepbanden: van de klep omlaag naar de gesp boven op het voorvak
for sx in (-1, 1):
    x = sx * 0.075
    boven = [klep.punt([sx * 0.53, t, 1], 0.002) for t in (0.6, 0.0, -0.6)]
    lijfp = [lijf.punt([sx * 0.5, (y - H) / H, 1], 0.002) for y in (0.37, 0.34)]
    pad = glad(boven + lijfp, 16); nrm = [V(0, 0.15, 1).normalized()] * len(pad)
    band(B, pad, nrm, 0.025, 0.003, BAND)
    g = lijf.punt([sx * 0.5, (0.33 - H) / H, 1], 0.004)
    kastje(B, g, V(0, -1, 0.1), V(1, 0, 0), (0.04, 0.026, 0.007), 0.003, ZWART)                     # klikgesp
    kastje(B, g + V(0, 0.03, 0.0), V(0, -1, 0.1), V(1, 0, 0), (0.02, 0.026, 0.006), 0.002, ZWART)
    band(B, [lijf.punt([sx * 0.5, (y - H) / H, 1], 0.002) for y in (0.315, 0.27)], [V(0, 0, 1)] * 2, 0.025, 0.003, BAND)

# rugpaneel en schouderbanden
def volg(pos, p):                         # het rugpaneel volgt de naar boven smaller wordende rug
    t = (0.25 + pos.y) / (2 * H); pos.z += D2 * 0.3 * t; pos.x *= 1 - 0.2 * t + 0.1; return pos
rug = Blok((0, 0.25, -D2 - 0.012), (0.125, 0.19, 0.018), 0.018, bol=(0, 0, 0, 0, 0, 0.012), ruis=0.002, zaad=12, vorm=volg, n=(12, 16, 4))
rug.mesh(B, GAAS)
for sx in (-1, 1):
    pad = glad([V(sx * 0.045, 0.425, -0.075), V(sx * 0.06, 0.41, -0.11), V(sx * 0.08, 0.34, -0.135), V(sx * 0.095, 0.22, -0.148), V(sx * 0.1, 0.13, -0.138)], 24)
    buis(B, pad, 0.03, STOF, zijden=16, plat=0.25, normals=[V(0, 0.2, -1).normalized()] * len(pad))
    onder = glad([pad[-1] + V(0, -0.01, 0.005), V(sx * 0.11, 0.07, -0.13), V(sx * 0.12, 0.035, -0.115), V(sx * 0.128, 0.03, -0.1)], 10)
    band(B, onder, [V(0, 0, -1)] * len(onder), 0.025, 0.003, BAND)
    kastje(B, pad[-1] + V(0, -0.012, 0.004), V(0, -1, 0.2), V(1, 0, 0), (0.03, 0.034, 0.006), 0.003, ZWART)   # ladderslot
# draaglus bovenop achter
lus = boog(V(-0.03, 2 * H - 0.005, -0.07), V(0.03, 2 * H - 0.005, -0.07), 0.03, 12, omhoog=V(0, 0.6, -0.8).normalized())
band(B, lus, [V(0, 0.6, -0.8).normalized()] * len(lus), 0.022, 0.003, BAND)

klaar(B, 'vistas-rugzak', UIT)
