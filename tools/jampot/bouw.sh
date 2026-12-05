#!/bin/sh
# sh tools/jampot/bouw.sh <werkmap> <node_modules met @gltf-transform, meshoptimizer, sharp>
# Lege en volle jampot (wachtrij nr. 16 en 17, 5-12) met de bouwsteen tools/bouwstenen/pot.py; het etiket met code (etiket.py);
# webp (optimaliseer.mjs: lege knopen "deksel" en "rand" blijven staan) en KTX2 -> assets/eten/jampot-leeg.glb, jampot-vol.glb
set -e
W="$1"; BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"; mkdir -p "$W" assets/eten
python tools/jampot/etiket.py "$W/etiket.png"
"$BLENDER" -b --factory-startup -P tools/bouwstenen/pot.py -- tools/jampot/jampot-leeg.json "$W/jampot-leeg-ruw.glb" 2>&1 | grep -E "MAAT|Error|Traceback"
"$BLENDER" -b --factory-startup -P tools/bouwstenen/pot.py -- tools/jampot/jampot-vol.json "$W/jampot-vol-ruw.glb" "$W/etiket.png" 2>&1 | grep -E "MAAT|Error|Traceback"
for n in jampot-leeg jampot-vol; do
  GLTF_NM="$2" node tools/portofoon/optimaliseer.mjs "$W/$n-ruw.glb" assets/eten/$n.glb | grep -v -E "prune|quantize"
done
GLTF_TRANSFORM="$2" node tools/ktx2/omzetten.mjs assets/eten/jampot-vol.glb | tail -1
