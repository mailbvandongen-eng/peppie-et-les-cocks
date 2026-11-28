# blender -b -P tools/zwembad/robot.py -- <uit.glb>
# De zwembadrobot Maytronics Dolphin S300i (de "Dolphin Family S300i"): bodemrobot met rupsbanden, twee PVC-borstels,
# filter van boven, draaibare kabelaansluiting (swivel) bovenop.
# Maten (maytronics.com, Dolphin S300i 99996225-EUI): 44,28 cm lang, 40,23 cm breed, 29,76 cm hoog, 8,39 kg, kabel 18 m
# met swivel, caddy erbij. Vorm en verhoudingen uit de productfoto's van toppy.nl (product 7753): zij- en vooraanzicht
# (gemeten: 26,6 px/cm op het zijaanzicht), schuin vooraanzicht en de caddy-foto's.
#   - rupsbanden: blauw rubber met nokken (steek ~1,9 cm), groot voorwiel (r 6,7 cm incl. nokken), klein achterwiel (r 4 cm),
#     donkergrijze zijplaat met "by maytronics";
#   - wit bovenhuis met het Dolphin-logo, LED-sleuf en "S 300i" op de voorkant, wit filterdeksel bovenop met greep;
#   - donkergrijze zijpanelen + hengsel (greep dwars over de voorkant, armen schuin naar achteren omlaag), blauwe roosters;
#   - donkergrijs onderhuis met verticale koelribben achter;
#   - blauwe "wonder"-borstels voor en achter.
# Logo's/opschriften: uit de productfoto's geknipt (tools/zwembad/textuur.py), "S 300i" opnieuw gezet.
# Voor = rijrichting = +z. De robot kijkt naar +z, dus zijn linkerkant is +x en zijn rechterkant -x.
# Nodes voor het spel: rupsband-links / rupsband-rechts (armaturen met de rupsband als skinned mesh), wiel-*-voor/achter,
# borstel-voor / borstel-achter (draaipunt op hun as), kabel-aansluiting (leeg punt boven op de swivel).
# Clip "rijden" (0,5 s, naadloos herhalend): banden schuiven 6 nokken op (0,23 m/s), wielen en borstels draaien mee.
import bpy, sys, os, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gemeen import *

UIT = sys.argv[sys.argv.index('--') + 1:][0]
leeg()

# ---------- materialen ----------
WIT = mat('wit', '#e4e6e5', 0.28)
LICHT = mat('lichtgrijs', '#cfd2d4', 0.35)
GRIJS = mat('antraciet', '#34373e', 0.3)
RIB = mat('ribben', '#3d3d47', 0.45, normaal='ribben-normaal.png')
PLAAT = mat('plaat', '#42424a', 0.38)
BLAUW = mat('blauw', '#2d4fc8', 0.45)
RUBBER = mat('rubber', '#2c4dc0', 0.62)
ZWART = mat('zwart', '#141518', 0.5)
LED = mat('led', '#1b2b55', 0.3, emissie=('#5aa8ff', 1.5))
DECAL = mat('opschrift', '#ffffff', 0.3, beeld='robot-decals.png')

FPS, T = 24, 0.5; NF = int(FPS * T)
sc.render.fps = FPS; sc.frame_start = 0; sc.frame_end = NF

# ---------- rupsbanden ----------
H = 0.0065                       # nok-hoogte
LENGTE = 0.4428
M1, M2 = 20, 11                  # tanden voorwiel / achterwiel (steek past op de rupsband)
X_IN, X_UIT = 0.156, 0.2011

