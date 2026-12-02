# python tools/ubc/vlek-dave.py [uit.png]
# De bruine poepvlek op de achterkant van Daves joggingbroek (Paul 1-12: "En hij moet een poepvlek bij zijn kont krijgen"), zoals op zijn
# waadpak (tools/waadpak/textuur.py): een paar lagen ronde vlekken, donkerder naar het midden, en wat uitgelopen strepen naar beneden.
# Het plaatje beslaat op het lijf het vak uit tools/ubc/mensen.json (dave → omkleden → prints, achterkant); de rand is de broekkleur.
import sys, os, random
from PIL import Image, ImageDraw, ImageFilter
HIER = os.path.dirname(os.path.abspath(__file__))
UIT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HIER, 'bron', 'vlek-dave.png')
BROEK = (0xa7, 0xa9, 0xac)                 # lichtgrijze joggingbroek (zelfde als "broek" in mensen.json)
N = 256; VAK = (-0.10, 0.10, 0.72, 0.92)   # x0, x1, z0, z1 in meter (achteraanzicht: x loopt andersom)
img = Image.new('RGB', (N, N), BROEK)
def A(x, z): return ((VAK[1] - x) / (VAK[1] - VAK[0]) * N, (VAK[3] - z) / (VAK[3] - VAK[2]) * N)   # meter → pixel (achterkant)
random.seed(42); cx, cz = 0.006, 0.845     # net onder het midden van de billen, iets naar links
for kleur, sterk, schaal in (((112, 82, 46), 0.8, 1.0), ((92, 64, 30), 0.92, 0.72), ((66, 44, 18), 1.0, 0.45)):
    m = Image.new('L', (N, N), 0); md = ImageDraw.Draw(m)
    for _ in range(16):
        ex, ez = random.uniform(-0.032, 0.032) * schaal, random.uniform(-0.04, 0.025) * schaal
        rx, rz = random.uniform(0.012, 0.028) * schaal, random.uniform(0.01, 0.024) * schaal
        x0, y0 = A(cx + ex + rx, cz + ez + rz); x1, y1 = A(cx + ex - rx, cz + ez - rz); md.ellipse([min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1)], fill=int(255 * sterk))
    if schaal == 1.0:   # uitgelopen langs de binnenkant van de dijen
        for ex in (-0.02, 0.0, 0.022): md.line([A(cx + ex, cz - 0.02), A(cx + ex * 1.3, cz - random.uniform(0.06, 0.09))], fill=int(255 * 0.7), width=random.randint(5, 8))
    img = Image.composite(Image.new('RGB', (N, N), kleur), img, m.filter(ImageFilter.GaussianBlur(2.5)))
img.save(UIT); print('vlek', UIT)
