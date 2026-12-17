#!/bin/sh
# sh tools/eierdoos/bouw.sh <werkmap> <node_modules met @gltf-transform, meshoptimizer, sharp>
# Eierdoos met 6 eieren (wachtrij nr. 15, 5-12) -> assets/eten/eierdoos.glb (webp, dan KTX2)
set -e
W="$1"; BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"; mkdir -p "$W" assets/eten
python tools/eierdoos/textuur.py "$W/pulp.png"
"$BLENDER" -b --factory-startup -P tools/eierdoos/eierdoos.py -- "$W/pulp.png" "$W/eierdoos-ruw.glb" 2>&1 | grep -E "MAAT|Error|Traceback"
GLTF_NM="$2" node tools/portofoon/optimaliseer.mjs "$W/eierdoos-ruw.glb" assets/eten/eierdoos.glb | grep -v -E "prune|quantize"
GLTF_TRANSFORM="$2" node tools/ktx2/omzetten.mjs assets/eten/eierdoos.glb | tail -1