class Pad:
    """gesloten rupsbaan in het (z, y)-vlak: onder van voor naar achter, achterwiel, boven naar voren, voorwiel."""
    def __init__(s, c1, r1, c2, r2):
        s.c1, s.r1, s.c2, s.r2 = np.array(c1), r1, np.array(c2), r2
        D = s.c2 - s.c1; d = np.linalg.norm(D); a = math.atan2(D[1], D[0]); b = math.acos((r1 - r2) / d)
        s.th_boven, s.th_onder = a + b, a - b              # normaalhoeken van de raaklijnen
        def pt(c, r, th): return c + r * np.array([math.cos(th), math.sin(th)])
        s.A1, s.A2 = pt(s.c1, r1, s.th_onder), pt(s.c2, r2, s.th_onder)     # onderste raaklijn: voor -> achter
        s.B2, s.B1 = pt(s.c2, r2, s.th_boven), pt(s.c1, r1, s.th_boven)     # bovenste raaklijn: achter -> voor
        s.l_onder = np.linalg.norm(s.A2 - s.A1); s.l_boven = np.linalg.norm(s.B1 - s.B2)
        s.hk2 = (s.th_boven - s.th_onder) % (2 * math.pi)   # achterwiel: van th_onder naar th_boven (tegen de klok in)
        s.hk1 = (s.th_onder - s.th_boven) % (2 * math.pi)   # voorwiel: van th_boven naar th_onder
        s.L = s.l_onder + r2 * s.hk2 + s.l_boven + r1 * s.hk1
    def op(s, u):
        """positie (z, y) en raaklijn (dz, dy) op booglengte u."""
        u %= s.L
        if u < s.l_onder:
            d = (s.A2 - s.A1) / s.l_onder; return s.A1 + d * u, d
        u -= s.l_onder
        if u < s.r2 * s.hk2:
            th = s.th_onder + u / s.r2; return s.c2 + s.r2 * np.array([math.cos(th), math.sin(th)]), np.array([-math.sin(th), math.cos(th)])
        u -= s.r2 * s.hk2
        if u < s.l_boven:
            d = (s.B1 - s.B2) / s.l_boven; return s.B2 + d * u, d
        u -= s.l_boven
        th = s.th_boven + u / s.r1; return s.c1 + s.r1 * np.array([math.cos(th), math.sin(th)]), np.array([-math.sin(th), math.cos(th)])

def maak_pad(p):
    r1, r2 = M1 * p / (2 * math.pi), M2 * p / (2 * math.pi)
    c1 = (LENGTE / 2 - r1 - H, r1 + H); c2 = (-LENGTE / 2 + r2 + H, r2 + H)
    return Pad(c1, r1, c2, r2)
# steek zo kiezen dat de omtrek een geheel aantal nokken is
p = 0.019; N = round(maak_pad(p).L / p)
lo, hi = 0.015, 0.024
for _ in range(60):
    mid = (lo + hi) / 2
    if maak_pad(mid).L / mid > N: lo = mid
    else: hi = mid
STEEK = (lo + hi) / 2; PAD = maak_pad(STEEK)
K = 6; V = K * STEEK / T
print(f'rupsband: {N} nokken, steek {STEEK * 1000:.2f} mm, r voor {PAD.r1 * 100:.2f} cm, r achter {PAD.r2 * 100:.2f} cm, '
      f'omtrek {PAD.L:.3f} m, snelheid {V:.3f} m/s')

def rups_frame(u, xc):
    (z, y), (dz, dy) = PAD.op(u)
    T_ = np.array([0, dy, dz]); Nn = np.array([0, -dz, dy])    # naar buiten = rechts van de looprichting in (z, y)... controleren
    # buitennormaal: weg van het midden van de lus
    mid = (PAD.c1 + PAD.c2) / 2
    if (np.array([z, y]) - mid) @ np.array([Nn[2], Nn[1]]) < 0: Nn = -Nn
    return np.array([xc, y, z]), T_, Nn

