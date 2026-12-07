#!/bin/sh
# sh tools/tennisbal/bouw.sh <werkmap> <node_modules met @gltf-transform, meshoptimizer, sharp>
# Tennisbal (wachtrij nr. 14, 5-12): textuur met code, bol met de bouwsteen tools/bouwstenen/bal.py, webp + KTX2 -> assets/spullen/tennisbal.glb
set -e
W="$1"; BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"; mkdir -p "$W"
python tools/tennisbal/textuur.py "$W/tennisbal.png"
"$BLENDER" -b --factory-startup -P tools/bouwstenen/bal.py -- tools/tennisbal/tennisbal.json "$W/tennisbal.png" "$W/tennisbal-ruw.glb" 2>&1 | grep -E "MAAT|Error|Traceback"
GLTF_NM="$2" node tools/portofoon/optimaliseer.mjs "$W/tennisbal-ruw.glb" assets/spullen/tennisbal.glb | grep -v -E "prune|quantize"
GLTF_TRANSFORM="$2" node tools/ktx2/omzetten.mjs assets/spullen/tennisbal.glb | tail -1
