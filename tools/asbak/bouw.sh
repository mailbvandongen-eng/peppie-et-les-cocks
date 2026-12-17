#!/bin/sh
# sh tools/asbak/bouw.sh <werkmap> <node_modules met @gltf-transform, meshoptimizer, sharp>
# asbak (5-12, groep D) met de bouwsteen tools/bouwstenen/draai.py (spec tools/asbak/asbak.json); meshopt (optimaliseer.mjs: de lege knopen blijven) -> assets/spullen/asbak.glb
set -e
W="$1"; BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"; mkdir -p "$W" assets/spullen
"$BLENDER" -b --factory-startup -P tools/bouwstenen/draai.py -- tools/asbak/asbak.json "$W/asbak-ruw.glb" 2>&1 | grep -E "MAAT|Error|Traceback" || true
GLTF_NM="$2" node tools/portofoon/optimaliseer.mjs "$W/asbak-ruw.glb" assets/spullen/asbak.glb | grep -v -E "prune|quantize"
