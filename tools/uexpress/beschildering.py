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

def hekwerk(a, y0, y1):
    """Dakhekwerk in rijen y0..y1 van glas.png (u = één paalafstand van 3 m, v = 5,2..6,85 m): leuning, knieregel, voetregel boven de dakrand,
    paal met schoor. Alleen het hek is dekkend, de rest doorzichtig."""
    w = a.shape[1]; hh = y1 - y0; Y = lambda y: int(y0 + (1 - (y - M.HEK['y'][0]) / (M.HEK['y'][1] - M.HEK['y'][0])) * hh)
    a[y0:y1] = 0; kl = np.array(KLEUREN['hek'] + (255,), np.float32)
    for y in (M.HEK['y'][1] - 0.03, 6.42, 6.05): a[max(y0, Y(y) - 2):Y(y) + 2] = kl
    a[Y(M.HEK['y'][1]):y1, 0:5] = kl                                              # paal
    for i in range(0, 70): yy = Y(M.HEK['y'][1] - 0.1) + int(i * (y1 - 2 - Y(M.HEK['y'][1] - 0.1)) / 70); xx = 5 + i; a[yy:yy + 3, xx:xx + 3] = kl   # schoor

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
    zet('dak', dak(meet)); zet('bardage', bardage(map_)); zet('pui', pui()); zet('deuren', deuren()); zet('logo', logo())
    zet('koelgroep', koelgroep()); zet('laaddeur', laaddeur()); zet('acrotere', acrotere()); zet('asfalt', asfalt(map_)); zet('beton', beton(map_))
    zet('gras', gras(map_)); zet('wagenhok', wagenhok()); zet('zebra', zebra(map_))
    zet('gevel-oost', gevel_oost()); zet('lamellen', lamellen()); zet('laverie', laverie()); zet('kluis', kluis()); zet('paneel', paneel())
    for naam, rgb in KLEUREN.items():
        x0, y0, x1, y1 = kleur_px(naam); a[y0:y1, x0:x1] = rgb
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(uit); print('atlas', uit, file=sys.stderr)
    glas(os.path.join(os.path.dirname(os.path.abspath(uit)), 'glas.png'))

if __name__ == '__main__': main(sys.argv[1], sys.argv[2], sys.argv[3])
