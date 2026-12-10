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
from atlas_winkel import ATLAS, ATLAS_H, REGIO, REGIO_B, KLEUREN, kleur_px, kleur_px_b, BORDEN, WANDBORDEN
import importlib.util as _iu                   # maten.py van de winkel onder een eigen naam ('maten' is in DB al die van de dam)
_sp = _iu.spec_from_file_location('winkelmaten', os.path.join(HIER, 'maten.py')); M = _iu.module_from_spec(_sp); _sp.loader.exec_module(M)
rng = np.random.default_rng(2021)

def grootte(naam): x0, y0, x1, y1 = (REGIO.get(naam) or REGIO_B[naam])[0]; return x1 - x0, y1 - y0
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

# ---------------------------------------------------------------- ronde 4: voorgevel naar de foto's (alleen referentie, niets overgenomen)
LAMEL_LICHT = np.array((122, 102, 82), np.float32); LAMEL_DONKER = np.array((46, 41, 37), np.float32)
def lamellen_arr(w, h, pm, x0=0.0):
    """Horizontale lamellen (steek maten.LAMEL): bovenkant van elke lamel iets lichter (licht van boven), smalle donkere voeg, houtnerf
    in de lengte. pm = pixels per meter."""
    yy = (np.arange(h)[:, None] / pm) / M.LAMEL % 1.0; a = np.zeros((h, w, 3), np.float32)
    lamel = yy < 0.72
    a[:] = LAMEL_DONKER; tint = 1.0 + 0.18 * (0.72 - yy) / 0.72
    a = np.where(lamel[..., None] * np.ones((1, w, 1), bool), LAMEL_LICHT * tint[..., None], a)
    nerf = DB.ruis(w, h, 6, 0.05)[..., None]; rij = (np.arange(h)[:, None] / pm / M.LAMEL).astype(int)
    a *= 1 + nerf + 0.05 * np.sin(rij * 12.9898 % 6.28)[..., None]
    return a

def lamellen():
    w, h = grootte('lamellen'); return lamellen_arr(w, h, w / REGIO['lamellen'][2][0])

def u_rond(d, cx, cy, r):
    """Het U-logo zoals op de gevel (nagetekend, benadering): wit rondje met een blauwgroene rand en een rode U."""
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(0, 150, 176)); r2 = r * 0.86; d.ellipse((cx - r2, cy - r2, cx + r2, cy + r2), fill=(250, 250, 250))
    b = r * 0.30; l, rr, t, o = cx - r * 0.48, cx + r * 0.48, cy - r * 0.52, cy + r * 0.52; rood = (222, 0, 30)
    d.rectangle((l, t, l + b, o - (rr - l) / 2), fill=rood); d.rectangle((rr - b, t, rr, o - (rr - l) / 2), fill=rood)
    d.pieslice((l, o - (rr - l), rr, o), 0, 180, fill=rood); d.pieslice((l + b, o - (rr - l) + b, rr - b, o - b), 0, 180, fill=(250, 250, 250))

def gevel_oost():
    """Noordgevel X -15,55..0,71 van y -0,17 tot 6,0 (vak 'vlak', u = X, v = y): lamellen, het logo in wit, getralied raam, dienstdeur,
    antraciet plaatvlak (maten.LOGO, RAAM_DIENST, DEUR_DIENST, PANEEL). Laverie en pakketkluis zijn eigen dozen ervoor."""
    w, h = grootte('gevel-oost'); X0, X1 = M.OMTREK[5][0], M.OMTREK[6][0]; Y0, Y1 = M.PARKEER_Y - 0.05, M.HOOGTE
    px = lambda X: (X - X0) / (X1 - X0) * w; py = lambda y: h - (y - Y0) / (Y1 - Y0) * h; pm = w / (X1 - X0)
    im = Image.fromarray(np.clip(lamellen_arr(w, h, h / (Y1 - Y0)), 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    P = M.PANEEL; d.rectangle((px(P['x'][0]), py(P['y'][1]), w, h), fill=(62, 65, 70))
    for k in range(1, 7): x = px(P['x'][0]) + k * pm; d.line((x, py(P['y'][1]), x, h), fill=(48, 50, 54), width=1)
    d.line((px(P['x'][0]), py(P['y'][1]), w, py(P['y'][1])), fill=(90, 94, 98), width=1)
    R = M.RAAM_DIENST; d.rectangle((px(R['x'][0]), py(R['y'][1]), px(R['x'][1]), py(R['y'][0])), fill=(36, 40, 44), outline=(70, 72, 74))
    for k in range(1, 8): x = px(R['x'][0]) + k * (px(R['x'][1]) - px(R['x'][0])) / 8; d.line((x, py(R['y'][1]), x, py(R['y'][0])), fill=(88, 90, 92))
    D = M.DEUR_DIENST; d.rectangle((px(D['x'][0]), py(D['y'][1]), px(D['x'][1]), py(D['y'][0])), fill=(74, 72, 70), outline=(50, 50, 50))
    d.rectangle((px(D['x'][1]) - 6, py(1.05), px(D['x'][1]) - 3, py(1.0)), fill=(30, 30, 30))
    L = M.LOGO; r = (L['y'][1] - L['y'][0]) * 0.45 * pm; cx = px(L['x'][0]) + r; cy = py(L['y'][1]) + r
    u_rond(d, cx, cy, r)
    f = ImageFont.truetype('C:/Windows/Fonts/ariblk.ttf', int(r * 1.25)) if os.path.exists('C:/Windows/Fonts/ariblk.ttf') else font(int(r * 1.2))
    d.text((cx + r * 1.25, cy - r * 1.05), 'express', font=f, fill=(250, 250, 250))
    f2 = font(int(r * 0.55)); t = 'Castelmoron sur Lot'; tw = d.textlength(t, font=f2)
    d.text((px(L['x'][1]) - tw, py(L['y'][0]) - r * 0.55), t, font=f2, fill=(250, 250, 250))
    return np.asarray(im).astype(np.float32)

def laverie():
    """Laverie-unit 3,6 × 2,5 m: blauwe band 'LAVERIE AUTOMATIQUE', drie machines met patrijspoort, betaalzuil, zijpaneel '20 KG'."""
    w, h = grootte('laverie'); im = Image.new('RGB', (w, h), (206, 204, 196)); d = ImageDraw.Draw(im); pm = w / 3.6
    d.rectangle((0, 0, w, int(0.28 * pm)), fill=(92, 172, 222)); f = font(int(0.16 * pm)); t = 'LAVERIE AUTOMATIQUE'
    d.text((int(0.1 * pm), int(0.05 * pm)), t, font=f, fill=(255, 255, 255))
    for k, lab in enumerate(('SÈCHE 20', 'LAVE 20', 'LAVE 9')):
        x0 = int((0.05 + k * 0.82) * pm); x1 = int(x0 + 0.78 * pm); d.rectangle((x0, int(0.32 * pm), x1, h - 4), fill=(214, 212, 204), outline=(160, 160, 156))
        d.rectangle((x0 + 8, int(0.4 * pm), x1 - 8, int(0.56 * pm)), fill=(48, 50, 54)); d.text((x0 + 12, int(0.42 * pm)), lab, font=font(int(0.09 * pm)), fill=(255, 255, 255))
        c = ((x0 + x1) / 2, int(1.25 * pm)); r = 0.27 * pm
        d.ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), fill=(150, 154, 158)); r *= 0.72; d.ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), fill=(60, 96, 120))
    x0 = int(2.52 * pm); d.rectangle((x0, int(0.32 * pm), int(3.0 * pm), h - 4), fill=(236, 238, 240)); d.rectangle((x0 + 10, int(0.7 * pm), int(3.0 * pm) - 10, int(1.0 * pm)), fill=(40, 120, 190))
    x0 = int(3.04 * pm); d.rectangle((x0, int(0.28 * pm), w, h), fill=(58, 60, 64))
    f3 = font(int(0.26 * pm)); d.text((x0 + 6, int(0.5 * pm)), '20', font=f3, fill=(255, 255, 255)); d.text((x0 + 6, int(0.85 * pm)), 'KG', font=f3, fill=(255, 255, 255))
    for x in (int(0.4 * pm), int(2.4 * pm)): d.rectangle((x, h - int(0.9 * pm), x + 5, h), fill=(230, 40, 40))     # paaltjes
    return np.asarray(im).astype(np.float32)

