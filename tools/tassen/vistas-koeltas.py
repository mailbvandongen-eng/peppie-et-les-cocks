# blender -b -P tools/tassen/vistas-koeltas.py -- <uit.glb>
# Trakker NXG Chilla Bag (Standard), de geïsoleerde aas-/koeltas, nagebouwd naar de productfoto's van anglingdirect.co.uk
# (trakker-new-nxg-chilla-bag) en de maat daar: 36 x 23 x 23 cm (l x d x h, zonder voorvak). Stijve, gevulde wanden,
# een dik deksel dat met een rondlopende rits (voor + kopse kanten) opengaat, een groot voorvak met U-rits en het
# trakker-plaatje, twee webbing-banden die over voor- en achterkant omlaag lopen en boven een handvat vormen, met een
# gevoerde greepflap die met klittenband om beide handvatten sluit, D-ringen voor de (losse) schouderband aan de kopse kanten.
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from naaiwerk import *

UIT = sys.argv[sys.argv.index('--') + 1]
leeg()
OLIJF = (0.115, 0.113, 0.056)
STOF = mat('stof', OLIJF, 0.88)
BIES = mat('bies', (0.085, 0.085, 0.045), 0.8)
BODEM = mat('bodem', (0.075, 0.078, 0.042), 0.6, ns=0.35)
RITS = mat('rits', (0.04, 0.042, 0.025), 0.75, stof=False)
SPIR = mat('spiraal', (0.055, 0.058, 0.036), 0.45, stof=False)
BAND = mat('band', (0.095, 0.095, 0.05), 0.8, ns=0.9)
RUBBER = mat('rubber', (0.12, 0.125, 0.085), 0.55, stof=False)
KOORD = mat('koord', (0.06, 0.065, 0.04), 0.9, stof=False)
ZWART = mat('zwart', (0.014, 0.014, 0.014), 0.45, stof=False)
LOGO = logomat()
B = Bouwer([])

L2, H, D2 = 0.18, 0.115, 0.115
lijf = Blok((0, H, 0), (L2, H, D2), 0.03, bol=(0.004, 0.004, 0.012, 0.0, 0.004, 0.006), ruis=0.002, zaad=3, n=(20, 16, 16))
lijf.mesh(B, STOF, mfn=lambda c: BODEM if c.y < -H + 0.022 else STOF)
def rand(blok, k, a, sa, b, sb, n=32):
    ps = []
    for t in range(n + 1):
        p = [0, 0, 0]; p[k] = -1 + 2 * t / n; p[a] = sa; p[b] = sb; ps.append(p)
    bies(B, blok, ps, BIES)
for sa in (1, -1):
    for sb in (1, -1): rand(lijf, 0, 1, sa, 2, sb); rand(lijf, 2, 1, sa, 0, sb); rand(lijf, 1, 0, sa, 2, sb)

def rondom(blok, yc, z_achter=-0.8, n=120):
    """pad op gelijke hoogte (kubus-y = yc) om voor- en kopse kanten: van achter-links via voor naar achter-rechts."""
    ps = [(-1, yc, z_achter + (1 - z_achter) * k / 20) for k in range(20)]
    ps += [(-1 + 2 * k / 60, yc, 1) for k in range(61)]
    ps += [(1, yc, 1 - (1 - z_achter) * k / 20) for k in range(1, 21)]
    return ps
# deksel: rits rond, met een bies erboven (de onderrand van het deksel)
ps = rondom(lijf, 0.62); pts, ns = op_pad(lijf, ps); rits(B, pts, ns, RITS, SPIR)
for i in (36, 44): trekker(B, pts[i], ns[i], pts[i + 1] - pts[i], RUBBER, RUBBER, KOORD)
bies(B, lijf, rondom(lijf, 0.72, -1.0), BIES, r=0.003)

# voorvak met U-rits en logo
vak = Blok((0, 0.1, D2 + 0.018), (0.128, 0.077, 0.026), 0.02, bol=(0.003, 0.003, 0.003, 0, 0.012, 0), ruis=0.002, zaad=4, n=(16, 14, 8))
vak.mesh(B, STOF)
for sa in (1, -1): rand(vak, 0, 1, sa, 2, 1, 20); rand(vak, 1, 0, sa, 2, 1, 20)
pts, ns = op_pad(vak, [(s, t, 1) for s, t in u_pad(-0.86, 0.86, -0.7, 0.8, 0.2)]); rits(B, pts, ns, RITS, SPIR)
trekker(B, pts[30], ns[30], pts[31] - pts[30], RUBBER, RUBBER, KOORD)
p = [0.42, 0.3, 1]; plaatje(B, vak.punt(p, 0.0005), vak.normaal(p), V(1, 0, 0), 0.05, 0.0135, LOGO)

# handvatbanden: over voor- en achterkant omlaag, boven een lus naar de greep
TOP = 2 * H + 0.012 + 0.06
for sz in (1, -1):
    lus = []
    for sx in (-1, 1):
        kant = []
        xs = sx * 0.8
        for t in range(13):
            p = [xs, -0.82 + 1.82 * t / 12, sz]; kant.append((lijf.punt(p, 0.0018 + (0.0 if sz < 0 else 0.0)), lijf.normaal(p)))
        p = [xs, 1, sz]; r0 = lijf.kern(p) + lijf.randnormaal(p) * 0.004
        vrij = glad([r0, V(sx * 0.125, 2 * H + 0.035, sz * 0.075), V(sx * 0.065, TOP - 0.012, sz * 0.03), V(sx * 0.025, TOP, sz * 0.012), V(0, TOP + 0.002, sz * 0.01)], 18)
        stuk = kant + [(q, V(0, 0.4, sz).normalized()) for q in vrij[1:]]
        lus.append(stuk if sx < 0 else stuk[::-1])
    pad = lus[0] + lus[1][1:]
    band(B, [q for q, _ in pad], [n for _, n in pad], 0.03, 0.003, BAND)
# gevoerde greepflap om beide handvatten (olijf, met klittenband)
ellipsoide(B, V(0, TOP, 0), 0.065, 0.017, 0.03, STOF, e_v=0.5, e_h=0.3)
# D-ringen op de kopse kanten, met lipje
for sx in (-1, 1):
    p = [sx, 0.45, 0]; q = lijf.punt(p, 0.002)
    band(B, [q + V(0, -0.02, 0), q + V(0, 0.02, 0)], [V(sx, 0, 0)] * 2, 0.025, 0.003, BAND)
    dring(B, q + V(sx * 0.005, 0.018, 0), V(0, 0, 1), V(0, 1, 0), 0.026, 0.02, 0.0022, ZWART)

klaar(B, 'vistas-koeltas', UIT)
