# python -I tools/karperboot/tex.py — maakt de kleurtexturen van de karperboot op kleur (tools/karperboot/tex/), uit de ambientCG-sets in dl/.
# De ambientCG-kleuren zijn neutraal en vrij donker; de foto's van de Alu Shark tonen licht, mat aluminium en een lichtgrijs tentdoek.
# Per textuur: gemiddelde kleur naar de doelkleur (uit de foto's gemeten), het patroon blijft (contrast iets lager waar dat hoort).
import os, sys
from PIL import Image, ImageStat
HIER = os.path.dirname(os.path.abspath(__file__)); DL = os.path.join(HIER, 'dl'); UIT = os.path.join(HIER, 'tex'); os.makedirs(UIT, exist_ok=True)
DOEL = {  # naam: (bron, doel-gemiddelde RGB, contrast)
    'alu.jpg': ('Metal011/Metal011_1K-JPG_Color.jpg', (196, 199, 202), 0.8),
    'alu-mat.jpg': ('Metal011/Metal011_1K-JPG_Color.jpg', (168, 171, 175), 0.8),
    'tentdoek.jpg': ('Fabric030/Fabric030_1K-JPG_Color.jpg', (158, 161, 156), 0.7),
    'kussen.jpg': ('Fabric030/Fabric030_1K-JPG_Color.jpg', (84, 86, 82), 0.8),
}
for naam, (bron, doel, con) in DOEL.items():
    im = Image.open(os.path.join(DL, bron)).convert('RGB'); m = ImageStat.Stat(im).mean
    kan = []
    for c, ch in enumerate(im.split()):
        kan.append(ch.point(lambda v, c=c: max(0, min(255, round(doel[c] + (v - m[c]) * con)))))
    Image.merge('RGB', kan).save(os.path.join(UIT, naam), quality=92); print(naam, [round(x) for x in ImageStat.Stat(Image.open(os.path.join(UIT, naam))).mean])
