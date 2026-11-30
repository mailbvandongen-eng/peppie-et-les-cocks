# python tools/drank/kronenbourg-textuur.py <map met de ruwe productfoto's>
# Maakt de texturen en de flesprofielen voor tools/drank/kronenbourg.py uit de productfoto's (die zelf buiten de repo blijven):
#   kronenbourg-fles.jpg       atlas 1024 px van de Kronenbourg-fles 33 cl: glas rondom, halsetiket rondom, dop
#   kronenbourg-1664-fles.jpg  atlas 1024 px van de 1664-fles 25 cl: glas rondom, kegeletiket rondom, dop
#   kronenbourg-panier.jpg     atlas 1024 px van de kartonnen draagmand: voor, achter, kopkanten, onderkant, binnenkant
#   kronenbourg-profiel.json   de omtrek van beide flessen (straal per hoogte), de onderrand van het 1664-etiket, de gaten in de bodem
# Foto's (Open Food Facts, product 3080216039763 en 3080216025018; hellobier.nl):
#   off-panier-1/2 (voor/achter), -3 (schuin, met de losse fles), -5 (onder), -6 (boven), -7/-8 (kopkanten),
#   off-1664-25cl-3080216025018-4 (fabrikantbeeld 1664: de druppels op het glas en de doprand), hellobier-1664 (de winkelfoto: omtrek en etiket)
#
# GLAS. Een fles wordt "uitgerold": een punt op hoek th (0 = voorkant) op hoogte h komt uit de foto op x = midden + straal x sin(th).
# De foto zelf gaat NIET op de fles (dan draaien de glimstrepen van de fotostudio mee en houdt het beeld halverwege de zijkant op).
# Het glas is: één kleur per hoogte (de mediaan van de foto, zonder glimstrepen) x fijne tekening. De fijne tekening is rondom een
# naadloos herhaald veld druppels (uit een strook van de foto zonder reliëf, niet gespiegeld); bij de Kronenbourg-fles loopt dat
# vooraan vloeiend over in het wapen in reliëf van de foto (de foto gedeeld door zijn eigen vage versie: alleen de randjes blijven),
# bij de 1664-fles staan de cijfers 1 6 6 4 rondom in reliëf (getekend: de foto's tonen er maar twee).
# ETIKET Kronenbourg: voorkant uit de voorkantfoto, de zijkanten uit de kopkantfoto (twee flessen van opzij), recht achter
# (± 22 graden, op geen enkele foto te zien) het witte papier van het etiket met de goudrand. Loopt rondom.
# ETIKET 1664: het etiket van de winkelfoto van hellobier.nl ("La Première Bière Française", Kronenbourg boven 1664). Die foto is
# 500 px; het etiket is daarom opnieuw getekend naar die foto (maten en kleuren eruit gemeten), met de cijfers "1664" in Bodoni vet
# cursief (het cijferbeeld van 1664). Achterop een wit vlak met de streepjescode (EAN 3080216025018, zelf gezet). Om de kegel gelegd met de
# ronding teruggerekend: een punt op x mm van het midden van het etiket ligt op hoek x / straal(hoogte).
import sys, os, json, math
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

