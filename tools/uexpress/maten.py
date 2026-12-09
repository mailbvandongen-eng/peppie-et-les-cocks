# Maatschets van de U Express in Castelmoron-sur-Lot (120 route de Saint-Étienne-de-Fougères, RD 225), ronde 1: opmeten (9-12).
# Nieuwbouw: aanvraag "Création d'un magasin U-Express" (SAS GLSC2, dossier 201122, januari 2021; DREAL-advies 2021-10683):
# verkoopvloer 884,69 m², gebouwen 1 686 m², 74 parkeerplaatsen (4 drive, 2 gezin, 2 invalide, 15 waterdoorlatend, 11 elektrisch),
# tankstation met 3 pompstroken en een wasplaats (rol + hogedruk). Alle maten in meter, hoogtes in m IGN69 (NGF).
# Bron per maat in het commentaar, met ±:
#   BDTOPO = IGN BD TOPO, gebouw BATIMENT0000002489718005 (2025, "Imagerie aérienne", hoogte uit fotogrammetrie). Omtrek ± 0,5; hoogte ± 1.
#   ORTHO  = IGN BD ORTHO 20 cm (WMTS zoom 19, 0,21 m/px), omgezet naar spelcoördinaten met ortho_spel.py; ± 0,5 voor scherpe randen,
#            ± 1 voor wat half in de schaduw ligt. De luchtfoto is geen ware ortho: daken liggen tot ± 1 m verschoven t.o.v. de voet.
#   SCHADUW= hoogte geschat uit de schaduwlengte op de luchtfoto (verhouding schaduw/hoogte van het hoofdgebouw met BDTOPO-hoogte 6,0). ± 1.
#   DREAL  = aanvraag/advies 2021 (aantallen en oppervlakken, geen tekeningen: de gevelplannen zaten niet in het openbare stuk).
#   PANO   = Panoramax-straatbeelden van 5-5-2025 (CC BY-SA, alleen referentie) vanaf de RD 225: parkeerterrein, U-location-busjes,
#            lichtmasten. De winkelgevel zelf staat op geen enkele vrije foto.
#   LIDAR  = IGN LiDAR HD dalle 0500_6371 (2021, vóór de bouw: het veld is nog leeg). Alleen voor het oude maaiveld (41,8 mediaan).
#   FOTO   = referentiefoto's (ronde 4, 9-12; lokaal in E:/games/reserve/uexpress-castelmoron, niet vrij, alleen referentie): bouwfoto
#            recht van voren (voorjaar 2022, verhoudingen langs de gevel), close-up linkerdeel (laverie, dienstdeur, pakketkluis), Street View
#            D225 en het gemeentebulletin 2022. Maten langs de gevel als fractie van de voorgevel (39,45 m, BDTOPO); hoogtes tegen de dakrand
#            6,0 m. ± 0,5 langs de gevel, ± 0,3 in de hoogte.
#   OSM    = OpenStreetMap way 1082016250 (ODbL): alleen ter controle, zie VOETAFDRUK hieronder.
#   GESCHAT= niet te meten; huisstijl U Express of een gewone maat. Staat in het rapport als voorstel.
# Uitleg en tekening: maatschets.md.
import math

# ---------------------------------------------------------------- spelcoördinaten (tools/bouw.py)
LAT0, LON0 = 44.3835, 0.5085; KX = 111320 * math.cos(math.radians(LAT0)); KY = 110950.0; OX, OY = 160.0, -176.0
def spel_van_lonlat(lon, lat): return ((lon - LON0) * KX - OX, OY - (lat - LAT0) * KY)

# ---------------------------------------------------------------- omtrek uit BD TOPO (spel x, z), tegen de klok in vanaf de zuidwesthoek
OMTREK_SPEL = [(-879.35, -2134.44), (-833.57, -2146.88), (-835.94, -2155.70), (-836.73, -2158.37), (-844.56, -2156.22), (-850.55, -2178.21),
               (-866.20, -2173.82), (-867.54, -2178.18), (-882.99, -2173.89), (-881.76, -2169.63), (-888.60, -2167.82)]   # BDTOPO ± 0,5

