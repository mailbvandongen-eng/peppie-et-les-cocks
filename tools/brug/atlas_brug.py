# Indeling van de atlas van de brug (1024 x 512; telefoon: 512 x 256). Eén plek voor beschildering.py (tekent) en
# brug.py (zet de uv's). Zelfde soorten als tools/dam/atlas.py (tegel, band, vlak, kleur). Pixels (x0, y0, x1, y1), y van boven.
# De balustrade (doorkijkboogjes) heeft een eigen kleine textuur met alfa (balustrade.png, 256 x 128): dan blijft deze atlas zonder alfa
# (de helft van het geheugen; tools/ktx2/omzetten.mjs houdt alfa alleen waar het materiaal het gebruikt).
ATLAS = 1024; ATLAS_H = 512                # 1024 x 512 (telefoon 512 x 256): meer is niet nodig
REGIO = {
    'beton':       ((0, 0, 384, 384), 'tegel', 6.0),          # bogen, randliggers, balustradepalen: licht jaren-30-beton
    'beton-onder': ((384, 0, 768, 192), 'band', (-1.0, 13.0, 10.0)),   # poten, kolommen, landhoofden: v volgt de hoogte (nat aan de voet)
    'trottoir':    ((384, 192, 576, 384), 'tegel', 3.0),
    'onderkant':   ((576, 192, 768, 384), 'tegel', 6.0),      # onderkant van het dek (donkerder, vochtvlekken)
    'weg':         ((0, 384, 512, 512), 'tegel', (26.0, 6.5)), # asfalt met middenstreep (3 m streep, 10 m tussenruimte) en kantstrepen
    'asfalt':      ((512, 384, 640, 512), 'tegel', 6.0),       # asfalt zonder strepen
}
KLEUR_VAK = (768, 0, 1024, 64)           # effen kleuren in vakjes van 32 px, 8 per rij
KLEUREN = {
    'staal': (150, 168, 178),        # hangstangen, lichtgrijsblauw geverfd (FOTO Commons 1, 2)
    'paal': (150, 154, 156), 'kap': (196, 198, 196), 'licht': (250, 246, 226), 'donker': (36, 38, 40),
    'beton-licht': (184, 181, 172), 'beton-donker': (120, 118, 110), 'voeg': (70, 70, 66),
}
RAND = 2
BALUSTRADE_PX = (256, 128)               # eigen textuur: één vak (BALUSTRADE_VAK breed) tussen plint en leuning

def kleur_px(naam):
    i = list(KLEUREN).index(naam); x0, y0, _, _ = KLEUR_VAK
    return (x0 + 32 * (i % 8), y0 + 32 * (i // 8), x0 + 32 * (i % 8) + 32, y0 + 32 * (i // 8) + 32)

def uv_px(px, py):
    return (px / ATLAS, 1 - py / ATLAS_H)
