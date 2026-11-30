#!/bin/sh
# sh tools/livescope/bouw.sh <werkmap> [node_modules met @gltf-transform, meshoptimizer, sharp]   (vanuit de spelmap)
# Bouwt de Garmin LiveScope-assets in Blender en zet ze geoptimaliseerd (meshopt, webp, lege knopen blijven) in assets/elektronica/.
# De atlas komt uit tools/livescope/textuur.py (alleen opnieuw draaien als de productfoto's of de kleuren veranderen).
set -e
BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
NM="${2:-${GLTF_NM}}"
"$BLENDER" -b -P tools/livescope/livescope.py -- "$1" 2>&1 | grep -E "MAAT|KABEL|Error|Traceback|klaar|  File|line "
mkdir -p assets/elektronica
for f in gls10 lvs32 lvs34 kabel-transducer-lvs32 kabel-transducer-lvs34 kabel-stroom kabel-netwerk kabel-netwerk-adapter livescope-set livescope-plus-set; do
  GLTF_NM="$NM" node tools/portofoon/optimaliseer.mjs "$1/$f.glb" assets/elektronica/$f.glb | grep -v prune
done
# lichte uitvoering voor de telefoon (R17: de sets hebben meer dan 20.000 driehoeken)
for f in livescope-set livescope-plus-set; do
  GLTF_NM="$NM" node tools/livescope/telefoon.mjs assets/elektronica/$f.glb assets/elektronica/$f.tel.glb | grep -v prune
done
