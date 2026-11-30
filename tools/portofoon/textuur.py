# python tools/portofoon/textuur.py <map met de productfoto's alecto-P14.jpg en alecto-P40.jpg van alectohome.com>
# Maakt atlas.png (1024 x 1024) voor tools/portofoon/alecto-fr300oe.py (de Alecto FR300OE). De ruwe productfoto's blijven buiten de spelmap.
#   display   : het glanzende paneel met lcd ("16 121") en de zes toetsen, recht van voren (P14, 9,42 px/mm)
#   logo      : het zwarte plaatje met "Alecto" (P14)
#   poortklep : de oranje rubberen klep met de pictogrammen koptelefoon/laden (P40, linker aanzicht, 9,33 px/mm)
#   ptt, sos  : de oranje spreektoets met ribbels en de SOS-knop (P40, rechter aanzicht)
#   voor      : de voorkant van het lijf (62 x 131 mm, 6 px/mm), GETEKEND naar de maten uit P14: de oranje schaal met ronde
#               schouders, de zwarte kap die er bovenaan in het midden in steekt, de zwarte kin en de opgetrokken zwarte hoeken
#               onderaan, en het speakerveld (ovale kuiltjes, de middelste open). Getekend met precies het oranje van het
#               kleurvlak, dus zonder kleurverschil met de rest van de schaal.
# De uitsnedes worden ontdaan van kleurzweem: alles wat niet oranje is wordt grijs (de foto's hebben een blauwe zweem in het zwart).
# De effen kleuren staan als vlakken van 88 px in de atlas (ruim, zodat ze ook op kleinere textuurniveaus zuiver blijven).
# De vakken (pixels in de atlas) staan in VAKKEN; het bouwscript leest ze uit atlas.json.
# Nodig: numpy, opencv-python.
import sys, os, json, math
import numpy as np, cv2

BRON = sys.argv[1]; HIER = os.path.dirname(os.path.abspath(__file__))
def foto(n): return cv2.imdecode(np.fromfile(os.path.join(BRON, f'alecto-{n}.jpg'), np.uint8), cv2.IMREAD_COLOR)
W, H = 1024, 1024
atlas = np.zeros((H, W, 3), np.uint8); atlas[:] = (0x22, 0x26, 0x22)
VAKKEN = {}
def zet(naam, beeld, x, y, rand=4):
    """Zet een uitsnede in de atlas, met de randpixels eromheen herhaald (geen vreemde kleur aan de rand op kleinere textuurniveaus)."""
    h, w = beeld.shape[:2]; r = rand
    groot = cv2.copyMakeBorder(beeld, r, r, r, r, cv2.BORDER_REPLICATE)
    for yy in range(-r, h + r):
        for xx in (range(-r, w + r) if (yy < 0 or yy >= h) else list(range(-r, 0)) + list(range(w, w + r))):
            if 0 <= y + yy < H and 0 <= x + xx < W: atlas[y + yy, x + xx] = groot[yy + r, xx + r]
    atlas[y:y + h, x:x + w] = beeld; VAKKEN[naam] = [x, y, w, h]
def zuiver(b, oranje=True):
    """Kleurzweem weg: wat niet oranje is (tint buiten 4..22 of flets) wordt grijs."""
    hsv = cv2.cvtColor(b, cv2.COLOR_BGR2HSV).astype(np.int32); h, s_, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    is_oranje = (h >= 4) & (h <= 22) & (s_ > 110) & (v > 70) if oranje else np.zeros(h.shape, bool)
    g = cv2.cvtColor(b, cv2.COLOR_BGR2GRAY); uit = b.copy(); uit[~is_oranje] = np.repeat(g[..., None], 3, 2)[~is_oranje]
    if not oranje: uit[(h >= 4) & (h <= 24) & (s_ > 90) & (v > 60)] = (8, 8, 8)       # een randje oranje schaal in de uitsnede: zwart
    return uit

