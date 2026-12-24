# Wijzigingen

## 25-12-2026 · Worms-stemmen

- **Bobs eigen Worms-opnames in het spel** (`src/wormsstem.js`, Bob: "Gebruik de Worms geluiden random in de app."): 54 Nederlandse
  stemmen uit Worms (`assets/geluid/worms/`, mono, stilte eraf, even hard als de andere stemmen, 64 kbps, samen 0,8 MB), in
  `assets/geluid/stemmen.json` met nieuwe soorten (`worms-gooi`, `worms-raak`, `worms-geraakt`, `worms-weg`, `worms-weg-dader`,
  `worms-wraak`, `worms-klap`, `worms-stoot`, `worms-afblijven`, `worms-vangst`, `worms-kwijt`, `worms-meter`, `worms-praat`,
  `worms-spring`) en `"lui": true`: ze worden niet bij het opstarten geladen, maar pas na het startscherm, één voor één als het spel even
  niets doet.
- **Wanneer:** Bob gooit een cobra; er valt iemand om door de knal (Bob of wie valt, later soms wraak); een stoel met iemand erop de Lot in
  (wie valt of de dader; is hij eruit, soms wraak); van de stoel op de steiger of een stoel die wegvliegt; een klap of trap raakt
  (het slachtoffer, bij een zware klap ook de dader; ook als een maat jou raakt); een vis binnen (een grote vaker); vis los, lijnbreuk,
  te laat of mis; Wim doet de meter (een ander); tussendoor bij de steigertalk en vrij rondlopen; springen in het zwembad.
- Vanaf de plek van wie het zegt (links/rechts, zachter verderop), met een eigen toonhoogte per persoon. Per moment een kleine kans, daarna
  20–40 s rust, nooit twee keer dezelfde zin achter elkaar. Niet op het startscherm (de intro), niet als het geluid uit is (de app op de
  achtergrond), niet met de chat open en niet door de echte stemmen uit Bobs video's heen; de steigertalk wacht even als er een Worms-zin
  klinkt. Getallen: `assets/gedrag.json` "wormsstem".
- Getest: `tools/wormsstem.cjs` (nieuw: 41 controles), cobra, stoelwater, stoelweg, talk, talkgeluid, kipgeluid, intro, laadcheck, test.

## 18-12-2026 · Lampen op de heli, de tv in het gastenhuis

- **De heli 's nachts** (`src/redding.js`): rood links en groen rechts aan het staartvlak, een witte flitser achteraan (twee korte flitsen per
  1,2 s) en een rood knipperbaken boven op de romp; de plekken komen uit het model zelf. Het zoeklicht schijnt onder de neus op het water:
  een vage lichtbundel en een lichtvlek, en op de pc één echte spotlamp. Die lamp staat al vanaf het laden in de scène (uit), zodat er later
  geen shaders opnieuw gemaakt worden; op de telefoon geen extra lamp, alleen bundel en vlek. Bundel en vlek worden met de heli voorbereid.
