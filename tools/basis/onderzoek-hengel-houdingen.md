# Onderzoek: houdingen met de hengel (S12, S18)

Alleen onderzoek en een voorstel, nog geen code (nacht 30-11 op 1-12). Hengel: statische karper-/meervalhengel van 3,3 m met
werpmolen (`vis/hengel.glb` + molen). Grepen staan al in `assets/grepen.json`: `molen` (R, reelhouder), `molen-worp` (R),
`slinger` (L), `kolf` (L); handelingen `vasthouden`, `wachten`, `drillen`, `inwerpen`.

## De hand op de hengel (geldt voor alle houdingen)
- Rechterhand om de reelhouder. Het voetje van de molen zit **tussen middel- en ringvinger**: wijs- en middelvinger vóór het
  voetje, ring- en pink erachter, de duim bovenop langs de hengel (R11; Carpology "twee vingers voor de reelhouder").
- De molen hangt onder de hengel, spoel naar de top, slinger links (R10). Wim is linkshandig: alles gespiegeld.
- Wijsvinger: bij wachten/lopen om de hengel; bij het inwerpen **haakt hij de lijn** tegen de rand van de spoel (beugel open)
  en strekt hij bij het loslaten; vlak voor de landing remt hij met de vingertop op de spoelrand (Daiwa, Florida Sportsman).
- Linkerhand: bij het inwerpen onderaan de kolf (die trekt, levert de kracht: Carpology "how to cast further"), bij wachten en
  drillen aan de slinger.

## (a) Lopen van de kant af: één hand, punt recht omhoog
- Rechterhand aan de reelhouder, onderarm ± horizontaal naar voren: pols op (0,22, 1,02, 0,22) (x = rechts, y = hoogte,
  z = vooruit, meter). Hengel recht omhoog (85–90°), 5° naar buiten gekanteld. Molen aan de buitenkant.
- De kolf hangt dan vóór de rechterdij: eind op ± 0,4 m hoogte, 20 cm voor en 15 cm buiten de dij. Zo zwaait het been er
  achterlangs. Top op ± 3,7 m: onder bomen of de parasol (vrije hoogte < 4 m) kantelt de hengel naar achteren tot hij past.
- Linkerarm zwaait gewoon mee (`Walk_Loop`), rechterarm doet niet mee met zwaaien (R19).
- Elektriciteitsbedrijven raden aan hengels onder hoogspanningslijnen **laag en horizontaal** te dragen (National Grid,
  Western Power). Op het terrein zijn er geen lijnen; als er later een komt, geldt daar die regel.

## (b) Lopen naar de kant toe: actiever, punt naar het water
- Rechterhand aan de reelhouder op heuphoogte (0,20, 0,98, 0,18); de kolf onder de rechteronderarm geklemd, eind langs de
  binnenkant van de elleboog. Hengel recht vooruit, 25–35° omhoog, top ± 2,5 m vóór en ± 2,3 m hoog. Linkerhand mag
  boven de molen op de hengel (twee handen = klaar om in te werpen).
- **Vloeiend, geen schakelaar:** s = 0,5 + 0,5 · (looprichting · richting naar het water), afgevlakt met τ = 0,6 s;
  dichter dan 3 m bij de kant telt s zwaarder. Hoek = 88° − 58° · s, de handplek schuift mee tussen (a) en (b).

## (c) Bij de kant: wachten, inwerpen, aanslaan, drillen
**Wachten** (als hij de hengel vasthoudt; meestal ligt die op de steun): kolf tegen de rechterheup, hengel 30–45° omhoog
naar de lijn, rechterhand reelhouder, linkerhand op de slinger of los. Beweging: `Fish_Cast_Idle_Loop` of `Fish_OH_Idle_Loop`.

**Inwerpen** (± 3 s, rechtshandig, over het hoofd):
| t (s) | stap | rechterhand | linkerhand | hengel en voeten |
|---|---|---|---|---|
| 0,0–0,8 | klaar | molen-worp: beugel open, wijsvinger haakt de lijn | kolf | voeten schuin, links voor, schouder naar het doel |
| 0,8–1,4 | uithalen | naar oorhoogte (1,6 m), 20 cm rechts-achter het hoofd | onderaan de kolf voor de borst (1,35 m) | hengel 45° naar achteren voorbij verticaal, lood hangt ± 1 m onder de top |
| 1,4–1,6 | stilstand | — | — | hengel komt tot rust achter (lood hangt stil) |
| 1,6–1,9 | werpen | duwt naar voren-boven | trekt omlaag naar de buik (1,05 m) | gewicht van rechts naar links; verticaal op 1,75 |
| **1,9** | **los** | wijsvinger strekt | — | hengel 60–70° boven horizontaal vooruit |
| 1,9–3,0 | nazwaai | — | naar de slinger, beugel dicht na de landing | hengel zakt naar 30–45°, recht op het doel |
Beweging: **`Fish_Cast`** (1,83 s) uit UAL2, tijden daarop leggen (niet gezien: eerst kijken of het een hengel van deze lengte
over het hoofd werpt; anders romp en benen eruit, armen via de grepen).

