# Ingrepen van Paul

Elke keer dat Paul iets moet corrigeren, komt hier een regel bij. Zo zien we of de straat beter wordt.

| Datum | Asset | Wat Paul zag | Stap die het had moeten vangen | Regel |
|-------|-------|--------------|--------------------------------|-------|
| 2026-11-29 | `vis/blik.glb` | Personage staat in een reusachtig bierblikje | 3 Ware grootte | R1 |
| 2026-11-29 | alle personages | Rooie en visser hoeven niet; de vier zijn gelijk, geen instelling per personage | 5 Indelen | R2 |
| 2026-11-29 | alle voorwerpen | Lang niet alles is vast te pakken; alles wat je in het echt tilt moet kloppen | 5 Indelen / 6 Grepen | R3 |
| 2026-11-29 | `vis/hengel.glb` | Normale hengel ontbrak; je houdt hem anders vast dan de meervalhengel | 5 Indelen | R11 |
| 2026-11-29 | `vis/molen.glb` | Molen onder de hengel maar verkeerd om: spoel wijst naar beneden | 4 Uiterlijk | R10 |
| 2026-11-29 | `boten/vakantieboot.glb` | Boot helemaal roze in de testbank (hulpvormen zichtbaar) | 2 Techniek | R5 |
| 2026-11-29 | uitleg | "Voetje" van de molen was onduidelijk | 8 Rapport | R6 |
| 2026-11-29 | handelingen in de bellyboat | Paul zweeft in zithouding boven het water, zonder bellyboat | 7 Handelingen | R12 |
| 2026-11-29 | `boten/blackcat.glb`, `madcat.glb`, `raptor.glb` | Alle personages zitten verkeerd op de bellyboat | 7 Handelingen | R13 |
| 2026-11-29 | `aas/pellets-10kg*.glb` | Zak pellets nog steeds veel te klein, niet op schaal | 3 Ware grootte | R14 |
| 2026-11-30 | `aas/madenbakje-open.glb` | Madenbakje staat niet goed op de steiger (3,5 cm in het hout) | 7 Handelingen (plaatsing in het spel) | R16 |
| 2026-11-30 | `boten/*.glb` | Drank staat ± 4 cm te hoog in de bekerhouder; houder moet de maat van de Scotty-houder hebben | 3 Ware grootte | R1 |
| 2026-11-30 | auto's, boten | Je loopt door de auto's heen; groene boot en bellyboten varen door elkaar | 2 Techniek | R15 |
| 2026-11-30 | voorwerpen voor twee handen | Met twee handen opgepakt, maar met één hand gegooid | 7 Handelingen | R18 |
| 2026-11-30 | drank in de hand | Praatgebaren met beide armen terwijl hij een biertje vasthoudt | 7 Handelingen | R19 |
| 2026-11-30 | `aas/pellets-10kg*.glb` | Voor de derde keer: de zak is te klein. Besluit van Paul: vier keer zo groot (inhoud ×4, dus elke maat ×1,59: 62 × 78 × 36 cm dicht, 62 × 50 × 36 cm open). Mijn narekening (10 kg ≈ 15 liter, de oude maat paste daarbij) woog voor hem niet op tegen hoe het in het spel oogt. | 3 Ware grootte | R14 |
| 2026-11-30 | `vis/molen.glb` | Het model is zo rond dat je niet ziet waar de spoel heen wijst; er moet een echte molen komen (Penn Spinfisher) | 4 Uiterlijk | R10 |
| 2026-11-30 | drinken | De fles kwam op de kin in plaats van op de mond, ook in de greepbank: de controle had dit goedgekeurd | 7 Handelingen | (mond = hoofdbot + 2 cm) |
| 2026-11-30 | kippen, teckels | Bij voeren ging niemand of iedereen, allemaal even snel; ze moeten veel meer poepen | 7b Gedrag | R25 |

## Rondes

