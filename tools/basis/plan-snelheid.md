# Plan: een snelle basis die meegroeit (telefoon én pc)

Opgesteld 1-12 voor Paul en Bob. Aanleiding: na PR #28 liep het spel online op Pauls iPhone 16 Pro Max vast zodra je ging rondrennen.
Doel: het spel blijft vlot op een iPhone 11/12 (het ijkpunt) en op een oude SE niet vastlopen, ook als er nog veel bij komt.
De pc houdt de volle kwaliteit (afspraak van Paul).

## 1. Wat er nu gebeurt (gemeten in telefoonstand, online versie van 30-11 13:14)

| Meting | Waarde | Wat een telefoon goed aankan |
|---|---|---|
| Tekenopdrachten bij de start (**let op: per 2 beelden gemeten**, per beeld ± de helft) | ± 5.300 | een paar honderd |
| Idem, midden van het terrein (mediaan van 36 plekken × 4 richtingen; per 2 beelden) | 6.900 (± 3.000 per beeld) | |
| Idem, zwaarste plekken (oost bij toren/zwembad/linker steiger, noord bij huis/oprit) | 8.000–9.300 | |
| Losse meshes in de wereld | 2.599 | |
| Waarvan met instancing (één opdracht voor veel exemplaren) | 71 | |
| Meshes die schaduw werpen | 2.292 | |
| Schaduwkaart van de zon | 2048 × 2048, zacht (PCFSoft), dekt 90 × 90 m, **elk beeld opnieuw** | |
| Textuurgeheugen (schatting, uitgepakt) | ± 410–420 MB | Bobs iPhone liep hierop vast |
| Rekentijd spelregels per beeld (zonder tekenen) | ± 1,0 ms | prima |

**Op één zware plek kijkend:** ± 300 meshes zijn echt in beeld, maar het spel tekent er ± 2.700. De vermenigvuldiging zit in:
1. **De schaduw van de zon:** elk beeld worden alle schaduwwerpers in een vierkant van 90 × 90 m opnieuw in de schaduwkaart getekend,
   ook alles wat stilstaat (huis, steigers, meubels, elk blikje).
2. **De spiegeling in het water:** de wereld wordt nog een keer getekend (op de telefoon om het andere beeld).
3. **Geen bundeling:** elk meubel, elk blikje, elke plank is een aparte opdracht.

De rekenregels (de code van de spelregels) zijn niet het probleem; het tekenen wel.

## 2. Het budget (de harde grens)

Per plek in telefoonstand, gemeten over een vast raster van plekken op het terrein, in vier kijkrichtingen:

| Grootheid | Budget telefoon | Budget pc |
|---|---|---|
| Tekenopdrachten per beeld (alles: scherm + schaduw + spiegeling) | **streef ≤ 300, hard ≤ 600** | ≤ 2.500 |
| Driehoeken per beeld | ≤ 1,5 miljoen | ≤ 8 miljoen |
| Textuurgeheugen | ≤ 150 MB | ≤ 600 MB |
| Download bij de start | ≤ 25 MB | — |
| Rekentijd spelregels per beeld | ≤ 2 ms | ≤ 2 ms |

Gaat één plek erover, dan zakt de test. Getallen worden bijgesteld na de eerste meting op een echte iPhone 11/12.

## 3. De stappen, in volgorde (elke stap apart, gemeten voor en na)

| # | Stap | Wat het doet | Verwachte winst (telefoon) | Raakt |
|---|---|---|---|---|
| 1 | **Budgettest** (`tools/budget.cjs`) | Rent het terrein af in telefoonstand (het script van 1-12 als basis), meet per plek, vergelijkt met het budget en met `main`. Draait mee in `node tools/test.cjs` en bij elke PR. | geen, maar bewaakt alles hierna | test |
| 2 | **Schaduw slim** | Schaduwkaart alleen bijwerken als iets beweegt of de zon draait (`shadowMap.autoUpdate = false` + `needsUpdate` bij beweging); kleine spullen (blikjes, pellets, flessen, potten, struikjes) werpen geen schaduw; schaduwkaart volgt de speler en dekt 40 × 40 m; op de telefoon 1024 en harde schaduw | tekenopdrachten ÷ 3 à 4 | `src/main.js` (zon), meubels/spullen |
| 3 | **Spiegeling goedkoop** | Het water spiegelt alleen grote dingen (huis, bomen, steigers, boten, lucht) op een eigen laag, in lage resolutie; op de telefoon om de drie beelden | ± 20–30 % minder | `src/water.js` |
| 4 | **Bundelen** | Bij het laden alles wat stilstaat met hetzelfde materiaal samenvoegen (huis, steigers, terras, meubels op hun plek, de spullen op de steigers); losse dingen die je kunt oppakken blijven los | 2.600 meshes → enkele honderden | `src/domein.js`, `src/meubels.js`, `src/spullen.js`, `src/main.js` |
| 5 | **Instancing voor herhalingen** | Struiken, kippen, blikjes, pellets, bellen, kringen: één opdracht per soort | flink op drukke plekken | `src/kippen.js`, planten, effecten |
| 6 | **Detail naar afstand en pas laden wat dichtbij is** | Elk model een lichte versie (en ver weg een plaatje); het interieur van de vakantieboot pas laden bij het instappen; dingen verder dan ± 60 m niet tekenen | minder driehoeken en geheugen | asset manager, laders |
| 7 | **KTX2-texturen** | Alle texturen in een gecomprimeerd formaat dat zo in het geheugen van de chip blijft (4–6× kleiner, blijft scherp); de pc kan dan weer de volle resolutie | geheugen 410 MB → ± 100 MB | alle assets, laders |
| 8 | **Asset manager bewaakt het** | Elke nieuwe asset: lichte versie, KTX2, juiste schaduwinstelling, plek in de bundeling, en door de budgettest (stap 2 van de straat) | houdt het vast | `tools/asset-manager/` |

