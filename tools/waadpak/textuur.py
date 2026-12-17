# python tools/waadpak/textuur.py '<pak-json>' '<maten-json>' <uit.png>
# Tekent het textuurvel (1024x1024) van één waadpak: de kleuren, laarzen, bies, borstzak, logo, kniestukken, naden, plooien en (Dave) de vlek.
# Het vel is een vlakke projectie: links de voorkant (zoals je hem van voren ziet), rechts de achterkant (van achteren gezien), bovenin een strook
# voor de schouderbanden en de gespen. bouw.py legt de UV's met dezelfde som (zie VEL hieronder), zodat alles op de goede plek op het pak valt.
# De korrel van de stof komt uit echte texturen van ambientCG (CC0): neopreen = Fabric030, nylon/PVC = Fabric036, rubber = Rubber004 (tools/waadpak/bron).
import sys, json, math, random, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

VEL = {"px": 640, "zrij0": 1023, "voorX": 256, "achterX": 768, "band": (8, 56), "gesp": (100, 120)}
HIER = os.path.dirname(os.path.abspath(__file__))
P = json.loads(sys.argv[1]); M = json.loads(sys.argv[2]); UIT = sys.argv[3]
PX = VEL["px"]
TOONDONKER = 0.74
def kl(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def V(x, z): return (VEL["voorX"] + x * PX, VEL["zrij0"] - z * PX)       # voorkant
def A(x, z): return (VEL["achterX"] - x * PX, VEL["zrij0"] - z * PX)     # achterkant (van achteren gezien)
def rij(z): return VEL["zrij0"] - z * PX

N = 1024
img = Image.new('RGB', (N, N), kl(P['kleur'])); d = ImageDraw.Draw(img)
zt, ztA, dip = M['ztV'], M['ztA'], M['dip']
laarsTop = M['laarsTop']

# ---- laarzen: alles onder de laarsrand, in beide helften ----
d.rectangle([0, rij(laarsTop), N, N], fill=kl(P['laars']))
d.rectangle([0, rij(M['zool']), N, N], fill=kl(P['zool']))
# een iets donkerder band net boven de zool (de rubberen rand), en een omgeslagen rand bovenaan de laars
def mix(a, b, t): a, b = kl(a) if isinstance(a, str) else a, kl(b) if isinstance(b, str) else b; return tuple(int(a[i] * (1 - t) + b[i] * t) for i in range(3))
d.rectangle([0, rij(M['zool'] + 0.035), N, rij(M['zool'])], fill=mix(P['laars'], P['zool'], 0.35))
d.rectangle([0, rij(laarsTop), N, rij(laarsTop - 0.018)], fill=mix(P['laars'], '#000000', 0.18))
if P.get('laarsRand'):   # Fox Rage: een oranje labeltje bovenaan de laars, aan de buitenkant
    for s in (-1, 1):
        x = s * (M['beenX'] + 0.035); d.rectangle([*V(x - 0.012, laarsTop - 0.03), *V(x + 0.012, laarsTop - 0.05)], fill=kl(P['laarsRand']))

# ---- bies langs de bovenrand (voor en achter), en de naden ----
def bovenrand(z0, F, dikte, kleur):
    pts = []
    for i in range(0, 61):
        x = -0.30 + i * 0.01; z = z0 - dip * (x / 0.18) ** 2
        pts.append(F(x, z))
    for (a, b) in zip(pts, pts[1:]):
        d.line([a, (a[0], a[1] + dikte * PX)], fill=kleur, width=7)
        d.polygon([a, b, (b[0], b[1] + dikte * PX), (a[0], a[1] + dikte * PX)], fill=kleur)
bovenrand(zt, V, 0.014, kl(P['bies'])); bovenrand(ztA, A, 0.014, kl(P['bies']))
if P.get('naad'):   # PVC: gelaste naden in het midden voor en achter en aan de binnenkant van de benen
    naad = mix(P['kleur'], '#000000', 0.25)
    d.line([V(0, zt - 0.02), V(0, M['kruis'])], fill=naad, width=2); d.line([A(0, ztA - 0.02), A(0, M['kruis'])], fill=naad, width=2)
if P.get('koord'):   # trekkoord in de zoom, met de twee uiteinden die voor in het midden hangen
    for F, z0 in ((V, zt), (A, ztA)):
        pts = [F(-0.3 + i * 0.01, z0 - 0.022 - dip * ((-0.3 + i * 0.01) / 0.18) ** 2) for i in range(61)]
        d.line(pts, fill=(25, 25, 25), width=3)
    for dx in (-0.012, 0.012):
        d.line([V(dx, zt - 0.022), V(dx * 1.6, zt - 0.16)], fill=(25, 25, 25), width=3)
        d.ellipse([*V(dx * 1.6 - 0.006, zt - 0.155), *V(dx * 1.6 + 0.006, zt - 0.17)], fill=(30, 30, 30))

# ---- borst ----
b = P.get('borst') or {}
if b.get('soort') == 'paneel':   # Fox Rage: donkergrijs borstvlak met een grote zak met klittenbandklep
    d.rounded_rectangle([*V(-0.105, zt - 0.045), *V(0.105, zt - 0.30)], radius=18, fill=kl(b['kleur']))
    d.rounded_rectangle([*V(-0.095, zt - 0.06), *V(0.095, zt - 0.115)], radius=8, fill=kl(b['klep']))
    d.line([V(-0.09, zt - 0.118), V(0.09, zt - 0.118)], fill=(30, 30, 30), width=2)
    for x in (-0.105, 0.105):   # stiksels langs het paneel
        d.line([V(x * 0.97, zt - 0.05), V(x * 0.97, zt - 0.29)], fill=mix(b['kleur'], '#000000', 0.35), width=1)
elif b.get('soort') == 'zak':   # Shakespeare Sigma: zak met zwarte klep op de borst
    d.rectangle([*V(-0.085, zt - 0.06), *V(0.085, zt - 0.075)], fill=kl(b['klep']))
    d.rounded_rectangle([*V(-0.085, zt - 0.06), *V(0.085, zt - 0.16)], radius=6, outline=mix(P['kleur'], '#000000', 0.3), width=2)
    d.rectangle([*V(-0.07, zt - 0.075), *V(0.07, zt - 0.085)], fill=kl(b['klep']))
elif b.get('soort') == 'rondlogo':   # Fox Lightweight: klein rond oranje embleem
    cx, cz, r = 0.055, zt - 0.075, 0.016
    d.ellipse([*V(cx - r, cz + r), *V(cx + r, cz - r)], fill=(20, 20, 20)); r2 = r * 0.78
    d.ellipse([*V(cx - r2, cz + r2), *V(cx + r2, cz - r2)], fill=kl(b['kleur']))
    d.polygon([V(cx - 0.008, cz + 0.006), V(cx + 0.008, cz + 0.006), V(cx, cz - 0.009)], fill=(30, 30, 30))

lg = P.get('logo')
if lg:
    try: fnt = ImageFont.truetype("C:/Windows/Fonts/impact.ttf", int(lg['h'] * PX))
    except Exception: fnt = ImageFont.load_default()
    z = zt + lg['dz']
    for i, t in enumerate(lg['tekst']):
        cx, cy = V(lg['x'], z - i * lg['h'] * 1.15)
        w = d.textlength(t, font=fnt); d.text((cx - w / 2, cy), t, font=fnt, fill=kl(lg['kleur']))

# ---- knieën (alleen voor) ----
k = P.get('knie') or {}
for s in (-1, 1):
    x, z = s * M['beenX'], M['knie']
    if k.get('soort') == 'ribbel':
        d.rounded_rectangle([*V(x - 0.055, z + 0.11), *V(x + 0.055, z - 0.10)], radius=10, fill=kl(k['kleur']))
        for i in range(8):
            zz = z + 0.09 - i * 0.025; d.rounded_rectangle([*V(x - 0.04, zz), *V(x + 0.04, zz - 0.014)], radius=4, fill=mix(k['kleur'], '#000000', 0.22))
    elif k.get('soort') == 'rond':
        d.ellipse([*V(x - 0.05, z + 0.065), *V(x + 0.05, z - 0.065)], fill=kl(k['kleur']))
        d.ellipse([*V(x - 0.05, z + 0.065), *V(x + 0.05, z - 0.065)], outline=mix(k['kleur'], '#000000', 0.25), width=2)

# ---- lubberig (Wim): plooischaduwen op de benen en bij de laarzen, gelijk met de plooien in het model ----
if P.get('lubber'):
    random.seed(7)
    schaduw = Image.new('L', (N, N), 0); sd = ImageDraw.Draw(schaduw)
    for F in (V, A):
        for s in (-1, 1):
            for p in M['plooien']:
                z = p; x0 = s * M['beenX']; bocht = random.uniform(-0.02, 0.02)
                pts = [F(x0 + (t - 0.5) * 0.24, z + bocht * math.sin(t * math.pi) + 0.012 * (t - 0.5) * s) for t in [i / 12 for i in range(13)]]
                sd.line(pts, fill=random.randint(70, 120), width=random.randint(5, 9))
            for p in M['plooienRomp']:
                pts = [F((t - 0.5) * 0.5, p + 0.02 * math.sin(t * math.pi)) for t in [i / 16 for i in range(17)]]
                sd.line(pts, fill=random.randint(40, 70), width=6)
    schaduw = schaduw.filter(ImageFilter.GaussianBlur(4))
    donker = Image.new('RGB', (N, N), mix(P['kleur'], '#000000', 0.45))
    masker = schaduw.copy(); masker.paste(0, (0, int(rij(laarsTop)), N, N))
    img = Image.composite(donker, img, masker); d = ImageDraw.Draw(img)

# ---- Dave: een bruine schijtvlek bij zijn reet (achterkant, tussen de billen, uitgelopen naar beneden) ----
if P.get('vlek'):
    random.seed(42)
    lagen = [((92, 62, 28), 0.85, 1.0), ((78, 50, 20), 0.95, 0.72), ((58, 36, 14), 1.0, 0.45)]
    cx, cz = 0.012, M['bil'] - 0.02
    for kleur, sterk, schaal in lagen:
        m = Image.new('L', (N, N), 0); md = ImageDraw.Draw(m)
        for _ in range(16):
            ex = random.uniform(-0.045, 0.045) * schaal; ez = random.uniform(-0.05, 0.035) * schaal
            rx = random.uniform(0.018, 0.04) * schaal; rz = random.uniform(0.015, 0.035) * schaal
            md.ellipse([*A(cx + ex + rx, cz + ez + rz), *A(cx + ex - rx, cz + ez - rz)], fill=int(255 * sterk))   # achterkant: x loopt andersom
        if schaal == 1.0:   # uitgelopen strepen naar beneden, langs de binnenkant van de dijen
            for ex in (-0.025, 0.0, 0.03):
                md.line([A(cx + ex, cz - 0.02), A(cx + ex * 1.3, cz - random.uniform(0.07, 0.11))], fill=int(255 * 0.7), width=random.randint(6, 10))
        m = m.filter(ImageFilter.GaussianBlur(3))
        img = Image.composite(Image.new('RGB', (N, N), kleur), img, m)
    d = ImageDraw.Draw(img)

# ---- (8-12) riem: een waadriem om het middel (Bob: ref/bob-waadpak-meerval.jpg), zwart met een gesp voor ----
if P.get('riem'):
    R = P['riem']; zr = M['kruis'] + R.get('boven', 0.2); h = R.get('breed', 0.04) / 2
    d.rectangle([0, rij(zr + h), N, rij(zr - h)], fill=kl(R.get('kleur', '#151515')))   # rondom: de hele rij van het vel
    d.rectangle([*V(-0.03, zr + h + 0.006), *V(0.03, zr - h - 0.006)], fill=kl(R.get('gesp', '#2a2a2a')))

# ---- de stof: korrel uit de echte textuur, op ware grootte herhaald (vel: 640 px per meter) ----
stof = {'neopreen': 'neopreen-Fabric030.jpg', 'nylon': 'nylon-Fabric036.jpg'}[P['stof']]
def korrel(naam, tegel, sterk):
    t = Image.open(os.path.join(HIER, 'bron', naam)).convert('L').resize((tegel, tegel), Image.LANCZOS)
    vol = Image.new('L', (N, N))
    for y in range(0, N, tegel):
        for x in range(0, N, tegel): vol.paste(t, (x, y))
    # alleen de fijne korrel (hoogdoorlaat): grote vlekken in de foto zouden in de toonstijl als camouflage-vlekken verschijnen
    vaag = vol.filter(ImageFilter.GaussianBlur(6))
    return ImageChops.add(ImageChops.subtract(vol, vaag, 1, 128).point(lambda v: max(0, min(255, int(128 + (v - 128) * sterk)))), Image.new('L', (N, N), 0))
kp = korrel(stof, 160 if P['stof'] == 'neopreen' else 192, 0.9 if P['stof'] == 'neopreen' else 0.6)
kr = korrel('rubber-Rubber004.jpg', 128, 0.8)
kp.paste(kr.crop((0, int(rij(laarsTop)), N, N)), (0, int(rij(laarsTop))))
def zacht_licht(a, k):   # korrel erover: 128 = niets, lichter/donkerder per pixel
    ka = k.convert('RGB'); return ImageChops.soft_light(a, ka)
img = zacht_licht(img, kp)

# ---- de strook bovenin: schouderbanden en gespen ----
d = ImageDraw.Draw(img); bd = P['band']; r0, r1 = VEL['band']
d.rectangle([0, r0, N, r1], fill=kl(bd['kleur']))
d.rectangle([0, r0, N, r0 + 4], fill=kl(bd['rand'])); d.rectangle([0, r1 - 4, N, r1], fill=kl(bd['rand']))
if bd.get('tekst'):   # het FOX-patroon op de elastische band
    try: fnt = ImageFont.truetype("C:/Windows/Fonts/impact.ttf", int((r1 - r0) * 0.62))
    except Exception: fnt = ImageFont.load_default()
    x = 6
    while x < N:
        d.text((x, r0 + (r1 - r0) * 0.17), bd['tekst'], font=fnt, fill=kl(bd['tekstKleur'])); x += int(d.textlength(bd['tekst'], font=fnt)) + 46
    if bd['kleur'].lower() in ('#e27b1c',):   # Fox Lightweight: zwarte ruitjes tussen de letters
        for x in range(60, N, 104): d.polygon([(x, (r0 + r1) / 2 - 9), (x + 9, (r0 + r1) / 2), (x, (r0 + r1) / 2 + 9), (x - 9, (r0 + r1) / 2)], fill=kl(bd['rand']))
g0, g1 = VEL['gesp']; d.rectangle([0, g0, 64, g1], fill=(18, 18, 18)); d.rectangle([64, g0, 128, g1], fill=(60, 60, 60))
# het spel tekent kleren in toonstijl, en die maakt alles lichter (gemeten 1-12: grijs #8e908f kwam in beeld als ± #c6c4bc).
# Daarom het hele vel iets donkerder, zodat het pak in het spel de kleur van de productfoto heeft.
img = img.point(lambda v: int(v * TOONDONKER))
img.save(UIT); print('textuur', UIT)
