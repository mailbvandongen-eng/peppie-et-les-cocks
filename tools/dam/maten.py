# Maatschets van de Barrage du Temple (Le Temple-sur-Lot / Castelmoron-sur-Lot), ronde 1: opmeten.
# Alle maten in meter. Bron per maat in het commentaar, met onzekerheid (±):
#   LiDAR  = IGN LiDAR HD-puntenwolk, dalle 0500_6370, vlucht 10-08-2021 (Etalab 2.0), gelezen met haal_lidar.py;
#            ± 0,15 m in hoogte, ± 0,3 m voor randen (puntafstand ± 0,4 m). Wanden zijn dun bemonsterd (van bovenaf gevlogen).
#   ORTHO  = IGN BD ORTHO zoom 19 (0,213 m/px), haal_ortho.py; ± 0,5 m, hoge dingen hellen over (geen ware ortho).
#   FOTO   = naslagfoto's in E:\games\reserve\dam-temple\fotos (verhoudingen t.o.v. LiDAR-maten); ± 10–20 %.
#   ALTI   = IGN RGE ALTI via de altimetrie-API.  GESCHAT = niet te meten, redelijke aanname.
# Uitleg, tekeningen en wat zeker/geschat is: maatschets.md.
import math

# ---------------------------------------------------------------- assenstelsel van het model
# Oorsprong: midden van de middelste (3e) toren/pijler, op de stuwas (= hartlijn van torens en schuiven), op y = 0 = STUWPEIL.
# Waarom de waterlijn en niet de kruin: het meer in het spel is een vlak; met y = 0 op het stuwpeil sluit het
# bovenwater vanzelf aan op het model (net als bij een boot: waterlijn op y = 0). Kruin = y + 4,75.
# Model-assen:  +X langs de stuwas naar het oosten (centrale −X, sluis +X)   (in de scripts heet dit u)
#               +Y omhoog                                                   (h_NGF − Y0_NGF)
#               +Z loodrecht op de as, BOVENSTROOMS (naar het meer, zuidkant) (in de scripts heet dit v)
# De rivier stroomt dus van +Z naar −Z. Benedenstrooms = −Z.
Y0_NGF = 39.20                 # stuwpeil op 10-08-2021 in m IGN69: LiDAR-waterpunten vlak voor de stuw 39,17–39,25;
                               # ALTI 39,0–39,3 (60–300 m bovenstrooms). ± 0,2. (plan.md zei ± 40: dat is te hoog)
AS_DRAAIING_SPEL = 21.2        # graden: de stuwas (+X) ligt 21,2° van spel-oost naar het noorden gedraaid. LiDAR, fit door
                               # de 4 torendaken, ± 0,2°. In three.js: model.rotation.y = +0.3700 rad (+X → (cos, 0, −sin)).
AS_KOERS_NOORD = 90 - AS_DRAAIING_SPEL   # 68,8°: koers van de stuwas (west → oost) t.o.v. het ware noorden;
                               # bovenstrooms (+Z) wijst naar 158,8° (ZZO), benedenstrooms naar 338,8° (NNW).
_a = math.radians(AS_DRAAIING_SPEL)
# oorsprong in spelcoördinaten (x oost, z zuid; tools/bouw.py: LAT0, LON0 = 44.3835, 0.5085, OX, OY = 160, −176)
OORSPRONG_SPEL = (-972.68 - 0.65 * math.cos(_a) + 0.1 * math.sin(_a), -1136.39 + 0.65 * math.sin(_a) + 0.1 * math.cos(_a))
# = (−973.25, −1136.06); in graden 44.392153 N, 0.498278 O. LiDAR ± 0,3 m.
OORSPRONG_LONLAT = (0.498278, 44.392153)

def naar_spel(X, Z):
    """Model (X, Z) → spel (x, z)."""
    return (OORSPRONG_SPEL[0] + X * math.cos(_a) + Z * math.sin(_a), OORSPRONG_SPEL[1] - X * math.sin(_a) + Z * math.cos(_a))
def y(h_ngf): return h_ngf - Y0_NGF   # NGF-hoogte → model-y

# ---------------------------------------------------------------- peilen (m IGN69)
STUWPEIL = 39.20               # zie Y0_NGF. Normaal stuwpeil (RN) van EDF niet gevonden; ronde 2 mag 39,2 aanhouden.
BENEDENPEIL = 30.6             # LiDAR 30,1–30,4 in de vakken, 31,6 bij de uitlaat van de centrale; ALTI 30,9–31,0. ± 0,5
VERVAL = STUWPEIL - BENEDENPEIL   # 8,6 m
KRUIN = 43.95                  # bovenkant dienstbrug/pijlers = kruin van de stuw. LiDAR ± 0,05
FUNDERING_GESCHAT = 28.9       # KRUIN − 15,09 (CFBR-hoogte = hoogte boven het laagste funderingsniveau/rivierbed). GESCHAT ± 1
# CFBR 15,09 m = kruin (43,95) − rivierbodem/fundering (± 28,9); Mérimée 10 m ≈ het verval (8,6 m) of de schuifhoogte (± 10 m).
# Beide kloppen dus, maar meten iets anders; voor het model telt KRUIN en de peilen.

