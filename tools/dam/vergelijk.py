# python -I tools/dam/vergelijk.py <map met renders van kijk.cjs> <uit.jpg> [E:/games/reserve/dam-temple] [map met oude renders]
# (ronde 4: met een map oude renders komt per standpunt foto | oud | nieuw naast elkaar; 'cargo-nauwkeurig' staat naast de cargo-foto)
# Vergelijkingsblad: per standpunt de naslagfoto links en de render rechts (zelfde hoogte). De foto's zijn niet vrij: het blad blijft lokaal
# (werkmap/scratchpad), nooit in de repo. 'boven-ortho19' gaat naast de IGN-luchtfoto ortho19.jpg; 'schaal-paul', 'open' en 'sluis' staan
# zonder foto onderaan.
import sys, os
from PIL import Image, ImageDraw
r_map, uit = sys.argv[1], sys.argv[2]; ref = sys.argv[3] if len(sys.argv) > 3 else 'E:/games/reserve/dam-temple'
oud = sys.argv[4] if len(sys.argv) > 4 else None; FOTO = {'cargo-nauwkeurig': 'cargo-reddit-MG2208', 'kraan-dichtbij': 'cargo-reddit-MG2208'}
H = 420; rijen = []
for f in sorted(os.listdir(r_map)):
    if not f.endswith('.png'): continue
    naam = f[:-4]; foto = os.path.join(ref, 'ortho19.jpg') if naam == 'boven-ortho19' else os.path.join(ref, 'fotos', FOTO.get(naam, naam) + '.jpg')
    beelden = [Image.open(foto).convert('RGB')] if os.path.exists(foto) else []; soort = ['foto'] if beelden else []
    if oud and os.path.exists(os.path.join(oud, f)): beelden.append(Image.open(os.path.join(oud, f)).convert('RGB')); soort.append('oud')
    beelden.append(Image.open(os.path.join(r_map, f)).convert('RGB')); soort.append('nieuw' if oud else 'render')
    beelden = [b.resize((round(b.width * H / b.height), H), Image.LANCZOS) for b in beelden]
    rij = Image.new('RGB', (sum(b.width for b in beelden) + 10 * (len(beelden) - 1), H + 22), (255, 255, 255)); x = 0
    for b in beelden: rij.paste(b, (x, 22)); x += b.width + 10
    ImageDraw.Draw(rij).text((4, 4), naam + '  (' + ' | '.join(soort) + ')', fill=(0, 0, 0)); rijen.append(rij)
    rij.save(uit.replace('.jpg', f'-{naam}.jpg'), quality=85)   # ook per standpunt los, om van dichtbij te bekijken
blad = Image.new('RGB', (max(r.width for r in rijen), sum(r.height + 8 for r in rijen)), (255, 255, 255)); y = 0
for r in rijen: blad.paste(r, (0, y)); y += r.height + 8
blad.save(uit, quality=88); print(uit, blad.size)
