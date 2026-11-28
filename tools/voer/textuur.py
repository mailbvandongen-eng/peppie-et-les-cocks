# python tools/voer/textuur.py <map met de productfoto's>
# Maakt de texturen voor tools/voer/zak.py uit de productfoto's van de winkels:
#   sensas.jpg      Sensas 3000 Gros Gardons 1 kg           feedershop.fr, product 2587 (beeld 9342, 800 px)
#   vandeneynde.jpg Van den Eynde Turbo Black 2 kg           anglingdirect.co.uk, Van-Den-Eynde-Turbo-Black-2kg.jpg (1000 px)
#   dynamite.jpg    Dynamite Baits Big Fish River 1,8 kg     anglingdirect.co.uk, dynamite_baits_big_fish_river_groundbait_c_and_g.jpg (1000 px)
#   mosella.jpg     Mosella XL Brème 2,5 kg                  feedershop.fr, product 8689 (beeld 26035, 800 px)
#   pellets.jpg     Deconinck Red Halibut Pellet 6 mm 10 kg   deconinck-fishing.com, product 42706 (beeld 54827, 1000 px)
# Per zak: de zak uit de witte achtergrond knippen (masker), met de vier hoeken recht trekken (perspectief), dan elke rij
# en kolom uitrekken tot de volle breedte/hoogte (de ingesnoerde zijkanten van een gevulde zak worden recht), glimlichten
# van de folie dempen en de kleur iets corrigeren. Uit: tools/voer/<naam>.jpg = atlas 1024x1024: links (640 px) de voorkant,
# rechts (384 px) de achterkant (geen foto van de achterkant: grondkleur van de zak met de korrel van het voer uit de foto).
# Voor de pellets (pellets.jpg, atlas): voorkant = de foto zelf (recht van voren, de zak staat; de foto heeft een alfamasker),
# achterkant = dezelfde foto zonder etiket; pellets-boven.jpg = naadloze tegel pellets (uit de foto, zonder het waas van het
# plastic) voor de open zak; pellets-profiel.json = de omtrek van de zak per fotorij (voor tools/voer/pellets.py).
# Let op: de productfoto van de pellets is een PNG met de naam .jpg (zo opgeslagen; cv2 leest hem goed).
# Nodig: numpy, opencv-python.
import sys, os
import numpy as np, cv2

BRON = sys.argv[1]; HIER = os.path.dirname(os.path.abspath(__file__))
def foto(n): return cv2.imdecode(np.fromfile(os.path.join(BRON, n + '.jpg'), np.uint8), cv2.IMREAD_COLOR)
def schrijf(n, b): cv2.imencode('.jpg', np.clip(b, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92])[1].tofile(os.path.join(HIER, n))

def masker(b, drempel=28):
    """alles wat niet (bijna) wit is; grootste stuk, gaten dicht"""
    f = b.astype(np.int16); afst = 255 * 3 - f.sum(2); m = (afst > drempel).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m); k = 1 + np.argmax(st[1:, 4]); m = (lab == k).astype(np.uint8)
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); m[:] = 0; cv2.drawContours(m, cs, -1, 1, -1)
    return m