def kluis():
    """Witte pakketkluis 4,7 × 2,2 m: vakjes in drie maten met grijze naden, donkere sokkel, scherm in het midden."""
    w, h = grootte('kluis'); im = Image.new('RGB', (w, h), (238, 238, 234)); d = ImageDraw.Draw(im); pm = w / 4.7
    d.rectangle((0, h - int(0.12 * pm), w, h), fill=(70, 72, 76))
    for k in range(9):
        x0 = int(k * 4.7 / 9 * pm); d.line((x0, 0, x0, h), fill=(170, 172, 170), width=2)
        rijen = (4, 6, 8)[k % 3]
        for j in range(1, rijen): y = int(j * (2.08 / rijen) * pm); d.line((x0, y, x0 + int(4.7 / 9 * pm), y), fill=(190, 190, 188), width=1)
    x0 = int(2.1 * pm); d.rectangle((x0, int(0.7 * pm), x0 + int(0.5 * pm), int(1.4 * pm)), fill=(40, 44, 52))
    d.rectangle((0, 0, w - 1, h - 1), outline=(150, 150, 150), width=2); return np.asarray(im).astype(np.float32)

def paneel():
    w, h = grootte('paneel'); a = np.ones((h, w, 3), np.float32) * np.array((62, 65, 70), np.float32); pm = w / 2.0
    a[:, ::int(pm)] *= 0.75; a[:, 1::int(pm)] *= 0.85; a *= 1 + DB.ruis(w, h, 20, 0.03)[..., None]; return a

# ---------------------------------------------------------------- interieur (ronde 4): producten als beschilderde stroken, met code
# ---------------------------------------------------------------- interieur ronde 5: productstroken (alfa boven de producten), stellingdelen
LEVELS = (0.12, 0.46, 0.80, 1.14, 1.48, 1.82)     # legborden van een gondel (bovenkant), zie winkel.py
PALET = {
    'zak':    [(214, 30, 36), (246, 196, 20), (236, 120, 20), (30, 80, 170), (200, 40, 120), (60, 150, 60), (240, 230, 210), (150, 40, 30), (110, 60, 160), (20, 150, 190)],
    'fles':   [(200, 30, 30), (240, 140, 20), (40, 140, 60), (226, 232, 236), (60, 60, 160), (250, 210, 40), (120, 40, 20), (170, 210, 230), (230, 90, 140)],
    'doos':   [(180, 40, 40), (220, 190, 120), (60, 90, 150), (230, 210, 60), (90, 120, 60), (240, 240, 236), (140, 90, 50), (200, 120, 40), (40, 40, 44), (120, 170, 210)],
    'blik':   [(190, 20, 30), (230, 230, 230), (30, 60, 140), (240, 200, 30), (40, 120, 50), (240, 120, 20), (90, 40, 110)],
    'flacon': [(240, 240, 244), (40, 110, 200), (220, 120, 170), (90, 180, 120), (250, 220, 80), (130, 70, 160), (60, 180, 200), (230, 90, 40)],
    'zuivel': [(246, 246, 240), (40, 90, 170), (250, 220, 60), (210, 40, 40), (120, 180, 70), (240, 160, 40), (200, 200, 210), (110, 70, 40), (236, 150, 170)],
    'wijn':   [(60, 20, 30), (40, 60, 30), (90, 24, 36), (200, 170, 90), (230, 220, 180), (60, 40, 20), (34, 34, 30)],
    'sterk':  [(40, 110, 50), (150, 80, 20), (232, 236, 236), (222, 226, 228), (170, 90, 30), (60, 120, 40), (190, 140, 60)],
}
def _licht(kl, f): return tuple(int(max(0, min(255, c * f))) for c in kl)

