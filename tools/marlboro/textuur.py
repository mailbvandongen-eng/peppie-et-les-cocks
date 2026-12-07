# Textuur (atlas) van het Marlboro-pakje en de slof (5-12, wachtrij nr. 12 en 13), getekend met code (PIL), indeling uit
# tools/bouwstenen/doos_atlas.py. python tools/marlboro/textuur.py <uitmap>  ->  <uitmap>/pakje.png, <uitmap>/slof.png
#
# Ontwerp: het klassieke rode Marlboro-pakje (King Size Box, harde doos met klapdeksel), zoals het in Frankrijk tot 2017 verkocht werd:
# wit met het rode "dak" (chevron) bovenaan, het woordmerk in een zware schreefletter, een klein wapentje, en de Franse waarschuwing
# "Fumer tue" in een zwart omrande band onderaan de voorkant (de achterkant: een tweede tekstwaarschuwing, zonder foto).
# Sinds 2017 is in Frankrijk alleen het neutrale pakje te koop (donker olijfgroen, Pantone 448 C, met een foto-waarschuwing op 65 %):
# dat is een andere textuur op dezelfde doos (vraag aan Paul). Geen foto van een echt pakje overgenomen; het woordmerk is nagetekend met
# een systeemletter (Georgia Bold), niet het echte logo.
import sys, os, json, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "bouwstenen"))
from doos_atlas import atlas, MARGE

UIT = sys.argv[1] if len(sys.argv) > 1 else "."
HIER = os.path.dirname(os.path.abspath(__file__))
FONT = "C:/Windows/Fonts/" if os.name == "nt" else "/usr/share/fonts/truetype/msttcorefonts/"
def F(naam, px): return ImageFont.truetype(os.path.join(FONT, naam), max(6, int(px)))
ROOD, WIT, ZWART, KARTON, GOUD = (200, 16, 46), (250, 249, 246), (24, 22, 22), (236, 232, 224), (201, 168, 92)

def tekst(dr, xy, s, font, kleur, midden=True):
    l, t, r, b = dr.textbbox((0, 0), s, font=font); x, y = xy
    dr.text((x - (r - l) / 2 - l if midden else x, y - (b - t) / 2 - t), s, font=font, fill=kleur)

def past(dr, s, naam, breed, hoog):
    """De grootste letter waarin s binnen breed x hoog past."""
    px = hoog
    while px > 6:
        f = F(naam, px); l, t, r, b = dr.textbbox((0, 0), s, font=f)
        if r - l <= breed and b - t <= hoog: return f
        px -= 1
    return F(naam, 6)

def dak(dr, w, h, onder_zij, top_punt, x0=0):
    """Het rode dak: rood van boven tot een omgekeerde V (de punt in het midden het hoogst)."""
    dr.polygon([(x0, 0), (x0 + w, 0), (x0 + w, onder_zij), (x0 + w / 2, top_punt), (x0, onder_zij)], fill=ROOD)

def wapen(dr, cx, cy, r):
    """Het wapentje (vereenvoudigd): een schildje met een kroontje, rood en zwart."""
    dr.ellipse((cx - r, cy - r * 0.85, cx + r, cy + r * 0.85), outline=ZWART, width=max(1, int(r / 7)))
    dr.polygon([(cx - r * 0.45, cy - r * 0.4), (cx + r * 0.45, cy - r * 0.4), (cx + r * 0.45, cy + r * 0.1), (cx, cy + r * 0.55), (cx - r * 0.45, cy + r * 0.1)], fill=ROOD)
    dr.polygon([(cx - r * 0.35, cy - r * 0.55), (cx - r * 0.2, cy - r * 0.8), (cx, cy - r * 0.6), (cx + r * 0.2, cy - r * 0.8), (cx + r * 0.35, cy - r * 0.55)], fill=ZWART)