def recht(b, hoeken, W, H, drempel=28, rand=0):
    """perspectief via de vier hoeken (lb, rb, ro, lo), daarna elke rij en kolom tot de volle maat uitrekken"""
    m = masker(b, drempel)
    if hoeken is None:                                    # hoeken uit het masker: uiterste punten op de diagonalen
        ys, xs = np.nonzero(m); s, d = xs + ys, xs - ys
        hoeken = [(xs[s.argmin()], ys[s.argmin()]), (xs[d.argmax()], ys[d.argmax()]), (xs[s.argmax()], ys[s.argmax()]), (xs[d.argmin()], ys[d.argmin()])]
    M = cv2.getPerspectiveTransform(np.float32(hoeken), np.float32([[0, 0], [W - 1, 0], [W - 1, H - 1], [0, H - 1]]))
    bw = cv2.warpPerspective(b, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    mw = cv2.warpPerspective(m * 255, M, (W, H), flags=cv2.INTER_NEAREST) > 127
    def uitrek(beeld, mk, as_):
        if as_ == 1: beeld, mk = beeld.transpose(1, 0, 2), mk.T
        h, w = mk.shape; l = np.zeros(h); r = np.full(h, w - 1.0)
        for y in range(h):
            xs = np.nonzero(mk[y])[0]
            if len(xs) > w * 0.5: l[y], r[y] = xs[0], xs[-1]
        l = cv2.GaussianBlur(np.minimum(l, w * 0.15).reshape(-1, 1).astype(np.float32), (1, 0), 6).ravel()
        r = cv2.GaussianBlur(np.maximum(r, w * 0.85).reshape(-1, 1).astype(np.float32), (1, 0), 6).ravel()
        l = np.maximum(l - rand, 0); r = np.minimum(r + rand, w - 1)
        mx = (l[:, None] + (r - l)[:, None] * np.arange(w)[None, :] / (w - 1)).astype(np.float32)
        my = np.repeat(np.arange(h, dtype=np.float32)[:, None], w, 1)
        uit = cv2.remap(beeld, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        mu = cv2.remap(mk.astype(np.uint8), mx, my, cv2.INTER_NEAREST) > 0
        return (uit.transpose(1, 0, 2), mu.T) if as_ == 1 else (uit, mu)
    bw, mw = uitrek(bw, mw, 0); bw, mw = uitrek(bw, mw, 1)
    return bw

def glans_weg(b, sterkte=0.75, beschermd=()):
    """witte glimlichten van de folie dempen: lichte, kleurloze plekken die veel lichter zijn dan hun omgeving"""
    f = b.astype(np.float32); v = f.max(2); s = (v - f.min(2)) / (v + 1)
    omg = cv2.medianBlur(v.astype(np.uint8), 31).astype(np.float32)
    g = np.clip((v - omg - 25) / 70, 0, 1) * np.clip((0.35 - s) / 0.25, 0, 1)
    for (x0, y0, x1, y1) in beschermd: g[y0:y1, x0:x1] = 0
    g = cv2.GaussianBlur(g, (0, 0), 2) * sterkte
    doel = cv2.medianBlur(b, 31).astype(np.float32)
    return f * (1 - g[..., None]) + doel * g[..., None]

def achterkant(voor, W, H, vak=None, korrel=2):
    """geen foto van de achterkant: grondkleur (mediaan van vak, anders van de zijranden) met fijne korrel en zachte vlekken"""
    if vak is not None: x0, y0, x1, y1 = vak; r = voor[y0:y1, x0:x1].reshape(-1, 3).astype(np.float32)
    else: r = np.concatenate([voor[:, :24].reshape(-1, 3), voor[:, -24:].reshape(-1, 3)]).astype(np.float32)
    a = np.tile(np.median(r, 0), (H, W, 1)).astype(np.float32); rng = np.random.default_rng(1)
    a += (cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 14) * 40)[..., None]
    a += (cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 0.8) * korrel * 3)[..., None]
    return a

def atlas(naam, voor, achter, gamma=1.0, verzadiging=1.0, helder=1.0):
    A = np.zeros((1024, 1024, 3), np.float32)
    A[:, :640] = cv2.resize(voor.astype(np.float32), (640, 1024), interpolation=cv2.INTER_AREA)
    A[:, 640:] = cv2.resize(achter.astype(np.float32), (384, 1024), interpolation=cv2.INTER_AREA)
    A = np.clip(A, 0, 255)
    if gamma != 1.0 or helder != 1.0: A = 255 * (A / 255) ** gamma * helder
    if verzadiging != 1.0:
        g = A.mean(2, keepdims=True); A = g + (A - g) * verzadiging
    schrijf(naam + '.jpg', A); print(naam, 'klaar')

# ---------- Sensas 3000 Gros Gardons 1 kg (800 px) ----------
b = foto('sensas')
v = recht(b, [(186, 20), (608, 17), (612, 776), (206, 778)], 600, 1050, drempel=40)
v = glans_weg(v, 0.8, beschermd=[(90, 150, 520, 470), (30, 860, 230, 960), (80, 470, 500, 780)])
atlas('sensas', v, achterkant(v, 600, 1050, korrel=2), gamma=1.05)

# ---------- Van den Eynde Turbo Black 2 kg (1000 px) ----------
b = foto('vandeneynde')
v = recht(b, [(194, 70), (765, 50), (790, 990), (197, 990)], 640, 1024, drempel=40)
v = glans_weg(v, 0.6, beschermd=[(40, 60, 600, 980)])
atlas('vandeneynde', v, achterkant(v, 640, 1024, vak=(600, 300, 630, 900)))

# ---------- Dynamite Baits Big Fish River 1,8 kg (1000 px) ----------
b = foto('dynamite')
v = recht(b, [(181, 24), (815, 12), (812, 990), (185, 990)], 640, 1000, drempel=40)
v = glans_weg(v, 0.7, beschermd=[(0, 120, 640, 330), (330, 260, 520, 360), (180, 610, 520, 700)])
atlas('dynamite', v, achterkant(v, 640, 1000, korrel=2))

