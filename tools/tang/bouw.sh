#!/bin/bash
# Bouwt assets/spullen/onthaaktang.glb (de lange onthaaktang, Bob 4-12).  tools/tang/bouw.sh
# Nodig: de Sketchfab-sleutel (tools/haal.mjs), Blender (BLENDER=pad) en gltf-transform (GT=pad, anders "npx @gltf-transform/cli").
set -e; cd "$(dirname "$0")/../.."
BLENDER=${BLENDER:-blender}; GT=${GT:-npx @gltf-transform/cli}; T=${TMPDIR:-/tmp}/onthaaktang; mkdir -p "$T"
[ -f "$T/bron.glb" ] || node tools/haal.mjs ee043caa829e40fd9e17767d624b57db "$T/bron.glb"
"$BLENDER" -b -P tools/tang/tang.py -- "$T/bron.glb" "$T/ruw.glb" 2>&1 | grep -E "TANG|Error|Traceback" || true
$GT resize "$T/ruw.glb" "$T/klein.glb" --width 512 --height 512 >/dev/null
$GT webp "$T/klein.glb" assets/spullen/onthaaktang.glb >/dev/null
ls -la assets/spullen/onthaaktang.glb
