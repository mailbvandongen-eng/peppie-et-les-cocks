#!/bin/bash
# Bouwt assets/boten/stalen-bootje.glb: Blender-script -> webp-texturen (512 px) -> meshopt.   tools/stalenbootje/bouw.sh
# GT = gltf-transform (npm @gltf-transform/cli); BLENDER = pad naar Blender 5.3.
set -e; cd "$(dirname "$0")/../.."
BLENDER=${BLENDER:-"C:/Program Files/Blender Foundation/Blender 5.3/blender.exe"}; GT=${GT:-gltf-transform}; T=${TMPDIR:-/tmp}/stalenbootje; mkdir -p $T
"$BLENDER" -b -P tools/stalenbootje/stalenbootje.py -- $T/ruw.glb 2>&1 | grep -E "MAAT|KLAAR|Error|Trace" || true
$GT webp $T/ruw.glb $T/w.glb >/dev/null; $GT meshopt $T/w.glb assets/boten/stalen-bootje.glb --level medium >/dev/null
ls -la assets/boten/stalen-bootje.glb
