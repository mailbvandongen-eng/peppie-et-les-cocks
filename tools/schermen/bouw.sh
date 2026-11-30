#!/bin/sh
# sh tools/schermen/bouw.sh <werkmap> <node_modules met @gltf-transform en meshoptimizer>   (vanuit de spelmap)
# Bouwt de drie Garmin-schermen in Blender en zet ze (meshopt, knopen en uv blijven) in assets/elektronica/.
set -e
BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
"$BLENDER" -b --factory-startup -P tools/schermen/schermen.py -- "$1" 2>&1 | grep -E "MAAT|Error|Traceback|  File|line "
for f in garmin-gpsmap-8410xsv garmin-gpsmap-923 garmin-echomap-plus-92sv; do
  GLTF_NM="$2" node tools/schermen/optimaliseer.mjs "$1/$f.glb" assets/elektronica/$f.glb
done
