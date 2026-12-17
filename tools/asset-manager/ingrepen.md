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
| 2 | 2026-12-05 | 6 (Marlboro-pakje en -slof, tennisbal, eierdoos, lege en volle jampot; `spullen/`, `eten/`) | 0 (nog niet bekeken door Paul) | Lichte route met nieuwe bouwstenen (`tools/bouwstenen/`: doos, pot, bal) en gedeelde controlebeelden (`kijk.cjs`); de eierdoos is een eigen script. Eén agent, geen tweede controle-agent (Paul: geen subagents) |
| 3 | 2026-12-05 | 5 (riek, schop, schep, hark, schoffel; `spullen/`) | 0 (nog niet bekeken door Paul) | Lichte route met een nieuwe bouwsteen (`tools/bouwstenen/gereedschap.py`: steel + ijzeren kop, elk gereedschap een spec van een paar regels); `kijk.cjs` kan nu meerdere voorwerpen naast elkaar en dichtbij op een knoop (`schuin@punt*4`). Eén agent, geen subagents |
| 4 | 2026-12-05 | 3 (vaste telefoon S63 met losse hoorn, asbak, bloempotje; `binnen/`, `spullen/`) | 0 (nog niet bekeken door Paul) | Lichte route met een nieuwe bouwsteen (`tools/bouwstenen/draai.py`: alles wat rond is uit één stuk, met inkepingen en stapelen) en gedeelde vormen (`vormen.py`) voor het eigen telefoonscript; `kijk.cjs` kan een stapel tonen (`pad*4`). Keuzes zelf gemaakt (Paul: "doe maar gewoon wat"). Eén agent, geen subagents |
| 5 | 2026-12-06 | 2 (reddingshelikopter EC145 "Dragon", pc en telefoon; `luchtvaart/`) + 1 geluid | 0 (nog niet bekeken door Paul) | Zware route (nr. 27), één agent, geen subagents. Verbruik: ± 0,45 M tokens in ± 100 stappen (schatting; de agent ziet zijn eigen teller niet): zoeken (Sketchfab, maten, foto's, geluid) ± 0,1 M, bouwen ± 0,25 M, eigen controle met een vaste lijst en verbeteren ± 0,1 M. Zelf gevonden en hersteld: links en rechts verwisseld (gespiegelde opschriften; staartrotor en lier aan de verkeerde kant), cabine vóór de mast te kort en achterkant niet schuin (gemeten op de zijfoto), opschrift liep over de schuifdeur. `kijk.html` schaalt nu mee voor grote voorwerpen en verbergt hulpvormen; `assets.cjs` neemt een opgegeven `midden` van een blok over |
| 6 | 2026-12-06 | 2 (rivier-reddingsboot Sillinger 470 PRORAID van de sapeurs-pompiers, pc en telefoon; `boten/`) + 1 geluid | 0 (nog niet bekeken door Paul) | Zware route (nr. 28), één agent, geen subagents. Verbruik: ± 0,35 M tokens in ± 75 stappen (schatting; de agent ziet zijn eigen teller niet): zoeken (bronnen SDIS, fiche Sillinger, maten Suzuki, Sketchfab, geluid) ± 0,1 M, bouwen ± 0,15 M, eigen controle met een vaste lijst en verbeteren ± 0,1 M. Zelf gevonden en hersteld: kier in de buis op de boeg (de twee helften stonden niet precies dwars), schroef en stuurwiel draaiden na het inpakken (meshopt verschuift een knoop met vorm naar het midden van de vorm) niet om hun naaf: nu lege knopen met de vorm eronder; breedte van de telefoonversie 3 % te smal (geen punt recht naar buiten op de buis); opschrift van de motor liep om de hoek. Les voor de klasse: een draaiend onderdeel (schroef, rotor, wiel) dat niet symmetrisch is, hoort als lege knoop met de vorm eronder, anders draait het in het spel om het midden van zijn omhullende doos |
| 7 | 2026-12-08 | 31 van Bobs lijst (5-12): hengels, molens, reels, kunstaas, tassen, leefnet, handschoen, SAMLA, regenjas, waadpak, stroom, Scotty, Garmin, wodka (PR #138) | 0 (nog niet bekeken) | Lichte route met nieuwe bouwstenen (`tools/bouwstenen/bs.py`) en één kijkscript (`tools/asset-manager/kijk.py`); grepen automatisch (`test.cjs --maak` zonder recept). Nog niet in het spel |
