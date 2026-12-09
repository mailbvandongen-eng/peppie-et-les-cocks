# python -I tools/dam/beeld.py <meetmap>  — maakt meetplaatjes in het lokale assenstelsel (u, v, h) van maten.py:
# boven.png (bovenaanzicht, hoogte in kleur, raster 5 m), langs.png (aanzicht langs de as), en dwars_*.png (doorsneden).
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import meet
from PIL import Image, ImageDraw
d = sys.argv[1]; P = meet.laad(d); u, v, h = meet.lokaal(P)
def boven(naam, ur, vr, cel=0.2, hr=(28, 60)):
    W = int((ur[1] - ur[0]) / cel); H = int((vr[1] - vr[0]) / cel)
    i = ((u - ur[0]) / cel).astype(int); j = ((vr[1] - v) / cel).astype(int); ok = (i >= 0) & (i < W) & (j >= 0) & (j < H)
    g = np.full((H, W), np.nan); np.fmax.at(g, (j[ok], i[ok]), h[ok])
    t = np.clip((np.nan_to_num(g, nan=hr[0]) - hr[0]) / (hr[1] - hr[0]), 0, 1)
    import colorsys
    rgb = np.array([colorsys.hsv_to_rgb(0.7 * (1 - a), 0.9, 1) for a in np.linspace(0, 1, 256)])
    im = (rgb[(t * 255).astype(int)] * 255).astype(np.uint8); im[np.isnan(g)] = 0
    img = Image.fromarray(im); dr = ImageDraw.Draw(img)
    for a in range(int(ur[0]) // 5 * 5, int(ur[1]) + 1, 5):
        x = (a - ur[0]) / cel; dr.line([(x, 0), (x, H)], fill=(255, 255, 255) if a % 25 == 0 else (90, 90, 90))
        if a % 25 == 0: dr.text((x + 2, 2), str(a), fill=(255, 255, 255))
    for a in range(int(vr[0]) // 5 * 5, int(vr[1]) + 1, 5):
        y = (vr[1] - a) / cel; dr.line([(0, y), (W, y)], fill=(255, 255, 255) if a % 25 == 0 else (90, 90, 90))
        if a % 25 == 0: dr.text((2, y + 2), str(a), fill=(255, 255, 255))
    img.save(os.path.join(d, naam))
def zij(naam, a, b, m, ar, br, cel=0.1):
    meet.snede_png(u, v, h, m, a, b, os.path.join(d, naam), ar, br, cel)
if __name__ == "__main__":
    boven("boven.png", (-135, 85), (-75, 45), 0.25); boven("centrale.png", (-135, -40), (-50, 30), 0.15, (36, 60)); boven("sluis.png", (40, 140), (-100, 60), 0.2, (28, 50))
    zij("langs_bovenstr.png", u, h, (v > -2) & (v < 12), (-135, 70), (28, 60), 0.1)
    zij("langs_benedenstr.png", u, h, (v < 2) & (v > -45), (-135, 70), (28, 60), 0.1)
