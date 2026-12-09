# Maatschets Pont sur le Lot de Castelmoron-sur-Lot (9-12)

Alle getallen staan in `maten.py` (met bron en ± per maat); dit is de uitleg. Meters, hoogtes in m IGN69 (NGF).
Gemeten uit de LiDAR HD-puntenwolk (dalle 0500_6370, vlucht 10-08-2021), de IGN-luchtfoto, RGE ALTI en fr.wikipedia;
vormen nagekeken op zes Commons-foto's (MOSSOT, 2014) en drie Panoramax-straatbeelden (mei 2025), alleen als referentie.

## Wat het is

D13 (rue du 11-Novembre) tussen Le Temple-sur-Lot (zuid, linkeroever) en Castelmoron-sur-Lot (noord, rechteroever), ± 500 m
ten noordwesten van de Barrage du Temple. Christiani & Nielsen, 1931-33; Patrimoine du XXe siècle (2007).
Middenoverspanning: boogbrug met opgehangen dek ("bow-string"): twee betonnen bogen, 120 m tussen de scharnieren, het dek hangt aan
schuine stalen stangen; de randliggers nemen de horizontale duw van de bogen op. Onder het dek lopen de bogen als schuine poten door
naar een voet op de oever. Zijoverspanningen 26 m (zuid) en 12 m (noord) op portalen van kolommen; totaal 158 m.

**Let op**: de brug loopt bijna noord-zuid (koers 18,8°), niet west-oost. De aansluitpunten heten daarom `weg-zuid` en `weg-noord`
(de opdracht noemde ze `weg-west` en `weg-oost`).

## Assenstelsel van het model

- **Oorsprong**: midden tussen de bogen, recht onder de boogtop, op **y = 0 = 30,60 m** (het benedenpeil van de dam, zodat de rivier onder
  dam en brug één vlak kan zijn). De weg ligt op de top op y = +11,90, de bovenkant van de bogen op +29,28.
- **+X** langs de brug naar het noorden (Castelmoron), **+Y** omhoog, **+Z** dwars naar het oosten (bovenstrooms; de Lot stroomt hier naar het WNW).
- **Plaats in het spel**: oorsprong op spel-x **−1302,15**, spel-z **−1524,07** (44,395650 N, 0,494144 O), `rotation.y = +1,2427` rad (71,2°).
  `maten.naar_spel(X, Z)` rekent elk punt om. Ten opzichte van de dam: **8,60 m lager** dan het stuwmeervlak (dam-y 0 = 39,20 m).

## Peilen

| peil | m IGN69 | model-y | bron | ± |
|---|---|---|---|---|
| y = 0 (gekozen) | 30,60 | 0 | benedenpeil dam (LiDAR 30,1–30,4 vlak onder de stuw) | 0,7 |
| water onder de brug, LiDAR 10-08-2021 | 29,54 | −1,06 | 240 waterpunten bij de zuidoever | 0,1 |
| water, RGE ALTI | 30,9 | +0,3 | altimetrie-API op de rivier | 0,3 |
| weg, top (X 0) | 42,50 | 11,90 | LiDAR, verticale boog −0,000211·X² | 0,05 |
| weg bij de landhoofden (X −86 / +73) | 40,94 / 41,38 | | LiDAR | 0,1 |
| bovenkant bogen (sleutel) | 59,88 | 29,28 | LiDAR, parabool door ± 2500 punten (rest 0,07) | 0,05 |

Wikipedia zegt "de weg ligt 9,78 m boven de Lot": 42,50 − 9,78 = 32,72, dat is 2–3 m hoger dan elk gemeten water. Waarschijnlijk een ander peil
(hoogwater) of de onderkant van het dek. Wij houden de LiDAR aan.

## Maten: echt tegen model

| onderdeel | echt (bron) | model | ± |
|---|---|---|---|
| lengte | 158 m (WIKI) | 158,9 (landhoofd tot landhoofd, wegdekpunten) | 0,5 |
| overspanningen | 26 + 120 + 12 (WIKI) | 26,0 + 120,0 + 12,9 | 0,5 |
| afstand randliggers / bogen | 8 m (WIKI) | 7,8 hart op hart (LiDAR −4,0 / +3,9) | 0,15 |
| dek | — | 9,3 breed; rijbaan 6,5; trottoirs 0,85 op +0,25 | 0,2 |
| balustrade | — | 1,15 boven de weg, palen om 2,6 m, 7 boogjes per vak | 0,05 / 0,3 |
| boog, dikte × hoogte | 1,0 × 1,20 (sleutel) … 1,50 (scharnier) (WIKI) | idem | — |
| boog, pijl boven de weg | — | 17,4 (bovenkant) | 0,1 |
| boogvorm | "funiculair" (WIKI) | parabool, op X ±60 bovenkant 42,85 | 0,1 |
| vrije hoogte onder het windverband | 5,50 (WIKI) | ± 5,6 onder de buitenste dwarsbalk (X ±48,5) | 0,3 |
| windverband | K-vakwerk (WIKI) | 15 dwarsbalken (LiDAR, X 0, ±7,6 … ±48,5) met schoren om en om | 0,4 |
| hangstangen | schuin, gepatenteerd (WIKI) | 15 knopen per kant om 7,5 m, elk een V van twee stangen naar X ± 3,0 | 1 (geteld op foto) |
| poten | — | van het scharnier naar de voet op (−70,9; 35,4) en (72,6; 33,5) | 0,5 |
| portalen zijoverspanningen | — | X −66,5 / −73,0 / −79,5 en +66,3, kolommen 0,8 | **1,5 (geschat, foto)** |
| lantaarns | — | 5 per kant om 20 m, kap 4,6 boven de weg | 0,5 / 0,2 |
| rivier | — | 87 m breed (X −32 … +55) | 1 |

## Zeker / geschat

Zeker (LiDAR, ± 0,1–0,5): ligging en richting, wegprofiel, boogvorm en -top, afstand van de bogen, dwarsbalken, lantaarns, poten, einden van het dek.
Geschat (foto, ± 15–30 %): aantal en schuinte van de hangstangen, plaats van de portalen onder de zijoverspanningen, de hoogte van de randligger,
de vorm van de balustradeboogjes, de landhoofden (diepte), alles onder het dek. De blauwe gasleiding langs de westkant is niet gemaakt.

## Herhalen

```
python -I tools/dam/haal_lidar.py <meetmap> 500330 500570 6369300 6369700 brug   # stukje puntenwolk (± 1,25 M punten)
python -I tools/brug/meet.py <meetmap>                                            # de getallen hierboven, plus zij.png / boven.png
python -I tools/dam/haal_ortho.py <meetmap> 44.39605 0.49395                     # luchtfoto zoom 19 (ortho19.jpg + ortho19.txt)
python -I tools/brug/terrein.py <meetmap>                                         # maaiveld voor de controlebeelden (niet voor het spel)
sh tools/brug/bouw.sh <werkmap> <node_modules>                                    # atlas, Blender pc + tel, alfa, meshopt, KTX2
TERREIN=<meetmap>/terrein.json node E:/games/slot.cjs brug -- node tools/brug/kijk.cjs <uitmap> [pc|tel]
python -I tools/dam/vergelijk.py <uitmap> <blad.jpg> <refmap> [oude uitmap]         # refmap: fotos/c1.jpg, c4.jpg, p182..186.jpg, ortho19.jpg
```