# ---------------------------------------------------------------- stuw: as, vakken, pijlers
STEEK = 24.9                   # hart-op-hart afstand van de pijlers/torens. LiDAR 24,81–25,04, ± 0,1
TOREN_X = (-50.2, -24.9, 0.0, 24.9, 49.8)   # 5 torens (niet 4!): de westelijkste staat tegen de centrale aan en valt op
                               # de meeste foto's weg. LiDAR (midden cabine) ± 0,2
PIJLER_BREEDTE = 4.95          # langs de as, = breedte torenschacht. LiDAR 4,9–5,1, ± 0,2
VAK_BREEDTE = STEEK - PIJLER_BREEDTE   # 19,95 ≈ 20 m vrije doorstroombreedte per vak, 4 vakken. ± 0,3
VAK_X = (-37.55, -12.45, 12.45, 37.35)      # midden van de 4 vakken
STUW_LENGTE = TOREN_X[-1] - TOREN_X[0] + PIJLER_BREEDTE   # 104,95 ≈ 105 m (klopt met CFBR 105 m)
PIJLER_BOVEN_Z = (6.5, 10.5)   # bovenstroomse pijlerkop (onder de brug uit) tot Z = +10,5; bovenkant 41,2; LiDAR ± 0,5.
PIJLER_BOVEN_TOP = 41.2        #   vorm: afgeronde kop, 4,95 breed → ± 1,5 aan de punt (FOTO cargo; GESCHAT)
PIJLER_NEUS_Z = -18.8          # benedenstroomse puntige pijlerkop (middelste 3 pijlers) tot Z = −18,8. LiDAR ± 0,3
PIJLER_NEUS_TOP = ((-5.1, 37.3), (-8.0, 36.3), (-11.0, 35.1), (-14.0, 34.0), (-17.0, 32.7), (-18.8, 31.9))
                               # bovenkant van de neus (Z, h): schuin aflopend 1 : 2,6; LiDAR ± 0,15
PIJLER_NEUS_BREEDTE = ((-6.0, 4.9), (-11.0, 4.1), (-14.0, 3.4), (-17.0, 2.5), (-18.8, 1.7))
                               # breedte (langs X) van de neus naar de punt: wigvormig, punt ± 1,5 breed (afgeknot). LiDAR ± 0,3
WESTPIJLER_Z = -45.6           # pijler 1 (tegen de centrale) loopt als scheidingsmuur door tot Z = −45,6 (4,8 breed),
WESTPIJLER_TOP = ((-16.0, 40.7), (-24.0, 40.7), (-30.0, 38.3), (-40.0, 34.1), (-45.6, 31.1))  # bovenkant (Z, h). LiDAR
OOSTMUUR_Z = -29.3             # oostpijler (toren 5) met geleidemuur naar de oever tot Z = −29,3, bovenkant 37,9. LiDAR ± 0,5

# ---------------------------------------------------------------- torens (alle 5 gelijk, LiDAR van 4 torens over elkaar)
TOREN_SCHACHT = (4.95, 10.4)   # grondvlak schacht: X × Z, Z van −5,1 tot +5,3. LiDAR ± 0,3
TOREN_SCHACHT_Z = (-5.1, 5.3)
TOREN_ONDERBLOK_TOP = 50.5     # [ronde 4: boven de kruin maar tot Z +1,5, zie TOREN_VOOR_Z] tot hier volle diepte (10,4); daarboven alleen de benedenstroomse helft (Z −5,1…+0,5)
                               # tot onder de cabine. LiDAR (geen punten Z > 0,5 tussen 50 en 52,5) + FOTO, ± 0,5
TOREN_CABINE = (7.8, 8.4)      # cabine X × Z (Z −5,1…+3,3): steekt langs de as 1,4 m uit aan beide kanten, benedenstrooms
TOREN_CABINE_Z = (-5.1, 3.3)   # gelijk met de schacht, bovenstrooms 2,0 m terug. LiDAR ± 0,3
TOREN_CABINE_ONDER = 52.8      # onderkant cabine. LiDAR (punten vanaf 52,9) + FOTO, ± 0,3
TOREN_RAAMBAND = (54.4, 56.4)  # raamband (stalen roedenramen, 2 m hoog) rondom aan de zijkanten (W/O) en bovenstrooms.
                               # FOTO cargo (32 px/m op de voorste toren), ± 0,3
TOREN_DAK = 57.9               # dakvlak; dakrand/opbouw 58,1. LiDAR ± 0,05.  Hoogte boven kruin 13,95, boven stuwpeil 18,7
TOREN_DAKOPBOUW = (3.0, 3.9, 58.15)   # klein opbouwtje (luik/trap) midden op het dak, X × Z, bovenkant. LiDAR ± 0,5
TOREN_HOEK_STRAAL = 1.5        # de benedenstroomse bovenhoek van de schacht is afgerond (zie foto's). LiDAR/FOTO ± 0,5
TOREN_SPONNING = (0.8, 0.5, 50.0)   # verticale sleuf voor de schuif in beide zijwanden op Z ≈ 0: breed, diep, tot h.
                               # FOTO cargo (donkere sleuf), GESCHAT ± 30 %

# ---------------------------------------------------------------- schuiven (hefschuiven, recht op en neer)
SCHUIF_Z = (-2.2, 0.8)         # bovenkant: gebogen overstortlip van Z +0,8 (h 39,02) naar Z −2,2 (h 38,2). LiDAR ± 0,2
SCHUIF_TOP = 39.02             # bovenkant op 10-08-2021 = 0,2 m ONDER het stuwpeil: er stroomt een dun laagje over
                               # (ook zo op foto zonderzorg-45). LiDAR ± 0,05. Gesloten maximum GESCHAT 39,5–40.
