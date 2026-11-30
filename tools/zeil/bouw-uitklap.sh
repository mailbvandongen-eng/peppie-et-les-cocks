#!/bin/bash
# Bouwt assets/spullen/afdekzeil-uitklap.glb: het witte afdekzeil dat je in het spel uitklapt en weer opvouwt.
#   tools/zeil/bouw-uitklap.sh [--test]
# Nodig: Blender (BLENDER=pad, anders "blender") en gltf-transform (GT=pad, anders "npx @gltf-transform/cli").
# TMP_ZEIL = werkmap (de stofsimulatie van het reliëf wordt daar bewaard, zodat een tweede keer snel gaat).
set -e; cd "$(dirname "$0")/../.."
BLENDER=${BLENDER:-blender}; GT=${GT:-npx @gltf-transform/cli}; T=${TMP_ZEIL:-${TMPDIR:-/tmp}/zeil-uitklap}; mkdir -p "$T"
"$BLENDER" -b -P tools/zeil/afdekzeil-uitklap.py -- "$T/ruw.glb" --cache "$T/cache" "$@" 2>&1 | grep -E "TEST|driehoeken|beweging|relief|Error|Traceback|klaar" || true
# Niet "optimize": dat gooit sleutels weg met een marge van 1e-4, en dan schuiven de 80 lagen van het pak (0,35 mm uit elkaar)
# door elkaar. Dus stap voor stap: sleutels opruimen met een marge van 1e-7, texturen 1024 webp, meshopt (zonder filters).
$GT resample "$T/ruw.glb" "$T/a.glb" --tolerance 0.0000001 >/dev/null
$GT resize "$T/a.glb" "$T/b.glb" --width 1024 --height 1024 >/dev/null
$GT webp "$T/b.glb" "$T/c.glb" >/dev/null
$GT meshopt "$T/c.glb" assets/spullen/afdekzeil-uitklap.glb --level medium >/dev/null
ls -la assets/spullen/afdekzeil-uitklap.glb
