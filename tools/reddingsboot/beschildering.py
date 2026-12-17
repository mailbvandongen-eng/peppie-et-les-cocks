# python tools/reddingsboot/beschildering.py <uit.png>
# Tekent de atlas van de reddingsboot (1024 x 1024, wachtrij nr. 28, 6-12), alles met code, naar de foto van de Sillinger 470 PRORAID van
# de sapeurs-pompiers de l'Aisne (fiche van Sillinger, alleen lokaal bekeken). Indeling en maten: maten.py.
#   rijen   0-320  de buis rechts (-x), uitgerold: van achter (links) naar de boeg (rechts), van boven (binnen) via buiten naar onder
#   rijen 320-640  de buis links (+x), gespiegeld: de boeg links, zodat het opschrift aan beide kanten leesbaar is
#   rijen 640-896  zijkant van de motorkap links en rechts (Suzuki), het dashboard van de console, het dek (antislip)
#   rijen 896-1024 vlakken met één kleur (romp RAL 7012, rvs, blauw zwaailicht ...)
# Buis: rood Hypalon, zwarte schuurrand (240 mm) onderaan buiten, zwarte zitbanen bovenop, zwarte handgrepen, zwarte lijflijn met lusjes,
# naden van de compartimenten, wit opschrift "SAPEURS-POMPIERS / DU LOT" voor de console, gele sticker van Sillinger achter.
import sys, os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from maten import *

FONT = 'C:/Windows/Fonts/arialbd.ttf' if os.path.exists('C:/Windows/Fonts/arialbd.ttf') else 'DejaVuSans-Bold.ttf'
PXM = 400                                   # pixels per meter op de uitgerolde buis (daarna verkleind naar 1024 x 320)
WB, HB = int(L_HALF * PXM), int(2 * math.pi * R * PXM)
ROOD, ZWART, NAADKL, WIT, GEEL = (200, 26, 28), (24, 24, 26), (165, 18, 20), (245, 245, 242), (250, 205, 20)
rng = np.random.default_rng(46)

def col(z): return s_van_z(z) / L_HALF * WB
def rij(h): return HB * (1 - ((h - NAAD) % 360.0) / 360.0)
def hm(h): return math.radians(h) * R * PXM      # graden rond de buis -> pixels

def buis(links):
    im = Image.new('RGB', (WB, HB), ROOD); d = ImageDraw.Draw(im)
    # lichte vlekkerigheid van het rubber
    a = np.asarray(im).astype(np.float32); a *= 1 + rng.normal(0, 0.025, (HB, WB, 1)); im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    # naden van de compartimenten en van de kegels (dwars op de buis)
    for z in (-1.92, -1.05, 0.05, 1.05):
        c = col(z); d.line(((c, 0), (c, HB)), fill=NAADKL, width=5)
    # zitbanen bovenop (antislip, zwart) tussen z = -1,20 en 0,55
    x1, x2 = col(-1.20), col(0.55); y1, y2 = rij(140), rij(52)
    d.rectangle((x1, y1, x2, y2), fill=ZWART)
    for k in range(int(x1), int(x2), 14): d.line(((k, y1), (k, y2)), fill=(40, 40, 42), width=2)
    # schuurrand onderaan buiten (240 mm), helemaal rond tot op de boeg
    d.rectangle((0, rij(-32), WB, rij(-88)), fill=ZWART)
    d.line(((0, rij(-60)), (WB, rij(-60))), fill=(40, 40, 42), width=3)
    # lijflijn: lusjes (zwarte plakkers) en een touw dat ertussen hangt
    zs = [-1.65 + 0.55 * k for k in range(6)]
    pts = []
    for za, zb in zip(zs, zs[1:]):
        for k in range(11):
            t = k / 10; pts.append((col(za + (zb - za) * t), rij(40 - 9 * math.sin(math.pi * t))))
    d.line(pts, fill=(15, 15, 15), width=7)
    for z in zs:
        c = col(z); d.rounded_rectangle((c - 22, rij(47), c + 22, rij(31)), radius=6, fill=ZWART)
    # handgrepen buiten (zwart rubber)
    for z in (-0.95, 0.35):
        c1, c2 = col(z - 0.12), col(z + 0.12); d.rounded_rectangle((c1, rij(16), c2, rij(-2)), radius=14, fill=ZWART)
        d.line(((c1 + 12, rij(7)), (c2 - 12, rij(7))), fill=(55, 55, 58), width=4)
    # ventielen bovenop (grijs)
    for z in (-1.50, -0.30, 0.85):
        c = col(z); d.ellipse((c - 11, rij(150) - 11, c + 11, rij(150) + 11), fill=(70, 70, 72))
    # links: spiegelen zodat de boeg links staat; daarna de opschriften (nooit gespiegeld)
    if links: im = im.transpose(Image.FLIP_LEFT_RIGHT); d = ImageDraw.Draw(im)
    def c_(z): return WB - col(z) if links else col(z)
    def tekst(s, z, h, hoog, kleur, vak=None):
        f = ImageFont.truetype(FONT, max(8, round(hm(hoog / R / math.pi * 180) / 0.72)))
        bb = f.getbbox(s); w, hh = bb[2] - bb[0], bb[3] - bb[1]; cx, cy = c_(z), rij(h)
        if vak: d.rounded_rectangle((cx - w / 2 - vak, cy - hh / 2 - vak, cx + w / 2 + vak, cy + hh / 2 + vak), radius=8, fill=GEEL)
        d.text((cx - w / 2 - bb[0], cy - hh / 2 - bb[1]), s, font=f, fill=kleur)
    tekst('SAPEURS-POMPIERS', 0.86, 11, 0.075, WIT)
    tekst('DU LOT', 0.86, -10, 0.075, WIT)
    tekst('SILLINGER', -1.45, -13, 0.05, (15, 15, 15), vak=14)
    return im.resize((ATLAS, STROOK_H), Image.LANCZOS)