Volgorde: 1 eerst (dan is alles daarna meetbaar), dan 2 en 3 (snel en groot effect, weinig risico), dan 4 en 5 (het meeste werk), dan 6, 7 en 8.

### Stap 1: de budgettest (gebouwd 1-12, lokaal)

`tools/budget.cjs` met de grenzen, de plekken en de basismeting in `tools/budget.json`.

| Aanroep | Wat |
|---|---|
| `node tools/budget.cjs` | telefoon- én pc-stand, alle plekken; leest de bestanden rechtstreeks (zoals `test.cjs`). Eindcode 0 = goed, 1 = zakt (per plek staat erbij wat), 2 = de test liep vast |
| `node tools/budget.cjs --url http://127.0.0.1:8080/` | tegen een draaiende server (of `SPEL_URL=...`); een eigen `?vlag` in het adres blijft staan |
| `node tools/budget.cjs --basis` | meet en schrijft deze meting als nieuwe basis in `budget.json` (na een PR die het lichter maakt, of als een hogere stand gemotiveerd is) |
| `--rapport <map>` | `rapport.md` (tabel plek × kijkrichting), `heatmap.html` (dezelfde tabel in kleur) en `meting.json` |
| `--stand telefoon` / `--plek "steiger links,oost"` | alleen één stand / een paar plekken, voor een snelle controle |
| `--vergelijk <map>/meting.json` | een eerdere meting opnieuw langs budget en basis leggen, zonder browser |
| `BUDGET=1 node tools/test.cjs` | de gewone test, daarna de budgettest; zakt die, dan eindigt de test met 1 |

Omgeving zoals `test.cjs` en de waakhond: `PW_CORE` (playwright-core), `CHROME`/`CHROMIUM`, `SPEL_URL`; Chrome draait op lage prioriteit via
`tools/greepbank/rustig.cjs` (`GREEPBANK_RUSTIG=0` zet dat uit). Werkt op Windows en Linux (`--no-sandbox`, `/root/tools/pw`, `/usr/bin/chromium`).

Wat hij doet: het spel in de vrije modus, telefoonstand (aanraakscherm, 430 × 932) en pc-stand (960 × 540); de speler op 16 vaste plekken
(13 punten in domein-assen met de zware plekken van rondren.cjs — oost bij toren/zwembad, noord bij huis/oprit, midden, west — de startplek, en het midden
van de drie steigers), vier kijkrichtingen. Per plek en richting: 2 beelden opwarmen, dan 12 beelden (pc 6) meten met `renderer.info` (`autoReset` uit,
dus schaduw en spiegeling tellen mee): **gemiddeld per beeld** (daarop het budget) en het zwaarste losse beeld (piek). Eenmalig: textuurgeheugen
(schatting), JS-heap, download, rekentijd per beeld zonder tekenen. Vergelijkt met het budget en met de basis: per plek en richting 3 % marge
plus een kleine vaste speling (10 opdrachten; 0,45 M driehoeken, want wat in het water beweegt laat de driehoeken per plek tot ± 0,4 M schommelen),
en opgeteld over alle plekken samen 3 % zonder speling (dat schommelt maar 0,2 %). Heap en rekentijd hebben een ruimere marge (zie `budget.json`).

