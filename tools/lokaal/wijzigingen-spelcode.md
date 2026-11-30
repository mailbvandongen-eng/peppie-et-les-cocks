# Lokale wijzigingen in de spelcode (`src/`)

Alles wat wij lokaal in de spelcode hebben aangepast. Dit wordt de lijst voor de pull request: per onderdeel beslist Bob ja of nee.
Regel R20: een wijziging die hier niet staat, bestaat niet. Basis: Bobs `main` op commit `b78a06d` (versie 30-11, 02:16), lokaal binnengehaald op 30-11; onze wijzigingen liggen er ongecommit bovenop.

| # | Datum | Wat | Waarom (Paul) | Bestanden | Testen | Status |
|---|-------|-----|---------------|-----------|--------|--------|
| 1 | 30-11 | Vakantieboot (AM 780) afgemeerd aan de rechter steiger; hulpvormen verborgen | "leg de boot aan de steiger waar nu de tent staat" | `src/spullen.js` (laden + blok 3b) | Vrij rondlopen → rechter steiger | klaar, door Paul gezien |
| 2 | 30-11 | Tent naar de linker steiger, naast de boom, opening naar de picknicktafel | idem | `src/spullen.js` (blok 3) | Vrij rondlopen → linker steiger | klaar |
| 3 | 30-11 | Spullen op de steiger 3,5 cm omhoog: op de bovenkant van de planken (het dek is 7 cm dik rond `.dek`) | madenbakje zat in het hout | `src/spullen.js` (`DEK`) | madenbakje op de linker steiger van opzij bekijken | klaar |
| 4 | 30-11 | Zak pellets, halibutfles en schep naast de grote zwarte bak op de middelste steiger | "zak pellets naast de grote zwarte bak" | `src/spullen.js` (blok 2) | middelste steiger, links bij de bak | klaar |
| 5 | 30-11 | Drank staat op de bodem van de (nieuwe, holle) Scotty-bekerhouder | "drankjes 4 cm lager; maten van de Scotty-houder van 12bb.eu" | `src/bellyboat.js` r. 128-132; `assets/boten/*.glb`; `tools/boten/bellyboat.py` | bellyboat-missie, kijk naar de houder links | klaar, gecontroleerd |
| 6 | 30-11 | Wit afdekzeil opgevouwen op het gras tussen zwembad en middelste steiger; zelf uitklappen en weer opvouwen | "het witte zeil … opgevouwen … zelf uit kunnen klappen" | `src/spullen.js` (blok 5), één regel in `src/main.js`; `assets/spullen/afdekzeil-uitklap.glb` | Vrij rondlopen → naast het pak → knop | in aanbouw |

## Nog te bouwen (lokaal, in de wachtrij)

Zie `tools/asset-manager/wachtrij.md` en `tools/backlog.md`.

## Gevonden fouten in bestaande code (nog niet aangepast)

| Wat | Waar | Voorstel |
|-----|------|----------|
| Molen van de normale hengel zakt niet onder de hengel; slinger aan de verkeerde kant | `src/hengel.js:32` (het blok staat achter `//`) | in de greepbank staat hoe het goed is (R10) |
| Wie na een gevecht wordt teruggezet aan de picknicktafel, zit op de grond naast de bank | `src/main.js:112-115`, `src/vechten.js:96` | heuphoogte meten als de zithouding staat, of laten teruglopen |
| Spelers staan 3,5 cm in de steigerplanken (zelfde oorzaak als nr. 3) | `src/domein.js:250` (`DEK` is het midden van de plank) | nog niet nagemeten |

## Bijgekomen op 30-11 (na het binnenhalen van Bobs versie)

