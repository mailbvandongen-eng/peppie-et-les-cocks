# python -I tools/uexpress/beschildering.py <atlas.png> <map met ambientCG-texturen (1K-JPG, uitgepakt)> <meetmap met ortho19.jpg/.txt>
# (schrijft naast atlas.png ook glas.png)
# Tekent de atlas van de U Express (indeling: atlas_winkel.py). Echte texturen waar het kan: ambientCG (CC0) CorrugatedSteel005 (gevel),
# Asphalt012 (parkeerterrein), Concrete034 (looppad, zelfde als dam en brug), Grass001 (middenberm); het dak is de IGN-luchtfoto van het
# dak zelf (BD ORTHO, Etalab 2.0). Met code: glazen pui, schuifdeuren, koelgroep, laaddeur, wagenhok, zebra en het woordmerk "U express"
# (nagetekend; U is een merk van Système U / Coopérative U). Hulpfuncties (ruis, strepen, laad) uit tools/dam/beschildering.py.
import sys, os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HIER, '..', 'dam'))
import beschildering as DB                     # tools/dam/beschildering.py (laad, ruis, strepen)
sys.path.insert(0, HIER)
from atlas_winkel import ATLAS, ATLAS_H, REGIO, KLEUREN, kleur_px
import importlib.util as _iu                   # maten.py van de winkel onder een eigen naam ('maten' is in DB al die van de dam)
_sp = _iu.spec_from_file_location('winkelmaten', os.path.join(HIER, 'maten.py')); M = _iu.module_from_spec(_sp); _sp.loader.exec_module(M)
rng = np.random.default_rng(2021)

def grootte(naam): x0, y0, x1, y1 = REGIO[naam][0]; return x1 - x0, y1 - y0
def font(px, vet=True):
    for f in (('arialbd.ttf' if vet else 'arial.ttf'), ('DejaVuSans-Bold.ttf' if vet else 'DejaVuSans.ttf')):
        for d in ('C:/Windows/Fonts', '/usr/share/fonts/truetype/dejavu', ''):
            try: return ImageFont.truetype(os.path.join(d, f) if d else f, px)
            except OSError: pass
    return ImageFont.load_default()

def dak(meet):
    """De luchtfoto van het dak in model-assen: kolom = X (links = laagste X), rij = Z (boven = laagste Z), zoals Net.vlak een dakvlak legt."""
    w, h = grootte('dak'); (xa, xb), (za, zb) = M.DAK_ORTHO['x'], M.DAK_ORTHO['z']
    mlat, mlon, _ = map(float, open(os.path.join(meet, 'ortho19.txt')).read().split()); img = Image.open(os.path.join(meet, 'ortho19.jpg')).convert('RGB')
    n = 2 ** 19; tile = lambda lo, la: ((lo + 180) / 360 * n, (1 - np.arcsinh(np.tan(np.radians(la))) / math.pi) / 2 * n)
    X, Z = np.meshgrid(xa + (np.arange(w) + 0.5) / w * (xb - xa), za + (np.arange(h) + 0.5) / h * (zb - za))
    x, z = M.naar_spel(X, Z); lon = (x + M.OX) / M.KX + M.LON0; lat = M.LAT0 + (M.OY - z) / M.KY
    cx, cy = tile(mlon, mlat); tx, ty = tile(lon, lat)
    px = img.width / 2 + (tx - cx) * 256; py = img.height / 2 + (ty - cy) * 256
    a = np.asarray(img).astype(np.float32); x0 = np.floor(px).astype(int); y0 = np.floor(py).astype(int); fx = (px - x0)[..., None]; fy = (py - y0)[..., None]
    b = (a[y0, x0] * (1 - fx) + a[y0, x0 + 1] * fx) * (1 - fy) + (a[y0 + 1, x0] * (1 - fx) + a[y0 + 1, x0 + 1] * fx) * fy   # bilineair
    return b * 1.05

