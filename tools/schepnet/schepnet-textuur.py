# Textuur voor het oude schepnetje van Nicole: uit de atlas van "Fishing Supplies Set" (FrodoUndead, Sketchfab, CC BY 4.0) alleen de drie stukken
# die het netje gebruikt (net, houten handvat, metalen beugel), op een eigen atlas van 512 x 512, en dan oud gemaakt:
#   - net: verbleekt naar grijsbeige (zon en water) en met gaten (mazen weg: alfa 0), een paar grote en wat kleine;
#   - beugel: zwart metaal wordt roestig (Poly Haven "rust_coarse_01", CC0, er doorheen gemengd);
#   - handvat: grijs verweerd hout (minder kleur, lichter).
# python tools/schepnet/schepnet-textuur.py <map met set_Image_0/1/2.png> <rust_coarse_01_diff.jpg> <uitmap>
# Schrijft schepnet-kleur.png (RGBA), schepnet-orm.png, schepnet-normaal.png. De UV-indeling staat in VAKKEN (zelfde tabel in schepnet.py).
import sys, random
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageChops
BRON, RUST, UIT = sys.argv[1:4]
# bronvak (x0, y0, x1, y1 in pixels van de 1024 x 512 atlas, y van boven) -> doelvak in de nieuwe 512 x 512 atlas
VAKKEN = {'net': ((820, 0, 1024, 216), (0, 0, 384, 406)), 'hout': ((112, 342, 255, 512), (384, 0, 512, 256)), 'metaal': ((255, 262, 370, 512), (384, 256, 512, 512))}
random.seed(7)
def atlas(naam, modus, vul):
    src = Image.open(f'{BRON}/set_{naam}.png').convert(modus); uit = Image.new(modus, (512, 512), vul)
    for k, (s, d) in VAKKEN.items(): uit.paste(src.crop(s).resize((d[2] - d[0], d[3] - d[1]), Image.LANCZOS), d[:2])
    return uit
kleur = atlas('Image_0', 'RGBA', (0, 0, 0, 0)); orm = atlas('Image_1', 'RGB', (255, 255, 0)); nrm = atlas('Image_2', 'RGB', (128, 128, 255))
# net: verbleken
n = VAKKEN['net'][1]; vak = kleur.crop(n); r, g, b, a = vak.split()
rgb = Image.merge('RGB', (r, g, b)); grijs = Image.new('RGB', rgb.size, (176, 166, 146))
rgb = Image.blend(ImageEnhance.Color(rgb).enhance(0.35), grijs, 0.45)
# gaten: kapotte mazen (een paar grote, wat kleine)
gat = Image.new('L', rgb.size, 255); dg = ImageDraw.Draw(gat)
for straal, aantal in ((26, 3), (15, 6), (8, 10)):
    for _ in range(aantal):
        x, y = random.uniform(40, rgb.size[0] - 40), random.uniform(60, rgb.size[1] - 30)
        pts = [(x + random.uniform(0.6, 1.2) * straal * c, y + random.uniform(0.6, 1.2) * straal * s) for c, s in ((1, 0), (0.7, 0.7), (0, 1), (-0.7, 0.7), (-1, 0), (-0.7, -0.7), (0, -1), (0.7, -0.7))]
        dg.polygon(pts, fill=0)
a = ImageChops.multiply(a, gat)
kleur.paste(Image.merge('RGBA', (*rgb.split(), a)), n[:2])
# beugel: roest
m = VAKKEN['metaal'][1]; vak = kleur.crop(m).convert('RGB')
roest = Image.open(RUST).convert('RGB').crop((0, 0, 512, 1024)).resize(vak.size, Image.LANCZOS)
kleur.paste(Image.blend(vak, roest, 0.78).convert('RGBA'), m[:2])
o = orm.crop(m); ro, rr, rm = o.split(); orm.paste(Image.merge('RGB', (ro, rr.point(lambda v: max(v, 215)), rm.point(lambda v: int(v * 0.35)))), m[:2])   # roest is ruw en nauwelijks metaal
# handvat: verweerd hout
h = VAKKEN['hout'][1]; vak = kleur.crop(h).convert('RGB')
vak = Image.blend(ImageEnhance.Color(vak).enhance(0.6), Image.new("RGB", vak.size, (150, 140, 125)), 0.2)
kleur.paste(vak.convert('RGBA'), h[:2])
kleur.save(f'{UIT}/schepnet-kleur.png'); orm.save(f'{UIT}/schepnet-orm.png'); nrm.save(f'{UIT}/schepnet-normaal.png'); print('klaar')
