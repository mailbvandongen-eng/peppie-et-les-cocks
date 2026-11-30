# Onderzoek: halibut over de pellets, omscheppen, en in het water vallen (S17)

Alleen onderzoek en een voorstel, nog geen code (nacht 30-11 op 1-12). Nu komt de fles vanzelf omhoog en giet boven de zak
(`src/spullen.js:233-237`). Moet worden: het personage giet zelf, in de grote zwarte bak, en schept daarna om.

## Hoe het in het echt gaat
- Vissers doen pellets in een emmer of bak en gieten er **royaal** vloeibare smaakstof ("liquid", "glug") over, schudden of
  scheppen om, en laten het intrekken: het liefst een nacht, anders minstens een kwartier (Carpology "Pimp your pellets",
  Angling Times / Jim Wilson, advnture.com). Een vaste verhouding is er niet; voor boilies wordt ± 100 ml per kilo genoemd.
- De fles in het spel is de **Dynamite Marine Halibut van 300 ml** (`aas/halibut-dynamite*.glb`). "Echt heel veel" = de
  hele fles, ondersteboven. Een stroperige olie uit een smalle hals gaat met klokken (lucht moet terug de fles in):
  een 300 ml-fles is in het echt 10–20 s leeg. In het spel inkorten tot ± 5 s, met het klokken hoorbaar.
- Omscheppen doe je dicht bij de bak: bukken of op één knie, de vrije hand op de rand. Schep onder de pellets, naar je toe
  trekken, optillen en omkeren. Een paar keer rondroeren. Zo komt de olie overal.
- Uitglijden op een steiger gebeurt op nat, glad hout of door gemorste olie (hier: halibut!). Eén voet schiet weg, de armen
  maaien (molenwieken), je valt achterover of opzij over de rand. Vrije val van ± 1,4 m (zwaartepunt 1 m boven het dek, dek
  0,42 m boven water): ± 0,5 s.

## Voorstel: de handeling in stappen (rechtshandig; Wim gespiegeld)
Assen van het personage: x = rechts, y = hoogte boven het dek, z = vooruit, in meters. De bak staat 0,45 m voor de voeten.

| t (s) | stap | lijf en voeten | rechterhand | linkerhand / voorwerp |
|---|---|---|---|---|
| 0,0–1,0 | fles pakken | bukken naar de fles naast de bak (`PickUp_Kneeling` of bukken met `m.buig`) | greep van de fles (greepbank, als bij `drank/heineken-fles.glb`) | dop zit er al af (open model) |
| 1,0–1,6 | boven de bak | rechtop, voeten 35 cm uit elkaar, knieën licht gebogen, romp 20° voorover | fles naar (0,05, 0,85, 0,40): 40–50 cm boven de rand | links op de linkerknie of los |
| 1,6–6,6 | **gieten** | romp blijft voorover; kleine heupbeweging mee | fles 130–150° gekanteld (bijna ondersteboven), cirkels van r 15 cm boven de bak, 0,5 per s | dikke donkere straal van de hals naar de pellets, met pulsen van 3–4 per s (klokken) |
| 6,6–7,4 | laatste druppels | — | twee keer kort schudden (± 5 cm, 4 per s) | straal wordt druppels |
| 7,4–8,4 | fles weg, schep pakken | bukken, fles neerzetten, schep pakken (`voerschep` greep) | — | — |
| 8,4–9,0 | knielen | op het rechterknie zakken (`Fixing_Kneeling`, of `Crouch_Idle_Loop`) | schep boven de bak | linkerhand op de rand van de bak |
| 9,0–15,0 | **omscheppen** | romp beweegt 10° mee per slag | 5 slagen van 1,1 s: in de verre kant steken (pols 15 cm onder de rand), naar je toe trekken, optillen en omkeren (pols 120° draaien); dan 2 rondjes roeren (r 15 cm, 1 s) | de pellets worden donker en glimmend (dat stuk bestaat al: `voer.geweekt`) |
| 15,0–16,0 | opstaan | `Crouch` terug naar staan | schep in de hand | — |

Daarna voer je uit de bak (zie `onderzoek-voeren.md`).

## Uitglijden en in het water vallen
Kans per keer gieten/omscheppen in `assets/gedrag.json`, per personage. Voorstel (Paul beslist): anderen 0,03, Dave 0,10;
× 2 als hij gedronken heeft. Het gebeurt bij het **opstaan of de eerste stap** na het omscheppen, als hij met de rug naar
het water staat (er ligt olie op het dek: dat is de grap).