def motorzij(links):
    """256 x 256: z van MOTOR_Z, y van MOTOR_Y; rechts (-x): boeg rechts, links: boeg links."""
    K = 4; S = 256 * K; im = Image.new('RGB', (S, S), VLAK_KLEUR['motor']); d = ImageDraw.Draw(im)
    def px(z, y):
        f = (z - MOTOR_Z[0]) / (MOTOR_Z[1] - MOTOR_Z[0]); f = 1 - f if links else f
        g = (y - MOTOR_Y[0]) / (MOTOR_Y[1] - MOTOR_Y[0]); return (f * S, (1 - g) * S)
    ppm = S / (MOTOR_Z[1] - MOTOR_Z[0])
    a, b = px(-2.40, 0.415), px(-1.60, 0.400); d.rectangle((min(a[0], b[0]), a[1], max(a[0], b[0]), b[1]), fill=(110, 112, 116))   # naad kap/onderkap
    a, b = px(-2.40, 0.76), px(-1.60, 0.755); d.rectangle((min(a[0], b[0]), a[1], max(a[0], b[0]), b[1]), fill=(60, 62, 66))
    def tekst(s, z, y, hoog, kleur):
        f = ImageFont.truetype(FONT, max(8, round(hoog * ppm / 0.72))); bb = f.getbbox(s); w, hh = bb[2] - bb[0], bb[3] - bb[1]; c = px(z, y)
        d.text((c[0] - w / 2 - bb[0], c[1] - hh / 2 - bb[1]), s, font=f, fill=kleur)
    tekst('SUZUKI', -1.98, 0.60, 0.055, (240, 240, 240))
    tekst('50', -2.16, 0.69, 0.04, (240, 240, 240))
    tekst('FOUR STROKE', -1.98, 0.53, 0.016, (170, 170, 175))
    return im.resize((256, 256), Image.LANCZOS)

def dashboard():
    K = 4; S = 256 * K; im = Image.new('RGB', (S, S), VLAK_KLEUR['console']); d = ImageDraw.Draw(im)
    def px(a, b): return (a * S, (1 - b) * S)
    a, b = px(0.58, 0.92), px(0.95, 0.40); d.rounded_rectangle((a[0], a[1], b[0], b[1]), radius=20, fill=(12, 12, 14))      # kaartplotter
    a, b = px(0.61, 0.88), px(0.92, 0.46); d.rectangle((a[0], a[1], b[0], b[1]), fill=(18, 52, 78))
    for k in range(5):
        y = 0.52 + 0.07 * k; p, q = px(0.62, y), px(0.91, y + 0.03); d.line((p, q), fill=(120, 180, 210), width=4)
    for k in range(6):
        a, b = px(0.07 + 0.055 * k, 0.32), px(0.105 + 0.055 * k, 0.18); d.rounded_rectangle((a[0], a[1], b[0], b[1]), radius=6, fill=(25, 25, 27))
        c = px(0.087 + 0.055 * k, 0.28); d.ellipse((c[0] - 6, c[1] - 6, c[0] + 6, c[1] + 6), fill=(60, 200, 90) if k < 3 else (210, 60, 40))
    c = px(0.22, 0.70); d.ellipse((c[0] - 70, c[1] - 70, c[0] + 70, c[1] + 70), fill=(14, 14, 16)); d.ellipse((c[0] - 52, c[1] - 52, c[0] + 52, c[1] + 52), fill=(225, 225, 215))   # kompas
    d.line((c, (c[0], c[1] - 46)), fill=(200, 30, 30), width=8)
    return im.resize((256, 256), Image.LANCZOS)

def dek():
    S = 512; a = np.zeros((S, S, 3), np.float32); a[:] = VLAK_KLEUR['dek']
    a *= 1 + rng.normal(0, 0.05, (S, S, 1))
    yy, xx = np.mgrid[0:S, 0:S]; ruit = ((xx + yy) % 12 < 2) | ((xx - yy) % 12 < 2); a[ruit] *= 0.86
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); return im.resize((256, 256), Image.LANCZOS)

def main(uit):
    atlas = Image.new('RGB', (ATLAS, ATLAS), (128, 128, 128))
    atlas.paste(buis(False), (0, 0)); atlas.paste(buis(True), (0, STROOK_H))
    atlas.paste(motorzij(True), (0, 640)); atlas.paste(motorzij(False), (256, 640)); atlas.paste(dashboard(), (512, 640)); atlas.paste(dek(), (768, 640))
    d = ImageDraw.Draw(atlas)
    for naam in VLAKKEN:
        x1, y1, x2, y2 = vlak_px(naam); d.rectangle((x1, y1, x2 - 1, y2 - 1), fill=VLAK_KLEUR[naam])
    atlas.save(uit); print('atlas', uit)

if __name__ == '__main__': main(sys.argv[1])
