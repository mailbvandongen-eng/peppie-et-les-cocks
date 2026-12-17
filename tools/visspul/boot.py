# Groepje C van Bobs lijst (5-12): stroom, boot en elektronica. blender -b --factory-startup -P tools/visspul/boot.py -- <werkmap> [naam ...]
# Zelf gebouwd op ware grootte naar productmaten; geen merklogo's (de Garmin-schermen zonder "GARMIN", de Scotty-delen zonder opdruk).
import sys, os, math, importlib.util
HIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HIER, '../bouwstenen'))
import bpy, numpy as np
from bs import Model, mat, tekst
A = sys.argv[sys.argv.index('--') + 1:]; UIT = A[0]; ALLEEN = set(A[1:])
def doe(naam): return not ALLEEN or naam in ALLEEN

# ---------------- stroom ----------------
if doe('stekkerdoos-6'):
    # Stekkerdoos met 6 Franse stopcontacten (type E, met aardpen), schakelaar met rood lampje, 1,5 m snoer met stekker.
    # Maat zoals de gangbare 6-voudige (Legrand/Chacon/Brennenstuhl): 41 x 5,6 x 4,0 cm, wit. Het snoer ligt los opgekruld op de grond.
    m = Model('stekkerdoos-6'); W = mat('wit', (238, 238, 234), 0.45); G = mat('grijs', (205, 205, 200), 0.5); Z = mat('gat', (30, 30, 30), 0.8)
    R = mat('schakelaar', (210, 40, 30), 0.35); ST = mat('pen', (190, 192, 196), 0.3, 0.9); K = mat('snoer', (236, 236, 232), 0.5)
    m.doos(W, (0, 0.02, 0), (0.41, 0.04, 0.056), rond=0.008, seg=2)
    for i in range(6):
        x = -0.17 + 0.0575 * i + 0.03
        m.cil(G, (x, 0.0395, 0), 0.019, 0.003, n=20); m.cil(Z, (x, 0.0405, 0), 0.0165, 0.0015, n=20)
        for s in (-1, 1): m.cil(W, (x + s * 0.0095, 0.0408, 0), 0.0025, 0.001, n=8)        # de twee gaten (wit randje om een zwart gat)
        m.cil(ST, (x, 0.041, 0.0125), 0.0024, 0.008, n=8)                                  # aardpen
    m.doos(R, (-0.185, 0.041, 0), (0.016, 0.006, 0.026), rond=0.002)
    pad = [(0.205, 0.02, 0), (0.24, 0.012, 0.01), (0.30, 0.006, 0.06)] + [(0.40 + 0.12 * math.cos(a), 0.006, 0.12 + 0.09 * math.sin(a)) for a in np.linspace(-1.6, 3.6, 18)] + [(0.30, 0.006, 0.26), (0.18, 0.006, 0.30)]
    m.buis(K, pad, 0.0035, n=6)
    m.doos(W, (0.15, 0.012, 0.30), (0.05, 0.024, 0.035), rond=0.006)                       # stekker
    for s in (-1, 1): m.cil(ST, (0.117, 0.012, 0.30 + s * 0.0095), 0.0024, 0.019, as_='x', n=8)
    m.knoop('greep', (0, 0.04, 0)); m.klaar(UIT, glad=35)