FOTO = sys.argv[1]; HIER = os.path.dirname(os.path.abspath(__file__))
CONTROLE = sys.argv[2] if len(sys.argv) > 2 else None      # map voor controlebeelden (buiten de repo)
def lees(naam): return np.asarray(Image.open(os.path.join(FOTO, naam)).convert('RGB')).astype(np.float32)
def bewaar(a, naam, q=90, map_=HIER): Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(os.path.join(map_, naam), quality=q, subsampling=0); print('geschreven', naam, a.shape)
def haal(img, X, Y):
    X, Y = np.broadcast_arrays(np.asarray(X, np.float32), np.asarray(Y, np.float32))
    return cv2.remap(img, np.ascontiguousarray(X), np.ascontiguousarray(Y), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
def glad(v, n):
    k = np.ones(n) / n; p = np.pad(v, n // 2, mode='edge'); return np.convolve(p, k, mode='valid')[:len(v)]
def zacht(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def lettertype(naam, px):
    for map_ in (os.environ.get('WINDIR', 'C:/Windows') + '/Fonts', '/usr/share/fonts/truetype/liberation', '/usr/share/fonts'):
        p = os.path.join(map_, naam)
        if os.path.exists(p): return ImageFont.truetype(p, int(px))
    raise SystemExit('lettertype niet gevonden: ' + naam)

def omtrek(img, drempel=243):
    """Silhouet tegen wit: geeft y0, en per rij het midden en de halve breedte (pixels)."""
    m = img.min(axis=2) < drempel; rijen = np.where(m.sum(1) > 3)[0]; y0, y1 = rijen[0], rijen[-1]
    L = np.zeros(y1 - y0 + 1); R = np.zeros(y1 - y0 + 1)
    for i, y in enumerate(range(y0, y1 + 1)):
        xx = np.where(m[y])[0]; L[i], R[i] = (xx[0], xx[-1]) if len(xx) else (0, 0)
    # een wit etiket tot aan de rand hapt een stuk uit het silhouet: de fles is rond, dus de as is één rechte lijn (de mediaan)
    # en de halve breedte is per rij de grootste van links en rechts
    c = float(np.median((L + R) / 2)); half = np.maximum(c - L, R - c) + 0.5
    return y0, np.full(len(L), c), glad(half, 9)

def rdp(P, tol):
    """Minder punten op een lijn (Ramer-Douglas-Peucker)."""
    if len(P) < 3: return P
    a, b = np.array(P[0]), np.array(P[-1]); d = b - a; n = np.hypot(*d) or 1
    afst = [abs(d[0] * (p[1] - a[1]) - d[1] * (p[0] - a[0])) / n for p in P]; i = int(np.argmax(afst))
    if afst[i] <= tol: return [P[0], P[-1]]
    return rdp(P[:i + 1], tol)[:-1] + rdp(P[i:], tol)

SINMAX = math.sin(math.radians(80))   # tot hier is een foto bruikbaar; verder naar de rand zie je het glas te schuin
def rol_uit(img, y0, mid, half, f0, f1, breed, hoog, th0=-180.0, th1=180.0, f_naar=None):
    """Rol de fles uit: kolommen = hoek th0..th1 (graden), rijen = deel van de hoogte f0..f1 (0 = bovenkant).
    Alleen de voorste helft is echt; wat erachter ligt (|th| > 80) is onbruikbaar en wordt door de aanroeper niet gebruikt."""
    n = len(half); th = np.radians(th0 + (th1 - th0) * (np.arange(breed) + 0.5) / breed); f = f0 + (f1 - f0) * (np.arange(hoog) + 0.5) / hoog
    if f_naar is not None: f = f_naar(f)
    yi = np.clip(f * (n - 1), 0, n - 1); c = np.interp(yi, np.arange(n), mid); h = np.interp(yi, np.arange(n), half)
    s = np.clip(np.sin(th), -SINMAX, SINMAX)
    return haal(img, c[:, None] + h[:, None] * s[None, :], (y0 + yi)[:, None])

def naadloos(veld):
    """Maak een veld herhaalbaar zonder naad en zonder spiegelen: naar de randen toe vloeit het over in zichzelf, een half veld verschoven."""
    h, w = veld.shape[:2]; rol = np.roll(veld, (h // 2, w // 2), (0, 1))
    m = zacht((np.maximum(np.abs(np.linspace(-1, 1, h))[:, None], np.abs(np.linspace(-1, 1, w))[None, :]) - 0.55) / 0.35)
    return veld * (1 - m) + rol * m

def glas_rondom(img, y0, mid, half, hoog, band, kleur=None, f_naar=None, dicht=None, voor=None, breed=1024):
    """Het glas rondom (kolommen -180..180 graden, rijen = hoogte): kleur per hoogte x fijne tekening (zie het kopje).
    band = (f0, f1): de strook zonder reliëf waar de druppels vandaan komen; kleur = de kleur waar de fles gemiddeld op uitkomt;
    dicht = (rij0, rij1): daar zit een etiket overheen; voor = (f0, f1): op die hoogte het reliëf van de foto vooraan laten zien."""
    foto = rol_uit(img, y0, mid, half, 0, 1, breed, hoog, f_naar=f_naar)
    thd = -180 + 360 * (np.arange(breed) + 0.5) / breed; a = np.abs(thd)
    rij = np.median(foto[:, (a > 12) & (a < 55)], axis=1)
    if dicht: r0, r1 = dicht; t = np.linspace(0, 1, r1 - r0)[:, None]; rij[r0:r1] = rij[r0 - 5:r0 - 1].mean(0) * (1 - t) + rij[r1 + 1:r1 + 5].mean(0) * t
    rij = cv2.GaussianBlur(rij[:, None, :], (1, 0), sigmaX=0.1, sigmaY=hoog / 18)[:, 0, :]
    gem = np.median(rij[int(0.3 * hoog):int(0.95 * hoog)], axis=0); rij = 0.45 * rij + 0.55 * gem      # licht en donker per hoogte: voor de helft
    if kleur is not None: rij = rij * (np.array(kleur, np.float32) / gem)
    grijs = foto.mean(2); fijn = grijs / np.maximum(1, cv2.GaussianBlur(grijs, (0, 0), 11))            # alleen de randjes: reliëf en druppels
    b = naadloos(fijn[int(band[0] * hoog):int(band[1] * hoog), a < 36])
    b = cv2.resize(b, (breed // 4, max(8, int(b.shape[0] * (breed / 4) / b.shape[1]))), interpolation=cv2.INTER_AREA)
    hb_, wb_ = b.shape; b = b / cv2.GaussianBlur(np.tile(b, (3, 3)), (0, 0), 25)[hb_:2 * hb_, wb_:2 * wb_]                # geen lichte en donkere banen in het veld
    tegel = np.tile(b, (hoog // b.shape[0] + 1, 4))[:hoog, :breed] ** 0.18          # de druppels rustiger: het veld herhaalt zich
    w = np.ones((hoog, breed), np.float32)
    if voor:   # buiten de hoogte van het reliëf geen foto: daar zitten de ringen van hals en bodem, die lopen rondom en niet alleen vooraan
        f = (np.arange(hoog) + 0.5) / hoog; wv = zacht((f - voor[0]) / 0.03) * zacht((voor[1] - f) / 0.03); w = 1 - wv[:, None] * (1 - zacht((a - 46) / 26))[None, :]
    return rij[:, None, :] * np.clip(fijn * (1 - w) + tegel * w, 0.7, 1.4)[..., None], rij

def is_groen(p): return (p[..., 1] > p[..., 0] + 18) & (p[..., 1] > p[..., 2] + 18)
def prof_mm(half, W, H, D, dop):
    """De omtrek in mm: [(mm onder de bovenkant, straal)]. De foto's maken de hals iets te smal; bijgesteld tot de dop klopt."""
    n = len(half); boven = dop / (2 * np.max(half[int(0.008 * n):int(0.035 * n)]) / W * D / 2); P = []
    for i in range(0, n, 2):
        f = i / (n - 1); r = half[i] / W * D / 2
        if f < 0.4: r *= 1 + (boven - 1) * (1 - f / 0.4)
        P.append((f * H, r))
    return P
rond2 = lambda P: [(round(float(h), 2), round(float(r), 2)) for h, r in P]
profiel = {}

# ============================== 1. Kronenbourg-fles 33 cl ==============================
# De losse fles op off-panier-3; maat: 60,5 mm breed, 215 mm hoog, dop 29 mm (zie het kopje in kronenbourg.py)
p3 = lees('off-panier-3.jpg')[480:2260, 1830:2360]
y0, mid, half = omtrek(p3); n = len(half); W = np.percentile(half, 99.5)
H_K, D_K = 215.0, 60.5
PK = prof_mm(half, W, H_K, D_K, 29.0)
profiel['kronenbourg'] = {'hoogte': H_K, 'diameter': D_K, 'fijn': rond2(rdp(PK, 0.18)), 'grof': rond2(rdp(PK, 0.3))}
# het halsetiket: gemeten op de voorkantfoto (recht van voren, dop 243 px = 29,3 mm): van 19,5 tot 64,3 mm onder de bovenkant
ET_H = (19.7, 64.0); ET_R = (13.4, 17.9)       # mm onder de bovenkant; straal boven/onder
A = np.zeros((1024, 1024, 3), np.float32)
# de kleur van het glas: de mediaan van het lijf van de losse fles op de foto (96, 126, 45)
KLEUR_K = np.median(p3[900:1500, 150:380].reshape(-1, 3), axis=0) * 1.1     # iets lichter: de foto is van achteren doorgelicht, het spel licht van voren
# (controle 30-11) met alleen de mediaan oogde de fles in het spel dof olijfgroen ("klei"); de fotostudio laat het bier erdoor
# oplichten, dat geeft het heldere geelgroen. Daarom verzadigder: (106, 139, 50) wordt (81, 114, 25), even licht als het oude
# glas met metallic 0,25 in het spel, maar zuiver flessengroen. (Lichter, het middengroen van de foto (117, 165, 36), werd in de
# testbank fel limoen: de foto is doorgelicht, het spel belicht van voren.)
KLEUR_K = (KLEUR_K.mean() + (KLEUR_K - KLEUR_K.mean()) * 1.35) * 0.75
glas, rij_k = glas_rondom(p3, y0, mid, half, 640, (0.34, 0.50), kleur=KLEUR_K, voor=(0.52, 0.83), dicht=(int(ET_H[0] / H_K * 640) - 2, int(ET_H[1] / H_K * 640) + 3))
A[0:640] = glas
p1 = lees('off-panier-1.jpg'); p7 = lees('off-panier-7.jpg')
# de schuine kartonrand loopt op de kopkantfoto over de etiketten: die dunne lijn weghalen (invullen vanuit de omgeving)
m7 = np.zeros(p7.shape[:2], np.uint8)
for k, d in ((-0.86945, 1913.38), (0.86980, 662.685)): cv2.line(m7, (int(round(k * 715 + d)), 715), (int(round(k * 1280 + d)), 1280), 255, 11)   # x = k*y + d, gemeten op de foto
p7s = cv2.inpaint(np.clip(p7, 0, 255).astype(np.uint8), m7, 3, cv2.INPAINT_NS).astype(np.float32)
S1 = 243 / 29.3                                # pixels per mm op de foto's (dop 243 px)
ZIJ0, ZIJ1 = 22.0, 140.0                       # zo ver is een fles van opzij bruikbaar (graden vanaf zijn voorkant)
def etiket_k(breed, hoog):
    thd = (-180 + 360 * (np.arange(breed) + 0.5) / breed)[None, :]; th = np.radians(thd)
    t = ((np.arange(hoog) + 0.5) / hoog)[:, None]; h = ET_H[0] + (ET_H[1] - ET_H[0]) * t; r = (ET_R[0] + (ET_R[1] - ET_R[0]) * t) * 0.985
    voor = haal(p1, 1758.5 + r * np.sin(th) * S1, 570 + h * S1)
    c = np.cos(np.radians(np.clip(np.abs(thd), ZIJ0, ZIJ1)))
    links = haal(p7s, 1526 + r * c * S1, 516 + h * S1)        # th < 0: de voorste fles van opzij (voorkant naar rechts)
    rechts = haal(p7s, 1057.5 - r * c * S1, 516 + h * S1)     # th > 0: de achterste fles van opzij (voorkant naar links)
    zij = np.where((thd < 0)[..., None] & np.ones_like(links, bool), links, rechts)
    w = zacht((np.abs(thd) - 38) / 14)[..., None] * np.ones((hoog, 1, 1))
    uit = voor * (1 - w) + zij * w
    # Wat geen foto laat zien: recht achter (voorbij 158 graden) en de onderste achterhoek van elke zijkant (daar staat op de
    # kopkantfoto het schuine karton voor). Daar komt het papier van het etiket zelf: per kant en per hoogte de kleur van het
    # zichtbare achterste stuk (rood of wit, met de goudrand; de kleine letters en de streepjescode vallen weg). Achter komen de
    # twee kanten tegen elkaar: de naad van het etiket.
    yy = 516 + h * S1 * np.ones_like(th); xl = 1526 + r * c * S1; xr = 1057.5 - r * c * S1
    weg = np.where(thd < 0, xl <= 0.86980 * yy + 662.685 + 8, xr >= -0.86945 * yy + 1913.38 - 8) | (np.abs(thd) > ZIJ1 - 2)
    weg &= np.abs(thd) > 60; a = np.abs(thd[0]); vk = uit[:, a < 30].reshape(-1, 3); WIT_ET = np.median(vk[vk.min(1) > 205], axis=0)
    for kant in (-1, 1):
        k = (thd[0] * kant > 0); zicht = np.where((weg[:, k & (a > 62)])[..., None], np.nan, uit[:, k & (a > 62)]); pap = np.nanmedian(zicht, axis=1)
        for i in range(1, hoog):
            if np.isnan(pap[i]).any(): pap[i] = pap[i - 1]
        # per hoogte is het papier rood of wit (twee effen kleuren, geen strepen); alleen de goudrand onderaan blijft zoals hij is
        isr = (pap[:, 0] > 1.6 * pap[:, 1]); isr = cv2.medianBlur(isr.astype(np.uint8)[:, None].repeat(3, 1) * 255, 9)[:, 1] > 127; vast = pap.copy()
        pap[isr] = np.median(vast[isr], axis=0) if isr.any() else pap[isr]; pap[~isr] = WIT_ET; pap[-9:] = vast[-9:]                                   # het wit van de voorkant (de zijkant is op de foto grijzer: schaduw)
        m = cv2.GaussianBlur((weg & k[None, :]).astype(np.float32), (0, 0), 2.0)[..., None]; uit = uit * (1 - m) + pap[:, None, :] * m
    # de bovenrand: de flessen op de kopkantfoto hellen iets, daardoor komt daar een randje glas mee; de bovenste rijen krijgen de kleur van de rij eronder
    zij_ = np.abs(thd[0]) > 45; uit[:14, zij_] = uit[14:15, zij_]
    return uit
A[640:896] = etiket_k(1024, 256)
# dop: bovenkant uit het bovenaanzicht (off-panier-6), de rand uit de voorkant
p6 = lees('off-panier-6.jpg'); u = (np.arange(128) + 0.5) / 128 * 2 - 1
# (controle 30-11) midden en straal van de opdruk nagemeten (de ring is rond, Ø 194 px): het oude vak stond 13 px links-onder het
# midden, daardoor liep de rode rand maar aan één kant
A[896:1024, 0:128] = haal(p6, 665 + 132 * u[None, :], 1470 + 132 * u[:, None])
rand = haal(p1, 1758.5 + np.zeros((40, 1)), (572 + np.arange(40) * 1.45)[:, None])
rand = 255 - (255 - rand) * 0.4     # (controle 30-11) de kroonkurk is wit gelakt; op de foto staat de rand grijs in de schaduw (180 wordt 225), de lichtband blijft
A[896:1024, 128:256] = cv2.resize(rand, (128, 128), interpolation=cv2.INTER_LINEAR)
A[896:1024, 256:384] = rij_k[600:630].mean(0) * 0.7     # onderkant: donkerder glas
bewaar(A, 'kronenbourg-fles.jpg')

# ============================== 2. 1664-fles 25 cl ==============================
# Omtrek: de winkelfoto van hellobier.nl (500 px). Maat: 196 mm hoog, 56,5 mm breed (zie het kopje in kronenbourg.py).
hb = lees('hellobier-1664.jpg'); yb, midb, halfb = omtrek(hb, 240); nb = len(halfb); Wb = np.percentile(halfb, 99.5)
H_6, D_6 = 196.0, 56.5
P6 = prof_mm(halfb, Wb, H_6, D_6, 29.0)
o4 = lees('off-1664-25cl-3080216025018-4.jpg'); yo, mido, halfo = omtrek(o4); no = len(halfo)
rug = lambda half: (int(0.5 * len(half)) + int(np.argmax(glad(half, 21)[int(0.5 * len(half)):int(0.75 * len(half))]))) / (len(half) - 1)
rug_b, rug_o = rug(halfb), rug(halfo)
naar_o = lambda f: np.interp(f, [0, 0.035, rug_b, 1], [0, 0.03, rug_o, 1])     # hoogte op de winkelfles -> hoogte op het fabrikantbeeld
mm6 = H_6 / (nb - 1)                                                            # mm per pixel op de winkelfoto
B = np.zeros((1024, 1024, 3), np.float32)
# de kleur van het glas: tussen het donkere en het lichte groen van de winkelfoto (5,122,22 en 96,177,67) en het fabrikantbeeld (49,97,40)
KLEUR_6 = np.array([45, 125, 38], np.float32)
glas6, rij_6 = glas_rondom(o4, yo, mido, halfo, 640, (0.52, 0.615), kleur=KLEUR_6, f_naar=naar_o)
# de cijfers 1 6 6 4 in reliëf rondom (de foto's tonen "1" links en "6" rechts van het midden: 77 graden uit elkaar; rondom is dat
# vier cijfers op 90 graden), van 68 tot 85 % van de hoogte, schuin gezet (Bodoni cursief lijkt op het cijferbeeld van 1664)
def relief_cijfers(hoog, breed=1024):
    pxmm_y = hoog / H_6; pxmm_x = breed / (math.pi * D_6 * 0.95); ch = 0.17 * H_6        # cijferhoogte in mm
    s = 6.0; f = lettertype('BOD_I.TTF', ch * s * 1.38); M = np.zeros((hoog, breed), np.float32)
    for teken, th in zip('1664', (-50, 40, 130, 220)):
        bb = f.getbbox(teken); im = Image.new('L', (bb[2] - bb[0] + 40, bb[3] - bb[1] + 40), 0); ImageDraw.Draw(im).text((20 - bb[0], 20 - bb[1]), teken, font=f, fill=255)
        a = np.asarray(im, np.float32) / 255; k = np.ones((int(1.5 * s), int(1.5 * s)), np.uint8)
        lijn = cv2.dilate(a, k) - cv2.erode(a, k)                                        # de omtrek van het cijfer: een opliggend randje van 1,5 mm
        lijn = cv2.resize(lijn, (max(2, int(a.shape[1] / s * pxmm_x)), max(2, int(a.shape[0] / s * pxmm_y))), interpolation=cv2.INTER_AREA)
        cx = int(((th + 180) % 360) / 360 * breed); cy = int(0.765 * hoog); hh, ww = lijn.shape
        for i in range(ww):
            x = (cx - ww // 2 + i) % breed; ya = cy - hh // 2; M[ya:ya + hh, x] = np.maximum(M[ya:ya + hh, x], lijn[:, i])
    M = cv2.GaussianBlur(M, (0, 0), 1.2); gx = cv2.Sobel(M, cv2.CV_32F, 1, 0, ksize=3); gy = cv2.Sobel(M, cv2.CV_32F, 0, 1, ksize=3)
    return np.clip(1 + 0.10 * M - 0.55 * (gx * 0.6 + gy), 0.62, 1.5)                     # licht van linksboven: lichte en donkere kant van het randje
B[0:640] = glas6 * relief_cijfers(640)[..., None]

# ---- het etiket: getekend naar de winkelfoto (maten in pixels van die foto, omgerekend naar mm onder de bovenkant van de fles) ----
def y_mm(y): return (y - yb) * mm6
ET6_BOVEN = y_mm(66.0)                                                           # bovenrand (de zilveren band)
# de onderrand per hoek: in het midden een boog omhoog (daar zie je het glas), een punt omlaag op ± 50 graden, naar achteren weer hoger
RAND6 = [(0, y_mm(231.5)), (15, y_mm(233.0)), (30, y_mm(239.5)), (42, y_mm(245.5)), (50, y_mm(247.5)), (60, y_mm(245.0)), (75, y_mm(240.5)), (95, y_mm(237.5)), (180, y_mm(236.5))]
ET6_MAX = y_mm(247.5) + 0.6
hs6 = np.array([h for h, r in P6]); rs6 = np.array([r for h, r in P6])
def r6(h): return np.interp(h, hs6, rs6) + 0.3
def onder6(th): return np.interp(np.abs(th), [a for a, _ in RAND6], [h for _, h in RAND6])
S = 20.0                                                                         # pixels per mm van de tekening
TH_, TB_ = int((ET6_MAX - ET6_BOVEN) * S) + 2, int(2 * 62 * S)                   # hoog, breed (± 62 mm van het midden)
Yp = lambda y: (y_mm(y) - ET6_BOVEN) * S                                         # y op de winkelfoto -> pixels van de tekening
ZILVER, WIT, ROOD, NAVY, INKT = (205, 210, 218), (240, 244, 250), (214, 48, 34), (22, 30, 78), (15, 15, 20)
def blauw_vlak():
    y = (np.arange(TH_) / S)[:, None] * np.ones((1, TB_)); x = (np.arange(TB_) - TB_ / 2)[None, :] / S * np.ones((TH_, 1)); Hm = ET6_MAX - ET6_BOVEN
    licht = np.exp(-((y - 0.52 * Hm) / (0.42 * Hm)) ** 2) * (0.55 + 0.45 * np.exp(-(x / 30) ** 2))   # donkerblauw boven en onder, lichter in het midden (winkelfoto)
    im = Image.fromarray((np.array([6, 22, 92], np.float32) + licht[..., None] * np.array([6, 62, 96], np.float32)).astype(np.uint8)); d = ImageDraw.Draw(im)
    d.rectangle([0, Yp(66.0), TB_, Yp(70.6)], fill=ZILVER); d.line([0, Yp(70.6), TB_, Yp(70.6)], fill=(120, 130, 150), width=2)   # de zilveren band bovenaan
    return im, d
def tekst_midden(d, x, y, tekst, f, kleur, spatie=0.0):
    """Tekst met het midden op (x, y) pixels; spatie = extra ruimte tussen de letters (pixels)."""
    b = [d.textlength(c, font=f) for c in tekst]; tot = sum(b) + spatie * (len(tekst) - 1); px = x - tot / 2; bb = f.getbbox('H'); py = y - (bb[1] + bb[3]) / 2
    for c, w in zip(tekst, b): d.text((px, py), c, font=f, fill=kleur); px += w + spatie
def ean13(code):
    L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011']
    G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111']
    R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100']
    par = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'][int(code[0])]
    return '101' + ''.join((L if p == 'L' else G)[int(c)] for c, p in zip(code[1:7], par)) + '01010' + ''.join(R[int(c)] for c in code[7:]) + '101'
def teken_voor():
    im, d = blauw_vlak(); cx = TB_ / 2; yc = Yp(167.5)
    # het kruis: twee rode balken met een witte rand, achter het ovaal; ze houden op bij de rand van het kruisvak (55 x 40 mm)
    kr = Image.new('RGBA', im.size, (0, 0, 0, 0)); dk = ImageDraw.Draw(kr)
    for sx in (1, -1):
        a, b = (cx - sx * 34 * S, yc - 24.7 * S), (cx + sx * 34 * S, yc + 24.7 * S)
        dk.line([a, b], fill=WIT + (255,), width=int(9.6 * S)); dk.line([a, b], fill=ROOD + (255,), width=int(8.0 * S))
    vak = Image.new('L', im.size, 0); ImageDraw.Draw(vak).rectangle([cx - 27.5 * S, yc - 20.0 * S, cx + 27.5 * S, yc + 20.0 * S], fill=255)
    im.paste(kr, (0, 0), Image.composite(kr.split()[3], Image.new('L', im.size, 0), vak))
    f_klein = lettertype('GARA.TTF', 3.1 * S); f_kleiner = lettertype('GARA.TTF', 2.5 * S)
    for yy, t in ((92.5, 'LA PREMIÈRE'), (100.0, 'BIÈRE FRANÇAISE')): tekst_midden(d, cx, Yp(yy), t, f_klein, WIT, spatie=0.42 * S)
    # het wapentje boven het ovaal: kroon, schild en twee leeuwen (zilver, 7 mm breed; op de foto niet scherper dan dit)
    wy = Yp(129.5); d.polygon([(cx - 1.7 * S, wy - 1.2 * S), (cx + 1.7 * S, wy - 1.2 * S), (cx + 1.7 * S, wy + 1.0 * S), (cx, wy + 2.6 * S), (cx - 1.7 * S, wy + 1.0 * S)], fill=ZILVER, outline=NAVY)
    d.line([(cx, wy - 1.2 * S), (cx, wy + 2.6 * S)], fill=NAVY, width=2); d.line([(cx - 1.7 * S, wy + 0.4 * S), (cx + 1.7 * S, wy + 0.4 * S)], fill=NAVY, width=2)
    d.polygon([(cx - 1.5 * S, wy - 1.6 * S), (cx - 1.5 * S, wy - 2.9 * S), (cx - 0.75 * S, wy - 2.2 * S), (cx, wy - 3.0 * S), (cx + 0.75 * S, wy - 2.2 * S), (cx + 1.5 * S, wy - 2.9 * S), (cx + 1.5 * S, wy - 1.6 * S)], fill=ZILVER)
    for sx in (1, -1):
        d.ellipse([cx + sx * 2.9 * S - 1.0 * S, wy - 1.8 * S, cx + sx * 2.9 * S + 1.0 * S, wy + 1.9 * S], fill=ZILVER); d.ellipse([cx + sx * 3.3 * S - 0.6 * S, wy - 2.9 * S, cx + sx * 3.3 * S + 0.6 * S, wy - 1.6 * S], fill=ZILVER)
    # het witte ovaal (43 x 24 mm) met zilveren rand
    a, b = 21.7 * S, 12.1 * S
    d.ellipse([cx - a - 0.5 * S, yc - b - 0.5 * S, cx + a + 0.5 * S, yc + b + 0.5 * S], fill=(20, 40, 110)); d.ellipse([cx - a, yc - b, cx + a, yc + b], fill=ZILVER); d.ellipse([cx - a + 0.7 * S, yc - b + 0.7 * S, cx + a - 0.7 * S, yc + b - 0.7 * S], fill=(248, 249, 251))
    tekst_midden(d, cx, yc - 8.0 * S, 'Kronenbourg', lettertype('OLDENGL.TTF', 5.0 * S), NAVY)
    tekst_midden(d, cx - 0.8 * S, yc + 2.6 * S, '1664', lettertype('BOD_BI.TTF', 20.5 * S), NAVY, spatie=-0.6 * S)   # Bodoni vet cursief: het cijferbeeld van 1664
    for sx in (-1, 1): d.ellipse([cx + sx * 1.3 * S - 1.0 * S, yc + 9.9 * S - 1.0 * S, cx + sx * 1.3 * S + 1.0 * S, yc + 9.9 * S + 1.0 * S], outline=(150, 155, 170), width=3)
    for yy, t in ((209.5, 'BRASSÉE'), (215.5, 'AVEC SAVOIR-FAIRE'), (221.5, 'DEPUIS 1664')): tekst_midden(d, cx, Yp(yy), t, f_kleiner, (190, 215, 245), spatie=0.3 * S)
    return np.asarray(im, np.float32)
def teken_achter():
    im, d = blauw_vlak(); cx = TB_ / 2
    # het witte vlak met de streepjescode (30 x 27 mm) en de verplichte regels
    x0, ya, x1, y1 = cx - 15 * S, Yp(118), cx + 15 * S, Yp(118) + 27 * S
    d.rectangle([x0, ya, x1, y1], fill=(246, 246, 244)); code = '3080216025018'; bits = ean13(code); m = 0.264 * S; bx = cx - len(bits) * m / 2 + 1.2 * S
    for i, c in enumerate(bits):
        if c == '1': lang = i < 3 or 45 <= i < 50 or i >= 92; d.rectangle([bx + i * m, ya + 2.0 * S, bx + (i + 1) * m - 1, ya + (14.5 if lang else 13.0) * S], fill=INKT)
    f = lettertype('arial.ttf', 2.3 * S); d.text((bx - 2.6 * S, ya + 13.2 * S), code[0], font=f, fill=INKT); d.text((bx + 4 * m, ya + 13.2 * S), code[1:7], font=f, fill=INKT); d.text((bx + 51 * m, ya + 13.2 * S), code[7:], font=f, fill=INKT)
    tekst_midden(d, cx, ya + 19.0 * S, '25 cl   Alc. 5,5 % vol.', lettertype('arialbd.ttf', 2.6 * S), INKT)
    f3 = lettertype('arial.ttf', 1.7 * S); tekst_midden(d, cx, ya + 22.3 * S, 'BIÈRE BLONDE - Kronenbourg SAS', f3, INKT); tekst_midden(d, cx, ya + 24.6 * S, 'F-67210 Obernai', f3, INKT)
    return np.asarray(im, np.float32)
def etiket_6(breed, hoog):
    """Leg de tekeningen om de kegel: kolommen = hoek, rijen = hoogte; een punt x mm uit het midden ligt op hoek x / straal(hoogte)."""
    thd = -180 + 360 * (np.arange(breed) + 0.5) / breed; h = ET6_BOVEN + (ET6_MAX - ET6_BOVEN) * (np.arange(hoog) + 0.5) / hoog; r = r6(h)[:, None]
    voor, achter = teken_voor(), teken_achter(); y = ((h - ET6_BOVEN) * S)[:, None]
    xv = TB_ / 2 + np.radians(thd)[None, :] * r * S; ta = np.where(thd > 0, thd - 180, thd + 180); xa = TB_ / 2 + np.radians(ta)[None, :] * r * S
    if CONTROLE: bewaar(voor, 'etiket-1664-voor.jpg', 88, CONTROLE); bewaar(achter, 'etiket-1664-achter.jpg', 88, CONTROLE)
    return np.where((np.abs(thd) <= 90)[None, :, None], haal(voor, xv, y * np.ones_like(xv)), haal(achter, xa, y * np.ones_like(xa)))
B[640:896] = cv2.resize(etiket_6(2048, 512), (1024, 256), interpolation=cv2.INTER_AREA)
# de zilveren boog langs de onderrand vooraan: een lichte lijn 1,3 mm boven de rand (|th| < 38 graden)
thd = -180 + 360 * (np.arange(1024) + 0.5) / 1024
for j in np.where(np.abs(thd) < 38)[0]:
    i = int((onder6(thd[j]) - 1.3 - ET6_BOVEN) / (ET6_MAX - ET6_BOVEN) * 256); B[640 + i - 1:640 + i + 2, j] = (200, 208, 222)
# dop: de rand uit het fabrikantbeeld; de bovenkant getekend (er is geen foto van): blauw met een zilveren ring en "1664" in wit
rand = haal(o4, mido[40] + np.zeros((60, 1)), (yo + 4 + np.arange(60) * (0.027 * no / 60))[:, None])
B[896:1024, 128:256] = cv2.resize(rand, (128, 128), interpolation=cv2.INTER_LINEAR)
blauw = tuple(int(c) for c in rand[8:20].mean((0, 1))); top = Image.new('RGB', (512, 512), blauw); dt = ImageDraw.Draw(top)
dt.ellipse([40, 40, 472, 472], outline=(200, 208, 222), width=10); tekst_midden(dt, 256, 250, '1664', lettertype('BOD_BI.TTF', 150), (240, 244, 250))
B[896:1024, 0:128] = np.asarray(top.resize((128, 128), Image.LANCZOS), np.float32)
B[896:1024, 256:384] = rij_6[600:630].mean(0) * 0.7
bewaar(B, 'kronenbourg-1664-fles.jpg')
profiel['1664'] = {'hoogte': H_6, 'diameter': D_6, 'fijn': rond2(rdp(P6, 0.18)), 'etiket_boven': round(float(ET6_BOVEN), 2), 'etiket_max': round(float(ET6_MAX), 2),
                   'etiket_onder': [(a, round(float(h), 2)) for a, h in RAND6]}

# ============================== 3. De draagmand ==============================
# Maten op de foto's (pixels): voor/achter 473..2033 breed, bovenkant greep 109, bovenrand zijwand 1320 (de golfrand komt hoger),
# onderkant 2364; kopkanten 796..1782 (foto 7) en 803..1795 (foto 8); onder 384..2163 x 748..1878.
p2 = lees('off-panier-2.jpg'); p8 = lees('off-panier-8.jpg'); p5 = lees('off-panier-5.jpg')
Y_TOP, Y_WAND, Y_ONDER = 109, 1320, 2364; GOLF = 37       # de zijwand loopt in de atlas door tot 37 px (4,5 mm) boven de bovenrand: de golfrand
def zonder_flessen(img, middens, dy=0):
    """Het karton achter de flessen (greeppaneel en schuine vlakken): de flessen weghalen. De bedrukking daar is rood links en wit
    rechts van een schuine scheidingslijn. Eerst gaat de slagschaduw van de flessen uit het hele vlak (elk rood stuk krijgt het
    ene rood, elk wit stuk het ene wit; letters en logo's blijven), dan komen de flessen zelf op die twee kleuren."""
    uit = img.copy(); v = uit[Y_TOP + dy:Y_WAND + dy + 12]
    r, g, b = v[..., 0], v[..., 1], v[..., 2]; isrood = (r > 110) & (g < 0.45 * r) & (b < 0.5 * r); iswit = (v.max(2) - v.min(2) < 22) & (v.mean(2) > 120)
    ROOD_ = np.median(v[isrood & (r > 195)], axis=0); WIT_ = np.median(v[iswit & (v.mean(2) > 222)], axis=0)
    v[isrood] = ROOD_; v[iswit] = WIT_
    hs = np.array([h for h, r_ in PK]); rs = np.array([r_ for h, r_ in PK])
    for y in range(555 + dy, Y_WAND + dy + 12):
        h = (y - dy - 570) / S1; rr = np.interp(h, hs, rs) if h > 6.5 else 14.7
        rr = max(rr, 17.5 if h > 30 else 0) * S1 + 30
        xs = int(1125 + (y - dy - 560) * 0.165)
        for cx in middens:
            a, b_ = int(cx - rr), int(cx + rr); k = int(np.clip(xs, a, b_)); uit[y, a:k] = ROOD_; uit[y, k:b_] = WIT_
        uit[y, 473:int(middens[0])] = ROOD_; uit[y, int(middens[2]):2034] = WIT_      # buiten de buitenste flessen staat niets gedrukt: daar blijft anders de schaduw van de kopwand staan
    return uit
p1z = zonder_flessen(p1, (737, 1234, 1763)); p2z = zonder_flessen(p2, (750, 1242, 1744), 1)
C = np.full((1024, 1024, 3), 225, np.float32)
def blok(doel, bron, vak): x0, y0, b, h = doel; C[y0:y0 + h, x0:x0 + b] = cv2.resize(bron[vak[1]:vak[3], vak[0]:vak[2]], (b, h), interpolation=cv2.INTER_AREA)
blok((0, 0, 490, 380), p1z, (473, Y_TOP, 2034, Y_WAND)); blok((512, 0, 490, 380), p2z, (473, Y_TOP + 1, 2034, Y_WAND + 1))            # greep + schuin vlak
blok((0, 384, 490, 328), p1, (473, Y_WAND - GOLF, 2034, Y_ONDER)); blok((512, 384, 490, 328), p2, (473, Y_WAND - GOLF + 1, 2034, Y_ONDER + 1))   # zijwanden met golfrand
blok((0, 716, 250, 304), p7, (796, 2309 - 1195, 1783, 2309)); blok((256, 716, 250, 304), p8, (803, 2338 - 1203, 1796, 2338))            # kopwanden (146,5 mm hoog in het midden)
# onderkant: door de zes gaten zie je op de foto de flesbodems; in het model zijn het echte gaten. De omtrek van de gaten gaat naar
# het profiel (als deel van de lengte en de breedte); in de atlas krijgen ze de kleur van het karton
ond = p5[748:1879, 384:2164].copy(); gm = ((ond[..., 1] > ond[..., 0] + 8) & (ond[..., 1] > ond[..., 2] + 8) & (ond.mean(2) < 170)).astype(np.uint8)
gm = cv2.morphologyEx(cv2.morphologyEx(gm, cv2.MORPH_CLOSE, np.ones((17, 17), np.uint8)), cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
cnt, _ = cv2.findContours(gm, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE); gaten = []
for c in cnt:
    if cv2.contourArea(c) < 4000: continue
    c = cv2.approxPolyDP(c, 5.0, True)[:, 0, :]; gaten.append([(round(float(x) / ond.shape[1], 4), round(float(y) / ond.shape[0], 4)) for x, y in c])
profiel['bodemgaten'] = gaten
ond[cv2.dilate(gm, np.ones((11, 11), np.uint8)) > 0] = np.median(ond[(ond.max(2) - ond.min(2) < 16) & (ond.mean(2) > 200)], axis=0)
C[716:716 + 254, 512:912] = cv2.resize(ond, (400, 254), interpolation=cv2.INTER_AREA)
# binnenkant: grijswit karton (ambientCG Cardboard002, CC0, zoals bij de dauwwormendoos), licht gemaakt
kart = np.asarray(Image.open(os.path.join(HIER, '..', 'aas', 'dauwworm-karton.jpg')).convert('RGB').resize((432, 1232))).astype(np.float32)
C[716:1024, 916:1024] = (kart[:308, :108] - kart.mean((0, 1))) * 0.6 + np.array([203, 196, 184])
C[970:1024, 512:916] = (kart[400:454, :404] - kart.mean((0, 1))) * 0.6 + np.array([203, 196, 184])
bewaar(C, 'kronenbourg-panier.jpg')
json.dump(profiel, open(os.path.join(HIER, 'kronenbourg-profiel.json'), 'w'), indent=1)
print('profiel', {k: (len(v['fijn']), len(v.get('grof', []))) for k, v in profiel.items() if 'fijn' in v}, 'etiket 1664', profiel['1664']['etiket_boven'], profiel['1664']['etiket_max'],
      'gaten', len(gaten), [len(g) for g in gaten], 'yb', yb, 'nb', nb, 'kleur K', KLEUR_K)
