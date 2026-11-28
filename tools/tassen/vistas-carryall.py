# blender -b -P tools/tassen/vistas-carryall.py -- <uit.glb>
# Trakker NXG Carryall (55 l), nagebouwd naar de productfoto's van anglingdirect.co.uk (carryall_1..7) en de maten van
# Trakker/Angling Direct: 60 x 35 x 29 cm (l x h x d), 1,5 kg. Olijfgroen 600D-polyester met donkere biezen langs de naden,
# een deksel met U-rits (twee schuivers die voor in het midden samenkomen), twee voorvakken en twee kopse vakken met
# rondlopende ritsen, rubberen NXG-trekkers met koordje (foto 7), twee webbing-handvatten die boven in een zwarte
# klittenband-greep samenkomen, D-ringen met de schouderband (die achter de tas op de grond ligt), en het rubberen
# trakker-plaatje (uit foto 6) op het rechter voorvak.
# Stof en logo: tools/tassen/stof.jpg, stof-normaal.jpg, logo.jpg (gemaakt met textuur.py uit foto 6).
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from naaiwerk import *

UIT = sys.argv[sys.argv.index('--') + 1]
leeg()
OLIJF = (0.085, 0.083, 0.043)
STOF = mat('stof', OLIJF, 0.88)
BIES = mat('bies', (0.07, 0.07, 0.038), 0.8)
BODEM = mat('bodem', (0.058, 0.06, 0.034), 0.6, ns=0.35)
RITS = mat('rits', (0.035, 0.037, 0.022), 0.75, stof=False)
SPIR = mat('spiraal', (0.05, 0.052, 0.034), 0.45, stof=False)
BAND = mat('band', (0.075, 0.077, 0.042), 0.8, ns=0.9)
RUBBER = mat('rubber', (0.1, 0.105, 0.075), 0.55, stof=False)
KOORD = mat('koord', (0.055, 0.06, 0.036), 0.9, stof=False)
ZWART = mat('zwart', (0.014, 0.014, 0.014), 0.45, stof=False)
KLIT = mat('klittenband', (0.018, 0.018, 0.018), 0.95)
LOGO = logomat()
B = Bouwer([])

# ---------- lijf: 50 x 33 x 22 cm, bolt wat op, dikke bodem van gecoate stof ----------
H = 0.165
lijf = Blok((0, H, 0), (0.25, H, 0.11), 0.042, bol=(0.012, 0.012, 0.02, 0.0, 0.014, 0.02), ruis=0.006, zaad=1, n=(26, 18, 14))
lijf.mesh(B, STOF, mfn=lambda c: BODEM if c.y < -H + 0.03 else STOF)
def randen(blok, assen_=(0, 1, 2), alleen=None):
    """biezen langs de 12 randen van een blok (of alleen de randen met vaste coördinaat alleen=(as, teken))."""
    for k in range(3):
        a, b = [i for i in range(3) if i != k]
        for sa in (1, -1):
            for sb in (1, -1):
                if alleen and not ((alleen[0] == a and alleen[1] == sa) or (alleen[0] == b and alleen[1] == sb)): continue
                ps = []
                for t in range(9):
                    p = [0, 0, 0]; p[k] = -1 + 2 * t / 8; p[a] = sa; p[b] = sb; ps.append(p)
                bies(B, blok, ps, BIES)
randen(lijf)

# ---------- voorvakken (2) en kopse vakken (2) ----------

vakken = []
for sx in (-1, 1):
    vak = Blok((sx * 0.118, 0.128, 0.11 + 0.022), (0.106, 0.112, 0.03), 0.03, bol=(0.006, 0.006, 0.006, 0, 0.02, 0), ruis=0.005, zaad=2 + sx, n=(16, 16, 8))
    vak.mesh(B, STOF, mfn=lambda c: BODEM if c.y < -0.1 else STOF); vakken.append(vak)
    randen(vak, alleen=(2, 1))
    ps = [(s, t, 1) for s, t in u_pad(-0.86, 0.86, -0.78, 0.86, 0.2)]
    pts, ns = op_pad(vak, ps, 0.0); rits(B, pts, ns, RITS, SPIR)
    i = 24 if sx < 0 else 30; trekker(B, pts[i], ns[i], pts[i + 1] - pts[i], RUBBER, RUBBER, KOORD)
for sx in (-1, 1):
    kop = Blok((sx * 0.268, 0.142, 0), (0.028, 0.118, 0.092), 0.024, bol=(0.01, 0.01, 0.004, 0, 0.004, 0.004), ruis=0.005, zaad=5 + sx, n=(8, 16, 14))
    kop.mesh(B, STOF, mfn=lambda c: BODEM if c.y < -0.1 else STOF)
    randen(kop, alleen=(0, sx))
    ps = [(sx, t, s * sx) for s, t in u_pad(-0.84, 0.84, -0.8, 0.84, 0.2)]
    pts, ns = op_pad(kop, ps, 0.0); rits(B, pts, ns, RITS, SPIR)
    trekker(B, pts[3], ns[3], pts[4] - pts[3], RUBBER, RUBBER, KOORD, lang=0.03)
