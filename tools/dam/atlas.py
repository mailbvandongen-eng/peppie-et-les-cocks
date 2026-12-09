# Indeling van de atlas van de dam (1024 x 1024 px; telefoon: dezelfde, verkleind naar 512). Eén plek voor beschildering.py (tekent)
# en dam.py (zet de uv's), zodat die twee nooit uit elkaar lopen. Pixels: (x0, y0, x1, y1), y van boven naar beneden.
# Soorten:
#   tegel  maat = hoeveel meter de breedte van het vak beslaat (of (breed, hoog)); grote vlakken worden op de pc in tegels van die maat geknipt
#   band   maat = (y_onder, y_boven, meter per breedte): v volgt de hoogte in het model (vlekken bij de waterlijn op de goede hoogte)
#   vlak   het hele vlak krijgt het hele vak (een gevel met zijn ramen, een schuif)
#   kleur  één effen kleur (zie KLEUREN), alle hoeken op het midden van het vakje
ATLAS = 1024
REGIO = {
    'beton':         ((0, 0, 512, 384), 'tegel', 8.0),
    'pijler':        ((512, 0, 768, 384), 'band', (-11.0, 5.0, 10.7)),
    'toren':         ((768, 0, 1024, 384), 'band', (0.0, 19.2, 10.5)),   # ronde 4: band (bekisting en vuil op vaste hoogte)
    'gevel-boven':   ((0, 384, 1024, 560), 'vlak', None),
    'gevel-beneden': ((0, 560, 1024, 736), 'vlak', None),
    'cabine-zij':    ((0, 736, 128, 800), 'vlak', None),      # ronde 4: één raam per gevel (was 'raamband', tegel 8 m)
    'cabine-voor':   ((128, 736, 256, 800), 'vlak', None),
    'aanbouw':       ((0, 800, 256, 928), 'vlak', None),
    'huisje':        ((0, 928, 128, 1024), 'tegel', 4.5),
    'dakplaat':      ((128, 928, 256, 1024), 'tegel', 4.0),   # ronde 4: blauwgrijs plaatdak (video), was 'pannen'
    'wit':           ((256, 736, 384, 864), 'tegel', 6.0),
    'dak':           ((384, 736, 512, 864), 'tegel', 18.0),
    'roest':         ((256, 864, 384, 1024), 'tegel', 4.0),
    'stortsteen':    ((384, 864, 512, 1024), 'tegel', 6.0),
    'gras':          ((512, 736, 640, 864), 'tegel', 10.0),
    'asfalt':        ((640, 736, 768, 864), 'tegel', 10.0),
    'schuif':        ((512, 864, 640, 1024), 'vlak', None),
    'raam':          ((640, 864, 704, 928), 'vlak', None),
    'spleet':        ((704, 864, 736, 1024), 'vlak', None),
    'hefdeur':       ((640, 928, 704, 1024), 'vlak', None),   # ronde 4: stalen hefdeur met liggers (video)
}
KLEUR_VAK = (768, 736, 1024, 1024)       # effen kleuren in vakjes van 32 px, 8 per rij
KLEUREN = {
    'geel': (226, 178, 28), 'lichtgroen': (172, 204, 182), 'staal': (118, 122, 126), 'rail': (112, 72, 52), 'donker': (24, 26, 28),
    'glas': (44, 58, 72), 'wit': (232, 232, 226), 'oranje': (226, 108, 32), 'rood': (176, 42, 32), 'zwart': (22, 22, 22),
    'trafo': (96, 110, 102), 'leuning': (156, 160, 160), 'alu': (192, 194, 196), 'boei': (236, 236, 230), 'deur': (72, 82, 92),
    'mast': (132, 136, 140), 'beton-licht': (178, 175, 166), 'beton-nat': (92, 92, 84), 'kozijn': (222, 216, 200), 'onderwater': (58, 62, 52),
    'kraangrijs': (178, 190, 178), 'roodbruin': (118, 58, 44), 'dakrand': (112, 104, 92), 'kozijn-groen': (86, 132, 104),
}
RAND = 2                                  # zoveel px blijven de uv's binnen de rand van een vak (geen kleur van de buren in de mipmaps)

def kleur_px(naam):
    i = list(KLEUREN).index(naam); x0, y0, _, _ = KLEUR_VAK
    return (x0 + 32 * (i % 8), y0 + 32 * (i // 8), x0 + 32 * (i % 8) + 32, y0 + 32 * (i // 8) + 32)

def uv_px(px, py):
    """pixel (x, y vanaf boven) -> uv (glTF/Blender: v vanaf onder)."""
    return (px / ATLAS, 1 - py / ATLAS)
