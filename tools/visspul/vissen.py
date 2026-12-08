# Groepje A van Bobs lijst (5-12): visspullen. Zelf gebouwd met de bouwstenen (tools/bouwstenen/bs.py), op ware grootte naar
# productmaten; zonder merklogo's. Draaien (vanuit de spelmap): blender -b --factory-startup -P tools/visspul/vissen.py -- <werkmap> [naam ...]
# Daarna: sh tools/visspul/bouw.sh (optimaliseren naar assets/). Maten en bronnen per voorwerp staan hieronder bij elk stuk.
# Assen: x rechts, y omhoog, z naar voren (+z = de voorkant; bij een hengel de top). Een hengel ligt met de kolf in de oorsprong.
import sys, os, math, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../bouwstenen'))
import bpy, numpy as np
from bs import Model, mat
A = sys.argv[sys.argv.index('--') + 1:]; UIT = A[0]; ALLEEN = set(A[1:])
def doe(naam): return not ALLEEN or naam in ALLEEN

# ---------------- hengels ----------------
def hengel(naam, L, r0, r1, delen, greep, molenvoet, ogen, kleuren, top=None):
    """L lengte, r0/r1 straal kolf/top; delen = plekken van de steekverbindingen; greep = [(z0, z1, r0, r1, materiaal)];
    ogen = [(z, ringstraal, hoogte onder de blank)]; molenvoet = z van het midden van de reelhouder."""
    m = Model(naam); BL, EVA, ZW, RING, VOET = kleuren
    n = 40; zs = [L * i / n for i in range(n + 1)]
    rr = lambda z: r0 + (r1 - r0) * (z / L) ** 0.85
    m.buis(BL, [(0, 0, z) for z in zs], r0, n=10, r_eind=r1)
    for z0, z1, ra, rb, mm in greep: m.draai(mm, [(0, z0), (ra, z0), (ra, z0 + 0.004), (rb, z1 - 0.004), (rb, z1), (0, z1)], as_='z', n=18)
    for z in delen: m.draai(ZW, [(0, z - 0.03), (rr(z) + 0.0012, z - 0.03), (rr(z) + 0.0012, z + 0.03), (0, z + 0.03)], as_='z', n=12)
    for z, rg, h in ogen:          # ogen hangen onder de hengel (molen eronder): pootje, ring (as langs de hengel), binnenring
        b = rr(z); m.doos(VOET, (0, -b - h / 2, z - 0.004), (0.0016, h, 0.012), rond=0.0005)
        m.ring(VOET, (0, -b - h - rg, z), rg + 0.0012, 0.0012, as_='z', n=16, nr=6)
        m.ring(RING, (0, -b - h - rg, z), rg, 0.0009, as_='z', n=16, nr=6)
        m.cil(ZW, (0, 0, z - 0.004), b + 0.0008, 0.016, as_='z', n=10)          # wikkeling
    m.draai(VOET, [(0, L - 0.008), (r1 + 0.0012, L - 0.008), (r1 + 0.0012, L + 0.002), (0, L + 0.002)], as_='z', n=8)   # topoog
    m.ring(RING, (0, -0.004, L + 0.001), 0.0025, 0.0008, as_='z', n=12, nr=6)
    if top: z0, mm = top; m.buis(mm, [(0, 0, z) for z in (z0, (z0 + L) / 2, L)], rr(z0) + 0.0003, n=10, r_eind=r1 + 0.0003)
    m.knoop('molenvoet', (0, -molenvoet[1], molenvoet[0])); m.knoop('greep', (0, 0, greep[0][1] / 2 + greep[0][0] / 2)); m.knoop('top', (0, 0, L))
    return m.klaar(UIT, glad=40)

if doe('westin-ul-183'):
    # Westin W3 StreetStick 2nd 6'1" / 183 cm UL 1-5 g, 2 delen (westin-fishing.com; fishing-mart.com.pl). Gesplitste EVA-greep,
    # schroefreelhouder, 8 ogen + topoog; blank donkergrijs carbon. Maten van greep en ogen geschat uit productfoto's.
    BL = mat('blank', (44, 47, 52), 0.35, 0.1); EVA = mat('eva', (25, 25, 26), 0.9); ZW = mat('reelhouder', (18, 18, 19), 0.45)
    RING = mat('ring', (40, 42, 46), 0.25, 0.8); VOET = mat('oogvoet', (150, 152, 156), 0.3, 0.9)
    hengel('westin-ul-183', 1.83, 0.0052, 0.0008, [0.93],
           [(0.0, 0.03, 0.0115, 0.0115, ZW), (0.03, 0.19, 0.0115, 0.0105, EVA), (0.19, 0.30, 0.0098, 0.0098, ZW), (0.30, 0.36, 0.0102, 0.0072, EVA)],
           (0.245, 0.0098), [(0.60, 0.0075, 0.016), (0.84, 0.0055, 0.012), (1.04, 0.0042, 0.009), (1.21, 0.0035, 0.008), (1.36, 0.003, 0.007),
                             (1.49, 0.0028, 0.006), (1.61, 0.0026, 0.006), (1.72, 0.0025, 0.005)], (BL, EVA, ZW, RING, VOET))
