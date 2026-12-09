# python -I tools/dam/haal_lidar.py <uitmap>
# Leest alleen het stukje LiDAR HD-puntenwolk (IGN, Etalab 2.0) rond de Barrage du Temple uit de COPC-dalle,
# met HTTP-range (laspy CopcReader), zonder de hele dalle (114 MB) binnen te halen. Schrijft dam_pts.npz:
# x, y (Lambert 93), z (IGN69), klasse, rgb. Dalle 0500_6370 (vlucht 10-08-2021, Leica CityMapper-2).
# Vereist: pip install "laspy[lazrs]" requests numpy
# Ander kader (9-12, voor de brug, tools/brug/): python -I tools/dam/haal_lidar.py <uitmap> X0 X1 Y0 Y1 <naam>  -> <naam>_pts.npz
# Andere dalle (9-12, U Express, tools/uexpress/): als 8e argument de dalle, bv. 0500_6371 (zelfde levering, km-vak X 500-501, Y 6370-6371)
import sys, os, numpy as np, laspy
URL = "https://data.geopf.fr/telechargement/download/LiDARHD-NUALID/NUALHD_1-0__LAZ_LAMB93_HO_2025-02-20/LHD_FXX_0500_6370_PTS_LAMB93_IGN69.copc.laz"
# kader rond stuw, centrale en sluis (Lambert 93); de dalle begint op Y = 6369000
X0, X1, Y0, Y1 = 500630.0, 500900.0, 6369000.0, 6369170.0
uit = sys.argv[1] if len(sys.argv) > 1 else "."
NAAM = "dam"
if len(sys.argv) > 6: X0, X1, Y0, Y1 = map(float, sys.argv[2:6]); NAAM = sys.argv[6]
if len(sys.argv) > 7: URL = URL.replace("0500_6370", sys.argv[7])
with laspy.CopcReader.open(URL) as r:
    print("punten in dalle", r.header.point_count, file=sys.stderr)
    b = laspy.copc.Bounds(mins=np.array([X0, Y0]), maxs=np.array([X1, Y1]))
    p = r.query(bounds=b)
x, y, z = np.asarray(p.x), np.asarray(p.y), np.asarray(p.z)
kl = np.asarray(p.classification)
rgb = np.stack([np.asarray(p.red), np.asarray(p.green), np.asarray(p.blue)], 1) if "red" in p.point_format.dimension_names else np.zeros((len(x), 3), np.uint16)
np.savez_compressed(os.path.join(uit, f"{NAAM}_pts.npz"), x=x, y=y, z=z, k=kl, rgb=(rgb >> 8).astype(np.uint8))
print(len(x), "punten bewaard; klassen", dict(zip(*np.unique(kl, return_counts=True))), file=sys.stderr)
