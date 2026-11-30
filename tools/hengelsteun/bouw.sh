#!/bin/sh
# sh tools/hengelsteun/bouw.sh <werkmap> <node_modules met @gltf-transform, meshoptimizer, sharp>   (vanuit de spelmap)
# Bouwt de vier assets voor de hengels op de kant in Blender en zet ze gecomprimeerd (meshopt) in assets/hengels/.
# Lege knopen (punt, rust-achter, rust-voor, klem, bel-1/-2, led, op-hengel) blijven staan (tools/portofoon/optimaliseer.mjs).
set -e
BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
"$BLENDER" -b -P tools/hengelsteun/hengelsteunen.py -- "$1" 2>&1 | grep -E "MAAT|KNOOP|Error|Traceback|klaar|  File|line "
for f in sand-spike ragot-steun bigbells madcat-mcl; do
  GLTF_NM="$2" node tools/portofoon/optimaliseer.mjs "$1/$f.glb" assets/hengels/$f.glb | grep -v prune
done
