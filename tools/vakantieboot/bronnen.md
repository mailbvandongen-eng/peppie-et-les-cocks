# Vakantieboot (AM 780) — bronnen en werkwijze

Model: `assets/boten/vakantieboot.glb`, zelf gebouwd in Blender 5.3 met `vakantieboot.py` (er bestaat geen vrij model van de AM 780).
Bouwen: `sh tools/vakantieboot/bouw.sh` (texturen → Blender → `gltf-transform optimize` → lege punten terug → meten).

## Texturen (allemaal CC0)

| bestand in `tex/` | gemaakt uit | bron | licentie |
|---|---|---|---|
| teak.jpg, teak-normaal.jpg | Wood049 (nerf, normaal), planken + naden door `tex.cjs` | https://ambientcg.com/view?id=Wood049 | CC0 |
| mahonie.jpg, vloer.jpg | Wood092 (getint naar mahonie, vloer met lichte biesjes) | https://ambientcg.com/view?id=Wood092 | CC0 |
| bekleding.jpg (met zelf getekend golvend lijnpatroon), voering.jpg (beige wandbekleding), stof-normaal.jpg | Fabric030 | https://ambientcg.com/view?id=Fabric030 | CC0 |
| vinyl-creme.jpg, vinyl-wit.jpg (+ normaal uit dl/) | Leather035D | https://ambientcg.com/view?id=Leather035D | CC0 |
| canvas.jpg (+ normaal uit dl/) | Fabric082A | https://ambientcg.com/view?id=Fabric082A | CC0 |
| gelcoat-wit.jpg, hemel.jpg (gebroken wit plafond), gelcoat-navy.jpg (+ normaal uit dl/) | Plastic010 | https://ambientcg.com/view?id=Plastic010 | CC0 |
| romp.jpg | zelf getekend door `tex.cjs` (navy band, crème waterlijnstreep, antifouling), naar de foto's | eigen werk | CC0 |
| antislip-normaal.jpg | zelf berekend ruitjespatroon (`tex.cjs`) | eigen werk | CC0 |
| kenteken.png | tekst "AC F39010" (registratie van de boot, staat op de romp) | eigen werk | CC0 |
| dashboard.jpg | zelf getekende meters/schakelaars (SVG in `tex.cjs`) | eigen werk | CC0 |

De ambientCG-downloads (1K-JPG) staan in `dl/` en worden door `tex.cjs` en `vakantieboot.py` gelezen.

## Referenties (niet meegeleverd)

De foto's in `foto/` (zie `foto/index.md` voor de URL's) zijn alleen gebruikt om na te bouwen en te vergelijken; ze worden
niet gecommit of verspreid. Maten en indeling: `spec.md` (wypozyczalnia.mazury.pl, interjacht, Click&Boat, ScanSail,
chezjanetnicole.nl). Overlay-controle tegen de zijfoto: `overlay.cjs` (schrijft naar `foto/`, want het resultaat bevat de foto).

## Hulpscripts

- `tex.cjs` — texturen maken (sharp)
- `vakantieboot.py` — het model (Blender, headless)
- `bouw.sh` — alles achter elkaar
- `meet.mjs` — omhullende in meters, driehoeken, grootte, nodes
- `kijk.html` + `render.cjs` — renders (`?v=zij|voor|achter|boven|kuip|binnen|salon|achterkajuit`, `&hulp=1` toont loopvlak/botsing)
- `overlay.cjs` — render halfdoorzichtig over de schaalfoto (174 px/m)
- `rondje.cjs` + `views.json` + `recensent.html` — extra camerastandpunten (kuip, stoelen, platform, ramen, interieur) met één headless Chrome
- `looptoets.mjs` — looptoets op een raster van 2 cm: maten, knooppunten op het loopvlak, vrije hoogte per loopvlakcel tegen het zichtbare model, kortste routes (stap <= 0,30 of benoemde sprong) en een negatieve toets zonder sprongen; uitvoer van de laatste bouw in `looptoets-uitvoer.txt`
- `views-v3.json` + `rond.cjs` + `paul.html` — renders van ronde 1 (v3), ook met Paul (assets/mensen/paul.glb, schaal 1); `naast.cjs` zet ze naast de foto's (uitvoer in `foto/`, lokaal)
- `controle.mjs` — romp tegen `romp-botsing`, waterlijnlengte, rompbodem bij de schroeven

## v2 (29-11, spec.md v2: op schaal, beloopbaar)

- `vakantieboot.py` volgt spec.md v2 (maten met bron in de commentaarregels); interieur onder node `binnen`; `kuiptent` en
  `deur-kajuit` hebben glTF-extras `{"verborgen": 1}` en horen standaard verborgen.
- `looptoets.mjs` liep in v2 routes over `loopvlak` langs vaste tussenpunten (vervangen in v3, zie hieronder).
- `paul.html` (boot + Paul uit assets/mensen op loopvlakpunten), `rond.cjs` + `views-v2.json` (één headless Chrome, 8080),
  `naast.cjs` (render naast foto; uitvoer in foto/, lokaal).
- `bouw.sh` zet ook de nieuwe spelpunten terug (opstap-achter, opstap-spiegel, trap-boven/-onder, badkamer, kooi-*, zit-salon, stoel-bijrijder).

## v3 (29-11, ronde 1: recensie-punten)

- Zie spec.md "Wijzigingen ronde 1 (v3)": breedte 2,52 over de berghouten, rond U-hek (fotometing in de houseboat-foto),
  dek 1,06 aan de steven, badkamer met staand deel en deur binnenboord open, achterkajuit vanaf de vloer, trede naar het
  zijdek, bucket-stoelen, ronde tafel, voorruit op een witte vleugel, 3 voorramen binnen, tv aan een arm, koelkast,
  getint voorste glas, `fenders` als verborgen groep.
- `loopvlak` wordt gerasterd per zone (0,025 m) in plaats van met de hand getekend; `looptoets.mjs` is herschreven (raster,
  kortste routes, vrije hoogte per cel, negatieve toets). `bouw.sh` zet ook `opstap-kuip` terug.
