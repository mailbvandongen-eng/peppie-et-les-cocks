# Regels van de asset manager

Dit is het geheugen van de asset manager. Elke regel komt uit een ingreep van Paul (of uit een fout die de controle vond)
en geldt voor de hele klasse voorwerpen, niet alleen voor het ene voorwerp waar hij ontdekt is.
Lees dit bestand aan het begin van elke klus en nog een keer vlak voor het afronden: het wordt tijdens het werk aangevuld.

## Algemeen

- **R1. Ware grootte, in het bestand zelf.** Elk voorwerp heeft in zijn eigen bestand de maat van het echte product (1 eenheid = 1 m, onderkant op y = 0).
  Het spel schaalt een model niet meer op maat: geen `recht(...)`, `vorm(naam, lengte)` of `scale.setScalar(...)` om een verkeerde bestandsmaat goed te maken.
  Schalen in het spel mag alleen voor echte verschillen tussen exemplaren (een vis van 40 of 75 cm, een hogere boom, Wim die 7 % groter is).
  Vergelijk met de echte maat (productpagina, foto met een bekende maat) en zet het naast een personage.
  Een bestand dat nog door het spel op maat wordt gebracht, is afgekeurd op stap 3 en gaat eerst terug voor ware grootte, vóór grepen en handelingen.
  *Herkomst: het bierblikje was zo groot dat het personage erin stond; later bleek dat een rij oude modellen ruw veel te groot of te klein is en pas door spelcode op maat komt (Paul, 30-11: "we moeten van het spel laten schalen af").*
- **R2. Vier personages.** Alleen paul, bob, dave en wim. Zij hebben hetzelfde skelet (Wims hand is iets groter). Rooie en de visser bestaan niet meer.
  Geen instellingen per personage: één greep geldt voor iedereen.
- **R3. Alles wat je in het echt kunt tillen.** Niet alleen blikjes: alles wat een mens aan de waterkant logisch optilt, draagt of vasthoudt, moet kloppen.
  Wat je niet tilt (boom, auto, koelkast) krijgt een reden en waar zinvol een andere handeling (deur openen, verslepen).
- **R4. Nooit doen alsof.** Geen vingers door een voorwerp, geen zwevende voorwerpen, geen arm die er niet bij kan. Wat nog zwak is, meld je als zwak.
- **R5. Hulpvormen zijn onzichtbaar.** Loopvlak, botsvorm en watermasker (materiaal `onzichtbaar`) horen nooit in beeld.
  *Herkomst: de vakantieboot was in de testbank helemaal roze.*
- **R6. Vaktermen uitleggen.** Schrijf een regel eerst in gewone woorden (zoals Paul het zegt), daarna pas de vakterm met uitleg.

## Hengels en molens

- **R10. De spoel wijst naar de top van de hengel.** Bij de normale hengel (`vis/hengel.glb` + `vis/molen.glb`, werpmolen) hangt de molen onder de hengel,
  ligt de spoel in de lengterichting van de hengel en kijkt de open voorkant van de spoel naar de hengeltop: de lijn loopt van de spoel recht naar het eerste oog.
  Niet naar beneden, niet naar achteren. De molenvoet (het platte metalen plaatje bovenaan de steel, dat in de reelhouder klemt) zit tegen de onderkant van de hengel;
  de slinger steekt opzij uit (rechtshandig: links; bij Wim andersom).
  Controleer met een close-up van opzij en van onderen naast een echte foto van een molen op een hengel.
  *Herkomst: de molen hing onder de hengel maar met de spoel naar beneden.*
- **R11. Normale hengel is geen meervalhengel.** Normale hengel: hand om de reelhouder, de steel van de molen tussen middel- en ringvinger,
  wijsvinger naar de lijn bij het inwerpen, andere hand op de kolf. Meervalhengel: reel bovenop, handen op reel en voorgreep.

## Zitten en varen

