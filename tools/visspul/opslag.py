# Groepje B van Bobs lijst (5-12): opslag en kleding. blender -b --factory-startup -P tools/visspul/opslag.py -- <werkmap> [naam ...]
# De waadpakken gaan via tools/waadpak (eigen script); hier de SAMLA-bakken en de regenjas.
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../bouwstenen'))
import bpy
from bs import Model, mat
A = sys.argv[sys.argv.index('--') + 1:]; UIT = A[0]; ALLEEN = set(A[1:])
def doe(naam): return not ALLEEN or naam in ALLEEN

def rr(cx, cz, b, d, r, y, n=4):
    """Rechthoek met afgeronde hoeken (b x d, straal r) op hoogte y, als lijst punten rondom (tegen de klok, van boven gezien)."""
    pts = []
    for k, (sx, sz) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        a0 = [0, math.pi / 2, math.pi, 1.5 * math.pi][k]
        for i in range(n + 1):
            a = a0 + (math.pi / 2) * i / n
            pts.append((cx + sx * (b / 2 - r) + r * math.cos(a), y, cz + sz * (d / 2 - r) + r * math.sin(a)))
    return pts

def samla(naam, B, D, H):
    """IKEA SAMLA, doorzichtig, met deksel. B x D x H = de opgegeven buitenmaat met deksel (IKEA: 57x39x28 en 39x28x28 cm).
    Naar de productfoto's (voorbeeld/samla-45l.jpg, samla-22l.png): de bak loopt naar onder flink taps toe (onderkant ± 84 % van de bovenkant),
    een brede ingedeukte greep-paneel midden op elke lange zijde (en een smaller op de korte), vier hoekvoetjes, een stevige omgezette rand,
    en een deksel met een opstaande rand en een vouwlijn dwars over het midden (twee kleppen)."""
    m = Model(naam)
    PL = mat('samla', (228, 234, 240), 0.12, alfa=0.22, dubbel=True)       # helder polypropeen, lichte blauwgrijze zweem
    RA = mat('samla-rand', (220, 228, 236), 0.2, alfa=0.45, dubbel=True)   # rand, voetjes en deksel-rand: dikker plastic, minder doorzichtig
    hd = 0.016; hb = H - hd + 0.004                                          # het deksel valt 4 mm over de rand
    bt, dt = B - 0.022, D - 0.022; bo, do = bt * 0.84, dt * 0.80; r = 0.03
    m.loft(PL, [rr(0, 0, bo, do, r * 0.8, 0.008), rr(0, 0, bo + (bt - bo) * 0.05, do + (dt - do) * 0.05, r * 0.82, 0.02), rr(0, 0, bt, dt, r, hb - 0.02)], dicht=False)
    m.loft(PL, [rr(0, 0, bo, do, r * 0.8, 0.008)[::-1], [(0, 0.008, 0)] * len(rr(0, 0, bo, do, r * 0.8, 0.008))], dicht=False)   # bodem
    m.loft(RA, [rr(0, 0, bt, dt, r, hb - 0.02), rr(0, 0, B - 0.006, D - 0.006, r + 0.008, hb - 0.012), rr(0, 0, B - 0.006, D - 0.006, r + 0.008, hb), rr(0, 0, bt - 0.006, dt - 0.006, r - 0.003, hb)], dicht=False)
    # ingedeukte greep-panelen: een vlak iets binnen de wand, met randjes (het echte paneel ligt 1-2 cm terug)
    def paneel(zijde, breed):
        for s in (-1, 1):
            if zijde == 'lang':
                z0b, z0t = s * do / 2, s * dt / 2; zi = -s * 0.016
                hoek = [(-breed / 2, 0.045, z0b + zi * 0.6), (breed / 2, 0.045, z0b + zi * 0.6), (breed / 2 * 1.04, hb - 0.035, z0t + zi), (-breed / 2 * 1.04, hb - 0.035, z0t + zi)]
                m.vlak(RA, hoek if s > 0 else hoek[::-1])
                for x in (-breed / 2, breed / 2): m.loft(RA, [[(x - 0.002, 0.045, z0b), (x + 0.002, 0.045, z0b), (x + 0.002, 0.045, z0b + zi * 0.6), (x - 0.002, 0.045, z0b + zi * 0.6)],
                                                             [(x * 1.04 - 0.002, hb - 0.035, z0t), (x * 1.04 + 0.002, hb - 0.035, z0t), (x * 1.04 + 0.002, hb - 0.035, z0t + zi), (x * 1.04 - 0.002, hb - 0.035, z0t + zi)]])
            else:
                x0b, x0t = s * bo / 2, s * bt / 2; xi = -s * 0.014
                hoek = [(x0b + xi * 0.6, 0.045, -breed / 2), (x0t + xi, hb - 0.035, -breed / 2 * 1.04), (x0t + xi, hb - 0.035, breed / 2 * 1.04), (x0b + xi * 0.6, 0.045, breed / 2)]
                m.vlak(RA, hoek if s > 0 else hoek[::-1])
    paneel('lang', B * 0.30); paneel('kort', D * 0.42)
    for sx in (-1, 1):          # hoekvoetjes
        for sz in (-1, 1): m.doos(RA, (sx * (bo / 2 - 0.035), 0.006, sz * (do / 2 - 0.03)), (0.06, 0.012, 0.05), rond=0.004)
    # deksel: plaat, opstaande rand, overvallende rand, vouwlijn dwars over het midden, en twee lipjes
    m.doos(PL, (0, H - 0.008, 0), (B - 0.012, 0.003, D - 0.012), rond=0.001, deel='deksel')
    m.loft(RA, [rr(0, 0, B, D, r + 0.011, hb - 0.004), rr(0, 0, B, D, r + 0.011, H), rr(0, 0, B - 0.018, D - 0.018, r + 0.002, H), rr(0, 0, B - 0.018, D - 0.018, r + 0.002, H - 0.008)], deel='deksel', dicht=False)
    m.doos(RA, (0, H - 0.006, 0), (0.008, 0.004, D - 0.02), deel='deksel')
    for s in (-1, 1): m.doos(RA, (s * B * 0.22, H - 0.005, s * (D / 2 - 0.03)), (B * 0.18, 0.003, 0.02), deel='deksel')
    m.knoop('greep-links', (-bt / 2 - 0.004, hb - 0.01, 0)); m.knoop('greep-rechts', (bt / 2 + 0.004, hb - 0.01, 0)); m.knoop('deksel-boven', (0, H, 0))
    return m.klaar(UIT, glad=35)
