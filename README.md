# Peppie et les Cocks

Een visspel in de browser (three.js) over vier vrienden, **de Cocks**, op vakantie aan de **Lot bij Le Temple-sur-Lot** (Frankrijk).
Je speelt één van hen: **Paul** (de rooie), **Bob** (de kale), **Dave** (pet op) of **Wim** (de strepenkijker, drinkt alleen Fristi).
Wim draagt zijn eigen donkerblauwe visshirt ("I'M OVERWORKED & UNDERFISHED" met een baars) en zwarte klompen; Dave een lichtgrijs joggingpak met een open vest over een zwart T-shirt (en een poepvlek achterop).
Je loopt vrij rond op het domein: het huis met de toren, het zwembad, het gazon en drie steigers aan de rivier. Je vist vanaf de kant,
vanuit je eigen bellyboat met een livescope, of vanuit de groene boot; je drinkt, proost, voert, vecht, rijdt auto, en 's nachts gaat de
hoofdlamp aan. De andere drie leven intussen door, net als de kippen, de vijf teckels ("Pleurisbeesten") en de bewoners Jan en Nicole.

Het spel draait op een telefoon (aanraken) en op een pc (toetsen en muis). Op de telefoon schakelt het zelf naar een lichtere stand.

Het spel is gemaakt door Bob en Paul, met Claude. Wat het moet worden staat in [`PLAN.md`](PLAN.md); hoe we werken in
[`CLAUDE.md`](CLAUDE.md) en [`CONTRIBUTING.md`](CONTRIBUTING.md).

---

## Inhoud