def waarschuwing(dr, x0, y0, x1, y1, regels):
    """Franse tekstwaarschuwing: zwarte letters op wit, dikke zwarte rand."""
    dr.rectangle((x0, y0, x1, y1), fill=WIT); rw = max(2, int(min(x1 - x0, y1 - y0) * 0.06)); dr.rectangle((x0, y0, x1, y1), outline=ZWART, width=rw)
    n = len(regels); hh = (y1 - y0 - 4 * rw) / n
    f = min((past(dr, s, "arialbd.ttf", (x1 - x0) - 6 * rw, hh * 0.8) for s in regels), key=lambda f: f.size)
    for i, s in enumerate(regels): tekst(dr, ((x0 + x1) / 2, y0 + 2 * rw + hh * (i + 0.5)), s, f, ZWART)

def ruis(im, sterkte=5):
    a = np.asarray(im).astype(np.int16); a += np.random.default_rng(7).integers(-sterkte, sterkte + 1, a.shape[:2])[..., None]; return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

def zet(atl, A, naam, teken):
    """Teken vlak `naam` (w x h px) en zet het in de atlas met de randkleur doorgetrokken in de marge."""
    x0, y0, x1, y1 = A[naam]; w, h = x1 - x0, y1 - y0
    im = Image.new("RGB", (w, h), WIT); teken(im, ImageDraw.Draw(im), w, h); im = ruis(im)
    a = np.pad(np.asarray(im), ((MARGE, MARGE), (MARGE, MARGE), (0, 0)), mode="edge")
    atl.paste(Image.fromarray(a), (x0 - MARGE, y0 - MARGE))

# ---------------- pakje: 55 x 88 x 22 mm, deksel vanaf 64 mm ----------------
P = json.load(open(os.path.join(HIER, "pakje.json"), encoding="utf8"))
b, h, d = P["maat"]; W, H = P["W"], P["H"]; C = P["deksel"]["hoogte"]
A = atlas(P["maat"], W, H, P["deksel"]["kraag"]); atl = Image.new("RGB", (W, H), KARTON)
DAK_ZIJ, DAK_PUNT = 0.47, 0.27   # het dak (fractie van de hoogte vanaf boven): aan de zijkant tot 47 %, de punt in het midden tot 27 %

def voorkant(achter):
    def t(im, dr, w, hh):
        dak(dr, w, hh, DAK_ZIJ * hh, DAK_PUNT * hh)
        wapen(dr, w / 2, hh * 0.37, w * 0.075)
        f = past(dr, "Marlboro", "georgiab.ttf", w * 0.86, hh * 0.13); tekst(dr, (w / 2, hh * 0.535), "Marlboro", f, ZWART)
        tekst(dr, (w / 2, hh * 0.615), "FILTER CIGARETTES", past(dr, "FILTER CIGARETTES", "arialbd.ttf", w * 0.55, hh * 0.03), ZWART)
        if achter: waarschuwing(dr, w * 0.04, hh * 0.645, w * 0.96, hh * 0.975, ["Fumer provoque", "le cancer mortel", "du poumon"])
        else: waarschuwing(dr, w * 0.04, hh * 0.69, w * 0.96, hh * 0.975, ["Fumer", "tue"])
    return t
def zijkant(tekstje):
    def t(im, dr, w, hh):
        dr.rectangle((0, 0, w, DAK_ZIJ * hh), fill=ROOD)
        f = past(dr, tekstje, "arialbd.ttf", hh * 0.42, w * 0.5)
        tl = Image.new("RGBA", (int(hh * 0.5), int(w)), (0, 0, 0, 0)); tekst(ImageDraw.Draw(tl), (tl.width / 2, tl.height / 2), tekstje, f, ZWART)
        tl = tl.rotate(90, expand=True); im.paste(tl, (int((w - tl.width) / 2), int(hh * 0.72 - tl.height / 2)), tl)
    return t
zet(atl, A, "voor", voorkant(False)); zet(atl, A, "achter", voorkant(True))
zet(atl, A, "links", zijkant("20 cigarettes")); zet(atl, A, "rechts", zijkant("Philip Morris France"))
zet(atl, A, "boven", lambda im, dr, w, hh: dr.rectangle((0, 0, w, hh), fill=ROOD))
def onder(im, dr, w, hh):
    tekst(dr, (w / 2, hh * 0.5), "Marlboro  20", past(dr, "Marlboro  20", "georgiab.ttf", w * 0.6, hh * 0.4), ZWART)