| # | Wat | Waarom (Paul) | Bestanden | Getest |
|---|-----|---------------|-----------|--------|
| 7 | Zwembad: rol van de afdekking naar de andere korte kant (lichtblauw, witte steunen); trap met vier treden en een RVS-leuning in plaats van het laddertje; de robot keert vóór de trap | foto `voorbeeld/zwembad.JPEG` | `src/domein.js` (zwembad), `src/spullen.js` (robot) | laadt zonder fouten; nog niet op beeld bekeken |
| 8 | Dragen (krat e.d.): het achteroverleunen telde elk beeld op zodat de rug brak; nu één keer leunen, en weer recht na het neerzetten | "mijn personage breekt zijn rug als ik een krat oppak" | `src/main.js` (stapVrij, dragen) | gemeten: rug blijft op 12° staan (was oplopend) |
| 9 | Terugzetten aan de picknicktafel: eerst een schone zithouding, dan pas de heuphoogte meten | "Wim zit naast de tafel als hij terugkomt" | `src/main.js` (plekken → zet) | gemeten: heup 0,55 m boven de grond, gelijk aan het begin |
| 10 | Picknicktafel is massief voor kippen, teckels, Jan en Nicole | "Nicole loopt door de tafel" | `src/main.js` (`W.inTafel`, `mag`) | laadt; nog niet op beeld bekeken |
| 11 | **Grepen uit de greepbank in het spel.** De greepcode staat nu in `src/grepen.js` (de greepbank gebruikt hetzelfde bestand). Het spel laadt `assets/grepen.json`; `W.houd(m, item, pad, handeling)` legt een voorwerp in de hand en sluit de vingers. Staat een voorwerp niet in het bestand, dan blijft het oude gedrag. Uit te zetten met `?grepen=uit` in de adresbalk. Nu aangesloten: de voerschep (`src/spullen.js`), het flesje en het blikje in de hand van iedereen die staat, drinkt of proost (`src/leven.js`). | "we moeten toch zien of het werkt"; "niet voor de schep alleen" | `src/grepen.js` (nieuw), `src/main.js`, `src/spullen.js`, `src/leven.js`, `tools/greepbank/grepen.js` (verwijst door) | gemeten in het spel: schep: handpalm 1,9 cm van de greep; flesje van Dave: handpalm op het glas (3,2 cm van de as), 10,9 cm boven de bodem; geen fouten. Nog niet op beeld bekeken. |

### Nog niet aangesloten op de grepen (en waarom)

| Wat je vasthoudt | Waar in het spel | Waarom nog niet |
|---|---|---|
| Krat, stoelen, emmer, tafeltje (dragen met twee handen) | `src/main.js` (dragen), `src/fysica.js` | het spel bouwt of schaalt deze zelf (`vorm("krat", 0.4)`); eerst ware grootte in het bestand, dan de greep |
| Hengel en meervalhengel | `src/main.js` (hengel in de hand, bellyHengel) | hengel en molen worden door het spel op maat getrokken; de grepen bestaan en slagen in de greepbank |
| Blikje van de dronepiloot, afstandsbediening, schepnet, Deeper | `src/main.js` | door het spel zelf gebouwd, staan niet in de greepbank |

### Later op 30-11

| # | Wat | Waarom (Paul) | Bestanden | Getest |
|---|-----|---------------|-----------|--------|
| 12 | **Botten terug naar de stand van de beweging vóór elke stap** (de oorzaak achter nr. 8). three.js schrijft een bot alleen opnieuw als zijn waarde verandert; alles wat het spel daarna aan een bot draait telde op als de beweging op dat bot stilstond. Nu geldt elke bijsturing één beeld. De losse oplossing van nr. 8 is weer weg. | "Jan staat zijn rug te breken, hij kijkt tussen zijn benen door en draait door"; krat | `src/mensen.js` (bij de mixer) | spel laadt, Wim zit goed; Jan zelf niet op beeld gezien |
| 13 | **`zet(..., direct)`: meteen in een houding, zonder overgang**, gebruikt waar iemand gaat zitten en direct daarna gemeten wordt (vervangt de losse oplossing van nr. 9). | "als ik op zitten druk zit ik door de stoel heen"; Wim naast de tafel | `src/mensen.js`, `src/main.js`, `src/zitten.js`, `src/steigertalk.js` | Wim: heup 0,55 m; stoel nog niet getest |
| 14 | Bij een slok komt de opening van het flesje of blikje op de lippen (zelfde plek als in de greepbank). | "het drinken komt op de verkeerde plek van het hoofd" | `src/leven.js` | niet op beeld gezien |

### Backlog wegwerken, 30-11 (deel 1)

Alles hieronder laadt zonder fouten (rooktest); wat op beeld beoordeeld moet worden heeft Paul nog niet gezien.

