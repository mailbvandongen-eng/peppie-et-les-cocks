# Karperboot van Lot Experience: bronnen

Lot Experience (Wouter Koziolek en Kiek Bos, Le Temple-sur-Lot) verhuurt karperboten op de Lot, voor een week, twee vissers per boot.
Ze hebben twee soorten boten (bron: lotexperience.com/en/prices/, vraag "What is the difference between a Luxe XL and an Alu Shark boat?"):

| Boot | Wat de bron zegt | Bron |
|------|------------------|------|
| **Alu Shark** (nagebouwd) | Eigen ontwerp van Lot Experience, gebouwd in 2024 ("we built our latest creation in 2024: the Alu Shark Boats", "strong V-shaped hull, professional Autocad design"). Aluminium, "7m long and 2.5m wide", "Extra wide boat - 2.54m wide", "Extra high tent - 1.95m high", groot achterdek, zonnescherm/regenkap, warme buitendouche, ingebouwde brandstoftank, keuken met grote koelkast, 2 bedden in de lengte, 2 luiken, 2 stoelen, 2 rodpods, 2 schijfankers, opblaasbare bijboot met elektromotor en fishfinder. | https://lotexperience.com/en/the-carpboats/ |
| Luxe XL | Samen met Arynboats ontwikkeld (vier boten), aluminium, groot achterdek, hoge tent, keuken met koelkast, 2 bedden in de lengte. Op de foto's: donkergroene tent, traanplaat. | https://lotexperience.com/en/the-carpboats/ |

## Wat de foto's laten zien (Alu Shark)

- Romp: blank (ongeverfd) aluminium, licht en mat; rechte, bijna verticale zijwanden; stompe boeg die schuin oploopt (trailerfoto).
- Tent: lichtgrijs doek op een aluminium frame over de voorste ± 45 % van de romp; achter open (opgerold zeil), voorstuk lager met een zonnepaneel erop (drone-foto's), ramen voorin (trailerfoto).
- Gangboorden langs de tent met een rij donkere sleuven in de zijkant (drone-foto schuin).
- Achterdek met zwarte rubber matten (vierkante tegels) en twee aluminium luiken.
- Spiegel: laag, met twee zwemplateaus erachter (aluminium, twee zwarte antislipstroken per plateau), daartussen de motor.
- Motor: buitenboord, grijze **Yamaha** met helmstok (naam leesbaar op de kap, foto 2 en de Luxe XL-foto); op foto 3 staat een **6** op de kap, dus waarschijnlijk een 6 pk (F6). Niet elektrisch; de bijboot heeft wel een elektromotor.
- Rodpods (hengelsteunen) op de hoeken van het achterdek; die zitten niet in het model (het spel heeft eigen hengels).

## Maten

| Maat | Waarde | Herkomst |
|------|--------|----------|
| Breedte | 2,54 m | site |
| Stahoogte tent | 1,95 m boven de vloer | site |
| Lengte | site: "7 m"; gemeten **5,4 m romp + 0,85 m plateaus** | drone-foto recht van boven (breedte 2,54 m = 157 px, romp 335 px, plateaus 52 px); trailerfoto met een VW Amarok (5,25 m) ernaast: romp ± 5,1-5,5 m |
| Hoogte romp | ± 0,88 m | trailerfoto (± 120 px bij 136 px/m) |
| Gekozen | romp 5,50 m, over alles 6,35 m, 2,56 m breed, tent 2,40 m boven de kiel | |

Het verschil met "7 m" van de site is niet opgelost; misschien telt de site de motor of de bijboot mee. Vraag aan Paul of de verhuurder.

## Referentiebeelden (lokaal, `ref/lot-experience/`, niet in git)

1. `1-alu-shark-drone-schuin.jpg` — https://lotexperience.com/wp-content/uploads/2024/01/Alu-Shark-carp-boat-1630x860.jpg
2. `2-alu-shark-achter.jpg` — https://lotexperience.com/wp-content/uploads/2024/01/Alu-Shark-karperboot-1630x860.jpg
3. `3-alu-shark-zijkant-sluis.jpg` — https://lotexperience.com/wp-content/uploads/2024/01/Bootvissen-op-de-Lot-Alu-Shark-1630x860.jpg
4. `4-alu-shark-trailer-profiel.jpg` — https://lotexperience.com/wp-content/uploads/2025/01/Traileren-hoge-stuwstukken-van-rivier-de-lot-karpervissen-scaled-e1737101498400.jpg
   (recht van boven, voor de maten: https://lotexperience.com/wp-content/uploads/2024/01/Karpervissen-op-de-Lot-met-de-boot-1630x860.jpg)

Foto's © Lot Experience; alleen als referentie gebruikt, niet in het spel.

## Waarom zelf gebouwd

Gezocht op Sketchfab (downloadbaar, CC0/CC-BY; zoektermen aluminium/aluminum boat, jon boat, carp boat, work boat, fishing boat, pontoon, flat bottom,
punt, skiff, boat tent, landing craft) en de vrije bronnen uit CLAUDE.md (Poly Haven, Kenney, Quaternius: geen werkboten). Niets heeft deze vorm:
de dichtstbijzijnde (Xstream 4.20 m fishing boat, CC-BY, 750.000 driehoeken) is een kleine open V-boot zonder tent, plateaus of achterdek.
Dus nagebouwd in Blender 5.3 (`karperboot.py`) naar de foto's, met echte texturen van ambientCG (CC0):
Metal011 (aluminium), Rubber004 (dekmatten), Fabric030 (tentdoek, kussens), SolarPanel003 (zonnepaneel), DiamondPlate008A (keukenblok).
De kleuren zijn met `tex.py` naar de foto's gezet.