if doe('witvishengel-360'):
    # Middelgrote witvishengel: feederhengel 3,60 m (12 ft), 3 delen, kurken greep met schroefreelhouder, wit-oranje toppje (quivertip).
    # Gangbare maten (bv. Preston, Daiwa, Browning 3,60 m feeder: blank ± 11 mm bij de greep, greep ± 60 cm). Geen merk.
    BL = mat('blank', (34, 52, 40), 0.3, 0.1); KURK = mat('kurk', (176, 136, 92), 0.85); ZW = mat('reelhouder', (20, 20, 21), 0.45)
    RING = mat('ring', (40, 42, 46), 0.25, 0.8); VOET = mat('oogvoet', (40, 40, 42), 0.35, 0.8); TOP = mat('quivertip', (235, 235, 230), 0.5)
    hengel('witvishengel-360', 3.60, 0.0062, 0.0009, [1.22, 2.42],
           [(0.0, 0.025, 0.0125, 0.0125, ZW), (0.025, 0.40, 0.0125, 0.0115, KURK), (0.40, 0.52, 0.0105, 0.0105, ZW), (0.52, 0.62, 0.0112, 0.0085, KURK)],
           (0.46, 0.0105), [(0.95, 0.009, 0.02), (1.35, 0.0065, 0.014), (1.68, 0.005, 0.011), (1.98, 0.0042, 0.009), (2.24, 0.0036, 0.008),
                            (2.48, 0.0032, 0.007), (2.70, 0.003, 0.006), (2.88, 0.0028, 0.006), (3.04, 0.0026, 0.005), (3.18, 0.0025, 0.005),
                            (3.30, 0.0024, 0.005), (3.41, 0.0024, 0.004), (3.51, 0.0024, 0.004)], (BL, KURK, ZW, RING, VOET), top=(3.08, TOP))

# ---------------- reels (bovenop de hengel) ----------------
def ovaal(x, cy, cz, ry, rz, n=20):
    return [(x, cy + ry * math.sin(2 * math.pi * j / n), cz + rz * math.cos(2 * math.pi * j / n)) for j in range(n)]
def reel(naam, plaat, spoel, breed, kleuren, laag):
    """Werpreel (baitcaster), bovenop de hengel: oorsprong = midden van de onderkant van de voet (tegen de hengel), +y omhoog,
    spoelas langs x, de lijn gaat naar voren (+z), de slinger rechts (+x). plaat = (ry, rz) van de zijplaten, spoel = straal."""
    m = Model(naam); PL, SP, LN, ZW, KN = kleuren
    ry, rz = plaat; cy = 0.012 + ry; cz = -0.004
    for s in (-1, 1):   # zijplaten (een dikke ovale schijf met een afgeronde rand)
        x0 = s * breed / 2; x1 = s * (breed / 2 + 0.012)
        m.loft(PL, [ovaal(x0, cy, cz, ry, rz), ovaal(x0 + s * 0.008, cy, cz, ry, rz), ovaal(x1, cy, cz, ry * 0.86, rz * 0.86)])
    m.cil(SP, (0, cy, cz), spoel, breed - 0.002, as_='x', n=24)
    m.cil(LN, (0, cy, cz), spoel - 0.002 if not laag else spoel - 0.003, breed - 0.008, as_='x', n=24)
    m.cil(LN, (0, cy, cz), spoel + 0.0015, breed - 0.012, as_='x', n=24)   # lijn op de spoel
    for (dy, dz) in ((-ry * 0.75, -rz * 0.55), (ry * 0.7, -rz * 0.6), (-ry * 0.8, rz * 0.45)):   # stijlen tussen de platen
        m.cil(ZW, (0, cy + dy, cz + dz), 0.0035, breed, as_='x', n=8)
    m.cil(ZW, (0, cy - ry * 0.55, cz + rz * 0.85), 0.003, breed, as_='x', n=8)     # lijnleider (heen-en-weer)
    m.doos(KN, (0, cy - ry * 0.55, cz + rz * 0.85), (0.008, 0.008, 0.006), rond=0.002)
    m.doos(ZW, (0, 0.006, cz), (0.016, 0.008, 0.07 if laag else 0.075), rond=0.003)   # voet
    m.doos(ZW, (0, 0.002, cz), (0.012, 0.004, 0.09 if laag else 0.10), rond=0.0015)
    for z in (cz - 0.018, cz + 0.018): m.doos(ZW, (0, (0.01 + cy - ry * 0.7) / 2, z), (0.012, cy - ry * 0.7 - 0.006, 0.01), rond=0.002)
    xs = breed / 2 + 0.012     # slinger rechts: as, sterslip, arm met twee knoppen
    m.cil(ZW, (xs + 0.006, cy, cz), 0.004, 0.012, as_='x', n=10)
    sl = [(xs + 0.010, cy + 0.011 * math.sin(2 * math.pi * j / 10 + .3), cz + 0.011 * math.cos(2 * math.pi * j / 10 + .3)) for j in range(10)]
    m.loft(PL, [[(p[0], cy + (p[1] - cy) * f, cz + (p[2] - cz) * f) for p in sl] for f in (1,)] + [[(p[0] + 0.005, cy + (p[1] - cy) * 0.8, cz + (p[2] - cz) * 0.8) for p in sl]])
    m.doos(ZW, (xs + 0.017, cy, cz), (0.004, 0.012, 0.085 if laag else 0.075), rond=0.002)
    for s in (-1, 1):
        m.cil(ZW, (xs + 0.022, cy, cz + s * 0.036), 0.0025, 0.01, as_='x', n=8)
        m.draai(KN, [(0, -0.009), (0.007, -0.008), (0.009, -0.002), (0.0085, 0.006), (0, 0.009)], c=(xs + 0.031, cy, cz + s * 0.036), as_='x', n=14, schaal=(1, 1.35))
    if laag:   # duimsteun bovenop, tussen de zijplaten
        m.loft(ZW, [ovaal(x, cy + ry * 0.75, cz - rz * 0.25, ry * 0.45, rz * 0.6, n=12) for x in (-breed / 2, breed / 2)])
    m.knoop('lijn-uit', (0, cy - ry * 0.55, cz + rz * 0.85 + 0.004)); m.knoop('voet', (0, 0, cz))
    return m.klaar(UIT, glad=40)
