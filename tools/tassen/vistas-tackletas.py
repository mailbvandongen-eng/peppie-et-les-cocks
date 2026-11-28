# blender -b -P tools/tassen/vistas-tackletas.py -- <uit.glb>
# Trakker NXG Compact Tackle Bag, de platte bits-/tackletas, nagebouwd naar de productfoto's van anglingdirect.co.uk
# (trakker-nxg-compact-tackle-bag) en de maat daar: 220 x 220 x 70 mm. Lichter (nieuwer) NXG-groen, een bol deksel met
# het logo, een rondlopende rits met lichtgroene band en twee schuivers voor in het midden, een donkere Nyplax-bodem en
# voorop het verstevigde neopreen handvat aan twee webbing-lussen.
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from naaiwerk import *

UIT = sys.argv[sys.argv.index('--') + 1]
leeg()
GROEN = (0.2, 0.23, 0.095)
STOF = mat('stof', GROEN, 0.85)
BIES = mat('bies', (0.14, 0.165, 0.065), 0.8)
BODEM = mat('bodem', (0.06, 0.075, 0.035), 0.6, ns=0.35)
RITS = mat('rits', (0.2, 0.235, 0.1), 0.8, ns=0.8)          # lichtgroene ritsband (foto 2)
SPIR = mat('spiraal', (0.05, 0.06, 0.03), 0.45, stof=False)
BAND = mat('band', (0.17, 0.2, 0.08), 0.8, ns=0.9)
RUBBER = mat('rubber', (0.09, 0.1, 0.06), 0.55, stof=False)
KOORD = mat('koord', (0.05, 0.06, 0.03), 0.9, stof=False)
NEOPREEN = mat('neopreen', (0.035, 0.05, 0.025), 0.75, ns=0.25)
B = Bouwer([])

H = 0.035
lijf = Blok((0, H, 0), (0.11, H, 0.11), 0.022, bol=(0.004, 0.004, 0.012, 0.0, 0.004, 0.004), ruis=0.0015, zaad=21, n=(20, 8, 20))
lijf.mesh(B, STOF, mfn=lambda c: BODEM if c.y < -H + 0.018 else STOF, tegel=0.04)
for sa in (1, -1):
    for sb in (1, -1): randbies(B, lijf, 0, 1, sa, 2, sb, BIES, 32, 0.0028); randbies(B, lijf, 2, 1, sa, 0, sb, BIES, 32, 0.0028)
# rondlopende rits op ~2/3 hoogte (kubus-y 0.4): volledig rond
yc = 0.4; ring = []
for k in range(4):
    for i in range(24):
        t = -1 + 2 * i / 24
        ring.append([(t, yc, 1), (1, yc, -t), (-t, yc, -1), (-1, yc, t)][k])
ring.append(ring[0])
pts, ns = op_pad(lijf, ring); rits(B, pts, ns, RITS, SPIR, w=0.013)
for i in (10, 14): trekker(B, pts[i], ns[i], pts[i + 1] - pts[i], RUBBER, RUBBER, KOORD, lang=0.012)
# logo bovenop (op de foto lichtgroen gedrukt; hier het rubberen plaatje, klein)
p = [-0.45, 1, -0.75]; plaatje(B, lijf.punt(p, 0.0004), lijf.normaal(p), V(-1, 0, 0), 0.045, 0.012, logomat())
# handvat: twee webbing-lussen uit de onderrand met daartussen het neopreen handvat
y0 = 0.022; zf = 0.11 + 0.003
for sx in (-1, 1):
    x = sx * 0.062
    pad = [lijf.punt([x / 0.11, (y - H) / H, 1], 0.0018) for y in (0.012, 0.02, 0.028)] + [V(x, 0.025, zf + 0.012), V(x, 0.02, zf + 0.022), V(x * 1.05, 0.016, zf + 0.028)]
    band(B, glad(pad, 12), [V(0, 0, 1)] * 13, 0.02, 0.0025, BAND)
buis(B, glad([V(-0.07, 0.016, zf + 0.03), V(0, 0.017, zf + 0.034), V(0.07, 0.016, zf + 0.03)], 16), 0.011, NEOPREEN, zijden=14)

klaar(B, 'vistas-tackletas', UIT)
