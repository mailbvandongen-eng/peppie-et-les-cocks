# Onderzoek: gaan zitten aan en opstaan van de picknicktafel (S21)

Alleen onderzoek en een voorstel, nog geen code (nacht 30-11 op 1-12). Nu worden de bots zittend neergezet: heup op
bankhoogte 0,46 + 0,09 m (`src/main.js:136`). De tafel wordt twee keer zo lang (wachtrij nr. 3); dit voorstel past op beide.

## Hoe het in het echt gaat
- Bij een tafel met vaste banken kun je niet recht voor de zitting gaan staan en zakken: de bank zit tussen jou en de tafel.
  Daarom zijn er "toegankelijke" tafels met losse banken, een ingekorte bank of een open middenstuk (USDA Forest Service,
  British Recycled Plastic, AgrAbility). Gewone volwassenen doen het zo:
  1. **Schrijlings**: naast de bank gaan staan, met de zij naar de tafel en langs de bank kijkend; het been aan de tafelkant
     over de bank zetten; schrijlings gaan zitten; het andere been over de bank halen en een kwartslag indraaien.
  2. **Aan het uiteinde**: op het vrije eind van de bank gaan zitten (daar staat niets voor je), de benen samen onder de tafel
     draaien, en dan opschuiven naar je plek.
- Gangbare maten: tafelblad 74–76 cm hoog, bank 43–46 cm, bank 25–30 cm diep, tafelrand ± boven de binnenrand van de bank.
  Eerst in het model nameten (`assets/meubels/picknicktafel.glb`): hoogte bank en blad, onderkant blad, waar de poten staan.

## Voorstel 1: schrijlings instappen (± 3,2 s)
Tafelassen: x langs de bank, z van de tafel af (tafelrand op z = 0), y hoogte in meter. Voorbeeld: zitten aan de kant +z,
instappen vanaf de linkerkant van de zitplek. Bank: zitting y = 0,46, van z ≈ 0,05 tot 0,33 (nameten).

| t (s) | stap | voeten | heup en romp | handen |
|---|---|---|---|---|
| 0,0–0,5 | aankomen | stoppen naast de zitplek, kijkrichting langs de bank (+x), beide voeten buiten de bank (z ≈ 0,45 en 0,65) | rechtop | los |
| 0,5–1,2 | binnenbeen erover | gewicht op het buitenbeen; binnenbeen: knie op tot ± 0,68 m (onder de tafelrand blijven), voetzool ≥ 0,56 m (bank + 10 cm) over de zitting, neer tussen bank en tafelpoot (z ≈ −0,05) | romp 10° naar het buitenbeen | binnenhand op de tafelrand (0,75 m), buitenhand op de bank achter je |
| 1,2–1,9 | schrijlings zitten | beide voeten staan, de bank tussen de benen | heup zakt van 0,95 naar 0,55 m, boven het midden van de bank | steunen op tafel en bank |
| 1,9–2,7 | buitenbeen erover en indraaien | buitenbeen op (heup 90°, knie gebogen), voet ≥ 8 cm over de bank vóór het kruis, knie pas onder het blad als hij lager is dan de onderkant − 3 cm | romp 10° achterover; heup draait 90° naar de tafel, hoogte blijft (glijden op de billen) | handen op de bank naast de billen |
| 2,7–3,2 | aanschuiven | beide voeten onder de tafel (z ≈ −0,2), knieën onder het blad | 5 cm naar de tafel schuiven | onderarmen op het blad |
Daarna `Sitting_Idle_Loop` / `Sitting_Talking_Loop`.

**Opstaan** is dezelfde rij achterstevoren (± 2,8 s): handen op het blad, 5–10 cm achteruit schuiven; buitenbeen terug over de bank
en een kwartslag uitdraaien (schrijlings); opstaan met steun op tafel en bank (`Sitting_Exit` voor het opstaan zelf);
binnenbeen over de bank naar buiten; weglopen.

## Voorstel 2: aan het uiteinde en opschuiven
- Alleen waar het eind van de bank vrij is (niet voorbij een A-poot die bank en tafel verbindt: nameten).
- 0,0–1,3 s: met de rug naar het bankeind gewoon gaan zitten, met de blik van de tafel af (`Sitting_Enter`, 1,3 s, past hier
  precies: er staat niets voor je).
- 1,3–2,3 s: knieën samen, voeten 10 cm van de grond, 90° indraaien naar de tafel; de knieën gaan pas onder het blad als ze
  lager zijn dan de onderkant − 3 cm.
- Opschuiven per stap van 0,15–0,2 m in 0,5 s: handen naast de dijen op de bank, billen 1–2 cm omhoog, opzij, neer; voeten
  stappen mee. Opstaan aan het eind: omgekeerd, met `Sitting_Exit`.

## Wat er nieuw nodig is
- **Beensturing**: dezelfde twee-bottenrekensom als `m.arm` (`src/mensen.js:140`), maar voor `DEF-thigh` / `DEF-shin` / `DEF-foot`,
  met de knie naar voren; plus een pad voor de heup (wereldplek en draaiing) per tijdstip. Geen bestaande beweging zwaait een
  been over een bank. `StepUp` (UAL2, 0,67 s) is een opstap, misschien bruikbaar voor het optillen van het been (niet gezien).
- Uit UAL1 (Quaternius, CC0) in `bewegingen.glb`: `Sitting_Enter` (1,3 s), `Sitting_Exit` (1,03 s), eventueel `Turn90_L/R`.
- In de nieuwe (lange) tafel benoemde punten (S21): per zitplek `zit-N` (plek en kijkrichting van de heup) en per plek een
  `instap-N` (waar je naast de bank gaat staan, en aan welke kant), plus `eind-N` voor de vrije bankeinden.
- De bots die al zitten: bij het begin direct op de eindstand zetten (zoals nu), maar bij opstaan en weer gaan zitten
  (`w.terug`) dezelfde rij doorlopen in plaats van verspringen.

## Meten of het goed is (elk beeld van 1/30 s, bij Paul en Wim)
1. **Geen been of voet door de bank of de tafel**: punten van dij, scheen en voet (huid uit `lijf.js`) nooit binnen de vorm van
   bank, blad of poten; afstand ≥ 1 cm. Omgekeerd ook: punten van de bankrand niet binnen het lijf (`L.binnen`).
2. Voetzool boven de zitting bij het overzwaaien ≥ 8 cm; knie onder het blad altijd lager dan de onderkant − 2 cm.
3. Staande voet glijdt niet (≤ 2 cm); billen op de bank in de zitfasen: heup = bank + 0,09 m ± 1,5 cm (R12).
4. Geen verspringen: heup verplaatst ≤ 5 cm per beeld; draaiing ≤ 10° per beeld.
5. Op beeld van opzij en van boven, naast een filmpje van iemand die aan een picknicktafel gaat zitten (de waakhond kan regel 1–4
   ook op het spel draaien).

Bronnen: fs.usda.gov (toegankelijke picknicktafels), britishrecycledplastic.co.uk (doorloopmodel), agrability.org (ingekorte bank),
thesenior.com.au (zitten voor ouderen); cliplijst uit UAL1/UAL2 (CC0).