Goed om te weten:
- **Snel doordat er niets ingekleurd wordt:** de WebGL-tekenaanroepen zelf zijn leeg gemaakt; three.js telt opdrachten en driehoeken vóór die
  aanroep, en alles daarvoor (wat in beeld is, schaduw, spiegeling) draait gewoon. Nagegaan 1-12 met `--echt-ook` (per plek eerst leeg, dan echt
  getekend, in dezelfde pagina): precies dezelfde getallen. Een ronde (beide standen) duurt zo ± 5 minuten op deze pc als hij rustig is
  (laden ± 30 s per stand, rondlopen ± 85 s telefoon); met veel andere agents erbij liep het op tot 10 à 30 minuten. Echt tekenen kost ± 4 s per beeld.
- **Per beeld, niet per twee beelden:** `rondren.cjs` telde per meting ± 2 beelden (daardoor 6.900); de budgettest telt per beeld.
- **Gemiddeld over 12 beelden:** de telefoon spiegelt om het andere beeld en (sinds stap 2) werkt de schaduwkaart niet in hetzelfde beeld bij;
  met maar 2 beelden hing de uitkomst af van in welk beeld je begon (tot 20 % verschil). 12 beelden dekken een ritme van 2, 3, 4 en 6.
- **Vaste toeval en geen steigertalk:** `Math.random` is vast (elke ronde dezelfde wereld) en er is geen verbinding met andere spelers; twee rondes
  op dezelfde code verschillen per plek op 2 % na in opdrachten.
- **Rekentijd:** onder de lage prioriteit (de helft van de kernen) en met andere agents op de pc meet hij 3 à 4 ms per beeld, waar `profiel.cjs`
  1,0 ms gaf. Dat getal is hier dus vooral ruis; het budget van 2 ms is pas zinnig op een rustige pc of op Bobs machine.

**Basis (1-12, 17:05, lokale versie met de lopende stappen 2, 3 en 7 erin)** — tekenopdrachten per beeld, gemiddeld:

| | mediaan | hoogste plek | zwaarste losse beeld | texturen | download | heap |
|---|---|---|---|---|---|---|
| telefoon | 1.064 | 2.743 (oost (36, 0), naar 90°) | 3.188 | ± 90–120 MB | 40,6 MB | 164 MB |
| pc | 2.840 | 6.075 (oost (36, 0), naar 90°) | 6.076 | ± 115 MB | 40,5 MB | 170 MB |

Uitkomst nu: **zakt op het budget** (telefoon: alle 64 plek-richtingen boven 600 opdrachten en boven 1,5 M driehoeken, download 40,6 > 25 MB;
pc: de meeste plekken boven 2.500 opdrachten of 8 M driehoeken), en **slaagt tegen de basis** (een tweede ronde zonder `--basis`: niets meer dan
de marge slechter). Rapport met tabel en heatmap: draai met `--rapport <map>`.

### Stap 7: KTX2-texturen (gebouwd 1-12, lokaal)

**Wat er is gedaan**
- **Alle texturen in de .glb's zijn KTX2 (Basis Universal, ETC1S)**, behalve `dieren/kip.glb` (`src/kippen.js` kleurt de veren op een canvas; dat kan niet
  met een gecomprimeerde textuur). Kleur in sRGB, normal maps en ruwheid lineair, altijd met mipmaps; maten die geen macht van twee zijn, naar de
  dichtstbijzijnde macht van twee; alfa alleen als het materiaal doorzichtig is én de textuur echt doorzichtige pixels heeft. Op de iPhone wordt
  ETC1S omgezet naar ETC1/ETC2 (0,5 B per pixel, met alfa 1 B), op de pc naar BC7/DXT. Ongecomprimeerd was dat 4 B per pixel (+ mipmaps).
- **Ook de losse texturen** die de code zelf laadt: `overkant` (`src/verte.js`), `gras`/`bodem`/`oever` (`src/grond.js`), `grind` (`src/main.js`) als
  `.ktx2` naast de `.jpg`; de lucht (`lucht.ktx2`, zelfde maat 3072 × 1536, één niveau: met mipmaps maakt three r187 er een zwarte achtergrondkubus van) **alleen op de telefoon** (pc houdt de jpg).
  Ook `pleister`/`baksteen` en hun normal maps (`src/domein.js`, `laadT`; telefoon én pc) — 1-12, avond.
- **Waarom ETC1S ook voor normal maps (en niet UASTC):** UASTC is scherper, maar maakt de bestanden 5–10× groter dan de WebP's (een normal map van
  1024 px: 40–70 kB → 530–630 kB, ook met RDO en zstd). ETC1S: 100–125 kB. Kleur onder 30 dB PSNR wordt nog eens met qlevel 255 gemaakt.
