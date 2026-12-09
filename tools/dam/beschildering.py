# python -I tools/dam/beschildering.py <uit.png> <map met ambientCG Concrete034 en Concrete043A (1K-JPG, uitgepakt)>
# Tekent de atlas van de Barrage du Temple (1024 x 1024; indeling: atlas.py). Basis: ambientCG-beton (CC0) Concrete034 (licht, jaren-50-beton)
# met de vlekken van Concrete043A als verwering; daarop met code: regenstrepen, natte waterlijn, de gevels van de centrale met hun ramen
# (aantallen en maten uit maten.py), de raamband van de cabines, damwand, stortsteen, gras, dakbedekking en effen kleuren.
import sys, os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import maten as M
from atlas import ATLAS, REGIO, KLEUREN, kleur_px

rng = np.random.default_rng(1951)            # in bedrijf sinds 1951

def grootte(naam):
    x0, y0, x1, y1 = REGIO[naam][0]; return x1 - x0, y1 - y0

def laad(map_, naam, w, h):
    im = Image.open(os.path.join(map_, naam, f'{naam}_1K-JPG_Color.jpg')).convert('RGB')
    return np.asarray(im.resize((w, h), Image.LANCZOS)).astype(np.float32)

def ruis(w, h, schaal, sterkte):
    """Zachte vlekken: grove ruis opgeblazen, naadloos (3 x 3 getegeld, het midden gebruikt), zodat tegels zonder naad aansluiten."""
    g = rng.normal(0, 1, (max(2, h // schaal), max(2, w // schaal))).astype(np.float32); g = (g - g.min()) / (np.ptp(g) + 1e-6) * 255
    im = Image.fromarray(np.tile(g, (3, 3)).astype(np.uint8)).resize((3 * w, 3 * h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(schaal / 3))
    return (np.asarray(im).astype(np.float32)[h:2 * h, w:2 * w] / 255 - 0.5) * 2 * sterkte

def strepen(a, n, lengte, sterkte, breed=(1, 3), van_boven=None):
    """Regenstrepen: staande donkere banen die naar beneden uitlopen. van_boven: rijen waar ze beginnen (standaard 0)."""
    h, w = a.shape[:2]
    for _ in range(n):
        x = int(rng.integers(0, w)); b = int(rng.integers(*breed)); y0 = int(rng.choice(van_boven)) if van_boven is not None else 0
        L = int(lengte * h * rng.uniform(0.3, 1.0)); s = sterkte * rng.uniform(0.4, 1.0)
        y1 = min(h, y0 + L); t = np.linspace(1, 0, max(1, y1 - y0))[:, None, None] ** 1.5
        a[y0:y1, x:x + b] *= 1 - s * t
    return a

def beton(map_, w, h, licht=1.0):
    a = laad(map_, 'Concrete034', w, h)
    a = a / a.mean() * np.array(KLEUREN['beton-licht'], np.float32) * licht        # op de kleur van het grijze jaren-50-beton
    vlek = laad(map_, 'Concrete043A', w, h).mean(axis=2, keepdims=True); vlek = (vlek - vlek.mean()) / (vlek.std() + 1e-6)
    a *= 1 + 0.07 * np.clip(vlek, -2, 2)                                           # verwering: de vlekken van Concrete043A
    a *= 1 + ruis(w, h, 48, 0.06)[..., None]
    return a

def band(map_):
    """Pijlers en kolkwanden: v volgt de hoogte (REGIO pijler); nat en groen onder het benedenpeil, vochtig tot het stuwpeil, droog erboven."""
    w, h = grootte('pijler'); y_o, y_b, _ = REGIO['pijler'][2]; a = beton(map_, w, h, 0.97)
    yy = y_b - (np.arange(h) + 0.5) / h * (y_b - y_o)                               # model-y per rij
    ben, stuw = M.y(M.BENEDENPEIL), M.y(M.STUWPEIL)
    nat = np.clip((ben + 0.8 - yy) / 0.8, 0, 1)                                    # onder het benedenpeil: nat, donker, groen
    vocht = np.clip((stuw + 0.3 - yy) / 1.5, 0, 1) * (1 - nat) * 0.35             # tussen de peilen: vochtvlekken
    groen = np.array(KLEUREN['onderwater'], np.float32)
    a = a * (1 - nat[:, None, None] * 0.75) + groen * nat[:, None, None] * 0.45
    a *= 1 - vocht[:, None, None] * (0.6 + ruis(w, h, 24, 0.5)[..., None])
    rij = lambda yv: int((y_b - yv) / (y_b - y_o) * h)
    a = strepen(a, 60, 0.35, 0.18, van_boven=[rij(ben + 0.8)] * 3 + [0])          # aanslag die vanaf de waterlijn naar beneden loopt
    a = strepen(a, 50, 0.5, 0.12)
    return a

def toren(map_):
    w, h = grootte('toren'); a = beton(map_, w, h)
    a = strepen(a, 140, 0.9, 0.22, breed=(1, 4))                                   # regenstrepen van het dak en de cabine naar beneden
    a = strepen(a, 40, 0.4, 0.25, breed=(2, 6), van_boven=[int(h * 0.38)])        # onder de cabine (kin) extra vuil
    return a

def wit(w, h, n_strepen=40):
    a = np.ones((h, w, 3), np.float32) * np.array(KLEUREN['wit'], np.float32)
    a *= 1 + ruis(w, h, 32, 0.035)[..., None]
    return strepen(a, n_strepen, 0.6, 0.08, breed=(1, 3))

def ramen(d, x0, y0, x1, y1, kolommen, rijen, kozijn, glas, lijn=2):
    """Een raam met stalen roeden: glas met een lichte weerspiegeling, roeden en kozijn."""
    d.rectangle((x0, y0, x1, y1), fill=kozijn)
    gx0, gy0, gx1, gy1 = x0 + lijn, y0 + lijn, x1 - lijn, y1 - lijn
    for k in range(int(gy1 - gy0) + 1):                                             # glas: boven iets lichter (lucht), onder donker
        t = k / max(1, gy1 - gy0); c = tuple(int(glas[i] * (1.35 - 0.6 * t)) for i in range(3))
        d.line(((gx0, gy0 + k), (gx1, gy0 + k)), fill=c)
    for i in range(1, kolommen):
        x = gx0 + (gx1 - gx0) * i / kolommen; d.line(((x, gy0), (x, gy1)), fill=kozijn, width=max(1, lijn // 2))
    for j in range(1, rijen):
        y = gy0 + (gy1 - gy0) * j / rijen; d.line(((gx0, y), (gx1, y)), fill=kozijn, width=max(1, lijn // 2))

def gevel(boven):
    """Bovenstroomse (boven=True) of benedenstroomse gevel van de machinehal, HAL_X over de breedte, dek tot dak over de hoogte."""
    K = 3; w, h = grootte('gevel-boven'); W, H = w * K, h * K
    x_l, x_r = M.HAL_X; h_o = M.INLAAT_DEK if boven else M.DEK_BENEDEN; h_b = M.HAL_DAK
    px = lambda X: (X - x_l) / (x_r - x_l) * W
    py = lambda hh: (h_b - hh) / (h_b - h_o) * H
    im = Image.fromarray(np.clip(wit(W, H, 80), 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    kozijn, glas, lisene = (210, 210, 204), KLEUREN['glas'], (240, 240, 236)
    d.rectangle((0, 0, W, py(h_b - M.HAL_KROONLIJST[1])), fill=(206, 206, 200))      # kroonlijst (schaduwrand eronder)
    d.rectangle((0, py(h_b - M.HAL_KROONLIJST[1]), W, py(h_b - M.HAL_KROONLIJST[1]) + K * 2), fill=(150, 150, 146))
    if boven:
        sw, sh, steek = M.HAL_RAAMSTROOK; ond = M.HAL_RAAMSTROOK_ONDER; lw, lh, lond = M.HAL_LIGGEND_BOVEN
        paar = 2 * sw + M.HAL_PENANT
        for xp in M.hal_paren():                                                  # westkant van elk paar (zelfde som als dam.py)
            d.rectangle((px(xp - (steek - paar) / 2 + 0.1), py(ond + sh + 0.3), px(xp + paar + (steek - paar) / 2 - 0.1), py(ond - 0.3)), fill=lisene)
            for xs in (xp, xp + sw + M.HAL_PENANT):
                ramen(d, px(xs), py(ond + sh), px(xs + sw), py(ond), 1, 22, kozijn, glas, lijn=K)
            xm = xp + paar / 2; ramen(d, px(xm - lw / 2), py(lond + lh), px(xm + lw / 2), py(lond), 4, 3, kozijn, glas, lijn=K)
    else:
        (o1, h1, b1), (o2, h2, b2) = M.HAL_BENEDEN_RIJEN; n1, n2 = M.HAL_RAMEN_BENEDENSTR
        for i in range(n1):
            xm = x_l + (i + 0.5) * (x_r - x_l) / n1; ramen(d, px(xm - b1 / 2), py(o1 + h1), px(xm + b1 / 2), py(o1), 4, 2, kozijn, glas, lijn=K)
        for i in range(n2):                                                     # middenrij: alleen oost van de aanbouw
            xm = M.AANBOUW_X[1] + (i + 0.5) * (x_r - M.AANBOUW_X[1]) / n2; ramen(d, px(xm - b2 / 2), py(o2 + h2), px(xm + b2 / 2), py(o2), 2, 2, kozijn, glas, lijn=K)
        yl = py(M.HAL_LUIFEL[1]); d.rectangle((0, yl - K, W, yl + 2 * K), fill=(160, 160, 155))   # richel
    for X in M.HAL_DAKDELEN_X:                                                     # regenpijpen op de naden (roestig)
        d.rectangle((px(X) - K, py(h_b - 0.4), px(X) + K, H), fill=(128, 84, 60))
    a = np.asarray(im).astype(np.float32)
    a = strepen(a, 120, 0.5, 0.07, breed=(1, 4), van_boven=[int(py(h_b - M.HAL_KROONLIJST[1]))])
    vocht = np.clip((np.arange(H) - H * 0.93) / (H * 0.07), 0, 1)[:, None, None]; a *= 1 - 0.25 * vocht    # opspattend vocht onderaan
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)

def raamband():
    """Cabine: stalen roedenramen, 8 m breed x 2 m hoog (REGIO raamband: tegel 8 m)."""
    K = 3; w, h = grootte('raamband'); W, H = w * K, h * K; im = Image.new('RGB', (W, H), KLEUREN['kozijn']); d = ImageDraw.Draw(im)
    n = 8                                                                            # 8 vakken van 1 m, elk 2 x 4 ruitjes
    for i in range(n):
        ramen(d, i * W / n + K, K * 2, (i + 1) * W / n - K, H - K * 2, 2, 4, KLEUREN['kozijn'], (52, 70, 88), lijn=K * 2)
    return im.resize((w, h), Image.LANCZOS)

def aanbouw():
    K = 3; w, h = grootte('aanbouw'); W, H = w * K, h * K
    im = Image.fromarray(np.clip(wit(W, H), 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    n, onder, (rb, rh) = M.AANBOUW_RAMEN; x_l, x_r = M.AANBOUW_X; h_o, h_b = M.DEK_BENEDEN, M.AANBOUW_DAK
    px = lambda X: (X - x_l) / (x_r - x_l) * W; py = lambda hh: (h_b - hh) / (h_b - h_o) * H
    for o in onder:
        for i in range(n):
            xm = x_l + (i + 0.5) * (x_r - x_l) / n; ramen(d, px(xm - rb / 2), py(o + rh), px(xm + rb / 2), py(o), 2, 3, (205, 205, 200), KLEUREN['glas'], lijn=K)
    d.rectangle((0, 0, W, K * 4), fill=(200, 200, 194))
    return im.resize((w, h), Image.LANCZOS)

def huisje():
    w, h = grootte('huisje'); a = np.ones((h, w, 3), np.float32) * np.array((214, 200, 170), np.float32)   # crème pleister
    a *= 1 + ruis(w, h, 16, 0.05)[..., None]; im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    ramen(d, w * 0.3, h * 0.3, w * 0.7, h * 0.62, 2, 2, (235, 235, 230), KLEUREN['glas'], lijn=2)      # één raam per 4 m
    return im

def pannen():
    w, h = grootte('pannen'); a = np.ones((h, w, 3), np.float32) * np.array((150, 70, 48), np.float32)
    a *= 1 + ruis(w, h, 8, 0.12)[..., None]
    for r in range(0, h, 6): a[r:r + 1] *= 0.7                                       # rijen pannen
    for r in range(0, h, 6):
        for x in range((r // 6 % 2) * 4, w, 8): a[r:r + 6, x:x + 1] *= 0.8
    return a

def dak():
    w, h = grootte('dak'); a = np.ones((h, w, 3), np.float32) * np.array((84, 88, 94), np.float32)
    a *= 1 + ruis(w, h, 12, 0.08)[..., None]
    for x in range(0, w, 14): a[:, x:x + 1] *= 0.85                                  # banen dakbedekking
    return a

def roest():
    w, h = grootte('roest'); a = np.ones((h, w, 3), np.float32) * np.array((128, 58, 40), np.float32)
    golf = 0.85 + 0.15 * np.sin(np.arange(w) / w * 2 * math.pi * 8)                  # damwandprofiel: 8 golven per 4 m
    a *= golf[None, :, None]; a *= 1 + ruis(w, h, 10, 0.12)[..., None]
    return strepen(a, 40, 0.8, 0.25)

def stortsteen():
    """Breuksteen: losse grijze stenen (verschoven raster met willekeurige maat en tint)."""
    w, h = grootte('stortsteen'); im = Image.new('RGB', (w, h), (70, 70, 66)); d = ImageDraw.Draw(im)
    for j in range(0, h + 12, 11):
        for i in range(-8, w + 12, 13):
            x, y = i + rng.uniform(-4, 4) + (j // 11 % 2) * 6, j + rng.uniform(-3, 3); r = rng.uniform(5, 8); g = int(rng.uniform(105, 165))
            pts = [(x + r * math.cos(t) * rng.uniform(0.7, 1.1), y + r * 0.8 * math.sin(t) * rng.uniform(0.7, 1.1)) for t in np.linspace(0, 2 * math.pi, 7)[:-1]]
            d.polygon(pts, fill=(g, g - 2, g - 8)); d.line(pts[3:5], fill=(g + 25, g + 23, g + 18), width=1)
    return im

def gras():
    w, h = grootte('gras'); a = np.ones((h, w, 3), np.float32) * np.array((98, 122, 58), np.float32)
    a *= 1 + ruis(w, h, 6, 0.12)[..., None] + ruis(w, h, 32, 0.1)[..., None]; return a

def asfalt():
    w, h = grootte('asfalt'); a = np.ones((h, w, 3), np.float32) * np.array((92, 92, 90), np.float32)
    a *= 1 + rng.normal(0, 0.06, (h, w, 1)) + ruis(w, h, 32, 0.08)[..., None]; return a

def schuif():
    """Stalen schuif (grijs), van onder (rivierbodem) tot de lip: naden, roestvlekken die naar beneden lopen, algen onderaan."""
    w, h = grootte('schuif'); a = np.ones((h, w, 3), np.float32) * np.array((128, 132, 134), np.float32)
    a *= 1 + ruis(w, h, 16, 0.06)[..., None]
    for r in range(0, h, h // 8): a[r:r + 2] *= 0.7
    a = strepen(a, 30, 0.6, 0.2, breed=(1, 3)); a[..., 0] *= 1 + 0.06 * (np.arange(h) / h)[:, None]
    nat = np.clip((np.arange(h) / h - 0.25) / 0.1, 0, 1)[:, None, None]                 # onder ± 1/4 van boven altijd onder water
    a = a * (1 - 0.5 * nat) + np.array(KLEUREN['onderwater'], np.float32) * 0.5 * nat
    return a

def raam():
    w, h = grootte('raam'); im = Image.new('RGB', (w, h), (225, 225, 220)); d = ImageDraw.Draw(im)
    ramen(d, 3, 3, w - 4, h - 4, 2, 3, (225, 225, 220), KLEUREN['glas'], lijn=3); return im

def spleet():
    w, h = grootte('spleet'); im = Image.new('RGB', (w, h), (180, 178, 170)); d = ImageDraw.Draw(im)
    ramen(d, 6, 2, w - 7, h - 3, 1, 14, (200, 200, 196), KLEUREN['glas'], lijn=2); return im

def main(uit, map_):
    atlas = Image.new('RGB', (ATLAS, ATLAS), (128, 128, 128))
    def zet(naam, a):
        im = a if isinstance(a, Image.Image) else Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
        x0, y0, x1, y1 = REGIO[naam][0]; atlas.paste(im.resize((x1 - x0, y1 - y0)), (x0, y0))
    w, h = grootte('beton'); a = beton(map_, w, h); zet('beton', strepen(a, 90, 0.7, 0.12))
    zet('pijler', band(map_)); zet('toren', toren(map_)); zet('gevel-boven', gevel(True)); zet('gevel-beneden', gevel(False))
    zet('raamband', raamband()); zet('aanbouw', aanbouw()); zet('huisje', huisje()); zet('pannen', pannen()); w, h = grootte('wit'); zet('wit', wit(w, h))
    zet('dak', dak()); zet('roest', roest()); zet('stortsteen', stortsteen()); zet('gras', gras()); zet('asfalt', asfalt()); zet('schuif', schuif())
    zet('raam', raam()); zet('spleet', spleet())
    d = ImageDraw.Draw(atlas)
    for naam, rgb in KLEUREN.items(): d.rectangle(tuple(v - (1 if k > 1 else 0) for k, v in enumerate(kleur_px(naam))), fill=rgb)
    atlas.save(uit); print('atlas', uit)

if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