# ---------------------------------------------------------------- assenstelsel van het model
# Gevelrichting: de zuidgevel loopt van ZW (-879,35, -2134,44) naar ZO (-833,57, -2146,88): 47,44 m, koers 105,2° (BDTOPO; de westgevel
# staat er op 0,3° na haaks op). De voorkant (ingang, parkeerterrein) kijkt naar het NNW.
# Model: oorsprong = midden van de rechthoek zuidgevel × westgevel (47,44 × 34,64), op de vloer (y = 0 = VLOER_NGF).
#   +Z = de voorkant op, naar het NNW (spel (-0,2622, -0,9650)); +X = naar het WZW (spel (-0,9650, 0,2622)); +Y omhoog.
#   In het spel: rotation.y = ROTATIE_Y (three.js: lokaal +Z → (sin θ, cos θ), lokaal +X → (cos θ, −sin θ)).
_u = (0.96505, -0.26216)                 # langs de zuidgevel naar het OZO (eenheidsvector, BDTOPO)
EX = (-_u[0], -_u[1])                    # model +X in spel (x, z)
EZ = (_u[1], -_u[0])                     # model +Z in spel (x, z): (-0,2622, -0,9650)
ROTATIE_Y = math.atan2(EZ[0], EZ[1])     # -2,8781 rad (-164,9°)
BREED, DIEP = 47.44, 34.64               # rechthoek: zuidgevel en westgevel (BDTOPO ± 0,5)
# VOETAFDRUK (ronde 4): OSM geeft 54,7 × 36,1 m plus een uitbouw van 12,5 × 10,4 m aan de oostkant. Over de luchtfoto gelegd (ortho19, zie
# maatschets.md) valt het OSM-vlak buiten de muren: in model-assen X -28,8..26,0, Z -16,2..19,9. De 54,7 m is de muur (47,4) plus het betonnen
# looppad langs de westgevel (2,3 m) en de witte koelgroepomheining aan de oostkant (5,1 m); de 'uitbouw' van 12,5 × 10,4 is het zuidoostelijke
# deel van het gebouw samen met die omheining; de noordrand op Z 19,9 volgt de luifel/uitbouw voor de ingang, en de zuidrand ligt 1,1 m te
# noordelijk. De BD TOPO-omtrek valt wél op de dakrand van de luchtfoto (± 0,5) en op de verhoudingen van de bouwfoto (voorgevel 39,45 m bij
# 6,0 m: 6,6 : 1 gemeten, 6,6 : 1 verwacht). Uitkomst: muren blijven zoals ze zijn; de omheining (KOELGROEP), het looppad en de luifel zitten er
# al als eigen delen in. Plaatsing in het spel blijft x -861,00, z -2157,37, rotation.y -2,8763.
_zw = OMTREK_SPEL[0]
OORSPRONG_SPEL = (_zw[0] + _u[0] * BREED / 2 + EZ[0] * DIEP / 2, _zw[1] + _u[1] * BREED / 2 + EZ[1] * DIEP / 2)   # (-861,92, -2154,79)

def naar_model(x, z):
    dx, dz = x - OORSPRONG_SPEL[0], z - OORSPRONG_SPEL[1]; return (dx * EX[0] + dz * EX[1], dx * EZ[0] + dz * EZ[1])
def naar_spel(X, Z):
    return (OORSPRONG_SPEL[0] + X * EX[0] + Z * EZ[0], OORSPRONG_SPEL[1] + X * EX[1] + Z * EZ[1])

OMTREK = [tuple(round(v, 2) for v in naar_model(*p)) for p in OMTREK_SPEL]   # model (X, Z)

# ---------------------------------------------------------------- peilen
VLOER_NGF = 41.5        # y = 0: winkelvloer en parkeerterrein. BDTOPO altitude_minimale_sol 41,5 ± 0,5 (LiDAR vóór de bouw: oud maaiveld 41,8)
HOOGTE = 6.0            # bovenkant dakrand (acrotère) hoofdgebouw. BDTOPO 6,0 ± 1; SCHADUW: noord 2,5 m, oost 2,0 m bij 6 m → past
ACROTERE = 0.8          # dakrand boven het platte dak. GESCHAT (gangbaar 0,6-1,0) ± 0,3
VOORBOUW_H = 4.8        # de uitbouw voor de ingang = de glazen pui onder het donkere luifelkader (FOTO: bovenkant kader 4,9, onderkant 4,0
                        # bij een dakrand van 6,0; SCHADUW 4,6 ± 1): lager dan het hoofdgebouw. ± 0,3
