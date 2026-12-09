# python -I tools/brug/terrein.py <meetmap>   (na meet.py)
# Alleen voor de controlebeelden (kijk.cjs), niet voor het spel: het maaiveld rond de brug als raster van 2 m in spelcoördinaten
# (laagste grond- of waterpunt per cel uit de LiDAR, klasse 2 en 9), kleine gaten (onder bomen) gevuld vanuit de buren, de rest (rivier) op 28 m.
# Schrijft terrein.json {x0, z0, cel, nx, nz, h: [...]} met h in m boven Y0_NGF (model-y van de brug).
import sys, os, json, numpy as np, pyproj
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER); import maten as M
d = sys.argv[1]; p = np.load(os.path.join(d, 'brug_pts.npz')); g = np.isin(p['k'], (2, 9))
lon, lat = pyproj.Transformer.from_crs(2154, 4326, always_xy=True).transform(p['x'][g], p['y'][g])
x = (np.asarray(lon) - M.LON0) * M.KX - M.OX; z = M.OY - (np.asarray(lat) - M.LAT0) * M.KY; h = p['z'][g]
C = 2.0; x0, z0 = np.floor(x.min()), np.floor(z.min()); nx, nz = int((x.max() - x0) / C) + 1, int((z.max() - z0) / C) + 1
r = np.full((nz, nx), np.inf); np.minimum.at(r, (((z - z0) / C).astype(int), ((x - x0) / C).astype(int)), h)
for _ in range(6):                     # gaten (onder bomen en huizen) vullen met het gemiddelde van de buren, hooguit 12 m ver
    ok = np.isfinite(r); v = np.where(ok, r, 0.0); som = np.zeros_like(v); n = np.zeros_like(v)
    for dj, di in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
        som += np.roll(np.roll(v, dj, 0), di, 1); n += np.roll(np.roll(ok, dj, 0), di, 1)
    r = np.where(ok | (n < 3), r, som / np.maximum(n, 1))
r[np.isinf(r)] = 28.0                  # wat dan nog leeg is: de rivier (water geeft weinig LiDAR-punten)
json.dump(dict(x0=float(x0), z0=float(z0), cel=C, nx=nx, nz=nz, h=[round(float(v - M.Y0_NGF), 2) for v in r.ravel()]), open(os.path.join(d, 'terrein.json'), 'w'))
print('terrein', nx, 'x', nz, 'cellen', file=sys.stderr)
