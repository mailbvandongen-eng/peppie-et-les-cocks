# python tools/zeil/etiket.py
# Het papieren etiket dat in de verpakking van het afdekzeil zit (een kaartje bovenop het gevouwen zeil, onder het plastic).
# Geen merk of logo: alleen wat er op zo'n etiket staat (soort, maat, kleur, gewicht, ogen, waterdicht, gevouwen tekening).
# Uit: tools/zeil/stof/etiket.jpg (720 x 1040 px = 18 x 26 cm).
import os
from PIL import Image, ImageDraw, ImageFont

HIER = os.path.dirname(os.path.abspath(__file__))
W, H = 720, 1040
im = Image.new('RGB', (W, H), (246, 246, 240)); d = ImageDraw.Draw(im)
def font(n, vet=True):
    for f in (('arialbd.ttf' if vet else 'arial.ttf'), 'DejaVuSans-Bold.ttf'):
        try: return ImageFont.truetype(os.path.join('C:/Windows/Fonts', f), n)
        except OSError: pass
    return ImageFont.load_default()
BLAUW, GEEL, DONKER = (22, 72, 140), (250, 200, 30), (25, 30, 40)
def midden(y, tekst, f, kleur):
    w = d.textlength(tekst, font=f); d.text(((W - w) / 2, y), tekst, font=f, fill=kleur)

# kopband
d.rectangle((0, 0, W, 250), fill=BLAUW)
d.polygon([(0, 250), (W, 205), (W, 262), (0, 300)], fill=GEEL)
midden(40, 'AFDEKZEIL', font(104), (255, 255, 255))
midden(160, 'dekkleed  ·  bâche  ·  tarpaulin', font(30, False), (220, 232, 250))
# maat in een grote witte vlek met de tekening van het zeil
d.rectangle((70, 340, W - 70, 640), outline=DONKER, width=5)
d.rectangle((150, 400, W - 150, 590), outline=BLAUW, width=6)                 # het zeil
for k in range(5):                                                         # ogen langs de lange zijden
    x = 150 + k * (W - 300) / 4
    for y in (400, 590): d.ellipse((x - 9, y - 9, x + 9, y + 9), fill=(170, 175, 180), outline=DONKER, width=3)
for k in (1, 2):
    y = 400 + k * 190 / 3
    for x in (150, W - 150): d.ellipse((x - 9, y - 9, x + 9, y + 9), fill=(170, 175, 180), outline=DONKER, width=3)
midden(458, '3 x 4 m', font(84), DONKER)
midden(600, '12 m²', font(28, False), DONKER)
# eigenschappen
regels = [('WIT', font(64), DONKER), ('± 110 g/m²', font(46), BLAUW),
          ('PE-weefsel, aan twee kanten gelamineerd', font(27, False), DONKER),
          ('aluminium ogen om de 100 cm', font(27, False), DONKER),
          ('versterkte zoom met koord en hoeken', font(27, False), DONKER)]
y = 660
for (t, f, k) in regels:
    midden(y, t, f, k); y += f.size + 12
# pictogrammen onderaan: druppel (waterdicht), zon (uv), vouw
yb = 950
d.rectangle((0, yb - 20, W, H), fill=(232, 236, 242))
d.polygon([(130, yb - 5), (110, yb + 35), (150, yb + 35)], fill=BLAUW); d.ellipse((108, yb + 20, 152, yb + 64), fill=BLAUW)
d.ellipse((335, yb + 8, 385, yb + 58), fill=GEEL)
for k in range(8):
    import math
    a = k * math.pi / 4; d.line((360 + 32 * math.cos(a), yb + 33 + 32 * math.sin(a), 360 + 44 * math.cos(a), yb + 33 + 44 * math.sin(a)), fill=GEEL, width=5)
d.text((175, yb + 18), 'waterdicht', font=font(24, False), fill=DONKER)
d.text((415, yb + 18), 'uv-bestendig', font=font(24, False), fill=DONKER)
# streepjescode rechtsboven in de onderband is te klein om te lezen; een paar strepen geeft het idee
x = 600
for k, b in enumerate([3, 1, 2, 1, 3, 2, 1, 1, 3, 1, 2, 2, 1, 3]):
    d.rectangle((x, yb + 4, x + b, yb + 70), fill=DONKER); x += b + 3
im.save(os.path.join(HIER, 'stof', 'etiket.jpg'), quality=92)
print('klaar')
