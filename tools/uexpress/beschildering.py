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
PALET = {
    'snack': [(214, 30, 36), (246, 196, 20), (236, 120, 20), (30, 80, 170), (200, 40, 120), (60, 150, 60), (240, 230, 210), (150, 40, 30)],
    'drank': [(200, 30, 30), (240, 140, 20), (40, 140, 60), (230, 230, 230), (60, 60, 160), (250, 210, 40), (120, 40, 20), (170, 210, 230)],
    'kruid': [(180, 40, 40), (220, 190, 120), (60, 90, 150), (230, 210, 60), (90, 120, 60), (240, 240, 236), (140, 90, 50), (200, 120, 40)],
    'huis':  [(240, 240, 244), (40, 110, 200), (220, 120, 170), (90, 180, 120), (250, 220, 80), (130, 70, 160), (60, 180, 200), (230, 90, 40)],
    'wijn':  [(60, 20, 30), (40, 60, 30), (110, 30, 40), (200, 170, 90), (230, 220, 180), (60, 40, 20), (150, 100, 40), (30, 30, 30)],
    'koel':  [(246, 246, 240), (40, 90, 170), (250, 220, 60), (210, 40, 40), (120, 180, 70), (240, 160, 40), (200, 200, 210), (110, 70, 40)],
}
PM_I = 192.0   # pixels per meter in de stellingvakken (256 px = 1,33 m, 384 px = 2,0 m)
def _product(d, soort, x0, x1, yb, yt, kl, r):
    """Eén facing van x0 tot x1 (px), van yb (onder) tot yt (boven): zak, fles, doos, flacon, potje."""
    if soort == 'snack':
        d.rounded_rectangle((x0, yt, x1, yb), radius=max(2, (x1 - x0) // 4), fill=kl); d.rectangle((x0 + 1, yt, x1 - 1, yt + 3), fill=tuple(min(255, c + 50) for c in kl))
        d.ellipse((x0 + (x1 - x0) * 0.25, yt + (yb - yt) * 0.35, x1 - (x1 - x0) * 0.25, yt + (yb - yt) * 0.6), fill=(250, 240, 200))
    elif soort in ('drank', 'wijn'):
        m = (x0 + x1) / 2; bw = (x1 - x0) * 0.42; hals = yt + (yb - yt) * 0.35
        d.rectangle((m - bw / 3, yt, m + bw / 3, hals), fill=kl); d.rounded_rectangle((m - bw, hals, m + bw, yb), radius=3, fill=kl)
        d.rectangle((m - bw / 3, yt, m + bw / 3, yt + 3), fill=(230, 230, 230) if soort == 'drank' else (150, 30, 30))
        lab = (250, 246, 230) if soort == 'wijn' else tuple(255 - c // 2 for c in kl); d.rectangle((m - bw, hals + (yb - hals) * 0.3, m + bw, hals + (yb - hals) * 0.65), fill=lab)
    elif soort == 'huis':
        m = (x0 + x1) / 2; d.rounded_rectangle((x0 + 1, yt + (yb - yt) * 0.12, x1 - 1, yb), radius=4, fill=kl); d.rectangle((m - 3, yt, m + 3, yt + (yb - yt) * 0.14), fill=(250, 250, 250))
    elif soort == 'koel':
        d.rectangle((x0 + 1, yt + (yb - yt) * 0.45, x1 - 1, yb), fill=kl); d.rectangle((x0 + 1, yt + (yb - yt) * 0.45, x1 - 1, yt + (yb - yt) * 0.52), fill=(255, 255, 255))
    else:   # kruidenier: dozen, pakken en blikken
        if r.random() < 0.3: d.rectangle((x0 + 1, yt + (yb - yt) * 0.45, x1 - 1, yb), fill=kl); d.line((x0 + 1, yt + (yb - yt) * 0.5, x1 - 1, yt + (yb - yt) * 0.5), fill=(200, 200, 200))
        else: d.rectangle((x0 + 1, yt + r.uniform(0, 0.25) * (yb - yt), x1 - 1, yb), fill=kl); d.rectangle((x0 + 3, yb - (yb - yt) * 0.6, x1 - 3, yb - (yb - yt) * 0.35), fill=tuple(min(255, c + 70) for c in kl))

def schap(w, h, soort, zaad, borden=7, top=2.0):
    """Gondelvak (BINNENFOTO): antraciet achterwand, ± 7 legborden, witte prijsrails met elektronische etiketten, producten in facings."""
    import random; r = random.Random(zaad); im = Image.new('RGB', (w, h), (40, 42, 46)); d = ImageDraw.Draw(im); pm = h / top
    for x in range(0, w, 6): d.line((x, 0, x, h), fill=(46, 48, 52))
    d.rectangle((0, h - int(0.12 * pm), w, h), fill=(34, 35, 38))                                   # sokkel
    lv = [0.12 + i * (top - 0.30) / borden for i in range(borden + 1)]
    for i in range(borden):
        yb, yt = h - lv[i] * pm, h - (lv[i + 1] - 0.04) * pm; x = 2
        while x < w - 4:
            kl = r.choice(PALET[soort]); fw = {'snack': r.uniform(0.16, 0.26), 'drank': r.uniform(0.08, 0.11), 'wijn': 0.085, 'huis': r.uniform(0.08, 0.13),
                                              'koel': r.uniform(0.07, 0.12)}.get(soort, r.uniform(0.07, 0.18)) * pm
            n = r.randint(2, 6 if soort != 'snack' else 3); hh = yt + (yb - yt) * r.uniform(0.0, 0.25)
            for k in range(n):
                if x + fw > w - 3: break
                _product(d, soort, int(x), int(x + fw) - 1, int(yb), int(hh), kl, r); x += fw
            x += r.uniform(0, 0.02) * pm
        ry = int(yb); d.rectangle((0, ry - 2, w, ry + 5), fill=(214, 216, 218))                          # prijsrail
        for ex in range(8, w - 12, int(0.3 * pm)): d.rectangle((ex, ry - 1, ex + 14, ry + 4), fill=(246, 246, 246)); d.line((ex + 2, ry + 1, ex + 8, ry + 1), fill=(20, 20, 20))
    d.rectangle((0, 0, 3, h), fill=(30, 31, 34)); d.rectangle((w - 4, 0, w, h), fill=(30, 31, 34))      # staanders
    a = np.asarray(im).astype(np.float32); return a * (0.86 + 0.14 * np.linspace(1, 0.7, h)[:, None, None] ** 0.5)

def koel():
    """Open koelmeubel 1,4 × 2,1 m: wit kader, verlichte legborden met zuivel, frontje met licht boven, schopplint onder."""
    w, h = grootte('koel'); a = schap(w, h, 'koel', 7, borden=5, top=2.1); im = Image.fromarray(np.clip(a * 1.25 + 10, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); pm = h / 2.1
    d.rectangle((0, 0, w, int(0.22 * pm)), fill=(236, 238, 240)); d.rectangle((0, int(0.18 * pm), w, int(0.22 * pm)), fill=(40, 110, 190))
    d.rectangle((0, h - int(0.35 * pm), w, h), fill=(226, 228, 230)); d.rectangle((0, 0, 5, h), fill=(220, 222, 224)); d.rectangle((w - 5, 0, w, h), fill=(220, 222, 224))
    return np.asarray(im).astype(np.float32)

def kop_sterk():
    """Kopstelling lokale sterkedrank (BINNENFOTO, nagetekend): boven 5 houten kistjes met 3 flessen en een vlagstrikje, daaronder legborden met
    groene likeur, amber, heldere gin met rood etiket en witte flessen; prijsrails met etiketten."""
    w, h = grootte('kop-sterk'); a = schap(w, h, 'wijn', 11, borden=6); im = Image.fromarray(a.astype(np.uint8)); d = ImageDraw.Draw(im); pm = h / 2.0
    import random; r = random.Random(5)
    lv = [0.12 + i * 1.70 / 6 for i in range(7)]; soorten = [(40, 110, 50), (150, 80, 20), (232, 236, 236), (222, 226, 228), (170, 90, 30), (60, 120, 40)]
    for i in range(6):
        yb, yt = h - lv[i] * pm - 3, h - (lv[i + 1] - 0.05) * pm; d.rectangle((4, yt - 4, w - 4, yb), fill=(36, 38, 42)); n = 7; fw = (w - 8) / n
        for k in range(n): _product(d, 'wijn', int(4 + k * fw), int(4 + (k + 1) * fw) - 1, int(yb), int(yt), soorten[i], r)
        if i in (2, 3): [d.rectangle((int(4 + k * fw + fw * 0.3), int(yb - (yb - yt) * 0.45), int(4 + k * fw + fw * 0.7), int(yb - (yb - yt) * 0.25)), fill=(190, 40, 40)) for k in range(n)]
        d.rectangle((0, int(yb), w, int(yb) + 6), fill=(214, 216, 218))
    for k in range(5):                                                                              # kistjes bovenop (boven 1,82 m)
        x0 = 4 + k * (w - 8) / 5; x1 = x0 + (w - 8) / 5 - 3; y0 = 0; y1 = int(0.2 * pm)
        d.rectangle((x0, y0, x1, y1), fill=(176, 130, 86)); d.rectangle((x0 + 3, y0 + 4, x1 - 3, y1 - 3), fill=(60, 44, 32))
        for j, c in enumerate(((40, 140, 50), (210, 40, 40), (240, 210, 40))): xm = x0 + 6 + j * (x1 - x0 - 10) / 3; d.rectangle((xm, y0 + 8, xm + 5, y1 - 4), fill=c)
        d.line((x0, y0 + 2, x0 + 10, y0 + 10), fill=(30, 60, 160), width=2); d.line((x0 + 2, y0 + 2, x0 + 12, y0 + 10), fill=(230, 30, 30), width=2)
    return np.asarray(im).astype(np.float32)

def kop_a():
    w, h = grootte('kop-a'); a = schap(w, h, 'kruid', 23, borden=5); im = Image.fromarray(a.astype(np.uint8)); d = ImageDraw.Draw(im); pm = h / 2.0
    d.rectangle((10, int(0.05 * pm), w - 10, int(0.3 * pm)), fill=(226, 0, 26)); f = font(int(0.13 * pm)); t = 'PROMO'; tw = d.textlength(t, font=f)
    d.text(((w - tw) / 2, int(0.08 * pm)), t, font=f, fill=(255, 255, 255)); return np.asarray(im).astype(np.float32)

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

def groente():
    """Bovenkant groente-eiland (2,4 × 1,2 m): kratten van 0,6 × 0,6 met fruit en groente."""
    w, h = grootte('groente'); im = Image.new('RGB', (w, h), (150, 110, 70)); d = ImageDraw.Draw(im); pm = w / 2.4
    import random; r = random.Random(9); vul = [(230, 120, 20), (200, 30, 30), (120, 180, 40), (240, 210, 50), (170, 120, 70), (230, 100, 40), (80, 140, 50), (140, 30, 60)]
    for i in range(4):
        for j in range(2):
            x0, y0 = i * 0.6 * pm, j * 0.6 * pm; d.rectangle((x0 + 2, y0 + 2, x0 + 0.6 * pm - 2, y0 + 0.6 * pm - 2), fill=(120, 86, 54)); kl = vul[(i + 4 * j) % len(vul)]
            for _ in range(70):
                cx, cy = x0 + r.uniform(8, 0.6 * pm - 8), y0 + r.uniform(8, 0.6 * pm - 8); rr = r.uniform(4, 7)
                d.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), fill=tuple(int(c * r.uniform(0.8, 1.1)) for c in kl))
    return np.asarray(im).astype(np.float32)

def groente_wand():
    w, h = grootte('groente-wand'); a = groente(); im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((w, h)); d = ImageDraw.Draw(im)
    for k in (h // 3, 2 * h // 3): d.rectangle((0, k - 2, w, k + 1), fill=(110, 80, 50))
    d.rectangle((0, h - 6, w, h), fill=(80, 60, 40)); return np.asarray(im).astype(np.float32)

def toonbank(w, h, lengte, vis=False):
    """Voorkant vers-toonbank (1,25 m hoog): onder een paneel, boven de glazen vitrine met de waar (vlees/charcuterie/traiteur of vis op ijs)."""
    im = Image.new('RGB', (w, h), (60, 46, 36) if not vis else (60, 80, 100)); d = ImageDraw.Draw(im); pm = w / lengte
    yv = int(h * (1 - 0.85 / 1.25)); d.rectangle((0, yv, w, yv + 2), fill=(220, 220, 220)); d.rectangle((0, h - 4, w, h), fill=(30, 30, 30))
    d.rectangle((0, 0, w, yv), fill=(236, 240, 242) if vis else (226, 222, 214))
    import random; r = random.Random(13 if vis else 17); x = 2
    while x < w - 4:
        bw = r.uniform(0.35, 0.6) * pm; kl = r.choice([(170, 140, 150), (240, 130, 90), (230, 230, 225)] if vis else [(170, 40, 40), (200, 70, 70), (220, 150, 120), (150, 90, 60), (230, 200, 120), (120, 160, 70), (240, 220, 200)])
        d.rounded_rectangle((x, 2, x + bw - 2, yv - 2), radius=3, fill=kl); x += bw
    if not vis:
        for k in range(1, int(lengte / 2.0)): d.line((k * 2.0 * pm, yv, k * 2.0 * pm, h), fill=(40, 30, 24), width=2)
    return np.asarray(im).astype(np.float32)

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

def vien():
    w, h = grootte('vien'); a = toonbank(w, h, 2.0); im = Image.fromarray(a.astype(np.uint8)); d = ImageDraw.Draw(im)
    import random; r = random.Random(31); yv = int(h * (1 - 0.85 / 1.25))
    d.rectangle((2, 2, w - 2, yv - 2), fill=(236, 226, 206))
    for k in range(40): x, y = r.uniform(4, w - 20), r.uniform(6, yv - 14); d.chord((x, y, x + 16, y + 10), 180, 360, fill=(214, 150, 60))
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
        for _ in range(30): x, y = r.uniform(8, w - 30), r.uniform(y0 + 2, y1 - 18); d.rectangle((x, y, x + 22, y + 16), fill=r.choice(PALET['koel']))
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

def binnen(uit):
    """binnen.png: de atlas van het interieur (REGIO_B), voor de knoop 'binnen-vast'."""
    a = np.zeros((1024, 1024, 3), np.float32)
    def zet(naam, b):
        x0, y0, x1, y1 = REGIO_B[naam][0]; a[y0:y1, x0:x1] = b[:y1 - y0, :x1 - x0]
    for naam, soort, zaad in (('schap-snack', 'snack', 1), ('schap-drank', 'drank', 2), ('schap-kruid', 'kruid', 3), ('schap-huis', 'huis', 4), ('wijn', 'wijn', 5)):
        w, h = grootte(naam); zet(naam, schap(w, h, soort, zaad))
    zet('koel', koel()); zet('kop-sterk', kop_sterk()); zet('kop-a', kop_a()); zet('hout-u', hout_u())
    zet('groente', groente()); zet('groente-wand', groente_wand()); w, h = grootte('slager'); zet('slager', toonbank(w, h, 11.0)); w, h = grootte('vis'); zet('vis', toonbank(w, h, 3.0, True))
    zet('brood', brood()); zet('vien', vien()); zet('kassa', kassa()); zet('zelfscan', zelfscan()); zet('diepvries', diepvries())
    for i, t in enumerate(BORDEN): zet(f'bord-{i}', bord(t))
    for n, t in WANDBORDEN.items(): zet(n, wandbord(t))
    for naam, rgb in KLEUREN.items():
        x0, y0, x1, y1 = kleur_px_b(naam); a[y0:y1, x0:x1] = rgb
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(uit); print('binnen', uit, file=sys.stderr)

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
    for naam, rgb in KLEUREN.items():
        x0, y0, x1, y1 = kleur_px(naam); a[y0:y1, x0:x1] = rgb
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(uit); print('atlas', uit, file=sys.stderr)
    binnen(os.path.join(os.path.dirname(os.path.abspath(uit)), 'binnen.png'))
    glas(os.path.join(os.path.dirname(os.path.abspath(uit)), 'glas.png'))

if __name__ == '__main__': main(sys.argv[1], sys.argv[2], sys.argv[3])