if doe('reel-rond'):
    # Ronde werpreel in de maat van een Abu Garcia Ambassadeur 6500 (zijplaten ⌀ ± 62 mm, ± 80 x 90 x 65 mm, 300 g); zilver met zwart, zonder opdruk.
    reel('reel-rond', (0.031, 0.031), 0.022, 0.050, (mat('plaat', (178, 180, 186), 0.3, 0.9), mat('spoel', (150, 152, 158), 0.3, 0.9),
         mat('lijn', (225, 200, 60), 0.6), mat('zwart', (22, 22, 24), 0.5), mat('knop', (30, 30, 32), 0.7)), laag=False)
if doe('reel-laag'):
    # Laagprofiel-werpreel (zoals een Shimano Curado of Daiwa Tatula 100/150): ± 72 x 50 x 80 mm, ovale zijplaten; zwart met blauwgrijs.
    reel('reel-laag', (0.016, 0.033), 0.014, 0.034, (mat('plaat', (34, 38, 48), 0.35, 0.6), mat('spoel', (130, 140, 160), 0.3, 0.9),
         mat('lijn', (60, 110, 70), 0.6), mat('zwart', (18, 18, 20), 0.5), mat('knop', (40, 40, 44), 0.7)), laag=True)

# ---------------- kunstaas ----------------
def shad_vorm(m, L, kleur_rug, kleur_buik, c=(0, 0, 0), deel='hoofd', staart=True, kop=None, haak=None, n=12):
    """Een shad (gummivis) met de neus naar +z, lengte L, rug omhoog; de onderkant op c.y. kop = (materiaal, oog) voor een jigkop."""
    cx, cy, cz = c; S = L / 0.23
    prof = [(0.0, 0.004, 0.0026), (0.03, 0.007, 0.004), (0.06, 0.012, 0.007), (0.10, 0.019, 0.012), (0.14, 0.022, 0.014), (0.18, 0.02, 0.013),
            (0.205, 0.016, 0.011), (0.222, 0.01, 0.007), (0.23, 0.003, 0.002)]
    def sectie(z, hy, hx, boven):
        hoeken = [math.pi * k / (n // 2) for k in range(n // 2 + 1)]
        return [(cx + hx * S * math.cos(a), cy + hy * S + (1 if boven else -1) * hy * S * math.sin(a), cz + z * S) for a in hoeken] if boven else \
               [(cx + hx * S * math.cos(a), cy + hy * S - hy * S * math.sin(a), cz + z * S) for a in hoeken[::-1]]
    m.loft(kleur_rug, [sectie(z, hy, hx, True) for z, hy, hx in prof], deel=deel)
    m.loft(kleur_buik, [sectie(z, hy, hx, False) for z, hy, hx in prof], deel=deel)
    if staart:   # schoepstaart dwars op het lijf, iets schuin
        # staartwortel: van het smalle eind van het lijf vloeiend breder en hoger naar de schoep (de 'voet'), daarna de schuine schoep zelf
        m.loft(kleur_rug, [[(cx + hx * S * math.cos(a), cy + hy * S + hy * S * math.sin(a), cz + z * S) for a in [2 * math.pi * k / n for k in range(n)]]
                           for z, hy, hx in ((0.0, 0.004, 0.0026), (-0.008, 0.008, 0.0022), (-0.014, 0.014, 0.0018))], deel=deel)
        m.bol(kleur_rug, (cx, cy + 0.016 * S, cz - 0.016 * S), 0.019 * S, schaal=(0.95, 0.85, 0.2), n=16, deel=deel, draai=(0.45, 0, 0))
    if kop:
        km, om = kop; m.bol(km, (cx, cy + 0.012 * S, cz + 0.222 * S), 0.0135 * S, schaal=(0.8, 1, 1.05), n=14, deel=deel)
        for s in (-1, 1): m.bol(om, (cx + s * 0.0105 * S, cy + 0.0145 * S, cz + 0.228 * S), 0.0042 * S, schaal=(0.4, 1, 1), n=8, deel=deel)
    if haak:
        hm = haak; y0 = cy + 0.012 * S
        pts = [(cx, y0, cz + 0.22 * S), (cx, y0, cz + 0.12 * S), (cx, y0 + 0.004 * S, cz + 0.104 * S), (cx, y0 + 0.014 * S, cz + 0.097 * S),
               (cx, y0 + 0.026 * S, cz + 0.101 * S), (cx, y0 + 0.032 * S, cz + 0.114 * S), (cx, y0 + 0.030 * S, cz + 0.128 * S)]
        m.buis(hm, pts, 0.0012 * S, n=6)
def spinner(m, c, kleur, blad, deel='hoofd', L=0.07):
    """Spinner (draaiblad) langs +z: as, lijfje, blad opzij, dreg achteraan."""
    cx, cy, cz = c; d = mat('draad', (190, 190, 195), 0.3, 0.9) if 'draad' not in bpy.data.materials else bpy.data.materials['draad']
    m.buis(d, [(cx, cy, cz), (cx, cy, cz + L)], 0.0005, n=5, deel=deel)
    m.draai(kleur, [(0, 0), (0.003, 0.004), (0.0045, 0.012), (0.003, 0.02), (0, 0.022)], c=(cx, cy, cz + L * 0.3), as_='z', n=10, deel=deel)
    m.bol(blad, (cx + 0.006, cy, cz + L * 0.7), 0.011, schaal=(0.55, 0.12, 1), n=12, deel=deel, draai=(0, 0.5, 0))
    dreg(m, (cx, cy, cz - 0.004), 0.009, deel)
def dreg(m, c, s, deel='hoofd'):
    d = bpy.data.materials.get('draad') or mat('draad', (190, 190, 195), 0.3, 0.9); cx, cy, cz = c
    for k in range(3):
        a = 2 * math.pi * k / 3; ux, uy = math.cos(a), math.sin(a)
        m.buis(d, [(cx, cy, cz), (cx, cy, cz - s * 0.8), (cx + ux * s * 0.35, cy + uy * s * 0.35, cz - s), (cx + ux * s * 0.5, cy + uy * s * 0.5, cz - s * 0.6)], 0.0005, n=4, deel=deel)
def plug(m, c, L, rug, buik, deel='hoofd'):
    """Wobbler (plug) langs +z met schoep onder de neus en twee dreggen."""
    cx, cy, cz = c; h = L * 0.24
    m.bol(rug, (cx, cy + h * 0.55, cz + L / 2), L / 2, schaal=(0.32, 0.45, 1), n=14, deel=deel)
    m.bol(buik, (cx, cy + h * 0.42, cz + L / 2), L / 2 * 0.97, schaal=(0.3, 0.38, 0.97), n=12, deel=deel)
    lip = bpy.data.materials.get('lip') or mat('lip', (230, 235, 240), 0.1, alfa=0.55)
    m.doos(lip, (cx, cy + h * 0.25, cz + L * 1.02), (L * 0.2, 0.0012, L * 0.22), draai=(0.6, 0, 0), deel=deel)
    for z in (0.3, 0.75): dreg(m, (cx, cy - 0.002, cz + L * z), L * 0.12, deel)

KLEUREN = [((235, 120, 20), (245, 220, 60)), ((40, 120, 60), (230, 230, 210)), ((235, 235, 230), (250, 250, 250)), ((60, 60, 70), (200, 200, 205)),
           ((180, 200, 40), (240, 240, 120)), ((150, 90, 60), (230, 200, 160)), ((30, 60, 140), (220, 225, 235)), ((200, 40, 120), (240, 200, 220))]
def matk(i, deel=''):
    i = i % 5; r, b = KLEUREN[i]   # vijf kleurparen: minder materialen (tekenopdrachten)
    return mat(f'aas{i}-rug', r, 0.55), mat(f'aas{i}-buik', b, 0.55)

for naam, rug, buik in (('shad-23-firetiger', (110, 165, 40), (240, 140, 30)), ('shad-23-wit', (205, 210, 215), (248, 248, 245))):
    if not doe(naam): continue
    # Grote shad 23 cm (zoals Savage Gear Cannibal 23 cm of Westin ShadTeez 22 cm) op een jigkop van ± 40 g met een grote enkele haak;
    # de haak komt boven uit de rug. Geen merk. Neus naar +z, op de buik (onderkant op y = 0).
    m = Model(naam); R = mat('rug', rug, 0.5); B = mat('buik', buik, 0.5)
    shad_vorm(m, 0.23, R, B, c=(0, 0, 0), kop=(mat('jigkop', (25, 25, 28), 0.4, 0.3), mat('oog', (240, 210, 40), 0.3)), haak=mat('haak', (170, 172, 178), 0.25, 0.95))
    m.knoop('greep', (0, 0.025, 0.12)); m.knoop('oogje', (0, 0.035, 0.235)); m.klaar(UIT, glad=50)

def aasdoos(naam, B, D, H, rijen, kolommen, vul):
    """Doorzichtige kunstaasdoos (Plano-type) met deksel, scharnier achter en twee sluitingen voor; vakjes met kunstaas.
    B x D x H in meter (breed x diep x hoog); vul(m, rij, kol, (cx, cy, cz), (vb, vd)) legt iets in een vakje."""
    m = Model(naam); PL = mat('doos', (225, 232, 238), 0.05, alfa=0.14, dubbel=True); RAND = mat('rand', (215, 222, 228), 0.2, alfa=0.32, dubbel=True)
    SL = mat('sluiting', (240, 240, 238), 0.35); w = 0.0018; hb = H * 0.82
    m.doos(PL, (0, w / 2, 0), (B, w, D), rond=0.0006)                             # bodem
    for s in (-1, 1):
        m.doos(PL, (s * (B / 2 - w / 2), hb / 2, 0), (w, hb, D)); m.doos(PL, (0, hb / 2, s * (D / 2 - w / 2)), (B, hb, w))
    for i in range(1, kolommen): m.doos(RAND, (-B / 2 + B * i / kolommen, hb * 0.48, 0), (0.0012, hb * 0.92, D - 2 * w))
    for j in range(1, rijen): m.doos(RAND, (0, hb * 0.48, -D / 2 + D * j / rijen), (B - 2 * w, hb * 0.92, 0.0012))
    m.doos(PL, (0, H - w / 2, 0), (B + 0.004, w, D + 0.004), rond=0.001, deel='deksel')        # deksel
    for s in (-1, 1): m.doos(RAND, (s * (B / 2 + 0.001), hb + (H - hb) / 2, 0), (w, H - hb, D + 0.004), deel='deksel')
    for s in (-1, 1): m.doos(RAND, (0, hb + (H - hb) / 2, s * (D / 2 + 0.001)), (B + 0.004, H - hb, w), deel='deksel')
    m.cil(RAND, (0, hb, -D / 2 - 0.003), 0.003, B * 0.9, as_='x', n=8)          # scharnier
    for s in (-1, 1): m.doos(SL, (s * B * 0.3, hb, D / 2 + 0.003), (0.03, 0.016, 0.006), rond=0.0015)
    for i in range(rijen):
        for k in range(kolommen):
            vb, vd = B / kolommen - 0.003, D / rijen - 0.003
            vul(m, i, k, (-B / 2 + B * (k + 0.5) / kolommen, w, -D / 2 + D * (i + 0.5) / rijen), (vb, vd))
    m.knoop('greep', (0, H / 2, D / 2)); m.knoop('scharnier', (0, hb, -D / 2 - 0.003))
    return m.klaar(UIT, glad=30, delen_plek={'deksel': (0, hb, -D / 2 - 0.003)})
if doe('kunstaasdoos-groot'):
    # Doorzichtige kunstaasdoos in de maat van een Plano 3700 (35,6 x 22,9 x 4,6 cm): drie lange rijen met shads van 10-12 cm (dwars),
    # een rij met spinners. Geen opdruk.
    random.seed(3)
    def vul(m, i, k, c, v):
        if i < 3:
            for t in range(2):
                r, b = matk(i * 5 + k * 2 + t)
                shad_vorm_dwars(m, min(0.11, v[0] - 0.004), r, b, (c[0], c[1] + t * 0.012, c[2] + (t - 0.5) * v[1] * 0.45))
        else:
            r, b = matk(k + 3); spinner_dwars(m, c, r, (mat('blad-zilver', (205, 205, 210), 0.2, 0.95) if k % 2 else mat('blad-goud', (215, 170, 60), 0.2, 0.95)), v[0] * 0.8)
    def shad_vorm_dwars(m, L, r, b, c):   # liggend opzij, de neus naar +x
        import bmesh
        t = Model.__new__(Model); t.delen = {}; t.knopen = []
        shad_vorm(t, L, r, b, c=(0, 0, 0), deel='x', n=8)
        for mm, bm in t.delen['x'].items():
            bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=__import__('mathutils').Matrix.Rotation(math.pi / 2, 4, 'Y') @ __import__('mathutils').Matrix.Rotation(math.pi / 2, 4, 'Z'))
            bmesh.ops.translate(bm, verts=bm.verts, vec=(c[0] - L / 2, c[1] + 0.006, c[2]))
            m.mesh(mm, bm)
    def spinner_dwars(m, c, r, blad, L):
        import bmesh
        t = Model.__new__(Model); t.delen = {}; t.knopen = []
        spinner(t, (0, 0, 0), r, blad, deel='x', L=min(0.06, L))
        for mm, bm in t.delen['x'].items():
            bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=__import__('mathutils').Matrix.Rotation(math.pi / 2, 4, 'Y'))
            bmesh.ops.translate(bm, verts=bm.verts, vec=(c[0] - min(0.06, L) / 2, c[1] + 0.004, c[2]))
            m.mesh(mm, bm)
    globals()['shad_vorm_dwars'] = shad_vorm_dwars; globals()['spinner_dwars'] = spinner_dwars
    aasdoos('kunstaasdoos-groot', 0.356, 0.229, 0.046, 4, 2, vul)
