# Maatschets Barrage du Temple (ronde 1: opmeten)

Alle getallen staan in `maten.py` (met bron en ± per maat); dit is de uitleg erbij. Meters, hoogtes in m IGN69 (NGF).
Gemeten op 9-12-2026 uit de LiDAR HD-puntenwolk (vlucht 10-08-2021), de IGN-luchtfoto en de naslagfoto's.

## Assenstelsel van het model

- **Oorsprong**: midden van de middelste toren (toren 3 van 5), op de stuwas, op **y = 0 = stuwpeil 39,20 m**.
  We nemen de waterlijn en niet de kruin, zodat het meer in het spel als vlak op y = 0 vanzelf aansluit (zoals bij een boot). De kruin ligt op y = +4,75.
- **+X** langs de stuwas naar het oosten (centrale aan −X, sluis aan +X), **+Y** omhoog, **+Z** bovenstrooms (het meer, de zuidkant). Het water stroomt van +Z naar −Z.
- **Draaiing**: de stuwas loopt op koers 68,8° (t.o.v. het ware noorden). In het spel (x oost, z zuid) ligt +X 21,2° van oost naar het noorden: in three.js `rotation.y = +0.3700` rad.
- **Plaats in het spel**: oorsprong op spel-x = −973,25, spel-z = −1136,06 (44.392153 N, 0.498278 O), berekend met de formules uit `tools/bouw.py`.
  `maten.naar_spel(X, Z)` rekent elk modelpunt om; `maten.y(h)` zet een NGF-hoogte om naar model-y.

## Wat er is (kort)

Van west naar oost: parkeerplaats, **centrale** (machinehal met plat dak in drie delen, lagere aanbouw en schakelstation benedenstrooms, inlaatdek bovenstrooms),
**stuw** (5 pijlers met elk een **toren**, 4 vakken van 20 m met hefschuiven, dienstbrug met rails en portaalkraan aan de meerkant, puntige pijlerneuzen benedenstrooms),
oostoever met de **sluis** (kolk 30 × 5,1 m, schuin op de stuw, bovenhoofd vlak bij de stuwas, hefdeur in het benedenhoofd, bedieningshuisje, gebogen voorhaven bovenstrooms).

**Let op: er zijn 5 torens, niet 4.** De westelijkste staat tegen de centrale aan en valt op de meeste foto's weg achter de centrale of buiten beeld. LiDAR en luchtfoto laten ze alle vijf zien; de ladepeche-foto (crues) ook.

## Peilen

| peil | m IGN69 | model-y | bron | ± |
|---|---|---|---|---|
| stuwpeil (meer) | 39,20 | 0 | LiDAR-waterpunten 39,17–39,25; RGE ALTI 39,0–39,3 | 0,2 |
| benedenpeil | 30,6 | −8,6 | LiDAR 30,1–30,4 in de vakken, 31,6 bij de uitlaat; RGE ALTI 30,9–31,0 | 0,5 |
| kruin (brugliggers, rails) | 43,95 | +4,75 | LiDAR | 0,05 |
| torendak | 57,9 (rand 58,1) | +18,7 | LiDAR | 0,05 |
| centrale, dak | 57,85 | +18,65 | LiDAR | 0,05 |
| fundering/rivierbodem | ± 28,9 | −10,3 | kruin − 15,09 (CFBR) | 1 |

**CFBR 15,09 m tegen Mérimée 10 m**: CFBR geeft de hoogte boven de fundering (kruin 43,95 − 15,09 = 28,9: dat is de rivierbodem onder het benedenpeil van 30,6).
De 10 m van Mérimée is het verval (8,6 m) of de schuifhoogte (± 10 m), afgerond. Allebei dus "goed". Het plan noemde 40 m voor het meer: gemeten is 39,2.
De lengte van 105 m klopt precies: van de buitenkant van pijler 1 tot de buitenkant van pijler 5 is 104,95 m.

## Plattegrond (X, Z)