def productstrook(fam, zaad):
    """Eén rij facings van 2,67 m × 0,333 m (512 × 64 px, 192 px/m), producten van onder af, erboven doorzichtig. Groepjes van 2-6 dezelfde
    facings; per familie een eigen vorm (zak, fles, doos, blik, flacon, zuivel, wijnfles, sterkedrank); licht van boven, donker onderaan."""
    import random; r = random.Random(zaad); w, h = 512, 64; pm = 192.0
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im); x = 1.0
    while x < w - 4:
        kl = r.choice(PALET[fam]); kl = _licht(kl, r.uniform(0.85, 1.12)); lab = r.choice(PALET[fam])
        bw = {'zak': r.uniform(0.15, 0.24), 'fles': r.uniform(0.075, 0.1), 'doos': r.uniform(0.06, 0.2), 'blik': 0.068, 'flacon': r.uniform(0.07, 0.12),
              'zuivel': r.uniform(0.065, 0.1), 'wijn': 0.08, 'sterk': r.uniform(0.08, 0.11)}[fam] * pm
        hh = {'zak': r.uniform(0.75, 1.0), 'fles': r.uniform(0.8, 1.0), 'doos': r.uniform(0.5, 1.0), 'blik': 1.0, 'flacon': r.uniform(0.62, 0.95),
              'zuivel': r.uniform(0.4, 1.0), 'wijn': r.uniform(0.9, 1.0), 'sterk': r.uniform(0.75, 1.0)}[fam] * (h - 2)
        for k in range(r.randint(2, 6 if fam not in ('zak',) else 3)):
            if x + bw > w - 1: break
            x0, x1, yt, yb = x, x + bw - 1, h - hh, h - 1; m = (x0 + x1) / 2
            if fam == 'zak':
                d.rounded_rectangle((x0, yt, x1, yb), radius=int(bw / 4), fill=kl); d.rectangle((x0 + 2, yt, x1 - 2, yt + 3), fill=_licht(kl, 1.3))
                d.ellipse((x0 + bw * 0.22, yt + hh * 0.3, x1 - bw * 0.22, yt + hh * 0.62), fill=(250, 240, 200)); d.rectangle((x0 + 3, yb - hh * 0.25, x1 - 3, yb - hh * 0.15), fill=lab)
            elif fam in ('fles', 'wijn', 'sterk'):
                sch = yt + hh * (0.42 if fam == 'wijn' else 0.32); bwh = bw * 0.44
                d.rectangle((m - bwh * 0.32, yt, m + bwh * 0.32, sch), fill=kl); d.polygon([(m - bwh * 0.32, sch - 2), (m + bwh * 0.32, sch - 2), (m + bwh, sch + hh * 0.1), (m - bwh, sch + hh * 0.1)], fill=kl)
                d.rectangle((m - bwh, sch + hh * 0.1, m + bwh, yb), fill=kl)
                d.rectangle((m - bwh * 0.32, yt, m + bwh * 0.32, yt + 3), fill=(150, 30, 30) if fam == 'wijn' else _licht(lab, 1.0))
                d.rectangle((m - bwh, sch + hh * 0.25, m + bwh, sch + hh * 0.5), fill=(244, 238, 220) if fam != 'fles' else lab)
                d.line((m - bwh * 0.5, sch + hh * 0.12, m - bwh * 0.5, yb - 2), fill=_licht(kl, 1.45))           # glans
            elif fam == 'blik':
                for yy in (yb - hh / 2, yb):
                    d.rectangle((x0 + 1, yy - hh / 2 + 1, x1, yy), fill=kl); d.rectangle((x0 + 1, yy - hh / 2 + 1, x1, yy - hh / 2 + 3), fill=(200, 200, 205))
                    d.rectangle((x0 + 2, yy - hh * 0.32, x1 - 1, yy - hh * 0.18), fill=lab)
            elif fam == 'flacon':
                d.rounded_rectangle((x0 + 1, yt + hh * 0.14, x1, yb), radius=int(bw / 3), fill=kl); d.rectangle((m - bw * 0.14, yt, m + bw * 0.14, yt + hh * 0.16), fill=_licht(lab, 1.1))
                d.rectangle((x0 + 3, yt + hh * 0.45, x1 - 2, yt + hh * 0.7), fill=(250, 250, 250))
            elif fam == 'zuivel':
                if r.random() < 0.5:
                    for j in range(int(hh // 15)): yy = yb - j * 15; d.polygon([(x0 + 1, yy), (x1, yy), (x1 - 2, yy - 13), (x0 + 3, yy - 13)], fill=kl); d.rectangle((x0 + 2, yy - 14, x1 - 1, yy - 12), fill=(250, 250, 250))
                else: d.rectangle((x0 + 1, yt, x1, yb), fill=kl); d.rectangle((x0 + 1, yt, x1, yt + 4), fill=(250, 250, 250)); d.rectangle((x0 + 3, yt + hh * 0.4, x1 - 2, yt + hh * 0.6), fill=lab)
            else:   # doos
                d.rectangle((x0 + 1, yt, x1, yb), fill=kl); d.rectangle((x0 + 3, yt + hh * 0.3, x1 - 2, yt + hh * 0.62), fill=_licht(lab, 1.25)); d.line((x0 + 1, yt, x1, yt), fill=_licht(kl, 1.35))
            x += bw
        x += r.uniform(0.0, 0.015) * pm
    a = np.asarray(im).astype(np.float32); f = np.linspace(1.08, 0.72, h)[:, None, None] ** 1.0      # licht van boven, schaduw van het legbord erboven
    a[..., :3] *= f; a[:, :3, :3] *= 1.05; return np.clip(a, 0, 255)

def plank():
    w, h = grootte('plank'); a = np.ones((h, w, 4), np.float32) * 255; t = np.linspace(0, 1, h)[:, None]   # v 0 (onder in het vak) = achterkant
    a[..., :3] = (np.array((70, 72, 76)) + t[..., None] * np.array((120, 120, 118))); return a

def rail():
    w, h = grootte('rail'); im = Image.new('RGBA', (w, h), (232, 234, 236, 255)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, w, 3), fill=(250, 250, 250, 255)); d.rectangle((0, h - 4, w, h), fill=(150, 152, 156, 255))
    import random; r = random.Random(4)
    for x in range(3, w - 14, 16):
        geel = r.random() < 0.12; d.rectangle((x, 7, x + 12, h - 7), fill=(250, 214, 40, 255) if geel else (250, 250, 250, 255), outline=(170, 170, 170, 255))
        d.line((x + 2, 12, x + 9, 12), fill=(20, 20, 20, 255), width=2); d.line((x + 2, 17, x + 6, 17), fill=(60, 60, 60, 255))
    return np.asarray(im).astype(np.float32)

def staander():
    w, h = grootte('staander'); a = np.ones((h, w, 4), np.float32) * 255; a[..., :3] = (46, 48, 52); a[:, :4, :3] = (80, 82, 86); return a

def p_top():
    w, h = grootte('p-top'); a = np.ones((h, w, 4), np.float32) * 255
    a[..., :3] = 70 + 60 * np.stack([DB.ruis(w, h, 6, 1.0) for _ in range(3)], -1); return np.clip(a, 0, 255)

def achterwand(koel=False):
    """Achterwand van een vak: geperforeerd antraciet (koel: verlicht wit), met schaduw onder elk legbord (licht valt van boven)."""
    w, h = grootte('koel-achter' if koel else 'achterwand'); pm = h / 2.0; a = np.ones((h, w, 4), np.float32) * 255
    a[..., :3] = (226, 230, 232) if koel else (44, 46, 50)
    if not koel: a[::6, ::6, :3] *= 0.6
    y = (h - np.arange(h)) / pm; f = np.ones(h)
    for lv in (LEVELS if not koel else (0.45, 0.82, 1.14, 1.46, 1.78)):
        dy = lv - y; f = np.minimum(f, np.where((dy > 0) & (dy < 0.2), 0.45 + 0.55 * dy / 0.2, 1.0))
    a[..., :3] *= f[:, None, None]; return a

def koel_kap():
    w, h = grootte('koel-kap'); im = Image.new('RGBA', (w, h), (240, 242, 244, 255)); d = ImageDraw.Draw(im)
    d.rectangle((0, h - 14, w, h - 8), fill=(0, 70, 152, 255)); d.rectangle((0, 0, w, 3), fill=(200, 202, 206, 255)); return np.asarray(im).astype(np.float32)

def kop_header():
    w, h = grootte('kop-header'); im = Image.new('RGBA', (w, h), (250, 250, 250, 255)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, w, h), outline=(40, 40, 44, 255), width=3); d.rectangle((6, 8, w - 6, h - 8), fill=(226, 0, 26, 255)); f = font(36); t = 'PROMO'
    tw = d.textlength(t, font=f); d.text(((w - tw) / 2, 10), t, font=f, fill=(255, 255, 255, 255)); return np.asarray(im).astype(np.float32)

