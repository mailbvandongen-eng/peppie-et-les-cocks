#!/bin/sh
# sh tools/uexpress/bouw.sh <werkmap> <node_modules met @gltf-transform, meshoptimizer en sharp> <meetmap met ortho19.jpg/.txt>
# U Express Castelmoron-sur-Lot (9-12): atlas + glas.png + binnen.png (interieur-atlas voor de knoop 'binnen-vast', ronde 4) (beschildering.py: ambientCG CC0 CorrugatedSteel005, Asphalt012, Concrete034, Grass001;
# het dak uit de IGN-luchtfoto), Blender (winkel.py) als pc- en telefoonuitvoering, meshopt (tools/portofoon/optimaliseer.mjs: lege knopen
# blijven) en KTX2 (tools/ktx2/omzetten.mjs) -> assets/winkels/uexpress-castelmoron.glb (pc, atlas 1024) en .tel.glb (atlas 512).
# Meetmap: python -I tools/dam/haal_ortho.py <meetmap> 44.40140 0.49965. Blender op lage prioriteit (nice), één tegelijk.
# Daarna: node E:/games/slot.cjs uexpress -- node tools/uexpress/kijk.cjs <map>
set -e
W="$1"; NM="$2"; MEET="$3"; BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"; mkdir -p "$W" assets/winkels
for n in CorrugatedSteel005 Asphalt012 Concrete034 Grass001; do        # ambientCG (CC0), 1K-JPG
  [ -f "$W/$n/${n}_1K-JPG_Color.jpg" ] || { curl -sL -o "$W/$n.zip" "https://ambientcg.com/get?file=${n}_1K-JPG.zip"; mkdir -p "$W/$n"; unzip -o -q "$W/$n.zip" -d "$W/$n"; }
done
python -I tools/uexpress/beschildering.py "$W/atlas.png" "$W" "$MEET"
for v in pc tel; do
  nice -n 10 "$BLENDER" -b --factory-startup -P tools/uexpress/winkel.py -- "$W/winkel-$v-ruw.glb" "$W/atlas.png" "$W/glas.png" $v 2>&1 | grep -E "MAAT|Error|Traceback|rror:|line [0-9]" || true
done
GLTF_NM="$NM" node tools/portofoon/optimaliseer.mjs "$W/winkel-pc-ruw.glb" assets/winkels/uexpress-castelmoron.glb | grep -v -E "prune|quantize"
GLTF_NM="$NM" node tools/portofoon/optimaliseer.mjs "$W/winkel-tel-ruw.glb" assets/winkels/uexpress-castelmoron.tel.glb | grep -v -E "prune|quantize"
GLTF_TRANSFORM="$NM" node tools/ktx2/omzetten.mjs --opnieuw assets/winkels/uexpress-castelmoron.glb | tail -2
KTX2_SCHAAL_KLEUR=0.5 GLTF_TRANSFORM="$NM" node tools/ktx2/omzetten.mjs --opnieuw assets/winkels/uexpress-castelmoron.tel.glb | tail -2
# ronde 6: verhuurbusje 'U Location' (los model in assets/autos/, staat op de punten busje-1..3 van de winkel)
python -I tools/uexpress/busje_beschildering.py "$W/busje.png"
for v in pc tel; do
  nice -n 10 "$BLENDER" -b --factory-startup -P tools/uexpress/busje.py -- "$W/busje-$v-ruw.glb" "$W/busje.png" $v 2>&1 | grep -E "MAAT|Error|Traceback|rror:|line [0-9]" || true
done
GLTF_NM="$NM" node tools/portofoon/optimaliseer.mjs "$W/busje-pc-ruw.glb" assets/autos/busje-u-location.glb | grep -v -E "prune|quantize"
GLTF_NM="$NM" node tools/portofoon/optimaliseer.mjs "$W/busje-tel-ruw.glb" assets/autos/busje-u-location.tel.glb | grep -v -E "prune|quantize"
GLTF_TRANSFORM="$NM" node tools/ktx2/omzetten.mjs --opnieuw assets/autos/busje-u-location.glb | tail -2
KTX2_SCHAAL_KLEUR=0.5 GLTF_TRANSFORM="$NM" node tools/ktx2/omzetten.mjs --opnieuw assets/autos/busje-u-location.tel.glb | tail -2
ls -la assets/winkels/ assets/autos/busje-u-location*