| Ronde | Datum | Assets door de straat | Ingrepen van Paul | Opmerking |
|-------|-------|-----------------------|-------------------|-----------|
| 0 | 2026-11-29 | 3 (schep, hengel, blik) + boot | 19 | Eerste opzet, nog voor de straat bestond |
| 1 | 2026-12-01 | 8 (vier waadpakken, gedragen en hangend; `kleding/`) | 0 (nog niet bekeken door Paul) | Zware route, zelf gebouwd op het lijf van elke eigenaar; getest in het spel met `tools/waadpak/proef.js` (waakhond `--eval`) |
| 2 | 2026-12-08 | 31 van Bobs lijst (5-12): hengels, molens, reels, kunstaas, tassen, leefnet, handschoen, SAMLA, regenjas, waadpak, stroom, Scotty, Garmin, wodka (PR #138) | 0 (nog niet bekeken) | Lichte route met nieuwe bouwstenen (`tools/bouwstenen/bs.py`) en één kijkscript (`tools/asset-manager/kijk.py`); grepen automatisch (`test.cjs --maak` zonder recept). Nog niet in het spel |
| 3 | 2026-12-09 | 8 (Barrage du Temple: stuw, centrale, sluis, oevers, elk pc en telefoon; `dam/`) | 0 (nog niet bekeken door Paul) | Zware route (dam ronde 2 en 3), één agent, geen controle-agent (eigen vaste lijst). Verbruik: ± 0,65 M tokens in ± 70 stappen (schatting; de agent ziet zijn eigen teller niet): lezen en foto's ± 0,15 M, bouwen ± 0,25 M, renders, controle en één verbeterronde ± 0,25 M. Zelf gevonden en hersteld: vormen onder een bewegende knoop stonden dubbel verschoven (schuif 4 op X 85); raamband als vierkante tegel (een kwart van de ramen zichtbaar); watermasker vóór het model verborg alles onder y 0 (pijlerneuzen); westhelling benedenstrooms onder het meerwater; dakopbouw 0,2 m te hoog; pijlerblok onder het looppad ontbrak. Ronde 1 had 15 raamstroken geteld: het zijn er 22 (11 paren) |
| 4 | 2026-12-09 | 2 (Barrage du Temple samengevoegd tot `dam/dam.glb` + `.tel.glb`) en 1 geluid (`geluid/stuw.mp3`) | 0 (nog niet bekeken door Paul) | Dam ronde 4-5, één agent, geen controle-agent. Verbruik: ± 0,35 M tokens in ± 60 stappen (schatting): lezen en foto's/video ± 0,12 M, bouwen ± 0,1 M, renders en controle ± 0,13 M. Zelf gevonden: de torenschacht stond boven de kruin tot Z +5,3 waar LiDAR alleen de brug ziet (nu +1,5; de kraan rijdt daardoor over de hele stuw, zoals foto en LiDAR samen laten zien); het standpunt van de cargo-foto was te frontaal (teruggerekend uit de vier torens: `cargo-nauwkeurig`) |
| 5 | 2026-12-09 | 2 (Pont sur le Lot de Castelmoron-sur-Lot, pc en telefoon; nieuwe map `bruggen/`) | 0 (nog niet bekeken door Paul) | Zware route (opmeten + bouwen in één agent, één verbeterronde, geen controle-agent; vaste kijklijst: vorm boog, hangstangen, windverband, balustrade, lantaarns, ligging naast luchtfoto, schaal met Paul, dam + brug samen). Verbruik: ± 0,35 M tokens in ± 55 stappen (schatting; de agent ziet zijn eigen teller niet): lezen ± 0,1 M, opmeten ± 0,08 M, bouwen ± 0,07 M, renders en verbeterronde ± 0,1 M. Hergebruikt uit `tools/dam/`: vormfuncties van dam.py (ingelezen, niet gekopieerd), beton van beschildering.py, meet.py, vergelijk.py; haal_lidar.py en haal_ortho.py kregen een optioneel kader/middelpunt (standaardgedrag gelijk). Zelf gevonden in de verbeterronde: hangstangen te schuin (V van ± 6 m → ± 3 m, 13 → 15 knopen), balustrade te iel (zware palen, dikkere bovenbalk, 7 boogjes per vak), straatbeeldcamera te breed. Open: aantal hangstangen en portalen onder de zijoverspanningen zijn geteld/geschat op foto's (± 1 en ± 1,5 m) |
| 6 | 2026-12-09 | 2 (U Express Castelmoron-sur-Lot, pc en telefoon; nieuwe map `winkels/`) | 0 (nog niet bekeken door Paul) | Zware route, één agent, één verbeterronde, geen controle-agent (vaste kijklijst: ligging naast luchtfoto, voorkant, nis en deuren, laadkant, binnen door het glas, schaal met Paul, dam + brug + winkel samen). Verbruik: ± 0,42 M tokens (schatting; de agent ziet zijn eigen teller niet): lezen ± 0,07 M, bronnen zoeken ± 0,08 M, opmeten ± 0,07 M, bouwen ± 0,08 M, renders/controle/verbeterronde ± 0,12 M (waarvan ± 0,04 M aan een niet opgehelderd kijkerprobleem: maaiveld 15 cm onder de vloer kwam door de binnenvloer heen). LiDAR bleek van vóór de bouw: hoogte uit BD TOPO + schaduwen. Geen gevelfoto en geen binnenfoto te vinden: gevel en binnenindeling geschat (zwak). `tools/dam/haal_lidar.py` kreeg een optionele dalle (8e argument). Verbeterronde: parkeerterrein 5,5 m te ver naar het westen, westrij 5 m verschoven, middenberm licht in plaats van gras |