if doe('accu-lifepo4-100ah'):
    # Lithium-accu 12,8 V 100 Ah (LiFePO4) in de gangbare kast van 330 x 172 x 215 mm (± 11 kg), zwart met een grijs deksel,
    # twee M8-polen (rood + en zwart -), twee draaglussen op het deksel, aan/uit-knop met groen lampje; witte tekst "12.8V 100Ah LiFePO4".
    m = Model('accu-lifepo4-100ah'); K = mat('kast', (28, 28, 30), 0.55); D = mat('deksel', (70, 72, 76), 0.5); RD = mat('rood', (200, 30, 30), 0.4)
    ZW = mat('pool-zwart', (15, 15, 16), 0.4); MT = mat('pool', (190, 175, 130), 0.3, 0.9); TX = mat('tekst', (235, 235, 235), 0.5); GR = mat('led', (60, 220, 90), 0.3)
    B, H, Dd = 0.330, 0.215, 0.172
    m.doos(K, (0, (H - 0.02) / 2, 0), (B, H - 0.02, Dd), rond=0.006, seg=2)
    m.doos(D, (0, H - 0.012, 0), (B + 0.002, 0.016, Dd + 0.002), rond=0.005, seg=2)
    for s, mm in ((1, RD), (-1, ZW)):
        x = s * 0.125; m.cil(mm, (x, H + 0.004, -0.05), 0.016, 0.012, n=16); m.cil(MT, (x, H + 0.014, -0.05), 0.008, 0.012, n=12); m.cil(MT, (x, H + 0.021, -0.05), 0.012, 0.004, n=6)
    for x in (-0.06, 0.06): m.buis(ZW, [(x - 0.04, H - 0.002, 0.03), (x - 0.03, H + 0.03, 0.03), (x + 0.03, H + 0.03, 0.03), (x + 0.04, H - 0.002, 0.03)], 0.005, n=6)
    m.cil(ZW, (0, H + 0.002, -0.06), 0.01, 0.006, n=12); m.cil(GR, (0, H + 0.0055, -0.06), 0.004, 0.002, n=10)
    tekst(m, TX, '12.8V 100Ah', 0.03, (0, 0.13, Dd / 2 + 0.0004)); tekst(m, TX, 'LiFePO4', 0.022, (0, 0.09, Dd / 2 + 0.0004))
    tekst(m, RD, '+', 0.03, (0.125, H + 0.0005, -0.02), normaal='y'); tekst(m, TX, '-', 0.03, (-0.125, H + 0.0005, -0.02), normaal='y')
    m.knoop('pool-plus', (0.125, H + 0.023, -0.05)); m.knoop('pool-min', (-0.125, H + 0.023, -0.05)); m.knoop('greep-links', (-0.06, H + 0.03, 0.03)); m.knoop('greep-rechts', (0.06, H + 0.03, 0.03))
    m.klaar(UIT, glad=35)

if doe('acculader'):
    # Waterdichte acculader voor in de boot (IP65, 12 V 10-15 A, met lithiumstand; zoals NOCO Genius10 of Victron Blue Smart IP65):
    # 195 x 86 x 60 mm, aluminium koelribben, montagelipjes, statuslampjes; 1,5 m netsnoer en een DC-kabel met rode en zwarte oogjes.
    m = Model('acculader'); AL = mat('lader', (60, 64, 72), 0.4, 0.6); ZW = mat('zwart', (20, 20, 22), 0.6); LED = mat('led', (60, 140, 240), 0.3)
    GR = mat('led-groen', (70, 220, 90), 0.3); K = mat('kabel', (18, 18, 18), 0.6); RD = mat('rood', (200, 30, 30), 0.45); MT = mat('oog', (190, 175, 130), 0.3, 0.9)
    L, B, H = 0.195, 0.086, 0.060
    m.doos(AL, (0, H / 2, 0), (B, H, L), rond=0.008, seg=2)
    for i in range(7): m.doos(AL, (-B / 2 + 0.006 + i * (B - 0.012) / 6, H + 0.002, 0), (0.003, 0.006, L * 0.8), rond=0.001)
    for s in (-1, 1): m.doos(ZW, (0, 0.002, s * (L / 2 + 0.012)), (B * 0.9, 0.004, 0.026), rond=0.002)   # montagelipjes
    for s in (-1, 1): m.doos(ZW, (0, H / 2, s * (L / 2 - 0.006)), (B + 0.004, H + 0.004, 0.012), rond=0.004)  # kopse kappen
    for i, mm in enumerate((GR, LED, LED, LED)): m.cil(mm, (-0.025 + i * 0.016, H + 0.0055, -0.06), 0.003, 0.002, n=8)
    m.buis(K, [(0.02, 0.02, -L / 2 - 0.01), (0.03, 0.01, -L / 2 - 0.08), (0.10, 0.008, -L / 2 - 0.22), (0.05, 0.008, -L / 2 - 0.40)], 0.004, n=6)   # netsnoer
    m.doos(ZW, (0.05, 0.015, -L / 2 - 0.43), (0.036, 0.03, 0.05), rond=0.008)
    for s, mm in ((1, RD), (-1, K)):
        pad = [(s * 0.015, 0.02, L / 2 + 0.01), (s * 0.02, 0.01, L / 2 + 0.08), (s * 0.06, 0.006, L / 2 + 0.25)]
        m.buis(mm, pad, 0.0035, n=6); m.ring(MT, (s * 0.06, 0.003, L / 2 + 0.262), 0.006, 0.0015, as_='y', n=10, nr=4)
    m.knoop('greep', (0, H / 2, 0)); m.klaar(UIT, glad=35)