| # | Wat | Uit de backlog | Bestanden | Getest |
|---|-----|----------------|-----------|--------|
| 15 | Wim drinkt alleen Fristi, ook staand en als hij meeloopt | S14 | `src/leven.js`, `src/main.js` | laadt |
| 16 | Gooien met twee handen: uithalen naar de borst, wegduwen, loslaten, armen strekken na; het ding kantelt rustig in plaats van te tollen | S4 | `src/main.js` (stapVrij), `src/fysica.js` (`haal`, `draagPlek`) | laadt; beweging niet op beeld gezien |
| 17 | Dragen: de handen volgen de plek van dit beeld (liepen een beeld achter, waardoor de armen bij rennen leken mee te zwaaien); wie draagt sprint niet (hooguit 4,2 m/s) | S13 | `src/main.js`, `src/fysica.js` | laadt |
| 18 | Auto's zijn massief (een doos in de assen van de auto, ook als hij schuin staat of verreden is) | S3 | `src/main.js` (`W.botst`) | gemeten: midden van de RAV4 is geblokkeerd |
| 19 | Bellyboten liggen haaks op de linker steiger naast elkaar (lagen door elkaar en door de groene boot); boten botsen en ketsen af (bellyboat en groene boot tegen elkaar en tegen de vakantieboot), de aangemeerde boot krijgt een zetje en dobbert terug | S3 | `src/main.js` (`aangemeerd`, `W.botsBoot`, stapBelly), `src/groeneboot.js`, `src/spullen.js` | laadt; botsing zelf niet op beeld gezien. Geen botsgeluid: er is nog geen echte opname (R24) |
| 20 | Pellets die op het land vallen blijven liggen (tot 60 s); kippen en teckels komen erop af en eten ze op; een teckel die gegeten heeft poept eerder | S1 | `src/spullen.js` | laadt |
| 21 | Bots lopen terug naar hun plek in plaats van te verspringen, en gaan daar weer zitten of staan (Dave uit het torenraam blijft direct) | S2 | `src/main.js`, `src/daveraam.js` | laadt |
| 22 | Schoppen uit loop (voorwaartse trap) en uit ren (gedraaide karatetrap); je loopt door tot de trap klaar is | S6 | `src/vechten.js`, `src/main.js` | laadt; welke trap het mooist is moet Paul kiezen |
| 23 | Drinken: de mond zit 2 cm boven het hoofdbot en 9,5 cm naar voren (het hoofdbot zit op kaakhoogte; eerst kwam de fles op de kin, ook in de greepbank); de fles kantelt verder (1,35 rad) | "hij drinkt door het biertje op zijn kin te zetten" | `src/leven.js`, `tools/greepbank/handelingen.js` | in de greepbank op beeld: de opening zit op de mond (Dave, van opzij) |
| 24 | **Gedrag per asset** (`assets/gedrag.json`, nieuw): elke kip en teckel heeft een eigen aard (trek, van hoe ver, aarzeling, tempo, rennen of lopen, wanneer vol). Elke worp beslist elk dier voor zichzelf; het tempo geldt altijd, niet alleen bij voer. Vervangt de eerste versie van nr. 20, waar het alles-of-niets was. | "veel meer random… niemand of iedereen… niet allemaal dezelfde snelheid… op asset level" | `assets/gedrag.json`, `src/spullen.js`, `src/kippen.js`, `src/teckels.js`, `src/main.js` | laadt (syntax); nog niet in het spel gezien |
| 25 | **Poepen na het eten**: elke 2 tot 5 pellets moet een dier, 2 tot 12 s later; de teckel hurkt en laat een hoopje achter, de kip een klein hoopje; vaak hoorbaar (geluid `poep`, speelt zodra er een echte opname is). Waarden per asset in `assets/gedrag.json` (`poep`). Nicole ruimt alles op. | "ik wil die beesten echt veel meer zien schijten… ook hoorbaar" | `assets/gedrag.json`, `src/spullen.js`, `src/teckels.js` (`drolOp`), `src/main.js` (geluidslijst) | laadt (syntax); nog niet in het spel gezien; geluid ontbreekt nog |
| 26 | Aangemeerde bellyboten dobberen samen mee met de stroming (± 13 cm langs de oever, een paar graden draaien); waar je uitstapt blijft je boot liggen | "er is stroming, ze mogen wat heen en weer gaan" | `src/main.js` | laadt |
| 27 | Zak pellets vier keer zo groot (inhoud ×4: 62 × 50 × 36 cm open, 62 × 78 × 36 cm dicht). Besluit van Paul; de bestanden zelf zijn groter gemaakt, geen schaal in de code. | "die moet echt 4 keer groter" | `assets/aas/pellets-10kg.glb`, `assets/aas/pellets-10kg-open.glb` | maten nagemeten; nog niet in het spel gezien |
| 28 | De werpmolen hangt onder de statische hengels in de reelhouder: op ware grootte (14 cm), spoel naar de top, slinger opzij (uit de greepbank overgenomen). Het handvat met de reelhouder is stijf: de hengel buigt pas voorbij de molen, de top zakt even ver als voorheen. | "molens zijn nog steeds niet goed"; "als je gaat zitten… staat de molen vast en beweegt de hengel los van de molen" | `src/hengel.js` (`molenOnder`, `buig`) | molen gemeten in het spel (14 cm, onder de hengel, in de reelhouder); het buigen niet op beeld gezien |
| 29 | **Nieuwe molen onder de statische hengels: Penn Spinfisher VII 6500** (assets/hengels/penn-spinfisher.glb; op de telefoon penn-spinfisher.tel.glb). Het bestand heeft vaste assen en de ware grootte (oorsprong = bovenkant molenvoet, +y naar de hengel, +z = open voorkant spoel naar de top, +x = slinger), dus molenOnder meet en schaalt niets meer: alleen neerzetten op de reelhouder (y -0,019, z 0,88 x lengte/3,3) en spiegelen voor een linkshandige (maakHengel heeft daarvoor de optie `links`; de aanroepen in main.js, zitten.js, steigertalk.js en groeneboot.js geven die nog niet door, dus in het spel is elke molen nog rechtshandig). Het oude vis/molen.glb blijft alleen voor de reel bovenop (boven). Vervangt het meetwerk van nr. 28. | de oude molen was zo rond dat je niet zag welke kant de spoel op wees (R10) | src/hengel.js r. 26-36 (molenOnder), r. 41-42 (laden), r. 75-76 (maakHengel) | node --check; greepbank: node tools/greepbank/test.cjs vis/hengel.glb (paul, bob, dave, wim: 16 van 16 goed); beelden uit de testbank; in het spel alleen gemeten (plek en richting), niet bekeken |
| 30 | Vierde plank in de groene boot, doormidden gebroken: twee helften die aan de boorden hangen en naar het midden zakken, met splinters bij de breuk. Tussen de achterste en de middelste bank, net vóór de voeten van wie achterin zit. | "er moet nog 1 plank in de boot maar die moet gebroken zijn… waar het meeste ruimte zit" | `src/domein.js` (maakGroeneBoot) | laadt (syntax); niet op beeld gezien |
| 31 | **Eén vloer voor alles** (`W.vloer`): de steiger, anders een vlak dat boven het gras uitsteekt (tegelrand en terras van het zwembad, het stenen terras: `vlakken` in `src/domein.js`), anders het gras, en daar bovenop wat er los ligt (het uitgeklapte zeil, via `W.extraVloer`). Spelers, bots, kippen, teckels, hoopjes en pellets gebruiken dit allemaal. De bloempotten staan op de tegels. De teckels staan op de grond (stonden 2 cm erboven). Over het zeil lopen geeft het geluid `zeil-stap` (speelt zodra er een echte opname is). | "alles zakt door de stenen rand om het zwembad… je voeten gaan door het zeil, poep en pellets komen eronder… teckels lopen boven de grond" | `src/main.js`, `src/domein.js`, `src/wereld.js`, `src/spullen.js`, `src/teckels.js`, `src/zitten.js` | gemeten in het spel: tegelrand 1,147 m (gras eronder 1,04 tot 1,09), vloer geeft daar 1,147; de vier potten staan op 1,147; geen fouten. Zeil en teckels niet op beeld gezien. |