| onderdeel | X | Z | zeker / geschat |
|---|---|---|---|
| torens/pijlers (hart) | −50,2 · −24,9 · 0 · 24,9 · 49,8 (steek 24,9) | — | zeker (LiDAR ± 0,2) |
| pijler | 4,95 breed | −5,1 … +5,3 (onder de toren) | zeker |
| bovenstroomse pijlerkop | 4,95 → ± 1,5 | +6,5 … +10,5, top 41,2 | lengte zeker, vorm geschat (afgerond) |
| benedenstroomse neus (pijler 2–4) | 4,9 → 1,7 (wig, afgeknot) | −5,1 … −18,8, top van 37,3 schuin naar 31,9 | zeker |
| westpijler (1) | 4,8 breed, loopt door als scheidingsmuur | tot −45,6, top 40,7 tot Z −24, dan schuin naar 31,1 | zeker |
| oostpijler (5) | geleidemuur naar de oever | tot −29,3, top 37,9 | zeker ± 0,5 |
| vakken (4) | 19,95 vrij, midden −37,55 · −12,45 · 12,45 · 37,35 | schuif op Z ≈ 0 | zeker |
| dienstbrug | over de hele stuw | +1,5 … +6,5 | zeker |
| machinehal | −110,0 … −55,5 (54,5) | −15,0 … +2,6 (17,6) | zeker |
| dakdelen | naden op X −91,8 en −73,7 (3 × ± 18,2) | | luchtfoto ± 0,5 |
| tussenstuk hal → toren 1 | −55,5 … −52,5, dak 57,3 | | ± 0,5 |
| aanbouw (benedenstrooms, 2 lagen) | −111 … −93 | −28,5 … −15, dak 49,0 | zeker |
| schakelstation (op het dek) | −93 … −52 | −29 … −16, toestellen 43–45, portalen tot ± 50 | kader zeker, toestellen geschat (foto) |
| benedenstrooms dek (uitlaat) | −124 … −48 | −31 … −15, op 40,6 | zeker |
| inlaatdek | −112,8 … −48,9 | +2,6 … +13,7, op 41,15 | zeker |
| roosterreiniger (portaal op het inlaatdek) | −77,2 … −71,4 | +6,2 … +11,1, top 49,1 | ± 0,5 |
| sluis-kolk | as door (87,16, 0), 14,6° naar −X gedraaid t.o.v. −Z | s 5,7 … 35,5 langs de as | zeker ± 0,5 |
| bedieningshuisje | 90,5 … 97,5 | −27,5 … −19,0, nok 44,9 | ± 1 |
| drijflijn | (−25,7, 7,0) → (−50, 47) → (−87, 116), ± 125 m | | ± 2 |

## Doorsnede stuw (Z, h)

| onderdeel | waarde | bron |
|---|---|---|
| torenschacht | 4,95 (X) × 10,4 (Z, −5,1 … +5,3) tot de kruin; *ronde 4: boven de kruin maar tot Z +1,5 (`TOREN_VOOR_Z`), de brug loopt ervoor langs*; tot 50,5 vol; daarboven alleen de benedenstroomse helft (Z −5,1 … +0,5) tot onder de cabine | LiDAR + foto |
| afgeronde hoek | benedenstroomse bovenhoek van de schacht, straal ± 1,5, loopt door tot het dak | LiDAR/foto |
| cabine | 7,8 (X) × 8,4 (Z −5,1 … +3,3), onderkant 52,8, dak 57,9, overstek 1,4 m aan beide kanten langs de as; benedenstrooms gelijk met de schacht | LiDAR |
| raamband | 54,4 … 56,4 (2 m), stalen roedenramen; aan de zijkanten (W en O) en bovenstrooms, met een smal hoekraam | foto cargo (32 px/m) |
| dakopbouw | 3,0 × 3,9, top 58,15 | LiDAR |
| schuifsponning | sleuf ± 0,8 breed in beide zijwanden van de toren op Z ≈ 0, tot ± 50 | foto, geschat |
| schuif | 19,95 breed, bovenkant 39,02 met een gebogen overstortlip (Z +0,8 → −2,2, h 39,02 → 38,2); hoogte ± 10 (geschat, onder water) | LiDAR |
| schuif t.o.v. stuwpeil | op 10-08-2021 0,2 m onder het peil: er loopt een dun laagje over (zoals op foto zonderzorg-45) | LiDAR |
| dienstbrug | twee langsliggers (Z 1,5–2,5 en 4,0–5,0, top 43,9) met de kraanrails erop, ertussen open; looppad Z 5,0–6,5 op 42,85 met leuning; onderkant ± 42,4 | LiDAR + foto |
| portaalkraan | 7,3 (X) × 5,0 (Z) × 6,0 boven de rails (top 49,9); portaal met lichtgroene cabine en gele arm; stond boven vak 3 | LiDAR + foto cargo |
| woelbak/vloer benedenstrooms | niet zichtbaar (onder water, geen LiDAR-punten op water); vlak op ± 28,9 aanhouden | geschat |