def rupsband(kant):
    zij = 'links' if kant > 0 else 'rechts'
    xa, xb = sorted((kant * X_IN, kant * X_UIT)); xc = (xa + xb) / 2
    namen = [f'rups-{zij}_{i:02d}' for i in range(N)]
    u_bot = [i * STEEK for i in range(N)]
    rust = []
    for u in u_bot:
        p_, T_, N_ = rups_frame(u, xc); rust.append(frame(p_, T_, N_))
    arm = skelet(f'rupsband-{zij}', [(nm, tuple(np.array(r.col[3][:3]))) for nm, r in zip(namen, rust)])
    verts, faces, gew = [], [], []
    # band: 4 hoekpunten per doorsnede, elke kwart steek een doorsnede
    ns = N * 4; ringen = []
    for k in range(ns):
        u = k * STEEK / 4; p_, T_, N_ = rups_frame(u, xc)
        i0 = int(u / STEEK) % N; w = (u / STEEK) % 1.0; ww = [(namen[i0], 1 - w), (namen[(i0 + 1) % N], w)]
        ring = []
        for (x, d) in ((xa, 0.0), (xb, 0.0), (xb, -0.0042), (xa, -0.0042)):
            q = p_ + N_ * d; q[0] = x; ring.append(len(verts)); verts.append(tuple(q)); gew.append(ww)
        ringen.append(ring)
    for k in range(ns):
        a, b = ringen[k], ringen[(k + 1) % ns]
        for j in range(4): faces.append((a[j], a[(j + 1) % 4], b[(j + 1) % 4], b[j]))
    # nokken: trapezium dwars over de band, met een kleine inkeping in het midden
    for i, u in enumerate(u_bot):
        p_, T_, N_ = rups_frame(u, xc)
        for (x0, x1) in ((xa + 0.0015, xc - 0.0015), (xc + 0.0015, xb - 0.0015)):
            b0 = len(verts)
            for (t, h) in ((-0.0034, -0.0004), (0.0034, -0.0004), (0.0022, H), (-0.0022, H)):
                for x in (x0, x1):
                    q = p_ + T_ * t + N_ * h; q[0] = x; verts.append(tuple(q)); gew.append([(namen[i], 1.0)])
            # volgorde: (t0,x0)=0 (t0,x1)=1 (t1,x0)=2 (t1,x1)=3 (t2,x0)=4 (t2,x1)=5 (t3,x0)=6 (t3,x1)=7
            for f in ((0, 2, 4, 6), (1, 7, 5, 3), (0, 6, 7, 1), (2, 3, 5, 4), (6, 4, 5, 7)):
                faces.append(tuple(b0 + v for v in f))
    o = maak(f'rupsband-{zij}-band', verts, faces, RUBBER, glad=False); normalen(o)
    huid(o, arm, gew)
    def fr(f):
        out = []
        for u in u_bot:
            p_, T_, N_ = rups_frame(u + V * f / FPS, xc); out.append(frame(p_, T_, N_))
        return out
    bak_botten(arm, rust, fr, NF, 'rijden')
    # zijplaten (binnen- en buitenkant) en de wielen
    omtrek = []
    for k in range(96):
        p_, T_, N_ = rups_frame(k * PAD.L / 96, xc); omtrek.append((p_, N_))
    def plaat_ring(x, krimp):
        uit = []
        for (q, n_) in omtrek:
            q2 = q - n_ * (0.0052 + krimp); uit.append((x, q2[1], q2[2]))
        return uit
    xs = kant * X_UIT; xi = kant * X_IN
    lagen = [plaat_ring(xs - kant * 0.0002, 0.006), plaat_ring(xs - kant * 0.0015, 0.0045), plaat_ring(xs - kant * 0.003, 0.0035),
             plaat_ring(xs - kant * 0.0045, 0.002), plaat_ring(xs - kant * 0.006, 0.0), plaat_ring(xi + kant * 0.001, 0.0)]
    verts, faces = [], []
    for l in lagen: verts += l
    n96 = len(omtrek)
    for a in range(len(lagen) - 1):
        for j in range(n96): faces.append((a * n96 + j, a * n96 + (j + 1) % n96, (a + 1) * n96 + (j + 1) % n96, (a + 1) * n96 + j))
    cen = (PAD.c1 + PAD.c2) / 2
    for a, x in ((0, xs - kant * 0.0002), (len(lagen) - 1, xi + kant * 0.001)):
        c = len(verts); verts.append((x, cen[1], cen[0]))
        for j in range(n96): faces.append((c, a * n96 + (j + 1) % n96, a * n96 + j))
    pl = maak(f'rupsplaat-{zij}', verts, faces, PLAAT); normalen(pl); glad_hoek(pl, 35)
    # "by maytronics" op de buitenplaat: rechts = -z aan de +x-kant, +z aan de -x-kant
    plakker(f'rupsplaat-{zij}-opschrift', pl, (xs + kant * 0.01, 0.057, 0.024), (-kant, 0, 0), (0, 0, -kant), 0.074, 0.0165,
            (56 / 512, 155 / 256, 456 / 512, 244 / 256), DECAL, nx=4, ny=1, afstand=0.0004)
    for (c, r, nm) in ((PAD.c1, PAD.r1, 'voor'), (PAD.c2, PAD.r2, 'achter')):
        w = cilinder(f'wiel-{zij}-{nm}', (-0.0185, 0, 0), (0.0185, 0, 0), r - 0.0048, GRIJS, k=M1 * 2 if nm == 'voor' else M2 * 2)
        w.location = P(xc, c[1], c[0])
        draai_x(w, K * STEEK / r, NF, 'rijden')
    return arm

