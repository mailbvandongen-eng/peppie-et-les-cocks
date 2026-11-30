# Openstaand voor de basis (schaal)

Lijst van wat aangepast moet worden zodra de aanpak vaststaat. Nog niets hiervan is gedaan; alles is lokaal.
Bron: schaalonderzoek van 2026-11-29 (39 beweringen nagerekend).

## Maten die niet kloppen met de werkelijkheid
| Wat | Nu in het spel | Echt | Waar |
|---|---|---|---|
| Bierblikje `vis/blik.glb` | ⌀ 12,5 cm × 24,6 cm | ⌀ 6,6 cm × 11,5–16,8 cm | `src/main.js:208`, `:504` |
| Molen `vis/molen.glb` | 21 cm | 15–18 cm | `src/hengel.js:32` |
| Drone | 25 cm (16 % kleiner dan het bestand) | nagaan | `src/main.js:491-492` |
| RAV4 / Vito | 2,22 m / 2,33 m breed | ± 1,86 m / 1,93 m (zonder spiegels) | modellen |
| Schuur | 13,4 × 8,4 m, enkele meters verschoven | kaart: 11 × 6 m | `src/domein.js:172` |
| Toren | 9,6 m hoog (geschat) | nameten | `src/domein.js:145` |
| Zwembad | 10 × 5 m (geschat naar foto) | nameten | `src/domein.js:180` |
| Steigers | 7,6–8,6 m lang, dek 42 cm boven water (naar foto) | nameten | `src/domein.js:245`, `:264-281` |
| Loopsnelheid | 12 km/u, geen wandeltempo | ± 5 km/u wandelen | `src/main.js:258` |

## Wat ontbreekt
- Eén document met eenheid (1 eenheid = 1 meter), assen en nulpunt (wereld, eigen terrein, asset).
- Echte maat per asset in de catalogus, met bron, en een automatische toets.
- Kaart met benoemde plekken (steigers, tentplek, zwembad) in plaats van losse getallen in vier bestanden.
- Ruwe kaartbestanden (IGN) staan niet in de repo: de kaart is nu niet opnieuw te bouwen.

## Later / apart
- Hoogte van het land: haalbaarheid wordt onderzocht (open hoogtemodel IGN).
- Diepte van de rivier: later, via Navionics (eerst nagaan of dat gebruikt mag worden in een openbaar spel).
