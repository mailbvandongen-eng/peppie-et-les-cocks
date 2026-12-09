# python -I tools/dam/torens.py <meetmap> — legt de punten van de torens over elkaar (t.o.v. elk torenmidden)
# en maakt doorsneden: toren_uh.png (aanzicht van boven-/benedenstrooms), toren_vh.png (zijaanzicht), en
# bovenaanzicht-plakken per hoogte (toren_plak_<h>.png). Raster 1 m (grijs), 5 m (donker).
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import meet
d = sys.argv[1]; P = meet.laad(d); u, v, h = meet.lokaal(P)
T = [-50.0, -25.0, 0.0, 25.0, 50.0]   # torenmiddens (u), steek 25 m
du = np.full_like(u, 99.0)
for t in T:
    m = abs(u - t) < 12.4; du[m] = u[m] - t
sel = (abs(du) < 12) & (abs(v) < 20)
for t in T: print("toren", t, "punten", int(((abs(u - t) < 6) & (abs(v) < 8)).sum()))
meet.snede_png(du, v, h, sel & (abs(v) < 6), du, h, os.path.join(d, "toren_uh.png"), (-12, 12), (28, 60), 0.05)
meet.snede_png(du, v, h, sel & (abs(du) < 3.5), v, h, os.path.join(d, "toren_vh.png"), (-20, 20), (28, 60), 0.05)
for lo, hi in [(41.5, 43.5), (44, 52), (52.5, 56.5), (57, 59)]:
    meet.snede_png(du, v, h, sel & (h > lo) & (h < hi), du, v, os.path.join(d, f"toren_plak_{lo}.png"), (-12, 12), (-20, 20), 0.05)
