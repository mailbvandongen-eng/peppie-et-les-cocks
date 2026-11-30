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