1. [Starten](#starten)
2. [Wat je kunt doen](#wat-je-kunt-doen)
3. [Bediening](#bediening)
4. [Opbouw van de code](#opbouw-van-de-code)
5. [Werkwijze](#werkwijze)
6. [Bronnen en licenties](#bronnen-en-licenties)
7. [README bijhouden](#readme-bijhouden)

---

## Starten

### Online

`main` staat op GitHub Pages: <https://mailbvandongen-eng.github.io/peppie-et-les-cocks/> (de repo is
`github.com/mailbvandongen-eng/peppie-et-les-cocks`). Rechtsonder in het beeld staat de versie (datum en tijd van de laatste update); tik erop op het startscherm voor "Wat is er nieuw". Staat er een nieuwe versie online, dan krijgt de menuknop een oranje bolletje en staat bovenaan het startscherm "Nieuwe versie · bijwerken".

### Lokaal

Het spel bestaat uit gewone bestanden, maar de browser laadt modules en modellen alleen via een webserver (niet via `file://`).
Vanuit de spelmap:

```
python tools/lokaal/server.py          # -> http://127.0.0.1:8080
python tools/lokaal/server.py 8000     # andere poort
```

Deze server stuurt `Cache-Control: no-store` mee, zodat een gewone verversing (F5) altijd de nieuwste bestanden laat zien.

### Het menu

Op het startscherm staat het karakter dat je speelt groot (een plaatje van zijn 3D-figuur, `assets/karakter/`). **Kies karakter** opent
een paneel met alle karakters: Paul, Dave, Bob, Wim, Jan en Nicole (de lijst staat in `src/karakters.js`; er kunnen er meer bij). Tik op
een karakter om hem te kiezen; het paneel gaat dicht (ook met ✕ of een tik ernaast). Dan **Spelen**. Je keuze wordt onthouden. Een figuur
die iemand anders op dat moment speelt, staat grijs (bezet). Met een controller: het kruis kiest, A doet, B sluit het paneel. Met **Menu**
linksboven ga je terug.

- **Jan** loopt rond, zwemt en maait het gras op zijn zitmaaier (zie *De zitmaaier*). Hij vist niet.
- **Nicole** ruimt de hoopjes van de teckels op (A bij een hoopje), zwemt, en slaat en schopt. Ze vist niet.
- Speel je Jan of Nicole, dan loopt de bewoner Jan of Nicole niet ook nog rond; Bob slaapt in de toren en de andere drie Cocks zijn buiten.

### Adresparameters

Achter het adres, bijvoorbeeld `http://127.0.0.1:8080/?snel`:

| Parameter | Wat het doet |
|---|---|
| `?snel` | lichte stand voor tests zonder videokaart: halve resolutie, geen schaduwen. Het spel zelf is hetzelfde. |
| `?grepen=uit` | handen niet met de grepen uit `assets/grepen.json` om voorwerpen leggen, maar met de oude armsturing (om te vergelijken). |
| `?kamer=naam` | samen spelen in een eigen kamer op de steigertalk-server in plaats van de gewone kamer `lot` (de tests gebruiken dit, zodat ze nooit een echte speler bezet houden). |
| `?schaduwoud` | tijdelijk, voor een voor/na-meting: de oude schaduwinstelling. |
| `?bundeloud` | tijdelijk, voor een voor/na-meting: niet samenvoegen wat stilstaat (en de boten, auto's en molens niet als één geheel bundelen; `src/bundel.js`). |
| `?instoud` | tijdelijk, voor een voor/na-meting: herhalingen niet als InstancedMesh tekenen. |
| `?lodoud` | tijdelijk, voor een voor/na-meting: geen afstandsgrens en de volle glasweergave op de telefoon (kleine dingen verder dan 60 m, het interieur van de vakantieboot, de zwembadrobot en glas met transmissie zoals voorheen). |

Telefoon of pc kies je niet zelf: een toestel met een aanraakscherm als hoofdbediening krijgt de telefoonstand
(zie `tools/basis/pc-en-telefoon.md`).

### Testbank, greepbank en assets-pagina

- **Assets-pagina**: `assets.html` (lokaal `http://127.0.0.1:8080/assets.html`, online achter het Pages-adres). Elk model, elke textuur
  en elk geluid met voorbeeld, grootte, driehoeken, texturen, bron, licentie en "nieuw". Gemaakt met `node tools/assets.cjs`.
- **Testbank**: `tools/testbank.html` (lokaal `http://127.0.0.1:8080/tools/testbank.html`). Elk model uit `assets/` bekijken en
  uitproberen: bewegingen afspelen, onderdelen aan/uit, Paul ernaast voor de maat. Lokaal ziet hij ook nieuwe modellen die nog niet in
  de catalogus staan; online leest hij `assets/catalogus.json`.
- **Greepbank**: het tabblad *Personages & grepen* in de testbank. Hier maak en toets je hoe een personage een voorwerp vasthoudt;
  het resultaat komt in `assets/grepen.json`. Rechtstreeks openen met `tools/testbank.html#greep/<personage>/<pad>/<handeling>`,
  bijvoorbeeld `#greep/paul/drank/fristi.glb/vasthouden`.
- **Vissen vasthouden** (regel R29): in `assets/grepen.json` staat onder `vissen` per soort en lengte welke houding een vis krijgt
  (*voor je borst*: een handpalm onder de kop en een onder de buik; *lippen*: de duim in de bek en een hand onder de buik; *aan de bek*: hangend
  aan de duim in de bek). De grepen per model maakt `tools/greepbank/vis-grepen.js` (`node tools/greepbank/test.cjs --maak vis/meerval.glb`),
  de vis legt `zetVis` in `src/grepen.js` (spel en greepbank). `node tools/greepbank/test.cjs --dekking` keurt af wat je vasthoudt zonder greep;
  de waakhond meet een vis in de hand met het scenario `visVast`.
- Voor scripts heeft de testbank een **zuinige stand**: `tools/testbank.html?zuinig=1&wie=paul,wim#greep/...` laadt alleen die
  personages (plus Paul), tekent alleen als een script erom vraagt (`await window.testbank.teken()`), en kent verder `px=0.5`
  (pixelverhouding) en `schaduw=1`. Zie `tools/asset-manager/regels.md` (R22).

---

## Wat je kunt doen

Het spel is een **sandbox** (Bob, 30-11): er is geen missiekeuze meer, alleen kiezen wie je bent en Spelen. De groene knop (**A**) en
de blauwe knop (**B**) rechtsonder krijgen steeds de tekst van wat je op die plek kunt doen.

### Rondlopen

- Over het hele terrein: gazon, zwembad, terras, oprit, de drie steigers (links bij de toren, midden, rechts onder de bomen).
- Lopen, rennen en sprinten. Wie iets draagt, sprint niet.
- Je botst tegen huizen, tafels en boten; tegen losse spullen aan lopen duwt ze opzij.

### De andere Cocks

- Wie je niet speelt, is een bot: ze kijken naar je als je dichtbij komt, nemen af en toe een slok (Wim van zijn Fristi, de rest bier) en
  zitten bijvoorbeeld aan de picknicktafel.
- Wie praat en een drankje in de hand heeft, gebaart met de vrije arm; de hand met de drank blijft rustig en rechtop (staand op heuphoogte,
  zittend voor de buik boven de dij).
- **Proost** (A) als je naast iemand staat: jullie heffen allebei je drank en de flesjes tikken.
- **Ga je mee?** (B): hij loopt achter je aan, zit naast je in de auto en wacht aan de kant als je gaat varen of zitten. **Blijf hier** (B)
  laat hem weer gaan.
- **Vechten**: slaan (twee snelle stoten en een zware) en schoppen (karatetrappen uit motion capture). Sla je een van de anderen, dan
  vecht hij terug. Wie neergaat, staat weer op; niemand raakt gewond.
- Dave plast af en toe van de rand van een steiger (vaker als hij gedronken heeft), en 's avonds staat hij soms ineens grijnzend met een
  biertje achter het glas van de tuindeur. Allebei alleen als Dave een bot is.

### Spullen oppakken en gooien

Stoelen (ook de groene kuipfauteuils bij het zwembad), emmers, het krukje, de Curver-box, de prullenbak, tafeltjes en het krat: **Pak op** (A), dragen, **Neerzetten** (A, ook bovenop iets
anders: stapelen) of **Gooien** (B, met twee handen). In het water drijven stoelen, emmers en de box; andere dingen zinken. Natuurkunde
met cannon-es.

### Cobra's (alleen Bob)

Speel je Bob, dan staat er bij vrij rondlopen een knop met een staaf vuurwerk (ook R1 op de controller, of toets C). Bob steekt de lont aan,
gooit de cobra in de kijkrichting (staat daar iemand of een stoel, dan mikt hij erop) en bukt met zijn handen voor zijn oren. De lont sist nog
even, dan de knal met een dreun die over het water naklinkt, een flits en een stofwolk. Losse stoelen in de buurt vliegen omhoog en vallen
terug; wie vlakbij staat of zit, valt achterover en krabbelt weer op. Kippen, teckels en schapen rennen weg. Niemand raakt gewond.
Getallen: `assets/gedrag.json` "cobra". Testen: `node tools/cobra.cjs` (met `BEELD=1` ook schermafbeeldingen).

### De meter van Wim (alleen Wim)

Speel je Wim, dan staat er bij vrij rondlopen en bij de steigertalk een knop met twee handen en een vis (ook L1 op de controller, of toets M).
Wim zet zijn ellebogen tegen zijn heupen, leunt iets achterover en steekt zijn onderarmen met platte handen naar voren, iets naar buiten:
zo groot was die vis. Twee korte knikjes, dan rustig terug. Wie dichtbij staat of zit en niets anders doet, doet het soms na; bij de
steigertalk en na een grote vangst doet een van de anderen het af en toe uit zichzelf. Samen spelen: de anderen zien het ook.
Getallen: `assets/gedrag.json` "meter". Testen: `node tools/wimmove.cjs` (met `BEELD=1` ook beelden). Icoon: twee keer "palm" (Lorc) en
"double-fish" (Delapouite) van game-icons.net, CC BY 3.0, samengevoegd.

### Zitten

Bij een losse stoel: **Zitten** (B). Je zit met je eigen drank, je hengel staat op een steun naast je met het aas op de bodem.
**Slok** (A) wanneer je wilt. Gaat de beetmelder en buigt de top: **Sla aan!** (A) en je staat op en drilt hem. Met **Opstaan** stop je.
De stoel draait naar het water; zet hem dus eerst neer waar je wilt zitten. Op een omgevallen stoel kun je niet zitten.
Iedereen zit op elke stoel met dezelfde som (`zetOpStoel` in `src/zitten.js`, ook in de steigertalk): de zitting wordt op het model zelf gemeten,
de onderkant van de billen (`m.billen`) komt erop, het midden van het lijf boven het midden van de zitting, de rug tegen de achterrand, en de voeten
gaan met beensturing op de vloer (de knieën omhoog als de stoel laag is of iemand lang, zoals Wim). Een stoel met een knoop `zit` zegt zelf waar de heup komt.
Regel R30: elke stoel wordt met alle vier getest (`node tools/waakhond/waakhond.cjs --scenario zitten`).

**Door de stoel zakken** (Wim): gaat Wim op een kunststof tuinstoel of een groene kuipfauteuil bij het zwembad zitten, dan bezwijkt die soms
(bij de kuipfauteuil breken alleen de vier hoekpoten af en zakt de kuip op de grond). De poten knikken uit,
de stoel klapt plat en Wim zit met zijn kont op de grond, krabbelt op en stapt naast de kapotte stoel (die is hard: je loopt er niet doorheen). Soms blijft er een stoelpoot in zijn kont steken: **Poot eruit** (A),
of als bot trekt hij hem er na een tijdje zelf uit. Daarna is de poot een los ding: oppakken, ermee **slaan** (een zwaai, je reikt verder)
en **gooien**. Wim is linkshandig: hij houdt de poot in zijn linkerhand en zwaait gespiegeld (wie links is: `mensen.linkshandig`). Wim loopt daarna ± 20 s mank. De kapotte stoel blijft liggen tot je het spel opnieuw laadt (op te pakken, niet om op te zitten).
Kans en tijden: `assets/gedrag.json`, `mensen.stoelbreuk`.

### Steigertalk

Met de knop 🍺 (vanaf elke plek): met z'n vieren op de middelste steiger, ieder met zijn eigen drank, en slap lullen. Ondertussen ligt
er een hengel uit met levend aas en een Deeper-werpsonar; het sonarbeeld zie je op een iPad aan de steiger. Komt er een meerval op het
aasvisje af, dan zie je dat op de iPad. **Slok** (A), **Proost** (B), bij een beet **Sla aan!** (A), en **Opstaan** om te stoppen.
Rondkijken gaat 360°: slepen over het beeld (vinger of muis), de rechterstick van de controller, of W A S D / de pijltjes; de camera draait om de rij
heen en kijkt een beetje omhoog of omlaag. Laat je los, dan blijft de blik staan; na Opstaan is de gewone camera terug.
Na een halve tot een hele minuut vertelt iemand een verhaal, regel voor regel in de chatbox (alleen bij jou, niet over het net). Nu één verhaal:
Jan, de buurman, die levend aas kan regelen. Nieuwe verhalen komen in `VERHALEN` bovenin `src/steigertalk.js`.
Achter de stoelen staat het tafeltje met het madenbakje (zie De kippen): de kippen komen erop af. Staat er een binnen bereik, dan verschijnt
de knop **Mep** (de vuist, of J): je slaat vanuit je stoel met je vrije linkerhand (de drank zit rechts) en de kip vliegt kakelend weg; later
komt hij terug. De anderen meppen er ook af en toe een van het tafeltje.

**Jan en Nicole** (Bob 5-12) doen ook mee: speel je een van hen, dan zit je erbij (zonder hengel), en als bewoner komen ze soms vanzelf.
Jan drinkt rode wijn uit de fles en zuipt als een ketter; is de fles leeg, dan valt hij van zijn stoel, krabbelt op, pakt een nieuwe fles
van naast zijn stoel en gaat weer zitten. Nicole drinkt witte wijn uit een glas. Zit een van hen er zonder de ander, dan vraagt die steeds
een sigaret aan Paul of Dave: die gooit het pakje Marlboro, er gaat een sigaret uit, opsteken, roken en wegschieten, en dan een nieuwe.
Met z'n tweeën vragen ze niets. Ondertussen boert en scheet iemand af en toe (echte opnames); dat stopt als iemand typt in de chat.
Alles in `src/rookwijn.js`, de getallen in `assets/gedrag.json` (steigertalk).

### Vissen vanaf de kant

Op een steiger: **Vissen** (B). **Werp** (A): je werpt over de kop in, de dobber ligt op het water. Gaat de dobber onder: **Sla aan!** (A),
anders **Haal in**. Dan de **dril**: houd A vast om in te draaien en houd de spanningsbalk groen. Te veel spanning en de lijn breekt (bij
een grote vis soms ook de hengel), te weinig en hij hangt slap en schiet los. Je vangt brasem, karper, snoekbaars, barbeel en soms een
meerval. Soms zit er rommel aan de haak (een blikje, een oude molen), met een grap. **Stoppen** (B) brengt je terug.

Een gevangen vis neem je mee in je handen: **Loslaten** (A) in het zwembad (tot het vol is) of **Terug** (B) in de rivier.

### Vissen uit de bellyboat

Ieder heeft zijn eigen bellyboat, aangemeerd bij de linker steiger: Paul en Bob een zwarte Raptor 180, Wim een Black Cat Battle Boat,
Dave een groene MADCAT. Loop erheen en **Instappen** (A).

- **Varen** met de stuurknop. Boten botsen tegen elkaar en ketsen af.
- **Verticaal vissen**: de hengel steekt recht vooruit, de lijn hangt recht omlaag. Eerst de vis zoeken:
  - Paul, Bob en Dave hebben een **livescope** (Garmin LiveScope, nagebouwd naar Bobs opname): een vooruitkijkend sonarbeeld. Draai de
    transducer door over het beeld te vegen. Je ziet scholen witvis, kleine meervallen ("kikkervisjes": dikke kop, dunne staart), bolle
    karpers, en in de diepe kolken de reuzen. Onder water staan oude muren en takken van omgevallen bomen.
  - Wim heeft de **strepenkijker** (een Lowrance Eagle 5 met SplitShot-transducer): een gewone CHIRP-sonar die recht omlaag kijkt en van rechts naar links schuift; een vis wordt een Zijn stroomkabeltje moet hij eerst op het terrein vinden (`src/kabel.js`); daarna zit het een beetje los: om de 20 à 60 s knippert het scherm even of valt het een paar tellen uit (`losse_kabel` in `assets/gedrag.json`).
    boogje of een streep.
  - Een korte tik op het sonarscherm bedient de knoppen van het toestel (bereik, gevoeligheid, pauze).
- Vaar tot de vis onder je hengeltop hangt, laat het aas zakken (▼) of haal het op (▲) tot zijn diepte, en tik (rode knop A) tot hij pakt.
  Grote meervallen moet je lokken: optillen, laten zakken, stilhouden. Zakt het aas in een tak, dan zit je vast: til op (▲).
- **De dril**: het beeld gaat naar je bodycam. Draai in met de rode knop, pomp met ▲ ▼, en zet de **slip** met + en −. Een grote vis
  sleept je mee over het water. Te strak: lijnbreuk; te slap: los.
- **Weergave** rechtsboven: *Hoog* (van achter en boven), *Zelf* (door je eigen ogen; slepen = rondkijken) of *Scope* (het sonarscherm groot).
- Bij de kant: **Uitstappen** (B). Je boot blijft liggen waar je uitstapt.

### De groene boot: lijnen uitvaren

De groene roeiboot met elektromotor ligt aan de linker steiger: **Instappen** (A). Op de steiger staan twee meervalhengels op steunen.
Vaar het aas uit naar de MADCAT-boei en **Uitleggen** (A): de lijn loopt dan van de hengeltop naar de boei. Terug aan de steiger
**Uitstappen** (B). Pakt er een meerval, dan gaat de beetmelder: ren naar die hengel en **Sla aan!** (A, rood) voor de dril vanaf de kant.
Op de top van elke meervalhengel zit een Black Cat Big Bells: bij een beet slingeren de twee bellen en rinkelt de hengelbel mee.

Achter de middelste steiger staan twee karperhengels in Ultimate Sand Spikes in het gras, links en rechts, zodat je in het midden tussendoor naar de steiger loopt.
De steunen staan schuin naar het water, de lijnen lopen van de toppen het water in. Op elke hengel zit een Mad Cat Smart Alarm MCL (beetmelder, boven de bovenste houder)
en een Black Cat Big Bells op de top. Bij een beet piept de melder, brandt het lampje en rinkelen de bellen; er bijt daar nog geen vis (alleen `W.grasHengels.beet(i)`).

De portofoon-geluiden (ruis en roger-piep) staan klaar in `geluid.portofoon()` (`src/main.js`), maar het spel heeft nog geen handeling met de portofoon.

### Auto rijden

Op de parkeerplaats achter het huis staan Bobs zwarte RAV4 en een zilvergrijze Vito. **Instappen** (A), rijden met de stuurknop (opzij =
sturen, vooruit/achteruit = gas en remmen) over de echte wegen uit de IGN-kaart, en **Uitstappen** (B). De auto helt mee met het terrein,
botst tegen huizen en bomen en rijdt de Lot niet in.

### Voeren en de spullen van Paul

- **Voeren** op de middelste steiger: bij de zak pellets **Schep** (A) pakken; dan **Voeren** (A, een onderhandse zwaai), of bij de grote
  zwarte bak **Bak vullen** (drie scheppen), **Halibut** erover gieten (B, zonder schep) en **Omscheppen**. **Neerleggen** (B) legt de schep
  terug. Er ligt olie op het dek: wie giet of omschept, kan uitglijden en in het water vallen (Dave het vaakst); daarna zijn zijn kleren
  een tijd nat. De kippen en de teckels komen op het voer af.
- De madenbak op de linker steiger (de kippen eten eruit).
- De karpertent met stretcher en de JBL-speaker, met whisky en een Kronenbourg ervoor: **Muziek** / **Stil** (A) bij de JBL, met echte muziek.
- Het witte afdekzeil op het gras: **Uitklappen** / **Opvouwen** (A).
- De onthaakmat (Bob 4-12): **Uitrollen** / **Oprollen** (A), **Meenemen** / **Neerleggen**. Met een vis in je handen: **Op de mat**, dan **Meten** (de lengte staat kort bij de staart), **Foto** (een maat maakt hem, met flits) en **Verlaat** (de vis weer in je handen). Een reus (vanaf 1,80 m): een maat knielt mee. Soms een klap van de staart: "auw!". **Terug** aan de waterkant of op de steiger: knielen, de vis in het water houden, loslaten.
- De zwembadrobot maakt in banen het zwembad schoon, met zijn drijvende kabel naar de voeding.
- Verder op het terrein: de vakantieboot aan de rechter steiger, een stalen bootje op het gras, een koelkast, meubels, parasols,
  potplanten en een picknicktafel.

### Dieren

- **Kippen**: een troep van allerlei kleuren met een haan (op de telefoon wat minder). Ze pikken, scharrelen, rennen weg als je op ze af
  rent, en stormen af op de roze verrassing die af en toe in het gras ligt. Een geschopte kip vliegt de lucht in. Belandt er een in het
  water, dan dobbert hij en peddelt naar de kant, tenzij een grote meerval hem van onderen weghapt of een beverrat hem grijpt: die
  komt uit de oever, zwemt met kop en rug boven water naar de kip, bijt, en zwemt ermee terug naar de oever of duikt meteen onder
  (`src/beverrat.js`, model `assets/dieren/beverrat.glb`, op de telefoon de `.tel.glb`; pas geladen bij de eerste kip in het water).
  Op de middelste steiger (die van de steigertalk, achter de stoelen naast de parasol) staat altijd een wit kunststof tafeltje met een
  open madenbakje. Tijdens de steigertalk komen de kippen er over de steiger op af; daarbuiten komt er hooguit af en toe een langs. Ze
  wachten eromheen, springen fladderend op het blad (hooguit twee tegelijk, elk op een eigen plek), pikken maden en springen er weer af;
  een wachter jaagt soms een andere weg. Als ze niet eten, krabbelen ze in het gras of nemen ze een stofbad (`src/madentafel.js`,
  instelbaar in `assets/gedrag.json` "dieren/kip.glb".tafel en .acties).
- **De Pleurisbeesten**: vijf teckels, van zwart tot lichtbruin. Ze snuffelen, rennen elkaar na, schijten het terrein onder en pakken
  regelmatig een kip (en lopen dan rond met een bek vol veren). Loop je hard op ze af, dan rennen ze weg. Horen ze het fluitje van de
  badmeester, dan rennen ze naar het torentje en blaffen ze naar boven (zie hieronder).
- **De badmeester.** Springt of valt iemand in het zwembad en is Bob een bot (niet online), dan staat Bob even later in het open raam van
  het torentje. Hij haalt zijn rode fluitje naar zijn mond, blaast drie stoten en gooit de oranje reddingsboei met twee handen in een boog
  het zwembad in. De boei drijft en blijft liggen; vanaf de rand pak je hem op zoals elk los ding. De teckels komen op het fluitje af, gaan
  onder het raam staan en blaffen met hun kop omhoog, ieder op zijn eigen moment. Daarna verdwijnt Bob weer (terug in bed) en houden de
  teckels na een tijdje op (`src/badmeester.js`; kans, tijden en hoe lang de teckels blaffen: `assets/gedrag.json` "zwembad/badmeester").
  Het torentje is van binnen nog niet begaanbaar (issue #39): Bob staat direct in de raamopening, met zijn bovenlijf boven de vensterbank.
  Het fluiten en het dragen van de boei gaan met de grepen uit de greepbank (`tools/greepbank/badmeester-grepen.js`); de waakhond speelt
  het na met het scenario `badmeester`.
- **De dikke pad** (een flinke gewone pad van 15 cm) zit 's avonds en 's nachts op de rand van het zwembad. Kom je te dichtbij, dan
  springt hij het water in. Overdag kruipt hij door de tuin rond het bad en springt hij soms zelf het bad in; Nicole vist hem er dan uit
  met haar schepnetje en zet hem op het gras (`src/pad.js`, `src/nicolenet.js`; getallen in `assets/gedrag.json` "dieren/pad.glb").
- **Het zwembad** heeft kleine blauwe mozaïektegeltjes van 5 cm in gemengde tinten en een rand van grijs-beige korrelige steen
  (`tools/zwembad/tegels.py`, naar Bobs foto `ref/zwembad-tegels-pad-zeehond.jpg`). Op het water dobbert een **thermometer met een wit
  zeehondje**: hij deint mee, tikt zacht tegen de wand en gaat opzij als je ertegenaan zwemt (`src/thermometer.js`). Test: `node tools/zwembad2.cjs`
  (close-ups: `BEELD=1 MOOI=1 ALLEEN_BEELD=1 node tools/zwembad2.cjs`).
- **Vissen** in de rivier: honderden, van kleine voorns tot reuzenmeervallen; je ziet ze in het heldere water en op de sonar. Aan het
  oppervlak kringen van azende vissen en af en toe een springende karper.

### De zitmaaier

Naast het grindpad staat Jans zitmaaier, een oude Sears-tuintrekker. Speel je Jan, dan stap je erop met **Instappen** (A), rij je met de
stuurknop (opzij = sturen, vooruit/achteruit = gas en remmen) en stap je af met **Uitstappen**. Waar je rijdt, maai je: het gras wordt kort
en lichter, met de strepen van je maairichting, en de grassnippers vliegen er rechts uit. Daarna groeit het langzaam weer aan (± 6 minuten).
Het gazon is een raster van 25 cm met de lengte van het gras; rond jou staat het lange gras als sprieten (`src/maaier.js`).

### De bewoners

- **Jan** loopt mank en blijft vaak staan, met een hand in zijn rug of voorovergebogen met zijn handen op zijn knieën.
- **Nicole** loopt de hoopjes van de teckels af en ruimt ze op.
- **Nicole en de vissen in het zwembad.** Zwemmen er vissen in het zwembad, dan wordt Nicole helemaal gek: ze roept iets in de chat, rent naar haar
  heel oude schepnetje (tegen de gevel van het lage gebouw, links van de koelkast), rent naar de huiskant van het bad en schept op haar hurken
  met wilde, haastige halen naar de vissen. Het lukt nooit: de vis schiet weg, het net komt leeg boven; ze schudt nee en moppert. Na een tijdje
  geeft ze het op, zet het netje terug en gaat verder met wat ze deed (`src/nicolenet.js`). Hoe snel ze het ziet, hoe lang ze het probeert en
  hoe vaak: `assets/gedrag.json` "spullen/schepnet.glb". De handen liggen op het handvat met de grepen uit de greepbank (`tools/greepbank/schepnet-grepen.js`);
  de waakhond speelt het na met het scenario `nicoleNet`.

### De karperboot van Lot Experience

Af en toe vaart de Alu Shark van Lot Experience langs. Hij komt van hun eigen plek: het kaartpunt op lotexperience.com,
44.384707 N, 0.505122 O, ± 450 m stroomafwaarts van ons. Vanaf de steiger zie je hem dus van links komen. Hij vaart rustig
midden over de rivier langs het domein, stroomopwaarts, en verdwijnt rechts. Soms komt hij later terug, weer naar huis.
Je hoort zijn buitenboordmotor aanzwellen en wegsterven, en achter de motor en langs de boeg zie je wat schuim. Je eigen boot ketst
op hem af. Ligt er iets op zijn pad, dan houdt hij in en wijkt uit, maar alleen waar het diep genoeg is. Aan de motor zit
schipper **Wouter** (`assets/mensen/wouter.glb`, Paul 1-12): een verzonnen karpergids in een flessengroen werkshirt met een zandkleurig
vlakje op de borst (geen logo of naam), een donkergrijze korte broek, donkere schoenen, een kakikleurige pet, kort donker haar en een volle
donkere baard. Hij is gemaakt zoals de Cocks (`tools/ubc/bouw.py`, `tools/ubc/mensen.json`) en wordt pas geladen als de boot voor het eerst komt.
Hij zit gehurkt naast de motor met zijn rechterhand om het handvat van de helmstok, zijn zolen op het dek. Hoe vaak, hoe snel en hoe ver,
en waar en hoe de schipper zit (`schipper`, `schipper_houding`, `schipper_plek`, `schipper_hand`, `schipper_rechtop`), staat in
`assets/gedrag.json` ("boten/karperboot.glb").

### Nacht

Met 🌙 / ☀️ (linksboven) wissel je tussen dag en nacht. 's Nachts is het donker met alleen de maan, brandt er een groene lamp op de
middelste steiger, heeft iedereen een hoofdlampje op, branden de ramen van het huis, en hoor je krekels in plaats van vogels.

### Samen spelen

Het spel verbindt met de steigertalk-server (`talk.bobvindt.nl`, op Bobs server; code in `server/steigertalk.mjs`). Wie je kiest ben
jij; logt iemand anders in als een van de andere drie, dan neemt hij die figuur over en zie je hem echt doen wat hij doet. Met 💬 open
je de chat. De server bewaart elke sessie (wie er was, de berichten en de vangsten): `talk.bobvindt.nl/logboek`.

### Geluid

Alleen echte opnames: de rivier met vogels, wind in de bomen, kabbelend water bij de oever, krekels 's avonds, kippen en de haan, de
plons, de slip en de reel (van Bob), proosten, slokken, de beetmelder, de auto, klappen en trappen, en muziek uit de JBL.
De badmeester: het fluitje (drie korte stoten) en blaffende teckels (`fluitje.mp3`, `teckel-blaf.mp3`).
**Worms-stemmen** (Bob 25-12, `src/wormsstem.js`): Bobs eigen opnames van de Nederlandse stemmen uit Worms (`assets/geluid/worms/`).
Af en toe, op een passend moment, zegt iemand een korte zin vanaf zijn eigen plek (de namen zijn die van de opnames): Bob bij het
gooien van een cobra (FIRE, INCOMING, TAKECOVER …); als er iemand omvalt Bob (FATALITY, FIRSTBLOOD, FLAWLESS) of wie valt (OOFF, UH-OH,
WHATTHE), en later soms wraak (REVENGE, ILLGETYOU …); wie met stoel en al de Lot in gaat (NOOO, OOPS, OHDEAR, WOBBLE) of de dader (BYEBYE,
BUNGEE), en als hij eruit is soms wraak; bij een klap het slachtoffer (OUCH, OW, LEAVEMEALONE, GOAWAY) en bij een zware klap de dader
(DRAGONPUNCH, FIREBALL); bij een vangst, een grote vaker (AMAZING, PERFECT, VICTORY …); vis kwijt of mis (BUMMER, MISSED, STUPID); bij de
meter van Wim een ander (AMAZING, BRILLIANT); tussendoor bij de steigertalk en vrij rondlopen (BORING, HELLO, HURRY …); springen in het
zwembad (JUMP). Een kleine kans per moment, daarna 20 à 40 s rust, nooit twee keer dezelfde zin achter elkaar, niet op het startscherm
en niet door de echte stemmen heen. Ze worden pas na het startscherm geladen. Getallen: `assets/gedrag.json` "wormsstem";
test: `node tools/wormsstem.cjs`.
Zie [Bronnen en licenties](#bronnen-en-licenties).

### Oude missies (nog in de code, niet in het menu)

Uit de eerste versie staan nog vier missies in `src/main.js`. Je komt er niet meer bij vanuit het menu; de test (`tools/test.cjs`)
speelt ze wel, en in de browserconsole start je ze met `__spel.start("belly")`, `"kant"`, `"drone"` of `"rat"`.

- **De reus van de Lot** (`belly`): met de bellyboat een meerval van 2 meter of meer vangen.
- **Vanaf de kant** (`kant`): drie vissen vangen vanaf de steiger.
- **Wakker worden!** (`drone`): Paul en Bob vliegen stomdronken met de drone (een DJI Mini) door het open raam van de toren en laten een
  glas water op de slapende Dave vallen. Stuurknop = vliegen, ▲ ▼ = hoogte, **Laat los** (A). Drie glazen, beperkte accu.
- **Beverratten** (`rat`): vijf beverratten vanaf de steiger in de kooi scheppen (**Schep**, A) voor de tijd om is. Wie rent, jaagt ze
  onder water.

---

## Bediening

| Wat | Telefoon (aanraken) | Pc (toetsen en muis) |
|---|---|---|
| Lopen, varen, rijden, vliegen | stuurknop linksonder | W A S D of de pijltjes |
| Rondkijken (ook 360° in de steigertalk) | slepen over het beeld | slepen met de muis (knop ingedrukt); in de steigertalk ook W A S D of de pijltjes |
| Rennen | 🏃 (aan/uit) | Shift ingedrukt houden |
| Knop **A** (groen; rood bij een beet of in de bellyboat) | tikken; vasthouden = indraaien in de dril | spatie |
| Knop **B** (blauw) | tikken | E |
| ▲ / ▼ (aas op en neer, pompen, drone omhoog/omlaag) | knoppen rechtsonder | R / F |
| Slaan (in de steigertalk: **Mep**, als er een kip binnen bereik is) | 👊 | J |
| Schoppen | 🦵 | K |
| Steigertalk | 🍺 | (alleen de knop) |
| Opstaan (uit een stoel of de steigertalk) | **Opstaan** linksonder | (klik op de knop) |
| Transducer draaien (bellyboat) | vegen over het beeld of het sonarscherm | Q of Z (links), C (rechts), of slepen |
| Sonar bedienen (bereik, gevoeligheid, pauze) | korte tik op het sonarscherm | klik op het sonarscherm |
| Weergave in de bellyboat | *Hoog* / *Zelf* / *Scope* rechtsboven | idem, klikken |
| Slip in de dril (bellyboat) | + en − | idem, klikken |
| Dag / nacht | 🌙 / ☀️ | idem, klikken |
| Chat (als je verbonden bent) | 💬, typen, ➤ | 💬, typen, Enter |
| Terug naar het menu | **Menu** linksboven | idem |

De camera draait vanzelf weer achter je aan als je loopt en een tijdje niet zelf rondkijkt.

---

## Opbouw van de code

Geen bouwstap en geen pakketbeheer voor het spel: `index.html` laadt `src/main.js` als ES-module; three.js en de andere bibliotheken
staan in `lib/`. Elk bestand krijgt een eigen kenmerk (`?v=<hash van de inhoud>`): de browser gebruikt nooit een oude versie, en na een update
komt alleen wat echt veranderd is opnieuw binnen (`node tools/versie.mjs`, ook in de pre-commit hook, schrijft de lijst `window.HASH` in
`index.html` en het versienummer in `versie.json`).

Opstarten (5-12, sneller laden):
- `src/opstart.js` (gewoon script, vóór de modules): zet het kenmerk op elk adres (fetch, `new Audio`; de three.js-laders via `src/lader.js`),
  registreert de service worker en haalt bij het openen meteen alle bestanden op die tot het startscherm nodig zijn, zes tegelijk
  (`data/opstart.json`, in volgorde van gebruik; opnieuw maken met `node tools/laden.cjs lijst` als er veel bij is gekomen).
- `sw.js` (service worker): bestanden met een kenmerk eerst uit de eigen cache (op de telefoon bewaard, ook als iOS de gewone cache leegt),
  `index.html` eerst van het netwerk. Herlaadt nooit zelf; een nieuwe `sw.js` werkt pas na de volgende start. `?geensw` = zonder.
- `node tools/laden.cjs`: meet en controleert de opstart zoals op 4G (10 Mbit/s, 60 ms): eerste start, tweede start, na een update.

### `src/` (de spelcode)

| Bestand | Wat het doet |
|---|---|
| `src/main.js` | het hart: beeld en licht, laden, het menu, de bediening, de camera, alle spelstanden (vrij rondlopen, vissen vanaf de kant, bellyboat, zitten, steigertalk, rijden, groene boot en de oude missies), de dril en de hoofdlus |
| `src/wereld.js` | de Lot (170 m breed) met oevers, bos, heggen en de huizen van het dorp uit `data/lot.json`; de rivierbodem als hoogteveld met diepe kolken |
| `src/domein.js` | het huis aan de Lot met de toren, de schuur, het zwembad, het terras en de drie steigers, naar Bobs foto's en de luchtfoto |
| `src/bundel.js` | minder tekenopdrachten voor hetzelfde beeld: wat stilstaat wordt per vak van 12 m en per materiaal samengevoegd, herhalingen worden een InstancedMesh, boten/auto's/molens die als één geheel bewegen worden per materiaal gebundeld, en op de telefoon worden kleine dingen ver weg niet getekend. Wat je kunt oppakken of wat beweegt blijft los (plan-snelheid stap 4-6) |
| `src/grond.js` | de grond met echte texturen: gras, modder en stenen aan de oever, de kiezelbodem van de rivier |
| `src/verte.js` | de overkant en de heuvels van het Lotdal uit de echte hoogtes en luchtfoto van IGN (`data/overkant.json`, `assets/overkant.jpg`) |
| `src/water.js` | het water: helder, met spiegeling, golfjes en zonneglinstering |
| `src/natuur.js` | de bomen: esdoorns, treurwilgen en populieren, dichtbij als model, ver weg als plaatje |
| `src/planten.js` | waterplanten aan de overkant: fonteinkruid, waterlelies en riet |
| `src/structuur.js` | structuur onder water: oude muren en takken van omgevallen bomen, waar de vis zich verzamelt |
| `src/meubels.js` | de meubels van het domein als echte modellen (stoelen, tafeltjes, parasols, emmers, ligbedden, banden) |
| `src/spullen.js` | Pauls spullen: madenbak, pellets en halibut, karpertent met JBL en muziek, afdekzeil, zwembadrobot, vakantieboot, stalen bootje, koelkast; vis loslaten in het zwembad; restaurantbelletje (A: "ding") en menukaart op de picknicktafel |
| `src/onthaakmat.js` | de onthaakmat: uitrollen en oprollen (het spel legt het platte raster op een spiraal), meenemen, de vis erop, meten, staartklap, foto door een maat, snel terugzetten aan de rand; samen via steigertalk (spul "onthaakmat") |
| `src/voeren.js` | voeren met de voerschep, de bak vullen, halibut gieten, omscheppen en uitglijden |
| `src/fysica.js` | losse spullen met echte natuurkunde (cannon-es): oppakken, dragen, stapelen, gooien, drijven en zinken |
| `src/mensen.js` | de personages (vier Cocks, Jan en Nicole): laden, bewegingen, armsturing, bril, pet en GoPro |
| `src/grepen.js` | hoe een hand een voorwerp vasthoudt, met de grepen uit `assets/grepen.json` (dezelfde code als de greepbank) |
| `src/leven.js` | de anderen als bot: kijken, slokken nemen, proosten |
| `src/cobra.js` | cobra's gooien (alleen Bob): aansteken, gooien, bukken, de knal; stoelen de lucht in, mensen achterover |
| `src/meter.js` | de meter van Wim (alleen Wim): ellebogen tegen de heupen, onderarmen naar voren; de rest doet het soms na |
| `src/vechten.js` | slaan, schoppen en terugvechten; `omver`: achterover door een knal |
| `src/karate.js` | de karatebewegingen uit motion capture, omgezet naar animaties voor elk mensmodel |
| `src/zitten.js` | zelf zitten op een stoel met drank en een hengel op een steun, wachten op een beet |
| `src/kleding.js` | kleding over het lijf (lokaal, nog niet in het spel): `verbergOnder(mens, pak)` verbergt bij het aantrekken wat onder een pak zit (korte broek, huid, shirt, sneakers onder de bovenrand die het pak zelf meegeeft) en zet het bij het uittrekken terug; nu alleen gebruikt door `tools/waadpak/proef.js` |
| `src/stoelbreuk.js` | Wim zakt soms door een kunststof stoeltje of een kuipfauteuil: de stoel klapt in, soms een stoelpoot in zijn kont (eruit trekken, slaan, gooien; linkshandig in de linkerhand), daarna mank lopen |
| `src/steigertalk.js` | de steigertalk: met z'n vieren op de steiger, met de Deeper-sonar op een iPad en een hengel met levend aas; kippen meppen van het madentafeltje |
| `src/rookwijn.js` | Jan en Nicole bij de steigertalk: sigaretten bietsen bij Paul en Dave en roken, rode en witte wijn, Jan valt van zijn stoel als zijn fles leeg is, boeren en scheten |
| `src/paulspullen.js` | Pauls spullen uit PR #130 in het spel: Marlboro en asbak op de buitentafel, de tennisbal (een teckel rent erachteraan), het tuingereedschap tegen het schuurtje, eieren en jam in de keuken, het kledingrek in de slaapkamer, de telefoon en de bloempotjes in gîte A; test `tools/paulspullen.cjs` |
| `src/redding.js` | De redding: na het fluitje van de badmeester soms de reddingsheli boven het zwembad (lierhaak zakt), met iemand in de Lot soms de reddingsboot van de sapeurs-pompiers; pas geladen bij de eerste keer |
| `src/samen.js` | samen spelen: verbinding met de steigertalk-server, wie er online is, chat |
| `src/bellyboat.js` | de bellyboten (Raptor, Black Cat, MADCAT) met hun Garmin-scherm, transducerstang, motor en hengels |
| `src/livescope.js` | het livescope-beeld, nagebouwd naar Bobs opname van zijn Garmin LiveScope |
| `src/chirp.js` | Wims strepenkijker: een gewone 2D CHIRP-sonar |
| `src/controller.js` | losse controllers (Bob): PlayStation, Xbox, Backbone, Razer Kishi, GameSir via de Gamepad-API; schema in `tools/besturing.md` |
| `src/iconen.js` | de iconen op de knoppen (Bob), van game-icons.net (CC BY 3.0) |
| `src/ultralight.js` | Wims ultralight (Bob): lichte spinhengel met een worm, uitgooien met één hand, vissen op blackbass |
| `src/zwemmen.js` | zwemmen in het zwembad (Bob): erin springen of bommetje, schoolslag, duiken, eruit klimmen |
| `src/binnen.js` | de duiventil van binnen (Bob): planken wanden, tegels, plafondventilator, bank, fauteuil, kleed, tv en schilderijen; de trap naar de slaapkamer |
| `src/stemmen.js` | echte stemmen uit Bobs video's (wie wat zegt, hoe hard) en het blauwe bootje dat wiebelt als je ertegenaan loopt |
| `src/wormsstem.js` | de Worms-stemmen (Bobs eigen opnames): af en toe een passende zin van wie erbij is, met kans, rustpauze en zonder herhaling |
| `src/lader.js` | één lader voor alle modellen (`laadGlb`, `glbLader`): meshopt aan, `?v=<versie>`, desgewenst de lichte `.tel.glb` |
| `src/wiskunde.js` | de kleine rekenhulpjes op één plek: `V`, `tussen`, `bereik`, `kies`, `klem`, `glad`, `gladTussen`, hoeken en `afstandXZ` |
| `src/vissen.js` | het visbestand: honderden vissen rond de speler, te zien in het water en op de sonar |
| `src/meerval.js` | aasgedrag (wanneer een vis pakt) en de dril met een meerval |
| `src/meervalhengel.js` | de korte, zware meervalhengel met de multiplier bovenop, die in de dril dubbel buigt |
| `src/hengel.js` | de hengel en molen voor vissen vanaf de kant, en hoe je de hengel vasthoudt bij wachten, werpen en drillen; de vislijn (`maakLijn`, `spanLijn`, `LIJN`) en de beetmelder (`maakMelder`, `MELDER`) die elke visplek gebruikt |
| `src/grashengels.js` | de twee karperhengels in Sand Spikes in het gras achter de middelste steiger, met beetmelder en bellen |
| `src/groeneboot.js` | de groene boot: lijnen uitvaren naar de MADCAT-boei, beetmelders en Big Bells-hengelbellen op de steiger |
| `src/langsvaart.js` | de karperboot van Lot Experience die af en toe midden over de rivier langsvaart (en soms terug), met motorgeluid en kielzog |
| `src/rijden.js` | rijden met de RAV4 of de Vito over de echte wegen |
| `src/kippen.js` | de kippen, de roze verrassing en de kip in het water |
| `src/madentafel.js` | het tafeltje met het open madenbakje op de steiger van de steigertalk: kippen springen erop en pikken (vooral tijdens de steigertalk); ook krabbelen, stofbaden en wegjagen |
| `src/teckels.js` | de vijf Pleurisbeesten: snuffelen, schijten, kippen pakken |
| `src/pad.js` | de pad op de rand van het zwembad, 's avonds en 's nachts |
| `src/bewoners.js` | Jan (mank, rugpijn) en Nicole (ruimt de hoopjes op); speel je hen zelf, dan staan ze stil als bewoner |
| `src/karakters.js` | de karakters die je kunt spelen (Kies karakter): naam, titel, visser of bewoner |
| `src/karakterkeuze.js` | het startscherm: het gekozen karakter groot, het paneel Kies karakter (tik, ✕, controller) |
| `src/maaier.js` | Jans zitmaaier: rijden, maaien (het raster met de graslengte, de sprieten, het maaispoor op de grond), aangroeien |
| `src/nicolenet.js` | Nicole probeert met haar oude schepnetje de vissen uit het zwembad te scheppen (en het lukt nooit) |
| `src/dave.js` | Dave die af en toe van de rand van de steiger plast |
| `src/daveraam.js` | Dave 's avonds achter het raam van de tuindeur |
| `src/beverrat.js` | de beverrat die een kip uit het water pakt: laadt het model pas bij de eerste kip in het water, zwemt erheen, bijt, zwemt weg of duikt (het gedrag in `src/kippen.js`) |
| `src/chezjan.js` | Chez Jan et Nicole (Bob): het belletje op de picknicktafel, de kaart, en Jan brengt altijd kip cashew |
| `src/weide.js` | de schapenweide en de dieren van het erf (Bob): schapen en de bok, de ezel, de kippenren en het schuurtje |
| `src/badmeester.js` | de badmeester: springt iemand in het zwembad en is Bob een bot, dan fluit Bob vanuit het raam van het torentje en gooit hij de reddingsboei; de teckels blaffen naar boven |
| `src/nacht.js` | de nacht: maan, hoofdlampjes, lamp op de steiger, verlichte ramen, krekels |
| `src/effecten.js` | stof, spetters, vuur en rook |

### `assets/` (modellen, texturen, geluid, data)

| Map of bestand | Wat erin staat |
|---|---|
| `assets/aas/` | aas en voer: dauwwormen, madendoos en maden, zakken witvisvoer, pellets, halibut |
| `assets/autos/` | de RAV4 en de Vito |
| `assets/bomen/` | populier, esdoorns, treurwilg |
| `assets/boten/` | de drie bellyboten, de vakantieboot, het stalen bootje, de karperboot van Lot Experience (`karperboot.glb` en de lichte `karperboot.tel.glb`; nog niet in het spel), de rivier-reddingsboot van de sapeurs-pompiers (Sillinger 470 PRORAID met Suzuki DF50A: `reddingsboot.glb` en de lichte `reddingsboot.tel.glb`; motor, schroef en stuurwiel als knopen, zit- en instapplekken; nog niet in het spel) |
| `assets/dieren/` | kip, de vijf teckels, de pad, de beverrat (pakt een kip in het water, `src/beverrat.js`; knopen `bek` en `waterlijn`) |
| `assets/drank/` | Fristi, Heineken (fles, blik, krat), Kronenbourg, whisky en glaasje, bierblik en krat |
| `assets/drone/` | de DJI Mini |
| `assets/elektronica/` | Garmin LiveScope (module, transducers, kabels, sets), de schermen van Paul, Bob en Dave, Wims Lowrance Eagle 5 met SplitShot HD, en de Clatronic-tafelventilator (`ventilator.glb` en `ventilator.tel.glb`, draaiende bladen en zwaaiende kop; nog niet in het spel, wacht op issue #39) |
| `assets/eten/` | eierdoos met 6 eieren, lege en volle jampot ("Jean et Nicole"); nog niet in het spel |
| `assets/geluid/` | alle geluiden (mp3) |
| `assets/hengels/` | karperhengel, molens, hengelsteunen, bel, beetmelder |
| `assets/kamperen/` | karpertent, stretcher, JBL, opvouwbare emmer |
| `assets/karate/` | `clips.json`: de karatebewegingen |
| `assets/kleding/` | de waadpakken: `waadpak-<naam>.glb` (aan te trekken, met het skelet van de Cocks en de hoogte van de bovenrand; verberg eronder met `src/kleding.js`; nog niet in het spel) en `waadpak-<naam>-hangend.glb` (dubbelgevouwen over de railing van het terras; wacht op de hekjes, issue #39) |
| `assets/luchtvaart/` | de reddingshelikopter van de Sécurité Civile (EC145 "Dragon"): `helikopter.glb` en de lichte `helikopter.tel.glb`; draaiende rotoren, deuren, zit- en instapplekken als knopen; nog niet in het spel |
| `assets/mensen/` | de personages (Paul, Bob, Dave, Wim, Jan, Nicole, en Wouter, de schipper van de karperboot) en `bewegingen.glb` |
| `assets/meubels/` | stoelen, tafels, parasol, prullenbak, potplanten, ligbed, band, picknicktafel, iPad, hoopje, veren |
| `assets/portret/` | de getekende portretten voor het menu |
| `assets/spullen/` | afdekzeil, vistassen, koelkast, Curver-box, voerschep, MADCAT-boei, portofoons, restaurantbelletje en menukaart (op de picknicktafel), het oude schepnetje van Nicole (`src/nicolenet.js`), Marlboro-pakje en -slof en een tennisbal (nog niet in het spel) |
| `assets/vis/` | meerval, karper, brasem, snoekbaars, voorn, zonnebaars |
| `assets/zwembad/` | zwembadrobot, kabel, voeding; het badmeesterfluitje (`fluitje.glb`) en de reddingsboei (`reddingsboei.glb`, uit de vakantieboot geknipt); beide gebruikt door de badmeester (`src/badmeester.js`) |
| `assets/_voorbeeld/` | voorbeeldplaatjes voor de assets-pagina (gemaakt door `tools/assets.cjs`) |
| `assets/*.jpg` | texturen: lucht, gras, bodem, oever, grind, pleister, baksteen, en de luchtfoto van de overkant |
| `assets/bronnen.json` | **bron en licentie per asset** (naam, bron, maker, licentie), en per model `botsing`: blok, romp, los of geen (met reden), zie R28 in `tools/asset-manager/regels.md`. Elk nieuw asset komt hier eerst in. |
| `assets/catalogus.json` | de catalogus voor de assets-pagina en de testbank, gemaakt door `tools/assets.cjs` |
| `assets/gedrag.json` | gedrag per dier en per persoon: trek in voer, tempo, poepen, de kip in het water, rommel aan de haak, uitglijden, plassen, de pad. Elk dier rolt bij de start zijn eigen waarden binnen het bereik. |
| `assets/grepen.json` | grepen per voorwerp: waar de handpalm zit en hoe krom elke vinger is (uit de greepbank); onder `vissen` hoe je elke vissoort vasthoudt, per lengte |

### `tools/` (gereedschap)

**Testen en meten**

| Wat | Waarvoor |
|---|---|
| `tools/omgeving.cjs` | de testopzet van alle browserscripts op één plek: playwright-core en Chrome vinden (Windows, Linux, Mac), de spelbestanden serveren onder `http://spel.test/`, de uitvoermap en de Chrome-vlaggen (rustig, SwiftShader of `SPEL_GPU=1`); `node tools/omgeving.cjs` toont wat er gevonden is |
| `tools/test.cjs` | speelt het spel kort af in een onzichtbare browser (vrij rondlopen, in- en uitstappen, vissen en de oude missies) en maakt beelden; `BUDGET=1` draait de budgettest erachteraan |
| `tools/budget.cjs`, `tools/budget.json` | de snelheidstest voor telefoon en pc: tekenopdrachten, driehoeken, textuurgeheugen, download en rekentijd per plek, vergeleken met het budget en de basis (`--help` voor de opties) |
| `tools/waakhond/` | een robot die het spel speelt en bugs zoekt (zweven, door het lijf, door elkaar varen ...); zie `tools/waakhond/README.md` |
| `tools/greepbank/` | de greepbank (code van de testbank) en de toetsen: `tools/greepbank/test.cjs` meet elke greep na, `tools/greepbank/alles.cjs` maakt en toetst automatische grepen; `rustig.cjs` laat tests op lage prioriteit draaien |
| `tools/testbank.html` | de testbank (zie [Starten](#testbank-greepbank-en-assets-pagina)) |
| `tools/kijk.cjs`, `tools/portret.cjs`, `tools/telefoon.cjs` | beelden om de kwaliteit te controleren: het domein vanuit vaste standpunten, de vier Cocks van voren, de bellyboat op een iPhone |
| `tools/huis.cjs`, `tools/huis.html` | het huis vanuit de standpunten van Bobs foto's (lichte kijkpagina) |
| `tools/model.cjs`, `tools/model.html` | één model los in beeld |
| `tools/besturing.cjs`, `tools/besturing.md` | de knoppen met iconen en een nagebootste controller (Bob); het schema van de besturing |
| `tools/blackbass.cjs`, `tools/ultralight.cjs` | Wim met de ultralight: uitgooien, beet, dril, landen; hengel wisselen en overboord tikken (Bob) |
| `tools/talkjn.cjs`, `tools/talkjn-beeld.cjs` | Jan en Nicole bij de steigertalk (sigaret bietsen en roken, wijn, van de stoel vallen, boeren en scheten, stil bij typen); de tweede maakt schermafbeeldingen op iPhone-formaat |
| `tools/bomen/` | de bomen en struiken uit EZ-Tree (Bob): generator en lijst, zie `LEESMIJ.md` |
| `tools/hard.cjs` | alles heeft een harde kant: boten niet door de steiger, auto, kippen en maten niet door meubels (Bob) |
| `tools/lokken.cjs` | stilstaan lokt de kippen, daarna een schop (Bob) |
| `tools/zwemmen.cjs` | zwemmen in het bad (Bob): knoppen bij het bad, bommetje, schoolslag, duiken, eruit, vissen loslaten; beelden |
| `tools/duiventil.cjs`, `tools/binnen/` | de duiventil van binnen (Bob): naar binnen, de muren hard, de trap op en af, Wims hengeltop in de ventilator; `kamers.md` (de kamers uit Bobs video's), `maak.mjs`; beelden |
| `tools/duiventilbeneden.cjs` | de duiventil beneden (Bob 4-12): de trap langs de achtermuur, de deur naast de trap, het portaal, het gangetje en de keuken; lopen, hard, drie beelden |
| `tools/samen-spullen.cjs` | samen spelen met spullen (Bob): wat jij neerzet wordt gemeld, wat een ander neerlegde komt bij jou op die plek |
| `tools/zwemmen/` | de zwembewegingen (Bob): CMU-opnamen omzetten (`amc2bvh.py`) en overzetten op het skelet van het spel (`overzet.py`, Blender), zie `LEESMIJ.md` |
| `tools/chezjan.cjs`, `tools/chezjan/` | Chez Jan (Bob): belletje, kaart en het bord met kip cashew; de bordmodellen klaarmaken (`bord.mjs`, `slabak.mjs`) |
| `tools/weide.cjs`, `tools/weide/` | de schapenweide (Bob): dieren, heg en poort, de bok; een dier los door een beweging (`kijk.cjs`), houdingen (`pose.cjs`), modellen klaarmaken (`maak.mjs`) |
| `tools/ezeltrap.cjs` | achter de ezel langs: hij trapt, je vliegt, ligt en krabbelt op (Bob) |
| `tools/kwijt.cjs` | spullen neerleggen, ze blijven liggen (ook na herladen) en de zoekknop wijst ze aan (Bob) |
| `tools/tpose.cjs` | na een beweging met gewicht 0 (zoals bij het zeil) loopt iedereen weer gewoon, geen armen wijd (Bob) |
| `tools/clips.cjs` | per beweging nakijken of de sporen aan de botten binden en de armen langs het lijf hangen, geen T-houding (Bob) |
| `tools/kabel.cjs` | Wims kabeltje (Bob): het strepenscherm is zwart tot Wim het stroomkabeltje vindt; beeld van voor en na |
| `tools/raak.cjs` | niet door de picknicktafel lopen of slaan, Jan en Nicole zijn te raken (Bob) |
| `tools/scope.cjs`, `tools/scope.html` | de livescope naast Bobs echte opname |
| `tools/zwaar.cjs` | wat het spel laadt bij het opstarten en hoeveel geheugen texturen en modellen gebruiken |
| `tools/ktx2/` | texturen in de modellen en hun GPU-geheugen (`lijst.mjs`, `geheugen.cjs`) |
| `tools/bewoners.cjs`, `tools/drijf.cjs`, `tools/fysica.cjs`, `tools/kant.cjs`, `tools/leven.cjs`, `tools/nacht.cjs`, `tools/proost.cjs`, `tools/rij.cjs`, `tools/rondje.cjs`, `tools/samen.cjs`, `tools/spullen.cjs`, `tools/tafel.cjs`, `tools/talk.cjs`, `tools/teckels.cjs`, `tools/vecht.cjs`, `tools/verte.cjs`, `tools/zit.cjs` | losse proefscripts per onderdeel (bewoners, drijven, natuurkunde, de kant, leven, nacht en groene boot, proosten, rijden, een rondje, samen spelen, spullen, de picknicktafel, steigertalk, teckels, vechten, de verte, zitten); elk maakt beelden en meldt de uitkomst |

Alle browserscripts halen hun opzet uit `tools/omgeving.cjs` en draaien op Bobs server (Linux) en op een Windows-pc of Mac, standaard op lage prioriteit.
playwright-core: `PW_CORE`, anders `/root/tools/pw`, gewoon `require`, `<tmp>/node_modules` of de spelmap. Chrome: `CHROMIUM` of `CHROME`, anders de vaste plek
(Linux `/usr/bin/chromium`, Windows `Program Files`, Mac `/Applications`). Beelden komen in `<tmp>/lot` (Linux `/tmp/lot`, Windows `%TEMP%lot`; of `SPEL_UIT`).

**Assets maken (bouwscripts per asset)**

De meeste modellen zijn zelf gebouwd met Blender-scripts (Python) naar productfoto's en maten; texturen worden uit de foto's geknipt.
Per asset een map:

| Map | Asset |
|---|---|
| `tools/aas/` | dauwwormen, madendoos, maden |
| `tools/asbak/` | asbak van geel aardewerk met drie rustplekjes (spec voor de bouwsteen draaivorm, `bouw.sh`) |
| `tools/bed/` | Fox Camolite-stretcher |
| `tools/badmeester/` | badmeesterfluitje (`fluitje.py`, Blender, uit het Sketchfab-model) en reddingsboei (`reddingsboei.mjs`, knipt de ring uit de vakantieboot) |
| `tools/karakter.cjs` | test Kies karakter, Jan (zitmaaier, maaien) en Nicole (opruimen, schoppen, zwemmen), herladen, controller (Bob 5-12) |
| `tools/maaierbeeld.cjs` | schermafbeeldingen in het spel: Jan op de zitmaaier met maaispoor, Nicole die opruimt (iPhone liggend/staand) |
| `tools/karakterbeeld.cjs` | schermafbeeldingen van het startscherm en het paneel Kies karakter (iPhone liggend/staand, licht/donker) |
| `tools/karakterportret.cjs`, `tools/karakter.html` | maken de karakterplaatjes `assets/karakter/<naam>.png` uit de 3D-figuren |
| `tools/maaier/` | `maak.mjs`: de zitmaaier uit het Sketchfab-model (wielen los, meshopt, WebP) |
| `tools/rook-wijn/` | `maak.mjs`: sigaret, pakje Marlboro, rode en witte wijnfles en wijnglas uit de Sketchfab-modellen (echte maat, meshopt, WebP); `geluid.sh`: boeren, scheten en de aansteker uit Freesound (stilte eraf, ruis eruit, -16 LUFS); `bekijk.mjs`, `texturen.mjs`, `metaal.mjs`: hulpjes om een model te bekijken |
| `tools/boei/` | MADCAT-boei |
| `tools/bloempot/` | leeg bruin bloempotje van 9 cm, stapelbaar (spec voor de bouwsteen draaivorm, `bouw.sh`) |
| `tools/boten/` | de drie bellyboten |
| `tools/bouwstenen/` | bouwstenen per klasse (lichte route van de straat): `doos.py` + `doos_atlas.py` (doos met textuuratlas, ook met klapdeksel en kraagje), `pot.py` (glazen pot met schroefdeksel, vulling en etiket), `bal.py` (bal met één textuur), `gereedschap.py` (tuingereedschap: houten steel met T-, D- of bolhandvat en een ijzeren kop: vork, hark, schep, spade, schoffel); `draai.py` (alles wat rond is uit één stuk: profiel rondom gedraaid, met inkepingen in de rand en een stapelknoop: bloempot, asbak); `vormen.py` (gedeelde vormen voor eigen Blender-scripts: draaivorm, buis langs een pad, materiaal, knopen); `kijk.cjs`/`kijk.html`: vaste controlebeelden van een klein voorwerp op een raster van 1 cm (`pad*4`: een stapel; boven 3 m, een voertuig: raster van 1 m; hulpvormen blijven onzichtbaar; `knoop:x=`/`z=` verschuift een knoop, bv. een schuifdeur) |
| `tools/curver/` | Curver Handy-box |
| `tools/dieren/` | de pad (op maat en bewegingen); de beverrat (`beverrat.py`, Blender: van een rat-rig naar beverrat, vacht, tanden, knopen, bewegingen) |
| `tools/drank/` | Kronenbourg-flesjes en mandje |
| `tools/eierdoos/` | eierdoos met 6 eieren (`eierdoos.py`, Blender; `textuur.py` pulp; `bouw.sh`) |
| `tools/gereedschap/` | tuingereedschap riek, schop, schep, hark, schoffel (specs voor de bouwsteen gereedschap, `hout.py` houtnerf uit ambientCG Wood049, `bouw.sh`) |
| `tools/emmer/` | RidgeMonkey-emmer |
| `tools/halibut/` | Marine Halibut-fles |
| `tools/hengelsteun/` | hengelsteunen, bel, beetmelder |
| `tools/helikopter/` | reddingshelikopter EC145 "Dragon" van de Sécurité Civile, pc- en telefoonuitvoering (`helikopter.py` met de gedeelde vormen, maten en vlakken `maten.py`, beschildering met code `beschildering.py`, `bouw.sh`) |
| `tools/reddingsboot/` | rivier-reddingsboot van de sapeurs-pompiers (semi-rigide Sillinger 470 PRORAID, Suzuki DF50A), pc- en telefoonuitvoering (`reddingsboot.py` met de gedeelde vormen, maten en vlakken `maten.py`, beschildering met code `beschildering.py`, `bouw.sh`) |
| `tools/jampot/` | lege en volle jampot (specs voor de bouwsteen pot, `etiket.py` "Jean et Nicole", `bouw.sh`) |
| `tools/jbl/` | JBL Charge 6 |
| `tools/kledingrek/` | rijdend kledingrek met 14 verschillende spijkerbroeken en een losse spijkerbroek op een hanger (`kledingrek.py` met de gedeelde vormen, `denim.py` denimatlas met code, spec `kledingrek.json`, `bouw.sh`); duwgrepen in `tools/greepbank/kledingrek-grepen.js` |
| `tools/koelbox/` | Bosch-koelkast (ook gevuld met dauwwormen) |
| `tools/livescope/` | Garmin LiveScope-onderdelen en lichte telefoonversies |
| `tools/marlboro/` | Marlboro-pakje en -slof (specs voor de bouwsteen doos, `textuur.py`, `bouw.sh`) |
| `tools/mensen/` | bewegingen omzetten naar het skelet, getekende portretten (`cartoon.py`) |
| `tools/ubc/` | de personages op basis van Quaternius' Universal Base Characters: vorm, haar, kleren (ook een vlakje op het shirt: `logo`). Op Windows: de mappen met de bron en het skelet via `UBC` en `UAL` (omgevingsvariabelen). **Omkleden** (1-12): `omkleden.sh <naam>` geeft een bestaande Cock andere kleren zonder de rest te veranderen (regel `omkleden` in `mensen.json`): `omkleden.mjs` pakt het model uit en weer in (oude texturen bit voor bit terug), `omkleden.py` doet in Blender de kleren: andere kleur, een lange joggingbroek, een open vest met rits, capuchon en koorden, een plaatje op de stof (`prints`) en andere schoenen. Zo kreeg Wim zijn eigen shirt (`print-wim.py`, nagetekend) en zwarte klompen (`klomp.py`, Husta 500 maat 44 → `assets/kleding/klomp-husta-500.glb`), en Dave zijn grijze joggingpak met een poepvlek (`vlek-dave.py`) |
| `tools/meubels/` | meubels op maat zetten, kuipfauteuil, verlengde picknicktafel |
| `tools/molen/` | Penn Spinfisher-molen |
| `tools/overkant/` | de IGN-luchtfoto en hoogtes van de omgeving ophalen (`haal.py`) |
| `tools/portofoon/` | Alecto-portofoons en lader |
| `tools/restaurant/` | restaurantbelletje (`bel.py`) en menukaart "Chez Jan et Nicole" (`menukaart.py`, tekst: `menukaart-tekst.py`); alles achter elkaar: `bouw.sh` |
| `tools/telefoon/` | vaste telefoon Socotel S63 met losse hoorn en krulsnoer (`telefoon.py` met de gedeelde vormen, `kiesschijf.py` nummerring, `bouw.sh`) |
| `tools/schepnet/` | het oude schepnetje van Nicole: `schepnet.py` (Blender), `schepnet-textuur.py` (verbleekt net met gaten, roest, verweerd hout), `masker.mjs` (net met gaten als alfamasker), `bouw.sh` |
| `tools/schermen/` | de Garmin-schermen van Paul, Bob en Dave (`schermen.py`) en Wims Lowrance Eagle 5 met SplitShot HD-transducer (`lowrance.py`) |
| `tools/stalenbootje/` | het stalen bootje |
| `tools/karperboot/` | de karperboot Alu Shark van Lot Experience: `karperboot.py` (Blender), `tex.py` (texturen op kleur), `licht.mjs` (telefoonversie), `bouw.sh` (alles achter elkaar, met KTX2), `render.cjs` (renders naast de foto's), bronnen en maten in `bronnen.md` |
| `tools/tassen/` | de Trakker-vistassen |
| `tools/teckel/` | vachtkleuren en varianten van de teckels |
| `tools/tennisbal/` | tennisbal (spec voor de bouwsteen bal, `textuur.py` vilt en naad, `bouw.sh`) |
| `tools/tent/` | Trakker-karpertent (met stofsimulatie) |
| `tools/vakantieboot/` | de vakantieboot AM 780 (met maten en bronnen in `spec.md` en `bronnen.md`) |
| `tools/ventilator/` | Clatronic-tafelventilator: `ventilator.py` (Blender, ook de telefoonversie), `rust.mjs` (rustand recht), `bouw.sh` |
| `tools/vis/` | de zonnebaars (omgekleurd) |
| `tools/voer/` | zakken witvisvoer en pellets |
| `tools/voerschep/` | de voerschep |
| `tools/waadpak/` | de vier waadpakken (Paul, Bob, Dave, Wim), elk op het lijf van zijn eigenaar: `waadpakken.json` (kleuren, banden, logo's, ruimte; Wim los en lubberig), `bouw.sh` (bouwt ze één voor één), `bouw.py` (Blender: pak dat meebeweegt + hangende versie over een railing), `textuur.py` (het textuurvel, met echte stofkorrel uit `bron/`), `proef.js` (waakhond `--eval`: pak aan in het spel met `src/kleding.js`, staan/lopen/zitten, meten of het door het lijf steekt en hoe ver de stof rekt). Referentiefoto's lokaal in `ref/waadpakken/`. Twee losse pijpen vanaf het kruis: onder het kruis is elk bovenbeen een strakke dij (gemeten op huid en broek), en het spel verbergt bij het aantrekken wat eronder zit (`verbergOnder`, de bovenrand staat als `rand` in het pak). De benen buigen op de botten zelf (dij/scheen, 11 cm overgang om de knie), niet op de wijde broek. Het pak koppelt op botnaam aan het skelet van de eigenaar |
| `tools/whisky-glas/` | het whiskyglaasje |
| `tools/zeil/` | het afdekzeil (uitgespreid, gevouwen, uitklapbaar) |
| `tools/mat/` | de onthaakmat (Blender, stofsimulatie voor de kreukels; textuur met het meetlint) |
| `tools/zwembad/` | zwembadrobot, kabel en voeding |
| `tools/krimp/` | verkleint texturen die je nooit groot ziet (`krimp.mjs`) |

Verder: `tools/bouw.py` maakt `data/lot.json` uit IGN BD TOPO; `tools/haal.mjs` downloadt een Sketchfab-model (de sleutel staat buiten
de repo); `tools/versie.mjs` zet het versienummer en de kenmerken per bestand; `tools/laden.cjs` meet de opstart.

**Asset manager en catalogus**

| Wat | Waarvoor |
|---|---|
| `tools/assets.cjs` | maakt de catalogus: voorbeeldplaatjes, `assets/catalogus.json` (met de gemeten botsmaten: kader, doos, omtrek) en `assets.html`; meldt assets zonder bron, en modellen zonder `botsing` als fout (`?` als waarschuwing). `--controle`: alleen de botsing nakijken, zonder browser |
| `tools/asset-manager/` | de vaste straat voor elk nieuw asset: `proces.md` (de stappen), `regels.md` (de regels R1, R2 ...), `ingrepen.md`, `wachtrij.md` |
| `tools/readme.cjs` | zet de bronnenlijst in deze README en controleert dat de README bij is (zie [README bijhouden](#readme-bijhouden)) |

**Lokaal werken (Paul)**

| Wat | Waarvoor |
|---|---|
| `tools/lokaal/` | `server.py` (de lokale server, poort 8080), `wijzigingen-spelcode.md` (elke lokale wijziging in `src/`, de lijst voor de pull request), `bronnen-nieuw/` met `bronnen-samenvoegen.py` (nieuwe bronregels samenvoegen in `assets/bronnen.json`) |
| `tools/basis/` | plannen en onderzoek: `plan-snelheid.md` (het snelheidsplan voor de telefoon), `pc-en-telefoon.md`, `openstaand.md`, en onderzoeken per onderdeel (voeren, halibut, hengelhoudingen, picknicktafel, plassen, stalen bootje) |
| `tools/backlog.md` | wensen van Paul die nog niet zijn opgepakt |

### Overige mappen

| Map | Wat erin staat |
|---|---|
| `data/` | `data/lot.json` (de rivier, oevers, huizen, wegen, bos en heggen uit IGN BD TOPO) en `data/overkant.json` (hoogtes van 6 × 6 km rond het huis uit IGN RGE ALTI) |
| `lib/` | three.js r187 (`three.module.js`, `three-addons.js` met GLTFLoader, HDRLoader en SkeletonUtils), cannon-es (natuurkunde) en de meshopt-decoder |
| `server/` | `server/steigertalk.mjs`: de steigertalk-server voor samen spelen en chat (Node, met `ws`); draait op Bobs server achter `talk.bobvindt.nl` |
| `ref/`, `voorbeeld/` | foto's en video's van de Cocks en van het domein. **Alleen lokaal**, niet in de repo (die is openbaar): staan in `.gitignore`. |

---

## Werkwijze

In het kort (volledig in [`CLAUDE.md`](CLAUDE.md) en [`CONTRIBUTING.md`](CONTRIBUTING.md)):

- **Eigen tak en pull request.** Niet rechtstreeks op `main` werken: maak een tak (bijvoorbeeld `bob/<onderwerp>` of
  `paul/<onderwerp>`) en daarna een pull request met in gewone taal wat er verandert en wat de test zei. `main` is wat er online staat.
  Na het samengaan draai je `node tools/assets.cjs` en commit je de catalogus.
- **Beste bron eerst.** Eerst zoeken naar echt, vrij bruikbaar materiaal (Sketchfab CC0/CC BY, Poly Haven, Kenney, Quaternius, ambientCG,
  IGN, Freesound). Zelf bouwen pas als laatste, naar de foto's en met echte texturen.
- **Mensen zijn cartoonpersonages** in één getekende stijl, herkenbaar aan haar, baard, bril, pet, postuur en kleding.
- **Alleen echte geluiden**, geen zelf gegenereerde piepjes.
- **Werken vanuit de assets-pagina.** Elk model, elke textuur en elk geluid gaat eerst in `assets/bronnen.json` (naam, bron, maker,
  licentie), dan `node tools/assets.cjs`, en pas daarna in het spel.
- **Zelf de kwaliteit controleren**: naast de referentiefoto's leggen, van dichtbij en op telefoonformaat.
- **Alleen bouwen wat gevraagd is.** Foto's en verhalen zijn context, geen opdracht.
- **Snelheid op de telefoon.** Het spel moet vlot blijven op een iPhone 11/12 en op een oude SE niet vastlopen; de pc houdt de volle
  kwaliteit. Het plan, de meetpunten en het budget staan in `tools/basis/plan-snelheid.md` en `tools/budget.json`. Geen pull request
  die het spel trager of zwaarder maakt dan `main` zonder meting.
- **Testen vóór een pull request**:
  1. `node tools/test.cjs`: het spel laadt en elke stand werkt, zonder fouten op de console.
  2. `node tools/budget.cjs`: binnen het budget en niet slechter dan de basis (eindcode 0).
  3. Bij een nieuw asset: `node tools/assets.cjs` (geen asset zonder bron, geen model zonder botsing) en de stappen in `tools/asset-manager/proces.md`.
  4. Kijken: `tools/kijk.cjs`, `tools/portret.cjs`, `tools/telefoon.cjs` of de testbank.
  5. `node tools/readme.cjs`: de README is bij.
- Tests draaien zuinig en op lage prioriteit, zodat ze de pc niet storen (regel R22 in `tools/asset-manager/regels.md`).

---

## Bronnen en licenties

Alles wat niet zelf gemaakt is, is vrij te gebruiken onder de licentie die erbij staat. Voor CC BY-materiaal staat de maker hieronder
(naamsvermelding). De lijst hieronder komt automatisch uit `assets/bronnen.json` (`node tools/readme.cjs`); pas hem daar aan, niet hier.

### Buiten `assets/bronnen.json`

- **three.js** r187 (`lib/three.module.js`, `lib/three-addons.js`): MIT-licentie, © three.js authors (`lib/THREE-LICENSE`).
  <https://threejs.org>
- **cannon-es** (`lib/cannon-es.js`): natuurkunde, MIT-licentie. <https://github.com/pmndrs/cannon-es>
- **meshoptimizer** (`lib/meshopt_decoder.mjs`): MIT-licentie, © Arseny Kapoulkine. <https://github.com/zeux/meshoptimizer>
- **Kaart en terrein**: IGN BD TOPO® (gebouwen, water, wegen, vegetatie; `data/lot.json`), IGN RGE ALTI® (hoogtes; `data/overkant.json`)
  en IGN BD ORTHO® (luchtfoto; `assets/overkant.jpg`), via de Géoplateforme, onder de Licence Ouverte Etalab 2.0. <https://geoservices.ign.fr>
- **ws** (alleen voor `server/steigertalk.mjs`): MIT-licentie.
- De foto's en video's van de Cocks (in `ref/` en `voorbeeld/`, niet in de repo) zijn alleen gebruikt als voorbeeld voor de modellen en
  de getekende portretten, met toestemming van Bob (27-11).

### Uit `assets/bronnen.json`

<!-- bronnen:begin -->
<!-- Automatisch gemaakt door node tools/readme.cjs uit assets/bronnen.json (484 regels). Niet met de hand aanpassen. -->

#### `assets/aas/` (17)

- `dauwworm-doosje.glb` **Bekertje Canadese dauwwormen**: zelf gemaakt (`tools/aas/dauwwormen.py`). *Eigen werk; productfoto's tom-cat.nl als referentie/textuur*
- `dauwwormen-doos.glb` **Open doos met bekertjes Canadese dauwwormen en koelzakken**: zelf gemaakt (`tools/aas/dauwwormen.py`); karton: ambientCG Cardboard002. *Eigen werk; karton CC0 (ambientCG); productfoto's tom-cat.nl als referentie/textuur*
- `halibut-dynamite-open.glb` **Dynamite Baits Marine Halibut Liquid Attractant**: zelf gemaakt (`tools/halibut/marine-halibut.py`). *eigen werk; etiket © Dynamite Baits (productfoto)*
- `halibut-dynamite.glb` **Dynamite Baits Marine Halibut Hi-Attract Liquid Attractant**: zelf gemaakt (`tools/halibut/marine-halibut.py`). *eigen werk; etiket © Dynamite Baits (productfoto)*
- `kunstaasdoos-groot.glb` **Doorzichtige kunstaasdoos 35,6 x 22,9 x 4,6 cm met shads en spinners; deksel scharniert**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `kunstaasdoos-klein.glb` **Doorzichtige kunstaasdoos 27,6 x 18,4 x 4,4 cm met wobblers**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `made.glb` **Made**: zelf gemaakt (`tools/aas/madenbakje.py`). *eigen werk*
- `madenbakje-open.glb` **Albatros madendoos rond, klepje open, met maden**: zelf gemaakt (`tools/aas/madenbakje.py`). *eigen werk*
- `madenbakje.glb` **Albatros madendoos rond 1/2 liter**: zelf gemaakt (`tools/aas/madenbakje.py`). *eigen werk*
- `pellets-10kg-open.glb` **Zak van 10 kg pellets , open met pellets bovenin**: zelf gemaakt (`tools/voer/pellets.py`). *eigen werk; productfoto ter referentie*
- `pellets-10kg.glb` **Zak van 10 kg pellets: Deconinck Red Halibut Pellet 6 mm 10 kg**: zelf gemaakt (`tools/voer/pellets.py`). *eigen werk; productfoto ter referentie*
- `shad-23-firetiger.glb` **Grote shad 23 cm**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `shad-23-wit.glb` **Grote shad 23 cm**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `witvisvoer-dynamite.glb` **Zak witvisvoer Dynamite Baits Big Fish River Cheese & Garlic 1,8 kg**: zelf gemaakt (`tools/voer/zak.py`). *eigen werk; productfoto ter referentie*
- `witvisvoer-mosella.glb` **Zak witvisvoer Mosella XL Brème 2,5 kg**: zelf gemaakt (`tools/voer/zak.py`). *eigen werk; productfoto ter referentie*
- `witvisvoer-sensas.glb` **Zak witvisvoer Sensas 3000 Gros Gardons 1 kg**: zelf gemaakt (`tools/voer/zak.py`). *eigen werk; productfoto ter referentie*
- `witvisvoer-vandeneynde.glb` **Zak witvisvoer Van den Eynde Turbo Black 2 kg**: zelf gemaakt (`tools/voer/zak.py`). *eigen werk; productfoto ter referentie*

#### `assets/autos/` (6)

- `rav4.glb` **Bobs zwarte Toyota RAV4**: “2021 Toyota RAV4 Hybrid” — tonielpro520, Sketchfab (uit Fatbike Sniper). *CC BY 4.0*
- `rav4.json` **RAV4: wielen en maten**: zelf gemaakt. *eigen werk*
- `vito.glb` **Mercedes Vito, zilvergrijs**: “Mercedes-Benz Vito MK3 W447 from 2014” — szymonpasterczyk, Sketchfab. *CC BY 4.0*
- `vito.ver.glb` **Mercedes Vito, lichte versie voor op afstand**: Zelfde als autos/vito.glb. *CC BY 4.0*
- `zitmaaier.glb` **Jans zitmaaier**: “Vintage SEARS Lawn Tractor” — haohao2210, Sketchfab (uid bedf59489aa34256a34e4a332c07cccd). *CC BY 4.0* — <https://sketchfab.com/3d-models/bedf59489aa34256a34e4a332c07cccd>
- `zitmaaier.ver.glb` **Jans zitmaaier, lichte versie voor op afstand**: Zelfde als autos/zitmaaier.glb. *CC BY 4.0*

#### `assets/binnen/` (63)

- `afstandsbediening.glb` **Afstandsbediening van de tv**: “Samsung TV Remote Control” — tidominer, Sketchfab (uid f1bbc61a42b94ee9a2976ca744f8962e). *CC BY 4.0* — <https://sketchfab.com/3d-models/f1bbc61a42b94ee9a2976ca744f8962e>
- `afzuigkap.glb` **Rvs afzuigkap**: “Range Hood (Kitchen Hood)” — govindu94, Sketchfab (uid e846cb48e88446808af55976ff76b1da). *CC BY 4.0* — <https://sketchfab.com/3d-models/e846cb48e88446808af55976ff76b1da>
- `bank-zwart.glb` **Zwarte leren bank**: “Leather Black Sofa” — dimipe, Sketchfab (uid 312d1d36a2624d0594d282828f562d9e). *CC BY 4.0* — <https://sketchfab.com/3d-models/312d1d36a2624d0594d282828f562d9e>
- `bank.glb` **Bruine leren Chesterfield-bank**: “Vintage Living Room Furniture Pack (Game-Ready)” — RenendStudio, Sketchfab (uid 1c30b758a8624600818547d4634b47ad). *CC BY 4.0* — <https://sketchfab.com/3d-models/1c30b758a8624600818547d4634b47ad>
- `bankje.glb` **Houten bankje voor twee**: “1800s Simple Wooden Benches” — Mad_Lobster_Workshop, Sketchfab (uid 078f3701a4e041c4bf968cc78bf82eb6). *CC BY 4.0* — <https://sketchfab.com/3d-models/078f3701a4e041c4bf968cc78bf82eb6>
- `bed.glb` **Houten tweepersoonsbed**: “Double Bed 3” — rhcreations, Sketchfab (uid 0e2d79b42d9b4147aa4414ddd1cd61f6). *CC BY 4.0* — <https://sketchfab.com/3d-models/0e2d79b42d9b4147aa4414ddd1cd61f6>
- `bord.glb` **Wit bord**: “CC0 - Plate” — plaggy, Sketchfab (uid 7965e92e55174bfbb3ad92eed25d863b). *CC BY 4.0 (op Sketchfab; door de maker CC0 genoemd)* — <https://sketchfab.com/3d-models/7965e92e55174bfbb3ad92eed25d863b>
- `broodmand.glb` **Broodmand**: “Wicker Basket 01” — Poly Haven (polyhaven.com/a/wicker_basket_01), 1k. *CC0* — <https://polyhaven.com/a/wicker_basket_01>
- `broodrooster.glb` **Broodrooster**: “Toaster” — temp0.crazy, Sketchfab (uid 0dd620043178479db6752ab103b1e04e). *CC BY 4.0* — <https://sketchfab.com/3d-models/0dd620043178479db6752ab103b1e04e>
- `buffetkast.glb` **Buffetkast met open planken**: “Kitchen Dresser” — rjducats, Sketchfab (uid cec9f1f712ae4d6193c5df4d85c0c011). *CC BY 4.0* — <https://sketchfab.com/3d-models/cec9f1f712ae4d6193c5df4d85c0c011>
- `bureautje.glb` **Geschilderd kastje**: “Painted Wooden Nightstand” — Poly Haven (polyhaven.com/a/painted_wooden_nightstand), 1k. *CC0* — <https://polyhaven.com/a/painted_wooden_nightstand>
- `commode.glb` **Bureautje / ladekast**: “Vintage Living Room Furniture Pack (Game-Ready)” — RenendStudio, Sketchfab (uid 1c30b758a8624600818547d4634b47ad). *CC BY 4.0* — <https://sketchfab.com/3d-models/1c30b758a8624600818547d4634b47ad>
- `douchecabine.glb` **Douchecabine met glazen deur**: “Shower Cabin” — Heliona, Sketchfab (uid e2c6a8dd490e4e4398378e1f6c9121a8). *CC BY 4.0* — <https://sketchfab.com/3d-models/e2c6a8dd490e4e4398378e1f6c9121a8>
- `eettafel.glb` **Eettafel van licht hout**: “Wood Table PBR Low-poly” — Rectan, Sketchfab (uid 3b7d4b3081b14517b1fb3a55f8522a31). *CC BY 4.0* — <https://sketchfab.com/3d-models/3b7d4b3081b14517b1fb3a55f8522a31>
- `eierdoos.glb` **Doosje met zes eieren**: “Egg box” — adresen, Sketchfab (uid 39fcb564613c45c1a2689410fb49c6f0). *CC BY 4.0* — <https://sketchfab.com/3d-models/39fcb564613c45c1a2689410fb49c6f0>
- `fauteuil.glb` **Leren fauteuil**: “Vintage Living Room Furniture Pack (Game-Ready)” — RenendStudio, Sketchfab (uid 1c30b758a8624600818547d4634b47ad). *CC BY 4.0* — <https://sketchfab.com/3d-models/1c30b758a8624600818547d4634b47ad>
- `flessen.glb` **Vier wijnflessen**: “Wine Bottles 01” — Poly Haven (polyhaven.com/a/wine_bottles_01), 1k. *CC0* — <https://polyhaven.com/a/wine_bottles_01>
- `gebakken-ei.glb` **Gebakken ei**: “FRIED EGG PBR | GAME ASSET” — ancapassets3d, Sketchfab (uid 8de2390c67b84532bd2b25318f656b99). *CC BY 4.0* — <https://sketchfab.com/3d-models/8de2390c67b84532bd2b25318f656b99>
- `kachel.glb` **Gietijzeren houtkachel**: “Vintage Cast Iron Wood Burning Stove” — mah.in, Sketchfab (uid c98a16111c7d4ff68aecf1eb4ed4ea57). *CC BY 4.0* — <https://sketchfab.com/3d-models/c98a16111c7d4ff68aecf1eb4ed4ea57>
- `kapstok.glb` **Kapstok met haken**: “Wooden hook rack” — sousinho, Sketchfab (uid b7928bccdd1344b79c0b67e7a9878016). *CC BY 4.0* — <https://sketchfab.com/3d-models/b7928bccdd1344b79c0b67e7a9878016>
- `kast.glb` **Antieke kledingkast**: “Antique Wardrobe” — matejbiskup97, Sketchfab (uid 9e194868da754d55afc876127dc8f74b). *CC BY 4.0* — <https://sketchfab.com/3d-models/9e194868da754d55afc876127dc8f74b>
- `kastje.glb` **Laag houten kastje**: “Vintage Living Room Furniture Pack (Game-Ready)” — RenendStudio, Sketchfab (uid 1c30b758a8624600818547d4634b47ad). *CC BY 4.0* — <https://sketchfab.com/3d-models/1c30b758a8624600818547d4634b47ad>
- `keuken.glb` **Witte keuken in een L**: “Modern kitchen” — alsoliman905, Sketchfab (uid 95163e53ab694ed6bcec1ae50158bc94). *CC BY 4.0* — <https://sketchfab.com/3d-models/95163e53ab694ed6bcec1ae50158bc94>
- `kledingkast.glb` **Antieke houten kledingkast met twee deuren**: “Antique Wooden Wardrobe” — kuuttisiitonen, Sketchfab (uid a3c221e5504d40a8ba019f8f1bf5ab0e). *CC BY 4.0* — <https://sketchfab.com/3d-models/a3c221e5504d40a8ba019f8f1bf5ab0e>
- `kleed.glb` **Rood Perzisch kleed**: “Fancy Persian Carpet” — zzzhya, Sketchfab (uid 6ef5b9ed72b445e0b6bcbabef2a6e43a). *CC BY 4.0* — <https://sketchfab.com/3d-models/6ef5b9ed72b445e0b6bcbabef2a6e43a>
- `klok.glb` **Wandklok**: “Wall Clock” — felipeprodev, Sketchfab (uid 2e964ac0242e4b1789adfd9549c653dc). *CC BY 4.0* — <https://sketchfab.com/3d-models/2e964ac0242e4b1789adfd9549c653dc>
- `koekenpan.glb` **Koekenpan**: “CC0 - Pan 3” — plaggy, Sketchfab (uid cba4bcda468540c7a3ff843b08f22412). *CC BY 4.0* — <https://sketchfab.com/3d-models/cba4bcda468540c7a3ff843b08f22412>
- `koelkast.glb` **Koel-vriescombinatie met losse deuren**: “Refrigerator” — patrakeevasveta, Sketchfab (uid 38a739d5361547b7b8b7d87ab73c9fa3). *CC BY 4.0* — <https://sketchfab.com/3d-models/38a739d5361547b7b8b7d87ab73c9fa3>
- `koffiezetter.glb` **Koffiezetapparaat**: “Kitchen Appliances” — nkilstrup, Sketchfab (uid 0b01a398fe1649aaacd6ebdf85bf5d6c). *CC BY 4.0* — <https://sketchfab.com/3d-models/0b01a398fe1649aaacd6ebdf85bf5d6c>
- `kookpan.glb` **Kookpan met deksel**: “Kitchen props 001” — stylo0, Sketchfab (uid 1130d0b35efc40efaf527e193e06decd). *CC BY 4.0* — <https://sketchfab.com/3d-models/1130d0b35efc40efaf527e193e06decd>
- `kuipstoel.glb` **Kuipstoel**: “Vitra Eames Plastic Chair” — furnny, Sketchfab (uid 0a45955e2328459d95f403cb00c08b3a). *CC BY 4.0* — <https://sketchfab.com/3d-models/0a45955e2328459d95f403cb00c08b3a>
- `kunst-jongkind-zw.jpg` **Johan Barthold Jongkind, De Seine en de Notre-Dame**: Wikimedia Commons, File:Johan Barthold Jongkind The Seine and Notre-Dame in Paris.jpg. *publiek domein*
- `kunst-jongkind.jpg` **Johan Barthold Jongkind, De Seine en de Notre-Dame**: Wikimedia Commons, File:Johan Barthold Jongkind The Seine and Notre-Dame in Paris.jpg. *publiek domein*
- `kunst-kandinsky.jpg` **Wassily Kandinsky, Compositie VIII**: Wikimedia Commons, File:Vassily Kandinsky, 1923 - Composition 8, huile sur toile, 140 cm x 201 cm, Musée Guggenheim, New York.jpg. *publiek domein*
- `kunst-kus.jpg` **Gustav Klimt, De kus**: Wikimedia Commons, File:The_Kiss_-_Gustav_Klimt_-_Google_Cultural_Institute.jpg. *publiek domein*
- `kunst-millet.jpg` **Jean-François Millet, De arenleesters**: Wikimedia Commons, File:Jean-François Millet - Gleaners - Google Art Project.jpg. *publiek domein*
- `kunst-reiger.jpg` **John James Audubon, Grote blauwe reiger**: Wikimedia Commons, File:Audubon Reformatted plate 211 Great blue Heron.jpg. *CC0*
- `kunst-varen1.jpg` **Henry Bradbury**: Wikimedia Commons, File:The ferns of Great Britain and Ireland (Plate III) BHL301697.jpg. *publiek domein*
- `kunst-varen2.jpg` **Henry Bradbury**: Wikimedia Commons, File:The ferns of Great Britain and Ireland (Plate II) BHL301693.jpg. *publiek domein*
- `kunst-varen3.jpg` **Henry Bradbury**: Wikimedia Commons, File:The ferns of Great Britain and Ireland (Plate VIII) BHL301733.jpg. *publiek domein*
- `magnetron.glb` **Magnetron**: “Microwave Oven” — Mustafa97, Sketchfab (uid 3421e492257f40959859104f46128304). *CC BY 4.0* — <https://sketchfab.com/3d-models/3421e492257f40959859104f46128304>
- `mok.glb` **Witte mok**: “Plain Mug” — edwardlewis450, Sketchfab (uid 19c8fe5702b544d0a1409d3dac1cf90e). *CC BY 4.0* — <https://sketchfab.com/3d-models/19c8fe5702b544d0a1409d3dac1cf90e>
- `muur-steen-gewit.jpg` **Gewitte muur met baksteen erdoor**: “Damaged Plaster” — Poly Haven (polyhaven.com/a/damaged_plaster), 1k, lichter en minder kleur gemaakt met PIL. *CC0* — <https://polyhaven.com/a/damaged_plaster>
- `nachtkastje.glb` **Nachtkastje van donker hout**: “Classic Nightstand 01” — Poly Haven (polyhaven.com/a/ClassicNightstand_01), 1k. *CC0* — <https://polyhaven.com/a/ClassicNightstand_01>
- `oven.glb` **Inbouwoven**: “Wall_Oven_Whirlpool” — ale45br, Sketchfab (uid a933c6f150b844399024dbbef70b01d4). *CC BY 4.0* — <https://sketchfab.com/3d-models/a933c6f150b844399024dbbef70b01d4>
- `pedaalemmer.glb` **Pedaalemmer**: “Pedal Bin” — sibghatbaloch, Sketchfab (uid 6c05eb39e2014f7a9da5f2b2ebd44ee1). *CC BY 4.0* — <https://sketchfab.com/3d-models/6c05eb39e2014f7a9da5f2b2ebd44ee1>
- `planken-gewit.jpg` **Brede gewitte planken**: “Brown Planks 05” — Poly Haven, gedraaid en lichter gemaakt. *CC0*
- `radiator.glb` **Radiator**: “Heating Radiator I Low-Poly + Game Ready” — pascal.garten, Sketchfab (uid 4565942629194e1da2965d3fe499d0e4). *CC BY 4.0* — <https://sketchfab.com/3d-models/4565942629194e1da2965d3fe499d0e4>
- `schemerlamp.glb` **Staande schemerlamp met crème kap**: “Vintage Living Room Furniture Pack (Game-Ready)” — RenendStudio, Sketchfab (uid 1c30b758a8624600818547d4634b47ad). *CC BY 4.0* — <https://sketchfab.com/3d-models/1c30b758a8624600818547d4634b47ad>
- `spiegel.glb` **Wandspiegel**: “Wall Mirror” — rickmaolly, Sketchfab (uid 6177cc5abd5746a4b5ff6986b8b81edc). *CC BY 4.0* — <https://sketchfab.com/3d-models/6177cc5abd5746a4b5ff6986b8b81edc>
- `spoelbak.glb` **Spoelbak met afdruip en kraan**: “Kitchen Appliances” — nkilstrup, Sketchfab (uid 0b01a398fe1649aaacd6ebdf85bf5d6c). *CC BY 4.0* — <https://sketchfab.com/3d-models/0b01a398fe1649aaacd6ebdf85bf5d6c>
- `stoel-spijlen.glb` **Stoel met spijlenrug**: “Low Poly Windsor Spindle-Back Chair | 3D Model” — nisar_ahmed, Sketchfab (uid 9fb32d98b6d94eb994ec7ae100ba808b). *CC BY 4.0* — <https://sketchfab.com/3d-models/9fb32d98b6d94eb994ec7ae100ba808b>
- `stoel-wit.glb` **Stoel met ladderrug**: “French Ladder Back Chair” — Average3DmodelEnjoyer, Sketchfab (uid 39a05a5dd79f4d34b42e89b59033dd12). *CC BY 4.0* — <https://sketchfab.com/3d-models/39a05a5dd79f4d34b42e89b59033dd12>
- `stoel.glb` **Houten bureaustoel**: “Wooden Desk Chair” — lena-wachs, Sketchfab (uid 3713a51bb44b4ae3bbc919a9e896e46f). *CC BY 4.0* — <https://sketchfab.com/3d-models/3713a51bb44b4ae3bbc919a9e896e46f>
- `tegels-beige.jpg` **Beige vloertegels**: “Floor Tiles 08” — Poly Haven. *CC0*
- `telefoon-hoorn.glb` **Hoorn van de vaste telefoon Socotel S63**: zelf gemaakt (`tools/telefoon/telefoon.py`). *Eigen werk*
- `telefoon.glb` **Vaste telefoon Socotel S63**: zelf gemaakt (`tools/telefoon/telefoon.py`). *Eigen werk*
- `toilet.glb` **Toiletpot**: “Toilet” — hippostance, Sketchfab (uid 132a8ee2af3a40d39d270fbed3d3666c). *CC BY 4.0* — <https://sketchfab.com/3d-models/132a8ee2af3a40d39d270fbed3d3666c>
- `tv.glb` **Platte tv**: “Flat Screen Television” — hippostance, Sketchfab (uid f90d4fb91dd34b6791e8d66d00f96591). *CC BY 4.0* — <https://sketchfab.com/3d-models/f90d4fb91dd34b6791e8d66d00f96591>
- `ventilator.glb` **Plafondventilator met lange donkere houten bladen en lamp**: “Ceiling Fan” — lucaboechat, Sketchfab (uid 7fe2a7dd27b2467da79c935a32de0eb2). *CC BY 4.0* — <https://sketchfab.com/3d-models/7fe2a7dd27b2467da79c935a32de0eb2>
- `wastafel.glb` **Wastafelkastje**: “Legion Single Sink Bathroom Vanity & Sink” — allenbranch, Sketchfab (uid 750dfa5fab444c28baf30e063d2b56d3). *CC BY 4.0* — <https://sketchfab.com/3d-models/750dfa5fab444c28baf30e063d2b56d3>
- `waterkoker.glb` **Waterkoker**: “Electric kettle” — Annelida, Sketchfab (uid e1737b646f8947eda4786fab40d41f9a). *CC BY 4.0* — <https://sketchfab.com/3d-models/e1737b646f8947eda4786fab40d41f9a>
- `zonklok.glb` **Zonneklok**: “Clock sun” — TomiokaSan, Sketchfab (uid 1b5610232e7c4cea8e51a08ee9b98690). *CC BY 4.0* — <https://sketchfab.com/3d-models/1b5610232e7c4cea8e51a08ee9b98690>

#### `assets/bomen/` (4)

- `eztree-boom.glb` **Eiken en essen**: Gemaakt met EZ-Tree van Daniel Greenheck (MIT, github.com/dgreenheck/ez-tree), presets Oak/Ash; schors “Bark Brown 02” van Poly Haven (CC0). *MIT / CC0* — <https://github.com/dgreenheck/ez-tree>
- `eztree-struik.glb` **Struiken**: schors van Poly Haven (CC0). *MIT / CC0*
- `populier.glb` **Italiaanse populier**: “Realistic HD Lombardy poplar (16/75)” — PlantCatalog, Sketchfab. *CC BY 4.0*
- `wilg.glb` **Treurwilg**: “Willow” — evolveduk, Sketchfab. *CC BY 4.0*

#### `assets/bootspul/` (4)

- `boottafel.glb` **Ultimate Boat Table & Mount: zwart kunststof blad ± 40 x 30 cm met opstaande rand en bevestigingsgaatjes**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `scotty-ballmount.glb` **Scotty Ball Mounting System met gear head**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `scotty-blok.glb` **Scotty-houder voor zij- en dekmontage**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `scotty-telefoonhouder.glb` **Scotty-telefoonhouder op een gear head**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*

#### `assets/boten/` (9)

- `blackcat.glb` **Black Cat Battle Boat**: zelf gemaakt (`tools/boten/bellyboat.py`). *eigen werk*
- `karperboot.glb` **Karperboot Alu Shark van Lot Experience**: zelf gemaakt (`tools/karperboot/karperboot.py`); Texturen: ambientCG (CC0) Metal011, Rubber004, Fabric030, SolarPanel003, DiamondPlate008A, op kleur gebracht met tools/karperboot/tex.py. *Eigen werk; texturen CC0 (ambientCG). Ontwerp van de boot: Lot Experience; Yamaha is een merk van Yamaha Motor*
- `karperboot.tel.glb` **Karperboot Alu Shark van Lot Experience**: zelf gemaakt (`tools/karperboot/bouw.sh`). *Eigen werk; texturen CC0 (ambientCG)*
- `madcat.glb` **MADCAT**: zelf gemaakt (`tools/boten/bellyboat.py`). *eigen werk*
- `raptor.glb` **Raptor 180**: zelf gemaakt (`tools/boten/bellyboat.py`). *eigen werk*
- `reddingsboot.glb` **Rivier-reddingsboot van de sapeurs-pompiers: semi-rigide Sillinger 470 PRORAID**: zelf gemaakt (`tools/reddingsboot/reddingsboot.py`); Geen bruikbaar vrij RIB-model op Sketchfab (6-12: te zwaar, ander type of zonder losse motor). *Eigen werk. Ontwerp van de boot: Sillinger (Marck & Balsan); Suzuki is een merk van Suzuki Motor; opschrift naar de sapeurs-pompiers*
- `reddingsboot.tel.glb` **Rivier-reddingsboot van de sapeurs-pompiers**: zelf gemaakt (`tools/reddingsboot/bouw.sh`). *Eigen werk*
- `stalen-bootje.glb` **Instabiel stalen roeibootje**: zelf gemaakt (`tools/stalenbootje/stalenbootje.py`). *Eigen werk*
- `vakantieboot.glb` **Vakantieboot AM 780**: zelf gemaakt (`tools/vakantieboot/vakantieboot.py`); texturen uit ambientCG (Wood049, Wood092, Fabric030, Fabric082A, Leather035D, Plastic010). *eigen werk; texturen CC0 (ambientCG)*

#### `assets/dieren/` (9)

- `beverrat.glb` **Beverrat**: “Rat” van rhcreations — Sketchfab 847629266c0f442da74fb132f46f3baf (witte labrat met skelet en loopbeweging), omgebouwd tot beverrat met tools/dieren/beverrat.py: dikker lijf, grotere stompe kop, kleine oren, langere dikke staart, grote achtervoeten; vacht herkleurd naar foto's van beverratten (Wikimedia Commons), witte snuit en snorharen, nieuwe oranje snijtanden en mondholte, knopen bek en waterlijn, bewegingen zwemmen, staan, eten en bijten erbij; Er bestaat geen vrij 3D-model van een hele beverrat (1-12 gezocht op Sketchfab: alleen schedels). *CC BY 4.0* — <https://sketchfab.com/3d-models/847629266c0f442da74fb132f46f3baf>
- `beverrat.tel.glb` **Beverrat, lichte uitvoering voor de telefoon**: Zelfde als dieren/beverrat.glb, minder driehoeken (tools/livescope/telefoon.mjs, 35 %) en een kleinere vachttextuur. *CC BY 4.0*
- `kip.glb` **Kip**: “ANIMAL & FOOD | Chicken Model (CS2)” — kill6lucius, Sketchfab. *CC BY 4.0*
- `pad.glb` **De dikke pad**: “Toad” van denis_cliofas — Sketchfab e9bae0fdbd614c7e94098a7c20e8706a, op maat gebracht, dikker gemaakt en bewogen met tools/dieren/pad.mjs. *CC BY 4.0* — <https://sketchfab.com/3d-models/e9bae0fdbd614c7e94098a7c20e8706a>
- `teckel-1-zwart.glb` **Teckel 1: zwart met bruine aftekening**: “Dashshund Dog” — spooneystone, Sketchfab (uid cb0abb276cc247f095c0c527db987276). *CC BY 4.0* — <https://sketchfab.com/3d-models/cb0abb276cc247f095c0c527db987276>
- `teckel-2-donkerbruin.glb` **Teckel 2: donkerbruin**: “Dashshund Dog” — spooneystone, Sketchfab (uid cb0abb276cc247f095c0c527db987276). *CC BY 4.0* — <https://sketchfab.com/3d-models/cb0abb276cc247f095c0c527db987276>
- `teckel-3-bruin.glb` **Teckel 3: bruin**: “Dashshund Dog” — spooneystone, Sketchfab (uid cb0abb276cc247f095c0c527db987276). *CC BY 4.0* — <https://sketchfab.com/3d-models/cb0abb276cc247f095c0c527db987276>
- `teckel-4-roodbruin.glb` **Teckel 4: roodbruin**: “Dashshund Dog” — spooneystone, Sketchfab (uid cb0abb276cc247f095c0c527db987276). *CC BY 4.0* — <https://sketchfab.com/3d-models/cb0abb276cc247f095c0c527db987276>
- `teckel-5-lichtbruin.glb` **Teckel 5: lichtbruin met beige en grijze vlekken**: “Dashshund Dog” — spooneystone, Sketchfab (uid cb0abb276cc247f095c0c527db987276). *CC BY 4.0* — <https://sketchfab.com/3d-models/cb0abb276cc247f095c0c527db987276>

#### `assets/drank/` (17)

- `blik.glb` **Bierblikje**: “Beer can” — Arte Hexe, Sketchfab. *CC BY 4.0*
- `fristi.glb` **Fristi Rood Fruit, blikje 250 ml**: “Soda Can 250ml” — sebastian204, Sketchfab. *CC BY 4.0*
- `heineken-blik.glb` **Heineken, blik**: “Realistic Heineken can” — mihadshok9, Sketchfab. *CC BY 4.0*
- `heineken-fles.glb` **Heineken, flesje**: “Heineken Bottle” — liontrike, Sketchfab. *CC BY 4.0*
- `heineken-krat.glb` **Heineken, krat met flesjes**: “beer crate 12x750ml” — milansaman21, Sketchfab; groen met het Heineken-logo en twaalf flesjes (“Heineken Bottle”, liontrike). *CC BY 4.0*
- `krat.glb` **Bierkrat**: “Beer crate” — 3DDomino, Sketchfab. *CC BY 4.0*
- `kronenbourg-1664-fles.glb` **Kronenbourg 1664-flesje 25 cl**: zelf gemaakt (`tools/drank/kronenbourg.py`). *Eigen werk (1664 en Kronenbourg zijn merken van Kronenbourg SAS)*
- `kronenbourg-fles.glb` **Kronenbourg-flesje 33 cl , 60,5 x 215 mm**: zelf gemaakt (`tools/drank/kronenbourg.py`). *Eigen werk (Kronenbourg is een merk van Kronenbourg SAS)*
- `kronenbourg-panier.glb` **Kronenbourg-mandje 6 x 33 cl**: zelf gemaakt (`tools/drank/kronenbourg.py`). *Eigen werk (Kronenbourg is een merk van Kronenbourg SAS)*
- `marlboro-pakje.glb` **Pakje Marlboro**: “Marlboro Pack of 20 Cigarettes” — vmek3d, Sketchfab (4eb251a5b2874b3ea329da82db428a5d). *CC BY 4.0* — <https://sketchfab.com/3d-models/4eb251a5b2874b3ea329da82db428a5d>
- `sigaret.glb` **Sigaret van 84 mm**: “Cigarette - daily3D” — RomanMaksy, Sketchfab (eff40b1550e0466a9c3273a519139143). *CC BY 4.0* — <https://sketchfab.com/3d-models/eff40b1550e0466a9c3273a519139143>
- `whisky-glas.glb` **Klein whiskyglaasje , met een vinger whisky**: zelf gemaakt (`tools/whisky-glas/whisky-glas.py`). *Eigen werk*
- `whisky.glb` **Jack Daniel's Old No.7**: “Jack Daniels Whiskey No.7 Bottle” — 3DDave247, Sketchfab. *CC BY 4.0*
- `wijnfles-rood.glb` **Fles rode wijn van Jan, 75 cl, 30 cm**: de fles uit “Wine Bottle and Glass” — JoeDev, Sketchfab (13027525814d4c4ea07d4e12549cb9ef). *CC BY 4.0* — <https://sketchfab.com/3d-models/13027525814d4c4ea07d4e12549cb9ef>
- `wijnfles-wit.glb` **Fles witte wijn van Nicole**: “Classic wine bottle with label” — ilya.terekhin, Sketchfab (7ce93c8c3db74d3eb6421b5579717938). *CC BY 4.0* — <https://sketchfab.com/3d-models/7ce93c8c3db74d3eb6421b5579717938>
- `wijnglas-wit.glb` **Wijnglas met witte wijn van Nicole, 21 cm**: “VINUM EXTREME CHARDONNAY” — 3DDomino, Sketchfab (3883d1fa36dc4030a9754366e6d35774). *CC BY 4.0* — <https://sketchfab.com/3d-models/3883d1fa36dc4030a9754366e6d35774>
- `wodka.glb` **Fles wodka 70 cl**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*

#### `assets/drone/` (1)

- `drone.glb` **DJI Mini**: “DJI 3 mini Pro” — wishmaster88, Sketchfab. *CC BY 4.0*

#### `assets/elektronica/` (24)

- `accu-lifepo4-100ah.glb` **Lithium-accu 12,8 V 100 Ah**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `acculader.glb` **Waterdichte acculader voor in de boot**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `garmin-echomap-plus-92sv.glb` **Garmin ECHOMAP Plus 92sv kaartplotter/sonar**: zelf gemaakt (`tools/schermen/schermen.py`). *Eigen werk; naam en logo zijn merken van Garmin*
- `garmin-echomap-uhd2-93sv.glb` **Garmin ECHOMAP UHD2 93sv**: zelf gemaakt (`tools/schermen/schermen.py`). *Eigen werk*
- `garmin-gpsmap-8410xsv.glb` **Garmin GPSMAP 8410xsv kaartplotter/sonar**: zelf gemaakt (`tools/schermen/schermen.py`). *Eigen werk; naam en logo zijn merken van Garmin*
- `garmin-gpsmap-923.glb` **Garmin GPSMAP 923 kaartplotter**: zelf gemaakt (`tools/schermen/schermen.py`). *Eigen werk; naam en logo zijn merken van Garmin*
- `garmin-striker-4.glb` **Garmin STRIKER 4**: zelf gemaakt (`tools/schermen/schermen.py`). *Eigen werk*
- `gls10.glb` **Garmin LiveScope GLS 10 sonarmodule**: zelf gemaakt (`tools/livescope/livescope.py`). *Eigen werk; logo en opschriften zijn merken van Garmin*
- `kabel-netwerk-adapter.glb` **Garmin netwerk-adapterkabel klein naar groot**: zelf gemaakt (`tools/livescope/livescope.py`). *Eigen werk*
- `kabel-netwerk.glb` **Garmin Marine Network-kabel 2 m, kleine stekkers**: zelf gemaakt (`tools/livescope/livescope.py`). *Eigen werk*
- `kabel-stroom.glb` **Stroomkabel GLS 10 , 2,7 m**: zelf gemaakt (`tools/livescope/livescope.py`). *Eigen werk*
- `kabel-transducer-lvs32.glb` **Transducerkabel LVS32 , 6,1 m, 21-pens stekker**: zelf gemaakt (`tools/livescope/livescope.py`). *Eigen werk*
- `kabel-transducer-lvs34.glb` **Transducerkabel LVS34 , 6,1 m, 21-pens stekker**: zelf gemaakt (`tools/livescope/livescope.py`). *Eigen werk*
- `livescope-plus-set.glb` **Garmin LiveScope Plus System: GLS 10 + LVS34 met perspective mount**: zelf gemaakt (`tools/livescope/livescope.py`). *Eigen werk; logo Garmin*
- `livescope-plus-set.tel.glb` **Garmin LiveScope Plus System**: zelf gemaakt (`tools/livescope/telefoon.mjs`). *Eigen werk; logo Garmin*
- `livescope-set.glb` **Garmin Panoptix LiveScope System: GLS 10 + LVS32 met shaftbeugel**: zelf gemaakt (`tools/livescope/livescope.py`). *Eigen werk; logo Garmin*
- `livescope-set.tel.glb` **Garmin Panoptix LiveScope System**: zelf gemaakt (`tools/livescope/telefoon.mjs`). *Eigen werk; logo Garmin*
- `lowrance-eagle-5.glb` **Lowrance EAGLE 5 fishfinder**: zelf gemaakt (`tools/schermen/lowrance.py`). *Eigen werk; naam en logo zijn merken van Navico Group (Lowrance)*
- `lowrance-splitshot-hd.glb` **Lowrance SplitShot HD skimmer-transducer**: zelf gemaakt (`tools/schermen/lowrance.py`). *Eigen werk; naam is een merk van Navico Group (Lowrance)*
- `lvs32.glb` **Garmin Panoptix LiveScope LVS32 transducer met shaftbeugel**: zelf gemaakt (`tools/livescope/livescope.py`). *Eigen werk; logo Garmin*
- `lvs34.glb` **Garmin LiveScope Plus LVS34 transducer met shaftbeugel en handknop**: zelf gemaakt (`tools/livescope/livescope.py`). *Eigen werk; logo Garmin*
- `stekkerdoos-6.glb` **Stekkerdoos met 6 Franse stopcontacten**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `ventilator.glb` **Oscillerende tafelventilator naar de Clatronic VL 3602**: zelf gemaakt (`tools/ventilator/ventilator.py`); wit plastic ambientCG Plastic010 (CC0). *Eigen werk; textuur CC0 (Clatronic is een merk van Clatronic International)*
- `ventilator.tel.glb` **Tafelventilator Clatronic VL 3602**: zelf gemaakt (`tools/ventilator/ventilator.py`). *Eigen werk; textuur CC0*

#### `assets/eten/` (3)

- `eierdoos.glb` **Eierdoos van grijs geperst karton met 6 bruine eieren**: zelf gemaakt (`tools/eierdoos/eierdoos.py`). *Eigen werk*
- `jampot-leeg.glb` **Lege glazen jampot met goudkleurig schroefdeksel**: zelf gemaakt (`tools/bouwstenen/pot.py`). *Eigen werk*
- `jampot-vol.glb` **Volle jampot met zelfgeschreven etiket "Jean et Nicole"**: zelf gemaakt (`tools/bouwstenen/pot.py`). *Eigen werk*

#### `assets/geluid/` (143)

- `afstandsbediening.mp3` **Klik van de afstandsbediening**: “MECHClik_Plastic Button on off remote_SonicAgency.wav” van afectos.de.sonido — Freesound #615059. *CC0* — <https://freesound.org/s/615059/>
- `autodeur.mp3` **Autodeur dicht**: “car door close.wav” van monotraum — Freesound #208695. *CC0* — <https://freesound.org/s/208695/>
- `auw.mp3` **Auw!**: “Ow.wav” — balloonhead, Freesound (sound 362335, https://freesound.org/people/balloonhead/sounds/362335/). *CC0* — <https://freesound.org/people/balloonhead/sounds/362335/>
- `beetmelder.mp3` **Beetmelder**: “PIN beep” van LukaCafuka — Freesound #759010. *CC0* — <https://freesound.org/s/759010/>
- `bel.mp3` **Ding van het restaurantbelletje**: “Service Bell Ding” van Qvantor — Freesound #879808 (ingekort tot 1,9 s, mono, 64 kbps). *CC0* — <https://freesound.org/s/879808/>
- `bier-open.mp3` **Een flesje bier gaat open**: “Beer bottle - Pop and cling” van ldezem — Freesound #386169 (0–1,6 s). *CC0* — <https://freesound.org/s/386169/>
- `boef.mp3` **Doffe klap tegen een kip**: “Medium Pillow Hit.wav” van saturdaysoundguy — Freesound #388031 (ingekort). *CC0* — <https://freesound.org/s/388031/>
- `boot-bots.mp3` **Boten botsen**: “air_mattress_bump.wav” van j1987 — Freesound #532130 (vuist tegen een opgeblazen PVC-luchtbed). *CC0* — <https://freesound.org/s/532130/>
- `buitenboord.mp3` **Buitenboordmotor op constant toerental**: “River boat with outboard engine (at a constant speed)” van nomadas — Freesound #690161 (een toue op de Loire bij La Chapelle-sur-Loire, Sony PCM-D50), stuk 30,0–42,5 s, mono, laagste 45 Hz eruit, als lus gemaakt (laatste 0,5 s over het begin gemengd), 96 kbps. *CC0* — <https://freesound.org/s/690161/>
- `cobra-dreun.mp3` **Cobra: de dreun met naklank**: “Big Firecracker” van Kinoton — Freesound #414515 (echte opname van een zware vuurwerkbom met lange natuurlijke galm; mono, 0,28–5,0 s, piek -1 dB). *CC0* — <https://freesound.org/s/414515/>
- `cobra-knal.mp3` **Cobra: de knal**: “Real explosion recording (new year's eve, no effects)” van modusmogulus — Freesound #784163 (echte opname, 6 g flitspoeder; mono, 0–1,9 s, piek -1 dB). *CC0* — <https://freesound.org/s/784163/>
- `cobra-lont.mp3` **Cobra: sissende lont**: “fuse_burning_48khz.wav” van elonen — Freesound #45650 (echte opname van een vuurwerklont; mono, 0,15–4,15 s, piek -1 dB). *CC0* — <https://freesound.org/s/45650/>
- `dave-plas.mp3` **Straal in het water**: “tinkle.wav” van tim.kahn — Freesound #92826 (een klein stroompje dat in Coldwater Lake valt; volgens de maker klinkt het als iemand die plast), stuk 10,0–18,5 s, mono, als lus gemaakt (laatste 0,5 s over het begin gemengd). *CC BY 4.0 (naamsvermelding: tim.kahn en freesound.org)* — <https://freesound.org/s/92826/>
- `ezel.mp3` **Balkende ezel, van dichtbij**: “Donkey braying loud with distant village atmosphere, close recording” van felix.blume — Freesound #705300 (eerste 8 s, mono, 64 kbps). *CC0* — <https://freesound.org/s/705300/>
- `fles-neer.mp3` **Fles neerzetten**: “SFX_INT_Bottle set on a table” van Kris-B.05+03 — Freesound #766150 (stuk 1,35–2,55 s, mono). *CC0* — <https://freesound.org/s/766150/>
- `fluitje.mp3` **Badmeesterfluitje: drie korte stoten**: “WHSTMech-Blue Snowball Microphone, CU_Pea Whistle, Blowing_Nicholas Judy_TDC” van designerschoice — Freesound #811509, stuk 36,22–37,47 s (mono, 96 kbps). *CC BY 4.0* — <https://freesound.org/s/811509/>
- `haak-zit-er-nog-in.mp3` **"De haak zit er nog in, hè?"**: zelf gemaakt. *eigen opname*
- `haan.mp3` **Haan**: “Rooster Crowing” — pooky1, Freesound. *CC0* — <https://freesound.org/people/pooky1/sounds/556913/>
- `helikopter.mp3` **Helikopterrotor**: “Sound_Take off Rescue Helicopter EC 145.wav” van ice91prinzeugen — Freesound #201844 (https://freesound.org/s/201844/), stuk 112,0–124,5 s (gelijkmatig na het opstijgen), mono, laagste 30 Hz eruit, als lus gemaakt (laatste 0,5 s met een gelijk-vermogen-overgang over het begin gemengd), 96 kbps. *CC0* — <https://freesound.org/s/201844/>
- `hengelbel.mp3` **Belletje op de hengeltop**: “FieldRecording_FishingBell” van Omiranda14 — Freesound #789548, stuk 1,95–3,45 s. *CC BY 4.0* — <https://freesound.org/s/789548/>
- `intro.mp3` **Intro "Peppi en Kokki"**: Aangeleverd door Bob (7-12-2026), eigen nummer. *eigen materiaal van Bob*
- `jan-niet-om.mp3` **Jan: "Dat gaat niet om, hoor."**: zelf gemaakt. *eigen opname*
- `jan-stabiel.mp3` **Jan: "Nee**: zelf gemaakt. *eigen opname*
- `kabbelen.mp3` **Kabbelend water**: “The sound of a babbling brook” — hoshisato, Freesound. *CC0* — <https://freesound.org/people/hoshisato/sounds/853672/>
- `kip-dichtbij.mp3` **Kip dichtbij**: “R01-58-Close Chicken Vocals.wav” — craigsmith, Freesound. *CC0* — <https://freesound.org/people/craigsmith/sounds/479593/>
- `kip-schrik.mp3` **Geschrokken kip**: “Chicken Single Alarm Call” van Rudmer_Rotteveel — Freesound #316920. *CC0* — <https://freesound.org/s/316920/>
- `kippen.mp3` **Kippen**: “Chicken Clucking” — Filmscore, Freesound. *CC0* — <https://freesound.org/people/Filmscore/sounds/823065/>
- `klap.mp3` **Klap**: “PUNCH-BOXING-02” van newagesoup — Freesound #348243. *CC0* — <https://freesound.org/s/348243/>
- `knap.mp3` **Knap**: “Stick Snap 1.wav” van worthahep88 — Freesound #319231. *CC0* — <https://freesound.org/s/319231/>
- `koelkast-dicht.mp3` **Koelkastdeur gaat dicht**: “Fridge Door open:close_1-2.aif” van lucaslara — Freesound #154460 (5,2–7,0 s). *CC0* — <https://freesound.org/s/154460/>
- `koelkast-open.mp3` **Koelkastdeur gaat open**: “Fridge Door open:close_1-2.aif” van lucaslara — Freesound #154460 (1,7–3,6 s). *CC0* — <https://freesound.org/s/154460/>
- `krekels-avond.mp3` **Krekels 's avonds**: “Crickets, very distant barks summer night” — Daphne_in_Wonderland, Freesound. *CC0* — <https://freesound.org/people/Daphne_in_Wonderland/sounds/383479/>
- `maaier-start.mp3` **Zitmaaier starten**: “Lawn tractor startup” van ursenfuns — Freesound #440592 (mono, uitfaden). *CC0* — <https://freesound.org/s/440592/>
- `maaier.mp3` **Zitmaaier: motor**: “Lawn tractor loop” van ursenfuns — Freesound #440591 (mono, naad overvloeiend gemaakt). *CC0* — <https://freesound.org/s/440591/>
- `motor.mp3` **Motor**: “car_idle_loop.wav” van AndrewAlexander — Freesound #369053. *CC0* — <https://freesound.org/s/369053/>
- `motorstart.mp3` **Motor starten**: “Car Ignition Key - Engine Starting Running 3” van RutgerMuller — Freesound #50896. *CC0* — <https://freesound.org/s/50896/>
- `muziek-reggae.mp3` **Muziek uit de JBL: reggae**: “Reggae Loop.wav” van BaDoink — Freesound #531863. *CC0* — <https://freesound.org/s/531863/>
- `muziek-zomer.mp3` **Muziek uit de JBL: zomer**: “Summer [Guitar Hip-Hop Beat]” van Seth_Makes_Sounds — Freesound #820076. *CC0* — <https://freesound.org/s/820076/>
- `oef.mp3` **Oef**: “Oof (original)” van unfa — Freesound #719053. *CC0* — <https://freesound.org/s/719053/>
- `pad-roep.mp3` **Roepende padden in de avond**: “Common Toad (Bufo bufo) (W BUFO BUFO R3 C2)”, opgenomen in Radnor (Wales) — British Library via Wikimedia Commons (File:Common Toad (Bufo bufo) (W BUFO BUFO R3 C2).ogg), stuk 1,5–11,5 s, gefilterd en genormaliseerd. *CC BY 4.0* — <https://commons.wikimedia.org/wiki/File:Common_Toad_%28Bufo_bufo%29_%28W_BUFO_BUFO_R3_C2%29.ogg>
- `pellets-bak.mp3` **Pellets in de bak storten**: “Pouring cat pellets in a bowl” van Rehanjo — Freesound #593610 (stuk 3,4–6,4 s, mono). *CC0* — <https://freesound.org/s/593610/>
- `pellets-roeren.mp3` **Roeren in de natte pellets**: “Stirring Mud in Bucket by Hand - Foley” van tothrec2 — Freesound #596549 (één slag, 2,0–3,4 s, mono). *CC0* — <https://freesound.org/s/596549/>
- `plons-meerval.mp3` **Plons van een meerval**: Uit Bobs eigen dril-video. *eigen opname*
- `poep.mp3` **Poep**: “cows poop 140313_0126.wav” van klankbeeld — Freesound #223084, stuk 5,70–6,15 s. *CC BY 4.0 (naamsvermelding: klankbeeld en freesound.org)* — <https://freesound.org/s/223084/>
- `portofoon-piep.mp3` **Portofoon: roger-piep**: “Walkie Talkie famous beep” van SEF7 — Freesound #701326 (Cobra-portofoon, einde-zending-toon). *CC0* — <https://freesound.org/s/701326/>
- `portofoon-ruis.mp3` **Portofoon: korte ruis**: “Walkie-talkie end of transmission” van LukaCafuka — Freesound #760245 (ELBEX GT 410, ruis bij loslaten van de knop). *CC0* — <https://freesound.org/s/760245/>
- `proost.mp3` **Proost**: “Glass Bottle Clink” van twohoursago — Freesound #135039. *CC0* — <https://freesound.org/s/135039/>
- `pruttelen.mp3` **Pruttelende koffie**: “Coffee _Percolating_Figuried.wav” van Benjifiguried — Freesound #614933 (70–82 s, genormaliseerd). *CC0* — <https://freesound.org/s/614933/>
- `reddingsboot.mp3` **Buitenboordmotor op volle snelheid**: “outboard motor boat onboard high speed.flac” van kyles — Freesound #637744 (https://freesound.org/s/637744/), stuk 60,0–72,5 s (gelijkmatig), mono, laagste 45 Hz eruit, als lus gemaakt (laatste 0,5 s met een gelijk-vermogen-overgang over het begin gemengd), 96 kbps. *CC0* — <https://freesound.org/s/637744/>
- `reel.mp3` **Indraaien**: Door Bob aangeleverd. *toestemming Bob*
- `rekening-120.mp3` **"120 euro, alsjeblieft"**: zelf gemaakt. *eigen opname*
- `rivier-vogels.mp3` **Rivier met vogels**: “nature_river_birds.wav” — divaldo11, Freesound. *CC0* — <https://freesound.org/people/divaldo11/sounds/184818/>
- `schaap-bang.mp3` **Luid, angstig blaten**: “Loud Sheep Bah” van Breviceps — Freesound #644830 (ingekort tot 4,3 s, mono, 64 kbps). *CC0* — <https://freesound.org/s/644830/>
- `schapen.mp3` **Blatende schapen op een boerderij**: “Sheep bleating” van zachrau — Freesound #362283 (mono, 64 kbps). *CC0* — <https://freesound.org/s/362283/>
- `sissen.mp3` **Een ei dat in de koekenpan sist**: “Egg frying in pan” van Squidems — Freesound #709951 (4–16 s, genormaliseerd). *CC0* — <https://freesound.org/s/709951/>
- `slip.mp3` **Gillende slip**: Door Bob aangeleverd. *toestemming Bob*
- `slok.mp3` **Slok**: “Drink Sip and Swallow” van OwlStorm — Freesound #320139. *CC0* — <https://freesound.org/s/320139/>
- `even-lachen-01.mp3` **Stem op de steiger: even-lachen-01**: zelf gemaakt. *toestemming Bob (4-12)*
- `homo-ben-jij-dat-01.mp3` **Stem op de steiger: homo-ben-jij-dat-01**: zelf gemaakt. *toestemming Bob (4-12)*
- `kop-houden-01.mp3` **Stem op de steiger: kop-houden-01**: zelf gemaakt. *toestemming Bob (4-12)*
- `lach-instapplek-01.mp3` **Gelach op de steiger**: zelf gemaakt. *toestemming Bob (4-12: 'voeg het lachen toe bij steigertalk')*
- `lach-instapplek-03.mp3` **Gelach op de steiger**: zelf gemaakt. *toestemming Bob (4-12: 'voeg het lachen toe bij steigertalk')*
- `lach-instapplek-04.mp3` **Gelach op de steiger**: zelf gemaakt. *toestemming Bob (4-12: 'voeg het lachen toe bij steigertalk')*
- `lach-instapplek-05.mp3` **Gelach op de steiger**: zelf gemaakt. *toestemming Bob (4-12: 'voeg het lachen toe bij steigertalk')*
- `lach-instapplek-07.mp3` **Gelach op de steiger**: zelf gemaakt. *toestemming Bob (4-12: 'voeg het lachen toe bij steigertalk')*
- `metertje-01.mp3` **Stem op de steiger: metertje-01**: zelf gemaakt. *toestemming Bob (4-12: 'voeg het lachen toe bij steigertalk')*
- `moeder-halen-01.mp3` **Stem op de steiger: moeder-halen-01**: zelf gemaakt. *toestemming Bob (4-12: 'voeg het lachen toe bij steigertalk')*
- `ongelooflijk-01.mp3` **Stem op de steiger: ongelooflijk-01**: zelf gemaakt. *toestemming Bob (4-12: 'voeg het lachen toe bij steigertalk')*
- `wim-wil-wat-zeggen-01.mp3` **Stem op de steiger: wim-wil-wat-zeggen-01**: zelf gemaakt. *toestemming Bob (4-12)*
- `aansteker.mp3` **Aansteker: sigaret opsteken bij de steigertalk**: “lighter flick” van SamsterBirdies — Freesound #398977. *CC0* — <https://freesound.org/s/398977/>
- `boer-1.mp3` **Boer bij de steigertalk**: “Burp.wav” van Pingel — Freesound #12730. *CC0* — <https://freesound.org/s/12730/>
- `boer-2.mp3` **Boer bij de steigertalk**: “belch” van AlaskaRobotics — Freesound #221516. *CC0* — <https://freesound.org/s/221516/>
- `boer-3.mp3` **Boer bij de steigertalk**: “The Best Burp Sample On The Internet” van scooterfort — Freesound #570266. *CC0* — <https://freesound.org/s/570266/>
- `boer-4.mp3` **Boer bij de steigertalk**: “Long burp / Langer Rülps.wav” van 1000kcirtap — Freesound #323650. *CC0* — <https://freesound.org/s/323650/>
- `boer-5.mp3` **Boer bij de steigertalk**: “burp.wav” van gmajorrr — Freesound #132717. *CC0* — <https://freesound.org/s/132717/>
- `boer-6.mp3` **Boer bij de steigertalk**: “burp1.wav” van dleigh — Freesound #346147. *CC0* — <https://freesound.org/s/346147/>
- `scheet-1.mp3` **Scheet bij de steigertalk**: “grim fart.wav” van Walter_Odington — Freesound #26216. *CC0* — <https://freesound.org/s/26216/>
- `scheet-2.mp3` **Scheet bij de steigertalk**: “Short Fart_01” van DSISStudios — Freesound #241000. *CC0* — <https://freesound.org/s/241000/>
- `scheet-3.mp3` **Scheet bij de steigertalk**: “Fart 01” van Ezcah — Freesound #242004. *CC0* — <https://freesound.org/s/242004/>
- `scheet-4.mp3` **Scheet bij de steigertalk**: “Fart.wav” van smokevhstapes — Freesound #177050. *CC0* — <https://freesound.org/s/177050/>
- `scheet-5.mp3` **Scheet bij de steigertalk**: “wet fart.mp3” van kuchtaa — Freesound #555418. *CC0* — <https://freesound.org/s/555418/>
- `scheet-6.mp3` **Scheet bij de steigertalk**: “Fart 1” van Breviceps — Freesound #445998. *CC0* — <https://freesound.org/s/445998/>
- `teckel-blaf.mp3` **Teckel blaft: vijf losse blaffen**: “Miniature Dachshund Bark - Indoors.wav” van Ligidium — Freesound #192236, stuk 5,70–8,65 s (mono, ruis iets onderdrukt, 96 kbps). *CC0* — <https://freesound.org/s/192236/>
- `trap.mp3` **Trap tegen het lijf**: “body_hit.wav” van insanity54 — Freesound #276600. *CC0* — <https://freesound.org/s/276600/>
- `wim-heerlijk.mp3` **Wim: "Oh, heerlijk."**: zelf gemaakt. *eigen opname*
- `wim-niet-leuk.mp3` **Wim: "Ik vind het niet leuk, Bobje"**: zelf gemaakt. *eigen opname*
- `wind-bomen.mp3` **Wind in de bomen**: “Wind in a tree, close to the foliage” — felix.blume, Freesound. *CC0* — <https://freesound.org/people/felix.blume/sounds/167434/>
- `amazing.mp3` **Worms-stem: AMAZING**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, AMAZING.WAV. *eigendom van Bob, met toestemming gebruikt*
- `boring.mp3` **Worms-stem: BORING**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, BORING.WAV. *eigendom van Bob, met toestemming gebruikt*
- `brilliant.mp3` **Worms-stem: BRILLIANT**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, BRILLIANT.WAV. *eigendom van Bob, met toestemming gebruikt*
- `bummer.mp3` **Worms-stem: BUMMER**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, BUMMER.WAV. *eigendom van Bob, met toestemming gebruikt*
- `bungee.mp3` **Worms-stem: BUNGEE**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, BUNGEE.WAV. *eigendom van Bob, met toestemming gebruikt*
- `byebye.mp3` **Worms-stem: BYEBYE**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, BYEBYE.WAV. *eigendom van Bob, met toestemming gebruikt*
- `collect.mp3` **Worms-stem: COLLECT**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, COLLECT.WAV. *eigendom van Bob, met toestemming gebruikt*
- `comeonthen.mp3` **Worms-stem: COMEONTHEN**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, COMEONTHEN.WAV. *eigendom van Bob, met toestemming gebruikt*
- `coward.mp3` **Worms-stem: COWARD**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, COWARD.WAV. *eigendom van Bob, met toestemming gebruikt*
- `dragonpunch.mp3` **Worms-stem: DRAGONPUNCH**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, DRAGONPUNCH.WAV. *eigendom van Bob, met toestemming gebruikt*
- `excellent.mp3` **Worms-stem: EXCELLENT**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, EXCELLENT.WAV. *eigendom van Bob, met toestemming gebruikt*
- `fatality.mp3` **Worms-stem: FATALITY**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, FATALITY.WAV. *eigendom van Bob, met toestemming gebruikt*
- `fire.mp3` **Worms-stem: FIRE**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, FIRE.WAV. *eigendom van Bob, met toestemming gebruikt*
- `fireball.mp3` **Worms-stem: FIREBALL**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, FIREBALL.WAV. *eigendom van Bob, met toestemming gebruikt*
- `firstblood.mp3` **Worms-stem: FIRSTBLOOD**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, FIRSTBLOOD.WAV. *eigendom van Bob, met toestemming gebruikt*
- `flawless.mp3` **Worms-stem: FLAWLESS**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, FLAWLESS.WAV. *eigendom van Bob, met toestemming gebruikt*
- `goaway.mp3` **Worms-stem: GOAWAY**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, GOAWAY.WAV. *eigendom van Bob, met toestemming gebruikt*
- `grenade.mp3` **Worms-stem: GRENADE**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, GRENADE.WAV. *eigendom van Bob, met toestemming gebruikt*
- `hello.mp3` **Worms-stem: HELLO**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, HELLO.WAV. *eigendom van Bob, met toestemming gebruikt*
- `hurry.mp3` **Worms-stem: HURRY**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, HURRY.WAV. *eigendom van Bob, met toestemming gebruikt*
- `illgetyou.mp3` **Worms-stem: ILLGETYOU**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, ILLGETYOU.WAV. *eigendom van Bob, met toestemming gebruikt*
- `incoming.mp3` **Worms-stem: INCOMING**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, INCOMING.WAV. *eigendom van Bob, met toestemming gebruikt*
- `jump1.mp3` **Worms-stem: JUMP1**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, JUMP1.WAV. *eigendom van Bob, met toestemming gebruikt*
- `jump2.mp3` **Worms-stem: JUMP2**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, JUMP2.WAV. *eigendom van Bob, met toestemming gebruikt*
- `justyouwait.mp3` **Worms-stem: JUSTYOUWAIT**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, JUSTYOUWAIT.WAV. *eigendom van Bob, met toestemming gebruikt*
- `kamikaze.mp3` **Worms-stem: KAMIKAZE**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, KAMIKAZE.WAV. *eigendom van Bob, met toestemming gebruikt*
- `laugh.mp3` **Worms-stem: LAUGH**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, LAUGH.WAV. *eigendom van Bob, met toestemming gebruikt*
- `leavemealone.mp3` **Worms-stem: LEAVEMEALONE**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, LEAVEMEALONE.WAV. *eigendom van Bob, met toestemming gebruikt*
- `missed.mp3` **Worms-stem: MISSED**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, MISSED.WAV. *eigendom van Bob, met toestemming gebruikt*
- `nooo.mp3` **Worms-stem: NOOO**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, NOOO.WAV. *eigendom van Bob, met toestemming gebruikt*
- `ohdear.mp3` **Worms-stem: OHDEAR**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, OHDEAR.WAV. *eigendom van Bob, met toestemming gebruikt*
- `oinutter.mp3` **Worms-stem: OINUTTER**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, OINUTTER.WAV. *eigendom van Bob, met toestemming gebruikt*
- `ooff1.mp3` **Worms-stem: OOFF1**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, OOFF1.WAV. *eigendom van Bob, met toestemming gebruikt*
- `ooff2.mp3` **Worms-stem: OOFF2**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, OOFF2.WAV. *eigendom van Bob, met toestemming gebruikt*
- `ooff3.mp3` **Worms-stem: OOFF3**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, OOFF3.WAV. *eigendom van Bob, met toestemming gebruikt*
- `oops.mp3` **Worms-stem: OOPS**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, OOPS.WAV. *eigendom van Bob, met toestemming gebruikt*
- `orders.mp3` **Worms-stem: ORDERS**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, ORDERS.WAV. *eigendom van Bob, met toestemming gebruikt*
- `ouch.mp3` **Worms-stem: OUCH**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, OUCH.WAV. *eigendom van Bob, met toestemming gebruikt*
- `ow1.mp3` **Worms-stem: OW1**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, OW1.WAV. *eigendom van Bob, met toestemming gebruikt*
- `ow2.mp3` **Worms-stem: OW2**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, OW2.WAV. *eigendom van Bob, met toestemming gebruikt*
- `ow3.mp3` **Worms-stem: OW3**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, OW3.WAV. *eigendom van Bob, met toestemming gebruikt*
- `perfect.mp3` **Worms-stem: PERFECT**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, PERFECT.WAV. *eigendom van Bob, met toestemming gebruikt*
- `revenge.mp3` **Worms-stem: REVENGE**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, REVENGE.WAV. *eigendom van Bob, met toestemming gebruikt*
- `runaway.mp3` **Worms-stem: RUNAWAY**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, RUNAWAY.WAV. *eigendom van Bob, met toestemming gebruikt*
- `stupid.mp3` **Worms-stem: STUPID**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, STUPID.WAV. *eigendom van Bob, met toestemming gebruikt*
- `takecover.mp3` **Worms-stem: TAKECOVER**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, TAKECOVER.WAV. *eigendom van Bob, met toestemming gebruikt*
- `traitor.mp3` **Worms-stem: TRAITOR**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, TRAITOR.WAV. *eigendom van Bob, met toestemming gebruikt*
- `uhoh.mp3` **Worms-stem: UH-OH**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, UH-OH.WAV. *eigendom van Bob, met toestemming gebruikt*
- `victory.mp3` **Worms-stem: VICTORY**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, VICTORY.WAV. *eigendom van Bob, met toestemming gebruikt*
- `watchthis.mp3` **Worms-stem: WATCHTHIS**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, WATCHTHIS.WAV. *eigendom van Bob, met toestemming gebruikt*
- `whatthe.mp3` **Worms-stem: WHATTHE**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, WHATTHE.WAV. *eigendom van Bob, met toestemming gebruikt*
- `wobble.mp3` **Worms-stem: WOBBLE**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, WOBBLE.WAV. *eigendom van Bob, met toestemming gebruikt*
- `yessir.mp3` **Worms-stem: YESSIR**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, YESSIR.WAV. *eigendom van Bob, met toestemming gebruikt*
- `youllregretthat.mp3` **Worms-stem: YOULLREGRETTHAT**: eigen opnames (Bob 25-12): de Nederlandse stemmen uit Worms, YOULLREGRETTHAT.WAV. *eigendom van Bob, met toestemming gebruikt*
- `zeil-stap.mp3` **Stap op het dekzeil**: “Walking on plastic” van PappaBert — Freesound #529343, stuk 2,17–2,67 s. *CC0* — <https://freesound.org/s/529343/>
- `zwiep.mp3` **Zwiep**: “Swing Woosh” van Jofae — Freesound #389590. *CC0* — <https://freesound.org/s/389590/>

#### `assets/hengels/` (15)

- `bigbells.glb` **Black Cat Big Bells, zwart/geel**: zelf gemaakt (`tools/hengelsteun/hengelsteunen.py`). *Eigen werk*
- `hengel.glb` **Karperhengel**: “Fishing Rod” — emelyarules, Sketchfab (3,30 m, kolf in de oorsprong, top naar +z; de ingebouwde molen is eruit geknipt). *CC BY 4.0*
- `madcat-mcl.glb` **Mad Cat Smart Alarm MCL , beetmelder**: zelf gemaakt (`tools/hengelsteun/hengelsteunen.py`). *Eigen werk*
- `molen-1000.glb` **Molen maat 1000**: zelf gemaakt (`tools/molen/penn-spinfisher.py`). *Eigen werk*
- `molen-3000.glb` **Molen maat 3000**: zelf gemaakt (`tools/molen/penn-spinfisher.py`). *Eigen werk*
- `molen.glb` **Molen**: “Spinning Reel” — SiBeRiEIIIkA, Sketchfab. *CC BY 4.0*
- `penn-spinfisher.glb` **Penn Spinfisher VII 6500**: zelf gemaakt (`tools/molen/penn-spinfisher.py`). *Eigen werk (Penn, Spinfisher en HT-100 zijn merken van Pure Fishing)*
- `penn-spinfisher.tel.glb` **Penn Spinfisher VII 6500**: zelf gemaakt (`tools/molen/penn-spinfisher.py`). *Eigen werk (Penn, Spinfisher en HT-100 zijn merken van Pure Fishing)*
- `ragot-steun.glb` **Ragot meerval-hengelsteun**: zelf gemaakt (`tools/hengelsteun/hengelsteunen.py`). *Eigen werk*
- `reel-laag.glb` **Laagprofiel-werpreel**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `reel-rond.glb` **Ronde werpreel in de maat van een Ambassadeur 6500**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `sand-spike.glb` **Ultimate Sand Spike**: zelf gemaakt (`tools/hengelsteun/hengelsteunen.py`). *Eigen werk*
- `steigersteun.glb` **Hengelsteun voor op de steiger: platte aluminium voet 70 cm**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `westin-ul-183.glb` **Ultralight-hengel 1,83 m**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `witvishengel-360.glb` **Witvishengel 3,60 m**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*

#### `assets/kamperen/` (4)

- `fox-camolite.glb` **Fox Camolite Sleep System**: zelf gemaakt (`tools/bed/fox-camolite.py`); camo uit de productfoto van Fox, fleece: “Fabric082A” — ambientCG (CC0). *eigen werk + CC0; camopatroon © Fox*
- `jbl-charge-6.glb` **JBL Charge 6 bluetooth-speaker**: zelf gemaakt (`tools/jbl/jbl-charge-6.py`); op Sketchfab geen Charge 6 gevonden. *Eigen werk; texturen uit productfoto's (© JBL/Harman), het JBL-logo is een merk van Harman*
- `ridgemonkey-emmer.glb` **RidgeMonkey Perspective Collapsible Bucket 10 L**: zelf gemaakt (`tools/emmer/ridgemonkey-perspective.py`). *Eigen werk; RidgeMonkey-logo is merk van RidgeMonkey*
- `trakker-tempest.glb` **Trakker Tempest RS Brolly, karpertent**: zelf gemaakt (`tools/tent/trakker-tempest.py`); doek: “Fabric082A” — ambientCG (CC0). *eigen werk + CC0*

#### `assets/karakter/` (6)

- `bob.png` **Karakterplaatje Bob**: zelf gemaakt (`tools/karakterportret.cjs`). *eigen werk*
- `dave.png` **Karakterplaatje Dave**: zelf gemaakt (`tools/karakterportret.cjs`). *eigen werk*
- `jan.png` **Karakterplaatje Jan**: zelf gemaakt (`tools/karakterportret.cjs`). *eigen werk*
- `nicole.png` **Karakterplaatje Nicole**: zelf gemaakt (`tools/karakterportret.cjs`). *eigen werk*
- `paul.png` **Karakterplaatje Paul**: zelf gemaakt (`tools/karakterportret.cjs`). *eigen werk*
- `wim.png` **Karakterplaatje Wim**: zelf gemaakt (`tools/karakterportret.cjs`). *eigen werk*

#### `assets/karate/` (1)

- `clips.json` **Karate-bewegingen**: Uit het vechtspel van Dojo Hokori Meiyo (via Fatbike Sniper): motion capture van een Kyokushin-karateka (CC0) en van een vechtsporter van ACCAD (CC BY 3.0). *CC0 + CC BY 3.0*

#### `assets/kerst/` (4)

- `kerstboom.glb` **Kerstboom**: “Christmas Tree” — julialemke, Sketchfab (uid f1c1e890de674fccabcad59e16e8e4d5). *CC BY 4.0* — <https://sketchfab.com/3d-models/f1c1e890de674fccabcad59e16e8e4d5>
- `kerstmuts.glb` **Kerstmuts**: “Santa Hat” — 3d-Pauer, Sketchfab (uid 73e47e8d858f4d5992508da5987951b2), met hangende punt en bolletje (Bob 8-12). *CC BY 4.0* — <https://sketchfab.com/3d-models/73e47e8d858f4d5992508da5987951b2>
- `lampjes.glb` **Lichtsnoer met gekleurde lampjes**: “Garland_light bulb” — denhard, Sketchfab (uid 9c659deb6b4b42fdbd882219c064afc3). *CC BY 4.0* — <https://sketchfab.com/3d-models/9c659deb6b4b42fdbd882219c064afc3>
- `slinger.glb` **Kerstslinger**: “A Christmas Garland L” — stefanorivera, Sketchfab (uid c15c73cf67704dcba1226db3b96e4f48). *CC BY 4.0* — <https://sketchfab.com/3d-models/c15c73cf67704dcba1226db3b96e4f48>

#### `assets/kleding/` (17)

- `kledingrek.glb` **Rijdend kledingrek met 14 verschillende spijkerbroeken op broekhangers met klemmen; 156 x 162 x 54 cm**: zelf gemaakt (`tools/kledingrek/kledingrek.py`). *Eigen werk*
- `klomp-husta-500.glb` **Klomp Husta 500, zwart, maat 44**: zelf gemaakt (`tools/ubc/klomp.py`). *Eigen werk (Husta is een merknaam)*
- `meervalhandschoen.glb` **Meervalhandschoen**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `regenjas.glb` **Regenjas aan een kleerhanger, 82 cm; knoop haak**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `spijkerbroek.glb` **Losse spijkerbroek op een broekhanger met klemmen; 50 x 123 cm**: zelf gemaakt (`tools/kledingrek/kledingrek.py`). *Eigen werk*
- `waadpak-bob-bruin-hangend.glb` **Bobs bruine neopreen borstwaadpak**: zelf gemaakt (`tools/waadpak/bouw.py`). *Eigen werk*
- `waadpak-bob-bruin.glb` **Bobs bruine neopreen borstwaadpak met waadriem en grijze laarzen**: zelf gemaakt (`tools/waadpak/bouw.py`). *Eigen werk*
- `waadpak-bob-hangend.glb` **Waadpak van Bob, dubbelgevouwen over een railing**: zelf gemaakt (`tools/waadpak/bouw.py`); nylon ambientCG Fabric036 en Rubber004. *Eigen werk; texturen CC0 (ambientCG); merknamen en logo's van Fox / Shakespeare*
- `waadpak-bob.glb` **Waadpak van Bob: Fox Lightweight Green Waders**: zelf gemaakt (`tools/waadpak/bouw.py`); nylon ambientCG Fabric036 en rubber Rubber004 (CC0). *Eigen werk; texturen CC0 (ambientCG); merknamen en logo's van Fox / Shakespeare*
- `waadpak-dave-hangend.glb` **Waadpak van Dave, dubbelgevouwen over een railing**: zelf gemaakt (`tools/waadpak/bouw.py`); neopreen ambientCG Fabric030 en Rubber004. *Eigen werk; texturen CC0 (ambientCG); merknamen en logo's van Fox / Shakespeare*
- `waadpak-dave.glb` **Waadpak van Dave: Shakespeare Sigma Neopreen Waadpak**: zelf gemaakt (`tools/waadpak/bouw.py`); neopreen ambientCG Fabric030 en rubber Rubber004 (CC0). *Eigen werk; texturen CC0 (ambientCG); merknamen en logo's van Fox / Shakespeare*
- `waadpak-neopreen-groen-hangend.glb` **Waadpak groen neopreen**: zelf gemaakt (`tools/waadpak/bouw.py`). *Eigen werk*
- `waadpak-neopreen-groen.glb` **Waadpak groen neopreen**: zelf gemaakt (`tools/waadpak/bouw.py`). *Eigen werk*
- `waadpak-paul-hangend.glb` **Waadpak van Paul, dubbelgevouwen over een railing**: zelf gemaakt (`tools/waadpak/bouw.py`); neopreen ambientCG Fabric030 en Rubber004. *Eigen werk; texturen CC0 (ambientCG); merknamen en logo's van Fox / Shakespeare*
- `waadpak-paul.glb` **Waadpak van Paul: Fox Rage Neoprene Waders**: zelf gemaakt (`tools/waadpak/bouw.py`); neopreen ambientCG Fabric030 en rubber Rubber004 (CC0). *Eigen werk; texturen CC0 (ambientCG); merknamen en logo's van Fox / Shakespeare*
- `waadpak-wim-hangend.glb` **Waadpak van Wim, dubbelgevouwen over een railing**: zelf gemaakt (`tools/waadpak/bouw.py`); nylon ambientCG Fabric036 en Rubber004. *Eigen werk; texturen CC0 (ambientCG); merknamen en logo's van Fox / Shakespeare*
- `waadpak-wim.glb` **Waadpak van Wim: Fox Khaki HD Waders**: zelf gemaakt (`tools/waadpak/bouw.py`); nylon ambientCG Fabric036 en rubber Rubber004 (CC0). *Eigen werk; texturen CC0 (ambientCG); merknamen en logo's van Fox / Shakespeare*

#### `assets/luchtvaart/` (2)

- `helikopter.glb` **Reddingshelikopter van de Sécurité Civile**: zelf gemaakt (`tools/helikopter/helikopter.py`); Geen vrij model van een EC145 gevonden op Sketchfab (6-12). *Eigen werk. Ontwerp van de heli: Airbus Helicopters (EC145 is een typeaanduiding van Airbus); beschildering naar de Sécurité Civile*
- `helikopter.tel.glb` **Reddingshelikopter EC145 "Dragon"**: zelf gemaakt (`tools/helikopter/bouw.sh`). *Eigen werk*

#### `assets/mensen/` (9)

- `bewegingen.glb` **Bewegingen**: Universal Animation Library 1 en 2 — Quaternius (quaternius.itch.io/universal-animation-library en …-2); 24 erbij (Fish_*, Farm_ScatteringSeeds, Farm_Watering, Sitting_Enter/Exit, Turn90/180_L/R, Swim_Idle/Fwd_Loop, Climb_Up_Loop, Climb_Exit, ClimbUp_2m, Idle_Tired_Loop, PickUp_Kneeling, Surprise, LiftAir_Fall, LiftAir_Fall_Air_Loop, StepUp) uit de volledige bibliotheek (versie zonder root motion), via de openbare kopie github.com/tilakpatell/tilakverse-assets (commit 85064399, quaternius/universal-animation-library[-2]/Unreal-Godot/UAL1.glb en UAL2.glb); de gratis Standard-zip van itch.io heeft die 24 niet. *CC0* — <https://quaternius.itch.io/universal-animation-library>
- `bob.glb` **Bob**: Universal Base Characters (Quaternius, CC0; Regular Male, via github.com/slopwarefactory/terra) + Universal Animation Library (Quaternius, CC0); sneakers: “Nike Dunks (Game Ready / 2K PBR)” van meerschaumdigital (Sketchfab, CC BY 4.0), licht gemaakt; lijf naar lengte en gewicht (Bob 1-12): MakeHuman (CC0) gewicht en ronde buik naar BMI (tools/ubc/mh.py, bouw.py). *CC0* — <https://github.com/slopwarefactory/terra>
- `dave.glb` **Dave**: Universal Base Characters (Quaternius, CC0; Regular Male, via github.com/slopwarefactory/terra) + Universal Animation Library (Quaternius, CC0); de pet: "Baseball Cap" van neutralize (Sketchfab, CC BY 4.0); sneakers: “Nike Dunks (Game Ready / 2K PBR)” van meerschaumdigital (Sketchfab, CC BY 4.0), grijs gemaakt; lijf naar lengte en gewicht (Bob 1-12): MakeHuman (CC0) gewicht en ronde buik naar BMI (tools/ubc/mh.py, bouw.py). *CC0 + CC BY 4.0 (pet, sneakers); kleren eigen werk* — <https://github.com/slopwarefactory/terra>
- `jan.glb` **Jan**: Universal Base Characters (Quaternius, CC0; Regular Male, via github.com/slopwarefactory/terra) + Universal Animation Library (Quaternius, CC0); sneakers: “Nike Dunks (Game Ready / 2K PBR)” van meerschaumdigital (Sketchfab, CC BY 4.0), licht gemaakt. *CC0* — <https://github.com/slopwarefactory/terra>
- `nicole.glb` **Nicole**: Universal Base Characters (Quaternius, CC0; Regular Female, via github.com/slopwarefactory/terra) + Universal Animation Library (Quaternius, CC0); sneakers: “Nike Dunks (Game Ready / 2K PBR)” van meerschaumdigital (Sketchfab, CC BY 4.0), licht gemaakt. *CC0* — <https://github.com/slopwarefactory/terra>
- `paul.glb` **Paul**: Universal Base Characters (Quaternius, CC0; Regular Male, via github.com/slopwarefactory/terra) + Universal Animation Library (Quaternius, CC0); sneakers: “Nike Dunks (Game Ready / 2K PBR)” van meerschaumdigital (Sketchfab, CC BY 4.0), licht gemaakt; GoPro: “GoPro Camera” van edwincgstudio (Sketchfab, CC BY 4.0); lijf naar lengte en gewicht (Bob 1-12): MakeHuman (CC0) gewicht en ronde buik naar BMI (tools/ubc/mh.py, bouw.py). *CC0* — <https://github.com/slopwarefactory/terra>
- `schoolslag.glb` **Schoolslag**: CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), proefpersoon 125 “Swimming”, opname 2 (breast stroke), frames 2400–2597. *CMU: vrij te gebruiken, ook in producten (niet als losse data doorverkopen)*
- `wim.glb` **Wim**: Universal Base Characters (Quaternius, CC0; Regular Male, via github.com/slopwarefactory/terra) + Universal Animation Library (Quaternius, CC0); Kleren omgekleed op 1-12 (tools/ubc/omkleden.sh wim; het lijf bleef gelijk): donkerblauw T-shirt met print naar Wims eigen shirt (Spreadshirt-ontwerp, https://www.spreadshirt.de/shop/design/angler+barsch+fischen+angeln+barsch+geschenk+sticker+groesse+s+10+x+10+cm-D6015ae441190e6733dd9f3bb), nagetekend voor het spel (tools/ubc/print-wim.py; letters Big Shoulders Stencil, Patric King, SIL OFL 1.1; foto van het echte shirt: voorbeeld/2026-12-01_21-17-24.jpg); lijf naar lengte en gewicht (Bob 1-12): MakeHuman (CC0) gewicht en ronde buik naar BMI (tools/ubc/mh.py, bouw.py). *CC0 (lijf, bewegingen); print: nagetekend naar een Spreadshirt-ontwerp van MaOne (het shirt dat Wim zelf heeft); letter SIL OFL 1.1; klompen eigen werk* — <https://github.com/slopwarefactory/terra>
- `wouter.glb` **Wouter**: Universal Base Characters (Quaternius, CC0; Regular Male, via github.com/slopwarefactory/terra) + Universal Animation Library (Quaternius, CC0); de pet: "Baseball Cap" van neutralize (Sketchfab, CC BY 4.0); sneakers: “Nike Dunks (Game Ready / 2K PBR)” van meerschaumdigital (Sketchfab, CC BY 4.0), donker gemaakt. *CC0 + CC BY 4.0 (pet, sneakers)* — <https://github.com/slopwarefactory/terra>

#### `assets/meubels/` (22)

- `adirondack.glb` **Adirondack-stoel**: “Adirondack Chair” van MoralesRandy — Sketchfab. *CC BY 4.0*
- `band.glb` **Autoband**: “Old Tyre” — Poly Haven. *CC0*
- `campingstoel.glb` **Campingstoel**: “Camping Chair” — lpfeffer, Sketchfab. *CC BY 4.0*
- `drol.glb` **Hoopje van een Pleurisbeest**: “Poop” van bilgehan.korkmaz — Sketchfab. *CC BY 4.0*
- `emmer.glb` **Emmer**: “CC0 - Bucket 3” van plaggy — Sketchfab. *CC0*
- `ipad.glb` **iPad aan de steiger**: “Tablet” van jqueary1991 — Sketchfab. *CC BY 4.0*
- `klapstoel.glb` **Klapstoel**: “Folding Chair (Downloadable)” van divisnaveen — Sketchfab. *CC BY 4.0*
- `krukje.glb` **Klapkrukje**: “Folding Wooden Stool” — Poly Haven. *CC0*
- `kuipfauteuil.glb` **Groene kunststof kuipfauteuil**: zelf gemaakt (`tools/meubels/kuipfauteuil.py`). *Eigen werk*
- `kunststofstoel.glb` **Kunststof tuinstoel**: “Plastic Monobloc Chair 01” — Poly Haven. *CC0*
- `ligbed.glb` **Ligbed**: “Sun lounger 3D” van rodestrela — Sketchfab. *CC BY 4.0*
- `parasol.glb` **Parasol**: “White outdoor Umbrella” van Ngo.Phuoc.Truong — Sketchfab. *CC BY 4.0*
- `picknicktafel.glb` **Picknicktafel**: “Wooden Picnic Table - 4096px²” van mark-peters — Sketchfab c7d39c0bcee04553894d0de081d3aa9c, verlengd met tools/meubels/picknicktafel-lang.mjs. *CC BY 4.0* — <https://sketchfab.com/3d-models/c7d39c0bcee04553894d0de081d3aa9c>
- `plant-groot.glb` **Potplant**: “Potted Plant 01” — Poly Haven. *CC0*
- `plant-groot.ver.glb` **Potplant , lichte versie voor op afstand**: “Potted Plant 01” — Poly Haven. *CC0*
- `plant-pot.glb` **Potplant**: “Potted Plant 02” — Poly Haven. *CC0*
- `plant-pot.ver.glb` **Potplant, lichte versie voor op afstand**: “Potted Plant 02” — Poly Haven. *CC0*
- `prullenbak.glb` **Prullenbak**: “Black Trash Can” van Jerovdl — Sketchfab. *CC BY 4.0*
- `rotanstoel.glb` **Rotan stoel**: “Rattan Dining Chair” van fqrhmn — Sketchfab. *CC BY 4.0*
- `tafeltje.glb` **Kunststof tafeltje**: “Low-Poly Plastic Stool / Small Outdoor Table” van lucas.n.cerone — Sketchfab. *CC BY 4.0*
- `veer-bruin.glb` **Kippenveer**: “3 Great Feathers Pack” van incg5764 — Sketchfab. *CC BY 4.0*
- `veer-licht.glb` **Kippenveer**: “3 Great Feathers Pack” van incg5764 — Sketchfab. *CC BY 4.0*

#### `assets/portret/` (4)

- `bob.png` **Portret Bob**: zelf gemaakt (`tools/mensen/cartoon.py`). *eigen werk*
- `dave.png` **Portret Dave**: zelf gemaakt (`tools/mensen/cartoon.py`). *eigen werk*
- `paul.png` **Portret Paul**: zelf gemaakt (`tools/mensen/cartoon.py`). *eigen werk*
- `wim.png` **Portret Wim**: zelf gemaakt (`tools/mensen/cartoon.py`). *eigen werk*

#### `assets/spullen/` (46)

- `afdekzeil-gevouwen.glb` **Afdekzeil wit 3 x 4 m**: zelf gemaakt (`tools/zeil/afdekzeil-gevouwen.py`); weefseltextuur uit ambientCG Fabric014. *Eigen werk; textuur ambientCG CC0*
- `afdekzeil-uitklap.glb` **Afdekzeil wit 3 x 4 m, uitklapbaar**: zelf gemaakt (`tools/zeil/afdekzeil-uitklap.py`); weefseltextuur uit ambientCG Fabric014. *eigen werk; textuur CC0 (ambientCG)*
- `afdekzeil.glb` **Afdekzeil wit 3 x 4 m**: zelf gemaakt (`tools/zeil/afdekzeil.py`); weefseltextuur uit ambientCG Fabric014 (tools/zeil/textuur.py). *Eigen werk; textuur ambientCG CC0*
- `alecto-fr300oe-lader.glb` **Laadstation Alecto FR300OE met adapter en snoer 1,8 m**: zelf gemaakt (`tools/portofoon/alecto-fr300oe.py`). *Eigen werk (Alecto is een merk van Commaxx)*
- `alecto-fr300oe-set.glb` **Alecto FR300OE: vier portofoons in twee laadstations**: zelf gemaakt (`tools/portofoon/alecto-fr300oe.py`). *Eigen werk (Alecto is een merk van Commaxx)*
- `alecto-fr300oe-set.tel.glb` **Alecto FR300OE-set**: zelf gemaakt (`tools/livescope/telefoon.mjs`). *Eigen werk (Alecto is een merk van Commaxx)*
- `alecto-fr300oe.glb` **Portofoon Alecto FR300OE**: zelf gemaakt (`tools/portofoon/alecto-fr300oe.py`). *Eigen werk (Alecto is een merk van Commaxx)*
- `asbak.glb` **Asbak van geel geglazuurd aardewerk**: zelf gemaakt (`tools/bouwstenen/draai.py`). *Eigen werk*
- `bel.glb` **Restaurantbelletje**: “Desk Bell” — clintonabbott.art, Sketchfab (uid cc21b304c4bb4750bdde7a8fb538b116). *CC BY 4.0* — <https://sketchfab.com/3d-models/cc21b304c4bb4750bdde7a8fb538b116>
- `bloempot.glb` **Leeg bloempotje van bruin plastic**: zelf gemaakt (`tools/bouwstenen/draai.py`). *Eigen werk*
- `cobra.glb` **Cobra**: “Dynamite stick” van bumstrum — Sketchfab, https://sketchfab.com/3d-models/e245f8dd8c3342b594ed12aded20052e (via Fatbike Sniper assets/wapens/cobra.glb; op ware grootte gezet met tools/cobra/bouw.sh: koker 10 cm, doorsnede 2 cm). *CC BY 4.0* — <https://sketchfab.com/3d-models/e245f8dd8c3342b594ed12aded20052e>
- `curver-handy-50l-open.glb` **Curver Handy+ opbergbox 50 l transparant**: zelf gemaakt (`tools/curver/curver-handy-50l.py`). *eigen werk*
- `curver-handy-50l.glb` **Curver Handy+ opbergbox 50 l transparant**: zelf gemaakt (`tools/curver/curver-handy-50l.py`). *eigen werk*
- `hark.glb` **Hark: 12 rood gelakte tanden**: zelf gemaakt (`tools/bouwstenen/gereedschap.py`); houtnerf van de steel uit ambientCG Wood049 (CC0), lichter gemaakt naar essenhout (tools/gereedschap/hout.py). *Eigen werk (houtnerf: ambientCG Wood049, CC0)*
- `kip-cashew.glb` **Bord kip met witte rijst , 24 cm**: “Singapore Chicken Rice” van VDOFX — Sketchfab (uid 17178469a639453491ad907195cd443d). *CC BY 4.0* — <https://sketchfab.com/3d-models/17178469a639453491ad907195cd443d>
- `koelvries-wormen.glb` **Bosch KGV33VWEA gevuld met 108 bekertjes Canadese dauwwormen**: zelf gemaakt (`tools/koelbox/bosch-kgv33vwea.py`). *eigen werk*
- `koelvries.glb` **Koel-vriescombinatie Bosch Serie 4 KGV33VWEA**: zelf gemaakt (`tools/koelbox/bosch-kgv33vwea.py`). *eigen werk*
- `leefnet-opgevouwen.glb` **Leefnet 3 m**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `leefnet.glb` **Leefnet 3 m**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `lepel.glb` **Grote opscheplepel, wit plastic**: “Wooden Ladle Spoon” van creativejenna — Sketchfab (uid d12eadb24d774c889fde840e5fca767d). *CC BY 4.0* — <https://sketchfab.com/3d-models/d12eadb24d774c889fde840e5fca767d>
- `madcat-boei.glb` **MADCAT Inflatable Tubeless meerval-boei**: zelf gemaakt (`tools/boei/boei.py`). *Eigen werk; merkopdruk MADCAT/DAM uit productfoto*
- `marlboro-pakje.glb` **Pakje Marlboro**: zelf gemaakt (`tools/bouwstenen/doos.py`). *Eigen werk (Marlboro is een merk van Philip Morris)*
- `marlboro-slof.glb` **Slof Marlboro**: zelf gemaakt (`tools/bouwstenen/doos.py`). *Eigen werk (Marlboro is een merk van Philip Morris)*
- `menukaart.glb` **Menukaart “Chez Jan et Nicole”**: zelf gemaakt (`tools/restaurant/menukaart.py`); papier ambientCG Paper002 (CC0), eik Poly Haven oak_veneer_01 (CC0). *Eigen werk; texturen CC0*
- `menukaart.tel.glb` **Menukaart “Chez Jan et Nicole”**: zelf gemaakt (`tools/restaurant/menukaart.py`). *Eigen werk; texturen CC0*
- `onthaakmat.glb` **Onthaakmat 2,60 x 1,25 m**: zelf gemaakt (`tools/mat/onthaakmat.py`); weefseltextuur uit ambientCG Fabric014. *eigen werk; textuur CC0 (ambientCG); geen merklogo's*
- `onthaaktang.glb` **Lange onthaaktang**: “Long Nose Pliers” — lemanitek, Sketchfab (uid ee043caa829e40fd9e17767d624b57db). *CC BY 4.0* — <https://sketchfab.com/3d-models/ee043caa829e40fd9e17767d624b57db>
- `poepzak.glb` **Nicoles poepzakje**: “plastic Bag” — saruedaacevedo, Sketchfab (uid b91fdb59320d48189c9d6047a1411836). *CC BY 4.0* — <https://sketchfab.com/3d-models/b91fdb59320d48189c9d6047a1411836>
- `riek.glb` **Riek of spitvork: 4 rood gelakte tanden**: zelf gemaakt (`tools/bouwstenen/gereedschap.py`); houtnerf van de steel uit ambientCG Wood049 (CC0), lichter gemaakt naar essenhout (tools/gereedschap/hout.py). *Eigen werk (houtnerf: ambientCG Wood049, CC0)*
- `samla-22l.glb` **IKEA SAMLA 22 l**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `samla-45l.glb` **IKEA SAMLA 45 l**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `schep.glb` **Schep**: zelf gemaakt (`tools/bouwstenen/gereedschap.py`); houtnerf van de steel uit ambientCG Wood049 (CC0), lichter gemaakt naar essenhout (tools/gereedschap/hout.py). *Eigen werk (houtnerf: ambientCG Wood049, CC0)*
- `schepnet.glb` **Heel oud schepnetje van Nicole: verbleekt net met gaten**: Het netje uit “Fishing Supplies Set” — FrodoUndead, Sketchfab (uid 8742c7af23584443a42c24e52d25b60c), los gehaald, op maat en oud gemaakt (tools/schepnet/schepnet.py, schepnet-textuur.py); roest Poly Haven rust_coarse_01 (CC0). *CC BY 4.0* — <https://sketchfab.com/3d-models/8742c7af23584443a42c24e52d25b60c>
- `schoffel.glb` **Schoffel**: zelf gemaakt (`tools/bouwstenen/gereedschap.py`); houtnerf van de steel uit ambientCG Wood049 (CC0), lichter gemaakt naar essenhout (tools/gereedschap/hout.py). *Eigen werk (houtnerf: ambientCG Wood049, CC0)*
- `schop.glb` **Schop of spade: plat blad 18 x 28 cm**: zelf gemaakt (`tools/bouwstenen/gereedschap.py`); houtnerf van de steel uit ambientCG Wood049 (CC0), lichter gemaakt naar essenhout (tools/gereedschap/hout.py). *Eigen werk (houtnerf: ambientCG Wood049, CC0)*
- `slabak.glb` **Grote kom salade , sla en kom apart**: “Bowl Of Salads” van antoineallardchoquette — Sketchfab (uid 1b69326303a247d1b87c49f54ab82653). *CC BY 4.0* — <https://sketchfab.com/3d-models/1b69326303a247d1b87c49f54ab82653>
- `strontschep.glb` **Nicoles strontschep**: “Dustpan” — KargaEntiti, Sketchfab (uid 1cb11820b7964b2186bb37b62ca7f9f9). *CC BY 4.0* — <https://sketchfab.com/3d-models/1cb11820b7964b2186bb37b62ca7f9f9>
- `tennisbal.glb` **Tennisbal , ⌀ 6,7 cm**: zelf gemaakt (`tools/bouwstenen/bal.py`). *Eigen werk*
- `vistas-carryall.glb` **Vistas: Trakker NXG Carryall 55L**: zelf gemaakt (`tools/tassen/vistas-carryall.py`). *eigen werk; textuur uit productfoto (Trakker/Angling Direct)*
- `vistas-eva.glb` **Waterdichte EVA-tas 50 x 30 x 30 cm**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `vistas-foudraal.glb` **Vistas: Trakker NXG 3 Rod Sleeve 12ft**: zelf gemaakt (`tools/tassen/vistas-foudraal.py`). *eigen werk; textuur uit productfoto (Trakker/Angling Direct)*
- `vistas-koeltas.glb` **Vistas: Trakker NXG Chilla Bag Standard**: zelf gemaakt (`tools/tassen/vistas-koeltas.py`). *eigen werk; textuur uit productfoto (Trakker/Angling Direct)*
- `vistas-rugzak.glb` **Vistas: Trakker NXG 45 Litre Rucksack**: zelf gemaakt (`tools/tassen/vistas-rugzak.py`). *eigen werk; textuur uit productfoto (Trakker/Angling Direct)*
- `vistas-schouder.glb` **Schoudertas voor kunstaas 38 x 26 x 22 cm**: zelf gemaakt (`tools/bouwstenen/bs.py`). *Eigen werk*
- `vistas-tackletas.glb` **Vistas: Trakker NXG Compact Tackle Bag**: zelf gemaakt (`tools/tassen/vistas-tackletas.py`). *eigen werk; textuur uit productfoto (Trakker/Angling Direct)*
- `voerschep.glb` **Ultimate Bait Scoop with Handle**: zelf gemaakt (`tools/voerschep/voerschep.py`). *Eigen werk (Ultimate-logo is merk van Ultimate)*

#### `assets/vis/` (7)

- `blackbass.glb` **Blackbass**: “Model 67A - Largemouth Bass” van DigitalLife3D — Sketchfab (scan van een echte vis, met zwembeweging; afbeeldingen 512 px). *CC BY-NC 4.0*
- `brasem.glb` **Brasem**: “Bream (Abramis Brama)” — Nullifiedit, Sketchfab. *CC BY 4.0*
- `karper.glb` **Karper**: “Carp Fish” — huykhoi2407, Sketchfab. *CC BY 4.0*
- `meerval.glb` **Meerval**: “Wels catfish” — faerbogdan99, Sketchfab. *CC BY 4.0*
- `snoekbaars.glb` **Snoekbaars**: “Zander (Sander lucioperca)” — Nullifiedit, Sketchfab. *CC BY 4.0*
- `voorn.glb` **Voorn**: “Common Roach” — robert.meier.art, Sketchfab. *CC BY 4.0*
- `zonnebaars.glb` **Zonnebaars**: “CC0 ブルーギル 🐟 Bluegill, Lepomis macrochirus” — ffishAsia-and-floraZia, Sketchfab (3D-scan, omgekleurd naar zonnebaars met tools/vis/). *CC0*

#### `assets/weide/` (6)

- `draad.glb` **Houten paal met prikkeldraad**: “Wire Fence” — Pixel-bit, Sketchfab (uid a9fd3ae41f744b9bb8becb64180a1231). *CC BY 4.0* — <https://sketchfab.com/3d-models/a9fd3ae41f744b9bb8becb64180a1231>
- `ezel.glb` **Ezel ; zonder zadel, met paardendeken**: “Realistic Animated Donkey 3D Model” — WildMesh_3D, Sketchfab (uid 2b4086035df94d9e88fd0f18d34b3872). *CC BY 4.0* — <https://sketchfab.com/3d-models/2b4086035df94d9e88fd0f18d34b3872>
- `hoorns.glb` **Ramshoorns**: “Ram Horns” — WolkaiserDrake, Sketchfab (uid bdc9c176ca7041788b0f814e55b98197). *CC BY 4.0* — <https://sketchfab.com/3d-models/bdc9c176ca7041788b0f814e55b98197>
- `kippenhok.glb` **Houten kippenhok op poten, met loopplank**: “Chicken Coop (Free)” — wolfgar74, Sketchfab (uid 360923e446994fe8a3db68e016cc57b1). *CC BY 4.0* — <https://sketchfab.com/3d-models/360923e446994fe8a3db68e016cc57b1>
- `schaap.glb` **Schaap met bewegingen: rust**: “Sheep” — kenchoo, Sketchfab (uid 08b05ae799d947f1a68c49b2d661eb53); lopen, draven, grazen en kop schudden overgezet van de ezel (“Realistic Animated Donkey 3D Model”, WildMesh_3D, CC BY) met tools/weide/ezel2schaap.py. *CC BY 4.0* — <https://sketchfab.com/3d-models/08b05ae799d947f1a68c49b2d661eb53>
- `schuurtje.glb` **Houten schuurtje van de ezel**: “Wooden Garden Shed” — Poligonik, Sketchfab (uid 9211065317ae4705b4b42bcb336585a4). *CC BY 4.0* — <https://sketchfab.com/3d-models/9211065317ae4705b4b42bcb336585a4>

#### `assets/zwembad/` (6)

- `fluitje.glb` **Badmeesterfluitje: rood plastic fluitje aan een oranje koordje**: “Metal Whistle” — Criistinaa, Sketchfab (uid 2260d671e4694af59b02827213bb0d94). *CC BY 4.0* — <https://sketchfab.com/3d-models/2260d671e4694af59b02827213bb0d94>
- `kabel.glb` **Drijvende kabel van de Dolphin S300i**: zelf gemaakt (`tools/zwembad/kabel.py`). *Eigen werk*
- `reddingsboei.glb` **Reddingsboei: oranje ringboei met vier witte banden**: zelf gemaakt (`tools/vakantieboot/vakantieboot.py`). *Eigen werk*
- `robot.glb` **Zwembadrobot Maytronics Dolphin S300i**: zelf gemaakt (`tools/zwembad/robot.py`). *Eigen werk; logo's Maytronics/Dolphin*
- `thermometer.glb` **Drijvende zwembadthermometer met een wit zeehondje**: Zeehondje: “Cute Baby Seal 3D Model” van ahmed.tandt — Sketchfab 2c00578bba9c46749f9c712f408c7700, opnieuw gekleurd als wit geglazuurd aardewerk. *CC BY 4.0 (zeehondje); drijver en staaf eigen werk* — <https://sketchfab.com/3d-models/2c00578bba9c46749f9c712f408c7700>
- `voeding.glb` **Voeding Maytronics PS IoT 120 W op de Dolphin-caddy**: zelf gemaakt (`tools/zwembad/voeding.py`). *Eigen werk; productfoto/logo Maytronics*

#### (los in assets/) (35)

- `asfalt.jpg` **Asfalt van de parkeerplaats en het weggetje**: “Asphalt 04” — Poly Haven, Sergej Majboroda en Jenelle van Heerden (512 px). *CC0*
- `baksteen-normaal.jpg` **Reliëf van de baksteen**: “Medieval Red Brick” — Poly Haven, Rob Tuytel (normal map). *CC0*
- `baksteen-normaal.ktx2` **Reliëf van de baksteen, KTX2 voor het spel**: “Medieval Red Brick” — Poly Haven, Rob Tuytel (normal map). *CC0*
- `baksteen.jpg` **Baksteen van de toren en de bijgebouwen**: “Medieval Red Brick” — Poly Haven, Rob Tuytel (bijgekleurd naar Bobs foto van de toren). *CC0*
- `baksteen.ktx2` **Baksteen van de toren en de bijgebouwen**: “Medieval Red Brick” — Poly Haven, Rob Tuytel (bijgekleurd naar Bobs foto van de toren). *CC0*
- `bodem.jpg` **Rivierbodem**: “river_small_rocks” — Poly Haven. *CC0*
- `bodem.ktx2` **Rivierbodem, KTX2 voor het spel**: “river_small_rocks” — Poly Haven. *CC0*
- `gedrag.json` **Gedrag per asset: per dier een bereik voor trek**: zelf gemaakt. *eigen werk*
- `gras.jpg` **Gras**: “sparse_grass” — Poly Haven. *CC0*
- `gras.ktx2` **Gras , KTX2 voor het spel**: “sparse_grass” — Poly Haven. *CC0*
- `grepen.json` **Grepen: hoe een personage elk voorwerp vasthoudt**: zelf gemaakt (`tools/greepbank/`). *eigen werk*
- `grind.jpg` **Grind**: “gravel_floor_02” — Poly Haven. *CC0*
- `grind.ktx2` **Grind , KTX2 voor het spel**: “gravel_floor_02” — Poly Haven. *CC0*
- `lucht.jpg` **Lucht**: “Kloofendal 48d Partly Cloudy (Pure Sky)” — Poly Haven. *CC0*
- `lucht.ktx2` **Lucht, KTX2 voor de telefoon**: “Kloofendal 48d Partly Cloudy (Pure Sky)” — Poly Haven. *CC0*
- `oever.jpg` **Modderige oever**: “brown_mud_rocks_01” — Poly Haven. *CC0*
- `oever.ktx2` **Modderige oever, KTX2 voor het spel**: “brown_mud_rocks_01” — Poly Haven. *CC0*
- `overkant.jpg` **Luchtfoto van de omgeving**: IGN BD ORTHO via de Géoplateforme (WMTS), tools/overkant/haal.py. *Licence Ouverte Etalab 2.0*
- `overkant.ktx2` **Luchtfoto van de omgeving , KTX2 voor het spel**: IGN BD ORTHO via de Géoplateforme (WMTS), tools/overkant/haal.py. *Licence Ouverte Etalab 2.0*
- `pleister-normaal.jpg` **Stucwerk**: “Beige Wall 002” — Poly Haven. *CC0*
- `pleister-normaal.ktx2` **Stucwerk , KTX2 voor het spel**: “Beige Wall 002” — Poly Haven. *CC0*
- `pleister.jpg` **Stucwerk van het witte huis**: “Beige Wall 002” — Poly Haven (iets lichter gemaakt, als 3 × 3 m-tegel). *CC0*
- `pleister.ktx2` **Stucwerk van het witte huis, KTX2 voor het spel**: “Beige Wall 002” — Poly Haven (iets lichter gemaakt, als 3 × 3 m-tegel). *CC0*
- `steigerhout-links.jpg` **Steigerhout links**: “Weathered Planks” — Poly Haven (Dario Barresi en Dimitrios Savva), 1k diffuse. *CC0*
- `steigerhout-links.ktx2` **Steigerhout links , KTX2 voor het spel**: “Weathered Planks” — Poly Haven (Dario Barresi en Dimitrios Savva). *CC0*
- `steigerhout-midden.jpg` **Steigerhout midden**: “Plank Flooring 03” — Poly Haven (Jenelle van Heerden en Matterfield), 1k diffuse. *CC0*
- `steigerhout-midden.ktx2` **Steigerhout midden , KTX2 voor het spel**: “Plank Flooring 03” — Poly Haven (Jenelle van Heerden en Matterfield). *CC0*
- `steigerhout-rechts.jpg` **Steigerhout rechts**: “Dark Wooden Planks” — Poly Haven (Amal Kumar), 1k diffuse. *CC0*
- `steigerhout-rechts.ktx2` **Steigerhout rechts , KTX2 voor het spel**: “Dark Wooden Planks” — Poly Haven (Amal Kumar). *CC0*
- `zwembad-rand.jpg` **Rand van het zwembad: grijs-beige korrelige steen**: “Granite002A” — ambientCG, bijgekleurd naar de rand op Bobs foto, met poriën en voegen (tools/zwembad/tegels.py). *CC0*
- `zwembad-rand.ktx2` **Rand van het zwembad: grijs-beige korrelige steen**: “Granite002A” — ambientCG, bijgekleurd naar de rand op Bobs foto, met poriën en voegen (tools/zwembad/tegels.py). *CC0*
- `zwembad-tegels-normaal.jpg` **Mozaïektegeltjes van het zwembad**: “Tiles132A” — ambientCG (normal map). *CC0*
- `zwembad-tegels-normaal.ktx2` **Mozaïektegeltjes van het zwembad**: “Tiles132A” — ambientCG (normal map). *CC0*
- `zwembad-tegels.jpg` **Mozaïektegeltjes van het zwembad**: “Tiles132A” — ambientCG, elk tegeltje opnieuw gekleurd met de tinten van Bobs foto (licht-, middel-, donkerblauw, grijsblauw, hier en daar lila of grijs) en lichte voegen (tools/zwembad/tegels.py). *CC0*
- `zwembad-tegels.ktx2` **Mozaïektegeltjes van het zwembad**: “Tiles132A” — ambientCG, elk tegeltje opnieuw gekleurd met de tinten van Bobs foto (licht-, middel-, donkerblauw, grijsblauw, hier en daar lila of grijs) en lichte voegen (tools/zwembad/tegels.py). *CC0*
<!-- bronnen:eind -->

---

## README bijhouden

Deze README hoort altijd te kloppen met het spel. Wie iets toevoegt of verandert (een missie of spelstand, een bestand in `src/` of
`tools/`, een asset, een knop of toets), werkt in dezelfde pull request de README bij en draait daarna:

```
node tools/readme.cjs           # zet de bronnenlijst opnieuw uit assets/bronnen.json en controleert de README
node tools/readme.cjs --check   # alleen controleren, niets schrijven (eindcode 1 als er iets mist)
```

De controle meldt elk bestand in `src/` en elke map en elk script in `tools/` dat nergens in de README staat, elk genoemd pad dat niet
(meer) bestaat, en een verouderde bronnenlijst.
