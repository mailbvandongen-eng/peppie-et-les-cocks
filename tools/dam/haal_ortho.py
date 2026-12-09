# python -I tools/dam/haal_ortho.py <uitmap>   (zoom 20 geeft hier 404: 19 is het scherpst)
# Haalt de IGN BD ORTHO-luchtfoto (WMTS, Etalab 2.0) rond de stuw: 5×5 tegels (zoom 19, 0,213 m/px),
# middentegel op 44.39204 N / 0.49827 O, en zet hem om naar het lokale assenstelsel van maten.py (ortho_lokaal.png,
# u van -135 tot 145 m naar rechts, v van +60 (boven, bovenstrooms) tot -100 m, 0,2 m per pixel).
import sys, os, io, math, time, urllib.request, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import maten as M
uit = sys.argv[1]; Z = 19; n = 2 ** Z
LAT, LON = 44.39204, 0.49827
# 9-12 (brug, tools/brug/): python -I tools/dam/haal_ortho.py <uitmap> <lat> <lon>  -> alleen het mozaïek ortho19.jpg rond dat punt
# (noorden boven) en ortho19.txt met de lat/lon van het midden van het mozaïek; geen omzetting naar de dam-assen.
ANDER = len(sys.argv) > 3
if ANDER: LAT, LON = float(sys.argv[2]), float(sys.argv[3])
tx = (LON + 180) / 360 * n; ty = (1 - math.asinh(math.tan(math.radians(LAT))) / math.pi) / 2 * n
NX, NY = 5, 5
X0, Y0 = int(tx) - NX // 2, int(ty) - NY // 2
pad = os.path.join(uit, f"ortho{Z}.jpg")
if not os.path.exists(pad):
    beeld = Image.new("RGB", (NX * 256, NY * 256))
    for j in range(NY):
        for i in range(NX):
            url = f"https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={Z}&TILEROW={Y0 + j}&TILECOL={X0 + i}&FORMAT=image/jpeg"
            req = urllib.request.Request(url, headers={"User-Agent": "kaart-viewer/1.0"})
            beeld.paste(Image.open(io.BytesIO(urllib.request.urlopen(req, timeout=60).read())).convert("RGB"), (i * 256, j * 256))
            time.sleep(0.3)
    beeld.save(pad, quality=92)
if ANDER:
    mlon = (X0 + NX / 2) / n * 360 - 180; mlat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (Y0 + NY / 2) / n))))
    open(os.path.join(uit, f'ortho{Z}.txt'), 'w').write(f'{mlat:.7f} {mlon:.7f} {156543.034 * math.cos(math.radians(mlat)) / n:.5f}' + chr(10)); sys.exit(0)
img = np.asarray(Image.open(pad).convert("RGB"))
LAT0, LON0 = 44.3835, 0.5085; kx = 111320 * math.cos(math.radians(LAT0)); ky = 110950; OX, OY = 160.0, -176.0
C = 0.2; us = np.arange(-135, 145, C); vs = np.arange(60, -100, -C); U, V = np.meshgrid(us, vs)
a = math.radians(M.AS_DRAAIING_SPEL); x0, z0 = M.OORSPRONG_SPEL
x = x0 + U * math.cos(a) + V * math.sin(a); z = z0 - U * math.sin(a) + V * math.cos(a)
lon = (x + OX) / kx + LON0; lat = LAT0 + (OY - z) / ky
px = ((lon + 180) / 360 * n - X0) * 256; py = ((1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n - Y0) * 256
ok = (px >= 0) & (px < img.shape[1] - 1) & (py >= 0) & (py < img.shape[0] - 1)
out = np.zeros(U.shape + (3,), np.uint8); out[ok] = img[py[ok].astype(int), px[ok].astype(int)]
Image.fromarray(out).save(os.path.join(uit, "ortho_lokaal.png")); print("ortho_lokaal.png", out.shape, file=sys.stderr)