- **R12. Wie zit, zit ergens op.** Een personage in zithouding heeft altijd het ding onder zich in beeld waar hij op zit: bellyboat, stoel, bank van de picknicktafel, boot.
  Nooit een zittend personage dat boven water of boven de grond zweeft. Speelt een handeling zich in de bellyboat af (meervalhengel, drinken in de boot),
  dan zet de greepbank de bellyboat van dat personage eronder, op het water.
  *Herkomst: Paul zweefde in zithouding boven het water, zonder bellyboat.*
- **R13. Goed in de bellyboat zitten.** Het personage zit op het zitje tussen de drijvers, rug tegen de rugleuning, billen op het zitvlak (niet erdoor, niet erboven),
  benen naar voren over de voorkant met de onderbenen in het water; de drijvers zitten naast de heupen, niet door de benen of de armen.
  Leg het naast de echte beelden (`ref/drie-bellyboten.mp4` en de foto's) en controleer het bij paul, bob, dave en wim, elk in zijn eigen boot
  (`boten/blackcat.glb`, `madcat.glb`, `raptor.glb`). Meet: afstand bil–zitvlak ≤ 2 cm, geen lichaamsdeel door een drijver.
  Zit het in het spel zelf fout (`src/bellyboat.js`, `src/main.js`), dan beschrijf je dat in het rapport (R20) en laat je in de greepbank zien hoe het goed is.
  *Herkomst: alle personages zaten verkeerd op de bellyboat.*
- **R14. Een zak van 10 kg is een grote zak.** De zak pellets (`aas/pellets-10kg.glb`, `aas/pellets-10kg-open.glb`) is naast een personage veel te klein.
  Zoek de echte maat van het product op (hoogte, breedte, dikte van een gevulde zak), zet de zak naast een personage en vergelijk met een foto van iemand
  die zo'n zak draagt: je tilt hem met twee handen of op de schouder, niet als een zakje in één hand. Geldt voor alle zakken, emmers en dozen met een gewicht in de naam:
  het gewicht moet bij het volume passen. De open zak is opgerold maar blijft even breed en dik.
  *Herkomst: de zak pellets was na de eerste ronde nog steeds veel te klein.*

- **R15. Wat massief is, kun je niet doorheen.** Elk voorwerp waar je in het echt tegenaan loopt of vaart (auto, boot, bellyboat, tafel, tent, koelkast)
  krijgt een botsvorm: een eenvoudige onzichtbare vorm (node `botsing`, materiaal `onzichtbaar`, R5) die de omtrek volgt, of een vermelding in het rapport
  welke maat de spelcode als botsdoos moet gebruiken. Boten botsen ook tegen elkaar en ketsen dan af zoals rubber tegen rubber, ze schuiven niet door elkaar.
  Controle in stap 2: heeft de asset een botsvorm, en klopt die met de buitenmaat (≤ 5 cm)?
  *Herkomst: je kon door de auto's heen lopen, en de groene boot en de bellyboten voeren door elkaar.*
- **R16. Wat ergens op staat, staat op de bovenkant.** Een voorwerp op een steiger, tafel of plank staat op het zichtbare oppervlak, niet op de rekenhoogte eronder.
  Meet de onderkant van het voorwerp tegen de bovenkant van het hout (≤ 3 mm) en kijk van opzij op ooghoogte van het dek.
  *Herkomst: het madenbakje zat 3,5 cm in de steigerplanken, zodat alleen de rand en het deksel te zien waren.*

- **R17. Pc vol, telefoon aangepast** (uitwerking en wat het spel al doet: `tools/basis/pc-en-telefoon.md`). Op de pc draait het spel in volle kwaliteit; voor de telefoon komt er een lichtere versie. Elke zware asset
  (meer dan ± 20.000 driehoeken of 1 MB) krijgt daarom twee uitvoeringen: de volle, en een lichte voor de telefoon (minder driehoeken, kleinere texturen,
  binnenwerk weggelaten of apart te laden). Meld bij elke asset de driehoeken, de bestandsgrootte en de texturen van beide uitvoeringen.
  Toestellen waar het op moet draaien (Paul, 30-11): iPhone 16 Pro Max (ruim), iPhone 11 en 12 (4 GB geheugen), en mogelijk een oude iPhone SE
  (het zwakste toestel: 2 of 3 GB, afhankelijk van het bouwjaar). De lichte uitvoering wordt dus gemaakt voor de iPhone 11/12, en mag op de SE niet vastlopen.
  De getallen van het budget liggen nog niet vast (wacht op een meting op die toestellen); tot die tijd: zo licht als kan zonder dat je het van dichtbij ziet.
  *Herkomst: Paul, 30-11: "ik wil dat pc in full mode blijft en aangepast voor telefoon".*

- **R18. De handeling past bij de greep.** Wat je met twee handen oppakt (krat, koelbox, zak, stoel), gooi, draag en zet je ook met twee handen neer:
  een worp van onderaf of vanaf de borst met beide handen, geen bovenhandse worp met één arm. Wat je met één hand pakt, gooi je met één hand.
  Elke handeling in de greepbank hoort bij een soort greep; bij het indelen (stap 5) leg je per voorwerp vast welke worp, welk dragen en welk neerzetten erbij hoort.
  *Herkomst: iets wat met twee handen werd opgepakt, werd met één hand gegooid.*
- **R19. Volle handen gebaren niet mee.** Wie iets vasthoudt (bier, hengel, schep), maakt geen praat- of zwaaigebaren met die hand alsof hij leeg is:
  het voorwerp blijft rechtop en rustig (drank morst niet), en gebaren doet hij met de vrije arm. Heeft hij beide handen nodig, dan zet hij het voorwerp
  eerst neer (op een tafeltje, de grond, de bekerhouder) en pakt hij het daarna weer op.
  Controle in stap 7: bij elke beweging die het spel afspeelt terwijl iemand iets vasthoudt (praten, proosten, juichen, schrikken) meten hoe ver het voorwerp
  kantelt (drank ≤ 20° uit het lood, behalve bij drinken) en hoe wild de hand beweegt.
  *Herkomst: iemand stond te praten met armgebaren terwijl hij een biertje in zijn hand had.*

- **R24. Geluid hoort bij de klus.** Elke nieuwe asset of handeling die in het echt geluid maakt (bel, beetmelder, portofoon, plons, klap, dier) is pas af
  met zijn geluid erbij. Eerst kijken wat er al in `assets/geluid/` staat; anders een echte opname zoeken met een vrije licentie (Freesound, Sonniss, Pixabay, Kenney),
  nooit zelf gemaakte piepjes of ruis. Het geluid komt met bron, maker en licentie in het rapport (klaar om in `assets/bronnen.json` te plakken),
  op telefoonformaat (mono, kort, klein bestand). Meld per klus welke geluiden erbij horen, welke er al waren en welke je hebt toegevoegd.
  *Herkomst: Paul, 30-11: "en worden de geluiden dan ook geregeld?"*

- **R25. Gedrag hoort bij de asset, en geen twee dieren doen hetzelfde.** Wat een levende asset doet (waar komt hij op af, hoe graag, hoe snel, van hoe ver,
  wanneer heeft hij genoeg) staat per asset in `assets/gedrag.json` als een bereik [laagste, hoogste]; elk dier krijgt bij het begin zijn eigen vaste waarde daarin.
  Nooit "allemaal tegelijk" of "allemaal even snel": elk dier beslist voor zichzelf, op zijn eigen moment. Een nieuwe levende asset is pas af met zijn regel in dat bestand,
  en de controle kijkt of een groep zich gespreid gedraagt (bij tien keer voeren: nooit nul en nooit allemaal).
  *Herkomst: bij een tweede schep pellets ging er niemand of iedereen, en allemaal even snel (Paul, 30-11).*

- **R26. Een asset staat in de map van wat het ís.** De map is de categorie die je in de testbank en de catalogus ziet. Een molen is geen vis, een stoel geen visspul:
  hengels en molens in `hengels/`, vissen in `vis/`, drank in `drank/`, meubels in `meubels/`. Controle in stap 1: past de asset bij de andere in zijn map?
  *Herkomst: de molen stond in de testbank onder "vis" (Paul, 30-11).*

- **R27. Wat iemand draagt, zit op het lijf en beweegt mee.** Een pet, hoed, bril, band of camera op het hoofd (en zo ook wat aan romp of riem hangt) wordt gepast op het lijf zelf: gemeten op de huid en het haar (de punten die aan dat bot hangen), niet op een vaste maat of alleen het bot. Het hangt aan het bot en beweegt in elke houding mee. Niet zwevend (gat ≤ 1 cm waar het hoort te rusten), nergens doorheen (geen huid of haar door de stof), en op de echte plek: een pet 2-3 cm boven de wenkbrauwen en net boven de oren, klep recht naar voren en iets omlaag; een bril met de glazen voor de ogen, op de neus, de poten over de slapen op de oren. Veranderen de lijven, dan past het zich bij het opzetten opnieuw (`src/mensen.js`: `kopMaat`, `pasDeksel`, `pasBril`). Controle: meet het per personage in staan, zitten, drinken (hoofd naar achteren) en rennen, en kijk van voren, opzij en schuin naast de foto's.
  *Herkomst: de pet van Dave stond na de nieuwe lijven 3 cm naar achteren, met het voorhoofd door de voorkant; Wims bril zat met de poten in zijn hoofd (Paul, 30-11).*

- **R28. Elke asset zegt hoe hij botst, en wie hem in het spel zet, meldt hem aan.** Elk model (`.glb`) krijgt in `assets/bronnen.json` een veld `botsing`
  met één soort. De asset manager vult het in bij elke nieuwe asset (stap 5, indelen), naar hoe het voorwerp in het spel gebruikt wordt:
  - `"blok"`: staat stil, je loopt er niet doorheen (meubel, tafel, tent, koelkast). Met `"kader": [breed, hoog, diep]` in meter, of zonder: dan meet `node tools/assets.cjs` het model.
  - `"romp"`: een boot. Met `"omtrek": [[x, z], …]` in meter in de eigen assen van de boot (het formaat van `W.rompVrij`), of zonder: dan de bolle omtrek van het model
    tussen 0,6 m onder en 0,3 m boven de waterlijn, zoals `vormVan` in `src/main.js`.
  - `"los"`: natuurkunde, om op te pakken (`W.fys`, cannon-es). Met `"vorm": "doos"`, `"massa"` in kg (het echte gewicht) en `"drijft"`; de doos meet de tool.
  - `"geen"`: doet niet mee, met een `"reden"` (een bel aan een hengel, een etiket, iets in de hand, kleding, iets platters dan 25 cm op de grond).
  - `"?"`: nog niet bekend, met `"waarom"`. Geeft een waarschuwing; vraag het na en verzin niets.
  `node tools/assets.cjs` meldt een model zonder `botsing` (of `geen` zonder reden, `los` zonder massa) als fout, en zet de gemeten maten in `assets/catalogus.json`;
  `node tools/assets.cjs --controle` kijkt alleen dat na, zonder browser. Wie de asset in het spel zet, registreert hem met de functies van Bob (PR #42):
  een blok in `W.blokken` (via `W.blokNeem`, of de `blok` van `src/spullen.js`), een boot in de lijst van `W.botsBoot` en `W.rompVrij`, iets los in `W.fys`
  (`LOS` en `GEWICHT` in `src/fysica.js`). Zonder die stap loopt of vaart iedereen er nog doorheen. Controle in stap 5: staat de soort erin, en klopt hij met het gebruik?
  *Herkomst: Paul, 30-11: elk nieuw asset moet automatisch meedoen met "alles heeft een harde kant" (Bob, PR #42), zonder te botsen met Bobs code.*

- **R29. Alles wat je vasthoudt, krijgt een greep die de greepbank toetst, ook een vis.** Een voorwerp dat iemand in de hand neemt (drank, gereedschap,
  hengel, en elke vis die je vangt) heeft grepen in `assets/grepen.json`, gemaakt en getoetst in de greepbank, voor alle vier de Cocks (Paul, Bob, Dave, Wim):
  de handpalm ligt óp het voorwerp (binnen 7 mm, `GRENS.palmZweeft`; bij een knijpgreep de toppen van duim en wijsvinger binnen 3 mm), geen vinger
  er dieper dan 3 mm in, het voorwerp niet in het lijf en het lijf niet in het voorwerp (hooguit 5 mm, `GRENS.lijf`), pols en elleboog binnen menselijke grenzen.
  In het spel meet de waakhond hetzelfde (handpalm binnen 4 cm van wat je vasthoudt, niets meer dan 1,5 cm door het lijf), ook voor een vis (scenario `visVast`).
  Een vis houd je vast zoals vissers dat doen: groot (meerval, karper) horizontaal voor de borst, een handpalm onder de kop of borstvin en een onder de buik;
  een meerval vaak met de duim in de bek; klein en baarsachtig (blackbass) met de duim in de bek, hangend. Welke houding bij welke soort en lengte hoort,
  staat als data in `assets/grepen.json` "vissen" (niet in code); de grepen per model komen uit `tools/greepbank/vis-grepen.js`, de vis legt `zetVis` in `src/grepen.js`.
  Controle in stap 6: `node tools/greepbank/test.cjs --dekking` (zonder browser: elke vis die gevangen wordt staat in "vissen" en heeft grepen voor elke houding;
  anders uitgang 1 en de asset is **afgekeurd**), daarna `node tools/greepbank/test.cjs vis/<model>.glb` (alle handelingen, alle vier) zonder ✗.
  Een nieuwe vis: een rij in "vissen", het model in `tools/greepbank/voorwerpen.js` VISSEN, `--maak vis/<model>.glb`, de toets, en de waakhond `--scenario visVast`.
  *Herkomst: Paul, 2-12: "vissen vasthouden moet ook een verbetering ondergaan. Dat de asset manager dit toelaat snap ik niet." Er was geen enkele visgreep: het zwembad-spel
  legde de vis op twee open handen, de ultralight zette alleen de pols bij de bek. De controle zag het niet, want de greepbank kende geen vissen, `--dekking` bestond niet,
  en de waakhond keek niet naar een vis in de hand (en telde een model met een skelet niet mee).*

- **R30. Op alles waar je op kunt zitten, zitten alle vier de Cocks goed.** Elk zitbaar asset (stoel, klapstoel, monobloc, kuipfauteuil, adirondack,
  en elk nieuw zitmeubel: soort met `stoel`, `adirondack` of `fauteuil` in `W.fys`) wordt getest met Paul, Bob, Dave én Wim (Wim is dikker en langer):
  de onderkant van de billen ligt hooguit 3 cm van de zitting (niet erboven zweven, er niet in zakken, niet ernaast of ervóór);
  niets van de stoel steekt meer dan 1,5 cm in het lijf (geen rugleuning door buik of rug, geen voorrand in de dij, geen poot door de kuit);
  beide voeten staan op de vloer (-2 tot +2,5 cm). De voorkant van het model is +z (R1/stap 3); de zitting meet het spel zelf op het model
  (`zittingVan` in `src/zitten.js`), en iedereen wordt met dezelfde som neergezet (`zetOpStoel`: billen op de zitting met `m.billen`, het midden van het lijf
  boven het midden van de zitting, de rug tegen de achterrand, de voeten met beensturing op de vloer). Een stoel waarbij dat niet klopt, krijgt een knoop
  `zit` of wordt in zijn bouwscript rechtgezet (`tools/meubels/meubels.json`, `extra`), niet een uitzondering per persoon in de code.
  Controle in stap 7: `node tools/waakhond/waakhond.cjs --scenario zitten` (elke soort stoel × alle vier, plus de steigertalk; beelden `zitten-<soort>-<naam>-opzij/voor.png`).
  Een melding `zit-stoel`, `door-stoel` of `voet-stoel` = de stoel is **afgekeurd** tot het klopt.
  *Herkomst: Paul, 2-12: "in steigertalk zit Wim verkeerd op de klapstoel. Asset manager heeft zijn werk weer niet gedaan." De klapstoel stond in zijn bestand
  achterstevoren (de automatische draai in `maak.py` pakte de verkeerde kant), en het spel zette de heup op een vaste 54 cm boven het midden van de stoel:
  Wim zat vóór de zitting, met de rugleuning door zijn lijf, en alle voeten zakten 2-16 cm door de vloer. De waakhond meldde "Wim op de grond, 41 cm erboven",
  maar mat de onderkant van de knie in plaats van de billen; daarom leek het een meetfout en is het afgedaan. Er was geen test die elke stoel met elke persoon afliep.*

## Werkafspraken

- **R20. Spelcode mag lokaal, en elke wijziging wordt genoteerd.** (Paul, 30-11.) Wijzigingen in `src/` bouwen we lokaal alvast; in de pull request
  beschrijven we ze stuk voor stuk en beslist de eigenaar van de spelcode per onderdeel ja of nee. Daarom: houd elke wijziging klein en op zichzelf staand,
  zet er `(lokaal, datum)` bij in de code, en schrijf hem bij in `tools/lokaal/wijzigingen-spelcode.md` (wat, waarom, welke bestanden en regels, hoe je het test).
  Een wijziging die daar niet staat, bestaat niet. `lib/`, `index.html` en de catalogusbestanden blijven dicht zonder opdracht.
- **R21. Committen en pushen alleen als Paul het zegt.** Werk blijft lokaal tot Paul het in het spel heeft gezien en om een pull request vraagt. Altijd op een eigen tak met een pull request, nooit rechtstreeks naar `main`. (De eerste pull request is #15 van 30-11; daarvoor gold: niets committen.)
- **R22. De pc blijft rustig.** Hooguit één headless browser tegelijk, klein venster, na gebruik sluiten; één Blender tegelijk.
  Testen gebeurt altijd in de **zuinige stand** en op **lage prioriteit** (Paul, 1-12: "tests mogen mijn pc niet storen").
  - `node tools/greepbank/test.cjs …` en `node tools/greepbank/alles.cjs …` doen dat vanzelf: de testbank opent als
    `tools/testbank.html?zuinig=1&wie=<--personages>#greep/paul/<pad>/<handeling>` (alleen die personages plus Paul als referentie,
    geen assetlijst, geen bronnen.json of catalogus, geen schaduwen, en geen tekenlus), en Chrome draait op "below normal" op de helft
    van de kernen (`tools/greepbank/rustig.cjs`; op Linux nice 10). Beelden alleen met `--beeld`. `--vol` (de gewone testbank, gewone
    prioriteit) is er alleen om te vergelijken.
  - Een eigen script dat de testbank opent, gebruikt hetzelfde adres met `?zuinig=1&wie=…`, start Chrome met
    `require("<spelmap>/tools/greepbank/rustig.cjs").lanceer(puppeteer, opties)` in plaats van `puppeteer.launch(opties)`, en vraagt een beeld
    met `await window.testbank.teken()` (precies één beeld), dan twee `requestAnimationFrame`'s wachten en pas dan de schermafdruk.
    Zonder dat `teken()` blijft het beeld staan: er is geen tekenlus.
  - Gemeten 1-12: stilstaand verbruikt de gewone testbank ruim één kern (16,5 s CPU in 15 s), de zuinige 0,5 s; laden 3,0 → 0,5 s.
- **R23. Eén server.** De spelmap draait lokaal op http://127.0.0.1:8080 via `python tools/lokaal/server.py`: zonder automatisch herladen en zonder dat de browser iets bewaart. Poort 8081 bestaat niet meer; start geen tweede server.
