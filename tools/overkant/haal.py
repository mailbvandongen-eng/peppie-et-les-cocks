# python3 tools/overkant/haal.py — de echte omgeving rond het domein voor in de verte: hoogtes (IGN RGE ALTI, via het
# altimetrie-rekenwerk van de Géoplateforme) en de luchtfoto (IGN BD ORTHO, WMTS), licentie ouverte Etalab 2.0.
# Uit: data/overkant.json (raster met hoogtes t.o.v. de rivier) en assets/overkant.jpg (luchtfoto over hetzelfde gebied).
import json, math, urllib.request, io, sys
from PIL import Image
LAT0, LON0 = 44.3835, 0.5085; kx = 111320 * math.cos(math.radians(LAT0)); ky = 110950; OX, OY = 160.0, -176.0
naar_lonlat = lambda x, z: ((x + OX) / kx + LON0, LAT0 + (OY - z) / ky)
HALF, STAP = 3000, 60; N = int(2 * HALF / STAP) + 1
pts = [(-HALF + i * STAP, -HALF + j * STAP) for j in range(N) for i in range(N)]
hoog = []
for b in range(0, len(pts), 150):
    stuk = [naar_lonlat(x, z) for x, z in pts[b:b + 150]]
    url = "https://data.geopf.fr/altimetrie/1.0/calcul/alti/rest/elevation.json?resource=ign_rge_alti_wld&zonly=true&lon=" + "|".join(f"{lo:.6f}" for lo, la in stuk) + "&lat=" + "|".join(f"{la:.6f}" for lo, la in stuk)
    for poging in range(4):
        try: hoog += json.loads(urllib.request.urlopen(url, timeout=60).read())["elevations"]; break
        except Exception as e: print("opnieuw", e, file=sys.stderr)
    else: raise SystemExit("hoogtes niet gelukt")
    print(f"\rhoogtes {len(hoog)}/{len(pts)}", end="", file=sys.stderr)
geldig = sorted(h for h in hoog if h > -1000); rivier = geldig[int(len(geldig) * 0.02)]
H = [round((h if h > -1000 else rivier) - rivier, 1) for h in hoog]
json.dump({"half": HALF, "stap": STAP, "n": N, "rivier": rivier, "h": H}, open("data/overkant.json", "w"), separators=(",", ":"))
print(f"\nrivier op {rivier} m, hoogste {max(H)} m boven de rivier", file=sys.stderr)
# de luchtfoto: tegels op zoom 15 over het gebied, aan elkaar, en uitgesneden op precies dit vierkant
Z = 15; n2 = 2 ** Z
tegel = lambda lo, la: ((lo + 180) / 360 * n2, (1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * n2)
(lo0, la0), (lo1, la1) = naar_lonlat(-HALF, -HALF), naar_lonlat(HALF, HALF)   # noordwest en zuidoost
tx0, ty0 = tegel(lo0, la0); tx1, ty1 = tegel(lo1, la1)
X0, Y0, X1, Y1 = int(tx0), int(ty0), int(tx1), int(ty1)
beeld = Image.new("RGB", ((X1 - X0 + 1) * 256, (Y1 - Y0 + 1) * 256))
for ty in range(Y0, Y1 + 1):
    for tx in range(X0, X1 + 1):
        url = f"https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={Z}&TILEROW={ty}&TILECOL={tx}&FORMAT=image/jpeg"
        beeld.paste(Image.open(io.BytesIO(urllib.request.urlopen(url, timeout=60).read())).convert("RGB"), ((tx - X0) * 256, (ty - Y0) * 256))
uit = beeld.crop((round((tx0 - X0) * 256), round((ty0 - Y0) * 256), round((tx1 - X0) * 256), round((ty1 - Y0) * 256))).resize((2048, 2048), Image.LANCZOS)
uit.save("assets/overkant.jpg", quality=82); print("luchtfoto", uit.size, file=sys.stderr)
