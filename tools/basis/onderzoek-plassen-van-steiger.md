# Onderzoek: Dave plast van de steiger (S19)

Alleen onderzoek en een voorstel, nog geen code (nacht 30-11 op 1-12). Netjes en grappig, niet expliciet: er is geen
lichaamsdeel te zien en er komt er ook geen in het model. De grap zit in de houding, de duur, het rondkijken en het afschudden.

## Hoe het in het echt gaat
- Een man staat met de voeten op schouderbreedte, de heup iets naar voren, het bovenlijf iets achterover, beide handen voor
  het kruis. Aan het water: aan de rand, rug naar het gezelschap, blik over het water of omhoog.
- Duur: zoogdieren boven de 3 kg plassen gemiddeld **21 s** (standaardafwijking 13 s), ongeacht hun grootte
  (Yang e.a., PNAS 2014, "Duration of urination does not change with body size"). Na bier eerder langer.
- Aan het eind: een paar spurtjes, afschudden, soms een rilling door het lijf, rits dicht.
- In spellen wordt zoiets meestal gedaan met het lichaam tussen camera en kruis, of met een mozaïekvlak (zoals The Sims bij
  naaktheid). Hier is "rug naar de camera en de anderen" genoeg: geen vlak nodig.

## Voorstel: de rij (rechtshandig maakt niet uit; beide handen)
Assen van Dave: x = rechts, y = hoogte boven het dek, z = vooruit (het water), in meters.

| t (s) | stap | lijf en voeten | handen | hoofd | effect en geluid |
|---|---|---|---|---|---|
| 0–? | erheen lopen | `Walk_Loop` naar een randplek (zie keuze hieronder) | wat hij vasthield zet hij eerst neer (R18/R19) | — | — |
| +0,0–0,6 | stilstaan | tenen 0,20–0,30 m van de rand, voeten 0,30 m uit elkaar | — | kijkt even over beide schouders (60°) | — |
| +0,6–1,6 | rits | knieën gestrekt | handen naar (±0,05, 0,95, 0,16) voor het kruis; schouders frunniken 2 × | omlaag (20°) | ritsgeluid |
| +1,6 | begin | heup 4 cm naar voren, romp 6° achterover | blijven staan | — | straal begint |
| +1,6–14 | **plassen** (8–14 s in het spel) | klein gewiebel; na ± 4 s gewicht van het ene been op het andere | blijven staan | eerst omlaag, dan omhoog naar de lucht, rustig rondkijken (±30°), eventueel fluiten | straal + kringen in het water, geluid van straal in water |
| laatste 2 s | minder | — | — | — | boogje wordt korter, 2–3 spurtjes |
| +0,0–0,8 | afschudden | 3 korte schokjes van schouders en handen (4 per s), dan één rilling door het hele lijf (0,4 s) | ± 3 cm op en neer | — | — |
| +0,8–1,3 | rits dicht | — | handen 3 cm omhoog, dan los | — | ritsgeluid |
| +1,3–3,0 | omdraaien en terug | `Turn180_L` (UAL2, 1,67 s), dan `Walk_Loop` terug naar wat hij deed | weer oppakken | — | — |

**De straal**: deeltjes (30–60 druppeltjes, lichtgeel en half doorzichtig) of een dunne buis langs een worpbaan. Begin 0,12 m
voor de heup op ± 0,90 m hoogte (verborgen door handen en lijf), snelheid 2,5–3 m/s, 20–35° omhoog. Met het dek 0,42 m boven
het water komt hij 1,4–1,8 m uit de rand neer. Elke 0,15 s een kring op het water (er is al `spetter`); als grap kan er
eens een vis naar de plek komen kijken.

**Waar hij gaat staan**: de randplek op een steiger waar de lijn van het midden van de groep naar Dave het best samenvalt met
"van het dek af naar het water". Dan staat hij vanzelf met zijn rug naar de anderen. Niet waar een boot, bellyboat of iemand
in het water binnen 3 m van de landingsplek is.

**Als je dichtbij komt (< 4 m) of hem aanspreekt**: hoofd 70° en romp 20° over de schouder, korte zin ("Effe wachten!") en
hij gaat gewoon door. Komt de camera vóór hem (bijvoorbeeld vanuit de boot): hij draait een kwartslag weg van de camera.

**Hoe vaak** (in `assets/gedrag.json` bij Dave, voorstel, Paul beslist): elke 4–10 minuten, × 0,5 (dus vaker) per bier dat
hij op heeft, duur 8–14 s. Alleen Dave (S19).

## Bewegingen
- Bestaand: `Idle_Loop` (basis), `Walk_Loop`. Handen met `m.arm`, hoofd en romp met `m.buig`, heup met een kleine verschuiving.
- Uit UAL2 (Quaternius, CC0), nu niet in `bewegingen.glb`: `Turn180_L` / `Turn180_R`. Eventueel `Idle_LookAround_Loop` (UAL1)
  voor het rondkijken, maar alleen voor hoofd en romp (de armen blijven bij de handen). Niet gezien.
- Er is geen kant-en-klare "plassen"-beweging bij Quaternius; Mixamo is niet nodig (en heeft licentiebezwaren, zie
  `onderzoek-halibut-en-omscheppen.md`).

## Wat er nieuw nodig is
- Een kleine handeling in code (rij hierboven), het straal-effect (dezelfde bouwsteen als de halibutstraal), de keuze van de
  randplek, en de "wie kijkt"-reactie.
- Geluid (R24): straal in water (echte opname, Freesound), rits, fluiten (optioneel).
- Getallen in `assets/gedrag.json` bij Dave.

## Meten of het goed is
1. Rug naar de groep: hoek tussen Daves kijkrichting en de richting naar het midden van de anderen ≥ 150°.
2. Tenen 0,15–0,40 m van de rand (op het dek, niet erover); handen op hun doel (≤ 1 cm) en niet in de buik (`lijf.js`).
3. Het landingspunt ligt in het water (`W.inWater`), niet op een steiger, boot of persoon; de straal begint verborgen:
   een straal van de camera naar het beginpunt raakt eerst Daves lijf, in elk beeld met de gewone volgcamera.
4. Duur binnen 8–14 s; geen verspringen bij begin en eind (≤ 5 cm per beeld).
5. Op beeld vanaf de groep en vanaf het water, en op telefoonformaat: is het grappig en netjes?

Bronnen: Yang, Pham, Choo & Hu (2014), PNAS 111(33), "Duration of urination does not change with body size"
(rpgroup.caltech.edu/whale/papers/Yang2014.pdf); cliplijst uit UAL1/UAL2 (CC0).
