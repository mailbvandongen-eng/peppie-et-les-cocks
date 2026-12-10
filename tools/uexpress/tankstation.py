# Tankstation en wasplaats van de U Express (ronde 6). Geen los script: winkel.py voert dit uit (exec) vóór 'objecten en knopen', met zijn
# eigen globale namen (Net, doos, prisma, balk, rh, leeg, B = botsing, L = loopvlak, TEL, M = maten). Maten: maten.py, blok 'tankstation'.
# Eén eigen mesh 'tankstation-vast' (materiaal 'winkel', zelfde atlas: één tekenopdracht extra, apart weg te laten/te cullen) onder de knoop
# 'tankstation', met de punten pomp-1..4 en wasstraat. Ligging, luifel, eilanden en wasplaats: ORTHO; palen, band, automaat, prijszuil: FOTO;
# pompen per eiland, hoogtes en de kleuren van de wasplaats: GESCHAT (zie maatschets.md).
TS = Net(); SY = M.STATION_Y; TS_O = (-36.0, 0.0, 25.0)            # oorsprong van de knoop 'tankstation' (model-assen)
ts_knoop = leeg('tankstation', TS_O, wortel)

def cilinder(net, cx, cz, r, y0, y1, n, regio, as_x=False):
    """Staande cilinder (of liggend langs X als as_x: cx = x0, cz = x1, r, y0 = hoogte as, y1 = z as). Alleen de mantel."""
    for k in range(n):
        a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
        if as_x:
            p = lambda a, x: (x, y0 + r * math.sin(a), y1 + r * math.cos(a))
            P = [p(a0, cx), p(a0, cz), p(a1, cz), p(a1, cx)]; uit = (0, math.sin((a0 + a1) / 2), math.cos((a0 + a1) / 2))
        else:
            p = lambda a, y: (cx + r * math.cos(a), y, cz + r * math.sin(a))
            P = [p(a0, y0), p(a1, y0), p(a1, y1), p(a0, y1)]; uit = (math.cos((a0 + a1) / 2), 0, math.sin((a0 + a1) / 2))
        net.vlak(P, regio, uit)

def eiland(poly, h, top='kleur:gras'):
    prisma(TS, poly, SY - 0.02, SY + h, {'zij': 'beton', 'boven': top})
    L.vlak([(x, SY + h, z) for x, z in poly], 'kleur:wit', (0, 1, 0))

def hard(lo, hi): doos(B, (lo[0], 0, lo[2]), hi, 'kleur:wit')

# ---- grond: asfalt (loopvlak), grasbermen met band, bloemeneiland aan de inrit
for x0, z0, x1, z1 in M.STATION_ASFALT:
    rh(TS, x0, x1, z0, z1, SY, 'asfalt'); rh(L, x0, x1, z0, z1, SY, 'kleur:wit')
eiland(M.MIDDENEILAND, 0.15); eiland(M.WASEILAND, 0.15); eiland(M.BLOEMENEILAND, 0.2)
ZB = M.WAS_ZEBRA; rh(TS, ZB['x'][0], ZB['x'][1], ZB['z'][0], ZB['z'][1], SY + 0.005, 'zebra')

# ---- luifel: dak met band rondom (kopse kanten 'La station · U · 24/24'), witte onderkant met lichtvlakken, twee palen
LS = M.LUIFEL_STATION; lx0, lx1 = LS['x']; lz0, lz1 = LS['z']; lh = LS['h']; lb = lh - LS['band']
doos(TS, (lx0, lb, lz0), (lx1, lh, lz1), {'+x': 'station-band', '-x': 'station-band', '+z': 'station-zij', '-z': 'station-zij',
                                          'boven': 'kleur:wit', 'onder': 'kleur:wit'}, onder=True)
if not TEL:
    for ez in M.POMPEILANDEN_Z:
        for ex in (-30.6, -35.0): rh(TS, ex - 0.9, ex + 0.9, ez - 0.35, ez + 0.35, lb - 0.01, 'kleur:led', op=False)