# ---------------------------------------------------------------- delen in model-assen (X naar het WZW, Z naar het NNW), uit OMTREK
# OMTREK (model): ZW (23,72, -17,32) · ZO (-23,72, -17,32) · (-24,16, -8,19) · (-24,24, -5,4) · (-16,25, -5,43) · (-16,24, 17,36) ...
# (zie maatschets.md voor de lijst; de rest van dit blok rekent de delen eruit)
_X = [p[0] for p in OMTREK]; _Z = [p[1] for p in OMTREK]
ZUID_Z = -DIEP / 2                      # zuidgevel (achterkant, tegen het weiland)
NOORD_Z = DIEP / 2                      # noordgevel (voorkant, naar het parkeerterrein)
WEST_X = BREED / 2                      # westgevel (looppad langs de gevel)
OOST_X_ZUID = -BREED / 2                # oostgevel van het zuidelijke deel (reserve, achter): tot Z = OMTREK[2]
OOST_X_NOORD = OMTREK[5][0]             # oostgevel van het noordelijke deel (-16,2): het gebouw springt hier ± 7,9 m in
INSPRONG_Z = OMTREK[2][1]               # tot waar het brede zuidelijke deel naar het noorden loopt (-8,2) (BDTOPO, tussenhoek -5,4 = technische ruimte)
TECHNIEK_Z = OMTREK[3][1]               # ruimte tussen Z -8,2 en -5,4 aan de oostkant (lager dak op de luchtfoto, ± 0,5)
VOORBOUW_X = (OMTREK[6][0], OMTREK[9][0])   # uitbouw voor de ingang: X van 0,7 tot 16,9 (BDTOPO), 4,45 m voor de noordgevel
VOORBOUW_DIEP = 4.45
INGANG_X = (OMTREK[9][0], WEST_X)       # nis tussen de uitbouw en de noordwesthoek (X 16,8-23,9): open, donker op de luchtfoto (overkapping,
                                        # ORTHO). Hier komt het zebrapad op uit (ORTHO): de ingang (schuifdeuren) zit in deze nis.

# ---------------------------------------------------------------- buiten
LUIFEL_OOST = dict(x=(-21.2, -15.6), z=(-1.2, 16.0), h=4.2)   # lichte strook langs de oostgevel (ORTHO 5,6 × 17 m, buiten de BDTOPO-omtrek):
                        # overkapping van de laadkant (vrachtwagens komen langs de oostkant, DREAL). Hoogte SCHADUW 4,2 ± 1
KOELGROEP = dict(x=(-28.7, -23.1), z=(-15.6, -4.4), h=2.4)     # witte omheining met koelgroepen/condensors aan de oostkant (ORTHO ± 0,5); h GESCHAT
LOOPPAD_WEST = 2.5      # betonnen looppad langs de westgevel (lichte strook op de luchtfoto, ORTHO ± 0,3), 'cheminement côté Ouest' (DREAL)
WAGENHOK = dict(x=(29.8, 33.4), z=(17.4, 23.4), h=2.3)         # winkelwagenhok, west van de ingang (ORTHO: lichtblauw vlak 3,6 × 6 m aan
                        # het voetpad; ± 0,5; FOTO Street View: los hok met blauw dak en blauwe karren rechts van de winkel). Hoogte GESCHAT 2,3