zet(atl, A, "onder", onder)
zet(atl, A, "deksel-binnen", lambda im, dr, w, hh: dr.rectangle((0, 0, w, hh), fill=KARTON))
for n in ("kraag-voor", "kraag-achter", "kraag-links", "kraag-rechts"): zet(atl, A, n, lambda im, dr, w, hh: dr.rectangle((0, 0, w, hh), fill=KARTON))
def filters(im, dr, w, hh):
    # het zilverpapier (goud aan de binnenkant van de kraag) en 20 filters in 7-6-7
    dr.rectangle((0, 0, w, hh), fill=GOUD)
    r = min(w / 7, hh / 3) * 0.5 * 0.97; rg = np.random.default_rng(3)
    for rij, n in enumerate((7, 6, 7)):
        cy = hh / 2 + (rij - 1) * 2 * r * 0.87
        for i in range(n):
            cx = w / 2 + (i - (n - 1) / 2) * 2 * r
            dr.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(236, 230, 214), outline=(190, 182, 160))
            for _ in range(int(r * r * 0.6)):
                a, q = rg.random() * 6.283, r * 0.85 * np.sqrt(rg.random()); x, y = cx + q * np.cos(a), cy + q * np.sin(a); g = int(rg.integers(205, 240)); dr.point((x, y), fill=(g, g - 6, g - 20))
zet(atl, A, "kraag-boven", filters)
atl.save(os.path.join(UIT, "pakje.png")); print("pakje.png", W, "x", H, "%.1f px/mm" % (A["_px_per_m"] / 1000))

# ---------------- slof: 10 pakjes, 280 x 46 x 90 mm (plat liggend) ----------------
S = json.load(open(os.path.join(HIER, "slof.json"), encoding="utf8"))
b, h, d = S["maat"]; W, H = S["W"], S["H"]
A = atlas(S["maat"], W, H); atl = Image.new("RGB", (W, H), WIT)
def groot(achter):
    # de grote kant (boven/onder): het pakje dwars, het dak aan de linkerkant, de punt naar rechts; rechts de waarschuwing
    def t(im, dr, w, hh):
        dr.polygon([(0, 0), (w * 0.30, 0), (w * 0.42, hh / 2), (w * 0.30, hh), (0, hh)], fill=ROOD)
        wapen(dr, w * 0.475, hh * 0.5, hh * 0.13)
        tekst(dr, (w * 0.66, hh * 0.42), "Marlboro", past(dr, "Marlboro", "georgiab.ttf", w * 0.30, hh * 0.32), ZWART)
        tekst(dr, (w * 0.66, hh * 0.66), "10 PAQUETS DE 20 CIGARETTES", past(dr, "10 PAQUETS DE 20 CIGARETTES", "arialbd.ttf", w * 0.25, hh * 0.08), ZWART)
        if achter: waarschuwing(dr, w * 0.82, hh * 0.08, w * 0.985, hh * 0.92, ["Fumer", "provoque", "le cancer", "mortel du", "poumon"])
        else: waarschuwing(dr, w * 0.82, hh * 0.08, w * 0.985, hh * 0.92, ["Fumer", "tue"])
    return t
def lang(im, dr, w, hh):
    dr.polygon([(0, 0), (w * 0.30, 0), (w * 0.36, hh / 2), (w * 0.30, hh), (0, hh)], fill=ROOD)
    tekst(dr, (w * 0.62, hh * 0.5), "Marlboro", past(dr, "Marlboro", "georgiab.ttf", w * 0.3, hh * 0.6), ZWART)
def kop(im, dr, w, hh):
    dr.rectangle((0, 0, w, hh), fill=ROOD); tekst(dr, (w / 2, hh * 0.5), "Marlboro", past(dr, "Marlboro", "georgiab.ttf", w * 0.8, hh * 0.45), WIT)
zet(atl, A, "boven", groot(False)); zet(atl, A, "onder", groot(True))
zet(atl, A, "voor", lang); zet(atl, A, "achter", lang); zet(atl, A, "links", kop); zet(atl, A, "rechts", kop)
atl.save(os.path.join(UIT, "slof.png")); print("slof.png", W, "x", H, "%.1f px/mm" % (A["_px_per_m"] / 1000))