if doe('kunstaasdoos-klein'):
    # Kleinere doos in de maat van een Plano 3600 (27,6 x 18,4 x 4,4 cm): 3 x 4 vakjes met wobblers, spinners en losse jigkoppen.
    import bmesh
    from mathutils import Matrix
    def vul(m, i, k, c, v):
        t = Model.__new__(Model); t.delen = {}; t.knopen = []; r, b = matk(i * 4 + k)
        soort = (i + k) % 3
        if soort == 0: plug(t, (0, 0, 0), min(0.06, v[0] * 0.9), r, b, deel='x')
        elif soort == 1: spinner(t, (0, 0, 0), r, (mat('blad-zilver', (205, 205, 210), 0.2, 0.95) if k % 2 else mat('blad-goud', (215, 170, 60), 0.2, 0.95)), deel='x', L=min(0.05, v[0] * 0.8))
        else:
            for q in range(3): t.bol(matk(q + k)[0], (0, 0.006, q * 0.012), 0.005, n=10, deel='x')
        for mm, bm in t.delen['x'].items():
            bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 4, 'Y'))
            bmesh.ops.translate(bm, verts=bm.verts, vec=(c[0] - v[0] * 0.4, c[1] + 0.004, c[2] - (0.012 if soort == 2 else 0)))
            m.mesh(mm, bm)
    aasdoos('kunstaasdoos-klein', 0.276, 0.184, 0.044, 3, 4, vul)

