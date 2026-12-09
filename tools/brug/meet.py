# python -I tools/brug/meet.py <meetmap>   (na: python -I tools/dam/haal_lidar.py <meetmap> 500330 500570 6369300 6369700 brug)
# Meet de brug in de LiDAR-puntenwolk na in de model-assen van maten.py en drukt de getallen af waar maten.py op steunt:
# brugas (hoofdas van het wegdek), wegprofiel, boogtop (parabool), dwarsbalken van het windverband, lantaarnkoppen, water.
# Schrijft ook lok.npz (X, Z, h, klasse) en zij.png / boven.png (meetplaatjes, tools/dam/meet.py snede_png).
import sys, os, math, numpy as np, pyproj
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER); sys.path.insert(1, os.path.join(HIER, '..', 'dam'))
import maten as M
import importlib.util as _iu     # tools/dam/meet.py (snede_png) onder een eigen naam; maten.py van de brug staat eerst op het pad
_sp = _iu.spec_from_file_location('dammeet', os.path.join(HIER, '..', 'dam', 'meet.py')); dammeet = _iu.module_from_spec(_sp); _sp.loader.exec_module(dammeet)
d = sys.argv[1]; p = np.load(os.path.join(d, 'brug_pts.npz'))
lon, lat = pyproj.Transformer.from_crs(2154, 4326, always_xy=True).transform(p['x'], p['y'])
x = (np.asarray(lon) - M.LON0) * M.KX - M.OX; z = M.OY - (np.asarray(lat) - M.LAT0) * M.KY; h = p['z']; k = p['k']
# brugas: hoofdas van de wegdekpunten
m = k == 17; c = np.array([x[m].mean(), z[m].mean()]); _, _, vt = np.linalg.svd(np.c_[x[m], z[m]] - c, full_matrices=False)
dv = vt[0] * np.sign(-vt[0][1]); print('as (spel x, z)', dv.round(5), 'koers', round(math.degrees(math.atan2(dv[0], -dv[1])), 2), '° (maten:', round(M.AS_KOERS_NOORD, 2), ')')
ex, ez = M.AS_RICHTING_SPEL; nx, nz = -ez, ex
X = (x - M.OORSPRONG_SPEL[0]) * ex + (z - M.OORSPRONG_SPEL[1]) * ez; Z = (x - M.OORSPRONG_SPEL[0]) * nx + (z - M.OORSPRONG_SPEL[1]) * nz
np.savez_compressed(os.path.join(d, 'lok.npz'), X=X, Z=Z, h=h, k=k)
print('wegdek X', np.percentile(X[m], [0.2, 99.8]).round(1), 'Z', np.percentile(Z[m], [1, 99]).round(2))
cw = np.polyfit(X[m], h[m], 2); print('weg: top', round(np.polyval(cw, -cw[1] / 2 / cw[0]), 2), 'op X', round(-cw[1] / 2 / cw[0], 2), 'bol', round(-cw[0], 6))
b = (abs(abs(Z) - M.RANDLIGGER_Z) < 1) & (h > 43.5) & np.isin(k, (1, 6, 64)) & (X > -52) & (X < 56)
S = np.arange(-52, 56, 2.0); H = [h[b & (X >= s) & (X < s + 2)].max() for s in S]; cb = np.polyfit(S + 1, H, 2)
print('boog: top', round(np.polyval(cb, -cb[1] / 2 / cb[0]), 2), 'op X', round(-cb[1] / 2 / cb[0], 2), 'k', round(-cb[0], 5), '; Z bogen', np.median(Z[b & (Z < 0)]).round(2), np.median(Z[b & (Z > 0)]).round(2))
st = (abs(Z) < 0.6) & (h > M.boog_top(X) - 2) & (h < M.boog_top(X) + 0.3) & (abs(X) < 52)
hist, e = np.histogram(X[st], bins=np.arange(-56, 56, 1.0)); print('dwarsbalken (X met punten):', [int(a) for a, n in zip(e, hist) if n > 5])
dh = h - M.weg(X); la = (dh > 4) & (dh < 6) & (abs(abs(Z) - 4) < 0.8) & (h < M.boog_top(X) - 1.6) & (k != 17)
hist, e = np.histogram(X[la], bins=np.arange(-90, 90, 2.0)); print('lantaarnkoppen (X):', [int(a) for a, n in zip(e, hist) if n > 6])
w = k == 9; print('water LiDAR', np.percentile(h[w], [5, 50, 95]).round(2) if w.any() else '-')
dammeet.snede_png(X, Z, h, (abs(Z) < 7) & (abs(X) < 100), X, h, os.path.join(d, 'zij.png'), (-100, 90), (26, 62), 0.1)
dammeet.snede_png(X, Z, h, (abs(Z) < 30) & (abs(X) < 100) & (h > 40), X, Z, os.path.join(d, 'boven.png'), (-100, 90), (-30, 30), 0.1)
