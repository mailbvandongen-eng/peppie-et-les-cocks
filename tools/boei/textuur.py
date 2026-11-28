# python tools/boei/textuur.py <productfoto.jpg>
# Maakt de huidtextuur van de MADCAT Inflatable Tubeless meerval-boei: tools/boei/huid.png (1024 x 512, cilinder-uv:
# u = rondom, v = hoogte) met het groene bovendeel, het zwarte onderdeel, lasnaden en de witte opdruk "MADCAT / DAM"
# (op het groen rechtop, op het zwart op zijn kop, zoals op het product). De opdruk wordt uit de productfoto gesneden
# (visdeal.nl, 800 x 800; de foto zelf blijft buiten de repo): per textuurpixel wordt teruggerekend waar dat punt van de
# bolle boei op de foto ligt (camera ~8 graden van boven), en het wit wordt als masker overgenomen.
# Ook tools/boei/opdruk.png: alleen de uitgesneden opdruk (wit met alfa), ter controle.
import sys, os, math
import numpy as np
from PIL import Image, ImageFilter

HIER = os.path.dirname(os.path.abspath(__file__))
foto = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float)

# vorm (moet gelijk zijn aan boei.py): superellips met straal R, halve hoogte H, exponent N
R, H, N = 0.165, 0.155, 3.0
def straal(h): return R * max(0.0, 1 - abs(h / H) ** N) ** (1 / N)

# foto-geometrie (uit het silhouet gemeten): 577 px = 33 cm, midden x 396.5, evenaar-midden y 395, camera 8 graden hoog
S, CX, CY, E = 0.33 / 577, 396.5, 395.0, math.radians(8)
def foto_xy(th, h):
    r = straal(h)
    return CX + r * math.sin(th) / S, CY - (h * math.cos(E) - r * math.cos(th) * math.sin(E)) / S

W, HT = 1024, 512
def u_van(th): return ((th + math.pi / 2) % (2 * math.pi)) / (2 * math.pi)     # voorkant (th=0) op u=0.25
def rij(h): return (1 - (h + H) / (2 * H)) * (HT - 1)

# ---- opdruk uitsnijden: hoekgebied rond de opdruk op de foto (th -46..-4 graden), hoogte -9..+9 cm ----
TH0, TH1, HL, HH = math.radians(-46), math.radians(-4), -0.095, 0.095
nu = int(round((TH1 - TH0) / (2 * math.pi) * W)); nv = int(round((HH - HL) / (2 * H) * (HT - 1)))
SUP = 4                                    # bovenbemonstering, daarna verkleinen (scherpere letters)
masker = np.zeros((nv * SUP, nu * SUP))
for j in range(nv * SUP):
    h = HH - (HH - HL) * (j + 0.5) / (nv * SUP)
    for i in range(nu * SUP):
        th = TH0 + (TH1 - TH0) * (i + 0.5) / (nu * SUP)
        x, y = foto_xy(th, h)
        x0, y0 = int(x), int(y); fx, fy = x - x0, y - y0
        p = (foto[y0, x0] * (1 - fx) * (1 - fy) + foto[y0, x0 + 1] * fx * (1 - fy) +
             foto[y0 + 1, x0] * (1 - fx) * fy + foto[y0 + 1, x0 + 1] * fx * fy)
        lo, hi = (150, 215) if h > 0.004 else (85, 175)       # op groen is blauw ~100-135, op zwart ~20-60
        masker[j, i] = np.clip((min(p[0], p[2]) - lo) / (hi - lo), 0, 1)
# randje bij de kleurovergang en de lasnaad weg (geen opdruk daar)
for j in range(nv * SUP):
    h = HH - (HH - HL) * (j + 0.5) / (nv * SUP)
    if abs(h) < 0.008: masker[j] = 0
m = Image.fromarray((masker * 255).astype(np.uint8)).resize((nu, nv), Image.LANCZOS)
ma = np.asarray(m).astype(float) / 255
ma[ma < 0.12] = 0
opdruk = np.zeros((nv, nu, 4), np.uint8); opdruk[..., :3] = 245; opdruk[..., 3] = (ma * 255).astype(np.uint8)
Image.fromarray(opdruk).save(os.path.join(HIER, 'opdruk.png'))

# ---- huid ----
GROEN = np.array([92, 184, 60], float)     # sRGB, gemeten op de foto (licht-/schaduwkant gemiddeld, glim eruit)
ZWART = np.array([22, 21, 26], float)
rng = np.random.default_rng(7)
ruis = Image.fromarray((rng.random((64, 128)) * 255).astype(np.uint8)).resize((W, HT), Image.BICUBIC)
ruis = (np.asarray(ruis).astype(float) / 255 - 0.5) * 0.025                 # zachte vlekkerigheid van pvc
img = np.zeros((HT, W, 3))
hs = H - 2 * H * np.arange(HT) / (HT - 1)
for j, h in enumerate(hs):
    img[j] = GROEN if h > 0 else ZWART
img *= (1 + ruis[..., None])
# lasnaden: smal donkerder randje (bovenste naad +8 cm, onderste -11 cm), bij de kleurovergang een lichter lasrandje
for hn, k in ((0.08, 0.90), (-0.11, 0.80)):
    j = rij(hn)
    for d in range(-2, 3):
        jj = int(round(j + d)); img[jj] *= 1 - (1 - k) * math.exp(-(d / 1.3) ** 2)
j0 = int(round(rij(0.0)))
img[j0 - 1] = img[j0 - 1] * 0.85; img[j0] = img[j0] * 0.7 + np.array([60, 62, 60]) * 0.3
# opdruk op voor- (th=0) en achterkant (th=180): de foto-opdruk staat op th ~ -25 graden, schuif naar het midden
MIDDEN_FOTO = math.radians(-25)
# op de foto oogt de opdruk ~15% kleiner dan de terugrekening geeft (perspectief van dichtbij): iets verkleinen
K = 0.85
nu2, nv2 = int(round(nu * K)), int(round(nv * K))
ma = np.asarray(Image.fromarray((ma * 255).astype(np.uint8)).resize((nu2, nv2), Image.LANCZOS)).astype(float) / 255
for th_doel in (0.0, math.pi):
    for i in range(nu2):
        th = TH0 + (TH1 - TH0) * ((i + 0.5) / nu2 * K + (1 - K) / 2) - MIDDEN_FOTO + th_doel
        col = int(u_van(th) * W) % W
        j0 = int(round(rij(HH) + (1 - K) / 2 * nv))
        a = ma[:, i][:, None]
        img[j0:j0 + nv2, col] = img[j0:j0 + nv2, col] * (1 - a) + np.array([240, 240, 236]) * a
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(os.path.join(HIER, 'huid.png'))
print('opdruk', nu, 'x', nv, 'px; huid', W, 'x', HT)