# ---------------- tassen ----------------
if doe('vistas-schouder'):
    # Schoudertas voor kunstaas (zoals Westin W3 Lure Loader of Savage Gear Specialist Sling): 38 x 26 x 22 cm, grijs met zwart,
    # klep met rits, voorvak, twee zijvakken, draaghandvat en een verstelbare schouderband. Geen logo.
    m = Model('vistas-schouder'); G = mat('stof', (78, 82, 86), 0.92); Z = mat('stof-zwart', (24, 24, 26), 0.9); RI = mat('rits', (12, 12, 12), 0.6)
    GS = mat('gesp', (30, 30, 32), 0.5); ORA = mat('bies', (220, 110, 30), 0.7)
    m.doos(G, (0, 0.11, 0), (0.38, 0.22, 0.22), rond=0.025, seg=3)
    m.doos(Z, (0, 0.012, 0), (0.385, 0.024, 0.225), rond=0.01, seg=2)                       # stevige bodem
    m.doos(Z, (0, 0.205, 0), (0.39, 0.035, 0.23), rond=0.016, seg=3)                        # klep
    m.doos(RI, (0, 0.187, 0.112), (0.34, 0.006, 0.006)); m.doos(RI, (0, 0.187, -0.112), (0.34, 0.006, 0.006))
    m.doos(G, (0, 0.09, 0.12), (0.30, 0.14, 0.04), rond=0.015, seg=2)                       # voorvak
    m.doos(RI, (0, 0.158, 0.141), (0.26, 0.005, 0.005)); m.doos(ORA, (0, 0.03, 0.141), (0.28, 0.006, 0.004))
    for s in (-1, 1):
        m.doos(G, (s * 0.205, 0.08, 0), (0.035, 0.12, 0.16), rond=0.012, seg=2)              # zijvakken
        m.doos(Z, (s * 0.196, 0.205, 0), (0.012, 0.03, 0.03), rond=0.003)                    # ogen voor de band
    m.buis(Z, [(-0.09, 0.222, 0), (-0.06, 0.26, 0), (0.06, 0.26, 0), (0.09, 0.222, 0)], 0.009, n=8)                  # handvat
    band = []
    for a in np.linspace(0.0, math.pi, 18):   # de band als een platte strook (4 cm breed, 3 mm dik) in een boog over de tas
        x, y = 0.205 * math.cos(a), 0.205 + 0.42 * math.sin(a); nx, ny = math.cos(a) / 0.205, math.sin(a) / 0.42; l = math.hypot(nx, ny); nx, ny = nx / l, ny / l
        band.append([(x + nx * t, y + ny * t, dz) for t, dz in ((0, -0.02), (0, 0.02), (0.003, 0.02), (0.003, -0.02))])
    m.loft(Z, band)
    m.doos(GS, (0.16, 0.48, 0), (0.03, 0.01, 0.045), rond=0.002)
    m.knoop('greep', (0, 0.26, 0)); m.knoop('schouder', (0, 0.63, 0)); m.klaar(UIT, glad=40)