def kop_kist():
    """Vijf houten kistjes met elk drie flessen (groen, rood, geel) en een vlaggetje (binnenfoto, nagetekend)."""
    w, h = grootte('kop-kist'); im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im); kw = w / 5
    for k in range(5):
        x0 = k * kw + 1; x1 = x0 + kw - 2; d.rectangle((x0, 2, x1, h - 1), fill=(176, 130, 86, 255)); d.rectangle((x0 + 2, 6, x1 - 2, h - 4), fill=(60, 44, 32, 255))
        for j, c in enumerate(((40, 140, 50), (210, 40, 40), (240, 210, 40))): xm = x0 + 4 + j * (kw - 8) / 3; d.rectangle((xm, 10, xm + 4, h - 5), fill=c + (255,))
        d.line((x0 + 1, 3, x0 + 8, 10), fill=(30, 60, 160, 255), width=2); d.line((x0 + 3, 3, x0 + 10, 10), fill=(230, 30, 30, 255), width=2)
    return np.asarray(im).astype(np.float32)

def groente():
    """8 bergen fruit/groente van boven (64 × 64 elk): veel kleine bollen met licht van boven en schaduw ertussen."""
    w, h = grootte('groente'); im = Image.new('RGB', (w, h), (60, 44, 30)); d = ImageDraw.Draw(im)
    import random; r = random.Random(9); vul = [(230, 120, 20), (200, 30, 30), (120, 180, 40), (240, 210, 50), (170, 120, 70), (230, 100, 40), (80, 140, 50), (140, 30, 60)]
    for c in range(8):
        x0, y0 = (c % 4) * 64, (c // 4) * 64; kl = vul[c]; rr0 = r.uniform(4, 8)
        for _ in range(int(900 / rr0 ** 1.5)):
            cx, cy = x0 + r.uniform(2, 62), y0 + r.uniform(2, 62); rr = rr0 * r.uniform(0.8, 1.2); k2 = _licht(kl, r.uniform(0.75, 1.1))
            d.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), fill=_licht(k2, 0.6)); d.ellipse((cx - rr * 0.8, cy - rr * 0.9, cx + rr * 0.6, cy + rr * 0.5), fill=k2)
            d.ellipse((cx - rr * 0.45, cy - rr * 0.6, cx - rr * 0.05, cy - rr * 0.2), fill=_licht(k2, 1.3))
    return np.asarray(im).astype(np.float32)

def toonbank_waar(naam, vis=False):
    w, h = grootte(naam); im = Image.new('RGB', (w, h), (236, 240, 244) if vis else (230, 230, 226)); d = ImageDraw.Draw(im)
    import random; r = random.Random(13 if vis else 17); x = 2
    while x < w - 6:
        bw = r.uniform(14, 30)
        if vis:
            for _ in range(3): y = r.uniform(4, h - 14); kl = r.choice([(170, 170, 180), (240, 130, 90), (200, 200, 210)]); d.ellipse((x, y, x + bw, y + 10), fill=kl)
        else:
            d.rectangle((x, 3, x + bw - 2, h - 3), fill=(250, 250, 250)); kl = r.choice([(170, 40, 40), (200, 70, 70), (220, 150, 120), (150, 90, 60), (230, 200, 120), (120, 160, 70), (240, 220, 200)])
            d.rectangle((x + 2, 6, x + bw - 4, h - 6), fill=kl)
            for _ in range(4): yy = r.uniform(8, h - 10); d.line((x + 3, yy, x + bw - 5, yy + 2), fill=_licht(kl, 0.75), width=2)
        x += bw
    return np.asarray(im).astype(np.float32)