SCHUIF_HOOGTE_GESCHAT = 10.0   # van drempel (± 29) tot bovenkant. GESCHAT ± 1 (binnenwerk, onder water)
SCHUIF_BREEDTE = VAK_BREEDTE   # 19,95 tussen de pijlers (+ 2 × 0,5 in de sponningen)

# ---------------------------------------------------------------- dienstbrug, rails, portaalkraan
BRUG_Z = (1.5, 6.5)            # bovenstrooms van de schuiven, over de hele lengte van de stuw. LiDAR ± 0,2
BRUG_BALK_Z = ((1.5, 2.5), (4.0, 5.0))   # twee langsliggers met de kraanrails erop, bovenkant 43,9; ertussen open. LiDAR
BRUG_TOP = 43.9                # bovenkant liggers/rails. LiDAR ± 0,05
BRUG_LOOPPAD = ((5.0, 6.5), 42.85)       # lager looppad aan de meerkant, met leuning (1,1 m) erlangs. LiDAR ± 0,1
BRUG_ONDER = 42.4              # onderkant brugligger. FOTO cargo (ligger ± 1,4 m hoog), ± 0,3
KRAAN = (7.3, 5.0, 6.0)        # portaalkraan X × Z × hoogte boven de rails (top 49,9); stond op 10-08-2021 boven vak 3
KRAAN_X = (2.9, 10.2)          # (X 2,9…10,2, Z 1,9…6,9). LiDAR ± 0,3; vorm (portaal + lichtgroene cabine + gele arm): FOTO cargo
KRAAN_Z = (1.9, 6.9)

# ---------------------------------------------------------------- centrale (westoever, X < −52)
HAL_X = (-110.0, -55.5)        # machinehal 54,5 lang. LiDAR ± 0,3
HAL_Z = (-15.0, 2.6)           # 17,6 breed. LiDAR ± 0,3
HAL_DAK = 57.85                # plat dak, dakrand 58,0–58,1. LiDAR ± 0,05. Hoogte boven het benedenstroomse dek 17,25
HAL_DAKDELEN_X = (-91.8, -73.7)  # dak in drie gelijke delen van ± 18,2 (naden met lage opstand). ORTHO ± 0,5
HAL_TUSSENSTUK = ((-55.5, -52.5), 57.3)  # lager verbindingsstuk tussen hal en toren 1. LiDAR ± 0,5
HAL_RAMEN_BOVENSTR = 22        # ronde 2 nageteld (sudouest-2025 en ladepeche-crues): 22 hoge verticale raamstroken in 11 PAREN,
HAL_PAREN = (4, 4, 3)          # per dakdeel van west naar oost (4 + 4 + 3); het oostelijke dakdeel heeft een dichte strook aan de oostkant.
HAL_RAAMSTROOK = (1.0, 11.3, 4.3)  # strook breed × hoog, h.o.h. van de paren; tussen de twee stroken van een paar een smalle penant (0,6),
HAL_RAAMSTROOK_ONDER = 42.4    # tussen de paren een brede lisene. Onderkant ± 1,25 boven het inlaatdek. FOTO ladepeche-crues (34 px/m), ± 15 %
HAL_PENANT = 0.6               # smalle penant binnen een paar. FOTO, ± 0,2
HAL_LIGGEND_BOVEN = (3.2, 2.0, 54.6)   # rij liggende ramen onder de kroonlijst, één boven elk paar (11): breed × hoog, onderkant. FOTO ± 20 %
                               # (ronde 1 zei 15 stroken en 3 liggende ramen per dakdeel: dat was te grof geteld)
HAL_RAMEN_BENEDENSTR = (12, 8) # benedenstroomse gevel: bovenste rij 12 liggende ramen (4 per dakdeel, ± 2,2 × 1,6), middenrij
                               # ± 8 kleinere. FOTO centerblog-a826490b, GESCHAT ± 20 %
HAL_LUIFEL = ((-17.0, -15.0), 46.3)   # doorlopende richel/luifel langs de benedenstroomse gevel. LiDAR ± 0,3
AANBOUW_X = (-111.0, -93.0)    # lagere aanbouw benedenstrooms (2 bouwlagen, kantoor/regelzaal), 18 × 12,5. LiDAR ± 0,5
AANBOUW_Z = (-28.5, -15.0)
AANBOUW_DAK = 49.0             # plat dak. LiDAR ± 0,1
DEK_BENEDEN = 40.6             # betonnen dek boven de uitlaat (afvoer), Z −15 … −30 (rand −29…−33), X −124 … −48. LiDAR ± 0,1
DEK_BENEDEN_Z = (-31.0, -15.0)
SCHAKELSTATION_X = (-93.0, -52.0)  # op het benedenstroomse dek naast de aanbouw: portalen, schakelaars, trafo's;
SCHAKELSTATION_Z = (-29.0, -16.0)  # meeste toestellen 43–45, portalen tot ± 50. LiDAR ± 0,5 (vormen: FOTO centerblog)
SCHAKELSTATION_TOP = 50.0
INLAAT_DEK = 41.15             # inlaatplatform bovenstrooms, X −112,8 … −48,9, Z +2,6 … +13,7; voorkant met rood roestige
INLAAT_Z = (2.6, 13.7)         # damwand/rooster tot het water (FOTO ladepeche-crues). LiDAR ± 0,1
ROOSTERREINIGER = ((-77.2, -71.4), (6.2, 11.1), 49.1)   # vrijstaand portaal op het inlaatdek (X, Z, top). LiDAR ± 0,5
UITLAAT_PEIL = 31.6            # opwellend water achter de turbines (3 groepen, Kaplan). LiDAR ± 0,1
GROEPEN = 3                    # 3 turbinegroepen (1 per dakdeel). FOTO sudouest-2013 (binnen), GESCHAT