EI = M.POMPEILAND; pomp_nr = 0
for i, ez in enumerate(M.POMPEILANDEN_Z):
    ex0, ex1 = EI['x']; eh = SY + EI['h']
    doos(TS, (ex0, SY - 0.02, ez - EI['b'] / 2), (ex1, eh, ez + EI['b'] / 2), {'zij': 'kleur:wit', 'boven': 'beton'}, afs=0.3)
    L.vlak([(ex0, eh, ez - 0.5), (ex1, eh, ez - 0.5), (ex1, eh, ez + 0.5), (ex0, eh, ez + 0.5)], 'kleur:wit', (0, 1, 0))
    px = M.LUIFELPAAL_X; doos(TS, (px - 0.18, eh, ez - 0.18), (px + 0.18, lb, ez + 0.18), 'kleur:donker', boven=False); hard((px - 0.2, 0, ez - 0.2), (px + 0.2, lb, ez + 0.2))
    for x in M.POMP_X:                                  # pomp: voor- en achterkant naar de twee stroken (±Z), smalle kanten ±X
        doos(TS, (x - 0.45, eh, ez - 0.25), (x + 0.45, eh + 1.85, ez + 0.25), {'+z': 'pomp', '-z': 'pomp', 'zij': 'pomp-zij', 'boven': 'kleur:staal'}, afs=0.06)
        if not TEL: doos(TS, (x - 0.5, eh + 1.85, ez - 0.3), (x + 0.5, eh + 1.97, ez + 0.3), {'zij': 'kleur:blauw', 'boven': 'kleur:blauw'}, onder=True)
        hard((x - 0.5, 0, ez - 0.3), (x + 0.5, eh + 1.97, ez + 0.3))
        pomp_nr += 1; zk = -1 if i == 0 else 1          # zuidelijk eiland: punt in de zuidstrook, noordelijk eiland: noordstrook
        leeg(f'pomp-{pomp_nr}', (x - TS_O[0], SY, ez + zk * 1.7 - TS_O[2]), ts_knoop, rot_y=0.0 if zk < 0 else math.pi)
    if not TEL:                                         # aanrijbeveiliging aan de koppen (geel/zwarte paaltjes)
        for x in (ex0 + 0.25, ex1 - 0.25): doos(TS, (x - 0.07, eh, ez - 0.07), (x + 0.07, eh + 0.9, ez + 0.07), {'zij': 'kleur:rood', 'boven': 'kleur:wit'})
AU = M.AUTOMAAT; az = M.POMPEILANDEN_Z[AU['eiland']]; ax = AU['x']; eh = SY + EI['h']
doos(TS, (ax - 0.25, eh, az - 0.35), (ax + 0.25, eh + 1.85, az + 0.35), {'+x': 'automaat', 'zij': 'kleur:koelwit', 'boven': 'kleur:staal'}, afs=0.05)
hard((ax - 0.27, 0, az - 0.37), (ax + 0.27, eh + 1.85, az + 0.37))

# ---- prijszuil aan de inrit (twee beeldzijden ±X, naar de weg)
PB = M.PRIJSBORD; pby = SY + 0.2
doos(TS, (PB['x'] - 0.22, pby, PB['z'] - PB['b'] / 2), (PB['x'] + 0.22, PB['h'], PB['z'] + PB['b'] / 2), {'+x': 'totem', '-x': 'totem', 'zij': 'kleur:wit', 'boven': 'kleur:staal'})
hard((PB['x'] - 0.25, 0, PB['z'] - PB['b'] / 2), (PB['x'] + 0.25, PB['h'], PB['z'] + PB['b'] / 2))

# ---- wasplaats: robotportaal (open baan, techniekruimte aan de noordkop) en hogedrukbaan ernaast
WP = M.WASPORTAAL; wx0, wx1 = WP['x']; wz0, wz1 = WP['z']; tz0 = WP['techniek'][0]; wh = WP['h']; KA = M.KARCHER
rh(TS, wx0, KA['x'][1], wz0, wz1, SY + 0.01, 'beton')                                       # betonvloer onder beide banen
doos(TS, (wx0, SY, tz0), (wx1, wh - 0.9, wz1), {'zij': 'kleur:wit', 'boven': 'kleur:staal'}, boven=False)   # techniekruimte
doos(TS, (wx0 - 0.02, wh - 0.9, tz0 - 0.02), (wx1 + 0.02, wh, wz1 + 0.02), {'-z': 'was-band', '+z': 'was-band', 'zij': 'kleur:blauw', 'boven': 'kleur:staal'})
hard((wx0, 0, tz0), (wx1, wh, wz1))
for x in (wx0, wx1):                                                                            # zijschermen langs de baan
    xa, xb = (x, x + 0.08) if x == wx0 else (x - 0.08, x)
    doos(TS, (xa, SY, wz0 + 1.5), (xb, 2.4, tz0), {'zij': 'kleur:koelwit', 'boven': 'kleur:blauw'}); hard((xa - 0.02, 0, wz0 + 1.5), (xb + 0.02, 2.4, tz0))
