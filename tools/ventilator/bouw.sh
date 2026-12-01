#!/bin/sh
# sh tools/ventilator/bouw.sh <werkmap met Plastic010_1K-JPG_*.jpg (ambientCG, CC0)> <node_modules met @gltf-transform, meshoptimizer, sharp>
# Bouwt de Clatronic-tafelventilator (vol en telefoon) met KTX2 in assets/elektronica/.
set -e
W="$1"; BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
for t in "" tel; do f=ventilator${t:+.tel}
  "$BLENDER" -b -P tools/ventilator/ventilator.py -- "$W" "$W/$f-ruw.glb" $t 2>&1 | grep -E "MAAT|Error|Traceback"
  GLTF_NM="$2" node tools/ventilator/rust.mjs "$W/$f-ruw.glb" "$W/$f-r.glb"
  GLTF_NM="$2" node tools/portofoon/optimaliseer.mjs "$W/$f-r.glb" assets/elektronica/$f.glb | grep -v -E "prune|quantize"
  node tools/ktx2/omzetten.mjs assets/elektronica/$f.glb | tail -1; done