# ---------------------------------------------------------------- sluis (oostoever, 1996)
# Eigen as: kolk-as maakt 14,6° met −Z (naar −X gedraaid), dus kolk-as koers 324,2° (NW). Kolkmidden-as: X = 87,16 + 0,26·Z.
SLUIS_HOEK = 14.6              # LiDAR (lege cellen van de kolk), ± 0,5
SLUIS_S0 = (87.16, 0.0)        # punt (X, Z) waar de kolk-as de stuwas snijdt; s = afstand benedenstrooms langs de kolk-as
KOLK_LENGTE = 30.0             # nuttige lengte (s 5,7 … 35,5 binnen de hoofden). LiDAR 29,8, norm Lot-sluizen 30 × 5,10. ± 0,5
KOLK_BREEDTE = 5.1             # LiDAR 4,75–5,25 tussen de wanden, ± 0,3
KOLK_WAND_TOP = 39.7           # kolkwanden en kades, 0,5 boven het stuwpeil. LiDAR ± 0,05
BOVENHOOFD_S = (0.0, 5.7)      # bovenhoofd met loopbrug (top 40,6) en drempel/klapdeur (onder water op 37,2). LiDAR ± 0,5
BENEDENHOOFD_S = (37.0, 41.0)  # benedenhoofd met hefdeur; portaal/aandrijving tot 43,7 (4 m boven de kade). LiDAR ± 0,3
HEFDEUR = (5.5, 10.5)          # breedte × hoogte (drempel ± 29 tot 39,7). GESCHAT ± 1
HEFDEUR_OPEN_ONDERKANT_GESCHAT = 36.5   # boten varen eronderdoor; ± 5 m boven het benedenpeil. NIET GEMETEN (video   [ronde 2; vervangen door HEFDEUR_OPEN_ONDERKANT]
                               # TL0UUP_QrX0 11:15–14:10 nakijken), ± 1,5
BENEDENHOOFD_KADE = ((41.0, 46.5), 39.7)  # platform na het benedenhoofd. LiDAR
SLUIS_VERVAL = 8.6             # = VERVAL (lijst.md zegt 10 m: dat is de kolkdiepte, 39,7 − ± 29,5)
HUISJE = ((90.5, 97.5), (-27.5, -19.0), 39.8, 44.9)   # bedieningshuisje oost van de kolk: X, Z, vloer, nok. Zadeldak,
                               # goot ± 43,5. Grondvlak ORTHO ± 1 (LiDAR-kader is groter door bomen), nok LiDAR; vakwerkmast ernaast (video)
VOORHAVEN_BOVEN = "gebogen kanaal van de kolk (X ± 87, Z 0) naar het zuidoosten, 12–15 breed, X 86–100 op Z +20/+35;"
                               # met meerpalen (foto zonderzorg-56). Valt deels buiten de LiDAR-dalle (Z > +40). ORTHO/LiDAR ± 1
VOORHAVEN_BENEDEN = "kanaal (± 8 breed) van het benedenhoofd naar de rivier, uitmonding bij X ± 70, Z −52"   # ORTHO ± 1
SCHEIDINGSDAM_BOVEN = ((54.0, 84.0), 41.2)   # strook tussen rivier en voorhaven (bovenstrooms), kruin. LiDAR ± 0,1

# ---------------------------------------------------------------- oevers, dijken, drijflijn, wegen
WESTKADE_BOVEN = ((-114.0, -96.0), 41.2)   # bovenstrooms van de centrale: kade, met een damwand loodrecht in het water. LiDAR
WESTTALUD_BENEDEN = ((-112.0, 41.2), (-100.0, 32.5), (-96.0, 32.5), (-92.0, 29.8))
                               # benedenstroomse westoever (dwarsprofiel X, h op Z −45): beklede helling 1 : 1,2 (beton/
                               # metselwerk), voetpad (berm) 4 breed op 32,5–34,8, dan water. LiDAR ± 0,3
OOSTTALUD_BENEDEN = ((74.0, 32.9), (90.0, 39.2), (98.0, 40.0))   # benedenstroomse oostoever op Z −70: stortsteen 1 : 3,4. LiDAR
STORTSTEEN = "oostoever benedenstrooms van de sluisuitmonding (X 60–85, Z −55 … −110): grijze breuksteen (ORTHO)"
DRIJFLIJN = ((-25.7, 7.0), (-50.0, 47.1), (-87.0, 116.0))   # (X, Z): van de bovenstroomse kop van pijler 2 schuin het meer in
                               # naar de westoever; ± 125 m lang, licht gebogen, drijvers ± 0,4 hoog. ORTHO/LiDAR ± 2
MAAIVELD_WEST = 40.5           # parkeerplaats/terrein west van de centrale (X −135 … −112, Z −26 … +12). LiDAR ± 0,1
MAAIVELD_OOST = 39.7           # verhard terrein met lus-weg bij de sluis (X 100 … 135, Z −40 … +40). LiDAR ± 0,1