# logoplaatje rechtsboven op het rechter voorvak (foto 2)
v = vakken[1]; p = [0.45, 0.58, 1]; plaatje(B, v.punt(p, 0.0005), v.normaal(p), V(1, 0, 0), 0.05, 0.0135, LOGO)

# ---------- deksel: U-rits over de bovenkant (voor + kopse kanten), twee schuivers voor in het midden ----------
ps = [(s, 1, t) for s, t in u_pad(-0.9, 0.9, -0.72, 0.8, 0.12, n=90)]
pts, ns = op_pad(lijf, ps, 0.0); rits(B, pts, ns, RITS, SPIR)
m = len(pts) // 2
for i in (m - 3, m + 3):
    trekker(B, pts[i], ns[i], pts[i + 1] - pts[i], RUBBER, RUBBER, KOORD, hang=V(0, -0.3, 1))

# ---------- handvatten: webbing op voor- en achterkant, boven samen in een klittenband-greep ----------
TOP = 0.335 + 0.11
for sz in (1, -1):
    lus = []
    for sx in (-1, 1):
        kant = []
        for t in range(9):                                       # vastgenaaid stuk op de voorkant
            p = [sx * 0.46, 0.42 + 0.55 * t / 8, sz]; kant.append((lijf.punt(p, 0.0018), lijf.normaal(p)))
        p = [sx * 0.46, 1, sz]; rand = lijf.kern(p) + lijf.randnormaal(p) * 0.004
        vrij = glad([rand, V(sx * 0.105, 0.39, sz * 0.095), V(sx * 0.07, TOP - 0.02, sz * 0.035), V(sx * 0.03, TOP, sz * 0.012), V(0, TOP + 0.002, sz * 0.01)], 18)
        stuk = kant + [(q, V(0, 0.35, sz).normalized()) for q in vrij[1:]]
        lus.append(stuk if sx < 0 else stuk[::-1])
    pad = lus[0] + lus[1][1:]
    band(B, [q for q, _ in pad], [n for _, n in pad], 0.032, 0.003, BAND)
ellipsoide(B, V(0, TOP, 0), 0.07, 0.016, 0.026, KLIT, e_v=0.5, e_h=0.35)    # de klittenband-greep om beide handvatten

# ---------- D-ringen boven de kopse vakken met de schouderband, die achter de tas op de grond ligt ----------
for sx in (-1, 1):
    p = [sx, 0.86, 0]; q = lijf.punt(p, 0.002)
    band(B, [q + V(0, -0.025, 0), q + V(0, 0.012, 0)], [V(sx, 0, 0)] * 2, 0.025, 0.003, BAND)          # lipje
    dring(B, q + V(sx * 0.006, 0.014, 0), V(0, 0, 1), V(0, 1, 0), 0.026, 0.02, 0.0022, ZWART)
    k = q + V(sx * 0.008, 0.03, 0)                                                                   # karabijnhaak
    kastje(B, k + V(0, -0.0, -0.012), V(0, -0.4, -1), V(sx, 0, 0), (0.045, 0.014, 0.008), 0.003, ZWART)
bandpad = glad([V(-0.27, 0.31, -0.025), V(-0.272, 0.25, -0.09), V(-0.235, 0.17, -0.138), V(-0.16, 0.08, -0.15),
                V(-0.08, 0.02, -0.165), V(0, 0.0045, -0.172), V(0.08, 0.02, -0.165), V(0.16, 0.08, -0.15),
                V(0.235, 0.17, -0.138), V(0.272, 0.25, -0.09), V(0.27, 0.31, -0.025)], 60)
def bandnormaal(q):
    uit = (q - V(0, 0.2, 0.0)); uit.y *= 0.3; uit = uit.normalized()
    w = max(0.0, min(1.0, (0.08 - q.y) / 0.07)); return uit.lerp(V(0, 1, 0), w).normalized()
band(B, bandpad, [bandnormaal(q) for q in bandpad], 0.038, 0.003, BAND)
ellipsoide(B, V(0, 0.0095, -0.177), 0.11, 0.0085, 0.03, STOF, e_v=0.45, e_h=0.3)                  # schoudervulling op de grond
for sx in (-1, 1):                                                                                  # schuifgesp
    q = bandpad[12] if sx < 0 else bandpad[-13]; kastje(B, q + bandnormaal(q) * 0.002, bandpad[13] - bandpad[12], bandnormaal(q).cross(bandpad[13] - bandpad[12]), (0.022, 0.045, 0.005), 0.002, ZWART)

klaar(B, 'vistas-carryall', UIT, centreer=False)
