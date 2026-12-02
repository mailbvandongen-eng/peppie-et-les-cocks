# python tools/ubc/print-wim.py [uit.png] [--los]
# De print op Wims shirt, zelf nagetekend naar zijn eigen shirt (foto voorbeeld/2026-12-01_21-17-24.jpg; het ontwerp is van Spreadshirt,
# https://www.spreadshirt.de/shop/design/angler+barsch+fischen+angeln+barsch+geschenk+sticker+groesse+s+10+x+10+cm-D6015ae441190e6733dd9f3bb).
# Geen kopie van het plaatje: alles is hier met lijnen en vlakken getekend (een springende baars met open bek, twee gekruiste hengels met
# molen, "I'M OVERWORKED & UNDERFISHED" in kaki op donkerblauw). Letter: Big Shoulders Stencil (Patric King / Google Fonts, SIL OFL 1.1),
# wordt bij de eerste keer opgehaald.
# Uit: een vierkante textuur voor tools/ubc/omkleden.py. Het plaatje beslaat op het lijf (x, z in meter, Blender, rusthouding):
#   PRINT_VAK hieronder; daarbuiten is het de effen shirtkleur (de rest van het shirt wijst naar een hoek van het plaatje).
import sys, os, math, random, urllib.request
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
HIER = os.path.dirname(os.path.abspath(__file__))
UIT = next((a for a in sys.argv[1:] if not a.startswith('--')), os.path.join(HIER, 'bron', 'print-wim.png'))
SHIRT = (0x24, 0x30, 0x4d)            # donker marineblauw (Wims shirt op de foto: #13161e..#303241; iets lichter gekozen, anders is het in het spel zwart)
KAKI_L, KAKI_D = (0xc8, 0xc0, 0x98), (0x86, 0x82, 0x62)   # de letters: licht bovenaan, olijfkaki onderaan (zoals op de foto)
VIS_D, VIS_M, VIS_L, LIJN = (0x55, 0x56, 0x40), (0x88, 0x86, 0x64), (0xcf, 0xc3, 0x96), (0x14, 0x15, 0x10)
HENGEL = (0x76, 0x74, 0x58)
FONT = os.path.join(os.environ.get('TEMP', '/tmp'), 'BigShouldersStencil.ttf')
if not os.path.exists(FONT):
    urllib.request.urlretrieve('https://github.com/google/fonts/raw/main/ofl/bigshouldersstencil/BigShouldersStencil%5Bopsz,wght%5D.ttf', FONT)

S = 2                                  # dubbel zo groot tekenen, dan verkleinen (gladde randen)
W, H = 1000 * S, 1250 * S              # het ontwerp: 0,8 breed op 1 hoog
ontwerp = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ontwerp)
P = lambda pts: [(x * S, y * S) for x, y in pts]