# ---------- Mosella XL Brème 2,5 kg (800 px), doorzichtige zak met etiket ----------
b = foto('mosella')
v = recht(b, [(98, 68), (702, 62), (765, 752), (36, 752)], 720, 700, drempel=30)
atlas('mosella', v, achterkant(v, 720, 700, vak=(30, 600, 230, 690)))

# ---------- Deconinck Red Halibut Pellet 10 kg (PNG met alfa, 1000 px): staande zak, foto recht van voren ----------
# atlas 1024x1024: voorkant (foto x 280..720, y 195..745 -> 512x640) links boven, achterkant (zelfde, etiket weg) rechts boven,
# pellets van bovenaf (voor de open zak) links onder (384x384). Buiten de zak (alfa 0) de kleuren van de rand doortrekken.
b4 = cv2.imdecode(np.fromfile(os.path.join(BRON, 'pellets.jpg'), np.uint8), cv2.IMREAD_UNCHANGED)
b, al = b4[..., :3].copy(), b4[..., 3]
buiten = (al < 200).astype(np.uint8)
b = cv2.inpaint(b, buiten, 5, cv2.INPAINT_TELEA)
ach = b.copy(); x0, y0, x1, y1 = 444, 516, 576, 654              # etiket vervangen door pellets links ervan (+ gespiegeld)
st = b[y0:y1, 362:444]; p = np.concatenate([st, st[:, ::-1]], 1)[:, :x1 - x0].astype(np.float32)
ring = np.concatenate([b[y0:y1, x0 - 12:x0].reshape(-1, 3), b[y0:y1, x1:x1 + 12].reshape(-1, 3)]).astype(np.float32)
ach[y0:y1, x0:x1] = np.clip(p * ring.mean(0) / p.reshape(-1, 3).mean(0), 0, 255).astype(np.uint8)
z = np.zeros(ach.shape[:2], np.uint8); z[y0 - 3:y1 + 3, x0 - 3:x1 + 3] = 1; z[y0 + 3:y1 - 3, x0 + 3:x1 - 3] = 0
ach = cv2.inpaint(ach, z, 3, cv2.INPAINT_TELEA)                     # naadjes weg
A = np.zeros((1024, 1024, 3), np.uint8)
A[:640, :512] = cv2.resize(b[195:745, 280:720], (512, 640), interpolation=cv2.INTER_AREA)
A[:640, 512:] = cv2.resize(ach[195:745, 280:720], (512, 640), interpolation=cv2.INTER_AREA)
A[640:] = cv2.resize(b[230:330, 400:540], (1024, 384))          # rest: plastic van de hals (niet gebruikt)
schrijf('pellets.jpg', A)
# pellets-boven.jpg: naadloze tegel pellets (± 57 mm per tegel) voor het bovenvlak van de open zak
k = b[455:515, 375:440].astype(np.float32); k = k / cv2.GaussianBlur(k, (0, 0), 15)
k = np.array([30, 32, 60], np.float32) * (1 + (k - 1) * 1.8)        # zonder het waas van het plastic: donker roodbruin (BGR)
k = cv2.resize(k, (128, 128), interpolation=cv2.INTER_CUBIC); r = np.roll(k, (64, 64), (0, 1))
t = np.minimum(np.arange(128), 127 - np.arange(128)) / 64.0; w = np.clip(np.minimum.outer(t, t) * 2.5 - 0.2, 0, 1)[..., None]
schrijf('pellets-boven.jpg', k * w + r * (1 - w))
# pellets-profiel.json: omtrek van de zak van voren (uit het alfamasker): per fotorij links/rechts, licht gladgestreken
import json
m = (al > 128).astype(np.uint8); rijen = []
for y in range(204, 736):
    xs = np.nonzero(m[y])[0]
    if len(xs) > 4: rijen.append([y, int(xs[0]), int(xs[-1])])
R = np.array(rijen, np.float32); R[:, 1] = cv2.GaussianBlur(R[:, 1:2], (1, 0), 3).ravel(); R[:, 2] = cv2.GaussianBlur(R[:, 2:3], (1, 0), 3).ravel()
json.dump({'rijen': [[round(float(v), 1) for v in r] for r in R], 'mm_per_px': 0.95, 'grond_px': 735, 'uitsnede': [280, 195, 720, 745]}, open(os.path.join(HIER, 'pellets-profiel.json'), 'w'))
print('pellets klaar')
