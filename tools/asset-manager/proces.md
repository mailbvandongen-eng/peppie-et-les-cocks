# De straat: het standaardproces van de asset manager

Elke asset (nieuw of gewijzigd) gaat door dezelfde stappen. Een stap is pas klaar als de controle erbij gehaald is.
Uitkomst per asset: **goed**, **zwak** (met wat en waarom) of **vraag**.

| # | Stap | Wat | Controle (meetbaar waar het kan) |
|---|------|-----|----------------------------------|
| 1 | **Herkomst** | Staat hij in `assets/bronnen.json` met naam, bron, maker, licentie? Bouwscript of bron terug te vinden? | Geen asset zonder bron (`node tools/assets.cjs`). |
| 2 | **Techniek** | Laadt hij in three.js r187 zonder fouten; driehoeken, bestandsgrootte, texturen (webp, ≤ 1024), geen verouderde extensies; nodes met een naam waar het spel ze nodig heeft; hulpvormen onzichtbaar (R5). | Budget telefoon; consolefouten = 0. |
| 3 | **Ware grootte** | Maten van het echte product opzoeken en vergelijken (R1). Oorsprong en richting logisch (staat op de grond op y = 0, voorkant +Z; boot: waterlijn op y = 0). | Afwijking ≤ 3 % of ≤ 1 cm bij kleine dingen; anders afkeuren. |
| 4 | **Uiterlijk** | Renders (schuin, van dichtbij, op telefoonformaat) naast de referentiefoto's. | Kritische controle door een tweede agent die mag afkeuren. |
| 5 | **Indelen** | Hoe gebruik je het in het echt: één hand, hengsel, twee handen, tegen het lichaam, vis vasthouden, dier oppakken, of niet tillen (met reden en andere handeling). Welke handelingen horen erbij. Hoe botst hij: `botsing` in `assets/bronnen.json` (blok, romp, los, geen met reden; R28). | Past bij R3; twijfel = vraag. Geen model zonder botsing (`node tools/assets.cjs --controle`). |
| 6 | **Grepen** | Automatische greep in de greepbank (testbank → Personages & grepen), bijstellen, opslaan in `assets/grepen.json`. | Eerst `node tools/greepbank/test.cjs --dekking` (R29: alles wat je vasthoudt, ook elke vis, heeft een greep; anders afgekeurd). Dan de numerieke test `tools/greepbank/test.cjs`: vingers niet in het voorwerp, handpalm op het voorwerp, niets door het lijf, pols en elleboog binnen menselijke grenzen, arm kan erbij, voor alle vier de Cocks. |
| 7 | **Handelingen** | Elke handeling afspelen bij paul, bob, dave en wim (R2): begin, midden, eind. | Renders van dichtbij en heel lichaam; kritische controle door een tweede agent. Zitbaar (stoel, fauteuil): `node tools/waakhond/waakhond.cjs --scenario zitten` zonder `zit-stoel`/`door-stoel`/`voet-stoel` (R30), anders afgekeurd. |
| 7b | **Gedrag** (alleen levende assets) | Zijn regel in `assets/gedrag.json`: waar hij op afkomt, trek, aarzeling, tempo, wanneer hij genoeg heeft, als bereik per asset (R25). | Tien keer de prikkel geven: de groep reageert gespreid, nooit nul en nooit allemaal; geen twee dieren even snel. |
| 8 | **Rapport** | Per asset: status, plaatjes, link naar de testbank, gevonden fouten in de spelcode (R20), open vragen. | — |
| 9 | **Leren** | Elke ingreep van een mens: (a) regel in `regels.md` voor de hele klasse, (b) testgeval in `gevallen.json` (wat was fout, wat is goed), (c) regel in `ingrepen.md`. Daarna de hele klasse opnieuw door stap 6–7. | De controle-agent moet oude gevallen voortaan zelf afkeuren. |

## Wanneer is de straat volwassen?

