# python -I tools/uexpress/busje_beschildering.py <busje.png>
# Belettering van het verhuurbusje 'U Location' (nagetekend naar Panoramax-beelden van 5-5-2025 bij Castelmoron; U is een merk van
# Système U / Coopérative U): wit, U-rondje met 'location', grijsblauwe zwiep over de laadruimte, 'ulocation.com' achter. Geen automerk.
import sys, os
from PIL import Image, ImageDraw
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HIER)
from busje_atlas import REGIO, KLEUREN, kleur_px, LENGTE, ONDER, HOOG, AS_Z, WIEL_R
from beschildering import font, u_rond

BLAUW = (20, 50, 110); ZWIEP = (120, 150, 185)
def zij(links):
    """Ware verhouding 5,56 × 2,10 m (1024 × 387 px), neus links (links) of rechts; daarna naar het vak geschaald."""
    w, h = 1024, 387; s = w / LENGTE; im = Image.new('RGB', (w, h), KLEUREN['wit']); d = ImageDraw.Draw(im)
    X = (lambda z: (LENGTE / 2 - z) * s) if links else (lambda z: (z + LENGTE / 2) * s)
    Y = lambda y: (HOOG - y) * s
    def poly(pts, **kw): d.polygon([(X(z), Y(y)) for z, y in pts], **kw)
    poly([(-2.78, 0.40), (2.78, 0.40), (2.78, 0.62), (-2.78, 0.62)], fill=KLEUREN['grijs'])                          # onderrand / dorpel
    poly([(-2.78, 0.80), (2.78, 0.80), (2.78, 0.92), (-2.78, 0.92)], fill=(60, 62, 66))                              # stootstrip
    poly([(1.92, 1.32), (0.96, 1.32), (0.96, 1.98), (1.28, 2.02), (1.92, 1.40)], fill=KLEUREN['ruit'])                # portierruit
    for z in (0.90, 1.97): d.line([(X(z), Y(0.62)), (X(z), Y(2.05))], fill=(170, 172, 176), width=2)                  # portiernaad
    d.rectangle(sorted([X(1.0), X(0.88)]) and (min(X(1.0), X(0.88)), Y(1.25), max(X(1.0), X(0.88)), Y(1.21)), fill=(60, 62, 66))   # greep
    if not links:                                                                                                       # schuifdeur
        for z in (0.82, -0.62): d.line([(X(z), Y(0.62)), (X(z), Y(2.30))], fill=(170, 172, 176), width=2)
        d.line([(X(0.82), Y(1.62)), (X(-0.62), Y(1.62))], fill=(200, 202, 206), width=1)
    else:
        poly([(-1.3, 1.10), (-1.12, 1.10), (-1.12, 1.22), (-1.3, 1.22)], fill=(205, 207, 210))                        # tankklep
    # zwiep: van laag bij de cabine naar hoog achteraan
    pts = []
    for i in range(41):
        t = i / 40; z = 0.7 - t * 3.45; pts.append((z, 0.95 + 1.35 * t ** 1.8))
    lo = [(z, y - 0.10 - 0.08 * (1 - (0.7 - z) / 3.45)) for z, y in pts]
    poly(pts + lo[::-1], fill=ZWIEP)
    # logo: U-rondje + 'location' (+ 'ulocation.com' kleiner)
    zc = -0.75 if links else -0.95; cx = X(zc); cy = Y(1.85); r = 0.24 * s
    zl = X(zc) - 0.9 * s if links else X(zc) - 0.9 * s
    x0 = min(X(zc + 0.95), X(zc - 0.95)); u_rond(d, x0 + r, cy, r)
    f = font(int(0.36 * s)); d.text((x0 + 2.2 * r, cy - 0.27 * s), 'location', font=f, fill=BLAUW)
    f2 = font(int(0.13 * s)); d.text((x0 + 2.3 * r, cy + 0.20 * s), 'ulocation.com', font=f2, fill=BLAUW)
    # wielkasten donker (de vorm heeft er een uitsparing; de rand van de uitsparing blijft zo netjes)
    for az in AS_Z: d.ellipse((min(X(az - 0.47), X(az + 0.47)), Y(0.85), max(X(az - 0.47), X(az + 0.47)), Y(-0.1)), fill=KLEUREN['donker'])
    # spiegel-/zijknipperlicht
    poly([(2.05, 0.95), (1.95, 0.95), (1.95, 1.0), (2.05, 1.0)], fill=KLEUREN['oranje'])
    return im