gz = 11.0                                                                                       # portaal (staat halverwege de baan)
for x in (wx0 + 0.35, wx1 - 0.85):
    doos(TS, (x, SY, gz - 0.45), (x + 0.5, 2.95, gz + 0.45), {'zij': 'kleur:koelwit', 'boven': 'kleur:blauw'}, afs=0.08); hard((x, 0, gz - 0.45), (x + 0.5, 2.95, gz + 0.45))
doos(TS, (wx0 + 0.35, 2.95, gz - 0.5), (wx1 - 0.35, 3.35, gz + 0.5), {'+z': 'was-band', '-z': 'was-band', 'zij': 'kleur:blauw', 'boven': 'kleur:staal'}, onder=True)
if TEL:
    for x in (wx0 + 1.4, wx1 - 1.4): doos(TS, (x - 0.4, SY + 0.15, gz - 0.4), (x + 0.4, 2.4, gz + 0.4), 'borstel', boven=False)
    doos(TS, (wx0 + 1.9, 1.5, gz - 0.35), (wx1 - 1.9, 2.2, gz + 0.35), 'borstel', boven=False, onder=True)
else:
    for x in (wx0 + 1.4, wx1 - 1.4): cilinder(TS, x, gz, 0.45, SY + 0.15, 2.4, 10, 'borstel')
    cilinder(TS, wx0 + 1.9, wx1 - 1.9, 0.38, 1.85, gz, 10, 'borstel', as_x=True)
    for x in (wx0 + 0.3, wx1 - 0.3): rh(TS, x - 0.08, x + 0.08, wz0 + 1.5, tz0, SY + 0.02, 'kleur:staal')   # rails van het portaal
# hogedrukbaan: achterwand met bedieningskast, scheidingswand, giek met slang
kx0, kx1 = KA['x']; kz0, kz1 = KA['z']
doos(TS, (kx0, SY, kz1 - 0.12), (kx1, 2.6, kz1), {'zij': 'kleur:koelwit', 'boven': 'kleur:blauw'}); hard((kx0, 0, kz1 - 0.12), (kx1, 2.6, kz1))
doos(TS, (kx1 - 0.08, SY, kz0), (kx1, 2.4, kz1 - 0.12), {'zij': 'kleur:koelwit', 'boven': 'kleur:blauw'}); hard((kx1 - 0.1, 0, kz0), (kx1, 2.4, kz1))
jx = (kx0 + kx1) / 2; doos(TS, (jx - 0.35, 0.7, kz1 - 0.42), (jx + 0.35, 2.0, kz1 - 0.12), {'-z': 'jet', 'zij': 'kleur:staal', 'boven': 'kleur:staal'}, onder=True)
doos(TS, (kx1 - 0.3, 2.4, kz1 - 0.3), (kx1 - 0.12, KA['h'], kz1 - 0.12), 'kleur:staal', boven=False)
if not TEL:
    balk(TS, (kx1 - 0.21, KA['h'] - 0.1, kz1 - 0.21), (jx, KA['h'] - 0.25, kz0 + 3.0), 0.1, 'kleur:staal')                # draaiende giek
    balk(TS, (jx, KA['h'] - 0.25, kz0 + 3.0), (jx, 1.2, kz0 + 3.0), 0.03, 'kleur:donker')                                   # slang
leeg('wasstraat', ((wx0 + wx1) / 2 - TS_O[0], SY, wz0 - 1.0 - TS_O[2]), ts_knoop, rot_y=0.0)   # voor de ingang van het portaal, +Z = de baan in
TS.object('tankstation-vast', TS_O, ts_knoop)
print(f"MAAT tankstation: driehoeken {sum(len(p.vertices) - 2 for p in bpy.data.objects['tankstation-vast'].data.polygons)}")
