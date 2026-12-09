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
TOREN_ONDERBLOK_TOP = 50.5     # tot hier volle diepte (10,4); daarboven alleen de benedenstroomse helft (Z −5,1…+0,5)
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
HAL_RAMEN_BOVENSTR = 15        # bovenstroomse gevel: hoge verticale raamstroken tussen lisenen, ritme ± 3,6, strook ± 1,4
HAL_RAAMSTROOK = (1.4, 7.0, 3.6)  # breed × hoog, h.o.h.; onderkant ± 1,5 boven het dek; daarboven een rij liggende ramen
                               # (3 per dakdeel) onder de kroonlijst. FOTO ladepeche-crues, GESCHAT ± 20 %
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
HEFDEUR_OPEN_ONDERKANT_GESCHAT = 36.5   # boten varen eronderdoor; ± 5 m boven het benedenpeil. NIET GEMETEN (video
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
