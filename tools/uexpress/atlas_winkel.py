# Indeling van de atlas van de U Express (1024 x 1024; telefoon 512 x 512). Eén plek voor beschildering.py (tekent) en winkel.py (zet de uv's).
# Zelfde soorten als tools/dam/atlas.py: tegel (maat = meter per vakbreedte, of (breed, hoog)), band, vlak (hele vak op het hele vlak),
# kleur (effen vakje). Pixels (x0, y0, x1, y1), y van boven.
ATLAS = 1024; ATLAS_H = 1024
REGIO = {
    'dak':        ((0, 0, 512, 448), 'vlak', None),          # dakbedekking: de IGN-luchtfoto van het dak zelf (DAK_ORTHO in maten.py)
    'bardage':    ((512, 0, 768, 256), 'tegel', (6.0, 6.0)),  # antraciet gevelbekleding met staande ribbels (ambientCG CorrugatedSteel005)
    'pui':        ((768, 0, 1024, 128), 'tegel', (6.0, 3.0)), # glazen pui: donker glas met spiegeling, aluminium stijlen om de 1,5 m
    'deuren':     ((768, 128, 1024, 256), 'vlak', None),     # automatische schuifdeuren (2 vleugels, 2,4 m breed samen) in een glaspui
    'logo':       ((512, 256, 1024, 384), 'vlak', None),     # woordmerk "U express" op een witte strook (4 : 1)
    'koelgroep':  ((512, 384, 768, 512), 'vlak', None),      # witte omheining met lamellen
    'laaddeur':   ((768, 384, 1024, 512), 'vlak', None),     # laadkant: sectionaaldeur met stootbuffers
    'acrotere':   ((0, 448, 512, 512), 'tegel', (12.0, 0.8)),# dakrand: aluminium afdekkap, iets lichter dan de gevel
    'asfalt':     ((0, 512, 256, 768), 'tegel', 8.0),        # ambientCG Asphalt012
    'beton':      ((256, 512, 384, 640), 'tegel', 4.0),      # looppad, stoeprand (ambientCG Concrete034, zelfde als dam en brug)
    'gras':       ((384, 512, 512, 640), 'tegel', 4.0),      # middenberm (ambientCG Grass001)
    'wagenhok':   ((512, 512, 640, 640), 'vlak', None),      # zijwand winkelwagenhok: stalen frame met glas
    'zebra':      ((256, 640, 512, 768), 'tegel', (6.0, 2.8)),   # gearceerd voetpad: witte banen van 0,5 m op asfalt
}
KLEUR_VAK = (640, 512, 1024, 576)        # effen kleuren in vakjes van 32 px, 12 per rij
KLEUREN = {
    'wit': (232, 232, 226), 'rood': (226, 0, 26), 'blauw': (0, 70, 152), 'donker': (38, 40, 44), 'staal': (150, 154, 158),
    'glasdak': (176, 206, 218), 'mast': (110, 114, 118), 'led': (250, 248, 236), 'antraciet': (84, 87, 92), 'binnen': (20, 22, 26),
    'binnenwand': (214, 212, 204), 'vloer': (178, 174, 166), 'plafond': (226, 226, 222),   # binnen neutraal (interieur volgt later)
}
RAND = 2
GLAS_PX = (256, 128)                     # eigen kleine textuur met alfa (glas.png): links een schuifdeurvleugel (kader + glas), rechts helder glas.
GLAS_DEUR = (0.0, 0.5); GLAS_HELDER = (0.5, 1.0)   # u-bereik van de twee vakken in glas.png

def kleur_px(naam):
    i = list(KLEUREN).index(naam); x0, y0, _, _ = KLEUR_VAK
    return (x0 + 32 * (i % 12), y0 + 32 * (i // 12), x0 + 32 * (i % 12) + 32, y0 + 32 * (i // 12) + 32)

def uv_px(px, py):
    return (px / ATLAS, 1 - py / ATLAS_H)