rupsband(+1); rupsband(-1)

# ---------- onderhuis (donkergrijs, koelribben) ----------
def onderhuis():
    st = sorted(kop(0.150, 1, 0.02, 0.150, 0.072, 0.20) + kop(-0.186, -1, 0.02, 0.150, 0.072, 0.20), key=lambda s: s[0])
    o = loft('onderhuis', st, RIB, n=5, M=56, uvschaal=0.08)
    # zuigmond / bodemplaat tussen de borstels
    loft('bodemplaat', sorted(kop(-0.13, -1, 0.01, 0.148, 0.046, 0.08) + kop(0.13, 1, 0.01, 0.148, 0.046, 0.08), key=lambda s: s[0]), ZWART, n=6, M=32)
    return o
onderhuis()

# ---------- bovenhuis (wit) ----------
def schuin(x, y, z):
    """voorkant loopt naar boven toe iets naar achteren (zijaanzicht)."""
    if z > 0: z -= 0.30 * max(0.0, y - 0.21) * min(1.0, z / 0.17)
    return [x, y, z]
KAP_ST = sorted(kop(0.170, 1, 0.030, 0.163, 0.100, 0.287) + kop(-0.199, -1, 0.034, 0.163, 0.100, 0.287), key=lambda s: s[0])
# tussenstations voor een gelijkmatig net
extra = [(z, 0.163, 0.100, 0.287) for z in np.linspace(-0.15, 0.13, 8)]
KAP_ST = sorted(KAP_ST + extra, key=lambda s: s[0])
kap = loft('bovenhuis', KAP_ST, WIT, n=3.5, M=64, taper=0.19, taper_onder=0.07, vervorm=schuin)
ONDER_PT, ONDER_N = (0, 0.137, 0.0), (0, -1.0, -0.273)
snij(kap, ONDER_PT, ONDER_N)

# zijpanelen + achterkant (antraciet): dezelfde vorm iets groter, alleen achter de schuine lijn en onder het deksel
kuip = loft('zijpanelen', [(z * 1.022, hw + 0.0045, y0 - 0.004, y1 + 0.0035) for (z, hw, y0, y1) in KAP_ST], GRIJS, n=3.5, M=64,
            taper=0.19, taper_onder=0.07, vervorm=schuin)
snij(kuip, (0, 0.129, 0.0), ONDER_N)
snij(kuip, (0, 0.243, 0), (0, 1, 0))
snij(kuip, (0, 0.29, 0.14), (0, -0.095, 0.14))
stevig(kuip, 0.0025)
glad_hoek(kuip, 50)
# hengsel: greep dwars over de voorkant, armen schuin omlaag naar achteren langs de zijkanten
arm_r = [(0.171, 0.142, 0.012), (0.172, 0.20, 0.060), (0.169, 0.250, 0.103), (0.152, 0.283, 0.137), (0.115, 0.293, 0.150), (0.0, 0.297, 0.153)]
pad = arm_r + [(-x, y, z) for (x, y, z) in arm_r[::-1][1:]]
pad = catmull(pad, 8)
veeg('hengsel', pad, (0, 0.17, 0.05), lambda f: 0.050 + 0.012 * math.sin(math.pi * f) ** 6, 0.015, GRIJS, n=5, M=28)

