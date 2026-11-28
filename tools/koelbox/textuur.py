# python tools/koelbox/textuur.py
# Maakt de texturen voor de Bosch KGV33VWEA (Serie 4 koel-vriescombinatie) in tools/koelbox/:
#   atlas.png - 1024 x 1024: bedieningsstrip (naar productfoto Coolblue 1529770: °C-knop, super, lampjes 2-3-4-6-8, aan/uit),
#               BOSCH-logo (wit vlak, grijze letters, zoals op de deur), condensor-rooster voor de achterkant (foto 1529775),
#               etiketten voor de inhoud (melkpak, diepvriesdoos, zak boilies)
#   rijp.jpg  - rijp/ijs voor de vrieskast (naadloos)
# Alles getekend (geen foto's geplakt): de foto's van Coolblue hebben een watermerk.
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HIER = os.path.dirname(os.path.abspath(__file__))
FONTS = 'C:/Windows/Fonts/'
rng = np.random.default_rng(7)
WIT = (236, 236, 235)                         # = deurkleur in het model (sRGB)
def F(naam, px): return ImageFont.truetype(FONTS + naam, px)

at = Image.new('RGB', (1024, 1024), WIT)
g = ImageDraw.Draw(at)

# ---------- 1. bedieningsstrip: vak (0,0)-(1024,80), echte maat 33 x 2,6 cm ----------
g.rectangle((0, 0, 1023, 79), fill=(232, 232, 231))
g.rounded_rectangle((6, 8, 1017, 71), 6, fill=(92, 93, 95))
fs = F('segoeuil.ttf', 30)
g.text((36, 40), '°C', font=fs, fill=(205, 205, 205), anchor='mm')
def knop(x0, x1):
    g.rounded_rectangle((x0, 18, x1, 62), 5, fill=(70, 70, 72)); g.rounded_rectangle((x0 + 3, 20, x1 - 2, 59), 4, fill=(176, 177, 178))
    g.line((x0 + 5, 22, x1 - 5, 22), fill=(205, 205, 205), width=2)
knop(62, 132)
g.text((180, 28), 'super', font=F('segoeuil.ttf', 22), fill=(200, 200, 200), anchor='mm')
g.rectangle((168, 45, 192, 55), fill=(30, 30, 30))
g.line((222, 10, 222, 70), fill=(215, 215, 215), width=2)
for k, t in enumerate(['2', '3', '4', '6', '8']):
    x = 250 + k * 34
    g.text((x, 28), t, font=F('segoeuil.ttf', 22), fill=(205, 205, 205), anchor='mm')
    g.rectangle((x - 12, 45, x + 12, 55), fill=(250, 175, 40) if t == '4' else (30, 30, 30))
g.line((420, 10, 420, 70), fill=(215, 215, 215), width=2)
knop(900, 970)
g.ellipse((982, 28, 1004, 52), outline=(205, 205, 205), width=2); g.line((993, 32, 993, 48), fill=(205, 205, 205), width=2)

# ---------- 2. BOSCH-logo: vak (0,90)-(512,170), echte maat 10 x 1,6 cm ----------
GR = (150, 152, 155)
cx, cy, r = 40, 130, 26
g.ellipse((cx - r, cy - r, cx + r, cy + r), outline=GR, width=5)
g.arc((cx - 15, cy - 20, cx + 15, cy + 20), 0, 360, fill=GR, width=4)    # het anker: ellips met dwarsstreep
g.line((cx - 22, cy, cx + 22, cy), fill=GR, width=4)
g.text((80, 131), 'BOSCH', font=F('arialbd.ttf', 54), fill=GR, anchor='lm')

# ---------- 3. condensor achterop: vak (512,90)-(1024,602) ----------
g.rectangle((512, 90, 1023, 601), fill=(26, 26, 27))
for k in range(14):                                       # slangen: horizontale buis met bochten
    y = 105 + k * 35
    g.line((540, y, 996, y), fill=(70, 70, 72), width=9)
    g.line((540, y + 1, 996, y + 1), fill=(110, 110, 112), width=2)
for k in range(13):
    x = 524 + k * 38
    g.line((x, 92, x, 600), fill=(55, 55, 57), width=3)     # verticale draden
# ---------- 4. etiketten ----------
# melkpak (vak 0,180 - 256,600): voor-zij-achter-zij naast elkaar (elk 64 breed)
for k in range(4):
    x0 = k * 64
    g.rectangle((x0, 180, x0 + 63, 600), fill=(250, 250, 248))
    g.rectangle((x0, 300, x0 + 63, 470), fill=(30, 110, 200) if k % 2 == 0 else (200, 30, 40))
    g.text((x0 + 32, 385), 'MELK' if k % 2 == 0 else '1 L', font=F('ariblk.ttf', 16), fill=(255, 255, 255), anchor='mm')
    g.ellipse((x0 + 14, 480, x0 + 50, 540), fill=(120, 190, 70))
# diepvriesdoos (vak 256,180 - 512,420)
g.rectangle((256, 180, 511, 419), fill=(24, 74, 150))
g.rectangle((270, 200, 400, 400), fill=(236, 205, 140))
for k in range(5): g.rectangle((280 + k * 24, 230 + (k % 2) * 20, 292 + k * 24, 380), fill=(214, 160, 60))
g.text((455, 260), 'FRITES', font=F('segoeuib.ttf', 26), fill=(255, 255, 255), anchor='mm')
g.text((455, 320), '1 kg', font=F('segoeuib.ttf', 24), fill=(255, 220, 60), anchor='mm')
# zak boilies (vak 256,420 - 512,600)
g.rectangle((256, 420, 511, 599), fill=(32, 36, 32))
for k in range(40):
    x, y = rng.uniform(266, 500), rng.uniform(430, 590); rr = rng.uniform(8, 10)
    c = (int(205 + rng.uniform(-20, 30)), int(115 + rng.uniform(-20, 30)), int(45 + rng.uniform(-10, 20)))
    g.ellipse((x - rr, y - rr, x + rr, y + rr), fill=c)
g.rectangle((290, 470, 478, 548), fill=(245, 240, 225))
g.text((384, 495), 'BOILIES', font=F('ariblk.ttf', 32), fill=(170, 40, 20), anchor='mm')
g.text((384, 530), 'scopex 20 mm', font=F('segoeuib.ttf', 18), fill=(40, 40, 40), anchor='mm')
at.save(os.path.join(HIER, 'atlas.png'))

# ---------- rijp: 512 x 512, naadloos ----------
N = 512
def ruisveld(schaal):
    k = N // schaal; r = rng.normal(0, 1, (k, k)).astype(np.float32)
    r = np.tile(r, (3, 3))
    big = np.array(Image.fromarray(((r - r.min()) / np.ptp(r) * 255).astype(np.uint8)).resize((3 * N, 3 * N), Image.BICUBIC), dtype=np.float32)
    return big[N:2 * N, N:2 * N] / 255.0
v = 0.5 * ruisveld(16) + 0.3 * ruisveld(64) + 0.2 * ruisveld(256)
v = (v - v.min()) / np.ptp(v)
sp = (rng.random((N, N)) > 0.985).astype(np.float32)
sp = np.array(Image.fromarray((sp * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8)), dtype=np.float32) / 255
w = 0.80 + 0.16 * v + 0.5 * sp
rgb = np.stack([w * 0.92, w * 0.96, w * 1.0], -1).clip(0, 1)
Image.fromarray((rgb * 255).astype(np.uint8)).save(os.path.join(HIER, 'rijp.jpg'), quality=90)
print('klaar')