# ================================================================ ronde 2: bouwmaten (9-12)
# Wat het bouwscript (dam.py) nog nodig had en niet in ronde 1 gemeten is: details van de foto's (FOTO, ± 20 %) of GESCHAT.
# Alles in m; hoogtes in m IGN69 (zoals hierboven), het script rekent met y().
# --- stuw
TOREN_AFSCHUINING = 0.15       # schuine kant op de staande hoeken van pijlers en torens (geen scherpe blokjes). FOTO cargo, GESCHAT
TOREN_KIN = ((0.5, 2.3), 51.4) # smal blok onder de cabine aan de meerkant (Z, onderkant), zo breed als de schacht. FOTO cargo ± 0,5   [ronde 2; vervangen door TOREN_KIN_R4]
TOREN_SPLEETRAAM = (0.35, (46.8, 50.0), 3.4)   # smal hoog raampje in de zijwanden, bovenstrooms van de sponning: breed, (onder, boven), Z.   [ronde 2; vervangen door TOREN_SPLEETRAAM_R4]
                               # FOTO cargo, GESCHAT
TOREN_DAKRAND = (0.2, 0.15)    # dakrand: hoogte boven het dak (58,1 − 57,9, LiDAR) en overstek (GESCHAT)
TOREN_RAAM_INSPRONG = 0.15     # de raamband ligt iets terug in de cabine. FOTO, GESCHAT
TOREN_KOLOM = 0.35             # de hoek van de cabine tussen de ramen is een smalle betonkolom. FOTO cargo
PIJLER_BOVEN_PUNT = 1.5        # breedte aan de punt van de bovenstroomse pijlerkop (zie PIJLER_BOVEN_Z). FOTO cargo, GESCHAT
OOSTMUUR_DIKTE = 2.5           # geleidemuur van pijler 5 naar de oever (OOSTMUUR_Z, top 37,9). GESCHAT (ORTHO: smalle muur)
LANDHOOFD_OOST = ((52.3, 57.0), (-5.1, 10.5))   # betonnen landhoofd oost van pijler 5 (X, Z), tot KRUIN. ORTHO ± 1
RAIL = (0.12, 0.15)            # kraanrail op elke langsligger: breed, hoog. GESCHAT
LEUNING = (1.1, 0.05, 2.0)     # leuning: hoogte, dikte van de buis, afstand tussen de palen. (1,1 m: BRUG_LOOPPAD)
LOOPPAD_DIKTE = 0.3            # dikte van het looppad (bovenkant BRUG_LOOPPAD). GESCHAT
KRAAN_POOT = 0.4               # poten van de portaalkraan (vierkant). FOTO cargo, GESCHAT
KRAAN_BORDES = 48.0            # bovenkant van het portaal (bordes onder de cabine). FOTO cargo (portaal ± 2/3 van de hoogte), ± 0,5   [ronde 2; vervangen door KRAAN_BORDES_R4]
KRAAN_CABINE = (3.4, 3.2)      # lichtgroene cabine op het bordes: X × Z; tot de top van de kraan (KRAAN, 49,9). FOTO cargo   [ronde 2; vervangen door KRAAN_KAST]
KRAAN_ARM = (1.2, 5.5)         # gele arm (mast + giek) aan de westkant: dikte, lengte giek. FOTO cargo, GESCHAT   [ronde 2; vervangen door KRAAN_MAST en KRAAN_GIEK]
SCHUIF_DIKTE = 1.4             # dikte van de schuif (Z −0,6 … +0,8), het bovenste deel buigt als lip naar benedenstrooms. GESCHAT
SCHUIF_IN_SPONNING = 0.4       # de schuif steekt aan beide kanten zover in de sponning van de toren. GESCHAT
SCHUIF_OPEN_ONDERKANT = 40.0   # helemaal open: onderkant net boven het stuwpeil (schuif 10 m, sponning tot 50,0). GESCHAT
SCHUIF_RIBBEN = 4              # staande verstijvingen op de benedenstroomse kant van elke schuif. FOTO zonderzorg-54
WOELBAK = ((-2.2, -22.0), 30.0)   # vloer benedenstrooms (Z van … tot) op FUNDERING_GESCHAT, met een drempel tot 30,0 aan het eind. GESCHAT
# --- centrale
HAL_KROONLIJST = (0.5, 0.6)    # kroonlijst bovenaan de hal: overstek, hoogte. FOTO ladepeche-crues
HAL_LISENE_DIEPTE = 0.25       # lisenen en penanten steken zover uit de bovenstroomse gevel. FOTO, GESCHAT
HAL_OPSTAND = (0.3, 0.4)       # lage opstand op de dakdelennaden en de dakrand: breed, hoog. ORTHO/FOTO
HAL_BENEDEN_RIJEN = ((54.6, 1.6, 2.2), (49.8, 1.1, 1.4))   # benedenstroomse gevel: (onderkant, hoog, breed) van de bovenste en de middenrij. FOTO centerblog
AANBOUW_RAMEN = (7, (43.0, 46.6), (1.3, 1.4))   # aanbouw: ramen per rij, onderkanten van de twee rijen, breed × hoog. FOTO centerblog
REGENPIJP = 0.2                # regenpijpen op de dakdelennaden (beide gevels). FOTO
UITLAAT = (3, 9.0, 6.5)        # uitlaat in de gevel onder het benedenstroomse dek (Z = DEK_BENEDEN_Z[0]): aantal openingen (1 per groep),
                               # breed, hoog boven de fundering. GESCHAT (onder het dek, grotendeels onder water)
