# U Express Castelmoron-sur-Lot — maatschets (ronde 1, 9-12)

Winkel aan de RD 225 (120 route de Saint-Étienne-de-Fougères). Nieuwbouw: aanvraag januari 2021 (SAS GLSC2, DREAL-dossier 2021-10683),
dus na de LiDAR-vlucht van 2021: **de LiDAR ziet hier nog een leeg veld** en is alleen bruikbaar voor het oude maaiveld.
Alle getallen staan met bron en ± in `maten.py`; dit is de uitleg in gewone woorden.

## Bronnen

| bron | wat je eraan hebt | ± |
|---|---|---|
| IGN BD TOPO 2025 (gebouw BATIMENT0000002489718005) | omtrek (11 hoeken), hoogte 6,0 m, vloer 41,5 m NGF | omtrek 0,5 m, hoogte 1 m |
| IGN BD ORTHO 20 cm (`haal_ortho.py`, `ortho_spel.py`) | luifels, nis bij de ingang, koelgroep, parkeerrijen, middenberm, voetpad, wagenhok, dak | 0,5-1 m |
| schaduwen op de luchtfoto | hoofdgebouw 6 m geeft 2,5 m schaduw naar het noorden: de uitbouw is lager (± 4,6), de luifel oost ± 4,2 | 1 m |
| DREAL-dossier 2021 | verkoopvloer 884,69 m², gebouwen 1 686 m², 74 plaatsen (4 drive, 2 gezin, 2 invalide, 11 elektrisch), tankstation 3 stroken + wasplaats | — |
| Panoramax 5-5-2025 (8 foto's bekeken, 2 bruikbaar: p21, p22) | parkeerterrein, U-location-busjes, lichtmasten met dubbele kop; de gevel staat er niet op | — |
| referentiefoto's (ronde 4; lokaal in `E:/games/reserve/uexpress-castelmoron`, niet vrij, nooit in de repo) | gevelbekleding, kleuren, logo, laverie, pakketkluis, luifelkader, dakhekwerk, wagenhok; de bouwfoto recht van voren geeft de verhoudingen langs de gevel | 0,5 m langs de gevel |
| OpenStreetMap way 1082016250 (ODbL) | alleen ter controle van de voetafdruk (zie hieronder) | — |

## Plattegrond (model-assen: +Z = voorkant naar het NNW, +X = WZW, oorsprong midden hoofdgebouw op de vloer)

```
            N N W  (parkeerterrein, RD 225)
   X=23,9      16,8           0,7               -15,6
     +--nis--+--uitbouw (glas)--+                           Z = 21,7
     | deur  |   "U express"    |
     +-------+------------------+--------------------+      Z = 17,3   noordgevel
     |                                               |  luifel laadkant (Z -1..16), laaddeur Z 4-10
     |   verkoop (± 25 × 34 m, geschat)  | reserve   |
 W   |                                   |           +----+ Z = -5,4  technische ruimte
     |                                   |                |  koelgroep (X -23..-29, Z -4..-16)
     +-------------------------------------------------- -+ Z = -17,3  zuidgevel (weiland)
   X=23,7                                              X=-23,7
```

- Hoofdgebouw 47,44 × 34,64 m (zuidgevel × westgevel), dakrand op 6,0 m, plat dak op 5,2 m.
- Uitbouw voor de ingang 16 × 4,45 m, 4,8 m hoog, glas tot 3,7 m over bijna de hele noordkant en aan de nis, daarboven het donkere luifelkader.
- Nis 7,1 × 4,4 m; het luifelkader loopt door tot X 21,75; schuifdeuren 2 × 1,2 m (2,5 m hoog) met een vaste ruit van 1,2 m aan elke kant.
- Parkeerterrein: één dubbele rij aan een smalle middenberm (Z 32,6-33,5), vakken 2,5 × 4,6-5,2 m, een rij langs de westrand,
  een gearceerd voetpad langs de gevel naar de ingang. In het model: X -22 tot 58,5, Z 17,4 tot 45 (stoeprand). Het tankstation en de
  wasstraat (oostelijker, aan de inrit) zitten er niet in: dat is een eigen asset (voorstel).

## Voetafdruk: BD TOPO of OSM? (ronde 4)

OSM tekent 54,7 × 36,1 m plus een uitbouw van 12,5 × 10,4 m aan de oostkant; wij hebben 47,44 × 34,64. Over de luchtfoto gelegd
(scratchpad `uexpress/r4/overlay.png`, rood = BD TOPO, cyaan = OSM) valt de BD TOPO-lijn op de dakrand (± 0,5 m) en ligt OSM er overal buiten:
- west +2,3 m: OSM neemt het betonnen looppad langs de westgevel mee;
- oost: de 'uitbouw' van 12,5 × 10,4 m is het zuidoostelijke deel van het gebouw (X -15,6..-23,7) plus de witte koelgroepomheining (tot X -28,8);
- noord +2,6 m: OSM volgt de voorkant van de uitbouw/luifel voor de ingang over de hele breedte; zuid: OSM ligt 1,1 m te noordelijk.

Tweede controle: op de bouwfoto (recht van voren) is de voorgevel 6,6 × zo breed als hoog; BD TOPO geeft 39,45 m / 6,0 m = 6,6. **Uitkomst:
de muren blijven zoals ze waren**, de plaatsing in het spel ook (x -861,00, z -2157,37, rotation.y -2,8763). Looppad, koelgroep en luifel zaten er
al als eigen delen in.

## Voorgevel (ronde 4, naar de foto's)

Oriëntatie: vanaf de RD 225 kijk je naar het ZZO, dus links = oost (-X). Alles klopt daarmee: logo en laverie links, het winkelwagenhok (blauw dak)
rechts = west (ook op de luchtfoto), de donkergrijze kopgevel links om de hoek = de oostgevel met de laadkant.

Van links (oost, X -15,55) naar rechts (west, X 23,9), langs de gevel gemeten als fractie van de bouwfoto en de close-up:

| X | wat | bron |
|---|---|---|
| -15,55..-5,4 | lamellen; wit logo (rondje Ø 1,5 m) 'U express' + 'Castelmoron sur Lot', X -13,3..-8,1, y 3,6..5,3 | close-up, bulletin |
| -12,8..-9,2 | laverie-unit 2,5 m hoog, 1,2 m diep: 3 machines, blauwe band, zijpaneel '20 KG' | close-up |
| -9,1..-7,9 / -7,7..-6,7 | getralied raam (y 1,1..2,3) / dienstdeur donkergrijs | close-up |
| -5,4..0,7 | antraciet plaatvlak tot 4,4 m, daarvoor de witte pakketkluis (X -4,4..0,3, 2,2 m) | bouwfoto 27-46 % |
| 0,7..16,9 | glazen uitbouw (BD TOPO, 4,45 m voor de gevel), glas tot 3,7 m, donker luifelkader tot 4,8 m | bouwfoto, Street View |
| 16,8..21,75 | nis onder hetzelfde kader (één paal op de buitenhoek), schuifdeuren midden X 19,3 met vaste ruiten | bouwfoto 46-94 % |
| 21,75..23,9 | lamellen | bouwfoto |

Rondom op het dak een hekwerk (0,8 m binnen de rand, 0,85 m boven de dakrand, palen om de 3 m met schoor). Zij- en achtergevels: donkergrijze
staalplaat (kopgevel op het bulletin; west en zuid niet gezien, geschat). Niet gebouwd: de roze fotokiosk en de blauwe automaat bij de ingang,
bomen en plantvakken (geen deel van het gebouw).

## Binnen (ronde 4: interieur)

Eén binnenfoto (kopstelling met lokale sterkedrank, lokaal in `E:/games/reserve/uexpress-castelmoron/binnen`, alleen referentie), het
projectplan (grote toonbank slagerij/charcuterie/traiteur, kleine vistoonbank), een etiket (rayon boulangerie/viennoiserie) en de DREAL-
oppervlakte. **Geen plattegrond**: de indeling is een aanname naar een gewone U Express van ± 900 m².

| | gedocumenteerd | aangenomen |
|---|---|---|
| verkoopvloer | 884,69 m² (DREAL) | tussenwand op X -0,5: 24,1 × 34,0 + uitbouw = 887 m²; reserve, labo's, koelcellen, kantoor aan de oostkant bij de laadkant |
| plafond | open, stalen liggers, lichtgrijs geprofileerd dak, lange LED-lijnen dwars op de gangen (foto) | liggers om de 6,5 m langs X, 0,65 hoog, onderkant 3,85; LED-lijnen op 3,4 m om de 3,5 m |
| vloer, wanden | lichte crème tegels ± 60 × 60; donkerblauwe/antraciet wanden (foto) | — |
| stellingen | antraciet gondels ± 2 m, ± 7 legborden, witte prijsrails, elektronische etiketten; hangende blauwe rayonbordzuil (foto) | 5 rijen dubbele gondels langs Z (gangen 2 m), twee blokken met een dwarsgang, kopstellingen van 0,6 m |
| kopstelling | lokale sterkedrank met houten kistjes, houten zijpaneel 'U Castelmoron sur Lot', bord 'Chips / Biscuit apéritif …'; links chips/apéro, rechts frisdrank (foto) | zuidkant van rij 0 aan de achtergang (punt `kopstelling-lokaal`) |
| vers | grote toonbank slagerij/charcuterie/traiteur, kleine vistoonbank (plan); boulangerie/viennoiserie (etiket) | langs de achtergevel: slager 11 m, vis 3 m, broodrek en viennoiserie in de zuidwesthoek |
| rest | — | koelwand (zuivel, kaas) langs de westgevel, groenterek + 2 eilanden bij de ingang, 2 diepvrieskisten, drankwand langs de tussenwand, 3 kassa's + 2 zelfscan voor de uitbouw (uitgang via de uitbouw naar de schuifdeuren) |

```
   (van boven, noorden boven: west links, zoals de plattegrond hierboven)
          deuren (nis)          uitbouw (glas): uitgang langs de pui naar de deuren
   X=23,5 +------+---------------------------------------------------------+  Z = 17
          | groen|<- ingang                    zelfscan  K3 K2 K1  deur  |
          | rek  |                                                       | drank-
          | koel |      eiland eiland    [r4] [r3] [r2] [r1] [r0]        | wand
          | wand |                       ----- dwarsgang (Z -1..1) ----- |
          | (W)  |   diepvries x2        [r4] [r3] [r2] [r1] [r0]        |
          |      |                         kopstelling sterkedrank ^     |
          | [brood/viennoiserie] [vis 3 m] [ slager / charcuterie / traiteur 11 m ]
          +------+---------------------------------------------------------+ X=-0,5  Z = -17 (achtergevel)
                                                                    reserve ->
```

Knopen: `binnen-vast` (alles binnen behalve wanden, vloer en dak: verbergen als je buiten bent), punten `kassa-1..3` (de kassière, kijkt naar de
band), `zelfscan`, `toonbank-slager`, `toonbank-vis`, `bakkerij` (klant voor de toonbank, kijkt ernaar), `groente`, `kopstelling-lokaal`, `binnen`.
Botsing: elke stelling, toonbank, kist, kassa en de tussenwand een eigen doos in `botsing`; de vloer blijft `loopvlak`.

Zuinig: geen losse producten, alleen beschilderde stroken per stellingvak (gondelzijde = één vlak per vak van 1,33 m; telefoon 2,66 m). Het interieur
heeft een eigen atlas `binnen.png` (1024², telefoon 512²): de buitenatlas mag niet boven 1024 (optimaliseer.mjs schaalt terug) en had geen plek.
Omdat `binnen-vast` toch een eigen mesh is, kost dat geen extra tekenopdracht. Telefoon: geen aparte `.binnen.tel`, maar een vereenvoudigd
interieur in dezelfde `.tel.glb` (geen naamborden behalve de gedocumenteerde, geen kassapalen/schermen, geen werkbank, LED-lijnen als één vlak,
effen vloer en dak): + 570 driehoeken en + 0,1 MB textuurgeheugen; een apart bestand zou een extra download en laadcode in `src/` vragen.

| | pc vóór (e8785c9) | pc nu | telefoon vóór | telefoon nu |
|---|---|---|---|---|
| driehoeken (zichtbaar) | 1.048 | 2.134 (binnen 894) | 510 | 1.080 (binnen 558) |
| tekenopdrachten | 4 | 5 | 4 | 5 |
| texturen | 1024² + glas 256² | 1024² + binnen 1024² + glas 256² | 512² + 128² | 512² + 512² + 128² |
| GPU-geheugen texturen (schatting omzetten.mjs) | 0,75 MB | 1,41 MB | 0,19 MB | 0,35 MB |
| bestand | 136 kB | 231 kB | 61 kB | 108 kB |

## Bouwen en kijken

```
python -I tools/dam/haal_ortho.py <meet> 44.40140 0.49965                    # luchtfoto
MODEL=1 python -I tools/uexpress/ortho_spel.py <meet> -40 75 -25 60 0.125    # luchtfoto in model-assen met omtrek en delen erop
sh tools/uexpress/bouw.sh <werk> <node_modules> <meet>                       # atlas + binnen.png, Blender pc + tel, meshopt, KTX2
node E:/games/slot.cjs uexpress -- node tools/uexpress/kijk.cjs <uit> [pc|tel]
python -I tools/dam/vergelijk.py <uit> <blad.jpg> <ref>                        # ref/fotos/boven.jpg = ortho_spel.py met het kader van 'boven'
```
LiDAR (alleen oud maaiveld): `python -I tools/dam/haal_lidar.py <meet> 500816 500967 6370040 6370181 winkel 0500_6371`.
