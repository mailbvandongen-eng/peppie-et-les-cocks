#!/bin/sh
# sh tools/marlboro/bouw.sh <werkmap> <node_modules met @gltf-transform, meshoptimizer, sharp>
# Marlboro-pakje en -slof (wachtrij nr. 12 en 13, 5-12): textuur met code (textuur.py), de doos met de bouwsteen tools/bouwstenen/doos.py,
# dan webp (tools/portofoon/optimaliseer.mjs: de lege knoop "deksel" blijft staan) en KTX2 (tools/ktx2/omzetten.mjs) -> assets/spullen/.
set -e
W="$1"; BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"; mkdir -p "$W"
python tools/marlboro/textuur.py "$W"
for n in pakje slof; do
  "$BLENDER" -b --factory-startup -P tools/bouwstenen/doos.py -- tools/marlboro/$n.json "$W/$n.png" "$W/$n-ruw.glb" 2>&1 | grep -E "MAAT|Error|Traceback"
  GLTF_NM="$2" node tools/portofoon/optimaliseer.mjs "$W/$n-ruw.glb" assets/spullen/marlboro-$n.glb | grep -v -E "prune|quantize"
  GLTF_TRANSFORM="$2" node tools/ktx2/omzetten.mjs assets/spullen/marlboro-$n.glb | tail -1
done