def toonbank_voor(naam, vis=False):
    w, h = grootte(naam); a = hout_arr(w, h, 0.5) if not vis else np.ones((h, w, 3), np.float32) * np.array((60, 84, 110), np.float32)
    a[:6] = (230, 230, 230); a[-5:] = (30, 30, 30); return a

def vien():
    w, h = grootte('vien'); im = Image.new('RGB', (w, h), (60, 46, 36)); d = ImageDraw.Draw(im); yv = int(h * 0.35)
    d.rectangle((2, 2, w - 2, yv), fill=(236, 226, 206)); import random; r = random.Random(31)
    for k in range(40): x, y = r.uniform(4, w - 20), r.uniform(6, yv - 10); d.chord((x, y, x + 16, y + 10), 180, 360, fill=(214, 150, 60))
    return np.asarray(im).astype(np.float32)

def hout_arr(w, h, licht=1.0):
    a = np.ones((h, w, 3), np.float32) * np.array((184, 140, 98), np.float32) * licht
    a *= 1 + DB.ruis(w, h, 4, 0.06)[..., None] + 0.05 * np.sin(np.arange(w)[None, :, None] * 0.9 + DB.ruis(w, h, 30, 3)[..., None]); return a

def hout_u():
    """Houten zijpaneel van de kopstelling (BINNENFOTO, nagetekend): U-rondje en 'CASTELMORON SUR LOT' in wit."""
    w, h = grootte('hout-u'); im = Image.fromarray(np.clip(hout_arr(w, h), 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    r = w * 0.26; u_rond(d, w / 2, h * 0.42, r); f = font(int(w * 0.13))
    for j, t in enumerate(('CASTELMORON', 'SUR LOT')): tw = d.textlength(t, font=f); d.text(((w - tw) / 2, h * 0.42 + r * 1.3 + j * w * 0.16), t, font=f, fill=(250, 250, 250))
    return np.asarray(im).astype(np.float32)

def tegelvloer():
    w, h = grootte('tegelvloer'); pm = w / 4.8; a = np.ones((h, w, 3), np.float32) * np.array((224, 216, 198), np.float32)
    import random; r = random.Random(3); t = int(round(0.6 * pm))
    for i in range(0, w, t):
        for j in range(0, h, t): a[j:j + t, i:i + t] *= r.uniform(0.97, 1.03)
    a *= 1 + DB.ruis(w, h, 24, 0.025)[..., None]; a[::t, :] = (196, 188, 172); a[:, ::t] = (196, 188, 172); return a

def dakplaat():
    w, h = grootte('dakplaat'); pm = w / 6.0; a = np.ones((h, w, 3), np.float32) * np.array((200, 203, 206), np.float32)
    xs = (np.arange(w) / pm) % 0.333; a *= (1 - 0.10 * (xs < 0.06) + 0.06 * ((xs > 0.06) & (xs < 0.1)))[None, :, None]
    g = int(0.2 * pm); a[:g] = (120, 124, 128); a[g:g + 2] = (90, 92, 96); return a                    # gording langs X

def brood():
    w, h = grootte('brood'); im = Image.fromarray(np.clip(hout_arr(w, h, 0.8), 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); pm = w / 4.0
    import random; r = random.Random(21)
    for i, yy in enumerate((0.25, 0.75, 1.25, 1.75)):
        yb = h - yy * pm * 0.95; d.rectangle((0, yb, w, yb + 3), fill=(110, 80, 50))
        for k in range(26 if i < 2 else 14):
            x = r.uniform(2, w - 12); kl = (int(r.uniform(190, 220)), int(r.uniform(140, 160)), int(r.uniform(70, 90)))
            if i < 2: d.line((x, yb - 2, x + r.uniform(3, 10), yb - 0.4 * pm), fill=kl, width=4)
            else: d.ellipse((x, yb - 0.18 * pm, x + 0.25 * pm, yb - 1), fill=kl)
    return np.asarray(im).astype(np.float32)

def kassa():
    w, h = grootte('kassa'); im = Image.new('RGB', (w, h), (226, 228, 230)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, w, 6), fill=(30, 30, 32)); d.rectangle((0, h // 2 - 2, w, h // 2 + 2), fill=(0, 70, 152)); d.rectangle((0, h - 6, w, h), fill=(80, 82, 86))
    u_rond(d, w * 0.85, h * 0.62, h * 0.22); return np.asarray(im).astype(np.float32)

def zelfscan():
    w, h = grootte('zelfscan'); im = Image.new('RGB', (w, h), (238, 238, 240)); d = ImageDraw.Draw(im)
    d.rectangle((8, 12, w - 8, 52), fill=(20, 40, 90)); d.rectangle((12, 60, w - 12, 72), fill=(40, 40, 44)); u_rond(d, w / 2, 96, 10); return np.asarray(im).astype(np.float32)

def diepvries():
    w, h = grootte('diepvries'); im = Image.new('RGB', (w, h), (234, 236, 238)); d = ImageDraw.Draw(im)
    import random; r = random.Random(41)
    for j in range(3):
        y0, y1 = 6 + j * (h - 12) / 3, 6 + (j + 1) * (h - 12) / 3 - 4; d.rectangle((6, y0, w - 6, y1), fill=(150, 180, 200))
        for _ in range(30): x, y = r.uniform(8, w - 30), r.uniform(y0 + 2, y1 - 18); d.rectangle((x, y, x + 22, y + 16), fill=r.choice(PALET['zuivel']))
    a = np.asarray(im).astype(np.float32); return a * 0.85 + np.array((180, 210, 230), np.float32) * 0.15

def deur_reserve():
    w, h = grootte('deur-reserve'); im = Image.new('RGB', (w, h), KLEUREN['binnenwand']); d = ImageDraw.Draw(im); pm = w / 1.6
    for x0 in (0, w // 2):
        d.rectangle((x0 + 3, int(h - 2.1 / 2.2 * h), x0 + w // 2 - 3, h), fill=(170, 174, 178)); c = (x0 + w // 4, int(h - 1.5 / 2.2 * h))
        d.ellipse((c[0] - 12, c[1] - 12, c[0] + 12, c[1] + 12), fill=(40, 50, 60), outline=(90, 90, 90), width=2); d.rectangle((x0 + 5, h - 24, x0 + w // 2 - 5, h - 2), fill=(200, 202, 206))
    return np.asarray(im).astype(np.float32)

def bord(tekst):
    """Hangend rayonbord (BINNENFOTO): donkerblauw met witte tekst, regels onder elkaar."""
    w, h = 64, 128; im = Image.new('RGB', (w, h), (22, 46, 98)); d = ImageDraw.Draw(im); regels = tekst.split('|'); f = font(10)
    for j, t in enumerate(regels):
        while d.textlength(t, font=f) > w - 6 and f.size > 7: f = font(f.size - 1)
        d.text((4, 8 + j * (h - 16) / max(5, len(regels))), t, font=f, fill=(255, 255, 255))
    return np.asarray(im).astype(np.float32)

def wandbord(tekst):
    w, h = 256, 40; im = Image.new('RGB', (w, h), KLEUREN['binnenwand']); d = ImageDraw.Draw(im); f = font(24)
    while d.textlength(tekst, font=f) > w - 10: f = font(f.size - 1)
    tw = d.textlength(tekst, font=f); d.text(((w - tw) / 2, 4), tekst, font=f, fill=(255, 255, 255)); d.rectangle(((w - tw) / 2, h - 6, (w + tw) / 2, h - 4), fill=(226, 0, 26))
    return np.asarray(im).astype(np.float32)

def hekwerk(a, y0, y1):
    """Dakhekwerk in rijen y0..y1 van glas.png (u = één paalafstand van 3 m, v = 5,2..6,85 m): leuning, knieregel, voetregel boven de dakrand,
    paal met schoor. Alleen het hek is dekkend, de rest doorzichtig."""
    w = a.shape[1]; hh = y1 - y0; Y = lambda y: int(y0 + (1 - (y - M.HEK['y'][0]) / (M.HEK['y'][1] - M.HEK['y'][0])) * hh)
    a[y0:y1] = 0; kl = np.array(KLEUREN['hek'] + (255,), np.float32)
    for y in (M.HEK['y'][1] - 0.03, 6.42, 6.05): a[max(y0, Y(y) - 2):Y(y) + 2] = kl
    a[Y(M.HEK['y'][1]):y1, 0:5] = kl                                              # paal
    for i in range(0, 70): yy = Y(M.HEK['y'][1] - 0.1) + int(i * (y1 - 2 - Y(M.HEK['y'][1] - 0.1)) / 70); xx = 5 + i; a[yy:yy + 3, xx:xx + 3] = kl   # schoor

# ---------------------------------------------------------------- ronde 6: tankstation en wasplaats (nagetekend naar Street View; U is een merk)
def _pas(im, naam):
    """Teken op ware verhouding en schaal naar het vak (de uv's rekken het vak over het hele vlak)."""
    return np.asarray(im.convert('RGB').resize(grootte(naam), Image.LANCZOS)).astype(np.float32)

def _band(w, h, tekst):
    im = Image.new('RGB', (w, h), KLEUREN['stationband']); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, w, 3), fill=(200, 200, 196)); d.rectangle((0, h - 4, w, h), fill=(40, 36, 34))
    r = h * 0.40; u_rond(d, w / 2, h / 2, r)
    if tekst:
        f = font(int(h * 0.46)); t = 'La station'; d.text((w / 2 - r * 1.6 - d.textlength(t, font=f), h * 0.22), t, font=f, fill=(246, 246, 246))
        t = '24/24'; x = w / 2 + r * 1.6; d.text((x, h * 0.22), t, font=f, fill=(246, 246, 246)); x += d.textlength(t, font=f) + 8
        for k in range(3): d.rectangle((x + k * 10, h * 0.30, x + k * 10 + 5, h * 0.70), fill=KLEUREN['rood'])
    else:
        for x in (w * 0.08, w * 0.92 - 30):
            for k in range(3): d.rectangle((x + k * 10, h * 0.30, x + k * 10 + 5, h * 0.70), fill=KLEUREN['rood'])
    return im

def station_band():
    return _pas(_band(9 * 64, 64, True), 'station-band')      # 9,6 m × 0,9 m

def station_zij():
    return _pas(_band(10 * 64, 56, False), 'station-zij')

def totem():
    """Prijszuil (FOTO: wit kader, U-logo boven, vier regels met gekleurde naamplaat en rode LED-cijfers). Prijzen verzonnen."""
    w, h = 130, 385; im = Image.new('RGB', (w, h), (236, 238, 238)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, w - 1, h - 1), outline=(200, 202, 204), width=4)
    u_rond(d, w / 2, 26, 20)
    rijen = (('SP95-E10', (0, 150, 70), '1,789'), ('SP98', (0, 120, 60), '1,869'), ('GAZOLE', (240, 190, 0), '1,689'), ('E85', (0, 90, 170), '0,799'))
    for i, (n, kl, prijs) in enumerate(rijen):
        y = 56 + i * 44; d.rectangle((8, y, w - 8, y + 38), fill=(26, 26, 28)); d.rectangle((10, y + 2, 52, y + 36), fill=kl)
        d.text((12, y + 12), n, font=font(9), fill=(255, 255, 255)); d.text((56, y + 4), prijs, font=font(24), fill=(255, 40, 20))
    d.rectangle((8, 236, w - 8, 262), fill=(26, 26, 28)); t = '24/24 CB'; f = font(16); d.text(((w - d.textlength(t, font=f)) / 2, 240), t, font=f, fill=(255, 255, 255))
    d.rectangle((14, 272, w - 14, h - 6), fill=(214, 216, 218))                               # voet
    return _pas(im, 'totem')

def pomp():
    """Pomp voorkant: wit, blauwe kop met U, scherm met prijs, drie pistolen in houders met slang (gekleurde knoppen per brandstof)."""
    w, h = 90, 185; im = Image.new('RGB', (w, h), (234, 236, 238)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, w, 26), fill=KLEUREN['blauw']); u_rond(d, w / 2, 13, 10)
    d.rectangle((14, 34, w - 14, 62), fill=(20, 24, 28)); d.text((20, 40), '1,789', font=font(14), fill=(250, 250, 250))
    d.rectangle((24, 66, w - 24, 76), fill=(60, 64, 70))                                       # betaalknoppen
    for k, kl in enumerate(((0, 150, 70), (240, 190, 0), (0, 90, 170))):
        x = 12 + k * 25; d.rectangle((x, 84, x + 16, 112), fill=(40, 42, 46)); d.rectangle((x + 2, 86, x + 14, 92), fill=kl)
        d.line((x + 8, 112, x + 8 + (k - 1) * 4, 170), fill=(30, 30, 32), width=3)               # slang
    d.rectangle((0, 170, w, h), fill=(150, 154, 158))
    return _pas(im, 'pomp')

def pomp_zij():
    w, h = 50, 185; im = Image.new('RGB', (w, h), (226, 228, 230)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, w, 26), fill=KLEUREN['blauw']); d.rectangle((0, 120, w, 126), fill=KLEUREN['rood'])
    d.rectangle((0, 170, w, h), fill=(150, 154, 158)); d.line((w / 2, 30, w / 2, 168), fill=(200, 202, 206), width=1)
    return _pas(im, 'pomp-zij')

def automaat():
    """Betaalautomaat 24/24 (FOTO: witte zuil met rood opschrift): scherm, toetsenbord, kaartgleuf, bonnetje."""
    w, h = 70, 185; im = Image.new('RGB', (w, h), (240, 240, 238)); d = ImageDraw.Draw(im)
    d.rectangle((6, 8, w - 6, 30), fill=KLEUREN['rood']); f = font(14); d.text(((w - d.textlength('24/24', font=f)) / 2, 11), '24/24', font=f, fill=(255, 255, 255))
    d.rectangle((12, 44, w - 12, 76), fill=(18, 30, 44)); d.rectangle((14, 46, w - 14, 52), fill=(60, 120, 200))
    for r in range(4):
        for c in range(3): d.rectangle((18 + c * 12, 86 + r * 9, 26 + c * 12, 92 + r * 9), fill=(70, 72, 76))
    d.rectangle((20, 126, w - 20, 130), fill=(20, 20, 20)); d.rectangle((22, 138, w - 22, 142), fill=(90, 90, 90))
    d.rectangle((0, 172, w, h), fill=(150, 154, 158))
    return _pas(im, 'automaat')

def jet():
    """Bedieningskast hogedrukbaan (GESCHAT): programmakeuze, munt/jeton/kaart, lanshouder."""
    w, h = 70, 130; im = Image.new('RGB', (w, h), (210, 212, 214)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, w, 18), fill=KLEUREN['blauw']); d.text((6, 3), 'LAVAGE', font=font(11), fill=(255, 255, 255))
    for k, kl in enumerate(((0, 150, 220), (240, 190, 0), (226, 0, 26), (0, 160, 80), (230, 230, 230))):
        d.ellipse((8, 26 + k * 15, 20, 38 + k * 15), fill=kl); d.rectangle((24, 30 + k * 15, w - 10, 34 + k * 15), fill=(60, 60, 64))
    d.rectangle((18, 106, 34, 112), fill=(20, 20, 20)); d.rectangle((40, 104, 58, 116), fill=(30, 30, 30))
    return _pas(im, 'jet')

def was_band():
    w, h = 620, 64; im = Image.new('RGB', (w, h), KLEUREN['blauw']); d = ImageDraw.Draw(im)
    d.rectangle((0, h - 6, w, h), fill=KLEUREN['rood']); u_rond(d, 40, h / 2 - 2, 24)
    f = font(34); d.text((80, 10), 'LAVAGE', font=f, fill=(255, 255, 255)); f2 = font(20); t = 'portique · haute pression'
    d.text((w - 20 - d.textlength(t, font=f2), 20), t, font=f2, fill=(220, 230, 245))
    return _pas(im, 'was-band')

def borstel():
    w, h = grootte('borstel'); a = np.zeros((h, w, 3), np.float32)
    kl = [np.array(c, np.float32) for c in ((30, 90, 200), (40, 110, 220), (200, 40, 40), (230, 230, 230))]
    for x in range(w): a[:, x] = kl[(x // 6) % 4] * (0.75 + 0.25 * rng.random())
    return a * (0.85 + 0.15 * rng.random((h, w, 1)))

def kar_zij():
    """Zijkant van een kunststof mand (FOTO: blauwe karren), 0,8 × 0,45 m: sleuven, dikkere bovenrand, kleine U."""
    w, h = 160, 90; im = Image.new('RGB', (w, h), (18, 92, 170)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, w, 10), fill=(12, 70, 140))
    for x in range(10, w - 8, 12): d.rectangle((x, 18, x + 4, h - 10), fill=(14, 76, 146))
    d.rectangle((0, h - 6, w, h), fill=(12, 70, 140)); u_rond(d, w - 22, 26, 9)
    return _pas(im, 'kar-zij')

def kar_kop():
    w, h = 100, 90; im = Image.new('RGB', (w, h), (18, 92, 170)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, w, 10), fill=(12, 70, 140))
    for y in range(18, h - 8, 12): d.rectangle((8, y, w - 8, y + 4), fill=(14, 76, 146))
    return _pas(im, 'kar-kop')

def hok_bord():
    w, h = 700, 70; im = Image.new('RGB', (w, h), (44, 50, 58)); d = ImageDraw.Draw(im); u_rond(d, 40, h / 2, 24)
    f = font(40); t = 'BIENVENUE'; d.text(((w - d.textlength(t, font=f)) / 2, 12), t, font=f, fill=(250, 250, 250))
    return _pas(im, 'hok-bord')

def kar_rij():
    """Telefoon: een rij in elkaar geschoven karren van opzij (manden, grepen, onderstel)."""
    w, h = 384, 128; im = Image.new('RGB', (w, h), (60, 64, 70)); d = ImageDraw.Draw(im)
    d.rectangle((0, 40, w, 92), fill=(18, 92, 170)); d.rectangle((0, 40, w, 46), fill=(12, 70, 140))
    for x in range(0, w, 16): d.line((x, 30, x + 6, 92), fill=(10, 52, 104), width=3); d.rectangle((x, 26, x + 4, 32), fill=(0, 70, 152))
    d.rectangle((0, 108, w, 113), fill=(150, 154, 158))
    for x in range(4, w, 32): d.ellipse((x, 114, x + 12, 126), fill=(20, 20, 22))
    return _pas(im, 'kar-rij')

def binnen(uit):
    """binnen.png (RGBA): de atlas van het interieur (REGIO_B), voor de knoop 'binnen-vast'. Alfa alleen in de productstroken en kistjes."""
    a = np.zeros((1024, 1024, 4), np.float32); a[..., 3] = 255
    def zet(naam, b):
        x0, y0, x1, y1 = REGIO_B[naam][0]; b = b[:y1 - y0, :x1 - x0]
        if b.shape[2] == 3: b = np.concatenate([b, np.full(b.shape[:2] + (1,), 255, np.float32)], -1)
        a[y0:y1, x0:x1] = b
    for i, f in enumerate(('zak', 'fles', 'doos', 'blik', 'flacon', 'zuivel', 'wijn', 'sterk')):
        for rij in (0, 1): zet(f'p-{f}-{rij}', productstrook(f, 100 + 10 * i + rij))
    zet('plank', plank()); zet('rail', rail()); zet('staander', staander()); zet('p-top', p_top()); zet('koel-kap', koel_kap())
    zet('achterwand', achterwand()); zet('koel-achter', achterwand(True)); zet('hout-u', hout_u()); zet('zelfscan', zelfscan()); zet('diepvries', diepvries())
    zet('kop-header', kop_header()); zet('kassa', kassa()); zet('groente', groente()); zet('brood', brood()); zet('vien', vien()); zet('kop-kist', kop_kist())
    zet('slager-waar', toonbank_waar('slager-waar')); zet('slager-voor', toonbank_voor('slager-voor')); zet('vis-waar', toonbank_waar('vis-waar', True)); zet('vis-voor', toonbank_voor('vis-voor', True))
    for i, t in enumerate(BORDEN): zet(f'bord-{i}', bord(t))
    for n, t in WANDBORDEN.items(): zet(n, wandbord(t))
    for naam, rgb in KLEUREN.items():
        x0, y0, x1, y1 = kleur_px_b(naam); a[y0:y1, x0:x1, :3] = rgb
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA').save(uit); print('binnen', uit, file=sys.stderr)

def glas(uit):
    """glas.png met alfa (eigen materiaal 'glas', BLEND): links een schuifdeurvleugel 1,2 × 2,5 m (aluminium kader, stootband, glas),
    rechts helder glas voor de pui en de vaste ruiten (licht blauwgroen, 28 % dekkend, met een zachte spiegeling)."""
    from atlas_winkel import GLAS_PX
    w, H2 = GLAS_PX; h = H2 // 2; a = np.zeros((h, w, 4), np.float32)
    yy = np.linspace(0, 1, h)[:, None]; xx = np.linspace(0, 1, w)[None, :]
    a[..., :3] = np.array((120, 140, 150), np.float32); a[..., 3] = 96 + 40 * np.clip(1 - np.abs((xx * 2.2 + yy) % 1.0 - 0.5) * 5, 0, 1)
    hw = w // 2; st = np.array(KLEUREN['staal'] + (255,), np.float32)
    k = 7; a[:, :k] = st; a[:, hw - k:hw] = st; a[:k, :hw] = st; a[h - 2 * k:, :hw] = st          # kader van de vleugel (onder breder)
    a[h // 2 - 3:h // 2 + 3, k:hw - k] = (226, 228, 230, 255)                                       # stootband op handhoogte
    a = np.concatenate([a, np.zeros((H2 - h, w, 4), np.float32)]); hekwerk(a, h, H2)
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA').save(uit); print('glas', uit, file=sys.stderr)

def main(uit, map_, meet):
    a = np.zeros((ATLAS_H, ATLAS, 3), np.float32)
    def zet(naam, b):
        x0, y0, x1, y1 = REGIO[naam][0]; a[y0:y1, x0:x1] = b[:y1 - y0, :x1 - x0]
    zet('dak', dak(meet)); zet('bardage', bardage(map_))
    zet('koelgroep', koelgroep()); zet('laaddeur', laaddeur()); zet('acrotere', acrotere()); zet('asfalt', asfalt(map_)); zet('beton', beton(map_))
    zet('gras', gras(map_)); zet('wagenhok', wagenhok()); zet('zebra', zebra(map_))
    zet('gevel-oost', gevel_oost()); zet('lamellen', lamellen()); zet('laverie', laverie()); zet('kluis', kluis()); zet('paneel', paneel())
    zet('tegelvloer', tegelvloer()); zet('dakplaat', dakplaat()); zet('deur-reserve', deur_reserve())
    for n, f in (('station-band', station_band), ('station-zij', station_zij), ('totem', totem), ('pomp', pomp), ('pomp-zij', pomp_zij),
                 ('automaat', automaat), ('jet', jet), ('was-band', was_band), ('borstel', borstel), ('kar-zij', kar_zij), ('kar-kop', kar_kop),
                 ('kar-rij', kar_rij), ('hok-bord', hok_bord)): zet(n, f())
    for naam, rgb in KLEUREN.items():
        x0, y0, x1, y1 = kleur_px(naam); a[y0:y1, x0:x1] = rgb
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(uit); print('atlas', uit, file=sys.stderr)
    binnen(os.path.join(os.path.dirname(os.path.abspath(uit)), 'binnen.png'))
    glas(os.path.join(os.path.dirname(os.path.abspath(uit)), 'glas.png'))

if __name__ == '__main__': main(sys.argv[1], sys.argv[2], sys.argv[3])
