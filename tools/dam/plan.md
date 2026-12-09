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
4. Geluid: echte opname van een stuw (vrije licentie). **Klaar** (9-12, ronde 4-5): `assets/geluid/stuw.mp3`, 12 s naadloze lus, mono 64 kbit/s, 97 kB,
   −20 LUFS, uit "Tellisford Weir Dec 2017" van fromesound (Freesound #413737, CC0), gemaakt met `tools/dam/geluid.py`.
   Een sluisdeur, hefdeurmotor of sluisbel met vrije licentie niet gevonden (Freesound: alleen Engelse puntdeursluizen en water dat uit een sluis valt).
5. Nakijken naast de foto's; hooguit één verbeterronde. **Gedaan** (9-12): renders met `tools/dam/kijk.cjs` vanaf de standpunten van vijf foto's, bovenaanzicht naast de IGN-luchtfoto,
   Paul op het looppad; vergelijkingsblad met `tools/dam/vergelijk.py` (alleen lokaal: de foto's zijn niet vrij). Eén verbeterronde gedaan.

6. Ronde 4-5 (9-12), verbeteren en zuiniger:
   - **Kraan** naar de cargo-foto: lichtgroen-grijs portaal, roodbruin bordes, lichtgroene machinekast met raamkast, alleen de mast en de liggende giek geel.
   - **Torens**: de schacht loopt boven de kruin maar tot Z +1,5 (LiDAR ziet daar alleen de brug op 43,9; op de foto loopt de brug vóór de torenvoet);
     het blok onder de cabine is groter (2,3 m hoog, Z −1,7 … 3,3, 6,4 breed); het smalle zijraam loopt van de brug tot onder dat blok; één raam per
     cabinegevel met crème roeden, aan de meerkant een middenraam en twee hoekramen. Hoogtes van LiDAR ongewijzigd.
   - **Hefdeur**: bekeken op de storyboard-plaatjes van TL0UUP_QrX0 (120 × 90 px om de 5 s): stalen deur met ± 8 liggers; open onderkant ± 35,2 (± 1,0),
     dus 6,0 m omhoog; open steekt hij ± 2 m boven het portaal uit. Bedieningshuisje: blauwgrijs plaatdak en groene kozijnen (geen rode pannen).
   - **Uitstraling**: bekistingsnaden en vuil op vaste hoogte op de torens, algenranden op beide waterlijnen, eigen tint per bouwdeel, vuile dakranden, glas met weerspiegeling.
   - **Zuiniger**: de vier delen zitten nu als knopen in één `dam.glb` / `dam.tel.glb`, met één atlas: bestanden 687 → 307 kB (pc) en 243 → 113 kB (telefoon);
     textuurgeheugen (telefoonformaat) 2,7 → 0,67 MB en 0,7 → 0,17 MB. Driehoeken 10.463 → 10.409 (pc) en 2.693 → 2.667 (telefoon), tekenopdrachten 12 → 12.
   - Op de cargo-foto (± 2019) staat de kraan boven vak 4, in LiDAR 2021 boven vak 3: hij rijdt over de hele stuw (rails lopen door, top 49,9 onder het blok op 50,5).

- brug: zie tools/brug/ (Pont sur le Lot de Castelmoron-sur-Lot, 9-12; `assets/bruggen/castelmoron.glb`).

## Voor de spelcode (later, samen met Bob)
- Plaatsen: oorsprong op spel-x −973,25, spel-z −1136,06, `rotation.y = +0,3700`; y = 0 op het spelwater (het stuwpeil). Alle vier delen in dezelfde assen.
- Water-masker: teken het **na** het model en vóór het water (renderOrder model 0, masker 1, water 2). Met renderOrder −1 (zoals in `src/blauweboot.js`)
  verdwijnt alles wat onder y 0 ligt (pijlerneuzen, schuiven, kolk). Benedenstrooms ligt het water 8,6 m lager (knoop `benedenpeil`): daar is een tweede watervlak nodig.
- Botsing: elke doos in `botsing` los registreren (niet één kader om de hele dam).
- Laden: één bestand `dam/dam.glb` (ver weg en telefoon: `dam/dam.tel.glb`); de delen zijn de knopen `stuw`, `centrale`, `sluis`, `oevers` (los te verbergen).
  Botsing en masker per deel: `botsing-<deel>`, `water-masker-<deel>`.
- Bewegen: `schuif-n`.position.y + 10,98 (helemaal open), `sluisdeur`.position.y + 6,0 (video, ± 1), `bovendeur`.rotation.x = +π/2 (plat), `kraan`.position.x van −55,6 tot +42,1 t.o.v. waar hij staat (over de hele stuw).
- **Voorstel gedrag** (nog niet gebouwd, alleen als voorstel):
  - Schuiven: normaal dicht met een dun laagje erover; bij hoog water (als het spel dat kent) gaan ze één voor één open, eerst vak 2 en 3, langzaam (± 0,1 m/s), nooit alle vier tegelijk even ver.
  - Sluis bedienen: een boot die bij `sluis-boven` of `sluis-beneden` wacht, wordt geschut: deur aan de kant van de boot open, boot in de kolk, deur dicht, water vullen/legen (kolk-water tussen y 0 en −8,6 in ± 8 min, in het spel ingekort), andere deur open. De hefdeur gaat in ± 1 min omhoog.
  - Geluid: `geluid/stuw.mp3` als lus op de stuw (bron in het midden van de stuw, benedenstrooms), hoorbaar tot ± 250 m, vol binnen ± 40 m; luider als de schuiven verder open staan. Bij de sluis geen eigen geluid (geen vrije opname gevonden).
- U Express: zie tools/uexpress/.
