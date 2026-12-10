# Winkelwagenhok (ronde 6b). Geen los script: winkel.py voert dit uit (exec) met zijn eigen globale namen (N, B, doos, balk, rh, TEL, M).
# FOTO Street View (rechterdeel voorgevel): los hok met dun blauw dak en lichtere dakrand, slanke donkere palen, aan de kopkant naar de
# winkel een donker paneel, vloer blauwgroen geschilderd, drie rijen blauwe kunststof karren met de grepen naar het parkeerterrein.
# ORTHO: 3,6 × 6 m (WAGENHOK in maten.py). GESCHAT: hoogte, dakvorm (licht gebogen lessenaarsdak met goot), leuningen, geleiders, aantallen.
WH = M.WAGENHOK; (wx0, wx1), (wz0, wz1), wh = WH['x'], WH['z'], WH['h']
rh(N, wx0, wx1, wz0, wz1, PY + 0.008, 'kleur:karvloer')
# palen: vier hoeken en het midden van de lange zijden (8 × 8 cm)
for x in (wx0 + 0.05, wx1 - 0.05):
    for z in (wz0 + 0.05, (wz0 + wz1) / 2, wz1 - 0.05):
        doos(N, (x - 0.04, PY, z - 0.04), (x + 0.04, wh, z + 0.04), 'kleur:kozijn', boven=False); doos(B, (x - 0.06, 0, z - 0.06), (x + 0.06, wh, z + 0.06), 'kleur:wit')
# dak: gebogen (tongewelf, FOTO: blauwe boog met lichtere rand), 35 cm pijl, 6 cm dik, 15 cm overstek, goot aan beide lange zijden
n_b = 4 if TEL else 8; ov = 0.15; za, zb = wz0 - ov, wz1 + ov
def dak_y(t): return wh + 0.35 * math.sin(math.pi * t)                          # t = 0 bij wx0 - ov, 1 bij wx1 + ov
xs = [wx0 - ov + (wx1 - wx0 + 2 * ov) * k / n_b for k in range(n_b + 1)]; ys = [dak_y(k / n_b) for k in range(n_b + 1)]
for k in range(n_b):
    (xa, ya), (xb, yb) = (xs[k], ys[k]), (xs[k + 1], ys[k + 1])
    N.vlak([(xa, ya, za), (xb, yb, za), (xb, yb, zb), (xa, ya, zb)], 'kleur:hokdak', (ya - yb, xb - xa, 0))
    N.vlak([(xa, ya - 0.06, za), (xb, yb - 0.06, za), (xb, yb - 0.06, zb), (xa, ya - 0.06, zb)], 'kleur:hokdak', (yb - ya, xa - xb, 0))
    for z, s_ in ((za, -1), (zb, 1)):                                           # dakrand (zichtbaar boogprofiel), lichter blauw
        N.vlak([(xa, ya - 0.06, z), (xb, yb - 0.06, z), (xb, yb + 0.01, z), (xa, ya + 0.01, z)], 'kleur:hokrand', (0, 0, s_))
for gx in (xs[0] - 0.1, xs[-1]):                                                # goten met afvoer
    doos(N, (gx, wh - 0.14, za), (gx + 0.1, wh - 0.03, zb), {'zij': 'kleur:staal', 'boven': 'kleur:kozijn'}, onder=True)
    if not TEL: doos(N, (gx + 0.02, PY, wz0 + 0.02), (gx + 0.08, wh - 0.14, wz0 + 0.08), 'kleur:staal', boven=False)
# bord 'BIENVENUE' onder de dakboog aan de kant van het parkeerterrein (FOTO: donker bord met witte tekst)
N.vlak([(wx0 + 0.05, 1.95, wz1 - 0.05), (wx1 - 0.05, 1.95, wz1 - 0.05), (wx1 - 0.05, wh, wz1 - 0.05), (wx0 + 0.05, wh, wz1 - 0.05)], 'hok-bord', (0, 0, 1))
N.vlak([(wx0 + 0.05, 1.95, wz1 - 0.07), (wx1 - 0.05, 1.95, wz1 - 0.07), (wx1 - 0.05, wh, wz1 - 0.07), (wx0 + 0.05, wh, wz1 - 0.07)], 'kleur:kozijn', (0, 0, -1))
# kopkant naar de winkel (zuid, wz0): donker paneel met glas erboven (oude 'wagenhok'-textuur), lange zijden: leuning op 0,45 en 0,95 m
N.vlak([(wx0, PY, wz0), (wx1, PY, wz0), (wx1, 2.0, wz0), (wx0, 2.0, wz0)], 'wagenhok', (0, 0, -1)); N.vlak([(wx0, PY, wz0), (wx1, PY, wz0), (wx1, 2.0, wz0), (wx0, 2.0, wz0)], 'wagenhok', (0, 0, 1))
for x in (wx0 + 0.05, wx1 - 0.05):
    for y in ((0.45, 0.95) if not TEL else (0.95,)):
        doos(N, (x - 0.025, y - 0.025, wz0 + 0.05), (x + 0.025, y + 0.025, wz1 - 0.05), 'kleur:staal', onder=True, zonder=('-z', '+z'))
    doos(B, (x - 0.05, 0, wz0), (x + 0.05, 1.0, wz1), 'kleur:wit')
