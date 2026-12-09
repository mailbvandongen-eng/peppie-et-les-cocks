# python -I tools/uexpress/ortho_spel.py <meetmap> [x0 x1 z0 z1 cel]   (na: python -I tools/dam/haal_ortho.py <meetmap> 44.40140 0.49965)
# Zet de IGN-luchtfoto ortho19.jpg (BD ORTHO, Etalab 2.0) om naar spelcoördinaten: noorden boven, 1 pixel = cel m, pixel (i, j) = spel
# (x0 + i·cel, z0 + j·cel). Met een raster van 5 m (dun) en elke 10 m een getal, om maten af te lezen. Schrijft ortho_spel.png en ortho_raster.png.
# Met MODEL=1: in model-assen van maten.py (X naar links, Z naar boven = voorkant/NNW op, x0..x1 = X, z0..z1 = Z), en de BD TOPO-omtrek
# en de delen uit maten.py erop getekend: ortho_model.png / ortho_model_raster.png.
import sys, os, math, numpy as np
from PIL import Image, ImageDraw
d = sys.argv[1]; x0, x1, z0, z1, C = (map(float, sys.argv[2:7]) if len(sys.argv) > 6 else (-960.0, -780.0, -2240.0, -2110.0, 0.2))
LAT0, LON0 = 44.3835, 0.5085; KX = 111320 * math.cos(math.radians(LAT0)); KY = 110950.0; OX, OY = 160.0, -176.0
mlat, mlon, _ = map(float, open(os.path.join(d, 'ortho19.txt')).read().split()); Z = 19; n = 2 ** Z
img = np.asarray(Image.open(os.path.join(d, 'ortho19.jpg')).convert('RGB'))
xs = np.arange(x0, x1, C); zs = np.arange(z0, z1, C); X, ZZ = np.meshgrid(xs, zs)
MODEL = os.environ.get('MODEL') == '1'
if MODEL:
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import maten as MT
    ZZ = ZZ[::-1]; X = X[:, ::-1]; X, ZZ = MT.naar_spel(X, ZZ)
lon = (X + OX) / KX + LON0; lat = LAT0 + (OY - ZZ) / KY
tile = lambda lo, la: ((lo + 180) / 360 * n, (1 - np.arcsinh(np.tan(np.radians(la))) / math.pi) / 2 * n)
cx, cy = tile(mlon, mlat); tx, ty = tile(lon, lat); px = img.shape[1] / 2 + (tx - cx) * 256; py = img.shape[0] / 2 + (ty - cy) * 256
ok = (px >= 0) & (px < img.shape[1] - 1) & (py >= 0) & (py < img.shape[0] - 1)
out = np.zeros(X.shape + (3,), np.uint8); out[ok] = img[py[ok].astype(int), px[ok].astype(int)]
naam = 'ortho_model' if MODEL else 'ortho_spel'
im = Image.fromarray(out); im.save(os.path.join(d, naam + '.png'))
dr = ImageDraw.Draw(im)
if MODEL:
    P = lambda X_, Z_: ((x1 - X_) / C, (z1 - Z_) / C)   # X loopt naar links: zo staat het beeld niet gespiegeld (+X = WZW)
    dr.line([P(*q) for q in MT.OMTREK + MT.OMTREK[:1]], fill=(255, 0, 0), width=1)
    for d_ in (MT.LUIFEL_OOST, MT.KOELGROEP, MT.WAGENHOK, MT.PARKEER):
        a_, b_ = P(max(d_['x']), max(d_['z'])), P(min(d_['x']), min(d_['z'])); dr.rectangle([a_, b_], outline=(255, 0, 255))
    for zr, s_, xa, xb in MT.RIJEN: dr.line([P(xa, zr), P(xb, zr)], fill=(255, 128, 0)); dr.line([P(xa, zr + s_ * 5), P(xb, zr + s_ * 5)], fill=(255, 128, 0))
    for mx, mz in MT.MASTEN: dr.ellipse([P(mx + .5, mz + .5), P(mx - .5, mz - .5)], outline=(0, 255, 0))
for v in np.arange(math.ceil(x0 / 5) * 5, x1, 5):
    i = ((x1 - v) if MODEL else (v - x0)) / C
    dr.line((i, 0, i, im.height), fill=(255, 255, 0) if v % 10 == 0 else (120, 120, 0), width=1)
    if v % 10 == 0: dr.text((i + 2, 2), str(int(v)), fill=(255, 255, 0))
for v in np.arange(math.ceil(z0 / 5) * 5, z1, 5):
    j = ((z1 - v) if MODEL else (v - z0)) / C; dr.line((0, j, im.width, j), fill=(0, 255, 255) if v % 10 == 0 else (0, 120, 120), width=1)
    if v % 10 == 0: dr.text((2, j + 2), str(int(v)), fill=(0, 255, 255))
im.save(os.path.join(d, naam + '_raster.png')); print('ortho_spel', im.size, 'x', x0, x1, 'z', z0, z1, 'cel', C, file=sys.stderr)