## Centrale

| onderdeel | waarde | zeker/geschat |
|---|---|---|
| machinehal | 54,5 × 17,6, plat dak 57,85 (16,7 boven het inlaatdek, 17,25 boven het benedenstroomse dek) | zeker |
| dak | drie gelijke delen (± 18,2), lage opstand op de naden; dakrand ± 0,2 hoger | luchtfoto |
| bovenstroomse gevel | 22 hoge raamstroken (1,0 × 11,3) in 11 paren (4 + 4 + 3 per dakdeel, h.o.h. 4,3) tussen lisenen; daarboven 11 liggende ramen onder de kroonlijst; rode roestige damwand van inlaatdek tot water (ronde 2 nageteld) | foto ladepeche-crues en sudouest-2025, ± 15 % |
| benedenstroomse gevel | bovenste rij 12 liggende ramen (4 per dakdeel), middenrij ± 8 kleinere; doorlopende richel op 46,3 (Z −17 … −15); twee regenpijpen op de dakdelennaden | foto centerblog, geschat |
| aanbouw | 18 × 13,5, dak 49,0, twee rijen ramen | LiDAR + foto |
| schakelstation | op het dek 40,6: portalen, schakelaars, trafo's; vakwerkmast voor de gevel (zie foto centerblog) | kader zeker, rest geschat |
| inlaat / uitlaat | inlaatdek 41,15 met roosterreiniger; uitlaat onder het benedenstroomse dek (3 groepen), opwellend water 31,6 | dekken zeker, openingen niet zichtbaar |

## Sluis (eigen as s langs de kolk, s = 0 op de stuwas, + = benedenstrooms)

| onderdeel | waarde | zeker/geschat |
|---|---|---|
| kolk | 30 × 5,1 nuttig (s 5,7 … 35,5), wanden en kades 39,7 (0,5 boven het stuwpeil) | zeker (norm Lot-sluizen 30 × 5,10) |
| verval | 8,6 (stuwpeil − benedenpeil); kolkdiepte ± 10 (39,7 − ± 29,5): dat is de "10 m" uit lijst.md | |
| bovenhoofd | s 0 … 5,7, loopbrug top 40,6, drempel/klapdeur onder water op ± 37,2 | ± 0,5 |
| benedenhoofd | s 37 … 41, portaal/aandrijving tot 43,7 (4 m boven de kade) | LiDAR |
| hefdeur | ± 5,5 × 10,5; dicht: drempel ± 29 tot 39,7. Open: onderkant ± 36,5 (niet gemeten) | **geschat**, video nakijken |
| bedieningshuisje | ± 7 × 8,5, vloer 39,8, nok 44,9, zadeldak; vakwerkmast ernaast | ± 1 |
| voorhaven bovenstrooms | gebogen kanaal naar het zuidoosten, 12–15 breed, meerpalen; scheidingsdam tussen rivier en voorhaven (X 54 … 84) kruin 41,2 | ± 1; zuidelijk deel buiten de LiDAR-dalle |
| uitvaart benedenstrooms | kanaal ± 8 breed naar de rivier, uitmonding bij X ± 70, Z −52 | ± 1 |