# ---------------- Scotty (zonder opdruk) ----------------
ZW = None
def scotty_kop(m, ZW, c, deel='hoofd'):
    """De Scotty-voet: het ronde 'gear head'-stuk met de getande kraag dat in een Scotty-houder klikt (⌀ ± 41 mm, 70 mm hoog)."""
    x, y, z = c
    m.draai(ZW, [(0, 0), (0.016, 0), (0.016, 0.018), (0.0205, 0.02), (0.0205, 0.034), (0.019, 0.036), (0.019, 0.052), (0.0205, 0.054), (0.0205, 0.068), (0.016, 0.07), (0, 0.07)], c=c, n=24, deel=deel)
    for k in range(12): m.doos(ZW, (x + 0.021 * math.cos(2 * math.pi * k / 12), y + 0.027, z + 0.021 * math.sin(2 * math.pi * k / 12)), (0.004, 0.012, 0.004), draai=(0, -2 * math.pi * k / 12, 0), deel=deel)
if doe('scotty-ballmount'):
    # Scotty Ball Mounting System with Gear-Head and Track (naar voorbeeld/scotty-ball-mount.jpg): ovale voetplaat 100 x 50 mm met twee
    # schroefgaten, kogel, arm van twee helften met een draaiknop, kogel, en bovenop het gear head. Totaal ± 22 cm hoog, zwart nylon.
    m = Model('scotty-ballmount'); ZW = mat('scotty', (22, 22, 24), 0.55); G = mat('gat', (5, 5, 5), 0.9)
    m.loft(ZW, [[(0.05 * math.cos(a) * 1.0, y, 0.025 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 24, endpoint=False)] for y in (0.0, 0.008)])
    for s in (-1, 1): m.cil(G, (s * 0.034, 0.0085, 0), 0.0035, 0.002, n=10)
    m.cil(ZW, (0, 0.014, 0), 0.016, 0.012, n=20); m.bol(ZW, (0, 0.032, 0), 0.019, n=18)
    a0, a1 = (0, 0.032, 0), (0, 0.142, 0.022)
    for s in (-1, 1):   # de twee armhelften (vlak, met de kogels ertussen)
        m.loft(ZW, [[(s * 0.0125 + dx, a0[1] + t * (a1[1] - a0[1]) + dy, a0[2] + t * (a1[2] - a0[2]) + dz) for dx, dy, dz in ((-0.0065, 0, -0.018), (0.0065, 0, -0.018), (0.0065, 0, 0.018), (-0.0065, 0, 0.018))] for t in (0, 0.5, 1)])
    m.cil(ZW, (0.02, 0.087, 0.011), 0.008, 0.03, as_='x', n=12); m.cil(ZW, (0.038, 0.087, 0.011), 0.014, 0.012, as_='x', n=10)   # draaiknop
    m.bol(ZW, a1, 0.019, n=18); m.cil(ZW, (0, 0.165, 0.022), 0.012, 0.02, n=16)
    scotty_kop(m, ZW, (0, 0.172, 0.022))
    m.knoop('kop', (0, 0.242, 0.022)); m.knoop('voet', (0, 0, 0)); m.klaar(UIT, glad=35)
if doe('scotty-blok'):
    # Scotty 241 combinatie-houder (zij- en dekmontage): het zwarte blok met de ronde Scotty-opening bovenin, 76 x 51 x 45 mm,
    # vier schroefgaten. Hier komt een gear head, hengelhouder of telefoonhouder in.
    m = Model('scotty-blok'); ZW = mat('scotty', (22, 22, 24), 0.55); G = mat('gat', (5, 5, 5), 0.9)
    m.doos(ZW, (0, 0.006, 0), (0.076, 0.012, 0.051), rond=0.006, seg=2)
    m.draai(ZW, [(0, 0.012), (0.026, 0.012), (0.026, 0.045), (0.0195, 0.045), (0.0195, 0.02), (0, 0.02)], n=24)
    for k in range(6): m.doos(G, (0.017 * math.cos(math.pi * k / 3), 0.044, 0.017 * math.sin(math.pi * k / 3)), (0.005, 0.003, 0.005), draai=(0, -math.pi * k / 3, 0))
    for sx in (-1, 1):
        for sz in (-1, 1): m.cil(G, (sx * 0.03, 0.0125, sz * 0.018), 0.0025, 0.002, n=8)
    m.knoop('opening', (0, 0.045, 0)); m.klaar(UIT, glad=35)
