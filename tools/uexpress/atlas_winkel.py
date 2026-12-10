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
    # ronde 6: tankstation en wasplaats (knoop 'tankstation'), in de vrijgekomen vakken
    'station-band': ((0, 960, 512, 1024), 'vlak', None),     # luifelband kopse kant: 'La station' · U-logo · '24/24' (FOTO Street View)
    'station-zij':  ((768, 960, 1024, 1024), 'vlak', None),  # luifelband lange kant (zelfde band, U-logo in het midden)
    'totem':        ((768, 0, 896, 256), 'vlak', None),      # prijszuil 1,3 × 3,85 m: U-logo, vier brandstoffen met LED-prijzen (FOTO)
    'pomp':         ((896, 0, 960, 128), 'vlak', None),      # pomp voorkant (scherm, slangen, pistolen) 0,9 × 1,85 m
    'pomp-zij':     ((960, 0, 1024, 128), 'vlak', None),     # pomp zijkant 0,5 × 1,85 m
    'automaat':     ((896, 128, 960, 256), 'vlak', None),    # betaalautomaat 24/24 (FOTO: witte zuil), 0,7 × 1,85 m
    'jet':          ((960, 128, 1024, 256), 'vlak', None),   # bedieningskast hogedrukbaan 0,7 × 1,3 m
    'was-band':     ((512, 256, 1024, 320), 'vlak', None),   # band boven de wasplaats 'LAVAGE' (GESCHAT: kleur en tekst)
    'borstel':      ((512, 320, 640, 384), 'vlak', None),    # borstels van het portaal (blauw/rood/wit, verticale vezels)
    # ronde 6b: winkelwagenhok. FOTO Street View: blauwe kunststof manden (geen draadmanden), dus geen alfa nodig
    'kar-zij':      ((640, 320, 768, 384), 'vlak', None),    # zijkant mand: blauw kunststof met sleuven, U-blauwe rand (0,8 × 0,45 m)
    'kar-kop':      ((768, 320, 832, 384), 'vlak', None),    # kopse kant / bodem mand (0,5 × 0,45 m)
    'kar-rij':      ((832, 320, 1024, 384), 'vlak', None),
    'hok-bord':     ((768, 704, 1024, 768), 'vlak', None),   # bord 'BIENVENUE' aan de voorkant van het winkelwagenhok (FOTO) 3,5 × 0,35 m   # telefoon: zijkant van een hele rij in elkaar geschoven karren
}
# ---- interieur (ronde 4): eigen atlas binnen.png (1024 x 1024; telefoon 512), alleen voor de knoop 'binnen-vast' (eigen mesh: dus geen extra
# tekenopdracht). De buitenatlas mag niet groter dan 1024 (optimaliseer.mjs schaalt alles terug), en er is geen plek voor het interieur zonder
# de gevel waziger te maken. Producten zijn beschilderde stroken per stellingvak (144 px/m), geen losse vormen.
REGIO_B = {
    # ronde 5: echte stellingen. Productstroken (links, 512 × 64 per rij, 2 rijen per familie): een rij facings van 2,67 m met alfa boven de
    # producten (silhouet van flessen, zakken, dozen); een productblok neemt er een stuk uit met een eigen u-verschuiving.
    **{f'p-{f}-{r}': ((0, 128 * i + 64 * r, 512, 128 * i + 64 * r + 64), 'vlak', None) for i, f in enumerate(('zak', 'fles', 'doos', 'blik', 'flacon', 'zuivel', 'wijn', 'sterk')) for r in (0, 1)},
    'plank':       ((512, 0, 576, 64), 'vlak', None),              # bovenkant legbord (licht voor, donkerder achter)
    'rail':        ((576, 0, 704, 32), 'vlak', None),              # witte prijsrail met elektronische etiketten (1,33 m)
    'staander':    ((576, 32, 640, 64), 'vlak', None),             # staander / schopplint antraciet
    'p-top':       ((704, 0, 768, 64), 'vlak', None),              # bovenkant van een rij producten (donker, gemengd)
    'koel-kap':    ((768, 0, 1024, 64), 'vlak', None),             # kap van het koelmeubel met merkstrook (2,5 × 0,3 m)
    'achterwand':  ((512, 64, 640, 320), 'vlak', None),            # achterwand van een vak (1,33 × 2,0 m) met schaduw onder elk legbord
    'koel-achter': ((640, 64, 768, 320), 'vlak', None),            # verlichte achterwand van het koelmeubel
    'hout-u':      ((768, 64, 864, 352), 'vlak', None),            # houten zijpaneel met U-logo en 'CASTELMORON SUR LOT' (binnenfoto)
    'zelfscan':    ((864, 64, 928, 192), 'vlak', None),            # zelfscan-zuil 0,6 × 1,2 m
    'diepvries':   ((928, 64, 1024, 256), 'vlak', None),           # inhoud diepvrieskist van boven
    'kop-header':  ((512, 352, 768, 416), 'vlak', None),           # kopbord boven een kopstelling ('PROMO')
    'kassa':       ((768, 352, 1024, 416), 'vlak', None),          # zijkant kassameubel 3,6 × 0,9 m
    'groente':     ((512, 416, 768, 544), 'vlak', None),           # bergen fruit en groente (8 kisten naast elkaar)
    'brood':       ((768, 416, 960, 544), 'vlak', None),           # broodrek 4 × 2 m
    'vien':        ((512, 544, 704, 672), 'vlak', None),           # viennoiserie-vitrine 2 × 1,3 m
    'slager-waar': ((704, 544, 960, 608), 'vlak', None),           # schalen vlees/charcuterie/traiteur van boven (achter het glas)
    'slager-voor': ((704, 608, 960, 672), 'vlak', None),           # onderpaneel toonbank
    'vis-waar':    ((960, 544, 1024, 608), 'vlak', None),          # vis op ijs van boven
    'vis-voor':    ((960, 608, 1024, 672), 'vlak', None),          # onderpaneel vistoonbank
    'kop-kist':    ((896, 928, 1024, 992), 'vlak', None),          # 5 houten kistjes met 3 flessen (bovenop de kopstelling, binnenfoto)
}
KLEUR_VAK_B = (512, 928, 896, 992)       # dezelfde effen kleuren als buiten, op hun plek in binnen.png
# rayonborden (8 × 64 × 128) en wandborden (6 × 256 × 40)
BORDEN = ['Chips|Biscuit apéritif|Noix de cajou|Cacahuètes|Pistaches', 'Eaux|Sodas|Sirops|Jus de fruits', 'Café|Thé|Biscuits|Céréales',
          'Conserves|Pâtes|Riz|Sauces', 'Hygiène|Beauté|Entretien', 'Confiserie|Chocolat|Épicerie sucrée', 'Vins|Bières|Spiritueux', 'Surgelés|Glaces']