if doe('vistas-eva'):
    # Waterdichte EVA-tas (stevige, afwasbare kunststof bak met deksel en rits; zoals Westin W3 EVA Bag of Savage Gear WPMP): 50 x 30 x 30 cm,
    # donkergrijs, twee handvatten en een schouderband (opgevouwen op het deksel). Geen logo.
    m = Model('vistas-eva'); E = mat('eva', (52, 55, 58), 0.7); Z = mat('eva-zwart', (20, 20, 22), 0.75); RI = mat('rits', (12, 12, 12), 0.6)
    m.doos(E, (0, 0.13, 0), (0.50, 0.26, 0.30), rond=0.03, seg=3)
    m.doos(Z, (0, 0.28, 0), (0.505, 0.04, 0.305), rond=0.025, seg=3)                     # deksel
    m.doos(RI, (0, 0.259, 0), (0.505, 0.008, 0.305), rond=0.004)
    for z in (-0.04, 0.04): m.buis(Z, [(-0.12, 0.3, z), (-0.09, 0.345, z), (0.09, 0.345, z), (0.12, 0.3, z)], 0.008, n=8)  # handvatten
    m.doos(Z, (0, 0.018, 0), (0.48, 0.036, 0.28), rond=0.012)                            # voetjes/bodemrand
    m.knoop('greep', (0, 0.345, 0)); m.klaar(UIT, glad=40)