**Aanslaan** (vanaf wachten, 0,9 s): linkerhand naar de slinger en 1–2 slagen indraaien (0,5 s), dan in 0,35 s de hengel van
30° naar 80° omhoog en 30° zijwaarts naar achteren; romp 10° achterover, rechtervoet 20 cm achteruit. Meerval: twee keer.

**Drillen** (lus): kolf tegen de rechterheup (meerval: buik, of een vechtgordel), hengel 45–70°. Pompen: 1,5 s omhoog van
40° naar 75° zonder draaien, 1,0 s omlaag terwijl links 2 slagen per s indraait. Zijwaarts drillen: hengel 30° en 45° opzij,
naar de kant waar de vis heen trekt. Beweging: **`Fish_Reel`** (2,3 s), bij verlies `Fish_Reel_Failed` (UAL2).

## (d) Zittend in de stoel
`Sitting_Idle_Loop` als basis. Kolf rust op de rechterdij vlak bij de lies (of tussen de dijen), rechteronderarm op de dij of
armleuning, hand aan de reelhouder, hengel 25–35° omhoog naar voren, molen onder de hengel boven de rechterknie. Linkerhand op
de dij of aan de slinger. Bij een beet: zie aanslaan (romp mag naar voren komen, billen blijven op de stoel, R12).

## Nooit door het lijf (de harde eis van S18)
- Na de armsturing per beeld: kolfeinde en de eerste 1,2 m van de hengel meten met `tools/greepbank/lijf.js`
  (`lijfVorm(m, { zonder: ["R"] })`, bij twee handen `["R", "L"]`; `L.afstand(p)` en `L.straal(a, b)`).
- Te dichtbij (< 1,5 cm) of erin: de hengel om het draaipunt in de rechterhand naar buiten draaien in stapjes van 2°
  (hooguit 20°), daarna de linkerhand opnieuw zetten. Waar de kolf tegen het lijf hoort (wachten, drillen) geldt 0–2 cm, nooit < 0.
- Testen bij **Paul en Wim** (dikkere buik, 1,07 ×), elk beeld van 1/30 s van `Walk_Loop` (1,33 s), `Jog_Fwd_Loop` (0,92 s),
  `Sprint_Loop` (0,67 s) en elke houding hierboven; ook het hoofd bij het uithalen (hengel ≥ 10 cm van het hoofd).

## Wat er nieuw nodig is
- Uit UAL2 (Quaternius, CC0) in `bewegingen.glb`: `Fish_Cast`, `Fish_Cast_Idle_Loop`, `Fish_OH_Idle_Loop`, `Fish_Reel`,
  `Fish_Reel_Failed`. Allemaal niet gezien. Botnamen omzetten met de `MAP` uit `tools/ubc/bouw.py`; het bouwscript zelf ontbreekt.
- De Penn-molen en de greep in de greepbank (S18 wacht daarop); een greep "kolf onder de onderarm" voor (b) en "kolf op de dij" voor (d).
- Geluid (R24): beugel klikt dicht, lijn zoeft van de spoel, slip bij het drillen (is er al: `reel`, `slip`).

## Meten of het goed is
1. Nul keer "door het lijf" in alle beelden hierboven, bij Paul en Wim; kolf-tot-dij ≥ 2 cm bij lopen en rennen.
2. Hoek van de hengel per houding binnen ± 5° van de tabel; s loopt vloeiend (sprong ≤ 0,05 per beeld).
3. Molen onder de hengel, spoel naar de top (R10): hoek tussen spoelas en hengel ≤ 10°.
4. Voeten glijden niet bij het inwerpen (≤ 2 cm); het lood vertrekt op het moment dat de wijsvinger strekt.
5. Op beeld van opzij en van voren, naast een filmpje van een karpervisser die inwerpt.

Bronnen: carpology.net ("6 casting tricks", "How to cast further"), anglingtimes.co.uk (carp casting), Daiwa (spin cast),
nationalgrid.co.uk en westernpower.co.uk (hengels en hoogspanning); cliplijst uit UAL2 (CC0).
