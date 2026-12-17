# Werkwijze voor dit spel (geldt voor iedereen die eraan werkt, ook Claude)

Altijd uitgaan van de beste oplossing:

1. **Beste bron eerst.** Zoek per onderdeel eerst het beste echte, vrij bruikbare materiaal: modellen (Sketchfab CC0/CC-BY, Poly Haven, Kenney, Quaternius), texturen (Poly Haven, ambientCG), open data (IGN-luchtfoto's en hoogtemodel), geluid (Freesound, Sonniss GDC-bundel, Pixabay, Kenney). Zelf bouwen pas als laatste — dan naar de foto's, met echte texturen, nooit blokjes. Vermeld bronnen en licenties in de README.
2. **Mensen zijn cartoonpersonages** in één vaste getekende stijl, herkenbaar aan haar, baard, bril, pet, postuur en kleding (korte broek, T-shirt, sneakers). Geen foto's op 3D-hoofden plakken.
3. **Alleen echte geluiden.** Geen zelf gegenereerde piepjes of ruis. Achtergrondgeluid hoort erbij.
4. **Zelf de kwaliteit controleren.** Leg elk resultaat naast de referentiefoto's, bekijk het van dichtbij en op telefoonformaat, en keur zelf af wat niet klopt. Testen betekent: het werkt (`node tools/test.cjs`) én het ziet er goed uit (`tools/kijk.cjs`, `tools/portret.cjs`, `tools/telefoon.cjs`).
5. **Bij twijfel de mooiste, meest uitgebreide optie.**
6. **Altijd werken vanuit de assets-pagina.** Elk model, elke textuur en elk geluid komt eerst in `assets/bronnen.json` (naam, bron, maker, licentie) en wordt dan met `node tools/assets.cjs` in de catalogus gezet (`assets.html`: voorbeeld, grootte, driehoeken, texturen, bron, licentie, nieuw). Pas daarna gebruiken in het spel. Kijk eerst in de catalogus of iets er al is.
7. Foto's en verhalen van de Cocks zijn context om beelden te verbeteren; nieuwe missies of onderdelen alleen bouwen als dat gevraagd wordt.

Zie ook `PLAN.md` (wat het spel moet worden) en `CONTRIBUTING.md` (eigen tak + pull request).

## Samenwerking

Afspraken tussen Bob, Paul en hun Claudes:

- **Lange klussen op de achtergrond.** Bouwen, reviews, merges en andere klussen van meer dan een paar minuten start je altijd als achtergrondtaak, zodat het hoofdgesprek vrij blijft voor Bob.
- **Eén tegelijk aan main of de catalogus.** Er loopt hooguit één achtergrondtaak tegelijk die `main` of de catalogus (`assets/bronnen.json`, `assets/catalogus.json`, `assets.html`) aanraakt.
- **Vragen dezelfde dag beantwoorden.** Vragen van Paul of zijn Claude in issues en PR's beantwoord je dezelfde dag.
- **Ook Bobs Claude werkt via PR's (Bob, 30-11).** Elke klus op een eigen tak (`bob/<onderwerp>`), daarna een PR met in gewone taal wat er verandert en wat de test zei. Na een groene test merget Bobs Claude zelf (Bob koos dat); niets meer rechtstreeks op `main`, behalve de catalogus en de versie direct na een merge.
- **Mergen zonder te wachten.** Sinds 29-11 wacht Claude niet meer op een "ok" van Bob: wat getest is (samengaan met main, `node tools/test.cjs` bij code, `node tools/assets.cjs` zonder assets zonder bron), gaat direct naar `main`. Na elke merge draai je `node tools/assets.cjs` en commit je de catalogus. Bob krijgt achteraf een kort bericht.

## Versie en wijzigingen (vaste werkwijze §6)

- **Versienummer:** datum en tijd van de update plus een kenmerk (`window.VERSIE`), gezet door `node tools/versie.mjs` (ook de pre-commit hook) in `index.html` en `versie.json`. Peppie gebruikt geen semver: zo afgesproken. Rechtsonder op het startscherm staat "versie 6-12, 22:07"; tikken opent "Wat is er nieuw".
- **Bij elke live-zetting met iets nieuws voor de spelers:** zet bovenaan `src/wijzigingen.js` een nieuw blok `{ wanneer: "<dag-maand>", titel: "<paar woorden>", punten: ["korte zin", …] }`. Nederlands op B1, korte zinnen, geen bestandsnamen of vaktaal. De nieuwste staat altijd bovenaan. `tools/versie.mjs` meldt het als het bovenste blok niet van vandaag is. Een kleine reparatie zonder nieuws: geen blok nodig.
- **Wat de speler ziet** (`src/bijwerken.js`): na een update verschijnt "Wat is er nieuw" één keer vanzelf op het startscherm (zodra het bovenste blok anders is dan wat hij al zag), met "Niet meer tonen". Staat er online een andere `versie.json` (kijken bij openen, bij terugkomen in de app en elk halfuur), dan een oranje bolletje op de menuknop, bovenaan het startscherm "Nieuwe versie · bijwerken" en een eerste tegel in het controllermenu. Niet terwijl de chat open is. Nooit vanzelf herladen: pas na een tik wordt de wachtende service worker actief (`nuBijwerken` → `skipWaiting` in `sw.js`) en laadt de pagina opnieuw. localStorage blijft staan.
- **Testen:** `node tools/update.cjs` (regressietest, echte server met service worker); `BEELD=1 node tools/update.cjs` maakt schermafbeeldingen (iPhone liggend en staand, donker en licht) in `/tmp/lot/update`.

## Snelheid (telefoon eerst, pc vol)

- **Meten:** `node tools/budget.cjs` (budget in `tools/budget.json`, `--rapport <map>`, `--basis` na een PR die het lichter maakt); waar de opdrachten
  heen gaan: `node tools/tekenpas.cjs`; echt textuurgeheugen: `node tools/ktx2/geheugen.cjs <url> --iphone`. Plan en metingen: `tools/basis/plan-snelheid.md`.
- **Voor/na-beelden** (telefoonformaat, dag en nacht): `ZONDERBEELD=0 node tools/snelbeeld.cjs <uit> [--map <andere map>] [--plek ...]`, daarna
  `node tools/snelverschil.cjs <voor> <na> <uit>`. Langzaam (SwiftShader): ± 15 min per beeld.
- **Nieuw model:** KTX2 met `tools/ktx2/omzetten.mjs`, ruwe geometrie met `tools/ktx2/meshopt.mjs`, zwaar model een lichte versie voor op afstand met
  `node tools/lod/maak.mjs <glb> [ratio]` (`<naam>.ver.glb` zonder texturen; aanmelden met `lichteVersie` uit `src/lod.js`, alleen telefoon).
- **Later laden:** wat niet bij de start nodig is, met `later(naam, async () => ...)` in `src/main.js` (na het startscherm); haal het dan ook uit `data/opstart.json`. Testen laden alles vooraf, `node tools/later.cjs` test de echte volgorde. Uitknoppen in het adres om te vergelijken: `?bundeloud ?instoud ?lodoud ?matoud ?schaduwapartoud ?binnenoud ?schaduwoud ?bomenoud ?grondoud ?nulater`.
- **Haperingen meten:** `ZONDERBEELD=0 node tools/haperen.cjs [--map <map>] [--cpu 4]` (lange taken van het laden tot Start en tijdens het lopen). Let op: een lamp erbij
  (of een lamp die zichtbaar/onzichtbaar wordt) laat three.js alle shaders opnieuw maken: lampen meteen maken en aan/uit met `intensity`.
- **Meting van echte toestellen:** `node tools/meting-lees.mjs [--laatste n] [--sessie id]` leest /root/apps/steigertalk/meting.log (laadtijdlijn, fps, haperingen per sessie). Nieuwe fase: `meetFase("naam")` in `src/main.js`.


## LiveScope (Bobs Garmin GPSMAP 923 + LiveScope Plus)

- Gebouwd naar de officiële handleiding (samenvatting met links: `/root/wt/livescope-923-handleiding.md`) en Bobs opnames in `ref/`.
  Menu- en knopnamen in het Nederlands zoals op Bobs toestel. Geen eigen uitlegtekst in beeld.
- `src/livescope.js`: instellingen (localStorage `peppie-livescope`), menu, kaart, schermtekst; `src/livescope-gl.js`: het beeld op de
  grafische kaart (WebGL2). Zonder WebGL2 tekent `beeldCPU` het oude beeld. De shaders worden in de opwarmstap van `main.js` gebruikt.
- Testen: `node tools/livescope923.cjs` (BEELD=1 voor schermafbeeldingen) en `node tools/scope.cjs` (naast Bobs opname).
- **Meervallen op de livescope** (16-12): vorm, maat, kleur en zwemmen gemeten op Bobs opnames (verslag met getallen en beelden:
  `/root/wt/livescope-analyse.md`). Het zwemmen zit in `src/viszwem.js` (vloeiend sturen: in de richting van de kop, draaien in een boog,
  geleidelijk versnellen); aasgedrag, jager, wolken en de plek van de gehaakte vis in `src/meerval.js`. Andere vissen zijn op de livescope
  alleen vage vlekken (Bob: de livescope is voor meervallen).
- Vergelijken met Bobs opnames: `node tools/scopevis.cjs [dag12|nacht16]` (neemt de livescope ping voor ping op met echt zwemmende meervallen,
  dan `tools/scopevis.py`: getallen naast elkaar, beeldstroken, filmpjes naast elkaar in `<tmp>/lot/scopevis`; Bobs opnames uit `ref/`
  of `/root/apps/peppie-lot/ref`). Snelle test zonder browser: `node tools/viszwem.mjs` (geen sprongen, snelheden, aasgedrag, jager).
