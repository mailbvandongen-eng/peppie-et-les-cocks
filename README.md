# Peppie et les Cocks

Een visspel op de Lot bij Le Temple-sur-Lot (Frankrijk), in de browser (three.js). Dit is een eerste, grove versie.

## Missies
- **De reus van de Lot** — in de belly boat met een livescope. Zoek op het sonarbeeld een grote meerval (de reuzen liggen in de diepe kolken, 9 m en dieper), vaar er recht boven, laat je aas zakken (▼/▲) en tik tot hij bijt. Daarna de dril: houd de spanning in het groen; een grote vis sleept je mee. Doel: 2 meter of meer.
- **Vanaf de kant** — werp in vanaf de oever of de steiger, sla aan als de dobber onder gaat, en vang drie vissen.
- **Wakker worden!** — vlieg met de drone door het open slaapkamerraam en laat een glas water op de slapende Cocks vallen.
- **Beverratten** — schep er vijf vanaf de steiger. Loop rustig: wie rent, jaagt ze onder water.

Bediening: links op het scherm slepen = sturen, rechts slepen = rondkijken, knoppen rechtsonder. Toetsenbord: WASD, spatie (actie), R/F (omhoog/omlaag).

## Opbouw
- `src/wereld.js` — de rivier (170 m breed), oevers, bos en heggen, de huizen van het dorp, het huis aan de oever met slaapkamer, en de steiger. De rivierbodem is een hoogteveld met diepe kolken (`W.kolken`), zodat de livescope echte dieptes toont.
- `src/livescope.js` — het sonarbeeld, nagebouwd naar een opname van een Garmin LiveScope: blauw water met ruis, de bodem als rood-gele band, vissen als langgerekte vlekken, het aas als stipjes, de zwarte wig buiten de bundel, raster, temperatuur en tijd.
- `src/main.js` — de vier missies, de dril (`stapDril`), bediening en camera.
- `src/hengel.js`, `src/mensen.js`, `src/effecten.js` — overgenomen uit Fatbike Sniper.
- `tools/bouw.py` — maakt `data/lot.json` uit IGN BD TOPO. `tools/versie.mjs` — versienummer. `tools/test.cjs` — speelt elke missie af in headless Chromium.

## Bronnen
- Kaart: IGN BD TOPO® (gebouwen, water, wegen, vegetatie), licence ouverte Etalab 2.0.
- Mensen: MakeHuman (CC0), bewegingen Quaternius Universal Animation Library (CC0).
- Modellen via Sketchfab (CC BY 4.0): hengel “Fishing Rod” (emelyarules), molen “Spinning Reel” (SiBeRiEIIIkA), stoel “Camping Chair” (lpfeffer), blikje “Beer can” (Arte Hexe), krat “Beer crate” (3DDomino), karper “Carp Fish” (huykhoi2407).
- Bomen via Sketchfab (CC BY 4.0): “Realistic HD Lombardy poplar (16/75)” (PlantCatalog), “Maple trees pack (lowpoly, game ready, LODs)” (lolipop_1707), “Willow” (evolveduk); verkleind voor de telefoon.
- Achtergrond- en dierengeluiden van Freesound (alle CC0):
  - rivier-vogels.mp3: “nature_river_birds.wav” door divaldo11 (zero) https://freesound.org/people/divaldo11/sounds/184818/
  - kabbelen.mp3: “The sound of a babbling brook” door hoshisato (zero) https://freesound.org/people/hoshisato/sounds/853672/
  - wind-bomen.mp3: “Wind in a tree, close to the foliage. (Anatolia-Turkey)” door felix.blume (zero) https://freesound.org/people/felix.blume/sounds/167434/
  - haan.mp3: “Rooster Crowing” door pooky1 (zero) https://freesound.org/people/pooky1/sounds/556913/
  - kippen.mp3: “Chicken Clucking” door Filmscore (zero) https://freesound.org/people/Filmscore/sounds/823065/
  - kip-dichtbij.mp3: “R01-58-Close Chicken Vocals.wav” door craigsmith (zero) https://freesound.org/people/craigsmith/sounds/479593/
  - krekels-avond.mp3: “Crickets, very distant barks summer night.wav” door Daphne_in_Wonderland (zero) https://freesound.org/people/Daphne_in_Wonderland/sounds/383479/
