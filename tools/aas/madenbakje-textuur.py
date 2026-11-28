# python tools/aas/madenbakje-textuur.py
# Maakt de texturen voor tools/aas/madenbakje.py (de ronde Albatros-madendoos, foto petsplace.nl):
#   madenbakje-plastic.jpg: kleurloze spuitgietkorrel voor het gele bakje (wit, 256 x 256, naadloos)
#   madenbakje-deksel.jpg : dekselring + klepje van boven, kleurloos (512 x 512 = 14 x 14 cm): fijne luchtgaatjes van ~1 mm in
#                           het klepje (op de foto lichte puntjes in een losse driehoeksrij, steek ~6 mm), een glad
#                           spuitpunt in het midden en wat lichte korrel.
#   KLEUREN: bakje en deksel zijn hier kleurloos (wit); de kleur zit in tools/aas/madenbakje.py (BAK_KLEUR, DEKSEL_KLEUR) als
#   baseColorFactor. Dezelfde waarden staan hieronder alleen voor de kleurstaal madenbakje-kleuren.png (controle, niet in het model).
#   made.png              : één made (u = kop -> staart, v = rondom, 0 = rug), 512 x 128:
#                           roomwit, iets doorschijnend lichter aan de flanken, ringen, de donkere voedselvlek achter in het lijf,
#                           de zwarte mondhaakjes voorop en de twee bruine ademhalingsvlekjes (spiracula) op de stompe achterkant.
import os
import numpy as np
from PIL import Image

HIER = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(7)
BAK_KLEUR = (230, 214, 70)       # zelfde als madenbakje.py
DEKSEL_KLEUR = (56, 138, 136)

def ruis(h, w, schaal, rng=rng):                     # naadloze wolkjesruis (som van octaven, wrap-around)
    tot = np.zeros((h, w))
    for o in range(5):
        n = max(2, int(schaal * 2 ** o)); g = rng.standard_normal((n, n))
        im = Image.fromarray(((g - g.min()) / (np.ptp(g) + 1e-9) * 255).astype(np.uint8))
        big = np.asarray(im.resize((w + w // n * 2, h + h // n * 2), Image.BICUBIC), float)[h // n:h // n + h, w // n:w // n + w]
        tot += big / 255 / (1.6 ** o)
    tot -= tot.mean(); return tot / (np.abs(tot).max() + 1e-9)

# ---------- plastic van het bakje (kleurloos) ----------
basis = np.array([248, 248, 248], float)              # kleurloos (gem. ~0,97): kleur = BAK_KLEUR in madenbakje.py
n = ruis(256, 256, 24) * 0.035 + rng.standard_normal((256, 256)) * 0.012
g = basis[None, None, :] * (1 + n[..., None])
Image.fromarray(g.clip(0, 255).astype(np.uint8)).save(os.path.join(HIER, 'madenbakje-plastic.jpg'), quality=90)

# ---------- deksel van boven (kleurloos) ----------
S = 512; px = 0.14 / S                                # 14 cm over 512 px, midden = as van de doos
basis = np.array([248, 248, 248], float)
n = ruis(S, S, 6) * 0.03 + rng.standard_normal((S, S)) * 0.01
d = basis[None, None, :] * (1 + n[..., None])
yy, xx = np.mgrid[0:S, 0:S]; X = (xx - S / 2) * px; Z = (yy - S / 2) * px
st = 0.0062; rng2 = np.random.default_rng(3)   # eigen rng: made.png blijft gelijk
for j in range(-9, 10):                               # driehoeksrooster van gaatjes binnen het klepje (straal < 4,9 cm)
    for i in range(-9, 10):
        cx, cz = (i + 0.5 * (j % 2)) * st, j * st * 0.866
        cx += rng2.uniform(-0.0006, 0.0006); cz += rng2.uniform(-0.0006, 0.0006)
        rr = (cx * cx + cz * cz) ** 0.5
        if rr > 0.049 or rr < 0.004: continue
        r = np.hypot(X - cx, Z - cz)
        gat = np.exp(-(r / 0.00045) ** 2)              # gaatje: donker hartje
        ring = np.exp(-((r - 0.0008) / 0.0003) ** 2)   # lichte rand (zo zien ze er op de foto uit: lichte puntjes)
        d *= (1 - 0.45 * gat + 0.22 * ring)[..., None]
spuit = np.exp(-(np.hypot(X, Z) / 0.0008) ** 2); d *= (1 + 0.15 * spuit)[..., None]
Image.fromarray(d.clip(0, 255).astype(np.uint8)).save(os.path.join(HIER, 'madenbakje-deksel.jpg'), quality=90)

# ---------- made ----------
W, H = 512, 128
u = (np.arange(W) + 0.5) / W; v = (np.arange(H) + 0.5) / H
U, V = np.meshgrid(u, v)
room = np.array([226, 214, 180], float)               # roomwit (witte maden, Calliphora-larven voor de hengelsport)
flank = np.array([236, 228, 204], float)              # flanken lichter/doorschijnender
buik = np.array([214, 198, 160], float)
hoek = np.minimum(V, 1 - V) * 2                       # 0 = rug, 1 = buik
c = room[None, None] * (1 - np.sin(hoek * np.pi)[..., None] * 0.6) + flank[None, None] * np.sin(hoek * np.pi)[..., None] * 0.6
c = c + (buik - room)[None, None] * np.clip((hoek - .7) / .3, 0, 1)[..., None]
seg = U ** 0.9 * 12                                    # 12 ringen, voorin iets korter (zelfde formule als het model)
groef = np.abs(np.cos(np.pi * seg)) ** 14
c *= (1 - 0.10 * groef)[..., None]
c *= (1 + ruis(H, W, 10)[..., None] * 0.03 + rng.standard_normal((H, W, 1)) * 0.012)
vl = np.exp(-(((U - 0.70) / 0.11) ** 2) - ((np.minimum(V, 1 - V) / 0.17) ** 2))   # voedselvlek op de rug
vl *= 1 + 0.4 * ruis(H, W, 8)
c = c * (1 - 0.42 * vl[..., None]) + np.array([92, 78, 62]) * 0.42 * vl[..., None]
c *= (1 - 0.06 * np.exp(-((np.minimum(V, 1 - V) / 0.05) ** 2)) * ((U > .15) & (U < .9)))[..., None]   # ingewanden
kop = np.clip((0.035 - U) / 0.015, 0, 1)              # mondhaakjes
c = c * (1 - kop[..., None]) + np.array([30, 24, 20]) * kop[..., None]
for vc in (0.14, 0.86):                               # spiracula op de achterkant
    sp = np.exp(-(((U - 0.991) / 0.004) ** 2) - (((V - vc) / 0.035) ** 2))
    c = c * (1 - 0.85 * sp[..., None]) + np.array([96, 62, 36]) * 0.85 * sp[..., None]
Image.fromarray(c.clip(0, 255).astype(np.uint8)).save(os.path.join(HIER, 'made.png'))

st = Image.new('RGB', (256, 128)); st.paste(BAK_KLEUR, (0, 0, 128, 128)); st.paste(DEKSEL_KLEUR, (128, 0, 256, 128))
st.save(os.path.join(HIER, 'madenbakje-kleuren.png'))
print('klaar')
