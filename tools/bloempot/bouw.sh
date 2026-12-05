#!/bin/sh
# sh tools/bloempot/bouw.sh <werkmap> <node_modules met @gltf-transform, meshoptimizer, sharp>
# bloempot (5-12, groep D) met de bouwsteen tools/bouwstenen/draai.py (spec tools/bloempot/bloempot.json); meshopt (optimaliseer.mjs: de lege knopen blijven) -> assets/spullen/bloempot.glb
set -e
W="$1"; BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"; mkdir -p "$W" assets/spullen
"$BLENDER" -b --factory-startup -P tools/bouwstenen/draai.py -- tools/bloempot/bloempot.json "$W/bloempot-ruw.glb" 2>&1 | grep -E "MAAT|Error|Traceback" || true
GLTF_NM="$2" node tools/portofoon/optimaliseer.mjs "$W/bloempot-ruw.glb" assets/spullen/bloempot.glb | grep -v -E "prune|quantize"