| t (s) | stap | wat er gebeurt | beweging |
|---|---|---|---|
| 0,00–0,20 | voet weg | één voet schiet 40 cm naar voren/opzij, de heup zakt 15 cm | code (voet met beensturing) |
| 0,20–0,80 | molenwieken | armen draaien twee rondjes naar achteren (3 per s), romp kantelt 30° naar het water, andere voet hupt | begin van **`Surprise`** (UAL2) of armen in code |
| 0,80–1,30 | vallen | lijf draait ± 90° achterover over de rand, buiten het dek (nergens door de planken) | **`LiftAir_Fall`** + `LiftAir_Fall_Air_Loop` (UAL2) |
| 1,30 | plons | platte rugplons: grote spetter, ringen, plonsgeluid, gelach van de anderen | — |
| 1,3–2,5 | onder | 0,5–1 s onder water, dan proestend boven | — |
| 2,5–5,0 | watertrappen | hoofd en schouders boven water, kijkt beteuterd om | **`Swim_Idle_Loop`** (UAL1) |
| 5,0– | zwemmen | naar de rand of het trapje, ± 0,7 m/s | **`Swim_Fwd_Loop`** (UAL1) |
| — | eruit (rand) | handen plat op het dek, opdrukken, knie erop, opstaan | **`ClimbUp_2m`** (UAL2, 1,3 s): de rand ligt ± 0,45 m boven de schouders, net als een muur van 2 m boven een staand mens |
| — | eruit (trapje) | bij het trapje van de middelste steiger | `Climb_Up_Loop` + `Climb_Exit` (UAL1) |
| — | na afloop | voorovergebogen, handen op de knieën, uithijgen, druipend | `Idle_Tired_Loop` (UAL1); kleren 20 s donkerder, druppels |

Eerst nameten hoe diep het daar is (`W.diepte(x, z)`): onder ± 1,3 m staat hij gewoon op in het water (tot zijn middel), en
dan is opstaan en naar de kant waden de grap, niet zwemmen.

## Wat er nieuw nodig is
- Bewegingen uit de Universal Animation Library van Quaternius (CC0), nu niet in `bewegingen.glb`: `Farm_Watering` (3,8 s,
  gieter: mogelijk goed voor het gieten), `PickUp_Kneeling`, `Surprise`, `LiftAir_Fall`, `LiftAir_Fall_Air_Loop`,
  `Swim_Idle_Loop`, `Swim_Fwd_Loop`, `ClimbUp_2m`, `Climb_Up_Loop`, `Climb_Exit`, `Idle_Tired_Loop`. Allemaal **niet gezien**:
  eerst in de testbank bekijken. Het bouwscript voor `bewegingen.glb` ontbreekt (zie `onderzoek-voeren.md`).
- Mixamo heeft ook uitglij-, val- en zwembewegingen, maar: een Adobe-account nodig, en losse bestanden in een openbare repo
  verspreiden mag volgens de gebruikers op het Adobe-forum niet. Alleen als Quaternius echt tekortschiet, en dan Paul vragen.
- De grote zwarte bak als asset (bestaat die al? `spullen/curver-handy-50l.glb` is doorzichtig; een zwarte speciekuip van
  40–65 l is wat vissers gebruiken). Een straal-effect (buis of druppels langs een kromme), en een "nat"-stand van de mensen.
- Beensturing (zoals `m.arm`, maar voor dij–scheen–voet) voor het wegglijden; nodig voor de picknicktafel ook.
- Geluid (R24): klokken van een fles, schep door pellets, plons, proesten, gelach, druipen.
- In `assets/gedrag.json` per personage de valkans.

## Meten of het goed is
1. De straal loopt zonder gat van de flesmond tot in de bak (eindpunt binnen de rand), alleen bij een kanteling > 110°.
2. De fles zit in de hand (greepafwijking ≤ 1 cm), het schepje komt bij elke slag onder het pelletoppervlak en nooit door de
   wand van de bak (afstand ≥ 0).
3. Knie en voeten op het dek (± 2 cm), niets door de planken; hand op de rand van de bak (± 2 cm).
4. Vallen: geen enkel lichaamsdeel door het dek (lijfcontrole tegen de steigervorm), plek verspringt nooit (≤ 5 cm per beeld),
   het lijf komt buiten de steiger in het water; bij het eruit klimmen staan de handen ± 5 cm op de rand.
5. Op beeld: van opzij en van achteren, naast een filmpje van iemand die liquid over pellets giet.

Bronnen: carpology.net ("Pimp your pellets", "Exceedingly good liquids"), anglingtimes.co.uk (Jim Wilson, liquids),
advnture.com (pellets, dips en glugs), Mixamo-FAQ en forum (community.adobe.com); cliplijst uit UAL1/UAL2 (CC0).