if doe('scotty-telefoonhouder'):
    # Scotty-telefoonhouder (universele klem voor een telefoon tot 9 cm breed) op een gear head: veerklem met twee zijbekken, rubber
    # kussentjes, kogelscharnier. Houder 95 x 160 mm, totaal ± 19 cm hoog. Zonder telefoon.
    m = Model('scotty-telefoonhouder'); ZW = mat('scotty', (22, 22, 24), 0.55); RB = mat('rubber', (45, 45, 48), 0.9)
    scotty_kop(m, ZW, (0, 0, 0)); m.cil(ZW, (0, 0.08, 0), 0.01, 0.02, n=12); m.bol(ZW, (0, 0.095, 0.004), 0.014, n=14)
    c = (0, 0.175, 0.025); tilt = -0.25
    m.doos(ZW, c, (0.06, 0.15, 0.012), rond=0.004, draai=(tilt, 0, 0))
    for s in (-1, 1):
        m.doos(ZW, (s * 0.046, c[1], c[2] + 0.012), (0.01, 0.07, 0.03), rond=0.003, draai=(tilt, 0, 0))
        m.doos(RB, (s * 0.04, c[1], c[2] + 0.018), (0.004, 0.06, 0.02), rond=0.0015, draai=(tilt, 0, 0))
        m.doos(ZW, (s * 0.03, c[1], c[2] + 0.002), (0.04, 0.03, 0.01), rond=0.003, draai=(tilt, 0, 0))   # schuifarmen
    m.doos(RB, (0, c[1] - 0.07, c[2] + 0.025), (0.05, 0.008, 0.02), rond=0.002, draai=(tilt, 0, 0))       # steuntje onder
    m.knoop('telefoon', (0, c[1], c[2] + 0.02)); m.knoop('voet', (0, 0, 0)); m.klaar(UIT, glad=35)
if doe('boottafel'):
    # Ultimate Boat Table & Mount (Bob 8-12, voorbeeld/ultimate-boat-table.png, visdeal.nl): zwart kunststof blad ± 40 x 30 cm met schuin
    # oplopende rand (4 cm) en een platte omgezette rand met bevestigingsgaatjes, eronder een korte buis in een draaibare voet met een rode
    # vergrendelhendel en een gat opzij, op een railvoet. Maten van het blad volgens Bob; de voet geschat uit de foto (± 7 cm breed). Zonder opdruk.
    m = Model('boottafel'); ZW = mat('tafel', (26, 26, 28), 0.7); G = mat('gat', (6, 6, 6), 0.9); RD = mat('hendel', (205, 32, 30), 0.45)
    B, D, H, y0 = 0.40, 0.30, 0.04, 0.12
    def rr(b, d, y, r=0.02, n=3):
        pts = []
        for k, (sx, sz) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
            a0 = k * math.pi / 2
            for t in range(n + 1):
                a = a0 + math.pi / 2 * t / n; pts.append((sx * (b / 2 - r) + r * math.cos(a), y, sz * (d / 2 - r) + r * math.sin(a)))
        return pts
    bo, do = B - 0.05, D - 0.05
    m.loft(ZW, [rr(bo, do, y0), rr(B - 0.012, D - 0.012, y0 + H), rr(B + 0.02, D + 0.02, y0 + H), rr(B + 0.02, D + 0.02, y0 + H + 0.006),
                rr(B - 0.016, D - 0.016, y0 + H + 0.006), rr(bo - 0.006, do - 0.006, y0 + 0.006)], dicht=True)   # bak met omgezette rand, holle binnenkant
    for i in range(7):
        for sz in (-1, 1): m.cil(G, (-B / 2 + 0.03 + i * (B - 0.06) / 6, y0 + H + 0.0062, sz * (D / 2 + 0.002)), 0.0028, 0.001, n=8)
    for i in range(4):
        for sx in (-1, 1): m.cil(G, (sx * (B / 2 + 0.002), y0 + H + 0.0062, -D / 2 + 0.05 + i * (D - 0.1) / 3), 0.0028, 0.001, n=8)
    m.cil(ZW, (0, y0 - 0.008, 0), 0.03, 0.016, n=20)                                         # schijf onder het blad
    m.cil(ZW, (0, 0.085, 0), 0.016, 0.06, n=16)                                              # buis
    m.cil(ZW, (0, 0.075, 0), 0.021, 0.012, n=16)                                             # kraag op de voet
    m.doos(ZW, (0, 0.045, 0), (0.07, 0.05, 0.055), rond=0.008, seg=2)                         # draaibare voet
    m.cil(G, (0.0, 0.045, 0.028), 0.011, 0.004, as_='z', n=14)                                # gat opzij (voor een hengel)
    m.doos(RD, (-0.038, 0.05, 0.012), (0.012, 0.026, 0.02), rond=0.004, draai=(0, 0, 0.3))    # rode vergrendelhendel
    m.loft(ZW, [[(x, y, z) for x, z in ((-0.05, -0.035), (0.05, -0.035), (0.05, 0.035), (-0.05, 0.035))] for y in (0.0, 0.012)])   # railvoet
    m.doos(ZW, (0, 0.016, 0), (0.06, 0.012, 0.05), rond=0.003)
    m.knoop('blad', (0, y0 + 0.006, 0)); m.knoop('voet', (0, 0, 0)); m.klaar(UIT, glad=35)

