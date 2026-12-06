#!/bin/sh
# sh tools/kledingrek/bouw.sh <werkmap> <node_modules met @gltf-transform, meshoptimizer en sharp>
# Rijdend kledingrek met spijkerbroeken (wachtrij nr. 24, 6-12): denimatlas met code (denim.py), rek + losse broek in Blender
# (kledingrek.py), meshopt + webp (optimaliseer.mjs: de lege knopen blijven) en KTX2 -> assets/kleding/kledingrek.glb, assets/kleding/spijkerbroek.glb
set -e
W="$1"; BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"; mkdir -p "$W" assets/kleding
python tools/kledingrek/denim.py tools/kledingrek/kledingrek.json "$W/denim.png" "$W/denim-los.png"
"$BLENDER" -b --factory-startup -P tools/kledingrek/kledingrek.py -- tools/kledingrek/kledingrek.json "$W/denim.png" "$W/denim-los.png" "$W/kledingrek-ruw.glb" "$W/spijkerbroek-ruw.glb" 2>&1 | grep -E "MAAT|Error|Traceback|rror:|line [0-9]" || true
for n in kledingrek spijkerbroek; do
  GLTF_NM="$2" node tools/portofoon/optimaliseer.mjs "$W/$n-ruw.glb" assets/kleding/$n.glb | grep -v -E "prune|quantize"
  GLTF_TRANSFORM="$2" node tools/ktx2/omzetten.mjs assets/kleding/$n.glb | tail -1
done