def spline(pts, n=10, dicht=True):
    """Catmull-Rom door de punten: een gladde vorm uit een paar ankerpunten."""
    uit = []; m = len(pts); rng = range(m) if dicht else range(m - 1)
    for i in rng:
        p0, p1, p2, p3 = pts[(i - 1) % m if dicht else max(i - 1, 0)], pts[i], pts[(i + 1) % m if dicht else min(i + 1, m - 1)], pts[(i + 2) % m if dicht else min(i + 2, m - 1)]
        for k in range(n):
            t = k / n; t2, t3 = t * t, t * t * t
            uit.append(tuple(0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    if not dicht: uit.append(pts[-1])
    return uit

def vorm(pts, kleur, rand=None, dik=6, glad=True):
    q = P(spline(pts) if glad else pts); d.polygon(q, fill=kleur)
    if rand: d.line(q + [q[0]], fill=rand, width=dik * S, joint='curve')

def lijn(pts, kleur, dik, glad=True):
    q = P(spline(pts, dicht=False) if glad else pts); d.line(q, fill=kleur, width=int(dik * S), joint='curve')

# ---------- de hengels: twee gekruiste staven achter de vis, top boven bij OVERWORKED, handvat en molen onderaan ----------
def hengel(a, b, links):
    (x0, y0), (x1, y1) = a, b; L = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / L, (y1 - y0) / L; nx, ny = -uy, ux
    pt = lambda s, o=0: (x0 + ux * s + nx * o, y0 + uy * s + ny * o)
    d.polygon(P([pt(0, -3), pt(L * 0.62, -7), pt(L * 0.62, 7), pt(0, 3)]), fill=HENGEL)                  # de blank, dunner naar de top
    d.polygon(P([pt(L * 0.62, -10), pt(L, -14), pt(L, 14), pt(L * 0.62, 10)]), fill=HENGEL)              # het handvat (kurk)
    for s in (L * 0.66, L * 0.8, L * 0.94): d.line(P([pt(s, -15), pt(s, 15)]), fill=SHIRT + (255,), width=3 * S)   # ringen in het handvat
    for s in (L * 0.12, L * 0.3, L * 0.48):                                                              # de oogjes onder de blank
        ox, oy = pt(s, 9 if links else -9); d.ellipse([(ox - 6) * S, (oy - 6) * S, (ox + 6) * S, (oy + 6) * S], outline=HENGEL, width=3 * S)
    d.line(P([pt(-6, 0), pt(0, 0)]), fill=HENGEL, width=4 * S)
    # de molen: onder het handvat, een spoel met beugel en een slinger
    mx, my = pt(L * 0.70, 34 if links else -34); d.line(P([pt(L * 0.70, 8 if links else -8), (mx, my)]), fill=HENGEL, width=9 * S)
    d.ellipse([(mx - 34) * S, (my - 30) * S, (mx + 34) * S, (my + 30) * S], fill=HENGEL)
    d.ellipse([(mx - 18) * S, (my - 16) * S, (mx + 18) * S, (my + 16) * S], fill=SHIRT + (255,))
    d.ellipse([(mx - 9) * S, (my - 8) * S, (mx + 9) * S, (my + 8) * S], fill=HENGEL)
    hx, hy = mx + (28 if links else -28), my + 30; d.line(P([(mx, my), (hx, hy)]), fill=HENGEL, width=7 * S); d.ellipse([(hx - 9) * S, (hy - 9) * S, (hx + 9) * S, (hy + 9) * S], fill=HENGEL)
hengel((905, 330), (95, 1000), True)     # van rechtsboven naar linksonder
hengel((95, 330), (905, 1000), False)    # van linksboven naar rechtsonder

# ---------- de letters ----------
def font(px, gewicht='Black'):
    f = ImageFont.truetype(FONT, int(px * S))
    try: f.set_variation_by_name(gewicht)
    except Exception: pass
    return f
def tekst(t, y0, y1, x0=40, x1=960, kleur=(KAKI_L, KAKI_D)):
    """t precies in het vak (x0..x1, y0..y1), met een kleurverloop van boven naar onder en wat slijtage (zoals een gedragen print)."""
    hoog = y1 - y0; f = font(hoog * 1.32); bb = f.getbbox(t); w_, h_ = bb[2] - bb[0], bb[3] - bb[1]
    laag = Image.new('L', (w_, h_), 0); ImageDraw.Draw(laag).text((-bb[0], -bb[1]), t, font=f, fill=255)
    laag = laag.resize((int((x1 - x0) * S), int(hoog * S)), Image.LANCZOS)
    verloop = Image.new('RGBA', laag.size); vd = ImageDraw.Draw(verloop)
    for y in range(laag.size[1]):
        a = y / max(1, laag.size[1] - 1); vd.line([(0, y), (laag.size[0], y)], fill=tuple(int(kleur[0][k] * (1 - a) + kleur[1][k] * a) for k in range(3)) + (255,))
    verloop.putalpha(laag); ontwerp.alpha_composite(verloop, (int(x0 * S), int(y0 * S)))
tekst("I'M", 18, 98, 432, 568)
tekst("OVERWORKED", 108, 330)
tekst("&", 690, 830, 40, 150)
tekst("UNDERFISHED", 990, 1232)

# ---------- de baars: springend, kop linksboven met wijd open bek, lijf in een boog naar rechtsonder, staart onderaan ----------
lijf = [(140, 452), (200, 385), (290, 338), (400, 318), (500, 334), (610, 380), (720, 450), (805, 540), (840, 640), (815, 740), (750, 820),
        (680, 870), (620, 890), (575, 860), (530, 800), (460, 738), (380, 700), (300, 678), (225, 662), (130, 655), (88, 632), (130, 600),
        (215, 582), (285, 566), (318, 530), (250, 505), (180, 488), (118, 470)]
staart = [(640, 862), (700, 900), (735, 960), (745, 1040), (690, 1000), (630, 990), (560, 1030), (552, 975), (570, 915), (600, 875)]
rugvin = [(430, 322), (440, 262), (472, 300), (490, 238), (515, 300), (548, 232), (565, 318), (600, 250), (618, 340), (655, 272), (668, 372), (700, 312), (712, 410), (740, 368), (760, 470)]
zachte_rug = [(770, 480), (820, 420), (880, 470), (905, 560), (870, 640), (850, 600)]
buikvin = [(540, 780), (520, 860), (560, 900), (600, 880), (610, 840)]
borstvin = [(430, 610), (360, 700), (390, 735), (450, 728), (500, 680)]
aarsvin = [(760, 820), (800, 880), (840, 860), (820, 790)]
for v, gl in ((rugvin, False), (zachte_rug, True), (staart, True), (buikvin, True), (aarsvin, True)): vorm(v, VIS_M, LIJN, 7, gl)
vorm(lijf, VIS_D, LIJN, 9)
# de lichte buik en onderkaak
vorm([(225, 655), (300, 640), (400, 650), (500, 690), (590, 760), (660, 830), (680, 870), (620, 890), (575, 860), (530, 800), (460, 738), (380, 700), (300, 678)], VIS_L)
vorm([(95, 630), (130, 600), (215, 582), (285, 568), (300, 610), (240, 655), (130, 652)], VIS_L)
# de bek open: binnenin licht, de bovenlip dik
vorm([(130, 600), (215, 582), (285, 566), (318, 530), (250, 505), (180, 488), (118, 470), (108, 540)], VIS_L, LIJN, 6)
vorm([(128, 492), (190, 505), (255, 520), (298, 532), (255, 556), (180, 566), (126, 570)], (0x3c, 0x3a, 0x2a))
lijn([(140, 452), (205, 455), (268, 488), (318, 530)], LIJN, 8)
for k in range(4): lijn([(150 + k * 38, 470 + k * 9), (150 + k * 38, 488 + k * 9)], VIS_M, 3, False)   # plooien in de bovenlip
# de wang en het kieuwdeksel, middentoon met lijnen
vorm([(300, 360), (360, 350), (395, 420), (400, 520), (375, 610), (320, 640), (300, 600), (310, 530), (285, 470), (270, 400)], VIS_M)
lijn([(330, 345), (385, 410), (398, 510), (372, 610), (330, 650)], LIJN, 8)
lijn([(300, 380), (345, 430), (360, 520), (340, 600)], LIJN, 4)
# de donkere streep in de lengte (grillig, zoals bij een zwartbaars) en donkere vegen op de rug
band = [(395, 455), (450, 440), (520, 470), (600, 500), (680, 545), (750, 600), (800, 670), (812, 730), (770, 790), (740, 770), (760, 720),
        (735, 680), (690, 650), (640, 620), (590, 600), (540, 585), (480, 560), (420, 540), (398, 510)]
q = spline(band); random.seed(3); q = [(x + random.uniform(-9, 9), y + random.uniform(-11, 11)) for x, y in q]; d.polygon(P(q), fill=LIJN)
for k in range(10):   # vegen van de rug naar de band
    x0 = 440 + k * 38; y0 = 0.42 * x0 + 160; lijn([(x0, y0), (x0 + 18, y0 + 50), (x0 + 22, y0 + 95)], LIJN, 9 - k * 0.4)
for k in range(8):    # schubben: korte lichte streepjes op de flank onder de band
    for j in range(3):
        x, y = 470 + k * 40 + j * 10, 610 + k * 24 + j * 24
        lijn([(x, y), (x + 16, y + 6)], VIS_M, 3, False)
lijn([(400, 330), (520, 360), (640, 420), (750, 500)], (0x3a, 0x3b, 0x2c), 10)
# vinstralen
def stralen(basis, toppen, dik=3):
    for b, t in zip(basis, toppen): lijn([b, t], LIJN, dik, False)
stralen([(615, 885)] * 5, [(720, 960), (735, 1025), (640, 985), (570, 1015), (565, 950)])
stralen([(800, 520)] * 4, [(830, 440), (870, 480), (890, 550), (870, 620)])
stralen([(440, 690)] * 3, [(380, 705), (395, 728), (440, 722)])
# het oog
d.ellipse([(275 - 24) * S, (408 - 24) * S, (275 + 24) * S, (408 + 24) * S], fill=VIS_L, outline=LIJN, width=5 * S)
d.ellipse([(275 - 11) * S, (408 - 11) * S, (275 + 11) * S, (408 + 11) * S], fill=LIJN)
d.ellipse([(271 - 4) * S, (404 - 4) * S, (271 + 4) * S, (404 + 4) * S], fill=VIS_L)

# ---------- slijtage over alles (de print op de foto is wat gebarsten) ----------
random.seed(7); slijt = Image.new('L', (W, H), 255); sd = ImageDraw.Draw(slijt)
for _ in range(1100):
    x, y, r = random.uniform(0, W), random.uniform(0, H), random.uniform(1, 4) * S
    sd.ellipse([x - r, y - r * 0.5, x + r, y + r * 0.5], fill=random.randint(40, 150))
a = ontwerp.getchannel('A'); ontwerp.putalpha(ImageChops.multiply(a, slijt.filter(ImageFilter.GaussianBlur(0.6 * S))))
ontwerp = ontwerp.resize((W // S, H // S), Image.LANCZOS)
if '--los' in sys.argv: ontwerp.save(UIT.replace('.png', '-los.png'))

# ---------- op de textuur: het ontwerp in het midden van PRINT_VAK, de rest shirtkleur ----------
T = 512; tex = Image.new('RGBA', (T, T), SHIRT + (255,))
RAND = 0.06    # deel van de textuur rondom dat effen blijft
ow = int(T * (1 - 2 * RAND)); oh = int(ow * 1250 / 1000)
if oh > T * (1 - 2 * RAND): oh = int(T * (1 - 2 * RAND)); ow = int(oh * 1000 / 1250)
klein = ontwerp.resize((ow, oh), Image.LANCZOS); tex.alpha_composite(klein, ((T - ow) // 2, (T - oh) // 2))
tex.convert('RGB').save(UIT); print('print', UIT, 'ontwerp', ow, 'x', oh, 'px op', T)