# Parkeerterrein (ORTHO): asfalt van de noordgevel tot de stoeprand langs de RD 225; één dubbele rij langs een smalle middenberm met
# jonge bomen, evenwijdig aan de gevel (de rijen liggen op 0,3° na in dezelfde richting als het gebouw), plus een rij langs de westrand.
PARKEER = dict(x=(-22.0, 58.5), z=(17.4, 45.0))  # het stuk asfalt dat in het model zit (ORTHO; noordrand = stoeprand ± 0,5). Oostelijker: tankstation
MIDDENBERM = dict(x=(-14.0, 42.0), z=(32.6, 33.5))   # middenberm met jonge bomen (ORTHO ± 0,3): licht (beton/grind) op de luchtfoto
VAK = (2.5, 4.8)        # parkeervak breed × diep (ORTHO: ± 2,5 m tussen de strepen, 4,6-5,2 diep)
RIJEN = [               # (Z van de streepkop, richting van de vakken (+1 = naar +Z), X van, X tot): ORTHO ± 0,5
    (33.5, +1, -12.5, 42.5), (32.6, -1, -12.5, 42.5),        # dubbele rij aan de middenberm (noord 4,6 m, zuid 5,2 m diep)
]
RIJ_WEST = (57.5, -1, 25.0, 40.0)   # rij langs de westrand: vakken van X 57,5 naar 52,5 (verbeterronde: 5 m te ver naar het westen), Z van 25 tot 40 (ORTHO ± 1)
VOETPAD = dict(x=(17.0, 56.0), z=(21.8, 24.6))   # gearceerd voetpad (zebra over de hele lengte) van de westkant naar de ingang (ORTHO ± 0,3)
MASTEN = [(-8.0, 33.05), (14.0, 33.05), (36.0, 33.05)]   # lichtmasten op de middenberm met dubbele LED-kop (PANO: masten met T-kop aan
                        # de parkeerkant; plaats op de berm GESCHAT ± 5 m, het aantal ± 1)
MAST_H = 7.0            # GESCHAT ± 1 (PANO: ± even hoog als de straatlantaarns van de RD 225)
LUIFEL_INGANG = dict(x=(16.82, 21.75), z=(17.32, 21.79), h=VOORBOUW_H, dik=1.1)   # het luifelkader loopt van de uitbouw door over de nis
                        # (FOTO: bouwfoto, kader van 46 % tot 94 % van de voorgevel = X 2,6..21,5; rechts ervan 2,3 m lamellen): X tot 21,6 ± 0,5,
                        # voorkant gelijk met de uitbouw (BDTOPO), één paal op de buitenhoek. Hoogte en dikte als de uitbouw (FOTO ± 0,3)
DAK_ORTHO = dict(x=(-24.5, 24.5), z=(-18.0, 22.5))   # stuk van de luchtfoto dat als dakbedekking dient (hele gebouw; de schaduwranden vallen
                        # onder de dakrand)

# ---------------------------------------------------------------- voorgevel (ronde 4, FOTO; X van oost naar west = van links naar rechts vanaf de weg)
# Vanaf de RD 225 kijk je naar het ZZO: links is dan het oosten (-X). Dat klopt met alle foto's: logo en laverie links, winkelwagenhok rechts
# (= west, ORTHO), de donkergrijze kopgevel links om de hoek (oostgevel met de laadkant). De voorgevel (noord, X -15,55..23,9) is bekleed met
# horizontale lamellen in brons/bruin; de zijgevels en de achtergevel zijn donkergrijze staalplaat (bulletin: kopgevel; rest GESCHAT).
LAMEL = 0.10            # steek van de lamellen (FOTO close-up: ± 60 lamellen over 6 m) ± 0,02
LOGO = dict(x=(-13.3, -8.1), y=(3.6, 5.3))     # wit "U express" + "Castelmoron sur Lot" op de lamellen, links (FOTO close-up: rondje Ø 1,5,
                        # 'express' 2 × zo breed, 'Castelmoron sur Lot' eindigt boven de dienstdeur; ± 0,5 / ± 0,3)