# ---------------- hengelsteun, leefnet, handschoen ----------------
if doe('steigersteun'):
    # Hengelsteun voor op de steiger: een platte, verzwaarde aluminium voet van 70 cm die op de planken ligt, voorop een V-kop op 20 cm
    # en achter een kolfklem op 9 cm. De hengel ligt in de lengterichting van de voet (+z = naar het water), bijna waterpas
    # (± 9 graden omhoog), haaks op de rand van de steiger. Geen bestaand product nagebouwd; maten zoals gangbare rodpods.
    m = Model('steigersteun'); AL = mat('aluminium', (150, 154, 160), 0.35, 0.85); ZW = mat('zwart', (20, 20, 22), 0.6); RB = mat('rubber', (35, 35, 36), 0.9)
    m.doos(AL, (0, 0.012, 0), (0.03, 0.024, 0.70), rond=0.002)                                # balk
    for z in (-0.33, 0.33): m.doos(AL, (0, 0.006, z), (0.30, 0.012, 0.03), rond=0.002)      # dwarsvoeten
    for x in (-0.14, 0.14):
        for z in (-0.33, 0.33): m.cil(RB, (x, 0.003, z), 0.012, 0.006, n=10)               # rubber dopjes
    m.cil(AL, (0, 0.024 + 0.09, 0.30), 0.009, 0.18, n=12); m.cil(ZW, (0, 0.20, 0.30), 0.011, 0.016, n=12)
    # V-kop (rubber), opening naar boven
    for s in (-1, 1): m.doos(ZW, (s * 0.022, 0.222, 0.30), (0.012, 0.045, 0.025), rond=0.004, draai=(0, 0, -s * 0.55))
    m.doos(ZW, (0, 0.207, 0.30), (0.03, 0.012, 0.025), rond=0.004)
    m.cil(AL, (0, 0.024 + 0.035, -0.30), 0.009, 0.07, n=12)                                  # achterste staander
    m.draai(ZW, [(0, 0), (0.024, 0), (0.024, 0.04), (0.018, 0.04), (0.018, 0.012), (0, 0.012)], c=(0, 0.095, -0.30), n=16)   # kolfklem (kommetje)
    m.knoop('hengel-voor', (0, 0.213, 0.30)); m.knoop('hengel-achter', (0, 0.107, -0.30)); m.knoop('greep', (0, 0.012, 0))
    m.klaar(UIT, glad=35)

def netbeeld(pad, n=256, maas=32, draad=3):
    """Knooploos net (ruiten), donkergroen, met alfa: een afbeelding van n x n, maas = beeldpunten per ruit."""
    img = bpy.data.images.new('net', n, n, alpha=True); a = np.zeros((n, n, 4), np.float32)
    y, x = np.mgrid[0:n, 0:n]; u = (x + y) % maas; v = (x - y) % maas
    lijn = (u < draad) | (v < draad); a[..., 0] = 0.05; a[..., 1] = 0.09; a[..., 2] = 0.06; a[..., 3] = lijn.astype(np.float32)
    img.pixels = a.ravel(); img.filepath_raw = pad; img.file_format = 'PNG'; img.save(); return pad
