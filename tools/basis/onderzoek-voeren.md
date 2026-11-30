# Onderzoek: pellets voeren met de voerschep (S11)

Alleen onderzoek en een voorstel, nog geen code (nacht 30-11 op 1-12). Nu: `OverhandThrow` (bovenhandse worp, `src/main.js:758`)
en de pellets vertrekken op t = 0,42 s (`src/spullen.js:217`). Dat is een slaande beweging, en die klopt niet.

## Eerst iets om te beslissen (Paul)
- De schep in het spel (`spullen/voerschep.glb`, Ultimate Bait Scoop) is **35 cm in totaal, met een handvat van 25 cm** (`tools/voerschep/voerschep.py`).
  Dat is geen "lepel aan een lange steel". Lange voerscheppen bestaan wel: een "pelle d'amorçage" met een steel van 85 cm
  (Decathlon/Carpfuture), of een voerlepel op de steel van het schepnet (1,8–2 m, Fox/Nash "baiting spoon").
- Hieronder staan twee uitvoeringen: **A** voor de korte schep (die er nu is) en **B** voor een lange steel (als die er komt).

## Hoe het in het echt gaat
- Vissers voeren met de lepel vooral **dichtbij en precies**: langs de kant, op een plek die je goed ziet. Met een lange steel
  kom je verder ("spinning on a long stick"); zonder steel gaat het nooit ver (Angling Direct, Fox-productpagina's, carpangler.com).
- Een korte schep gaat **onderhands**: de arm zwaait als een slinger langs het lijf naar achteren en weer naar voren, en de
  schep remt vóór je af. De pellets vliegen eruit omdat de schep stopt, niet omdat je hem loslaat. De hand blijft dicht.
- Met een lange steel gebruik je twee handen en zwaai je **zijwaarts en een beetje omhoog** (zoals een hockeyslag zonder slag):
  de achterste hand aan het eind van de steel bij de heup doet het werk, de voorste hand stuurt.
- Afstand (schatting, geen bron met meetwaarden gevonden): korte schep 4–8 m, steel van 85 cm 10–20 m, netsteel 20–40 m.
  Natuurkunde: 6 m halen bij 40° vraagt ± 7,7 m/s bij het loslaten; met een arm plus schep van ± 1 m is dat ± 8 rad/s.
- Geen onderhandse worp voor één pellet: een volle schep spreidt op het water tot een vlek van ± 1–2 m.

## Voorstel A: korte schep, één hand (rechts; bij Wim gespiegeld)
Maten voor een man van 1,80 m, in de assen van het personage: x = rechts, y = hoogte boven de vloer, z = vooruit, in meters.
Gemaakt van een staande houding (`Idle_Loop` voor benen en romp) plus armsturing langs een vast pad.

| t (s) | houding | rechterhand (pols) | schep | voeten en romp | linkerhand |
|---|---|---|---|---|---|
| 0,00 | klaar | (0,22, 0,95, 0,25) | bakje plat, open kant omhoog | voeten 30 cm uit elkaar, links 20 cm voor | los langs het lijf |
| 0,00–0,35 | terugzwaai | via (0,24, 0,78, 0,00) naar (0,22, 0,85, −0,30) | pols naar achteren geknikt (± 30°) zodat er niets uitvalt | romp 15° naar rechts gedraaid, knieën 5 cm dieper, gewicht op rechts | gaat 20 cm naar voren (evenwicht) |
| 0,35–0,60 | doorzwaai | langs de dij (minstens 15 cm opzij van de dij) naar (0,18, 1,10, 0,42) | blijft plat tot ± 0,55 | gewicht naar het linkerbeen, romp draait terug naar 0° | blijft voor |
| **0,60** | **loslaten** | (0,18, 1,12, 0,45) | snel 35–45° voorover gekanteld, schep remt hard | heup 5 cm naar voren | — |
| 0,60–0,90 | nazwaai | omhoog naar (0,15, 1,35, 0,50), schep wijst naar het doel | leeg | — | zakt terug |
| 0,90–1,40 | terug | naar de klaarstand | plat | rustig staan | los |

- De pellets vertrekken op 0,60 s uit het midden van het bakje (node `schep-midden`), met als snelheid **de snelheid van
  het bakje zelf op dat moment** (verschil van twee beelden), × 0,9–1,1 per pellet en een kleine spreiding. Dan klopt de worp
  altijd met de beweging. Afstand kiezen = de zwaai sneller of trager afspelen (0,8–1,2 ×), niet de pellets harder maken.
- De greep blijft die uit `assets/grepen.json` (`voeren` → `greep`); de stand van het bakje komt van de pols: na `m.arm("R", …)`
  ook `m.buig("DEF-handR", …)` voor de knik (30° naar achteren bij de terugzwaai, 40° voorover bij het loslaten).
- Bestaande bewegingen: niets past precies. Het dichtst bij: **`Farm_ScatteringSeeds`** (1,57 s, zaaien met één hand) uit de
  Universal Animation Library 2 van Quaternius (CC0); staat niet in `bewegingen.glb`. Eerst in de testbank bekijken (niet gezien):
  is het een onderhandse zwaai, dan kunnen romp en benen eruit komen en de arm uit het pad hierboven.

## Voorstel B: lange steel (85 cm of netsteel), twee handen
- Klaar: rechterhand aan het eind van de steel bij de rechterheup (0,25, 0,95, 0,05), linkerhand 40–50 cm verder op de steel,
  schep laag rechts achter (± 0,4 m boven de vloer, 0,6 m achter), romp 30° naar rechts gedraaid.
- 0,0–0,45 s: zijwaarts naar voren en omhoog zwaaien, romp draait 45° mee, gewicht van rechts naar links.
- 0,45 s loslaten: de steel 30–40° boven horizontaal recht vooruit, de schep remt; de linkerhand trekt kort terug (hefboom).
- 0,45–0,9 s nazwaai tot ± 60°, dan terug. Pellets op dezelfde manier: snelheid van het bakje.

## Wat er nieuw nodig is
- Een nieuw zwaaipad in code (A of B), in de plaats van `OverhandThrow` bij het voeren. Geen nieuwe asset voor A.
- Eventueel `Farm_ScatteringSeeds` erbij in `bewegingen.glb`. Let op: het script dat `bewegingen.glb` maakt
  (`tools/mensen/bewegingen.py`, aangeroepen in `tools/mensen/bouw.sh`) staat niet in de repo en de stap staat uit (`if false`).
  De omzetting van botnamen (UAL → `DEF-…`) staat wel in `tools/ubc/bouw.py` (`MAP`).
- Voor B: een lange voerschep als asset (Paul beslist).
- Geluid (R24): het zwiepen is er; pellets die op het water kletteren (een "sproei" van kleine plonsjes) moet erbij.

## Meten of het goed is (met code, elk beeld van 1/30 s)
1. Snelheid van het bakje bij het loslaten 6–9 m/s (A), hoek 35–45° boven horizontaal; er valt **niets** uit vóór 0,55 s
   (kanteling van het bakje < 25°).
2. Landing van het midden van de vlek 4–8 m voor de voeten (A), spreiding 1–2 m; nooit op de steiger.
3. Schep en hand nergens door het lijf (`tools/greepbank/lijf.js`, `lijfVorm(m, { zonder: ["R"] })`): afstand tot de dij
   ≥ 2 cm in het onderste punt van de zwaai, bij Paul én bij Wim (dikker, 1,07 ×).
4. De hand blijft op de greep (afwijking ≤ 1 cm), de voeten glijden niet (≤ 2 cm), totale duur 1,2–1,6 s.
5. Op beeld bekijken van opzij en van achteren, naast een filmpje van iemand die onderhands voert.

Bronnen: angling-advies Angling Times (baiting pole), carpangler.com/bait-spoons, Fox baiting spoon (fishdeal.co.uk),
Decathlon "pelle d'amorçage" 85 cm; cliplijst gelezen uit `UAL1.glb`/`UAL2.glb` (github.com/tilakpatell/tilakverse-assets, CC0).