def voor():
    w, h = 256, 77; im = Image.new('RGB', (w, h), KLEUREN['wit']); d = ImageDraw.Draw(im)       # 2,02 × 0,60 m
    d.rectangle((60, 18, w - 60, 62), fill=(28, 30, 34))                                         # grille (zonder logo)
    for y in range(24, 60, 7): d.line((64, y, w - 64, y), fill=(70, 72, 78), width=2)
    for x0 in (6, w - 56): d.polygon([(x0, 8), (x0 + 50, 14), (x0 + 50, 40), (x0, 34)], fill=(214, 220, 226)); d.rectangle((x0 + 6, 16, x0 + 26, 30), fill=(250, 250, 246))
    return im

def achter():
    w, h = 202, 210; im = Image.new('RGB', (w, h), KLEUREN['wit']); d = ImageDraw.Draw(im)       # 2,02 × 2,10 m
    d.line((w / 2, 8, w / 2, h - 22), fill=(150, 152, 156), width=2)
    for x0 in (2, w - 14): d.rectangle((x0, 40, x0 + 12, 110), fill=KLEUREN['rood']); d.rectangle((x0, 90, x0 + 12, 100), fill=(240, 240, 240))
    d.rectangle((40, 14, w - 40, 44), fill=(245, 245, 245), outline=(200, 200, 205)); u_rond(d, 56, 29, 12)
    d.text((72, 20), 'ulocation.com', font=font(12), fill=BLAUW)
    d.rectangle((70, 120, 96, 128), fill=(60, 62, 66)); d.rectangle((106, 120, 132, 128), fill=(60, 62, 66))           # grepen
    d.rectangle((0, h - 22, w, h), fill=KLEUREN['grijs']); d.rectangle((w / 2 - 26, h - 18, w / 2 + 26, h - 6), fill=(250, 250, 250))   # kentekenplaat
    return im

def ruit():
    im = Image.new('RGB', (64, 64)); d = ImageDraw.Draw(im)
    for y in range(64): c = int(22 + 30 * (1 - y / 63)); d.line((0, y, 63, y), fill=(c - 8, c, c + 10))
    d.polygon([(8, 4), (26, 4), (10, 60), (2, 60)], fill=(70, 82, 94)); return im

def wiel():
    im = Image.new('RGB', (64, 64), KLEUREN['band']); d = ImageDraw.Draw(im)
    d.ellipse((0, 0, 63, 63), fill=(22, 22, 24)); d.ellipse((14, 14, 49, 49), fill=(70, 72, 76)); d.ellipse((20, 20, 43, 43), fill=(150, 154, 160))
    for k in range(6):
        import math; a = k * math.pi / 3; d.ellipse((31 + 9 * math.cos(a) - 2, 31 + 9 * math.sin(a) - 2, 31 + 9 * math.cos(a) + 2, 31 + 9 * math.sin(a) + 2), fill=(90, 92, 96))
    return im

def main(uit):
    a = Image.new('RGB', (512, 512), (255, 0, 255))
    for naam, im in (('zij-links', zij(True)), ('zij-rechts', zij(False)), ('voor', voor()), ('achter', achter()), ('ruit', ruit()), ('wiel', wiel())):
        x0, y0, x1, y1 = REGIO[naam][0]; a.paste(im.resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
    for naam, rgb in KLEUREN.items(): a.paste(rgb, kleur_px(naam))
    a.save(uit); print('busje', uit, file=sys.stderr)

if __name__ == '__main__': main(sys.argv[1])