- Geluid: de plons komt uit Bobs eigen dril-video; het geluid van de slip en de reel is door Bob aangeleverd (28-11) met toestemming om het te gebruiken.
- Fristi-blikje: model “Soda Can 250ml” (sebastian204, Sketchfab, CC BY 4.0), met als etiket de productfoto van Fristi Rood Fruit 250 ml (FrieslandCampina, via PS in foodservice).
- Drank via Sketchfab (CC BY 4.0): “Heineken Bottle” (liontrike), “Realistic Heineken can” (mihadshok9), “Jack Daniels Whiskey No.7 Bottle” (3DDave247); Heineken-krat: “beer crate 12x750ml” (milansaman21) in Heineken-groen met het logo van het blik-etiket en twaalf flesjes. Op echte maat gezet en lichter gemaakt voor de telefoon.
- Karpertent: Trakker Tempest RS Brolly, zelf gebouwd in Blender naar de productfoto's, met stofsimulatie (`tools/tent/trakker-tempest.py`), met tentdoek “Fabric082A” van ambientCG (CC0).
- Stretcher: Fox Camolite Sleep System, zelf gebouwd in Blender naar de productfoto's (`tools/bed/fox-camolite.py`); camopatroon uit de productfoto van Fox, fleece “Fabric082A” van ambientCG (CC0).
- Speaker: JBL Charge 6 (zwart), zelf gebouwd in Blender naar de productfoto's van Coolblue (`tools/jbl/jbl-charge-6.py`); texturen uit die foto's, het JBL-logo is een merk van Harman.
- Zonnebaars (Henk): 3D-scan “CC0 Bluegill, Lepomis macrochirus” (ffishAsia-and-floraZia, Sketchfab, CC0), omgekleurd naar zonnebaars (`tools/vis/`).
- Emmer: RidgeMonkey Perspective Collapsible Bucket 10 L, zelf gebouwd in Blender naar de productfoto's (`tools/emmer/ridgemonkey-perspective.py`), met een echt doorzichtige wand (KHR_materials_transmission); logo uit de productfoto.
- Aas: bekertje en doos Canadese dauwwormen (naar de foto's van tom-cat.nl), Albatros madendoos (rond, geel met groen deksel) dicht en open met kruipende maden, en een losse kruipende made; zelf gebouwd in Blender (`tools/aas/`), etiketten uit de productfoto's.
- Spullen (zelf gebouwd in Blender naar de productfoto's; scripts in `tools/`): afdekzeil wit 3×4 m (uitgespreid en gevouwen; weefsel ambientCG CC0), vijf groene Trakker NXG-vistassen, koel-vriescombinatie Bosch KGV33VWEA (ook gevuld met dauwwormen), Curver Handy 50 l transparant, witvisvoer (Sensas, Van den Eynde, Dynamite, Mosella), 10 kg pellets (Deconinck), Dynamite Marine Halibut-fles, en zwembadrobot Dolphin S300i met kabel en voeding.
- Voerschep: Ultimate Bait Scoop met handvat, zelf gebouwd in Blender naar de productfoto (`tools/voerschep/`).
- Meervalboei: MADCAT Inflatable Tubeless (DAM), zelf gebouwd in Blender naar de productfoto (`tools/boei/`); opdruk uit de productfoto.
- Teckels: vijf kleuren (zwart tot lichtbruin met vlekken) van “Dashshund Dog” (spooneystone, Sketchfab, CC BY 4.0), met eigen vachtkleuren (`tools/teckel/`).
- Kippen: “ANIMAL & FOOD | Chicken Model (CS2)” (kill6lucius, Sketchfab, CC BY 4.0), met eigen kleuren per kip.
- Meubels (`assets/meubels`, op maat gezet met `tools/meubels/bouw.sh`): Poly Haven (CC0): Plastic Monobloc Chair 01, Folding Wooden Stool, Potted Plant 01 en 02, Old Tyre. Sketchfab (CC BY 4.0): “Folding Chair” (divisnaveen), “Adirondack Chair” (MoralesRandy), “Rattan Dining Chair” (fqrhmn), “Low-Poly Plastic Stool / Small Outdoor Table” (lucas.n.cerone), “White outdoor Umbrella” (Ngo.Phuoc.Truong), “Black Trash Can” (Jerovdl), “Sun lounger 3D” (rodestrela), “CC0 - Bucket 3” (plaggy).
- Vechten: stoten en trappen uit het vechtspel van Dojo Hokori Meiyo (via Fatbike Sniper, `src/karate.js`, `assets/karate/clips.json`): motion capture van een Kyokushin-karateka (CC0) en van een vechtsporter van ACCAD (CC BY 3.0). Geluiden via Freesound (CC0): “PUNCH-BOXING-02” (newagesoup), “Swing Woosh” (Jofae), “Oof (original)” (unfa), “body_hit.wav” (insanity54).
- Drone: “DJI 3 mini Pro” (wishmaster88, Sketchfab, CC BY 4.0), vereenvoudigd; staat in het spel voor Pauls DJI Mini 2.
- Vissen via Sketchfab (CC BY 4.0): “Wels catfish” (faerbogdan99), “Bream (Abramis Brama)” en “Zander (Sander lucioperca)” (Nullifiedit), “Common Roach” (robert.meier.art); verkleind.
- Lucht en texturen van Poly Haven (CC0): HDRI *Kloofendal 48d Partly Cloudy (Pure Sky)*, texturen *sparse_grass*, *river_small_rocks*, *brown_mud_rocks_01*.
- three.js (MIT).

Zelf gebouwd en nog grof: de belly boat, de drone, de beverratten, het schepnet, het huis en de bomen.