We houden in `ingrepen.md` per ronde bij hoeveel assets er door de straat gingen en hoe vaak een mens moest ingrijpen.
Als dat een paar rondes achter elkaar (bijna) nul is, mag de asset manager een nieuwe asset zelfstandig goedkeuren
en hoeft een mens alleen nog te kijken als de straat zelf twijfelt.

## Gereedschap

- Testbank: `tools/testbank.html` (Assets / Personages & grepen), lokaal op http://127.0.0.1:8080/tools/testbank.html (start de server met `python tools/lokaal/server.py`).
- Greepcode: `tools/greepbank/` · grepen: `assets/grepen.json` · numerieke test: `tools/greepbank/test.cjs` · alle tilbare voorwerpen: `tools/greepbank/alles.cjs`.
- Testen altijd zuinig en op lage prioriteit (R22): de twee scripts doen dat vanzelf (zuinige testbank `testbank.html?zuinig=1&wie=paul,wim`,
  Chrome op "below normal" en de helft van de kernen via `tools/greepbank/rustig.cjs`). Bijvoorbeeld:
  `node tools/greepbank/test.cjs kern --stil` · `node tools/greepbank/test.cjs drank/fristi.glb --personages paul,wim` ·
  `node tools/greepbank/alles.cjs <klassen.json> <uitmap> --pad a.glb,b.glb` · beelden alleen met `--beeld`.
  Eigen scripts: `?zuinig=1&wie=…` in het adres, Chrome starten met `rustig.lanceer(puppeteer, opties)`, en `await window.testbank.teken()` vóór een schermafdruk.
- Catalogus: `assets/bronnen.json` → `node tools/assets.cjs` (alleen in overleg, zie R20/R21).

## Zuinig werken (Paul, 30-11: "1,3 miljoen tokens voor de Kronenbourg is heftig")

Meting van de Kronenbourg-ronde (drie assets): onderzoek 0,10 M · bouwen 0,36 M (188 stappen) · controle 0,10 M · verbeterronde 0,43 M (200 stappen) · tweede controle.
Het bouwen en het verbeteren kosten samen driekwart. Daarom:

1. **Lichte en zware route.** Lijkt de asset op iets wat er al is (fles, blik, doos, zak, stoel)? Dan de lichte route: één agent bouwt met de bouwsteen van die klasse,
   de meetcontrole is een script, en een tweede agent kijkt alleen naar de plaatjes met een vaste lijst. Geen aparte onderzoeksronde, geen verbeterronde tenzij een meting zakt.
   De zware route (onderzoek, bouwen, kritische controle, verbeteren) is voor nieuwe soorten en grote dingen (boot, zwembad, zeil).
2. **Bouwstenen per klasse** in `tools/bouwstenen/`: één script per soort (fles, blik, doos/draagkarton, zak, apparaat met knoppen; er zijn nu: `doos.py`, `pot.py`, `bal.py`, `gereedschap.py` voor steel + ijzeren kop, `draai.py` voor alles wat rond is uit één stuk: bloempot, asbak, kom, beker; gedeelde vormen voor eigen scripts in `vormen.py`) waar je alleen maten, kleuren en etiket invult.
   Een nieuwe fles is dan een regel met getallen, geen nieuw Blender-script. Wie een asset bouwt zonder dat er een bouwsteen voor is, levert de bouwsteen mee.
3. **Gedeeld gereedschap**, niet telkens opnieuw schrijven: één script om te meten, één om te renderen (vaste standpunten, naast een personage), één om een maat uit een foto te halen.
4. **Eerst meten, dan kijken.** Maten, driehoeken, grootte en de greeptest draaien als script; pas als die slagen worden er plaatjes gemaakt en bekeken.
5. **Verbeteren door wie het bouwde**, met de lijst van de controle, in plaats van een nieuwe agent die alles opnieuw moet inlezen. Hooguit één verbeterronde; wat dan nog niet goed is, gaat als "zwak" naar Paul.
6. **Kort rapport**: status, getallen, plaatjes, link. Geen verslag van de weg ernaartoe.
7. Per ronde het verbruik noteren in `ingrepen.md`, zodat we zien of het daalt.