def bardage(map_):
    w, h = grootte('bardage'); a = DB.laad(map_, 'CorrugatedSteel005', w, h).mean(axis=2, keepdims=True)
    a = (a - a.mean()) / (a.std() + 1e-6)
    kleur = np.array(KLEUREN['antraciet'], np.float32); a = kleur * (1 + 0.07 * np.clip(a, -2.5, 2.5))
    a *= 1 + DB.ruis(w, h, 40, 0.04)[..., None]
    pm = w / 6.0; xs = (np.arange(w) / pm) % (1 / 3)                      # staande ribbels om de 33 cm (trapeziumprofiel)
    a *= (1 + 0.10 * np.where(xs < 0.05, 1, np.where(xs < 0.09, -1, 0)))[None, :, None]
    return DB.strepen(a, 12, 0.5, 0.06)

def pui():
    """Glazen pui, 6 m × 3 m per vak: vier ruiten van 1,5 m met aluminium stijlen, onder een dorpel, boven een kozijn; donker glas
    met een schuine lichte spiegeling (lucht), zodat je niet in een leeg gebouw kijkt."""
    w, h = grootte('pui'); im = Image.new('RGB', (w, h)); d = ImageDraw.Draw(im)
    yy = np.linspace(0, 1, h)[:, None]; xx = np.linspace(0, 1, w)[None, :]
    glas = np.zeros((h, w, 3), np.float32) + np.array((34, 44, 52), np.float32)
    glas += (np.clip(1 - np.abs((xx * 1.6 + yy * 0.9) % 1.0 - 0.5) * 4, 0, 1) ** 2 * 55)[..., None] * np.array((0.8, 0.9, 1.0))   # spiegeling
    glas += (1 - yy)[..., None] * np.array((40, 50, 60), np.float32)                                                        # lucht boven
    im = Image.fromarray(np.clip(glas, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); al = KLEUREN['staal']
    pm = w / 6.0
    for i in range(5): x = int(i * 1.5 * pm); d.rectangle((x - 3, 0, x + 3, h), fill=al)
    d.rectangle((0, 0, w, 5), fill=al); d.rectangle((0, h - int(0.15 * h / 3 * 3), w, h), fill=(120, 124, 128))     # kozijn boven, dorpel
    return np.asarray(im).astype(np.float32)

def deuren():
    """Schuifdeuren: glaspui 4,8 m × 3 m met in het midden twee schuivende vleugels (samen 2,4 m, 2,5 m hoog) en 'Entrée'-strook."""
    w, h = grootte('deuren'); a = pui_vak(w, h); im = Image.fromarray(a.astype(np.uint8)); d = ImageDraw.Draw(im); al = KLEUREN['staal']
    pm = w / 4.8; dh = int(2.5 / 3.0 * h)
    x0, x1 = int(1.2 * pm), int(3.6 * pm); d.rectangle((x0 - 4, h - dh - 4, x1 + 4, h), outline=al, width=5)
    d.rectangle((w // 2 - 2, h - dh, w // 2 + 2, h), fill=al)
    for x in (x0, w // 2): d.rectangle((x + 10, h - dh // 2 - 3, x + int(1.2 * pm) - 10, h - dh // 2 + 3), fill=(220, 222, 224))   # stootband
    d.rectangle((x0, h - dh - 26, x1, h - dh - 6), fill=KLEUREN['blauw'])
    t = 'Entrée'; f = font(16); tw = d.textlength(t, font=f); d.text(((x0 + x1 - tw) / 2, h - dh - 26), t, font=f, fill=(255, 255, 255))
    for x in (int(0.6 * pm), int(4.2 * pm)): d.rectangle((x - 2, 0, x + 2, h), fill=al)
    return np.asarray(im).astype(np.float32)

def pui_vak(w, h):
    yy = np.linspace(0, 1, h)[:, None]; xx = np.linspace(0, 1, w)[None, :]
    glas = np.zeros((h, w, 3), np.float32) + np.array((34, 44, 52), np.float32)
    glas += (np.clip(1 - np.abs((xx * 1.3 + yy * 0.9) % 1.0 - 0.5) * 4, 0, 1) ** 2 * 45)[..., None]
    glas += (1 - yy)[..., None] * np.array((40, 50, 60), np.float32); return np.clip(glas, 0, 255)

def logo_u(d, x, y, s):
    """Het U-logo (nagetekend, benadering): blauw afgerond vierkant met een witte U en een rode boog eronder."""
    d.rounded_rectangle((x, y, x + s, y + s), radius=s // 5, fill=KLEUREN['blauw'])
    b = s * 0.17; l, r, t, o = x + s * 0.24, x + s * 0.76, y + s * 0.18, y + s * 0.72
    d.rectangle((l, t, l + b, o - (r - l) / 2), fill=(255, 255, 255)); d.rectangle((r - b, t, r, o - (r - l) / 2), fill=(255, 255, 255))
    d.pieslice((l, o - (r - l), r, o), 0, 180, fill=(255, 255, 255)); d.pieslice((l + b, o - (r - l) + b, r - b, o - b), 0, 180, fill=KLEUREN['blauw'])
    d.arc((x + s * 0.14, y + s * 0.70, x + s * 0.86, y + s * 0.92), 20, 160, fill=KLEUREN['rood'], width=max(3, int(s * 0.06)))

def logo():
    """Woordmerk 'U express' op een witte strook (4 : 1): het U-logo links, 'express' in rode kleine letters."""
    w, h = grootte('logo'); im = Image.new('RGB', (w, h), KLEUREN['wit']); d = ImageDraw.Draw(im)
    s = int(h * 0.80); logo_u(d, int(h * 0.25), (h - s) // 2, s)
    f = font(int(h * 0.62)); d.text((int(h * 0.25) + s + int(h * 0.18), h * 0.06), 'express', font=f, fill=KLEUREN['rood'])
    d.rectangle((0, 0, w - 1, h - 1), outline=(200, 200, 196), width=3); return np.asarray(im).astype(np.float32)

def koelgroep():
    w, h = grootte('koelgroep'); im = Image.new('RGB', (w, h), (222, 224, 222)); d = ImageDraw.Draw(im)
    for y in range(8, h - 8, 9): d.rectangle((6, y, w - 6, y + 3), fill=(176, 180, 180))      # lamellen
    for x in range(0, w, w // 4): d.rectangle((x, 0, x + 3, h), fill=(150, 154, 156))         # palen
    a = np.asarray(im).astype(np.float32); return DB.strepen(a, 10, 0.6, 0.12)

def laaddeur():
    """Laadkant (vak = 6 m × 4,2 m gevel): sectionaaldeur 3 × 3,5 m met stootbuffers op de dockhoogte (1,2 m), rest bardage-kleur."""
    w, h = grootte('laaddeur'); im = Image.new('RGB', (w, h), KLEUREN['antraciet']); d = ImageDraw.Draw(im)
    pm = w / 6.0; x0, x1 = int(1.5 * pm), int(4.5 * pm); top = h - int(3.5 / 4.2 * h)
    d.rectangle((x0, top, x1, h), fill=(168, 172, 176))
    for y in range(top, h, max(4, (h - top) // 7)): d.line((x0, y, x1, y), fill=(120, 124, 128), width=2)
    for x in (x0 - 14, x1 + 4): d.rectangle((x, h - int(1.3 / 4.2 * h), x + 10, h - int(0.9 / 4.2 * h)), fill=(20, 20, 20))
    d.rectangle((x0 - 18, h - int(1.2 / 4.2 * h), x1 + 18, h), outline=(220, 180, 0), width=3)       # geel-zwarte rand dockshelter
    return np.asarray(im).astype(np.float32)

def acrotere():
    w, h = grootte('acrotere'); a = np.ones((h, w, 3), np.float32) * np.array((96, 98, 102), np.float32)
    a[:max(3, h // 8)] = (178, 180, 182); a *= 1 + DB.ruis(w, h, 16, 0.04)[..., None]; return a

def asfalt(map_):
    w, h = grootte('asfalt'); a = DB.laad(map_, 'Asphalt012', w, h).mean(axis=2, keepdims=True) * np.ones(3, np.float32); a = a / a.mean() * 96   # grijs (de steenslag is rood)
    return a * (1 + DB.ruis(w, h, 40, 0.05)[..., None])

def beton(map_):
    w, h = grootte('beton'); a = DB.laad(map_, 'Concrete034', w, h); a = a / a.mean() * np.array((196, 192, 182), np.float32); return a

def gras(map_):
    w, h = grootte('gras'); a = DB.laad(map_, 'Grass001', w, h); g = a.mean(axis=2, keepdims=True); a = g * 0.6 + a * 0.4; return a / a.mean() * np.array((98, 108, 70), np.float32)

def wagenhok():
    w, h = grootte('wagenhok'); a = pui_vak(w, h) * 0.6 + np.array((170, 196, 206), np.float32) * 0.4
    im = Image.fromarray(a.astype(np.uint8)); d = ImageDraw.Draw(im); st = KLEUREN['staal']
    d.rectangle((0, 0, w - 1, h - 1), outline=st, width=6); d.line((w // 2, 0, w // 2, h), fill=st, width=5); d.line((0, h * 2 // 3, w, h * 2 // 3), fill=st, width=4)
    s = h // 3; logo_u(d, w // 2 - s // 2, h // 8, s); return np.asarray(im).astype(np.float32)

def zebra(map_):
    w, h = grootte('zebra'); a = DB.laad(map_, 'Asphalt012', w, h).mean(axis=2, keepdims=True) * np.ones(3, np.float32); a = a / a.mean() * 96; pm = w / 6.0
    for i in range(6): x = int((i + 0.25) * pm); a[int(0.1 * h):int(0.9 * h), x:x + int(0.5 * pm)] = (226, 226, 220)
    return a

def glas(uit):
    """glas.png met alfa (eigen materiaal 'glas', BLEND): links een schuifdeurvleugel 1,2 × 2,5 m (aluminium kader, stootband, glas),
    rechts helder glas voor de pui en de vaste ruiten (licht blauwgroen, 28 % dekkend, met een zachte spiegeling)."""
    from atlas_winkel import GLAS_PX
    w, h = GLAS_PX; a = np.zeros((h, w, 4), np.float32)
    yy = np.linspace(0, 1, h)[:, None]; xx = np.linspace(0, 1, w)[None, :]
    a[..., :3] = np.array((196, 214, 222), np.float32); a[..., 3] = 72 + 40 * np.clip(1 - np.abs((xx * 2.2 + yy) % 1.0 - 0.5) * 5, 0, 1)
    hw = w // 2; st = np.array(KLEUREN['staal'] + (255,), np.float32)
    k = 7; a[:, :k] = st; a[:, hw - k:hw] = st; a[:k, :hw] = st; a[h - 2 * k:, :hw] = st          # kader van de vleugel (onder breder)
    a[h // 2 - 3:h // 2 + 3, k:hw - k] = (226, 228, 230, 255)                                       # stootband op handhoogte
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA').save(uit); print('glas', uit, file=sys.stderr)

def main(uit, map_, meet):
    a = np.zeros((ATLAS_H, ATLAS, 3), np.float32)
    def zet(naam, b):
        x0, y0, x1, y1 = REGIO[naam][0]; a[y0:y1, x0:x1] = b[:y1 - y0, :x1 - x0]
    zet('dak', dak(meet)); zet('bardage', bardage(map_)); zet('pui', pui()); zet('deuren', deuren()); zet('logo', logo())
    zet('koelgroep', koelgroep()); zet('laaddeur', laaddeur()); zet('acrotere', acrotere()); zet('asfalt', asfalt(map_)); zet('beton', beton(map_))
    zet('gras', gras(map_)); zet('wagenhok', wagenhok()); zet('zebra', zebra(map_))
    for naam, rgb in KLEUREN.items():
        x0, y0, x1, y1 = kleur_px(naam); a[y0:y1, x0:x1] = rgb
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(uit); print('atlas', uit, file=sys.stderr)
    glas(os.path.join(os.path.dirname(os.path.abspath(uit)), 'glas.png'))

if __name__ == '__main__': main(sys.argv[1], sys.argv[2], sys.argv[3])