def leefnet(naam, L, R, ringen, open_=True):
    m = Model(naam); os.makedirs(UIT, exist_ok=True)
    NET = mat('net', (255, 255, 255), 0.9, beeld=netbeeld(os.path.join(UIT, 'leefnet-maas.png')), masker=True, dubbel=True)
    RG = mat('ring', (28, 48, 32), 0.5, 0.2); KOP = mat('kop', (22, 22, 24), 0.45); ST = mat('staal', (150, 152, 158), 0.35, 0.9)
    zs = [L * i / (ringen - 1) for i in range(ringen)] if open_ else [0.012 * i for i in range(ringen)]
    for z in zs: m.ring(RG, (0, R + 0.004, z), R, 0.004, as_='z', n=28, nr=6)
    # het net: een buis van vlakken over alle ringen (zakt iets door tussen de ringen), dicht aan het eind; uv in meters (maas 2 cm)
    import bmesh
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); n = 28; rij = []
    zz = np.linspace(0, zs[-1], (ringen - 1) * 4 + 1) if open_ else np.array(zs)
    for z in zz:
        f = 1.0 - (0.06 * math.sin(math.pi * ((z / (zs[1] - zs[0])) % 1.0)) if open_ else 0.0)
        rij.append([bm.verts.new((R * f * math.cos(2 * math.pi * j / n), R + 0.004 + R * f * math.sin(2 * math.pi * j / n), z)) for j in range(n)])
    omtrek = 2 * math.pi * R; per = 0.08   # 0,08 m per beeld (vier ruiten van 2 cm)
    for i in range(len(rij) - 1):
        for j in range(n):
            f = bm.faces.new((rij[i][j], rij[i][(j + 1) % n], rij[i + 1][(j + 1) % n], rij[i + 1][j]))
            for lp, (a, b) in zip(f.loops, ((j, i), (j + 1, i), (j + 1, i + 1), (j, i + 1))):
                lp[uv].uv = (a * omtrek / n / per, zz[min(b, len(zz) - 1)] / per)
    eind = bm.verts.new((0, R + 0.004, zs[-1])); i = len(rij) - 1
    for j in range(n):
        f = bm.faces.new((rij[i][j], rij[i][(j + 1) % n], eind))
        for lp, (a, b) in zip(f.loops, ((j, 0), (j + 1, 0), (j + 0.5, R / per))): lp[uv].uv = (a * omtrek / n / per, zz[-1] / per + b * (1 if b else 0))
    m.mesh(NET, bm)
    # kop: kantelbare adapter met schroefdraad voor een banksteun, aan de eerste ring
    m.doos(KOP, (0, 2 * R + 0.02, -0.01), (0.04, 0.035, 0.04), rond=0.006)
    m.cil(ST, (0, 2 * R + 0.06, -0.01), 0.005, 0.05, n=10)
    m.knoop('kop', (0, 2 * R + 0.085, -0.01)); m.knoop('greep', (0, 2 * R, 0))
    if not open_:   # opgevouwen ligt hij plat op de grond: ringen horizontaal
        from mathutils import Matrix
        return m.klaar(UIT, glad=40, M=Matrix.Translation((0, 0.03, R + 0.004)) @ Matrix.Rotation(-math.pi / 2, 4, 'X'))
    return m.klaar(UIT, glad=40)
if doe('leefnet'):
    # Leefnet 3 m, ronde ringen ⌀ 45 cm (9 ringen), knooploos donkergroen net, kantelbare kop voor een banksteun (gangbaar witvisleefnet,
    # bv. Preston/Middy 3 m x 45 cm). Uitgerold liggend: de opening bij z = 0, het dichte eind bij z = 3 m.
    leefnet('leefnet', 3.0, 0.225, 9)
if doe('leefnet-opgevouwen'):
    leefnet('leefnet-opgevouwen', 3.0, 0.225, 9, open_=False)

if doe('meervalhandschoen'):
    # Meervalhandschoen (zoals Black Cat / MADCAT Catfish Glove): zwart, stroef, met een oranje boord; rechterhand, plat liggend met de
    # handpalm omlaag, vingers naar +z. Maat L: hand 19 cm + boord 8 cm.
    m = Model('meervalhandschoen'); Z = mat('handschoen', (26, 26, 28), 0.85); O = mat('boord', (226, 112, 24), 0.7)
    m.doos(Z, (0, 0.016, 0.0), (0.092, 0.03, 0.10), rond=0.013, seg=3)                       # handpalm/rug
    for x, l, r in ((-0.033, 0.072, 0.0085), (-0.011, 0.085, 0.009), (0.011, 0.08, 0.0088), (0.031, 0.064, 0.008)):
        m.buis(Z, [(x, 0.014, 0.045), (x * 1.05, 0.013, 0.045 + l * 0.5), (x * 1.08, 0.012, 0.045 + l)], r, n=10, r_eind=r * 0.85)
        m.bol(Z, (x * 1.08, 0.012, 0.045 + l), r * 0.85, n=10)
    m.buis(Z, [(0.04, 0.014, -0.02), (0.06, 0.013, 0.01), (0.072, 0.012, 0.04)], 0.0105, n=10, r_eind=0.009)   # duim
    m.bol(Z, (0.072, 0.012, 0.04), 0.009, n=10)
    m.draai(O, [(0.044, -0.05), (0.05, -0.05), (0.05, -0.12), (0.044, -0.12)], as_='z', n=20, schaal=(1, 0.45), c=(0, 0.0225, 0))
    m.draai(Z, [(0.0, -0.05), (0.046, -0.05), (0.046, -0.02), (0.0, -0.02)], as_='z', n=20, schaal=(1, 0.4), c=(0, 0.0235, 0))
    m.knoop('greep', (0, 0.03, -0.08)); m.klaar(UIT, glad=40)
print('KLAAR')