if doe('samla-45l'): samla('samla-45l', 0.57, 0.39, 0.28)
if doe('samla-22l'): samla('samla-22l', 0.39, 0.28, 0.28)

if doe('regenjas'):
    # Regenjas voor de waterkant: halflang hengelsportjack met capuchon (zoals een Fox / Westin W4 / Grundéns-regenjas), olijfgroen,
    # met rits, twee klepzakken, elastische mouwboorden. Hangend aan een kleerhanger (voor het kledingrek); maat L: lengte 82 cm,
    # borstbreedte plat 62 cm. Onderkant op y = 0; knoop 'haak' = het haakje van de hanger.
    m = Model('regenjas'); J = mat('jas', (78, 92, 60), 0.45); Z = mat('jas-donker', (40, 46, 32), 0.6); RI = mat('rits', (20, 20, 20), 0.5)
    HG = mat('hanger', (120, 84, 50), 0.6); ST = mat('haakje', (175, 178, 182), 0.3, 0.9)
    L = 0.82; top = L
    def sectie(y, b, d, n=12):
        return [(b / 2 * math.copysign(abs(math.cos(a)) ** 0.6, math.cos(a)), y, d / 2 * math.copysign(abs(math.sin(a)) ** 0.8, math.sin(a))) for a in [2 * math.pi * k / n for k in range(n)]]
    m.loft(J, [sectie(0.0, 0.60, 0.10), sectie(0.30, 0.58, 0.13), sectie(0.55, 0.56, 0.14), sectie(0.70, 0.52, 0.13), sectie(0.755, 0.44, 0.11), sectie(0.79, 0.24, 0.09)])
    m.loft(Z, [sectie(0.0, 0.605, 0.105), sectie(0.035, 0.605, 0.105)])                    # zoom met trekkoord
    for s in (-1, 1):                                                                         # mouwen hangen langs het lijf
        pts = [(s * 0.21, 0.765, 0.0), (s * 0.255, 0.72, 0.0), (s * 0.285, 0.62, 0.005), (s * 0.295, 0.45, 0.012), (s * 0.30, 0.27, 0.02)]   # schouder valt af, de mouw hangt recht langs het lijf
        m.buis(J, pts, 0.068, n=14, r_eind=0.052); m.cil(Z, (s * 0.30, 0.245, 0.02), 0.05, 0.045, n=14)
        m.doos(Z, (s * 0.15, 0.28, 0.068), (0.16, 0.035, 0.012), rond=0.004)                   # klep van de zak
        m.doos(J, (s * 0.15, 0.22, 0.064), (0.16, 0.12, 0.01), rond=0.004)
    m.doos(RI, (0, 0.40, 0.071), (0.012, 0.78, 0.006))                                        # rits
    m.loft(J, [[(0.13 * math.cos(a) * f, 0.80 - 0.1 * (1 - f) + 0.06 * math.sin(a) * f, -0.065 - 0.02 * math.sin(a)) for a in [math.pi * k / 10 for k in range(11)]] for f in (1.0, 0.85, 0.5)])   # capuchon: plat in de nek, hangt over de rug
    m.ring(Z, (0, 0.80, 0.0), 0.10, 0.018, as_='y', n=16, nr=6)                              # kraag
    # kleerhanger en haakje
    m.buis(HG, [(-0.22, 0.765, 0), (-0.1, 0.81, 0), (0, 0.825, 0), (0.1, 0.81, 0), (0.22, 0.765, 0)], 0.009, n=8)
    m.buis(ST, [(0, 0.825, 0), (0, 0.87, 0), (0, 0.9, 0), (0.02, 0.915, 0), (0.035, 0.9, 0), (0.03, 0.885, 0)], 0.0022, n=6)
    m.knoop('haak', (0.018, 0.915, 0)); m.knoop('greep', (0, 0.84, 0)); m.klaar(UIT, glad=45)
print('KLAAR')
