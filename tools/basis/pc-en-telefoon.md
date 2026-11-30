# Twee standen: vol (pc) en beperkt (telefoon)

Afspraak van Paul (30-11): **op de pc draait het spel in volle kwaliteit, op de telefoon in een aangepaste, lichtere stand.**
Dit document legt vast wat er al is (van Bob, in de spelcode) en wat wij daarop willen bouwen. Lokaal; nog niet voorgesteld aan Bob.

## Hoe het nu werkt (Bobs code)

Het spel kent al twee standen. De keuze gebeurt op één plek:

- `src/main.js:34`: `const telefoon = matchMedia("(pointer: coarse)").matches;`
  Een toestel met een aanraakscherm als hoofdbediening is "telefoon"; al het andere is "pc". Er is geen tussenstand en geen handmatige keuze.

Wat de telefoonstand nu al lichter maakt:

| Onderdeel | Pc (vol) | Telefoon (beperkt) | Waar |
|-----------|----------|--------------------|------|
| Schermresolutie | tot 2× | tot 1,5× | `src/main.js:38` |
| Randverzachting | aan | uit | `src/main.js:37` |
| Kippen | 18 | 13 | `src/main.js:155` |
| Spiegeling in het water | 60 % van het scherm, verzacht, elk beeld | 45 %, niet verzacht, om het andere beeld | `src/water.js:13, 54-57` |
| Bomen: afstand waarop het volle model wordt getoond | 100 % | 70 % (verder weg een plaatje van de boom) | `src/natuur.js:51` |
| Waterplanten | om de 2,4 m | om de 3,2 m | `src/planten.js:26` |
| Vissen | bereik 40 m, 260 losse, 30 per school | 34 m, 200, 22 | `src/vissen.js:35` |
| Texturen van de personages | 1024 | 512 (scheelt 4× geheugen) | `src/mensen.js:43` |

Wat voor beide standen gelijk is (dus ook de pc krijgt het lichte bestand):

- De modellen zelf: er is van elk model maar één bestand. In Bobs ronde "Lichter voor de telefoon" (commit `f17e05c`, 29-11) zijn de Vito
  (een derde van de driehoeken), de esdoorns (texturen 512) en het geluid (muziek als gewone audio, achtergrond mono) voor iedereen lichter gemaakt.
- Alles wordt bij de start geladen; er wordt niets later bijgeladen.
- Schaduwen staan in beide standen aan (`src/main.js:38`).

Testgereedschap van Bob: `tools/telefoon.cjs` (bellyboat-missie op iPhone-formaat, liggend en staand) en het telefoonformaat in `tools/testbank.html`.
CLAUDE.md punt 4: elk resultaat ook op telefoonformaat bekijken.

## Toestellen waar het op moet draaien (Paul, 30-11)

| Toestel | Rol |
|---------|-----|
| Pc | volle stand, niets inleveren |
| iPhone 16 Pro Max | ruim; beperkte stand, kan waarschijnlijk meer aan |
| iPhone 11 en 12 | ijkpunt voor de beperkte stand |
| Oude iPhone SE (bouwjaar nog onbekend) | zwakste toestel: mag niet vastlopen |

## Wat wij erop willen bouwen

1. **Twee uitvoeringen per zware asset** (asset manager, regel R17): de volle voor de pc en een lichte voor de telefoon
   (minder driehoeken, kleinere texturen, binnenwerk weggelaten of apart). Nu betekent "lichter voor de telefoon" dat ook de pc het lichte model krijgt.
   Naamgeving nog af te spreken, bijvoorbeeld `model.glb` (vol) en `model.tel.glb` (beperkt), beide in de catalogus.
2. **Het spel kiest het bestand** op dezelfde plek als nu (`telefoon` in `src/main.js:34`): één schakelaar, geen nieuwe.
3. **Later laden wat je nog niet ziet**: het interieur van de vakantieboot bij het instappen, de auto's bij de parkeerplaats.
4. **Een budget met getallen** (driehoeken in beeld, geheugen, laadtijd) als harde controle in stap 2 van de straat. De getallen komen uit een meting
   op de toestellen hierboven; die meting is nog niet gedaan.
5. **Drie in plaats van twee standen?** Open vraag: de iPhone 16 Pro Max kan veel meer dan een oude SE, maar valt nu in dezelfde stand.

## Wat nog niet vaststaat

- Hoe zwaar het spel nu op een echte telefoon is: niet gemeten (beelden per seconde, geheugen, of Safari de pagina sluit).
- Punt 2, 3 en 5 zitten in Bobs spelcode: dat wordt een voorstel aan hem, wij bouwen het niet zelf.
- De assets die nu lokaal gebouwd worden (vakantieboot 65.000 driehoeken, bekerhouders 3.900 per bellyboot, portofoons, Garmin, Kronenbourg, stoel)
  hebben nog alleen een volle uitvoering.