- **Laden:** `lib/three-addons.js` is opnieuw gebouwd uit three@0.187.0 (`tools/ktx2/bouw-addons.mjs`) en bevat nu `KTX2Loader` en één gedeelde
  KTX2Loader voor **elke** GLTFLoader op elke pagina (spel, testbank, greepbank, model.html, ref/), zonder dat een pagina iets hoeft te doen.
  Losse KTX2: `ktx2Loader().loadAsync(...)` uit dezelfde bundel. Transcoder: `lib/basis/` (uit three@0.187.0).
- **Download gelijk gehouden:** ETC1S is per textuur vaak groter dan de (zwaar gecomprimeerde) WebP's (mensen: + 0,2 MB per persoon). Dat is goed
  gemaakt met **verliesloze meshopt** op 8 .glb's met ruwe geometrie (bomen, kip, vissen; `tools/ktx2/meshopt.mjs` controleert dat alle punten,
  normalen, uv's, gewichten en animaties bit voor bit gelijk blijven): − 1,8 MB.

**Gemeten** (`tools/ktx2/geheugen.cjs`, telt elke textuur die echt naar de videokaart gaat, telefoonstand met iPhone-formaten):

| | voor | na |
|---|---|---|
| Textuurgeheugen telefoon (alles, ook schaduwkaart, spiegeling, lucht) | 513 MB | 184 MB |
| waarvan de texturen die nu KTX2 zijn | ± 375 MB | 45 MB |
| Assets die bij de start laden (.glb, .jpg/.ktx2) | 32,5 MB | 32,3 MB |
| Extra code (transcoder + grotere bundel) | — | + 0,63 MB (gezipt ± 0,29 MB) |

De oude schatting in `zwaar.cjs`/`budget.cjs` (b × h × 4 × 1,33) ziet het verschil niet: een gecomprimeerde textuur heeft wel een maat, maar
geen 4 B per pixel. Tel daar voortaan de bytes van `texture.mipmaps` (of meet zoals `geheugen.cjs`).

**Vervolg (1-12, avond, na de pc-crash van 30-11 18:11):**
- **Alles heel:** alle 125 .glb's in `assets/` opnieuw ingelezen (geometrie uitgepakt) en alle 369 KTX2-texturen (in de .glb's en los) door `ktx validate`:
  niets kapot. 103 .glb's omgezet zoals het omzetscript meldde (+ `dieren/kip.glb` bewust overgeslagen).
- **De lucht was de grootste vreter, niet 19 MB maar 72 MB:** three r187 maakt van een equirect-achtergrond een kubus met `image.height` = 1536 px per
  zijde (RGBA8, met mipmaps). Telefoon nu: een eigen kubus van 768 px (`WebGLCubeRenderTarget(768).fromEquirectangularTexture`; 768 px per 90° heeft
  net zoveel pixels per graad als de foto) = 18 MB, en de omgevingsbelichting uit een kubus van 256 px (`pm.fromCubemap`) = 4 in plaats van 16 MB.
  De KTX2-foto wordt daarna vrijgegeven. Pc ongewijzigd (`src/main.js`, lucht).