# blauwe roosters op de armen
def rooster(kant):
    zij = 'links' if kant > 0 else 'rechts'
    x0 = kant * 0.1795; c = np.array([0.199, 0.052])      # (y, z) midden
    hoek = math.radians(42)                               # schuin langs de arm
    def pt(a, b):                                         # a langs de arm, b loodrecht
        da = np.array([math.sin(hoek), math.cos(hoek)]); db = np.array([math.cos(hoek), -math.sin(hoek)])
        q = c + da * a + db * b; return (q[0], q[1])
    verts, faces = [], []
    # rand: afgeronde rechthoek, buiten- en binnenrand, 2 lagen dik
    def omtrek(ha, hb, r, k=5):
        pts = []
        for (ca, cb, a0) in ((ha - r, hb - r, 0), (-ha + r, hb - r, 90), (-ha + r, -hb + r, 180), (ha - r, -hb + r, 270)):
            for j in range(k + 1):
                t = math.radians(a0 + 90 * j / k); pts.append((ca + r * math.cos(t), cb + r * math.sin(t)))
        return pts
    buiten = omtrek(0.040, 0.036, 0.012); binnen = omtrek(0.032, 0.028, 0.007); n_ = len(buiten)
    for (pts, dx) in ((buiten, 0.0), (buiten, 0.004), (binnen, 0.004), (binnen, 0.0)):
        for (a, b) in pts:
            y, z = pt(a, b); verts.append((x0 + kant * dx, y, z))
    for l in range(3):
        for j in range(n_): faces.append((l * n_ + j, l * n_ + (j + 1) % n_, (l + 1) * n_ + (j + 1) % n_, (l + 1) * n_ + j))
    o = maak(f'rooster-{zij}', verts, faces, BLAUW); normalen(o); glad_hoek(o, 40)
    # lamellen
    for i in range(9):
        a = -0.028 + i * 0.007
        y0, z0 = pt(a + 0.004, -0.029); y1, z1 = pt(a - 0.004, 0.029)
        cilinder(f'lamel-{zij}-{i}', (x0 + kant * 0.0015, y0, z0), (x0 + kant * 0.0015, y1, z1), 0.0011, BLAUW, k=5, glad=False)
    # donker gat erachter
    vz = []
    for (a, b) in binnen:
        y, z = pt(a, b); vz.append((x0 - kant * 0.0005, y, z))
    c_ = len(vz); y, z = pt(0, 0); vz.append((x0 - kant * 0.0005, y, z))
    g = maak(f'rooster-gat-{zij}', vz, [(c_, (j + 1) % len(binnen), j) for j in range(len(binnen))], ZWART, glad=False); normalen(g)
    if (np.array(g.data.polygons[0].normal)[0]) * kant < 0: normalen(g, binnen=True)
rooster(+1); rooster(-1)

# filterdeksel: verhoogde greep achterop het deksel, blauwe klem achter
greep = loft('dekselgreep', sorted(kop(-0.004, 1, 0.022, 0.075, 0.245, 0.297) + kop(-0.138, -1, 0.022, 0.075, 0.245, 0.297), key=lambda s: s[0]),
             LICHT, n=3.5, M=40, taper=0.15)
loft('greepkuil', sorted(kop(-0.003, 1, 0.006, 0.045, 0.268, 0.286) + kop(-0.03, -1, 0.006, 0.045, 0.268, 0.286), key=lambda s: s[0]), GRIJS, n=4, M=24)
loft('klem', sorted(kop(-0.150, 1, 0.006, 0.032, 0.262, 0.284) + kop(-0.176, -1, 0.006, 0.032, 0.262, 0.284), key=lambda s: s[0]), BLAUW, n=4, M=24,
     vervorm=lambda x, y, z: [x, y - 0.25 * max(0.0, -0.15 - z), z])

