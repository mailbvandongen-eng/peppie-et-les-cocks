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
| geen | gevelbekleding, kleur, pui, deuren, logo-plek: **geschat** naar de huisstijl | — |

## Plattegrond (model-assen: +Z = voorkant naar het NNW, +X = WZW, oorsprong midden hoofdgebouw op de vloer)

```
            N N W  (parkeerterrein, RD 225)
   X=23,7      20,8        4,5 0,7               -15,6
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
- Uitbouw voor de ingang 16 × 4,45 m, 4,6 m hoog, glas over bijna de hele noordkant en aan de nis.
- Nis 7,1 × 4,4 m met overkapping op 3,4 m; schuifdeuren 2 × 1,2 m (2,5 m hoog) met een vaste ruit van 1,2 m aan elke kant.
- Parkeerterrein: één dubbele rij aan een smalle middenberm (Z 32,6-33,5), vakken 2,5 × 4,6-5,2 m, een rij langs de westrand,
  een gearceerd voetpad langs de gevel naar de ingang. In het model: X -22 tot 58,5, Z 17,4 tot 45 (stoeprand). Het tankstation en de
  wasstraat (oostelijker, aan de inrit) zitten er niet in: dat is een eigen asset (voorstel).

## Binnen (voorbereiding interieur)

Geen binnenfoto en geen plattegrond gevonden (zie scratchpad `uexpress/binnen/lijst.md`). Gebouwd: schil met wanden van 0,30 m,
binnenvloer op y 0, plafond op 4,5 m (uitbouw 3,6 m), plat dak erboven, echt glas. Geschat (in `maten.py`): verkoop aan de westkant
(X -1,3..23,4, ± 841 m² + uitbouw ≈ 885 m², past bij DREAL), reserve/koelcellen/kantoor aan de oostkant bij de laadkant, kassa's direct
achter de ingang (noordwesthoek), geen kolommen (spanten onbekend).

## Bouwen en kijken

```
python -I tools/dam/haal_ortho.py <meet> 44.40140 0.49965                    # luchtfoto
MODEL=1 python -I tools/uexpress/ortho_spel.py <meet> -40 75 -25 60 0.125    # luchtfoto in model-assen met omtrek en delen erop
sh tools/uexpress/bouw.sh <werk> <node_modules> <meet>                       # atlas, Blender pc + tel, meshopt, KTX2
node E:/games/slot.cjs uexpress -- node tools/uexpress/kijk.cjs <uit> [pc|tel]
python -I tools/dam/vergelijk.py <uit> <blad.jpg> <ref>                        # ref/fotos/boven.jpg = ortho_spel.py met het kader van 'boven'
```
LiDAR (alleen oud maaiveld): `python -I tools/dam/haal_lidar.py <meet> 500816 500967 6370040 6370181 winkel 0500_6371`.