- **Kippen** (telefoon): de 10 gekleurde verentexturen op 256 px (`src/kippen.js`, `verenMat`): 13 → 3,5 MB.
- **Terugzetten om te vergelijken:** `?ktx2oud` in het adres zet de lucht (jpg + three's eigen kubus/PMREM), pleister/baksteen (jpg) en de kippen (512 px) terug.
  De .glb's zelf kunnen niet via het adres terug; de originelen staan in de kladmap van 30-11 (`…/29bd7a28-…/scratchpad/ktx2/origineel/assets`).

| Textuurgeheugen (SwiftShader, haak van `geheugen.cjs`) | vóór stap 7 | na de .glb's (30-11) | nu |
|---|---|---|---|
| telefoon (iPhone-formaten) | 466 MB | 188 MB | **100 MB** |
| pc | — | 253 MB | 241 MB |
| download bij de start | 36,1 MB | 36,8 MB | 36,5 MB |

Wat er nu nog in de 100 MB zit: lucht-kubus 18 MB, KTX2-texturen ± 45 MB, spiegeling (2 × 5,3 MB RGBA8), beeldbuffer half-float 4 MB,
schaduwkaart 4 MB, PMREM 4 MB, getekende texturen van het huis (canvassen, ± 6 MB). Verder omlaag kan nog: de lucht als vooraf gemaakte
gecomprimeerde kubus (KTX2 met 6 vlakken, ± 2 MB in plaats van 18; let op de oriëntatie van de vlakken) en de getekende huis-texturen als KTX2.
Let op: de GPU-stand van de budgettest (`SPEL_GPU=1`, NVIDIA) pakt KTX2 uit als BC7/DXT en meet dus geen telefoongeheugen; meet dat met SwiftShader.

**Nog te meten (vannacht, Paul: apart):** budgettest voor/na (`node tools/budget.cjs`, beide standen), `rondren.cjs` kort, `node tools/test.cjs` en
`node tools/assets.cjs`, de waakhond, en de telefoonstand op een echte iPhone (laadt het, sluit Safari de pagina niet meer).

**Een nieuw asset omzetten (voor de asset manager, stap 8)**
1. Eén keer: KTX-Software 4.4 (`ktx.exe`, pad in `KTX` of in de kladmap) en gltf-transform + sharp (`GLTF_TRANSFORM`).
2. `node tools/ktx2/omzetten.mjs assets/<map>/<naam>.glb --bewaar <kladmap>/origineel --proef` — zet de texturen om, bewaart het origineel,
   en drukt per textuur maat, soort, kB voor/na en PSNR af. Al KTX2? Dan slaat hij het over. Een losse foto die de code zelf laadt:
   `node tools/ktx2/omzetten.mjs assets/<naam>.jpg` (maakt `<naam>.ktx2` ernaast, al omgekeerd; laad hem met `ktx2Loader()`).
3. Heeft het model ruwe geometrie (geen `EXT_meshopt_compression`)? `node tools/ktx2/meshopt.mjs assets/...glb` (verliesloos, gecontroleerd).
4. Kijk ernaar: `node tools/ktx2/vergelijk.cjs <origineel.glb> <nieuw.glb> uit.png --iphone [--mat <materiaal>] [--zoom 0.3]` (links oud, rechts nieuw).
5. Leest de code de textuur zelf uit of tekent hij hem op een canvas? Dan niet omzetten: zet hem in `OVERSLAAN` in `omzetten.mjs`.

## 4. Hoe we het uitvoeren

- **Per stap een eigen PR,** met de budgetmeting voor en na in de beschrijving. Geen PR die ergens zwaarder maakt (regel van Paul, 1-12).
- **Bob beslist mee:** het raakt de kern van zijn spel (laden, tekenen, bomen, water). Hij kiest de volgorde en wie wat doet.
- **Pc blijft vol:** de lichte instellingen gelden alleen in de telefoonstand (`telefoon` in `src/main.js`); stap 7 maakt dat de pc juist scherper kan dan nu.
- **Een echte iPhone-meting** na stap 2 en na stap 4: frames per seconde en of Safari de pagina sluit (Paul en Bob op hun eigen telefoon, via de online versie).

## 5. Wanneer is het klaar

- De budgettest is groen op alle plekken, in telefoonstand.
- Rondrennen over het hele terrein is vloeiend op Pauls iPhone 16 Pro Max en op een iPhone 11/12; een oude SE loopt niet vast.
- Een nieuwe asset kan er pas in als hij door de budgettest komt.

## 6. Wat anderen doen (onderzoek op internet, 1-12)

- **Hoeveel tekenopdrachten kan een telefoon aan?** Er is geen officieel getal; de vuistregels lopen uiteen: PlayCanvas noemt 100–200 voor eenvoudige telefoons,
  anderen houden "onder de 500, liefst onder de 100" aan. Een team zag hun three.js-app op mobiel van 10 naar ± 30 beelden per seconde gaan door
  van 387 naar 42 tekenopdrachten te gaan (89 % minder). Ons budget van 600 is daarom ruim; streef naar ± 200–300 en stel bij na een meting op een echte iPhone.
  ([PlayCanvas-richtlijnen](https://developer.playcanvas.com/user-manual/optimization/guidelines/), [three.js op mobiel](https://javascript.plainenglish.io/how-we-optimized-our-three-js-application-to-run-on-mobile-devices-4a3bc9e572f4), [three.js-forum](https://discourse.threejs.org/t/problems-with-performance-on-mobile-devices/23734))
- **Schaduw één keer tekenen voor wat stilstaat:** het gangbare patroon is `renderer.shadowMap.autoUpdate = false` en `needsUpdate = true` alleen als er iets verandert;
  elk beeld `needsUpdate` zetten kost juist veel (een gebruiker zakte van 60 naar 20 beelden per seconde). Let op: vanaf three.js r164 wordt gemeld dat het
  bewaren van de schaduwkaart anders werkt; wij zitten op r187, dus eerst testen. Alternatief: vaste schaduwen inbakken in de texturen.
  ([forum: autoUpdate](https://discourse.threejs.org/t/renderer-shadowmap-autoupdate-false/50401), [één keer renderen](https://discourse.threejs.org/t/how-to-render-shadow-map-one-time/7176), [r164-opmerking](https://discourse.threejs.org/t/when-three-js-version-bigger-than-164-the-shadowmap-cant-be-cache-this-leads-to-a-decrease-in-rendering-performance/67687))
- **Welke bundeling waarvoor:** `InstancedMesh` voor veel exemplaren van één model (struiken, kippen, blikjes); `BatchedMesh` voor veel verschillende modellen met
  hetzelfde materiaal die je nog los wilt kunnen verbergen of verplaatsen; samenvoegen (`mergeGeometries`) voor wat echt stilstaat en nooit los hoeft.
  Bij samenvoegen kunnen kleuren en doorzichtigheid veranderen: per materiaal controleren.
  ([InstancedMesh of BatchedMesh](https://discourse.threejs.org/t/how-to-choose-between-instancedmesh-and-batchedmesh/81221), [samenvoegen per materiaal](https://discourse.threejs.org/t/how-to-batch-different-meshes-with-same-materials-into-one-draw-call/17035))
- **Geheugen op de iPhone:** Safari begrenst het geheugen per pagina (geen vast gepubliceerd getal); pagina's met veel texturen worden door iOS afgeschoten en
  herladen in een lus. Gecomprimeerde texturen (KTX2/Basis) blijven gecomprimeerd in het geheugen en zijn de gebruikelijke oplossing.
  ([WebKit-bug 300782](https://bugs.webkit.org/show_bug.cgi?id=300782), [three.js-forum iOS](https://discourse.threejs.org/t/textures-in-gltf-sometimes-display-black-but-only-on-ios/30520))
- **KTX2 in de praktijk:** `gltf-transform etc1s` (kleur) en `uastc` (normal maps, hogere kwaliteit) op de .glb's; in het spel `KTX2Loader` met
  `setTranscoderPath` naar de basis-bestanden van dezelfde three.js-versie, `detectSupport(renderer)` en `gltfLoader.setKTX2Loader(...)`.
  Kleuren kunnen donkerder lijken (kleurruimte) en kleine texturen moeten soms naar machten van twee: per asset nalopen.
  ([KTX2Loader](https://threejs.org/docs/pages/KTX2Loader.html), [KTX2 maken](https://discourse.threejs.org/t/how-to-create-ktx2-correctly/40963), [voorbeeld](https://github.com/klich3/threejs-gltf-with-compressions-sample))
- **Spiegeling:** de spiegeltextuur kleiner maken bespaart niet altijd beelden per seconde (één gebruiker zag geen winst); wat wél telt is wát er gespiegeld wordt
  (minder objecten, eigen laag) en hoe vaak. Dus eerst de inhoud beperken, dan pas de resolutie. ([forum: Water-resolutie](https://discourse.threejs.org/t/set-pixel-ratio-on-render-target-of-water-example-to-improve-performance/67150), [three.js-issue](https://www.github.com/mrdoob/three.js/issues/8248))
- **Budget in de test:** tel met `renderer.info.render.calls` (met `autoReset = false` als er per beeld meer render-aanroepen zijn, zoals bij spiegeling),
  na een opwarmtijd, en laat de test zakken boven het budget of boven de vorige meting. Een PR die erover gaat, lost het op of motiveert een hoger budget.
  ([renderer.info](https://discourse.threejs.org/t/renderer-info-render-frame/42099/4), [budgetten in CI](https://tombee.github.io/vibesmith-docs/reference/performance-budgets/))

Wat dit aan het plan verandert: het budget voor de telefoon gaat omlaag naar **± 300 tekenopdrachten** (600 als harde bovengrens); stap 2 (schaduw) eerst
testen op r187; bij stap 4 per materiaal kiezen tussen samenvoegen, BatchedMesh en InstancedMesh; stap 7 met ETC1S voor kleur en UASTC voor normal maps.

## 7. Nog te meten (open)

- ~~Of PR #28 het zwaarder maakte~~ **gemeten 1-12:** zelfde rondren-meting (36 plekken × 4 richtingen, telefoonstand) op `main` van vóór #28:
  mediaan 6.572 tekenopdrachten (na #28: 6.888, **+5 %**), zwaarste plek 8.906 (na: 9.269, +4 %). (Deze getallen zijn per 2 beelden; de verhouding +5 % klopt wel.) De zwaarte zat er dus al in; #28 voegde ± 5 % toe
  (o.a. kuipstoelen, stalen bootje, pad, langere tafel, extra schaduwwerpers). Neem die 5 % mee terug in stap 2 en 4.
- Hoeveel van de 2.292 schaduwwerpers echt nodig zijn.
- De echte frames per seconde op een iPhone 11/12 (de pc kan dat niet nabootsen).

## 8. Ronde 13-12: het plan doorgevoerd (Bob: "voer snelheidsplan door", later "voer door dus")

Wat er al stond (2-12): schaduw slim (stap 2), spiegeling op een eigen laag (stap 3), bundelen per vak (stap 4), instancing (stap 5),
afstand (stap 6) en KTX2 voor de meeste modellen (stap 7). Deze ronde bouwt daarop voort; elke stap is een eigen commit en heeft een eigen
uitknop in het adres.

**Eerst de budgettest zelf gerepareerd:** sinds de tests zonder beeld (4-12) tekende het spel in de budgettest niets (overal 0 opdrachten), en
sinds het zwembad op (12, 10) ligt ging het spel daar zwemmen, waarna de camera de speler niet meer volgde (alle plekken daarna dezelfde getallen).
Nu: de budgettest tekent (leeg) ook zonder beeld, de plek schuift uit het bad, hij wacht tot de bundel klaar is (ook de stijve dingen) en hij
zakt met een duidelijke melding als de meting zelf niet klopt (overal 0, of drie plekken op rij precies gelijk).

| Stap | Wat | Uitknop |
|---|---|---|
| bundelen | kopieën van hetzelfde materiaal tellen als één (de duiventilkeuken: 40 onderdelen, 40 kopieën); de zwembadrobot als één stijf ding met de bewegende delen apart; stijve dingen blijven gebundeld als ze even verborgen zijn | `?matoud` |
| schaduw | per vak één extra mesh met alle schaduwwerpers, alleen voor de schaduwkaart (eigen laag 5 die alleen de schaduwcamera's zien); ook losse muren en vloeren die alleen in hun vak staan. Zelfde driehoeken, dus dezelfde schaduw | `?schaduwapartoud` |
| buiten beeld | hengels, molens, mensen en kippen stonden op "altijd tekenen" (`frustumCulled = false`), ook achter je en in de schaduwkaart; nu met een ruime bol | — |
| binnen (telefoon) | kleine spullen in een kamer of de toren (`dom.binnen`) alleen tekenen als de camera binnen 16 m is; ze worden alleen tijdens het tekenen even verborgen, het spel merkt er niets van | `?binnenoud` |
| afstand (telefoon) | potplanten verder dan 8 m als lichte versie (15 % driehoeken, `tools/lod/maak.sh`, `*.ver.glb`) | `?lodoud` |
| KTX2 | de laatste 36 modellen met WebP (keuken, kamers, kerst, zitmaaier, Nicole, onthaakmat); maten naar boven op een macht van twee (nooit kleiner); de groei van de download grotendeels goedgemaakt met verliesloze meshopt op 8 modellen | — |

**Gemeten** (`node tools/budget.cjs`, per beeld, 16 plekken × 4 richtingen; "voor" = main van 13-12 met de gerepareerde budgettest):

| telefoon | voor | bundelen | + buiten beeld, schaduw | + binnen, afstand, KTX2 (nu) |
|---|---|---|---|---|
| tekenopdrachten mediaan | 613 | 600 | 381 | **366** |
| hoogste plek | 1.374 (steiger links, 0°) | 1.171 | 929 | **947** (noord oprit, 180°) |
| zwaarste losse beeld | 1.459 | 1.242 | 975 | **1.019** |
| driehoeken mediaan / hoogste | 2,54 M / 3,95 M | 2,55 M / 3,96 M | 2,26 M / 3,92 M | **2,21 M / 3,74 M** |
| textuurgeheugen echt (`tools/ktx2/geheugen.cjs --iphone`) | 194,6 MB | | | **107,2 MB** |
| download (budgettest) | 62,1 MB | 62,4 MB | 62,4 MB | 63,6 MB |
| JS-heap | 331 MB | 337 MB | 345 MB | 402 MB (KTX2 houdt zijn mipmaps in het geheugen; de GPU-kant werd 88 MB lichter) |

| pc | voor | nu |
|---|---|---|
| tekenopdrachten mediaan / hoogste | 2.150 / 4.748 | **1.510 / 4.011** |
| driehoeken mediaan / hoogste | 9,9 M / 16,7 M | 9,5 M / 16,7 M |

Waar de opdrachten nu nog zitten (`node tools/tekenpas.cjs`, telefoon): de samengevoegde vakken (één per materiaal per vak, 60–140 per beeld
waar je over het terrein kijkt), de bomen en planten met instancing (± 65), mensen met botten (10–24 per persoon: elk kledingstuk een eigen
materiaal), de bellyboats en wat doorzichtig is (glas, flessen, de oven). Schaduwkaart: van ± 280–340 naar ± 150–210 per beeld.

**Beelden** (voor/na naast elkaar met het verschil, telefoonformaat, dag en nacht): `tools/snelbeeld.cjs` en `tools/snelverschil.cjs`.
Op normale afstand geen verschil te zien; alleen kippen, honden en mensen staan op een andere plek (die lopen rond).

**Nog niet gehaald:** het budget van 300 (hard 600) opdrachten haalt nog niet elke plek (de blik over het hele terrein vanaf noord en oost:
800–950), de driehoeken zitten nog boven 1,5 M (de bomen ± 1 M, het terrein 260.000 in één stuk), de download (63,6 MB) blijft ver boven 25 MB
(alles laadt nog bij de start). Volgende stappen: het terrein in tegels (wegsnijden), texturen in een atlas zodat vakken minder materialen
hebben, de rest van de inrichting pas laden als je binnenkomt, en een echte meting op Bobs iPhone.

## 9. Ronde 2 (13-12, Bob: het hele plan door)

| Stap | Wat | Uitknop |
|---|---|---|
| bomen | alleen de bomen in beeld (35° marge, alles binnen 15 m) naar het beeld; een boom achter je alleen naar de schaduwkaart (laag 5) als zijn schaduw in beeld kan vallen; de plaatjes ver weg ook alleen in beeld | `?bomenoud` |
| grond | 6 × 6 tegels van 180 m (gedeelde punten, dus dezelfde naden): wat buiten beeld ligt valt weg | `?grondoud` |
| afstand (telefoon) | de Vito verder dan 20 m, de zitmaaier verder dan 12 m, potplanten verder dan 8 m als lichte versie zonder eigen texturen (`tools/lod/maak.mjs`, `src/lod.js`: materialen van het volle model, wisselen alleen tijdens het tekenen) | `?lodoud` |
| later laden | de inrichting van de duiventil en de keuken en de kerstspullen pas na het startscherm, één tegelijk; niet meer vooraf opgehaald (`data/opstart.json`); daarna alsnog hard en gebundeld. Testen laden alles vooraf, tenzij `?later` (`tools/later.cjs`) | `?nulater` |
| bronnen | vijf modellen met botsing "geen" kregen hun reden: `node tools/assets.cjs` zonder fouten | — |

**Gemeten** (`node tools/budget.cjs`, per beeld):

| telefoon | na ronde 1 | na ronde 2 |
|---|---|---|
| driehoeken mediaan / hoogste | 2,21 M / 3,74 M | **1,39 M / 2,37 M** |
| tekenopdrachten mediaan / hoogste plek / zwaarste beeld | 366 / 947 / 1.019 | 387 / 932 / 961 |
| plek-richtingen boven 600 / boven 300 (van 64) | 15 / 40 | 17 / 45 |
| download vóór het startscherm (testtelling, `tools/later.cjs`) | 58,2 MB | 50,1 MB |

| pc | na ronde 1 | na ronde 2 |
|---|---|---|
| driehoeken mediaan / hoogste | 9,5 M / 16,7 M | **7,1 M / 12,3 M** |
| tekenopdrachten mediaan / hoogste | 1.510 / 4.011 | 1.537 / 4.063 |

De grondtegels kosten ± 8 opdrachten per beeld (gemeten met `?grondoud`), de bomen niets extra (`?bomenoud`).

**Geprobeerd en niet gedaan:**
- *Grote vakken (48 m) voor ver weg* (alle kleine vakken van één materiaal samen): won 1 opdracht op de zwaarste plek, omdat bijna elk materiaal maar
  in één klein vak per groot vak voorkomt. Teruggedraaid (kostte alleen geheugen). Minder opdrachten vraagt minder materialen: een textuuratlas per
  soort (hout, steen, metaal), met de modellen zelf; dat is werk per model en is niet gedaan.
- *De molens als één stijf ding:* gaf meer opdrachten (de draaiende delen gingen telkens weer uit de bundel). Teruggedraaid.
- *Elk model maar één keer downloaden:* in de test kwamen sommige modellen twee keer binnen, maar een echte browser haalt die uit zijn cache. Niet gedaan.
- *Download ≤ 25 MB bij de start:* niet gehaald (50 MB). Wat overblijft is wat je bij de start ziet: mensen en hun bewegingen (± 6 MB), bomen (± 4 MB),
  vissen, boten, auto's, dieren. Verder omlaag kan alleen als het startscherm al verschijnt vóór die geladen zijn (een eenvoudiger startbeeld), of
  met lichtere mensen en bomen; dat verandert wat je ziet en is een keuze voor Bob.

