# python tools/zwembad/textuur.py <map met de productfoto's>
# Texturen voor de Dolphin S300i (Maytronics) uit de productfoto's van toppy.nl (product 7753, "Dolphin Family S300i
# zwembadrobot"): vooraanzicht (7753_3), zijaanzicht (7753_2) en de voeding (758_1200_7753_01).
#   robot-decals.png : atlas 512x256 met het Dolphin-logo en het "S 300i"-opschrift (uit het vooraanzicht) en "by maytronics"
#                      (van de rupsplaat, zijaanzicht). Logo's zijn uit de productfoto's geknipt. De achtergrond wordt
#                      precies de kleur van het plastic eromheen, zodat de plaatjes naadloos op de kap/plaat liggen.
#   ribben-normaal.png : normal map met de verticale koelribben van het onderhuis (achterkant), 128x16, herhalend.
#   voeding-voor.jpg : de voorkant van de voeding (PS IoT 120 W) recht van voren, met de sticker, het logo en de aan-knop.
import sys, os
import numpy as np
from PIL import Image, ImageFilter

BRON = sys.argv[1]
HIER = os.path.dirname(os.path.abspath(__file__))
WIT = (228, 230, 229)          # wit plastic van de kap (gemeten op de foto)
PLAAT = (66, 66, 74)           # donkergrijze rupsplaat

def knip(foto, box, grootte, achter, drempel):
    """stuk uit de foto, achtergrond (lijkt op 'achter') vervangen door precies 'achter'."""
    im = Image.open(os.path.join(BRON, foto)).convert('RGB').crop(box).resize(grootte, Image.LANCZOS)
    a = np.asarray(im).astype(float); d = np.linalg.norm(a - np.array(achter, float), axis=2)
    w = np.clip((d - drempel) / drempel, 0, 1)[..., None]       # zacht overgaan
    uit = a * w + np.array(achter, float) * (1 - w)
    return Image.fromarray(uit.clip(0, 255).astype(np.uint8))

atlas = Image.new('RGB', (512, 256), WIT)
atlas.paste(knip('7753_3.jpg', (488, 343, 698, 460), (256, 143), WIT, 26), (0, 0))          # Dolphin-logo
# "S 300i": op de foto glimt het opschrift (lichte letters op een gebogen vlak), daarom opnieuw gezet in een dunne schreefloze letter
from PIL import ImageDraw, ImageFont
d = ImageDraw.Draw(atlas); fnt = ImageFont.truetype('C:/Windows/Fonts/segoeuil.ttf', 74)
d.text((268, 8), 'S 300i', font=fnt, fill=(52, 54, 60))
pl = Image.new('RGB', (512, 112), PLAAT)
pl.paste(knip('7753_2.jpg', (440, 697, 634, 740), (400, 89), PLAAT, 30), (56, 11))            # by maytronics
atlas.paste(pl, (0, 144))
atlas.save(os.path.join(HIER, 'robot-decals.png'))

# koelribben: 8 ribben over de breedte, afgeronde toppen
x = (np.arange(128) + 0.5) / 128 * 8; f = x % 1.0
h = np.where(f < 0.62, np.clip(np.sin(np.pi * f / 0.62), 0, 1) ** 0.6, 0.0)                                  # rib-hoogte
dh = np.gradient(h) * 3.0
n = np.stack([-dh, np.zeros_like(dh), np.ones_like(dh)], 1); n /= np.linalg.norm(n, axis=1)[:, None]
rij = ((n * 0.5 + 0.5) * 255).astype(np.uint8)
Image.fromarray(np.repeat(rij[None], 16, 0)).save(os.path.join(HIER, 'ribben-normaal.png'))

vo = Image.open(os.path.join(BRON, '758_1200_7753_01.jpg')).convert('RGB').crop((55, 5, 945, 750)).resize((640, 536), Image.LANCZOS)
vo.save(os.path.join(HIER, 'voeding-voor.jpg'), quality=90)
print('klaar')
