#!/bin/bash
# Bouwt assets/spullen/onthaakmat.glb (de onthaakmat, Bob 4-12).  tools/mat/bouw.sh
# Nodig: python3 met numpy en PIL, Blender (BLENDER=pad) en gltf-transform (GT=pad, anders "npx @gltf-transform/cli").
# TMP_MAT = werkmap (de stofsimulatie wordt daar bewaard, zodat een tweede keer snel gaat).
set -e; cd "$(dirname "$0")/../.."
BLENDER=${BLENDER:-blender}; GT=${GT:-npx @gltf-transform/cli}; T=${TMP_MAT:-${TMPDIR:-/tmp}/onthaakmat}; mkdir -p "$T"
python3 tools/mat/textuur.py
"$BLENDER" -b -P tools/mat/onthaakmat.py -- "$T/ruw.glb" --cache "$T/cache" 2>&1 | grep -E "stof|driehoeken|relief|Error|Traceback|klaar" || true
# de stof-texturen 1024 webp; het lint houdt zijn 4096 px (anders zijn de cm-streepjes weg)
# geen meshopt: dat maakt de punten tot gehele getallen met een schaal op de knoop, en het spel rekent zelf met de punten (het oprollen)
$GT webp "$T/ruw.glb" assets/spullen/onthaakmat.glb >/dev/null
ls -la assets/spullen/onthaakmat.glb
