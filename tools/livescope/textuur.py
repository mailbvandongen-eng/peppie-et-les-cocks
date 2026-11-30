# python tools/livescope/textuur.py <map met de productfoto's van Garmin>
# Maakt atlas.png (1024 x 1024) en atlas.json voor tools/livescope/livescope.py. De ruwe productfoto's blijven buiten de spelmap.
# Nodig in <map>:  uitsnede/gls10-voor.jpg  (uitsnede van garmin-010-12954-00_g_cf-xl.jpg, de GLS 10 recht van voren, 7,43 px/mm)
#                  foto/garmin-010-02706-00_v_cf-xl.jpg  (LiveScope Plus System: LVS34 met het witte GARMIN op de zijkant)
#   paneel        : het frontpaneel van de GLS 10 (208 x 38,8 mm): alleen de witte opschriften (aarde, POWER, NETWORK, STATUS, XDCR,
#                   GLS10 LIVESCOPE, serieplaatje, Made in Taiwan, keurmerken) op precies het zwart van de kast; de stekkers zelf
#                   zijn weggehaald (die zijn vorm in het model)
#   garmin-relief : het verdiepte GARMIN op de schuine rand van de GLS 10; ook gebruikt voor het verdiepte GARMIN op de LVS32
#   garmin-wit    : het witte GARMIN van de LVS34, rechtgetrokken uit de schuine productfoto
#   xdcr, power, netwerk : de voorkant van de drie bussen (21 gouden pennen, rood met 2 pennen, lichtblauw)
#   up            : pijl met UP (reliëf op de beugels), getekend naar de tekening in de handleiding
# De effen kleuren staan als vlakken van 88 px in de atlas (het bouwscript wijst met de uv naar het midden).
# Nodig: numpy, opencv-python.
import sys, os, json
import numpy as np, cv2

BRON = sys.argv[1]; HIER = os.path.dirname(os.path.abspath(__file__))
def foto(n): return cv2.imdecode(np.fromfile(os.path.join(BRON, n), np.uint8), cv2.IMREAD_COLOR)
KLEUREN = {'kast': '#1d1e20', 'zwart': '#18191b', 'donker': '#08080a', 'rubber': '#121212', 'zendvlak': '#0e0f11', 'rood': '#b0252a',
           'blauw': '#33b2e4', 'rvs': '#c4c5c2', 'koper': '#c79a5c', 'draadrood': '#c41f27', 'helder': '#d4d8d6', 'geel': '#d9a520'}
def bgr(h): return [int(h[j:j + 2], 16) for j in (5, 3, 1)]
W, H = 1024, 1024
atlas = np.zeros((H, W, 3), np.uint8); atlas[:] = bgr(KLEUREN['kast'])
VAKKEN = {}
def zet(naam, beeld, x, y, rand=4):
    h, w = beeld.shape[:2]; r = rand
    groot = cv2.copyMakeBorder(beeld, r, r, r, r, cv2.BORDER_REPLICATE)
    atlas[y - r:y + h + r, x - r:x + w + r] = groot; VAKKEN[naam] = [x, y, w, h]

g = foto('uitsnede/gls10-voor.jpg')
# ---------- frontpaneel: x 185..1730, y 452..740 in de uitsnede ----------
p = g[452:740, 185:1730].copy(); grijs = cv2.cvtColor(p, cv2.COLOR_BGR2GRAY).astype(np.float32)
a = np.clip((grijs - 78) / 70, 0, 1)
def weg(x0, y0, x1, y1): a[y0 - 12:y1 - 12, x0 - 35:x1 - 35] = 0          # coördinaten uit de ruimere uitsnede (150, 440)
weg(185, 85, 262, 235); weg(400, 100, 580, 280); weg(710, 128, 855, 285); weg(975, 46, 1220, 295); weg(900, 200, 940, 228)
a[:3] = 0; a[-6:] = 0; a[:, :6] = 0; a[:, -6:] = 0
kast = np.array(bgr(KLEUREN['kast']), np.float32); wit = np.array([228, 230, 230], np.float32)
uit = kast[None, None] * (1 - a[..., None]) + wit[None, None] * a[..., None]
zet('paneel', cv2.resize(uit.astype(np.uint8), (1000, 186), interpolation=cv2.INTER_AREA), 8, 8)

