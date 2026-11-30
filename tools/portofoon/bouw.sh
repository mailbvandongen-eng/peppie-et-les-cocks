#!/bin/sh
# sh tools/portofoon/bouw.sh <werkmap> <node_modules met @gltf-transform, meshoptimizer, sharp>   (vanuit de spelmap)
# Bouwt de drie Alecto-assets in Blender en zet ze geoptimaliseerd in assets/spullen/.
set -e
BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
"$BLENDER" -b -P tools/portofoon/alecto-fr300oe.py -- "$1" 2>&1 | grep -E "MAAT|SNOER|Error|Traceback|klaar|  File|line "
for f in alecto-fr300oe alecto-fr300oe-lader alecto-fr300oe-set; do
  GLTF_NM="$2" node tools/portofoon/optimaliseer.mjs "$1/$f.glb" assets/spullen/$f.glb | grep -v prune
done
# lichte uitvoering voor de telefoon (R17: de set heeft meer dan 20.000 driehoeken)
GLTF_NM="$2" node tools/livescope/telefoon.mjs assets/spullen/alecto-fr300oe-set.glb assets/spullen/alecto-fr300oe-set.tel.glb | grep -v prune