## Oevers, dijken, wegen

- **Westoever bovenstrooms**: kade op 41,2 (X −114 … −96), met een loodrechte damwand het water in.
- **Westoever benedenstrooms**: beklede helling 1 : 1,2 van 41,2 naar 32,5, voetpad (berm) ± 4 breed op 32,5–34,8, dan het water (dwarsprofiel in `WESTTALUD_BENEDEN`).
- **Oostoever benedenstrooms**: stortsteen 1 : 3,4 van het water (32,9) naar 40,0 (X 74 → 98 op Z −70); grijze breuksteen langs de sluisuitmonding.
- **Maaiveld**: west (parkeerplaats, toegangsweg van het westen) 40,5; oost (verhard terrein met een lus-weg rond het sluishuisje) 39,7.
- **Drijflijn**: van de kop van pijler 2 schuin het meer in naar de westoever, licht gebogen, ± 125 m, drijvers ± 0,4 hoog.

## Tekeningen

Gemaakt met `tekening.py` uit `maten.py`, met de LiDAR-punten (grijs) en de luchtfoto eronder als controle; staan niet in de repo (scratchpad):
`plattegrond.png`, `aanzicht.png` (vanaf het meer), `doorsnede.png` (loodrecht op de as) en `sluis.png` (lengtedoorsnede kolk).

## Herhalen

```
pip install "laspy[lazrs]" pyproj requests numpy pillow
python -I tools/dam/haal_lidar.py <meetmap>     # alleen het stukje rond de dam uit de COPC-dalle (HTTP-range, ± 270 000 punten, enkele MB)
python -I tools/dam/raster.py <meetmap>         # naar spelcoördinaten (spel_pts.npz) + bovenaanzicht
python -I tools/dam/haal_ortho.py <meetmap>     # luchtfoto zoom 19 (zoom 20 bestaat hier niet) → ortho_lokaal.png
python -I tools/dam/beeld.py <meetmap>          # meetplaatjes (bovenaanzicht, aanzichten) in modelassen
python -I tools/dam/torens.py <meetmap>         # torens over elkaar gelegd: doorsneden en plakken per hoogte
python -I tools/dam/tekening.py <meetmap> <uit> # de maatschetsen
```
`meet.py` heeft de hulpfuncties (laden, omrekenen naar X/Z, doorsnede als plaatje). Ruwe downloads blijven buiten de repo.

## Open voor ronde 2

1. **Hefdeur sluis**: hoe hoog hij opengaat is niet gemeten (LiDAR zag hem dicht). *Ronde 4: op de video (storyboard) nagekeken: onderkant open ± 35,2 (± 1,0), zie `HEFDEUR_OPEN_ONDERKANT`.*
2. **Raamritme centrale** komt uit twee schuine foto's (± 20 %). *Ronde 2, nageteld op sudouest-2025 en ladepeche-crues: 22 raamstroken in 11 paren (4 + 4 + 3 per dakdeel) en 11 liggende ramen erboven, niet 15 (zie `HAL_PAREN` in maten.py).*
3. **Westelijke toren (1)** is met LiDAR gemeten als gelijk aan de andere; hoe hij precies aan de centrale vastzit (tussenstuk op 57,3) is ± 0,5.
4. **Schuifhoogte en alles onder water** (drempel, woelbak, onderkant schuiven) is geschat; in het spel niet zichtbaar.
5. **Stuwpeil**: het officiële normale peil van EDF niet gevonden; 39,2 is de meting van 10-08-2021 en RGE ALTI geeft hetzelfde. Het spel gebruikt bij het huis mogelijk een andere waterhoogte: bij het plaatsen model-y 0 op het spelwater zetten.
6. **Bovenstroomse voorhaven** van de sluis valt voor een deel buiten de LiDAR-dalle (0500_6370); de dalle 0500_6369 heeft de rest als dat nodig is.