INLAAT_DAMWAND_ONDER = 35.0    # roestige damwand voor het inlaatdek tot onder water. FOTO ladepeche-crues
ROOSTERREINIGER_BALK = 1.0     # bovenbalk van het portaal op het inlaatdek. GESCHAT
SCHAKEL_PORTALEN = ((-88.0, -76.0, -64.0), (-27.0, -18.0), 0.5)   # portalen van het schakelstation: X, (Z-poten), dikte; top SCHAKELSTATION_TOP. FOTO centerblog, GESCHAT
SCHAKEL_TRAFO = (((-84.0, -22.5), (-70.0, -22.5), (-58.0, -22.5)), (3.5, 2.6, 3.4))   # trafo's/schakelkasten: midden (X, Z), X × Z × hoog. GESCHAT
VAKWERKMAST = ((-75.0, -33.0), 60.0, (3.0, 0.6))   # vakwerkmast voor de benedenstroomse gevel: (X, Z), top, (voet breed, top breed). FOTO centerblog
# --- sluis
KOLK_WAND_DIKTE = 2.5          # kolkwanden (beton). GESCHAT
KOLK_BODEM = 29.5              # kolkbodem (maatschets: 39,7 − ± 29,5). ± 1
KOLK_EIND = 46.5               # wanden lopen door tot het eind van het platform na het benedenhoofd (BENEDENHOOFD_KADE)
BOVENHOOFD_LOOPBRUG = ((1.5, 3.0), 40.6, 0.5)   # loopbrug over het bovenhoofd: s, bovenkant, dikte. LiDAR (top) + GESCHAT
BOVENDEUR = (37.2, 2.5, 4.6, 0.4)   # klapdeur in het bovenhoofd: scharnier op de drempel (h), hoogte, s, dikte. Dicht = rechtop (top 39,7),
                               # open = plat op de drempel (rotation.x, top naar benedenstrooms). GESCHAT ± 0,5
HEFDEUR_S = 39.0               # hart van de hefdeur in het benedenhoofd (s). LiDAR ± 0,5
HEFDEUR_DIKTE = 0.8            # GESCHAT
BENEDENHOOFD_PORTAAL = (1.2, 43.7, 1.0)   # twee betonpoten per kant + balk erover: dikte poot, top, balkhoogte. LiDAR (top) + GESCHAT
HUISJE_GOOT = 43.5             # goot van het zadeldak (HUISJE: vloer, nok). ± 0,5
HUISJE_MAST = (2.0, 15.0)      # vakwerkmast naast het huisje (video): afstand oost van het huisje, hoogte boven de vloer. GESCHAT
MEERPALEN = ((-14.0, -27.0, -40.0), 4.0, (1.2, 41.5))   # remmingpalen bovenstrooms langs de kolk-as: s, t (opzij), (dikte, top). FOTO zonderzorg-56, GESCHAT
SLUIS_WACHT = (-30.0, 60.0)    # waar een boot wacht: s bovenstrooms (sluis-boven) en benedenstrooms (sluis-beneden), op de kolk-as. GESCHAT
# --- oevers
DIJK_TALUD = 1.5               # helling van de stortsteen (1 : 1,5) waar niet gemeten. GESCHAT
WESTOEVER_BOVEN = ((-112.8, 13.7), (-101.0, 60.0), (-87.0, 116.0))   # damwand/kade-lijn west bovenstrooms (X, Z): inlaatdek → eind drijflijn. ORTHO ± 2
SCHEIDINGSDAM = ((54.0, 2.0), (75.0, 62.0), (84.0, 62.0), (84.0, 5.0))   # landtong tussen meer en voorhaven (X, Z), kruin SCHEIDINGSDAM_BOVEN. ORTHO ± 2
LANDTONG_BENEDEN = ((54.8, -5.1), (56.0, -29.3), (68.0, -48.0), (77.0, -45.0), (77.0, -5.1))   # land tussen rivier en sluis benedenstrooms (X, Z),
                               # op MAAIVELD_OOST, met stortsteen naar de rivier. ORTHO ± 2
OEVER_BEREIK = 130.0           # hoe ver de oevers benedenstrooms en bovenstrooms doorlopen (Z); het spel sluit erop aan. GESCHAT
DRIJVER = (1.5, 0.4, 2.2)      # drijvers van de drijflijn: lengte, middellijn, h.o.h. FOTO cargo/ORTHO
# --- benoemde punten
UITZICHT_X = 12.45             # 'uitzicht': op het looppad boven vak 3 (VAK_X[2]), kijkt naar benedenstrooms over de stuw
TOREN_CABINE_Z_ZIJ = -2.6      # de overstekende zijkanten van de cabine (X ± 3,9) beginnen hier; benedenstrooms daarvan loopt alleen de schacht
                               # (met de afgeronde hoek) door tot het dak. FOTO cargo: ± 2,5 m schacht naast de cabine; het LiDAR-dak (Z −5,1 …)
                               # ligt over schacht én cabine. ± 0,5

