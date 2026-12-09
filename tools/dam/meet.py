# Meetgereedschap op de LiDAR-punten in spelcoördinaten (spel_pts.npz uit raster.py).
# Gebruik: import meet; P = meet.laad(map) ; meet.lokaal(P) geeft u (langs de stuwas, + = oost), v (+ = bovenstrooms),
# h (m NGF/IGN69) t.o.v. de stuwas uit maten.py.
import os, sys, math, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import maten as M
def laad(d):
    p = np.load(os.path.join(d, "spel_pts.npz")); return {k: p[k] for k in p.files}
def lokaal(P, x0=None, z0=None, hoek=None):
    """u langs de as (oost), v loodrecht (bovenstrooms = zuidkant), in m vanaf de oorsprong."""
    x0 = M.OORSPRONG_SPEL[0] if x0 is None else x0; z0 = M.OORSPRONG_SPEL[1] if z0 is None else z0
    a = math.radians(M.AS_DRAAIING_SPEL if hoek is None else hoek)
    ex, ez = math.cos(a), -math.sin(a); vx, vz = math.sin(a), math.cos(a)
    dx, dz = P["x"] - x0, P["z"] - z0
    return dx * ex + dz * ez, dx * vx + dz * vz, P["h"]
def kader(u, v, h, m):
    return dict(n=int(m.sum()), u=(u[m].min(), u[m].max()), v=(v[m].min(), v[m].max()), h=(h[m].min(), np.median(h[m]), h[m].max()))
def snede_png(u, v, h, m, as1, as2, pad, rng1, rng2, cel=0.1):
    """Zijaanzicht/doorsnede als plaatje: punten in m geprojecteerd op (as1, as2)."""
    from PIL import Image
    a, b = as1[m], as2[m]; W = int((rng1[1] - rng1[0]) / cel) + 1; H = int((rng2[1] - rng2[0]) / cel) + 1
    img = np.full((H, W), 255, np.uint8)
    i = ((a - rng1[0]) / cel).astype(int); j = (H - 1 - (b - rng2[0]) / cel).astype(int)
    ok = (i >= 0) & (i < W) & (j >= 0) & (j < H); img[j[ok], i[ok]] = 0
    for g in range(int(math.ceil(rng2[0])), int(rng2[1]) + 1):   # rasterlijnen per meter, dikker per 5 m
        jj = int(H - 1 - (g - rng2[0]) / cel)
        if 0 <= jj < H: img[jj, ::(2 if g % 5 else 1)] = np.minimum(img[jj, ::(2 if g % 5 else 1)], 200 if g % 5 else 120)
    for g in range(int(math.ceil(rng1[0])), int(rng1[1]) + 1):
        ii = int((g - rng1[0]) / cel)
        if 0 <= ii < W: img[::(2 if g % 5 else 1), ii] = np.minimum(img[::(2 if g % 5 else 1), ii], 200 if g % 5 else 120)
    Image.fromarray(img).save(pad)
