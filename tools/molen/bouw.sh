#!/bin/sh
# sh tools/molen/bouw.sh <werkmap> <node_modules met @gltf-transform, meshoptimizer, sharp>   (vanuit de spelmap)
# Bouwt de Penn Spinfisher VII 6500 (vol en .tel = telefoon) in Blender en zet ze geoptimaliseerd in assets/hengels/.
set -e
BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
python tools/molen/maak_opdruk.py
"$BLENDER" -b -P tools/molen/penn-spinfisher.py -- "$1" 2>&1 | grep -E "MAAT|Error|Traceback|klaar|  File|line "
mkdir -p assets/hengels
for f in penn-spinfisher penn-spinfisher.tel; do
  GLTF_NM="$2" node tools/portofoon/optimaliseer.mjs "$1/$f.glb" assets/hengels/$f.glb | grep -v prune
done