# ---------------------------------------------------------------- gedeelde sommen (beschildering.py en dam.py gebruiken dezelfde)
def hal_paren():
    """Westkant (X) van elk paar raamstroken in de bovenstroomse gevel: per dakdeel even ver van de westnaad, HAL_PAREN per deel."""
    naden = (HAL_X[0],) + HAL_DAKDELEN_X + (HAL_X[1],); steek = HAL_RAAMSTROOK[2]; paar = 2 * HAL_RAAMSTROOK[0] + HAL_PENANT; uit = []
    for (a, b), n in zip(zip(naden, naden[1:]), HAL_PAREN):
        marge = (b - a - 4 * steek) / 2 + (steek - paar) / 2
        uit += [a + marge + k * steek for k in range(n)]
    return uit

_s = math.radians(SLUIS_HOEK)
def sluis_punt(s, t):
    """Sluis-assen (s langs de kolk-as, + = benedenstrooms; t opzij, + = oostkant) → model (X, Z)."""
    return (SLUIS_S0[0] - s * math.sin(_s) + t * math.cos(_s), SLUIS_S0[1] - s * math.cos(_s) - t * math.sin(_s))
def sluis_assen(X, Z):
    """Model (X, Z) → sluis-assen (s, t)."""
    dx, dz = X - SLUIS_S0[0], Z - SLUIS_S0[1]
    return (-dx * math.sin(_s) - dz * math.cos(_s), dx * math.cos(_s) - dz * math.sin(_s))

# ---------------------------------------------------------------- kleine bouwmaten (ronde 2): alles GESCHAT naar de foto's, tenzij anders vermeld
WESTPIJLER_BREEDTE = 4.8       # pijler 1 als scheidingsmuur (zie WESTPIJLER_Z). LiDAR
OOSTMUUR_TOP = 37.9            # bovenkant geleidemuur pijler 5 (zie OOSTMUUR_Z). LiDAR
SCHUIF_LIP_ONDER = 38.2        # uiteinde van de overstortlip (zie SCHUIF_Z). LiDAR
INLAAT_X = (-112.8, -48.9)     # inlaatdek (X); oost houdt het op tegen toren 1. LiDAR
DEK_BENEDEN_X = (-124.0, -48.0)   # benedenstrooms dek (X). LiDAR
UITLAAT_KANAAL_Z = -60.0       # tot hier loopt het afvoerkanaal van de centrale benedenstrooms (water-masker). ORTHO ± 5
KOLK_BEGIN = -8.0              # de kolkwanden beginnen al zo ver bovenstrooms van de stuwas (geleidewand van de voorhaven). ORTHO ± 2
WESTKADE_BREEDTE = 6.0         # betonnen kade langs het meer west bovenstrooms; daarachter gras. ORTHO
DAMWAND_ONDER = 35.2           # damwand van de westkade tot onder water. FOTO cfbr-01
PARKEER_X = -160.0             # westrand van parkeerplaats en oever west in het model (verder = terrein van het spel). GESCHAT
TERREIN_OOST = (55.0, 25.0)    # terrein oost van de sluis: tot t = 55 opzij van de kolk-as en 25 m voorbij het eind van de kolk. GESCHAT
TALUD_VOET = 33.2              # stortsteen van de landtong bovenstrooms loopt tot hier onder water. GESCHAT
DETAIL = {                     # kleine onderdelen (m), GESCHAT naar de foto's
    'dek_dikte': 1.0, 'drempel_dikte': 1.0, 'schuif_rib': (0.3, 0.35), 'lip_dikte': 0.25,
    'kraan_wielkast': (0.6, 0.5), 'kraan_balk': 0.6, 'kraan_schoor': 0.18,
    'lisene_marge': (0.3, 0.05), 'regenpijp_voet': 0.2, 'luifel_dikte': 0.3,
    'portaal_balk': (0.3, 1.2), 'rail_schakel': (6.0, 0.08), 'schakelaar': (2.0, 2.5, 4.0, 0.35),
    'nis': 0.6, 'leuning_kolk': 0.3, 'loopbrug_over': 0.2, 'sleuf_marge': 0.1,
    'huisje_sokkel': 0.6, 'huisje_overstek': 0.4, 'huisje_deur': (1.0, 2.1), 'huisje_mast': ((1.4, 0.4), 0.12),
    'mast_schoor': 3.0, 'damwand_botsing': 1.0, 'land_breed': 34.0,
}
TOREN_SCHACHT_BOVEN_Z = 0.5    # boven TOREN_ONDERBLOK_TOP loopt de schacht alleen van Z −5,1 tot hier (zie de toelichting daar). LiDAR

