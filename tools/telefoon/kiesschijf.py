# Textuur van de nummerring onder de kiesschijf van de Socotel S63 (wachtrij nr. 23, 5-12): crème ring met de cijfers 1-9 en 0 onder de
# vingergaten, en het witte middenkaartje. python tools/telefoon/kiesschijf.py <uit.png>
# Indeling (zie telefoon.py, "nummers"): vlak van boven gezien, u = x, v = de bovenkant van de schijf (12 uur, de helling op); de cijfers
# staan op de hoek met de klok mee vanaf 12 uur: 1 op 60°, dan elke 30° verder tegen de klok in, 0 op 150° met de klok mee (= -210°).
import sys, math
from PIL import Image, ImageDraw, ImageFont
UIT = sys.argv[1]; N = 512; R_MM = 38.0; GAT_R = 26.0   # straal van de ring en van de cirkel met de gaten (mm), zoals in telefoon.py
im = Image.new('RGB', (N, N), (236, 230, 214)); d = ImageDraw.Draw(im)
px = lambda mm: mm / R_MM * N / 2
def plek(phi_graden, r):   # met de klok mee vanaf 12 uur, r in mm -> pixels
    a = math.radians(phi_graden); return N / 2 + px(r * math.sin(a)), N / 2 - px(r * math.cos(a))
f = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', int(px(7.5)))
for i, cijfer in enumerate('1234567890'):
    x, y = plek(60 - 30 * i, GAT_R); d.text((x, y), cijfer, fill=(25, 25, 25), font=f, anchor='mm')
    # een dun rondje om elk cijfer, zoals de bedrukte ring
    r = px(5.6); d.ellipse((x - r, y - r, x + r, y + r), outline=(120, 110, 95), width=2)
# het middenkaartje (onder de doorzichtige dop): wit met een rand en een lijntje voor het nummer
r = px(11.5); d.ellipse((N / 2 - r, N / 2 - r, N / 2 + r, N / 2 + r), fill=(250, 250, 246), outline=(150, 40, 40), width=3)
f2 = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', int(px(2.8)))
d.text((N / 2, N / 2 - px(4)), 'POMPIERS 18', fill=(150, 40, 40), font=f2, anchor='mm')
d.text((N / 2, N / 2 + px(0.5)), 'SAMU 15', fill=(150, 40, 40), font=f2, anchor='mm')
d.text((N / 2, N / 2 + px(5)), 'POLICE 17', fill=(150, 40, 40), font=f2, anchor='mm')
im.save(UIT); print('geschreven', UIT)