LAVERIE = dict(x=(-12.8, -9.2), z=(17.37, 18.6), h=2.5)    # laverie-unit tegen de gevel: 3 machines, blauwe band, zijpaneel "20 KG" (FOTO)
RAAM_DIENST = dict(x=(-9.1, -7.9), y=(1.1, 2.3))           # getralied raam (FOTO close-up)
DEUR_DIENST = dict(x=(-7.7, -6.7), y=(0.0, 2.3))           # dienstdeur, donkergrijs (FOTO close-up)
PANEEL = dict(x=(-5.4, OMTREK[6][0]), y=(0.0, 4.4))       # antraciet plaatvlak tot aan de luifel (FOTO bouwfoto 27-46 % van de gevel)
KLUIS = dict(x=(-4.4, 0.3), z=(17.37, 18.05), h=2.2)       # witte pakketkluis voor het plaatvlak (FOTO close-up, Street View)
PUI_H = 3.7             # bovenkant glas in de uitbouw; daarboven het donkere kader tot VOORBOUW_H (FOTO ± 0,3)
DEUR_MIDDEN_X = 19.3    # schuifdeuren in de nis onder de luifel (X 16,9..21,7): midden ± 1 (FOTO: deuren rechts van de glazen uitbouw)
HEK = dict(in_=0.8, y=(5.2, 6.85), paal=3.0)   # dakhekwerk rondom (zonnepanelen): 0,8 m binnen de rand,
                        # bovenkant 0,85 m boven de dakrand (FOTO bouwfoto ± 0,2), palen om de 3 m met een schoor (FOTO close-up)
LOGO_H = 1.1            # (oud: woordmerk boven de pui; vervangen door LOGO)

# ---------------------------------------------------------------- binnen (voorbereiding interieur; 9-12, Paul: "de volledige binnenkant komt later")
# Er is GEEN binnenfoto en geen plattegrond gevonden (zie maatschets.md). Alles hieronder is GESCHAT naar wat bij een nieuwe U Express van
# deze maat gangbaar is, behalve de verkoopvloer (DREAL 884,69 m²) en de gebouwomtrek (BDTOPO).
WAND = 0.30             # wanddikte: sandwichpanelen op een stalen skelet (GESCHAT ± 0,1)
VLOER_BINNEN = 0.0      # binnenvloer = y 0 (drempelloos bij de schuifdeuren); het parkeerterrein ligt PARKEER_Y lager met een stoeprand
PARKEER_Y = -0.12       # GESCHAT ± 0,05 (gewone stoephoogte bij een winkelentree, toegankelijk)
DAKVLOER = HOOGTE - ACROTERE   # 5,2: bovenkant dakpakket (plat dak met bitumen/kunststof)
PLAFOND = 4.5           # vrije hoogte binnen onder de spanten/het plafond (GESCHAT ± 0,5: dakpakket + liggers ± 0,7 m)
VOORBOUW_PLAFOND = 3.9  # vrije hoogte in de uitbouw voor de ingang, net boven de pui (GESCHAT ± 0,3)
SPANTEN = 'onbekend'    # geen kolommen gebouwd: een stalen portaal kan 34,6 m (Z) zonder middenkolommen overspannen; waarschijnlijk spanten
                        # om de ± 6-7 m langs X. Interieurronde: navragen of op een binnenfoto tellen.
VERKOOP = dict(x=(-1.3, 23.42), z=(-17.02, 17.02))   # verkoopvloer 24,7 × 34,0 = 841 m² + voorbouw 71 m² ≈ 885 m² (DREAL 884,69) — GESCHAT:
                        # de verkoop aan de kant van de ingang (west/noord), de reserve, koelcellen en kantoor aan de oostkant bij de laadkant
RESERVE = dict(x=(-23.42, -1.3), z=(-17.02, 17.02))  # reserve, koelcellen, kantoor, sociale ruimte (GESCHAT)
KASSA = dict(x=(12.0, 22.5), z=(10.0, 16.0))         # kassa's vlak achter de ingang in de noordwesthoek (GESCHAT; gangbaar 3-4 kassa's)
INGANG_DEUREN = dict(x=(DEUR_MIDDEN_X - 1.2, DEUR_MIDDEN_X + 1.2), z=NOORD_Z, breed=2.4, hoog=2.5)   # schuifdeuren in de nis: 2 vleugels van 1,2 m
                        # (GESCHAT, gangbaar), met een vaste ruit van 1,2 m aan elke kant: de pui vult de nis onder de luifel (X 16,8..21,6)
LAADPERRON = dict(x=-16.25, z=(4.0, 10.0), deur=(3.0, 3.5))   # laaddeur in de oostgevel onder de luifel, midden Z 7 (GESCHAT ± 4 m)