# ---------- verdiept GARMIN: licht en schaduw van de foto rond het zwart van de kast ----------
r = cv2.cvtColor(g[322:402, 690:1220], cv2.COLOR_BGR2GRAY).astype(np.float32)
r = (r - cv2.GaussianBlur(r, (0, 0), 25)) * 0.55
rr = np.clip(kast[None, None] + r[..., None], 0, 255).astype(np.uint8)
zet('garmin-relief', cv2.resize(rr, (795, 120), interpolation=cv2.INTER_CUBIC), 8, 200)

# ---------- wit GARMIN van de LVS34: rechttrekken ----------
b = foto('foto/garmin-010-02706-00_v_cf-xl.jpg')[530:590, 325:415]; b = cv2.resize(b, None, fx=10, fy=10, interpolation=cv2.INTER_CUBIC)
src = np.float32([[104, 372], [748, 74], [758, 208], [98, 500]])
M = cv2.getPerspectiveTransform(src, np.float32([[30, 16], [670, 16], [670, 130], [30, 130]]))
l = cv2.cvtColor(cv2.warpPerspective(b, M, (700, 148), flags=cv2.INTER_CUBIC), cv2.COLOR_BGR2GRAY).astype(np.float32)
m = np.clip((l - 95) / 60, 0, 1); m[:6] = 0; m[-5:] = 0; m[:, :8] = 0; m[:, -8:] = 0; m[112:, :95] = 0     # randje van de knop linksonder weg
zw = np.array(bgr(KLEUREN['zwart']), np.float32)
lw = (zw[None, None] * (1 - m[..., None]) + np.array([236, 238, 238], np.float32)[None, None] * m[..., None]).astype(np.uint8)
zet('garmin-wit', cv2.resize(lw, (350, 74), interpolation=cv2.INTER_AREA), 8, 336)

# ---------- de voorkant van de bussen (rond uitgesneden, buiten de cirkel de eigen kleur) ----------
def rond(naam, cx, cy, rad, buiten, x, y, maat=120):
    u = g[cy - rad:cy + rad, cx - rad:cx + rad].copy(); u = cv2.resize(u, (maat, maat), interpolation=cv2.INTER_CUBIC)
    yy, xx = np.mgrid[0:maat, 0:maat]; d = np.hypot(xx - maat / 2 + 0.5, yy - maat / 2 + 0.5)
    u[d > maat / 2 - 2] = bgr(KLEUREN[buiten]); zet(naam, u, x, y)
rond('xdcr', 1247, 622, 66, 'donker', 380, 336)
rond('power', 642, 646, 40, 'rood', 520, 336)
rond('netwerk', 937, 668, 36, 'blauw', 660, 336)

# ---------- UP met pijl (reliëf: iets lichter dan het zwart) ----------
k = 4; up = np.zeros((176 * k, 80 * k, 3), np.uint8); up[:] = bgr(KLEUREN['zwart']); lk = (58, 60, 60)
cv2.fillPoly(up, [np.array([[40, 8], [70, 60], [52, 60], [52, 100], [28, 100], [28, 60], [10, 60]], np.int32) * k], lk, cv2.LINE_AA)
cv2.putText(up, 'UP', (5 * k, 162 * k), cv2.FONT_HERSHEY_DUPLEX, 1.55 * k, lk, 5 * k, cv2.LINE_AA)
zet('up', cv2.resize(up, (80, 176), interpolation=cv2.INTER_AREA), 800, 336)

# ---------- effen kleuren ----------
PLEK = {}
for i, (naam, h) in enumerate(KLEUREN.items()):
    x, y = 8 + 96 * (i % 8), 560 + 96 * (i // 8); atlas[y - 4:y + 92, x - 4:x + 92] = bgr(h); PLEK[naam] = [x + 44, y + 44]
cv2.imwrite(os.path.join(HIER, 'atlas.png'), atlas)
json.dump({'maat': [W, H], 'vakken': VAKKEN, 'kleuren': PLEK}, open(os.path.join(HIER, 'atlas.json'), 'w'), indent=1)
print('atlas.png', W, H, VAKKEN)
