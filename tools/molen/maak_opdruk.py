# python tools/molen/maak_opdruk.py   ->  tools/molen/opdruk.png (1024 x 256) en opdruk-tel.png (512 x 128, telefoon)
# De opdruk van de Penn Spinfisher VII 6500, nagetekend naar de productfoto's (geen foto in het bestand):
#   boven (rij 0-127): de wikkel om de gouden spoelrok, tekst twee keer (slingerkant en overkant);
#   onder links: "HT-100" van de slipknop; daarnaast "PENN" van de zijkant van het huis.
from PIL import Image, ImageDraw, ImageFont
import os
HIER = os.path.dirname(os.path.abspath(__file__)); F = "C:/Windows/Fonts/"
GOUD, ZWART, HUIS, CREME = (235, 150, 35), (14, 14, 15), (38, 38, 40), (226, 214, 170)
S = 2; im = Image.new("RGB", (1024 * S, 256 * S), ZWART); d = ImageDraw.Draw(im)
d.rectangle([0, 0, 1024 * S, 128 * S - 1], fill=GOUD)
f = lambda n, px: ImageFont.truetype(F + n, px * S)
for cx in (256, 768):
    def t(tekst, y, font, anchor="mm"): d.text((cx * S, y * S), tekst, font=font, fill=ZWART, anchor=anchor)
    t("PENN", 26, f("arialbi.ttf", 34)); t("SPINFISHER VII 6500", 62, f("georgiab.ttf", 25))
    t("Mono: 15lb/345yds · .36mm/315m", 88, f("arialbd.ttf", 12)); t("Braid: 40lb/410yds · .33mm/375m", 104, f("arialbd.ttf", 12))
    for k in (-1, 1):   # de pijlpunten voor en achter de tekst
        x0 = cx + k * 200
        for dy in (0, 26): d.polygon([((x0) * S, (40 + dy) * S), ((x0 - k * 60) * S, (50 + dy) * S), ((x0 - k * 60) * S, (60 + dy) * S), ((x0 - k * 22) * S, (54 + dy) * S)], fill=ZWART)
d.rectangle([0, 0, 1024 * S, 5 * S], fill=ZWART); d.rectangle([0, 120 * S, 1024 * S, 128 * S - 1], fill=ZWART)   # zwarte randjes van de rok
d.text((128 * S, 160 * S), "HT-100", font=f("arialbd.ttf", 44), fill=CREME, anchor="mm")
d.rectangle([256 * S, 128 * S, 512 * S - 1, 192 * S - 1], fill=HUIS)
d.text((384 * S, 160 * S), "PENN", font=f("arialbi.ttf", 54), fill=(240, 240, 240), anchor="mm")
im.resize((1024, 256), Image.LANCZOS).save(os.path.join(HIER, "opdruk.png")); im.resize((512, 128), Image.LANCZOS).save(os.path.join(HIER, "opdruk-tel.png"))