# ---------- P14: voorkant. x = 0 op px 996, y = 0 (onderkant) op px 1954, 9,4244 px/mm ----------
p14 = foto('P14'); S = 9.4244; X0, Y0 = 996, 1954
def uit14(x0, x1, y0, y1): return p14[int(round(Y0 - y1 * S)):int(round(Y0 - y0 * S)), int(round(X0 + x0 * S)):int(round(X0 + x1 * S))]
zet('display', zuiver(uit14(-21.1, 20.2, 61.3, 117.2), False), 0, 0)             # 41,3 x 55,9 mm
zet('logo', zuiver(uit14(-15.0, 15.6, 52.3, 58.3), False), 4, 540)               # 30,6 x 6,0 mm

# ---------- P40: zijkanten (1913 px = 205 mm) ----------
p40 = foto('P40')
def licht(b, doel=(0x06, 0x66, 0xf4)):                             # vlakke belichting: gemiddelde naar het knop-oranje #f46606
    b = b.astype(np.float32); return np.clip(b * (np.array(doel) / np.median(b.reshape(-1, 3), 0)), 0, 255).astype(np.uint8)
zet('poortklep', zuiver(licht(p40[998:1279, 259:369])), 850, 4)            # 11,8 x 30,1 mm
zet('ptt', zuiver(licht(p40[1000:1285, 1637:1748])), 850, 300)             # 11,9 x 30,5 mm
zet('sos', zuiver(licht(p40[1554:1631, 1650:1736])), 300, 610)               # 9,2 x 8,3 mm

# ---------- de voorkant van het lijf, getekend (6 px/mm, 3x fijner getekend en verkleind) ----------
KLEUREN = {'oranje': '#f86c0a', 'oranje-kuil': '#d65808', 'rubber': '#222622', 'clip': '#1d1d1d', 'donker': '#080808',
           'metaal': '#c2c2bc', 'lens': '#f2f2e6', 'lader': '#242924', 'snoer': '#161616', 'voet': '#3a3e3a'}
def bgr(h): return [int(h[j:j + 2], 16) for j in (5, 3, 1)]
VB, VH, PX, SS = 62.0, 131.0, 6, 3                          # mm, mm, px/mm, fijner tekenen
def glad(a, b, t): t = max(0.0, min(1.0, t)); t = t * t * (3 - 2 * t); return a + (b - a) * t
def halve_breedte(y):                                       # dezelfde als in het bouwscript (mm)
    if y < 22: return 30.5
    if y < 58: return glad(30.5, 28.2, (y - 22) / 36)
    if y < 78: return 28.2
    if y < 108: return glad(28.2, 30.5, (y - 78) / 30)
    return 30.5
SPEAKER = [(49.6, 5, []), (44.4, 6, [-3.5, 3.5]), (39.2, 5, [-7, 0, 7]), (34.1, 6, [-10.5, -3.5, 3.5, 10.5]), (28.9, 5, [-7, 0, 7]),
           (23.8, 6, [-10.5, -3.5, 3.5, 10.5]), (18.6, 5, [0]), (13.5, 4, [])]
