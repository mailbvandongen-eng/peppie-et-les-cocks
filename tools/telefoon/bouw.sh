#!/bin/sh
# sh tools/telefoon/bouw.sh <werkmap> <node_modules met @gltf-transform, meshoptimizer, sharp>
# Vaste telefoon Socotel S63 (wachtrij nr. 23, 5-12): nummerring met code (kiesschijf.py), toestel + losse hoorn in Blender (telefoon.py),
# meshopt + webp (optimaliseer.mjs: de lege knopen blijven) en KTX2 -> assets/binnen/telefoon.glb, assets/binnen/telefoon-hoorn.glb
set -e
W="$1"; BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"; mkdir -p "$W" assets/binnen
python tools/telefoon/kiesschijf.py "$W/nummers.png"
"$BLENDER" -b --factory-startup -P tools/telefoon/telefoon.py -- "$W/telefoon-ruw.glb" "$W/hoorn-ruw.glb" "$W/nummers.png" 2>&1 | grep -E "MAAT|Error|Traceback" || true
GLTF_NM="$2" node tools/portofoon/optimaliseer.mjs "$W/telefoon-ruw.glb" assets/binnen/telefoon.glb | grep -v -E "prune|quantize"
GLTF_NM="$2" node tools/portofoon/optimaliseer.mjs "$W/hoorn-ruw.glb" assets/binnen/telefoon-hoorn.glb | grep -v -E "prune|quantize"
GLTF_TRANSFORM="$2" node tools/ktx2/omzetten.mjs assets/binnen/telefoon.glb | tail -1
