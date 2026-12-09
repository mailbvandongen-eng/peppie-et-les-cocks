#!/bin/sh
# sh tools/brug/bouw.sh <werkmap> <node_modules met @gltf-transform, meshoptimizer en sharp>
# Pont sur le Lot de Castelmoron-sur-Lot (9-12): atlas en balustradetextuur (beschildering.py, op ambientCG-beton CC0, zelfde beton als de dam),
# Blender (brug.py) als pc- en telefoonuitvoering, alfa-masker op de balustrade (alfa.mjs), meshopt (tools/portofoon/optimaliseer.mjs: lege
# knopen blijven) en KTX2 (tools/ktx2/omzetten.mjs) -> assets/bruggen/castelmoron.glb (pc, atlas 1024 x 512) en castelmoron.tel.glb (512 x 256).
# Blender draait op lage prioriteit (nice), één tegelijk. Daarna: node E:/games/slot.cjs brug -- node tools/brug/kijk.cjs <map>
set -e
W="$1"; NM="$2"; BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"; mkdir -p "$W" assets/bruggen
for n in Concrete034 Concrete043A; do                      # ambientCG (CC0), 1K-JPG
  [ -f "$W/$n/${n}_1K-JPG_Color.jpg" ] || { curl -sL -o "$W/$n.zip" "https://ambientcg.com/get?file=${n}_1K-JPG.zip"; mkdir -p "$W/$n"; unzip -o -q "$W/$n.zip" -d "$W/$n"; }
done
python -I tools/brug/beschildering.py "$W/atlas.png" "$W/balustrade.png" "$W"
for v in pc tel; do
  nice -n 10 "$BLENDER" -b --factory-startup -P tools/brug/brug.py -- "$W/brug-$v-ruw.glb" "$W/atlas.png" "$W/balustrade.png" $v 2>&1 | grep -E "MAAT|Error|Traceback|rror:|line [0-9]" || true
  GLTF_NM="$NM" node tools/brug/alfa.mjs "$W/brug-$v-ruw.glb"
done
GLTF_NM="$NM" node tools/portofoon/optimaliseer.mjs "$W/brug-pc-ruw.glb" assets/bruggen/castelmoron.glb | grep -v -E "prune|quantize"
GLTF_NM="$NM" node tools/portofoon/optimaliseer.mjs "$W/brug-tel-ruw.glb" assets/bruggen/castelmoron.tel.glb | grep -v -E "prune|quantize"
GLTF_TRANSFORM="$NM" node tools/ktx2/omzetten.mjs --opnieuw assets/bruggen/castelmoron.glb | tail -2
KTX2_SCHAAL_KLEUR=0.5 GLTF_TRANSFORM="$NM" node tools/ktx2/omzetten.mjs --opnieuw assets/bruggen/castelmoron.tel.glb | tail -2
ls -la assets/bruggen/
