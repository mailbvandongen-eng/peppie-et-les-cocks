#!/bin/sh
# sh tools/helikopter/bouw.sh <werkmap> <node_modules met @gltf-transform, meshoptimizer en sharp>
# Reddingshelikopter EC145 "Dragon" van de Sécurité Civile (wachtrij nr. 27, 6-12): atlas met code (beschildering.py),
# pc- en telefoonuitvoering in Blender (helikopter.py), meshopt + webp (optimaliseer.mjs: de lege knopen blijven) en KTX2
# -> assets/luchtvaart/helikopter.glb (pc, atlas 1024) en assets/luchtvaart/helikopter.tel.glb (telefoon en ver weg, atlas 512).
# Blender draait op lage prioriteit (nice); de KTX2-encoder doet dat zelf.
set -e
W="$1"; BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"; mkdir -p "$W" assets/luchtvaart
python tools/helikopter/beschildering.py "$W/atlas.png"
for v in pc tel; do
  nice -n 10 "$BLENDER" -b --factory-startup -P tools/helikopter/helikopter.py -- "$W/$v-ruw.glb" "$W/atlas.png" $v 2>&1 | grep -E "MAAT|Error|Traceback|rror:|line [0-9]" || true
done
GLTF_NM="$2" node tools/portofoon/optimaliseer.mjs "$W/pc-ruw.glb" assets/luchtvaart/helikopter.glb | grep -v -E "prune|quantize"
GLTF_NM="$2" node tools/portofoon/optimaliseer.mjs "$W/tel-ruw.glb" assets/luchtvaart/helikopter.tel.glb | grep -v -E "prune|quantize"
GLTF_TRANSFORM="$2" node tools/ktx2/omzetten.mjs assets/luchtvaart/helikopter.glb | tail -1
KTX2_SCHAAL_KLEUR=0.5 GLTF_TRANSFORM="$2" node tools/ktx2/omzetten.mjs assets/luchtvaart/helikopter.tel.glb | tail -1
ls -la assets/luchtvaart/helikopter*.glb
