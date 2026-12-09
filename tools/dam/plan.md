# Barrage du Temple (Le Temple-sur-Lot / Castelmoron-sur-Lot)

Paul, 9-12: "maak maar een begin, zet hem op!" Doel: de stuw met centrale en sluis op ware grootte nabouwen, zodat hij later in het spel kan
(de rivier doortrekken tot de dam; dat is spelcode, samen met Bob). Grens: 2,2 M tokens voor de hele klus, één agent tegelijk.

## Wat het is
- EDF, in bedrijf sinds 1951; stuw 105 m lang, 15,09 m hoog (CFBR; Mérimée zegt 10 m: meten beslist), "barrage mobile".
- Plek 44.39204 N, 0.49827 O, ± 1,5 km ten noordwesten van het huis in het spel (spelcoördinaten ± x −974, z −1124).
- Het water bij het huis is het stuwmeer (stuwpeil 39,2 m, LiDAR 2021); onder de dam ± 30,6 m. Stroming hier van zuid naar noord.
- Stuw: 4 vakken met hefschuiven (recht op en neer) tussen pijlers met vier hoge betonnen torens met een glazen bedieningscabine; dienstbrug met rails en een portaalkraan.
- Westoever: de centrale (wit blok, plat dak in drie delen, hoge ramen) met schakelstation; oostoever: sluis (1996) met hefdeur benedenstrooms, kolk, bedieningshuisje, gebogen voorhaven.
- Drijflijn aan de meerkant, dijken met stortsteen, EDF-woningen langs de toegangsweg.

## Bronnen
- IGN BD ORTHO (20 cm), LiDAR HD (MNS/MNT/nuage de points), RGE ALTI: Etalab 2.0.
- Naslagfoto's (alle rechten voorbehouden, alleen lokaal, niet in de repo): `E:\games\reserve\dam-temple\fotos\` met `lijst.md`.
- Video's van de sluis: YouTube TL0UUP_QrX0 (afdalen, huisje 1:05–2:15, hefdeur 11:15–14:10), nttlwqbW_UI (opgaan), JnJQ62gL1H4 (dam vanaf het meer ± 5:10).

## Rondes
1. Opmeten: maatschets uit luchtfoto, LiDAR en foto's (`tools/dam/maten.py` + `maatschets.md`). **Klaar** (9-12).
2. Bouwen: `tools/dam/` (stuw + torens + schuiven, centrale, sluis, dijken), losse knopen voor schuiven en sluisdeur, botsing, watermaskers. **Klaar** (9-12):
   `sh tools/dam/bouw.sh <werkmap> <node_modules>` → `assets/dam/{stuw,centrale,sluis,oevers}.glb` (± 10.400 driehoeken samen, 1-6 tekenopdrachten per deel, atlas 1024 KTX2).
3. Telefoon: lichte versie (silhouet van ver). **Klaar** (9-12): `assets/dam/*.tel.glb` (± 2.700 driehoeken samen, atlas 512).
4. Geluid: echte opname van een stuw (vrije licentie). Nog niet.
5. Nakijken naast de foto's; hooguit één verbeterronde. **Gedaan** (9-12): renders met `tools/dam/kijk.cjs` vanaf de standpunten van vijf foto's, bovenaanzicht naast de IGN-luchtfoto,
   Paul op het looppad; vergelijkingsblad met `tools/dam/vergelijk.py` (alleen lokaal: de foto's zijn niet vrij). Eén verbeterronde gedaan.

## Voor de spelcode (later, samen met Bob)
- Plaatsen: oorsprong op spel-x −973,25, spel-z −1136,06, `rotation.y = +0,3700`; y = 0 op het spelwater (het stuwpeil). Alle vier delen in dezelfde assen.
- Water-masker: teken het **na** het model en vóór het water (renderOrder model 0, masker 1, water 2). Met renderOrder −1 (zoals in `src/blauweboot.js`)
  verdwijnt alles wat onder y 0 ligt (pijlerneuzen, schuiven, kolk). Benedenstrooms ligt het water 8,6 m lager (knoop `benedenpeil`): daar is een tweede watervlak nodig.
- Botsing: elke doos in `botsing` los registreren (niet één kader om de hele dam).
- Bewegen: `schuif-n`.position.y + 10,98 (helemaal open), `sluisdeur`.position.y + 7,3 (geschat), `bovendeur`.rotation.x = +π/2 (plat), `kraan`.position.x binnen vak 3 van 6,12 tot 18,77.
- De kraan kan niet langs de torens (de rails lopen per vak; of hij er in het echt doorheen kan, is niet te zien op de foto's).
