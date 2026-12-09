# python -I tools/dam/raster.py <meetmap>
# Zet de LiDAR-punten (dam_pts.npz uit haal_lidar.py) om naar spelcoördinaten (x oost, z zuid, zoals tools/bouw.py)
# en maakt bovenaanzichten: hoogste punt per cel (dsm.npy, dsm.png) en laagste grondpunt (grond.npy). Cel 0,25 m.
import sys, os, math, numpy as np, pyproj
from PIL import Image
LAT0, LON0 = 44.3835, 0.5085; kx = 111320 * math.cos(math.radians(LAT0)); ky = 110950; OX, OY = 160.0, -176.0
def spel(lon, lat): return (lon - LON0) * kx - OX, OY - (lat - LAT0) * ky
d = sys.argv[1]; p = np.load(os.path.join(d, "dam_pts.npz"))
lon, lat = pyproj.Transformer.from_crs(2154, 4326, always_xy=True).transform(p["x"], p["y"])
x, z = spel(np.asarray(lon), np.asarray(lat)); h = p["z"]; k = p["k"]
np.savez_compressed(os.path.join(d, "spel_pts.npz"), x=x, z=z, h=h, k=k)
C = 0.25; x0, z0 = math.floor(x.min()), math.floor(z.min())
W, H = int((x.max() - x0) / C) + 1, int((z.max() - z0) / C) + 1
i, j = ((x - x0) / C).astype(int), ((z - z0) / C).astype(int)
dsm = np.full((H, W), np.nan); np.fmax.at(dsm, (j, i), h)
np.save(os.path.join(d, "dsm.npy"), dsm); open(os.path.join(d, "dsm.txt"), "w").write(f"{x0} {z0} {C}\n")
lo, hi = 28.0, 62.0; v = np.clip((np.nan_to_num(dsm, nan=lo) - lo) / (hi - lo), 0, 1)
# kleurband: blauw (laag) → geel → rood (hoog), lege cellen zwart
r = np.clip(2 * v, 0, 1); g = np.clip(2 - 2 * v, 0, 1) * np.clip(2 * v + .3, 0, 1); b = np.clip(1 - 2 * v, 0, 1)
img = (np.stack([r, g, b], 2) * 255).astype(np.uint8); img[np.isnan(dsm)] = 0
Image.fromarray(img).save(os.path.join(d, "dsm.png"))
print("raster", W, H, "oorsprong", x0, z0, "x", x.min(), x.max(), "z", z.min(), z.max(), file=sys.stderr)