- **De tv in gîte A** (`src/binnen.js`) stond met de zijkant naar de bank; nu met het scherm naar de bank. Hij staat op dezelfde plek.
- De bloempotjes zijn op ware grootte (Ø 9 cm, 6,8 cm hoog, zoals de echte kweekpot): zo gelaten.
- Getest: `tools/paulspullen.cjs` (nu ook: 's nachts vier lampen en het zoeklicht aan, daarna uit), test, duiventil2; beelden van de tv
  vanaf de bank en de heli 's nachts boven het zwembad.

## 18-12-2026 · Nieuwe spullen van Paul in het spel, en de redding met heli en boot

- **PR #130 van Paul binnengehaald** (alleen assets, 147 bestanden): Marlboro-pakje en -slof, tennisbal, eierdoos, lege en volle jampot,
  riek, schop, schep, hark, schoffel, telefoon Socotel S63 (met losse hoorn), asbak, bloempotje, kledingrek met 14 spijkerbroeken, losse
  broek, reddingsheli EC145 "Dragon" en reddingsboot (beide met een lichte `.tel.glb` en een echt geluid). Main erin samengevoegd
  (bronnen, grepen en greepbank: beide kanten), catalogus opnieuw (`assets.cjs`: 0 fouten).
- **Neergezet** (`src/paulspullen.js`): op de buitentafel een slof, een pakje en de gele asbak; de tennisbal op het gras (een echte bol:
  hij rolt, en de dichtstbijzijnde teckel rent erachteraan en duwt hem met zijn neus); het gereedschap schuin tegen het schuurtje van de
  ezel; in de keuken van de duiventil de eierdoos en een lege jampot op het blad van de buffetkast (niet bij het fornuis: daar is de knop voor het bakken) en de volle jampot "Jean et Nicole" op tafel; in de
  slaapkamer het kledingrek tegen de muur van de keuken (de looproute blijft vrij) en een broek aan de deur van de kledingkast; in gîte A
  de telefoon op de kast naast de tv en drie bloempotjes op de onderste plank van de open kast. Wat de catalogus "los" noemt, ligt in de
  natuurkunde (oppakken, gooien); onder tafels, het buffet en kastplanken een vaste plank zodat niets erdoorheen valt. Het kledingrek is hard.
- **Sigaretten** (`src/rookwijn.js`): Jan en Nicole bietsen nu uit Pauls rode pakje; het dekseltje gaat open voor de mond en weer dicht.
- **De redding** (`src/redding.js`, getallen in `assets/gedrag.json` "redding"): fluit de badmeester, dan komt soms (kans 0,35) de heli:
  vliegt van 420 m boven de rivier aan, remt af, hangt 14 m boven het zwembad, schuift de deur open, laat de lierhaak zakken tot ± 2 m boven
  het water, haalt hem op en vliegt weg; de rotorwind blaast het water op. Ligt er iemand in de Lot, dan komt soms (kans 0,4) de reddingsboot
  van de sapeurs-pompiers: planeert over de rivier, ligt stil naast wie in het water ligt met het zwaailicht aan en vaart verder. Zeldzaam
  (8 minuten rust), blokkeert niets, geen tekst. De modellen komen pas bij de eerste keer (telefoon: de lichte versie), en de shaders en
  texturen worden dan vooraf gemaakt.
- **Reparatie natuurkunde** (`src/fysica.js`, aparte commit): vaste lichamen (de tegels, vloeren en steigerdekken) rekenden hun omhullende
  doos uit toen ze nog in de oorsprong stonden. Wat je erop gooide, zakte erdoor tot op het gras eronder. Nu liggen ze op hun plek.
- Getest: `tools/paulspullen.cjs` (nieuw: plekken, niet zwevend, los/hard, looproute slaapkamer, natuurkunde wakker, bal en teckel, heli- en
  bootreeks, beelden dag en nacht), assets, budget (telefoon gelijk aan main), en de aangrenzende tests (zie /root/server/CHANGELOG.md).

## 17-12-2026 · Steigertalk soepeler

- **Meting (Bob 17-12):** de proefsom bleef gelijk (geen warmte); de val van ± 50 naar 26 fps begon bij de steigertalk, met dubbele cpu-tijd bij weinig opdrachten.
- **Oorzaak 1, de botten:** elk kledingstuk, haar en oog had een eigen geraamte (85 voor 6 mensen), en elk geraamte ging bij elke render-aanroep
  opnieuw naar de videokaart: 126 uploads per beeld. Nu delen ze één geraamte per mens (een verschil in rusthouding gaat in de bindMatrix) en
  gaat elk geraamte één keer per beeld: 54 uploads (vrij), 48 (steigertalk). Mensen van dichtbij precies hetzelfde (beelden vergeleken).
- **Oorzaak 2, het iPad-scherm:** de sonar (660 × 455 px) ging elk beeld naar de videokaart; nu dichtbij 15, verder weg 6 keer per seconde,
  en niet buiten beeld.
- Meting toont de cpu-tijd van de steigertalk apart. Test: `tools/talkkosten.cjs`. Getest: test, talk, talkjn, stoelwater, zit, meting,
  laadcheck, kerst; `karakter.cjs` zakt op twee punten, ook op main.

## 16-12-2026 · LiveScope: wolken midden in het water, spikkels, ruwere rand

- **Wolken** (`src/meerval.js`): de aanbeetwolk is hoger (1,3–1,6 m); korrelige wolken komen 1–2,5 m boven de vechtende vis (zoals op Bobs
  nachtopname), alleen vlak onder het oppervlak als de vis boven komt; korrelige wolken minder fel (lichtblauw-groen, niet rood).
- **Spikkels** (`src/livescope-gl.js`): losse vage spikkels door het hele water, overdag 0,03 en 's nachts 0,44 per m² (gemeten), ± 40 cm²,
  die even heen en weer schieten en na ± 1,5 s verdwijnen. Kleine vis schiet korter en scherper heen en weer (`src/viszwem.js`).
- **Ruwere rand** van de echo's (fijne rafels per ping): omtrek 1,11 × een gladde ellips (Bob 1,16; was 1,05).
- **Getest:** `tools/scopevis.cjs` (dag en nacht, de stroken naast elkaar bekeken), `tools/viszwem.mjs`, `tools/livescope923.cjs`.

## 16-12-2026 · LiveScope: echte, vloeiende meervallen (gemeten op Bobs opnames)

- **Gemeten** (verslag met getallen en beelden: `/root/wt/livescope-analyse.md`): Bobs opnames beeld voor beeld (raster → meters, palet → sterkte,
  echo's gevolgd van ping tot ping). Een meerval van ± 1 m: echo 0,85 m lang en 0,27 m dik, stompe felle kop (kern op 25–35 % van de neus),
  lange staart; zwemt mediaan 0,13 m/s (90 % < 0,35), draait meestal 15–50°/s; nieuwsgierig 0,4–1,2 m van het aas, op dezelfde diepte.
  Aanbeet 's nachts: ± 1,2 s een dikke felle vlek, dan een wolk van ± 1,0 × 1,3 m die minstens 16 s blijft en wegdrijft; een jager op ± 2 m.
  Het toestel ververst ± 10 × per s (zoals het spel). `livescope-dril-meter.mp4` en `livescope-meerval-aanbeet.mp4` zijn dezelfde opname.
- **Zwemmen** (`src/viszwem.js`, nieuw; gebruikt in `src/vissen.js`): in de richting van de kop, draaien in een boog (draaisnelheid begrensd
  en geleidelijk), versnellen/remmen begrensd, glijden, af en toe een uitschieter, rustig op en neer; nieuwe doelen vóór de vis uit.
  Geen sprongen meer (eerst schoof de vis direct naar zijn doel en sprong de richting om).
- **Aasgedrag** (`src/meerval.js`): rondjes van 0,45–1,35 m om het aas in het tempo van een echte meerval (was tot 3,2 m en te snel);
  `jaagAchter` (een tweede meerval volgt de gehaakte vis), `Wolken` (aanbeet, puffen tijdens de dril, korrelige wolken bij het oppervlak),
  `drilPlek` (de gehaakte vis vloeiend onder de top, schuin omhoog, hooguit 0,8 m/s).
- **LiveScope-beeld** (`src/livescope-gl.js`, `src/livescope.js`): meerval-echo naar het gemiddelde vormsjabloon van 203 echo's, met
  golvende rafelrand, een kern die uiteenvalt en weer samenkomt, helling bij stijgen/zakken; andere vissen alleen een vage vlek (Bob);
  wolken wazig of korrelig; 's nachts donker marineblauw water (Bobs nachtopname). Karper/brasem hebben geen eigen echo meer.
- **Getest:** `node tools/viszwem.mjs` (nieuw, zonder browser: geen sprongen > 0,12 m per ping, draaien ≤ 52°/s, snelheden, aasgedrag, jager),
  `node tools/scopevis.cjs` (nieuw: spel naast Bobs opnames, getallen, beeldstroken, filmpjes), `tools/livescope923.cjs`, `tools/test.cjs`.

## 16-12-2026 · LiveScope: Vol zonder spelknoppen, transducer draait mee, rodere bodem

- **Vol (alleen de livescope):** de stuurknop, A/B, op/neer, links/rechts, weg, cobra en opstaan zijn weg (klasse `scopeVol` op body), zodat de
  schermknoppen van het toestel vrij zijn, zoals op het echte scherm. Hoog/Zelf, de bodycam (dril), het menu en andere modi: weer terug.
  De controller werkt gewoon.
- **De transducer aan de stang** (`src/bellyboat.js`, `stand()`) staat zoals de Oriëntatie: Vooruit (zoals het was), Omlaag (recht naar beneden),
  Perspectief (± 18° omlaag en een kwartslag gerold, de brede waaier plat). Automatisch = de stand waarin hij aan de stang zit (Vooruit).
- **Bodem:** grote rode vlekken in de kern, iets meer schuine strepen en een rafeliger onderkant, naast Bobs opname gelegd.
- **Getest:** `tools/livescope923.cjs` (uitgebreid: Vol zonder knoppen, Hoog met knoppen, transducer draait mee en terug).

## 16-12-2026 · De meter van Wim (Bob: "een signature move van Wim, de rest doet het soms na")

- **Nieuw `src/meter.js`:** een houding over elke beweging heen (ná alle mixers, vlak voor het tekenen): bovenarmen langs het lijf met de
  ellebogen tegen de heupen, bovenlijf iets achterover (staand 0,24 rad over drie rugbotten, zittend 0,12; de nek houdt de blik recht),
  onderarmen naar voren en 25° naar buiten, handen plat met de duim omhoog (onderarm en pols gedraaid), vingers gestrekt en tegen elkaar.
  In 0,35 s erin, ± 1,9 s vasthouden met twee knikjes van de onderarmen, in 0,45 s terug. Zittend: alleen armen en leunen, onderarmen iets hoger
  (boven de dijen). Een drank in de rechterhand gaat mee met de hand; Wim legt bij de steigertalk de hengel even op de steun.
- **Alleen Wim:** knop `#meterKnop` (twee handen met een vis; game-icons.net "palm" van Lorc en "double-fish" van Delapouite, CC BY 3.0,
  samengevoegd) boven de vuist, bij vrij rondlopen en de steigertalk; controller L1, toets M, en in het controllermenu. Lopen breekt hem af.
- **Nadoen:** wie binnen 8 m staat of zit, Wim kan zien en niets anders doet (alleen in een rusthouding: niet lopen, drinken, vechten,
  zwemmen, dragen of rijden), doet het met kans 0,3 na, na 0,5–2 s. Nooit de speler. Bij de steigertalk doet iemand het af en toe uit zichzelf,
  en na een vangst vanaf 0,8 m soms ook. Getallen: `assets/gedrag.json` "meter".
- **Samen spelen:** de stand stuurt een teller `meter` mee (`src/samen.js`, steigertalk-server stuurt hem door); de anderen zien de beweging
  bij jouw figuur.
- **Test:** `node tools/wimmove.cjs` (met `BEELD=1` beelden op telefoonformaat).
## 16-12-2026 · De LiveScope als Bobs Garmin GPSMAP 923 (LiveScope Plus, LVS34 + GLS 10)

- **Bron:** de officiële Garmin-webhandleiding GPSMAP 7x3/9x3/12x3 (Engels en Nederlands) en de installatiehandleiding LiveScope Plus;
  samenvatting met links in `/root/wt/livescope-923-handleiding.md`. Labels zoals op het toestel in het Nederlands (Bobs opname: "Ver. 68%").
- **Stap 1 (los terug te draaien):** de balk onderin (streepje, zoals op Bobs opname) met Menu. Menu: Versterking (met Auto), Dieptebereik,
  Voorwaarts bereik, (Perspectief: Bereik), Zenden, Echoloodinstelling > Presentatie (Kleurenschema, Kleurversterking, Sporen, Bodem vullen),
  Lay-out (Grid overlay Grid/Radiaal/Uit, Schermbediening), Ruisonderdrukking, Ghost afwijzen (alleen Vooruit), TVG, Installatie (Oriëntatie,
  Herstel sonarstandaarden). Drie kleurenschema's, gemeten op echte schermen (Bobs scherm, blauw-wit en amber uit de handleiding); de
  handleiding noemt geen namen, dus het menu toont kleurstalen. Bewaard in localStorage `peppie-livescope` (een update wist niets; een kapotte
  waarde valt terug op de standaard). Alle tikvlakken minstens 44 CSS-pixels (schermknoppen: de dichtstbijzijnde binnen 44 px).
- **Stap 2 (los terug te draaien):** het beeld op de grafische kaart (`src/livescope-gl.js`, WebGL2, eigen klein canvas op de maat van het
  scherm, alleen 10 × per seconde en alleen in de bellyboat; zonder WebGL2 blijft de oude CPU-tekening). Echo's per soort als rafelige vlakjes:
  meerval kikkervisje met buigende staart, karper/brasem bol en fel, andere vissen een liggende streep; verder weg breder en vager, opzij
  zwemmend langer, uit de 20°-bundel vervagend. Bodem dikker met rafelige onderkant, "spoken" en wolken onder de bodem (Ghost afwijzen dempt ze),
  golfjes onder het oppervlak (TVG dempt ze). Sporen (nagloeien), Bodem vullen (bruin). Standen Vooruit, Omlaag en Perspectief (van boven:
  de bodem licht op waar de bundel hem raakt). Inzoomen met twee vingers met het kleine venster rechtsboven, Terug in de balk.
  De shaders worden achter het laadscherm al één keer gebruikt (`scope.opwarmen()`), zodat het openen niet hapert.
- **Bewust niet:** Scrollgeschiedenis (slepen draait in het spel de transducer), Achteruit- en Compressiebereik, Bundelpictogram-keuze,
  Overlays wijzigen, Installatiediepte/Boegcorrectie/AHRS/Focus (geen effect in het spel), gesplitst scherm met de kaart.
- **In het spel:** de knoppen van de uitgeklapte balk staan naast het streepje in het midden, en zolang de balk of het menu open is ligt het
  scherm boven de spelknoppen (anders tikte je in Vol op de A-knop in plaats van op Menu; gevonden met de test).
- **Getest:** `tools/livescope923.cjs` (nieuw, alles goed: 17 instellingen veranderen elk het beeld, Sporen, menu met tikken, vlakken ≥ 44 px,
  zoom en Terug, bewaard na herladen, kapotte waarde → standaard, geen consolefouten, in het spel streepje → Menu → menu),
  `tools/scope.cjs` naast Bobs opname (zelfde indeling), `laadcheck.cjs` (menu na 210 s, geen fouten), `hengelsneer.cjs` (livescope-delen goed;
  één fout over de kuipfauteuils op het gras, los van de livescope). Rekenwerk per beeld 0,3–2 ms; de GPU-tijd op de iPhone is niet gemeten.

## 16-12-2026 · Laadbalk, groei-onderzoek, gpu-proef met 5 tikken

- **Na 30–60 s van 55 naar 25 fps (Bobs meting):** `tools/groei.cjs` (5 min vrij en steigertalk, CPU ×4) vindt niets dat groeit: objecten, meshes,
  heap en tekenopdrachten blijven gelijk. In Bobs meting wordt de cpu-tijd per beeld bij gelijke opdrachten twee keer zo hoog: dat wijst op een
  telefoon die warm wordt en zichzelf afremt. De meting meet dat nu per 10 s met een vaste rekenklus ("proefsom"), plus objecten, zichtbare
  meshes, fysica, pixelverhouding en beeldstand.
- **Laadbalk** loopt mee met de echte stappen (stond eerst na de mensen al vol); meer laadfasen in de meting.
- **GPU-proef** ook met 5 keer snel tikken op het versienummer (dan na Start), zonder tekst in beeld.
- Getest: test, meting, laadcheck, gpuproef (ook `--tik`), groei (vrij en talk).
## 16-12-2026 · Bobs hoodie met capuchon

- **Wat:** Bobs hoodie (sinds 9-12) had geen capuchon en een diepe V-hals met blote borst. Nu, naar zijn foto: grijsgroen katoen
  (`#57584b`), de hals dicht tot tegen de nek, een dikke capuchon die in de nek ligt (rol om de hals, achter het dikst, vóór dun tot de
  rits) met de zak plat op de rug, trekkoorden met metalen puntjes uit de capuchon over de borst, een smalle rits, en ruimer gesneden
  (de stof valt over de spieren in plaats van strak erlangs).
- **Hoe:** `tools/ubc/omkleden.py` kreeg de optie `vest.capuchon` (regel van Bob in `tools/ubc/mensen.json`): de huid wordt langs een schuin
  vlak door keel en nek doorgesneden en eronder stof; de stof gaat 1,6 cm langs de normaal naar buiten en de holtes lopen vol (alleen naar
  buiten gladstrijken, over de uv-naden heen); nieuwe normalen op de stof (de oude lieten de spieren zien). Capuchon, zak en koorden zijn losse
  vormen op maat van het lijf (wat in het lijf zou steken gaat naar buiten), met de gewichten van het lijf eronder maar zonder het hoofdbot,
  zodat de kerstmuts en de bril (gemeten aan wat aan het hoofd hangt) gewoon passen. Zonder `capuchon` (Dave) blijft alles zoals het was.
  `omkleden.sh` werkt nu ook op Linux (python3). Nieuw kijkhulpmiddel: `node tools/kleren.cjs [wie]` (voor, opzij, achter, nacht, muts,
  lopen, inwerpen, zitten). Startschermplaatje opnieuw (`tools/karakterportret.cjs bob`).
- Ook: alle gebonden delen van een mens (capuchon, koorden, schoenen) krijgen de bol van het lijf (`src/mensen.js`), zodat ze niet apart
  wegvallen als het lijf nog in beeld is.
- Getest: `kleren.cjs`, schermafbeeldingen in het echte spel (iPhone staand, dag en nacht, voor/opzij/achter, met kerstmuts), `kerst.cjs`
  (muts zit op ieders hoofd), `laadcheck.cjs`, `test.cjs` (geen fouten). Texturen van Bob bit voor bit de originele KTX2.

## 16-12-2026 · Meting meteen, bijwerken robuuster, gpu-proef

- **Meting:** meteen bij het openen een klein bericht (toestel, soort opening) en elke laadfase meteen; stopte de vorige keer vóór het einde,
  dan meldt de volgende opening "vorige keer gestopt bij fase X na Y s"; ook "context kwijt". Test: `tools/meting.cjs`.
- **Bijwerken:** de nieuwe service worker wordt al opgehaald zodra er een nieuwe versie online staat; ruimere wachttijd bij de tik (`tools/update.cjs` weer groen).
- **Bundel:** de geometrie van stijve dingen blijft op de videokaart (een bellyboot die in de steigertalk uit de bundel gaat, gaf 268 ms).
- **`?gpu-proef`:** na Start telkens 10 s een variant (geen spiegeling, schaduwkaart stil, geen water, geen bomen, geen grond, pixelverhouding 1)
  met de fps in de meting, om te zien waar de videokaart vol zit. Test: `tools/gpuproef.cjs`.
- Getest: test, meting, update, gpuproef, keukendoen, laadcheck, draaien.

## 15-12-2026 · Minder haperen (na de meting op Bobs iPhone)

- **Meting (15-12, iPhone, iOS 18.7, beginscherm-app):** koude start: shaders vooraf 5,0 s, daarna in het startscherm bevroren 25,3 s en 17,4 s;
  warme start: Start → eerste beeld 6,1 s, hapering 5,1 s bij "bundel 548" in het spel, telkens "bundel 23", spelen ± 33 fps (1 %-laag ± 20).
- **Bundelen helemaal tijdens het laden:** eerst 2,8 s spel-tijd stil vooruitrekenen, dan bundelt hij achter het laadscherm; wat daarna toch
  beweegt, gaat één keer uit de bundel en blijft los (geen "bundel 23" meer). De motor van een aangemeerde bellyboot is een eigen stijf ding.
- **Alles één keer tekenen achter het laadscherm** (ook verborgen, ver weg, schaduw en spiegeling) in een vak van 1 pixel: op de iPhone maakt de
  browser dan de pipelines en zet hij de texturen op de videokaart vóór het startscherm (`?geenwarm` zet uit).
- **Meting uitgebreid:** per hapering de plek en wat er net gebeurde, cpu-tijd per beeld (reken, teken, spiegel), nieuwe shaders/texturen,
  context kwijt; "start" telt maar één keer.
- **Gemeten** (`tools/haperen.cjs`, CPU ×4): langste hapering tijdens 45 s lopen 2,1 → 0,4 s. Het laden duurt langer (het werk gebeurt nu daar).
- **Getest:** test, meting, keukendoen, fysica, stoelwater, samen-spullen, draaien, waterterug, laadcheck, intro, kerst, alleshard, stoelweg.
  `update.cjs` zakt op één punt, ook op main (niet door deze wijziging). Niet getest: de echte iPhone (dat doet de meting bij Bobs volgende rit).

## 14-12-2026 · Stille meting op het echte toestel (Bob: meten in plaats van gissen)

- `src/meting.js`: toestel (browser, scherm, pixelverhouding, videokaart), de laadtijdlijn (fasen in `src/main.js`, per map wat er binnenkwam),
  en tijdens het spelen per 10 s: fps (gemiddeld en 1 %-laag), verdeling van beeldtijden, ergste haperingen met wat er gebeurde, opdrachten,
  driehoeken, geheugen, bundelen, draaien, verborgen. Alleen een willekeurige sessie-id. Naar talk.bobvindt.nl/meting (nieuwe route in de
  steigertalk-server, `meting.log`), ± 3 kB per 15 s, met sendBeacon bij het sluiten. Niet in de tests (tenzij `?meting`); `?geenmeting` zet uit.
- Lezen: `node tools/meting-lees.mjs` (per sessie). Test: `node tools/meting.cjs` (en `--live`): komt aan, niets in beeld, 0,0002 ms per beeld.

## 13-12-2026 · Hotfix na Bobs proef op de iPhone

- **Na Start een minuut niets:** de lamp van de tv in de duiventil werd pas bij Start gemaakt; een lamp erbij laat three.js alle 135 shaders
  opnieuw maken. Nu meteen bij het maken van de keuken, en alle shaders vooraf achter het laadscherm (`renderer.compileAsync`). Ronde 1 maakte het
  erger: wat op het startscherm verborgen werd (inrichting, schaduwmeshes, lichte versies), kreeg zijn shader pas bij Start.
- **Haperingen tijdens het spelen:** later laden (ronde 2) staat uit (`?later` om aan te zetten); wat telkens weer beweegt wordt hooguit twee keer
  opnieuw gebundeld.
- **Liggend maar half beeld:** ook `orientationchange` en `visualViewport`, en elk beeld een controle of de maat klopt.
- **Spullen in de Lot:** één plons, en na 6 s weer op hun eigen plek (niet in het zwembad, niet een stoel met iemand erin).
- **Gemeten** (`tools/haperen.cjs`, CPU ×4, leeg getekend): Start → spelen: main vóór ronde 1 15,5 s, na ronde 1 16,3 s, na ronde 2 16,5 s,
  nu 4,4 s; langste taak bij Start 5,9 / 8,6 / 8,0 → 1,2 s; langste hapering tijdens 45 s lopen 5,3 / 3,3 / 7,9 (met later laden) → 2,1 s.
- **Getest:** `draaien.cjs`, `waterterug.cjs` (nieuw), `test.cjs` en de buurtests. Niet getest: een echte iPhone.

## 13-12-2026 · Snelheid, ronde 2: bomen, grond, lichte versies, later laden

- **Bomen:** alleen wat in beeld is naar het beeld; bomen achter je alleen naar de schaduwkaart als hun schaduw in beeld valt (`?bomenoud`).
- **Grond** in 6 × 6 tegels, wat buiten beeld ligt valt weg (`?grondoud`).
- **Telefoon:** Vito (> 20 m), zitmaaier (> 12 m) en potplanten (> 8 m) als lichte versie zonder eigen texturen (`?lodoud`, `src/lod.js`, `tools/lod/maak.mjs`).
- **Later laden:** de inrichting van de duiventil, de keuken en de kerstspullen komen pas na het startscherm binnen (`?nulater`; test `tools/later.cjs`).
- **Bronnen:** vijf modellen kregen hun botsingsreden; `node tools/assets.cjs` zonder fouten.
- **Gemeten:** telefoon driehoeken 2,21 → 1,39 M (mediaan), 3,74 → 2,37 M (hoogste); opdrachten 366 → 387 (mediaan, de grondtegels ± 8);
  download vóór het startscherm 58,2 → 50,1 MB. Pc driehoeken 9,5 → 7,1 M. Zie `tools/basis/plan-snelheid.md` §9.
- **Getest:** `test.cjs`, `later.cjs` en de buurtests, voor/na-beelden op telefoonformaat (`tools/snelbeeld.cjs`): hetzelfde beeld (alleen kippen,
  mensen en de dakpannen, die bij elke start een andere toevallige tekening krijgen, verschillen). Niet getest: een echte iPhone.

## 13-12-2026 · Snelheid: het plan doorgevoerd (Bob: "voer snelheidsplan door")

- **Waarom:** het spel moet op Bobs iPhone net zo soepel lopen als zijn andere spel. Op de telefoon tekende het per beeld 600 à 1.400 keer
  (budget: streef 300, hard 600); de pc houdt zijn volle kwaliteit. Niets wat je dichtbij ziet is minder scherp geworden.
- **Budgettest gerepareerd:** tekende sinds 4-12 niets meer (0 opdrachten) en bleef na het zwembad op één plek hangen; nu ook een controle
  die zakt als de meting zelf niet klopt (regressie).
- **Bundelen:** kopieën van hetzelfde materiaal tellen als één (`?matoud`); de zwembadrobot als één stijf ding; per vak één mesh alleen voor
  de schaduwkaart (`?schaduwapartoud`, zelfde schaduw).
- **Buiten beeld niet tekenen:** hengels, molens, mensen en kippen werden altijd getekend, ook achter je; nu met een ruime bol.
- **Telefoon:** de inrichting in de kamers en de toren pas binnen 16 m (`?binnenoud`); potplanten verder dan 8 m als lichte versie (`?lodoud`,
  `tools/lod/maak.sh`).
- **KTX2** voor de laatste 36 modellen (textuurgeheugen telefoon 194,6 → 107,2 MB); maten naar boven op een macht van twee, nooit kleiner;
  verliesloze meshopt op 8 modellen.
- **Gemeten** (budgettest, per beeld): telefoon mediaan 613 → 366, zwaarste plek 1.374 → 947, zwaarste beeld 1.459 → 1.019, driehoeken
  3,95 → 3,74 M; pc mediaan 2.150 → 1.510, zwaarste plek 4.748 → 4.011. Download 62,1 → 63,6 MB. Alles in `tools/basis/plan-snelheid.md` §8.
- **Getest:** `test.cjs`, de buurtests (fysica, alleshard, hard, stoelweg, stoelwater, tentblik, kerst, intro, keuken, keukendoen, duiventil,
  duiventilbeneden, laadcheck, samen, samen-spullen, zwemmen, lusfout, update, spullen), voor/na-beelden op telefoonformaat dag en nacht
  (`tools/snelbeeld.cjs`, `tools/snelverschil.cjs`): op normale afstand geen verschil. Nieuw meetgereedschap: `tools/tekenpas.cjs`
  (waar gaan de tekenopdrachten heen, per pas). Niet getest: op een echte iPhone.

## 7-12-2026 · Cobra's (alleen Bob)

- **Een knop met een staaf vuurwerk** (game-icons.net "dynamite", Delapouite, CC BY 3.0) als je Bob speelt en vrij rondloopt; ook met R1 op de
  controller, in het controllermenu (≡) en met de toets C. Andere karakters hebben de knop niet.
- **Aansteken, gooien, bukken:** Bob houdt de cobra bij zijn borst (greep in `assets/grepen.json`), steekt de lont aan (aansteker, sissen,
  vonkjes), gooit hem bovenhands in de kijkrichting (staat daar iemand of een stoel, dan mikt hij erop) en bukt met zijn handen voor zijn oren
  (zoals in Fatbike Sniper). De cobra blijft liggen, de lont sist nog 1,1 s, dan de knal: een flits, een stofwolk en snippers. In het water: een waterzuil.
- **Geluid, echte opnames (Freesound, CC0):** de knal (modusmogulus #784163, 6 g flitspoeder op oudjaar), de dreun met lange natuurlijke galm
  (Kinoton #414515), die na 0,55 s nog eens zachter terugkomt van de overkant, en de lont (elonen #45650). Genormaliseerd op -1 dB; het
  geluid neemt af met de afstand tot de camera.
- **Stoelen de lucht in:** alle losse stoelen binnen 5 m vliegen omhoog en weg van de knal, draaiend, en vallen terug (cannon-es); ook de
  stoelen van de steigertalk. Andere losse spullen binnen 3,5 m krijgen een zet.
- **Achterover:** wie binnen 3,5 m staat of zit (de Cocks, Jan, Nicole, ook bij de steigertalk) valt achterover, blijft even liggen en
  krabbelt op (`omver` in `src/vechten.js`); daarna gaat hij terug naar zijn plek of stoel. Kippen fladderen op en rennen weg, teckels en
  schapen rennen weg. Niemand raakt gewond.
- **Model:** de "Dynamite stick" van bumstrum (Sketchfab, CC BY 4.0), dezelfde als in Fatbike Sniper, op ware grootte gezet
  (`tools/cobra/bouw.sh`: koker 10 cm, doorsnede 2 cm) in `assets/spullen/cobra.glb`. Alle getallen: `assets/gedrag.json` "cobra".
- Getest met `tools/cobra.cjs` (ook schermafbeeldingen met `BEELD=1`), `laadcheck.cjs`, `lusfout.cjs`, `stoelweg.cjs`, `controllermenu.cjs`.

## 7-12-2026 · De keuken en de slaapkamer in de duiventil (stap 2)

- **Van het gangetje rechtdoor de keuken in**, door een doorgang in de dikke muur (links de pijler van gewitte baksteen), zoals op Bobs video's
  (duiventil-beneden 9-57 s, rondgang 58-98 s). Lichtroze muren, een donkere balk, het toilet met grijze tegels meteen links.
- **De keuken:** een L-vormig aanrecht met crèmewitte kastjes en een grijs gespikkeld blad onder het raam naar de tuin (wit kunststof, drie vakken),
  grijsblauwe tegeltjes, de spoelbak, een houten blad met mokken, waterkoker, koffiezetapparaat, broodrooster, mintgroene wandplanken met flessen.
  Tegen de westmuur de inductieplaat met de oven eronder en de rvs afzuigkap, de koekenpan met een gebakken ei, een kookpan, de magnetron,
  de witte koel-vriescombinatie (deuren los, kunnen later open) met flesjes bier erop en de gouden zonneklok erboven, het schilderij, de rode pedaalemmer.
- **De eethoek:** tafel met vier witte stoelen met een biezen zitting, gedekt met borden, mokken, een doosje eieren en verpakte plakken ham en kaas;
  de witte buffetkast met servies; een tafeltje met de kaart. De afstandsbediening ligt bij de tv in de woonkamer.
- **De slaapkamer erachter:** houten balken, het bed met een eiken hoofdbord, nachtkastjes met roze lampjes, varenprenten, een bureautje met een
  vergulde spiegel en een spijlenstoel, de donkere kledingkast, een muur van gewitte steen met de (dichte) buitendeur, een gele hanglamp.
- Getest met `tools/keuken.cjs` (lopen, niet door muren en meubels, alles op zijn plek, de koelkastdeur draait om zijn scharnier).

## 7-12-2026 · Nicoles worp, kip in het water, nacht in de bellyboat

Drie oudere stukken (PR #110, #95, #97 van 5-12) bijgewerkt met main en samen live.

- **Nicoles worp:** een vis die ze uit het zwembad schept, slingert ze met het netje in een echte boog de rivier in. Is het water te ver
  (`worp_m`), dan landt hij op het gras voorbij het bad, spartelt, en brengt ze hem met het netje naar de waterkant. De pad zet ze nog
  steeds op het gras. Ze loopt om het bad heen, nooit erdoorheen (ook niet als ze om een stoel heen moet), en blijft niet eindeloos lopen
  als ze niet bij de vis kan komen.
- **Kip in het water:** een kip in paniek kan van de rand het water in fladderen (`valt_erin`). De teckels laten een drijvende kip met rust.
- **Nacht in de bellyboat:** je hoofdlamp schijnt waar je kijkt, met een lichtvlek op het water: rood als je stil zit te wachten, wit als je
  vaart of drilt. Het Garmin-scherm geeft een zwak blauw licht, de maten hebben een lampje op hun voorhoofd. 's Nachts bijten de meervallen
  beter en zwemmen ze hoger.
- Getest met `tools/nicoleworp.cjs`, `kipwater.cjs`, `nachtbelly.cjs`, `zwembad2.cjs`, `zwembadvissen.cjs`, `laadcheck.cjs`,
  `lusfout.cjs`, `stoelweg.cjs`.

## 7-12-2026 · Versie en wijzigingen, bijwerken met een tik

- **Wat is er nieuw:** tik op het versienummer rechtsonder op het startscherm. Per versie een korte uitleg in gewone taal
  (`src/wijzigingen.js`; bij elke live-zetting bovenaan een blok erbij, zie CLAUDE.md). Na een update verschijnt het scherm één keer
  vanzelf, met "Niet meer tonen". Nieuwe spelers krijgen het niet. Met de controller: ← → kiezen, A = doen, B of ≡ = dicht.
- **Nieuwe versie online:** het spel kijkt in `versie.json` bij het openen, bij terugkomen in de app en elk halfuur. Is er een nieuwe,
  dan een oranje bolletje op de menuknop, bovenaan het startscherm "Nieuwe versie · bijwerken" en een eerste tegel in het
  controllermenu. Niet terwijl je in de chat typt.
- **Nooit vanzelf herladen.** Pas na een tik: een nieuwe service worker die nog wacht wordt meteen actief, dan laadt het spel opnieuw.
  Karakter, instellingen, spullen en score blijven bewaard.
- Getest met `node tools/update.cjs` (nieuw), `tools/laadcheck.cjs`, `tools/controllermenu.cjs`, `tools/lusfout.cjs`, `tools/laden.cjs`;
  schermafbeeldingen met `BEELD=1 node tools/update.cjs`.

## 6-12-2026 · Met stoel en al het water in

- **Opstaan uit de steigertalk:** de rest blijft zitten en kletsen terwijl jij rondloopt. Loop je verder dan 25 m weg of ga je iets anders
  doen, dan houdt de steigertalk op en gaat iedereen terug naar zijn plek. Met 🍺 ga je weer zitten.
- **Een trap tegen een stoel waar iemand op zit, aan de waterkant:** stoel en persoon vliegen samen in een boog de Lot in, met een plons,
  spetters en een kreet. Hij zwemt naar het dichtstbijzijnde RVS-trapje (of de instapplek), klimt eruit, staat even uit te hijgen en te
  druipen en loopt terug naar zijn plek. Zijn stoel drijft weg met de stroming; je kunt hem uit het water vissen en terugzetten.
  Een klap (slaan) of een stoel die niet bij het water staat: hij valt op de steiger, zoals eerst.
- **De kreet:** nu nog `auw.mp3`. Bobs eigen opname ("Hee, doe normaal man!") komt in `assets/geluid/stemmen.json` met
  `"wanneer": "stoel-water"` (en eventueel `"wie"`, `"tekst"`); dan klinkt die vanzelf.
- **Jij erin:** schopt een andere speler (samen spelen) jouw stoel, dan lig jij in het water: zwem zelf naar het trapje en tik op Eruit,
  of zwem naar de instapplek en loop de kant op.
- **Samen spelen:** een andere speler die bij hem op een stoel zit, maar op jouw scherm staat daar geen stoel: dan staat hij (geen
  zweven meer). De stoelen van de steigertalk worden nu ook bij de anderen in de rij gezet. Een trap tegen de stoel van een andere
  speler gaat als bericht naar zijn spel: daar vliegt hij erin.
- Getallen in `assets/gedrag.json` (`stoel_water`). Getest met `node tools/stoelwater.cjs` (BEELD=1 voor schermafbeeldingen),
  `tools/stoelweg.cjs`, `tools/talkjn.cjs`, `tools/laadcheck.cjs`, `tools/lusfout.cjs`.

## 6-12-2026 · Zwembad: mozaïektegels, thermometer met zeehondje, de dikke pad

- **Zwembad naar Bobs foto:** kleine blauwe mozaïektegeltjes van 5 cm (licht-, middel- en donkerblauw, hier en daar een lila of grijs
  tegeltje, lichte voegen), ook op de treden; de rand van grijs-beige korrelige steen. Echte texturen van ambientCG (CC0), bijgekleurd.
- **Thermometer met een wit zeehondje** dobbert op het water: deint mee, tikt zacht tegen de wand, gaat opzij als je ertegenaan zwemt.
- **De dikke pad** is groter en dikker (15 cm). Overdag kruipt hij door de tuin rond het bad en springt hij soms zelf het water in;
  Nicole vist hem eruit met haar netje en zet hem op het gras.
- Het badwater is iets helderder, zodat je de tegeltjes onder water beter ziet.
- Tests zonder beeld zijn veel sneller: het water tekende bij elke teststap toch de spiegeling van de hele omgeving. Nu niet meer als er
  geen beeld komt (in het spel verandert niets).
- Getest met `node tools/zwembad2.cjs` (nieuw, 15 controles; `BEELD=1 MOOI=1 ALLEEN_BEELD=1` voor close-ups), `tools/zwembadvissen.cjs`,
  `tools/traplopen.cjs`, `tools/lusfout.cjs` en `tools/laadcheck.cjs`.

## 6-12-2026 · Steigertalk met Jan en Nicole

- **Jan en Nicole doen mee aan de steigertalk.** Speel je een van hen, dan kun je met de knop 🍺 bij de rest gaan zitten (zonder hengel).
  Als bewoner komen ze soms ook vanzelf. Met Jan of Nicole erbij staan er vijf stoelen, met allebei zes.
- **Sigaretten bietsen:** zit Jan of Nicole er zonder de ander, dan vraagt die steeds een sigaret aan Paul of Dave. Die gooit het pakje
  Marlboro, er gaat met de lippen een sigaret uit, het pakje gaat terug, opsteken (echte aansteker), roken met af en toe een trek en
  wat rook, en is hij op, dan schiet hij hem weg en vraagt een nieuwe. Zitten ze er allebei, dan vragen ze niets.
- **Wijn:** Jan drinkt rode wijn uit de fles, en veel: elke paar seconden een slok. Is de fles leeg, dan valt hij van zijn stoel: hij
  wankelt, glijdt op zijn kont op de steiger, krabbelt op, pakt geknield een nieuwe fles van naast zijn stoel en gaat weer zitten. De lege
  flessen blijven liggen. Nicole drinkt witte wijn uit een glas; haar fles staat naast haar stoel.
- **Boeren en scheten:** met enige regelmaat, bij wie het doet (Jan het vaakst), met een klein gebaar van het lijf. Stil zodra iemand
  in de chat gaat typen, net als de stemmen.
- Echte modellen (Sketchfab, CC BY) en echte opnames (Freesound, CC0); bronnen in `assets/bronnen.json`. Alle getallen in
  `assets/gedrag.json` (steigertalk).
- Getest met `node tools/talkjn.cjs` (20 controles), `tools/talkgeluid.cjs`, `tools/laadcheck.cjs`, `tools/controllermenu.cjs`;
  schermafbeeldingen op iPhone-formaat met `tools/talkjn-beeld.cjs`.

## 6-12-2026 · Dave wakker slaan, overal door je eigen ogen, geen uitknop in de slaapkamer

- **De slaper wakker maken:** sla Dave (of wie er in de toren slaapt) op zijn kop of lijf, of schop tegen zijn bed: hij schrikt, slaat
  wild om zich heen met gebalde vuisten, valt uit bed op de vloer, krabbelt op, moppert (echte stem) en kruipt terug in bed.
  Alleen echte geluiden (klap, trap, auw, zwiep, boef, oef) en bestaande bewegingen.
- **Door je eigen ogen, overal:** twee knoppen rechtsboven (camera = van achter, oog = door je ogen), lopend binnen en buiten.
  Je ziet je vuisten bij een klap en je voet bij een trap. De keuze blijft bewaard. Met de controller: Share of het controllermenu (Weergave).
- **Uitknop in de slaapkamer gerepareerd:** een hengel die buiten in het gras lag, telde mee als "dichtbij" zonder naar de hoogte te kijken.
  Boven in de duiventil kreeg je zo de knop Vissen; tikken gaf een hengel in je hand en de uitknop, midden in het bed. Nu telt de hoogte mee,
  binnen is er geen Vissen, en loop je met een hengel naar binnen, dan blijft hij buiten liggen.
- **Het bed en het nachtkastje zijn hard:** je loopt er niet meer doorheen; wie erin staat, staat meteen ernaast.
- Getest met `node tools/davewakker.cjs`, `tools/laadcheck.cjs`, `tools/controllermenu.cjs`.

## 6-12-2026 · Duiventil beneden opnieuw (stap 1)

- **Voordeur verhuisd:** de deur zit niet meer in de toren maar ernaast, in het lage deel onder het pannendak: groene deur met
  een lichte stenen omlijsting. Waar eerst de deur zat, zit nu een raam met groene luiken.
- **Binnenkomen:** direct rechts de schemerlamp, links de tv, rechts het houten bankje. Recht voor je de trap, die links omhoog
  gaat naar de slaapkamer. Rechts naast de trap de glazen deur (met het kippengordijntje) naar het gangetje.
- **Gangetje:** links een inham achter de trap, rechts de gang naar de keuken (de keuken komt later), rechtdoor de bruine deur
  naar buiten, achter de duiventil.
- **Eén woonkamer:** de muur tussen het deel bij de voordeur en de toren is beneden breed open (met een donkere houten balk
  erboven), zoals op de video's: vanaf de deur zie je meteen de trap en de glazen deur ernaast.
- De kamers die in het witte huis gebouwd waren (keuken, slaapkamer, gang, serre) zijn weg: die klopten niet.
- Meubels zijn hard: je loopt niet meer door de bank, de stoelen, de tv of het bankje.
- Getest met `node tools/duiventil2.cjs` (nieuw), `tools/duiventilbeneden.cjs`, `tools/laadcheck.cjs`, `tools/controllermenu.cjs`.

## 6-12-2026 · Nicole, teckels, madentafeltje, middelste steiger, alles hard

- **Nicole:** hogere korte broek (geen blote reet meer), strontschep in de rechterhand en poepzakje aan de linker; bij het begin liggen er 10 hoopjes.
- **Teckels:** ± 1,4× groter (geen kipmaat meer) en ze poepen vaker.
- **Madentafeltje:** oppakken, meedragen en ergens anders neerzetten; de plek blijft bewaard.
- **Middelste steiger naar Bobs foto:** band van het vlonder weg, buitentafel dichter bij het water met de dichte parasol, open gras tot het water.
- **Alles hard:** het stalen bootje over zijn hele lengte, campingstoelen, kratten, tassen en boomstammen. De ezel loopt niet meer door bomen of door jou heen.

## 5-12-2026 · Beeld, rustiger geluid, kleine sprekende kop

- **Beeld: Vanzelf** (zoals in Homo game): tandwiel rechtsboven op het startscherm, keuze Vanzelf/Laag/Gewoon/Hoog, standaard Vanzelf.
  Telefoon = Gewoon (zoals altijd), computer = Hoog; loopt het spel 5 tellen te traag, dan een stand lager. Keuze blijft bewaard.
- **Rustiger geluid:** achtergrond zachter; kippen en haan vanzelf alleen af en toe; schoppen en slaan klinken altijd.
- **Sprekende kop:** klein fotootje rechtsboven, alleen tijdens steigertalk; geen verhalen van Jan meer in de chat.

## 5-12-2026 · Kies karakter, Jan en Nicole speelbaar

- **Startscherm:** het karakter dat je speelt staat groot in beeld, met een plaatje van zijn eigen 3D-figuur. Met **Kies karakter**
  open je een paneel met alle karakters; tik op een karakter om hem te kiezen. Werkt ook met een controller (kruis, A, B).
  De sprekende kop bij de stemmen gebruikt dezelfde plaatjes.
- **Jan is speelbaar:** rondlopen, zwemmen en maaien op zijn zitmaaier (een oude Sears-tuintrekker). Waar hij rijdt, wordt het gras
  kort en lichter met maaistrepen; het groeit langzaam weer aan. Echt motorgeluid.
- **Nicole is speelbaar:** de hoopjes van de teckels opruimen, zwemmen, slaan en schoppen.
- Jan en Nicole vissen niet: geen hengels, boten, stoelen met hengel of steigertalk. Speel je een van hen, dan loopt die niet ook
  nog als bewoner rond.
- Steigertalk kent nu ook Jan en Nicole (samen spelen).
- Getest met `node tools/karakter.cjs`, `tools/test.cjs`, `tools/laadcheck.cjs`, `tools/controllermenu.cjs`; schermafbeeldingen met
  `tools/karakterbeeld.cjs`.
