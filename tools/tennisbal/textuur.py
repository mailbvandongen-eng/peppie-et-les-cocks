# Textuur van de tennisbal (5-12, wachtrij nr. 14): fluogeel vilt met de witte naad, in de indeling van de bouwsteen bal
# (tools/bouwstenen/bal.py: lengte- en breedtegraden). python tools/tennisbal/textuur.py <uit.png>
# De naad is de klassieke tennisbalkromme (twee in elkaar grijpende "halters"): x = a cos t + b cos 3t, y = a sin t - b sin 3t,
# z = 2 sqrt(ab) sin 2t met a + b = 1, op de bol gelegd; ± 3,5 mm breed (op een bal van 6,7 cm). Vilt: fijne ruis en pluisjes, met code.
import sys, numpy as np
from PIL import Image, ImageFilter
UIT = sys.argv[1]; W, H = 512, 256; R_MM = 33.5
rg = np.random.default_rng(14)
u = (np.arange(W) + 0.5) / W; v = 1 - (np.arange(H) + 0.5) / H
ph = 2 * np.pi * (u[None, :] - 0.5); th = np.pi * (v[:, None] - 0.5)
P = np.stack([np.cos(th) * np.cos(ph), np.sin(th) * np.ones_like(ph), -np.cos(th) * np.sin(ph)], -1)   # richting per pixel (spel-assen)
a, b = 0.7, 0.3; t = np.linspace(0, 2 * np.pi, 1440, endpoint=False)
C = np.stack([a * np.cos(t) + b * np.cos(3 * t), 2 * np.sqrt(a * b) * np.sin(2 * t), a * np.sin(t) - b * np.sin(3 * t)], -1)
C /= np.linalg.norm(C, axis=1, keepdims=True)
best = np.full(P.shape[:2], -1.0)
for i in range(0, len(C), 120): best = np.maximum(best, (P @ C[i:i + 120].T).max(-1))
hoek_mm = np.arccos(np.clip(best, -1, 1)) * R_MM                      # afstand tot het midden van de naad, in mm over de bol
naad = np.clip((1.9 - hoek_mm) / 0.5 + 0.5, 0, 1)                      # 1 = wit (± 3,8 mm breed), zachte rand
groef = np.exp(-((hoek_mm - 2.0) / 0.45) ** 2) * 0.35                 # het vilt duikt iets weg langs de naad (donkerder randje)
vilt = np.array([178, 214, 0], float)                                 # fluogeel ("optic yellow"), in sRGB
ruis = rg.normal(0, 1, (H, W)); ruis = np.asarray(Image.fromarray(((ruis * 40) + 128).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.5)), float) / 128 - 1
pluis = (rg.random((H, W)) > 0.985) * rg.uniform(0.05, 0.18, (H, W))
licht = 1 + 0.10 * ruis + pluis - groef
kleur = vilt[None, None] * licht[..., None]
wit = np.array([238, 238, 228], float) * (1 + 0.03 * ruis[..., None])
kleur = kleur * (1 - naad[..., None]) + wit * naad[..., None]
Image.fromarray(kleur.clip(0, 255).astype(np.uint8)).save(UIT); print(UIT, W, "x", H, "naad-pixels %.1f %%" % (100 * (naad > 0.5).mean()))
