# Maakt de voorkant van de menukaart (A5, 14,8 x 21 cm) als textuur: echt papier (ambientCG Paper002, CC0) met de tekst erop.
# python tools/restaurant/menukaart-tekst.py <Paper002_Color.jpg> <uit.png> [achterkant.png]
# Geen gerechten (Paul gaf er geen): alleen de naam van de plek van Jan en Nicole (chezjanetnicole.nl), "Menu" en lege regels om in te vullen.
# Getekend op 2896 x 4096 en verkleind naar 1024 x 2048 (de kaart staat in de hoogte: 97 pixels per cm in de hoogte, 69 in de breedte),
# zodat de letters glad en scherp blijven. Lettertypen van Windows (Gabriola, Bodoni MT, Georgia): alleen als beeld in de textuur.
import sys
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageEnhance
W, H = 2896, 4096
pap = Image.open(sys.argv[1]).convert('RGB')
pap = ImageEnhance.Brightness(pap).enhance(1.08)
pap = Image.merge('RGB', [b.point(lambda v, f=f: min(255, int(v * f))) for b, f in zip(pap.split(), (1.04, 1.0, 0.90))])   # crème, zoals menukaartkarton
if len(sys.argv) > 3: pap.resize((512, 512), Image.LANCZOS).save(sys.argv[3])   # de achterkant: hetzelfde papier, zonder tekst
tegel = Image.new('RGB', (W, H))
for x in range(0, W, pap.width):
    for y in range(0, H, pap.height): tegel.paste(pap, (x, y))
d = ImageDraw.Draw(tegel)
F = 'C:/Windows/Fonts/'
inkt = (92, 28, 30)        # bordeauxrood
bruin = (58, 40, 28)
mx = W * 0.07
# dubbele rand
for w_, m in [(14, mx), (5, mx + 48)]: d.rectangle([m, m, W - m, H - m], outline=inkt, width=w_)
def midden(tekst, font, y, kleur, spat=0):
    if spat:
        br = sum(font.getlength(c) for c in tekst) + spat * (len(tekst) - 1); x = (W - br) / 2
        for c in tekst: d.text((x, y), c, font=font, fill=kleur); x += font.getlength(c) + spat
    else:
        d.text(((W - font.getlength(tekst)) / 2, y), tekst, font=font, fill=kleur)
midden('Chez', ImageFont.truetype(F + 'Gabriola.ttf', 300), 400, inkt)
midden('Jan et Nicole', ImageFont.truetype(F + 'Gabriola.ttf', 520), 610, inkt)
# sierlijn met ruitje
y = 1330; d.line([W * 0.22, y, W * 0.45, y], fill=inkt, width=7); d.line([W * 0.55, y, W * 0.78, y], fill=inkt, width=7)
c = W / 2; d.polygon([(c, y - 34), (c + 34, y), (c, y + 34), (c - 34, y)], fill=inkt)
midden('MENU', ImageFont.truetype(F + 'BOD_R.TTF', 260), 1470, bruin, spat=70)
# lege regels (stippellijnen) om later in te vullen
for i in range(7):
    y = 2100 + i * 215
    for x in range(int(W * 0.17), int(W * 0.83), 46): d.ellipse([x, y, x + 13, y + 13], fill=(120, 100, 84))
y = H - 560; d.line([W * 0.40, y, W * 0.60, y], fill=inkt, width=6)
uit = tegel.resize((1024, 2048), Image.LANCZOS)
uit.save(sys.argv[2]); print('klaar', uit.size)
