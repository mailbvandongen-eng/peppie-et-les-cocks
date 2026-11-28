# python tools/teckel/vacht.py <diffuse.png van het model> <uitmap>
# Maakt vijf vachtkleuren voor de teckel ("Dashshund Dog", spooneystone, Sketchfab CC BY), van zwart naar lichtbruin.
# De originele textuur is zwart met bruine aftekening (tan points); per variant krijgt de vacht een eigen grondkleur en
# aftekening. Ogen, neus, tong en tandvlak blijven zoals ze zijn. De lichtste krijgt beige en grijze vlekken (dapple).
import sys, os
import numpy as np
from PIL import Image, ImageFilter
bron, uit = sys.argv[1], sys.argv[2]; os.makedirs(uit, exist_ok=True)
im = Image.open(bron).convert("RGB"); a = np.asarray(im).astype(np.float32); H, W = a.shape[:2]
lum = a @ np.array([0.299, 0.587, 0.114], np.float32)
# aftekening: hoe "bruin" een pixel is (0 = zwarte vacht, 1 = bruine aftekening)
t = np.clip((lum - 10) / 55, 0, 1)
# fijn detail (haartekening) bewaren als verhouding t.o.v. een vervaagde versie
vaag = np.asarray(Image.fromarray(lum.astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))).astype(np.float32)
detail = np.clip((lum + 6) / (vaag + 6), 0.7, 1.35)[..., None]
# niet aankomen: ogen, neus, tong, tandvlak (posities in deze textuur, 1024 px)
yy, xx = np.mgrid[0:H, 0:W] * (1024 / H)
vast = np.zeros((H, W), bool)
for (cx, cy, r) in [(730, 116, 24), (350, 766, 24), (657, 14, 20), (282, 876, 20), (805, 950, 34)]:
    vast |= (xx - cx) ** 2 + (yy - cy) ** 2 < r ** 2
vast |= (xx < 115) & (yy > 850)
VARIANTEN = [  # naam, vacht, aftekening (sRGB)
    ("1-zwart", None, None),
    ("2-donkerbruin", (52, 33, 22), (140, 92, 55)),
    ("3-bruin", (92, 55, 30), (168, 112, 66)),
    ("4-roodbruin", (138, 78, 38), (196, 134, 80)),
    ("5-lichtbruin", (178, 128, 80), (218, 168, 112)),
]
rng = np.random.default_rng(7)
for naam, vacht, aft in VARIANTEN:
    if vacht is None: out = a.copy()
    else:
        kleur = np.array(vacht, np.float32) * (1 - t[..., None]) + np.array(aft, np.float32) * t[..., None]
        if naam.endswith("lichtbruin"):   # vlekken hier en daar: beige en grijs, zacht begrensd
            # onregelmatige vlekken: groepjes kleine klodders, met ruis aan de rand
            ruis = np.zeros((H, W), np.float32); grijs = np.zeros((H, W), np.float32)
            korrel = np.asarray(Image.fromarray((rng.random((H // 8, W // 8)) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)).astype(np.float32) / 255
            for _ in range(18):
                gx, gy, doel = rng.uniform(0, W), rng.uniform(0, H), (ruis if rng.random() < 0.55 else grijs)
                for _ in range(rng.integers(3, 7)):
                    cx, cy, r = gx + rng.normal(0, 30), gy + rng.normal(0, 30), rng.uniform(8, 22) * W / 1024
                    d = ((xx * H / 1024 - cx) ** 2 + (yy * H / 1024 - cy) ** 2) / r ** 2
                    doel[...] += np.exp(-d * 1.6)
            rand = lambda m: np.clip((m * (0.6 + 0.8 * korrel) - 0.45) * 3, 0, 1)
            ruis = (rand(ruis) * 0.75)[..., None] * (1 - t[..., None] * 0.7); grijs = (rand(grijs) * 0.7)[..., None] * (1 - t[..., None] * 0.7)
            kleur = kleur * (1 - ruis) + np.array((206, 182, 142), np.float32) * ruis
            kleur = kleur * (1 - grijs) + np.array((128, 124, 117), np.float32) * grijs
        out = kleur * detail
        out[vast] = a[vast]
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(os.path.join(uit, f"vacht-{naam}.jpg"), quality=90)
    print("vacht", naam)