# ---------------- Garmin-schermen (met de bouwfunctie van tools/schermen/schermen.py, zonder logo) ----------------
if doe('garmin-striker-4') or doe('garmin-echomap-uhd2-93sv'):
    spec = importlib.util.spec_from_file_location('schermen', os.path.join(HIER, '../schermen/schermen.py')); S = importlib.util.module_from_spec(spec)
    sys.argv = sys.argv[:sys.argv.index('--') + 1] + [UIT]; spec.loader.exec_module(S)
    oud = S.tekst; S.tekst = lambda t, *a, **k: oud('.', *a, **k)          # geen merknaam op het scherm: alleen een puntje als opdruk
    if doe('garmin-striker-4'):
        # Garmin STRIKER 4 (de "strepenkijker"): 91,6 x 150,8 x 42,8 mm (Garmin, via force4.co.uk), 3,5 inch-beeld staand (320 x 480):
        # beeld ± 49 x 74 mm bovenin, toetsen eronder (pijlen met OK in het midden, terug, markeren, zoom + -, aan/uit). De echte houder is
        # een draaivoet met snelsluiting; hier de beugel van de andere schermen (bij benadering).
        W, H = 0.0916, 0.1508
        T = [(0, -0.040, 0.012, 0), (0, -0.026, 0.012, 0.007), (0, -0.054, 0.012, 0.007), (-0.016, -0.040, 0.007, 0.012), (0.016, -0.040, 0.007, 0.012),
             (-0.032, -0.024, 0.012, 0.008), (0.032, -0.024, 0.012, 0.008), (-0.032, -0.06, 0.012, 0.008), (0.032, -0.06, 0.012, 0.008)]
        S.bouw('garmin-striker-4', W, H, 0.0428, 0.0493, 0.0739, beeld_dy=0.027, toetsen=T, power=(0.034, H / 2 - 0.012), logo=(0, -0.071))
    if doe('garmin-echomap-uhd2-93sv'):
        # Garmin ECHOMAP UHD2 93sv: toestel 264 x 166 mm (defender.com / ampedupmarine.com), 9 inch-aanraakscherm (± 199 x 113 mm),
        # aan/uit-knop rechtsonder; op de draaibeugel. Diepte van het toestel ± 60 mm (bij benadering).
        W, H = 0.264, 0.166
        S.bouw('garmin-echomap-uhd2-93sv', W, H, 0.060, 0.199, 0.113, beeld_dy=0.006, power=(W / 2 - 0.018, -H / 2 + 0.016), logo=(-W / 2 + 0.03, -H / 2 + 0.014))
print('KLAAR')