for _i in range(len(BORDEN)): REGIO_B[f'bord-{_i}'] = ((768 + 64 * (_i % 4), 672 + 128 * (_i // 4), 832 + 64 * (_i % 4), 800 + 128 * (_i // 4)), 'vlak', None)
WANDBORDEN = {'muur-slager': 'BOUCHERIE · CHARCUTERIE · TRAITEUR', 'muur-vis': 'POISSONNERIE', 'muur-brood': 'BOULANGERIE · VIENNOISERIE',
              'muur-koel': 'CRÈMERIE · FROMAGES · FRAIS', 'muur-groente': 'FRUITS & LÉGUMES', 'muur-drank': 'BOISSONS · CAVE'}
for _i, _n in enumerate(WANDBORDEN): REGIO_B[_n] = ((512, 672 + 40 * _i, 768, 712 + 40 * _i), 'vlak', None)

KLEUR_VAK = (640, 512, 1024, 576)        # effen kleuren in vakjes van 32 px, 12 per rij
KLEUREN = {
    'wit': (232, 232, 226), 'rood': (226, 0, 26), 'blauw': (0, 70, 152), 'donker': (38, 40, 44), 'staal': (150, 154, 158),
    'glasdak': (176, 206, 218), 'mast': (110, 114, 118), 'led': (250, 248, 236), 'antraciet': (84, 87, 92), 'binnen': (20, 22, 26),
    'binnenwand': (46, 54, 72), 'vloer': (214, 206, 188), 'plafond': (198, 201, 204),   # binnen (binnenfoto): donkerblauwe/antraciet wanden,
    # lichte crème tegelvloer, lichtgrijs dak van geprofileerde plaat
    'luifel': (40, 46, 60), 'hokdak': (44, 124, 196), 'kozijn': (56, 60, 66), 'hek': (196, 200, 204),
    'hout': (170, 128, 88), 'schaptop': (52, 54, 58), 'koelwit': (232, 234, 236), 'band': (28, 28, 30),
    'gras': (88, 116, 60), 'stationband': (74, 66, 62), 'karvloer': (70, 160, 150), 'hokrand': (60, 160, 215),     # ronde 6: grasbermen tankstation, donkerbruingrijze luifelband (FOTO)
}
RAND = 2
GLAS_PX = (256, 256)                     # eigen kleine textuur met alfa (glas.png): boven links een schuifdeurvleugel (kader + glas), boven rechts helder
                                         # glas; onder het dakhekwerk (één paalafstand van 3 m over de hele breedte, herhaalt in u).
GLAS_DEUR = (0.0, 0.5); GLAS_HELDER = (0.5, 1.0)   # u-bereik van de twee vakken in glas.png (v 0,5..1)
GLAS_V = (0.51, 0.99); HEK_V = (0.01, 0.49)          # v-bereik: glas boven, hekwerk onder

def kleur_px(naam, vak=None):
    i = list(KLEUREN).index(naam); x0, y0, _, _ = vak or KLEUR_VAK
    if i >= 24 and vak is None: x0, y0, i = 640, 704, i - 24         # ronde 6: derde rij in het vrije vak (640, 704)-(1024, 768)
    return (x0 + 32 * (i % 12), y0 + 32 * (i // 12), x0 + 32 * (i % 12) + 32, y0 + 32 * (i // 12) + 32)

def uv_px(px, py):
    return (px / ATLAS, 1 - py / ATLAS_H)

def kleur_px_b(naam): return kleur_px(naam, KLEUR_VAK_B)