# ================================================================ ronde 4 (9-12): verbeteren naar de foto's en de video
# --- portaalkraan (FOTO cargo-reddit-MG2208, uitsnede rond de kraan: ± 21 px/m op de kraan; LiDAR blijft leidend voor de buitenmaat KRAAN)
# Het portaal (poten en balken) is lichtgroen-grijs geschilderd staal, niet geel; erop een roodbruine bordesplaat, daarop een lichtgroene
# machinekast met een kleine raamkast aan de oostkant, een leuning rond het bordes, en alleen de arm is geel: een staande mast aan de westkant
# met een liggende giek over het dak van de kast naar het oosten (niet schuin het meer op). Ronde 2 had alles geel en een schuine giek.
KRAAN_BORDES_R4 = 47.0         # bovenkant bordes: 3,0 m boven de rails (foto 63 px). ± 0,3. (ronde 2: 48,0 GESCHAT)
KRAAN_BORDES_DIKTE = 0.35      # roodbruine bordesplaat. FOTO ± 0,1
KRAAN_KAST = (5.6, 4.2, 2.3, 0.5)   # lichtgroene machinekast: X × Z × hoog, afstand van de westkant van het portaal. FOTO (X, hoogte) ± 0,3; Z GESCHAT
KRAAN_RAAMKAST = (1.2, 2.0)    # raamkast oost van de machinekast: X, hoog (glas rondom). FOTO ± 0,3
KRAAN_MAST = (0.35, 0.3)       # gele mast aan de westkant: dikte, afstand van de westkant van het portaal; top = KRAAN (49,9). FOTO
KRAAN_GIEK = (4.2, 0.3, 49.55) # gele giek: lengte naar het oosten, dikte, hoogte (net boven het dak van de kast). FOTO ± 0,3
KRAAN_LIER = (0.5, 0.45)       # donker lierblok bovenaan de mast: maat, hoog. FOTO
# Waarneming: op de cargo-foto (± 2019) staat de kraan voor toren 5, dus boven vak 4; LiDAR (2021) zag hem boven vak 3: hij rijdt langs de
# hele stuw (zie TOREN_VOOR_Z).

# --- torens (FOTO cargo, uitsnede toren 2: ± 33 px/m op de westgevel van de cabine). Hoogtes en buitenmaten: LiDAR, ongewijzigd.
TOREN_KIN_R4 = ((-1.7, 3.3), 50.5, 6.4)   # blok onder de cabine: Z van … tot, onderkant, breedte (X). Op de foto 2,3 m hoog (50,5 → 52,8),
                               # bijna zo diep als de cabine en breder dan de schacht. LiDAR kan onder de overstekende cabine niet kijken, dus de
                               # foto beslist hier. (ronde 2: Z 0,5 … 2,3, onderkant 51,4, zo breed als de schacht.) ± 0,4
TOREN_SPLEETRAAM_R4 = (0.3, (44.2, 50.2), 1.0)   # het smalle hoge raam in de zijwand loopt van net boven de brug tot onder het blok
                               # (foto: 6 m hoog, 10 px breed); ronde 2 had 46,8 … 50,0. ± 0,3
TOREN_RAAM_ZIJ = (4.6, 9, 3)   # cabineraam in de zijgevels (W/O, 5,9 m breed): breed, ruiten naast elkaar, ruiten boven elkaar;
                               # crème stalen roeden, het beton loopt eromheen door. FOTO ± 0,3
TOREN_RAAM_VOOR = (3.6, 4, 3, 1.0)   # meerkant (7,8 m breed): middenraam breed, ruiten, rijen; en een smal hoekraam (breed) aan beide hoeken. FOTO ± 0,5
TOREN_BEKISTING = 1.2          # afdruk van de bekistingsplanken (liggende naden) op de schacht, h.o.h. FOTO ± 0,3

TOREN_VOOR_Z = 1.5             # boven de kruin loopt de torenschacht maar tot Z +1,5 (niet tot +5,3): LiDAR ziet binnen de schachtbreedte bij
                               # Z 2,0 … 5,3 alleen de brug en de rails (43,9-44,1), geen beton tot 50,5; op de cargo-foto loopt de brug vóór de
                               # torenvoet langs. De pijler eronder (tot de kruin) blijft Z −5,1 … +5,3. Gevolg: de brugliggers en kraanrails lopen
                               # door langs de torens, en de kraan (top 49,9) past onder het blok onder de cabine (50,5): hij kan over de hele stuw
                               # rijden. Dat klopt met de cargo-foto (kraan boven vak 4) en LiDAR 2021 (boven vak 3). ± 0,5
# --- sluis: hefdeur en bedieningshuisje (VIDEO TL0UUP_QrX0, storyboard-plaatjes 120 × 90 px om de 5 s, zonder inloggen bekeken)
# 11:15-14:10: de hefdeur is een stalen deur van liggende kokerliggers (± 8 regels), donkerbruin en nat; open hangt hij boven de kolk en vaart
# de boot (een kajuitboot, ± 3 m boven water) er ruim onderdoor. De vrije hoogte onder de open deur is ± 0,8 × de kolkbreedte (5,1 m) =
# ± 4,1 m, plus wat het perspectief wegneemt: ± 4,6 m boven het benedenpeil. Open steekt de deur dus ± 2 m boven het portaal (43,7) uit.
# 0:00-0:20: van bovenaf is het benedenhoofd laag: een donkere stalen bovenkant van de deur op kadehoogte met een smalle loopbrug erboven.
HEFDEUR_OPEN_ONDERKANT = 35.2  # onderkant van de open deur. VIDEO ± 1,0 (ronde 1: 36,5 GESCHAT ± 1,5)
HEFDEUR_REGELS = 8             # liggende liggers op de deur. VIDEO ± 1
# 1:05-2:15: het bedieningshuisje heeft crème pleister, grote ramen met groene kozijnen en een donker blauwgrijs plaatdak (geen rode pannen),
# een balkon met groen hek en de vakwerkmast ernaast. Hoogtes (goot 43,5, nok 44,9) blijven van LiDAR.
HUISJE_RAAM = (2.6, 1.6, 0.9)  # raam per 4,5 m gevel: breed, hoog, borstwering. VIDEO ± 0,4