doos(B, (wx0, 0, wz0 - 0.05), (wx1, 2.0, wz0 + 0.05), 'kleur:wit')
# geleiders op de vloer tussen de rijen (staal, 25 cm hoog) en de karren: drie rijen, grepen naar +Z (parkeerterrein)
bay = (wx1 - wx0) / 3; RIJ_N = (11, 8, 13)                                       # aantallen GESCHAT
for j in range(4):
    x = wx0 + 0.12 + j * (bay - 0.08)
    if 0 < j < 3:                                                                # buis op 25 cm met drie voetjes
        doos(N, (x - 0.025, PY + 0.2, wz0 + 0.3), (x + 0.025, PY + 0.25, wz1 - 0.6), 'kleur:staal', onder=True)
        if not TEL:
            for z in (wz0 + 0.35, (wz0 + wz1) / 2 - 0.15, wz1 - 0.65): doos(N, (x - 0.02, PY, z - 0.02), (x + 0.02, PY + 0.2, z + 0.02), 'kleur:staal', boven=False)
def kar(cx, z0):
    """Eén kar (0,95 m lang, mand 0,55 breed, greep op 1,0 m) met de neus op z0, greep naar +Z. Mand wijder en hoger achteraan."""
    hb, hv, ya, yb = 0.28, 0.22, 0.42, 0.90                                       # halve breedte achter/voor, onder- en bovenkant mand
    zv, za_ = z0 + 0.05, z0 + 0.82
    for s in (-1, 1):
        N.vlak([(cx + s * hv, ya, zv), (cx + s * hb, ya, za_), (cx + s * hb, yb, za_), (cx + s * hv, yb - 0.06, zv)], 'kar-zij', (s, 0, 0))
    N.vlak([(cx - hv, ya, zv), (cx + hv, ya, zv), (cx + hv, yb - 0.06, zv), (cx - hv, yb - 0.06, zv)], 'kar-kop', (0, 0, -1))
    N.vlak([(cx - hv, ya, zv), (cx + hv, ya, zv), (cx + hb, ya, za_), (cx - hb, ya, za_)], 'kar-kop', (0, -1, 0))
    for s in (-1, 1): balk(N, (cx + s * hb, yb, za_), (cx + s * 0.25, 1.0, za_ + 0.12), 0.025, 'kleur:staal')    # greepstijlen
    doos(N, (cx - 0.27, 0.98, za_ + 0.10), (cx + 0.27, 1.03, za_ + 0.15), 'kleur:blauw', onder=True)            # U-blauwe greep
    for s in (-1, 1):                                                           # onderstel: liggers en schuine stijlen naar de mand
        balk(N, (cx + s * 0.2, PY + 0.13, z0 + 0.08), (cx + s * 0.25, PY + 0.13, za_ + 0.05), 0.03, 'kleur:staal')
        balk(N, (cx + s * 0.25, PY + 0.13, za_ + 0.05), (cx + s * hb, ya, za_), 0.025, 'kleur:staal')
        balk(N, (cx + s * 0.2, PY + 0.13, z0 + 0.08), (cx + s * hv, ya, zv + 0.05), 0.025, 'kleur:staal')
    for s in (-1, 1):
        for z in (z0 + 0.1, za_):
            doos(N, (cx + s * 0.22 - 0.02, PY, z - 0.05), (cx + s * 0.22 + 0.02, PY + 0.1, z + 0.05), 'kleur:donker', boven=False)
for j, nk in enumerate(RIJ_N):
    cx = wx0 + bay * (j + 0.5); z0 = wz0 + 0.35; lengte = 0.95 + (nk - 1) * 0.27
    if TEL:
        doos(N, (cx - 0.28, PY, z0), (cx + 0.28, 1.0, z0 + lengte), {'zij': 'kar-rij', '+z': 'kar-kop', '-z': 'kar-kop', 'boven': 'kleur:blauw'})
    else:
        for k in range(nk): kar(cx, z0 + k * 0.27)
    doos(B, (cx - 0.3, 0, z0), (cx + 0.3, 1.0, z0 + lengte), 'kleur:wit')
