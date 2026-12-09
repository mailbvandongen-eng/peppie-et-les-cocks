# Indeling van de atlas van de U Express (1024 x 1024; telefoon 512 x 512). Eén plek voor beschildering.py (tekent) en winkel.py (zet de uv's).
# Zelfde soorten als tools/dam/atlas.py: tegel (maat = meter per vakbreedte, of (breed, hoog)), band, vlak (hele vak op het hele vlak),
# kleur (effen vakje). Pixels (x0, y0, x1, y1), y van boven.
ATLAS = 1024; ATLAS_H = 1024
REGIO = {
    'dak':        ((0, 0, 256, 224), 'vlak', None),          # dakbedekking: de IGN-luchtfoto van het dak zelf (DAK_ORTHO in maten.py; 49 × 40,5 m
                                                             # bij 0,21 m/px = 233 × 193 px: 256 × 224 is de volle resolutie)
    'tegelvloer': ((256, 0, 384, 128), 'tegel', (4.8, 4.8)), # verkoopvloer: lichte crème tegels 60 × 60 (binnenfoto)
    'dakplaat':   ((384, 0, 512, 64), 'tegel', (6.0, 3.0)),  # onderkant dak boven de verkoop: lichtgrijs geprofileerd met gordingen (binnenfoto)
    'bardage':    ((512, 0, 768, 256), 'tegel', (6.0, 6.0)),  # antraciet gevelbekleding met staande ribbels (ambientCG CorrugatedSteel005)
    'koelgroep':  ((512, 384, 768, 512), 'vlak', None),      # witte omheining met lamellen
    'laaddeur':   ((768, 384, 1024, 512), 'vlak', None),     # laadkant: sectionaaldeur met stootbuffers
    'acrotere':   ((0, 448, 512, 512), 'tegel', (12.0, 0.8)),# dakrand: aluminium afdekkap, iets lichter dan de gevel
    'asfalt':     ((0, 512, 256, 768), 'tegel', 8.0),        # ambientCG Asphalt012
    'beton':      ((256, 512, 384, 640), 'tegel', 4.0),      # looppad, stoeprand (ambientCG Concrete034, zelfde als dam en brug)
    'gras':       ((384, 512, 512, 640), 'tegel', 4.0),      # middenberm (ambientCG Grass001)
    'wagenhok':   ((512, 512, 640, 640), 'vlak', None),      # zijwand winkelwagenhok: stalen frame met glas
    'zebra':      ((256, 640, 512, 768), 'tegel', (6.0, 2.8)),   # gearceerd voetpad: witte banen van 0,5 m op asfalt
    # ronde 4 (voorgevel naar de foto's)
    'gevel-oost': ((0, 768, 512, 960), 'vlak', None),        # noordgevel X -15,55..0,71 (16,26 × 6,17 m): lamellen, logo, raam, dienstdeur, plaatvlak
    'lamellen':   ((512, 768, 768, 1024), 'tegel', (4.0, 4.0)),  # horizontale lamellen brons/bruin, steek 10 cm
    'laverie':    ((768, 768, 1024, 960), 'vlak', None),     # voorkant laverie-unit 3,6 × 2,5 m
    'kluis':      ((640, 576, 896, 704), 'vlak', None),      # witte pakketkluis 4,7 × 2,2 m
    'paneel':     ((896, 576, 1024, 704), 'tegel', (2.0, 2.0)),  # antraciet plaatvlak met naden
    'deur-reserve': ((512, 640, 640, 768), 'vlak', None),    # klapdeuren met patrijspoorten in de tussenwand (1,6 × 2,2 m)
}
# ---- interieur (ronde 4): eigen atlas binnen.png (1024 x 1024; telefoon 512), alleen voor de knoop 'binnen-vast' (eigen mesh: dus geen extra
# tekenopdracht). De buitenatlas mag niet groter dan 1024 (optimaliseer.mjs schaalt alles terug), en er is geen plek voor het interieur zonder
# de gevel waziger te maken. Producten zijn beschilderde stroken per stellingvak (144 px/m), geen losse vormen.
REGIO_B = {
    'schap-snack': ((0, 0, 192, 288), 'tegel', (1.33, 2.0)),       # gondelvak chips en apéro (zakken)
    'schap-drank': ((192, 0, 384, 288), 'tegel', (1.33, 2.0)),     # frisdrank, water, siroop (flessen)
    'schap-kruid': ((384, 0, 576, 288), 'tegel', (1.33, 2.0)),     # kruidenier (dozen, blikken, pakken)
    'schap-huis':  ((576, 0, 768, 288), 'tegel', (1.33, 2.0)),     # huishouden en verzorging (flacons, rollen)
    'koel':        ((768, 0, 960, 288), 'tegel', (1.4, 2.1)),      # open koelmeubel (zuivel, kaas, vleeswaren)
    'zelfscan':    ((960, 0, 1024, 128), 'vlak', None),            # zelfscan-zuil 0,6 × 1,2 m
    'wijn':        ((0, 288, 192, 576), 'tegel', (1.33, 2.0)),     # wandstelling wijn en bier
    'kop-sterk':   ((192, 288, 336, 576), 'vlak', None),           # kopstelling lokale sterkedrank met houten kistjes (binnenfoto)
    'kop-a':       ((336, 288, 480, 576), 'vlak', None),           # kopstelling actie (dozen, prijskaart)
    'hout-u':      ((480, 288, 576, 576), 'vlak', None),           # houten zijpaneel met U-logo en 'CASTELMORON SUR LOT' (binnenfoto)
    'diepvries':   ((576, 288, 704, 544), 'vlak', None),           # bovenkant diepvrieskist 2 × 4,5 m (glazen schuifdeksels)
    'slager':      ((0, 576, 512, 640), 'vlak', None),             # voorkant toonbank slagerij/charcuterie/traiteur 11 × 1,25 m
    'kassa':       ((512, 576, 768, 640), 'vlak', None),           # zijkant kassameubel 3,6 × 0,9 m
    'vis':         ((768, 576, 896, 640), 'vlak', None),           # voorkant vistoonbank 3 × 1,25 m
    'groente-wand': ((0, 640, 256, 704), 'tegel', (3.5, 1.5)),     # groente- en fruitrek (schuine kratten)
    'brood':       ((640, 640, 832, 768), 'vlak', None),           # broodrek 4 × 2 m
    'vien':        ((832, 640, 1024, 768), 'vlak', None),          # viennoiserie-vitrine 2 × 1,3 m
    'groente':     ((0, 704, 256, 832), 'tegel', (2.4, 1.2)),      # bovenkant groente-eiland (kratten)
}
KLEUR_VAK_B = (256, 640, 640, 704)       # dezelfde effen kleuren als buiten, op hun plek in binnen.png
# rayonborden (8 × 64 × 128) en wandborden (6 × 256 × 40)
BORDEN = ['Chips|Biscuit apéritif|Noix de cajou|Cacahuètes|Pistaches', 'Eaux|Sodas|Sirops|Jus de fruits', 'Café|Thé|Biscuits|Céréales',
          'Conserves|Pâtes|Riz|Sauces', 'Hygiène|Beauté|Entretien', 'Confiserie|Chocolat|Épicerie sucrée', 'Vins|Bières|Spiritueux', 'Surgelés|Glaces']