def voorkant():
    k = PX * SS; w, h = int(VB * k), int(VH * k); b = np.zeros((h, w, 3), np.uint8); b[:] = bgr(KLEUREN['rubber'])
    def px(x, y): return [int(round((x + VB / 2) * k)), int(round((VH - y) * k))]
    YT, RT, YB, RB = 127.8, 7.0, 3.5, 10.0                  # bovenrand en schouderstraal, onderrand en hoekstraal van het oranje (P14)
    links, rechts = [], []
    for i in range(0, int((YT - YB) * 20) + 1):
        y = YB + i / 20
        # zwarte rand opzij: 1 mm in de taille, 3 mm bij schouders en voet (de rubberen band is daar dikker)
        t = 1.0 + 2.0 * max(glad(1, 0, (y - 12) / 30), glad(0, 1, (y - 96) / 22)); hw = halve_breedte(y) - t
        if y > YT - RT: hw -= RT - math.sqrt(max(0, RT * RT - (y - (YT - RT)) ** 2))
        if y < YB + RB: hw -= RB - math.sqrt(max(0, RB * RB - (YB + RB - y) ** 2))
        hw = max(hw, 0); links.append(px(-hw, y)); rechts.append(px(hw, y))
    cv2.fillPoly(b, [np.array(links + rechts[::-1], np.int32)], bgr(KLEUREN['oranje']), cv2.LINE_AA)
    rub = bgr(KLEUREN['rubber'])
    # de zwarte kap steekt bovenaan in het midden in het oranje (tot y = 124,1), de zwarte kin onderaan (tot y = 6,5)
    cv2.fillPoly(b, [np.array([px(-22.5, 128.8), px(-13.5, 124.1), px(15.5, 124.1), px(24.5, 128.8)], np.int32)], rub, cv2.LINE_AA)
    cv2.fillPoly(b, [np.array([px(-25.0, 2.6), px(-17.5, 6.5), px(17.5, 6.5), px(25.0, 2.6)], np.int32)], rub, cv2.LINE_AA)
    b = cv2.GaussianBlur(b, (0, 0), 0.9 * k)                 # de hoeken van kap en kin rond (straal ± 1 mm)
    grens = b[..., 2].astype(np.int32) - b[..., 0]           # opnieuw scherp: oranje waar rood ruim boven blauw uitkomt
    scherp = np.zeros_like(b); scherp[:] = rub; scherp[grens > 118] = bgr(KLEUREN['oranje']); b = cv2.GaussianBlur(scherp, (0, 0), 0.6 * SS)
    # speakerveld: ovale kuiltjes 4,2 x 2,7 mm; de dichte iets donkerder met schaduw boven en een lichte rand onder, de open zwart
    for y, n, open_ in SPEAKER:
        for i in range(n):
            x = (i - (n - 1) / 2) * 7.0; o = any(abs(x - q) < 0.1 for q in open_); c = px(x, y); as_ = (int(2.1 * k), int(1.35 * k))
            if o:
                cv2.ellipse(b, c, (as_[0] + int(0.2 * k), as_[1] + int(0.2 * k)), 0, 0, 360, bgr('#c04e06'), -1, cv2.LINE_AA)
                cv2.ellipse(b, c, as_, 0, 0, 360, bgr(KLEUREN['donker']), -1, cv2.LINE_AA)
            else:
                cv2.ellipse(b, (c[0], c[1] + int(0.18 * k)), as_, 0, 0, 360, bgr('#ff8a2e'), -1, cv2.LINE_AA)      # lichte rand onder
                cv2.ellipse(b, (c[0], c[1] - int(0.10 * k)), as_, 0, 0, 360, bgr('#b84a05'), -1, cv2.LINE_AA)      # schaduw boven
                cv2.ellipse(b, c, (as_[0] - int(0.15 * k), as_[1] - int(0.15 * k)), 0, 0, 360, bgr(KLEUREN['oranje-kuil']), -1, cv2.LINE_AA)
    cv2.circle(b, tuple(px(15.0, 49.9)), int(0.65 * k), bgr(KLEUREN['donker']), -1, cv2.LINE_AA)                  # microfoon
    return cv2.resize(b, (int(VB * PX), int(VH * PX)), interpolation=cv2.INTER_AREA)
zet('voor', voorkant(), 404, 4)                              # 372 x 786 px

# ---------- effen kleuren als vlakken van 88 px (het bouwscript wijst met de uv naar het midden) ----------
PLEK = {}
for i, (naam, h) in enumerate(KLEUREN.items()):
    x, y = 4 + 96 * (i % 4), 716 + 96 * (i // 4); atlas[y - 4:y + 92, x - 4:x + 92] = bgr(h); PLEK[naam] = [x + 44, y + 44]

cv2.imwrite(os.path.join(HIER, 'atlas.png'), atlas)
json.dump({'maat': [W, H], 'vakken': VAKKEN, 'kleuren': PLEK}, open(os.path.join(HIER, 'atlas.json'), 'w'), indent=1)
print('atlas.png', W, H, VAKKEN)