# kabelaansluiting (swivel-huis) bovenop, rechts van het midden achter de greep
SW = (0.063, 0.268, 0.095)
koepel = loft('swivelhuis', sorted(kop(SW[2] + 0.026, 1, 0.02, 0.024, SW[1], SW[1] + 0.03) + kop(SW[2] - 0.026, -1, 0.02, 0.024, SW[1], SW[1] + 0.03), key=lambda s: s[0]),
              LICHT, n=2.4, M=32, vervorm=lambda x, y, z: [x + SW[0], y, z])
cilinder('swivelring', (SW[0], SW[1] + 0.026, SW[2]), (SW[0], SW[1] + 0.0305, SW[2]), 0.0085, ZWART, k=20)
leeg_punt('kabel-aansluiting', (SW[0], SW[1] + 0.0305, SW[2]))

# voorkant: Dolphin-logo, LED-sleuf, "S 300i"
plakker('logo', kap, (0, 0.195, 0.30), (0, 0, -1), (1, 0, 0), 0.067, 0.0374, (8 / 512, 2 / 256, 250 / 512, 138 / 256), DECAL, nx=8, ny=4)
plakker('led-sleuf', kap, (0, 0.128, 0.30), (0, 0, -1), (1, 0, 0), 0.046, 0.0065, (0, 0, 1, 1), ZWART, nx=6, ny=1)
plakker('led', kap, (0, 0.128, 0.30), (0, 0, -1), (1, 0, 0), 0.012, 0.0028, (0, 0, 1, 1), LED, nx=2, ny=1, afstand=0.0009)
plakker('typeplaatje', kap, (0.094, 0.128, 0.30), (0, 0, -1), (1, 0, 0), 0.042, 0.020, (262 / 512, 4 / 256, 462 / 512, 100 / 256), DECAL, nx=8, ny=3)

# ---------- borstels ----------
def borstel(naam, z, y):
    piv = leeg_punt(naam, (0, y, z))
    B = 0.128; R0, R1 = 0.015, 0.037; rijen, per = 10, 22
    verts, faces = [], []
    for r in range(rijen):
        for i in range(per):
            x = -B + (i + 0.5 + 0.5 * (r % 2)) * (2 * B / (per + 0.5)); a = 2 * math.pi * r / rijen
            if abs(x) > B - 0.004: continue
            b0 = len(verts)
            for (rr, hw, ht) in ((R0, 0.0048, 0.0016), (R1, 0.0040, 0.0010)):
                lean = 0.12 * (rr - R0) / (R1 - R0)          # flappen iets achterover
                for (dx, dt) in ((-hw, -ht), (hw, -ht), (hw, ht), (-hw, ht)):
                    aa = a + lean + dt / rr
                    verts.append((x + dx, rr * math.cos(aa), rr * math.sin(aa)))
            for f in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)):
                faces.append(tuple(b0 + v for v in f))
    # in lokale coördinaten rond de as: (x, r cos, r sin) -> y = cos, z = sin
    o = maak(naam + '-flappen', verts, faces, BLAUW, glad=False); normalen(o)
    kern = cilinder(naam + '-kern', (-B, 0, 0), (B, 0, 0), R0 + 0.0005, BLAUW, k=20)
    for s in (-1, 1):
        cilinder(naam + f'-naaf{s:+d}', (s * B, 0, 0), (s * (B + 0.006), 0, 0), 0.026, GRIJS, k=24).parent = piv
        cilinder(naam + f'-as{s:+d}', (s * (B + 0.006), 0, 0), (s * 0.156, 0, 0), 0.006, GRIJS, k=10).parent = piv
    o.parent = piv; kern.parent = piv
    draai_x(piv, 2 * math.pi, NF, 'rijden')
    return piv
borstel('borstel-voor', 0.176, 0.0375)
borstel('borstel-achter', -0.172, 0.0395)

print('driehoeken:', driehoeken())
exporteer(UIT, True)