for _i in range(len(BORDEN)): REGIO_B[f'bord-{_i}'] = ((704 + 64 * (_i % 5), 288 + 128 * (_i // 5), 768 + 64 * (_i % 5), 416 + 128 * (_i // 5)), 'vlak', None)
WANDBORDEN = {'muur-slager': 'BOUCHERIE · CHARCUTERIE · TRAITEUR', 'muur-vis': 'POISSONNERIE', 'muur-brood': 'BOULANGERIE · VIENNOISERIE',
              'muur-koel': 'CRÈMERIE · FROMAGES · FRAIS', 'muur-groente': 'FRUITS & LÉGUMES', 'muur-drank': 'BOISSONS · CAVE'}
for _i, _n in enumerate(WANDBORDEN): REGIO_B[_n] = ((256, 704 + 40 * _i, 512, 744 + 40 * _i), 'vlak', None)

KLEUR_VAK = (640, 512, 1024, 576)        # effen kleuren in vakjes van 32 px, 12 per rij
KLEUREN = {
    'wit': (232, 232, 226), 'rood': (226, 0, 26), 'blauw': (0, 70, 152), 'donker': (38, 40, 44), 'staal': (150, 154, 158),
    'glasdak': (176, 206, 218), 'mast': (110, 114, 118), 'led': (250, 248, 236), 'antraciet': (84, 87, 92), 'binnen': (20, 22, 26),
    'binnenwand': (46, 54, 72), 'vloer': (214, 206, 188), 'plafond': (198, 201, 204),   # binnen (binnenfoto): donkerblauwe/antraciet wanden,
    # lichte crème tegelvloer, lichtgrijs dak van geprofileerde plaat
    'luifel': (40, 46, 60), 'hokdak': (44, 124, 196), 'kozijn': (56, 60, 66), 'hek': (196, 200, 204),
    'hout': (170, 128, 88), 'schaptop': (52, 54, 58), 'koelwit': (232, 234, 236), 'band': (28, 28, 30),
}
RAND = 2
GLAS_PX = (256, 256)                     # eigen kleine textuur met alfa (glas.png): boven links een schuifdeurvleugel (kader + glas), boven rechts helder
                                         # glas; onder het dakhekwerk (één paalafstand van 3 m over de hele breedte, herhaalt in u).
GLAS_DEUR = (0.0, 0.5); GLAS_HELDER = (0.5, 1.0)   # u-bereik van de twee vakken in glas.png (v 0,5..1)
GLAS_V = (0.51, 0.99); HEK_V = (0.01, 0.49)          # v-bereik: glas boven, hekwerk onder

def kleur_px(naam, vak=None):
    i = list(KLEUREN).index(naam); x0, y0, _, _ = vak or KLEUR_VAK
    return (x0 + 32 * (i % 12), y0 + 32 * (i // 12), x0 + 32 * (i % 12) + 32, y0 + 32 * (i // 12) + 32)

def uv_px(px, py):
    return (px / ATLAS, 1 - py / ATLAS_H)

def kleur_px_b(naam): return kleur_px(naam, KLEUR_VAK_B)
