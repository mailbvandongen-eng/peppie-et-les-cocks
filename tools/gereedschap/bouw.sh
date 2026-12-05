#!/bin/sh
# sh tools/gereedschap/bouw.sh <werkmap> [naam ...]
# Tuingereedschap (wachtrij nr. 18-22, 5-12) met de bouwsteen tools/bouwstenen/gereedschap.py: riek, schop (spade), schep, hark, schoffel.
# Houtnerf met code (hout.py, uit ambientCG Wood049, CC0); meshopt + webp (optimaliseer.mjs: de lege knopen blijven) en KTX2 -> assets/spullen/<naam>.glb
set -e
W="$1"; shift; BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"; mkdir -p "$W" assets/spullen
NAMEN="${*:-riek schop schep hark schoffel}"
python tools/gereedschap/hout.py "$W/hout.png"
for n in $NAMEN; do
  "$BLENDER" -b --factory-startup -P tools/bouwstenen/gereedschap.py -- tools/gereedschap/$n.json "$W/$n-ruw.glb" "$W/hout.png" 2>&1 | grep -E "MAAT|Error|Traceback|rror:" || true
  node tools/portofoon/optimaliseer.mjs "$W/$n-ruw.glb" assets/spullen/$n.glb | grep -v -E "prune|quantize"
  node tools/ktx2/omzetten.mjs assets/spullen/$n.glb | tail -1
done
