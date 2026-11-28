# python tools/halibut/textuur.py <productfoto Angling Direct: dy282-marine_halibut-liquid_attractant-6x300ml_copy.jpg (650 x 650)>
# Maakt het etiket voor tools/halibut/marine-halibut.py uit de productfoto van de Dynamite Baits Marine Halibut Liquid Attractant:
#   etiket.jpg : het hele etiket rondom uitgerold (u = rondom, 0.5 = voorkant; v = onder -> boven), 1024 x 752.
#                Voorkant (± 70 graden) recht uit de foto getrokken (cilinder terug-geprojecteerd, foto is van recht voren);
#                het etiket is mat en op de foto vrijwel gelijkmatig belicht, dus geen belichtingscorrectie nodig.
#                Achterkant (niet op de foto): de grijsbruine kopband en het olijfgroene ruitjespatroon doorgezet,
#                kleuren en ruitmaat per rij gemeten aan de rand van het etiket op de foto. Overgang zacht gemengd.
# Maten op de foto (px): flesas x = 324.5, straal 76, etiket van y = 236 tot y = 586, kopband tot y = 292.
import sys, os
import numpy as np, cv2

HIER = os.path.dirname(os.path.abspath(__file__))
foto = cv2.imdecode(np.fromfile(sys.argv[1], np.uint8), cv2.IMREAD_COLOR).astype(np.float32)
rng = np.random.default_rng(3)

XC, R, Y0, Y1, BAND = 324.5, 76.0, 236.0, 586.0, 292.0
W, H = 1024, 752
u = (np.arange(W) + 0.5) / W; v = (np.arange(H) + 0.5) / H            # v = 0 boven in het beeld (y0), 1 onder
th = (u - 0.5) * 2 * np.pi
mx = np.tile((XC + R * np.sin(th))[None, :], (H, 1)).astype(np.float32)
my = np.tile((Y0 + 1 + v * (Y1 - Y0 - 3))[:, None], (1, W)).astype(np.float32)
voor = cv2.remap(foto, mx, my, cv2.INTER_CUBIC)

# ---------- achterkant: kopband + ruitjes, per foto-rij gemeten ----------
ys = Y0 + v * (Y1 - Y0)
cel = np.array([62, 86, 102], np.float32)                          # BGR, gemeten rechts naast 'LIQUID' (foto x 372-395, y 395-500)
gat = np.array([42, 58, 78], np.float32)                            # donkere voegen tussen de ruitjes
band = np.median(foto[240:288, 330:395].reshape(-1, 3), 0)          # effen grijsbruin, rechts van het logo
PER = 6.3 * W / (2 * np.pi * R)                                     # ruitmaat: 6,3 foto-px -> textuur-px
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
py = yy                                                             # ruitjes in textuur-px
fx = (xx / PER) % 1; fy = (py / PER) % 1
lijn = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy)) * PER   # afstand tot de voeg in px
m = np.clip((lijn - 0.6) / 1.0, 0, 1)[..., None]
ci = (xx // PER).astype(int) * 7919 + (py // PER).astype(int) * 104729
jit = (np.sin(ci * 12.9898) * 43758.5453 % 1)[..., None] * 0.16 + 0.92   # elke ruit iets anders van tint (zoals op de foto)
achter = gat * (1 - m) + cel * jit * m
achter[ys < BAND] = band
achter += rng.standard_normal(achter.shape[:2])[..., None].astype(np.float32) * 3

# ---------- mengen ----------
c = np.cos(th)
w = np.clip((c - np.cos(np.radians(73))) / (np.cos(np.radians(60)) - np.cos(np.radians(73))), 0, 1)[None, :, None]
uit = voor * w + achter * (1 - w)
uit = cv2.addWeighted(uit, 1.5, cv2.GaussianBlur(uit, (0, 0), 1.6), -0.5, 0)   # iets scherper na het opschalen
cv2.imwrite(os.path.join(HIER, 'etiket.jpg'), np.clip(uit, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92])
print('etiket.jpg', W, H)
