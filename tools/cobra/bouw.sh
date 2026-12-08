#!/bin/bash
# De cobra (Bob 7-12: "In Fatbike Sniper kun je cobra's gooien ... die wil ik ook"). Het model komt uit Fatbike Sniper
# (assets/wapens/cobra.glb = "Dynamite stick" van bumstrum, https://sketchfab.com/3d-models/e245f8dd8c3342b594ed12aded20052e, CC BY 4.0)
# en wordt hier op ware grootte gezet (koker 10 cm, zie maak.py).   tools/cobra/bouw.sh [fatbike-cobra.glb]
set -e; cd "$(dirname "$0")/../.."; GT=/root/tools/homo-assets/node_modules/.bin/gltf-transform; B=${TMPDIR:-/tmp}/cobra-bouw; mkdir -p $B assets/spullen
IN=${1:-/root/apps/fatbike-sniper/assets/wapens/cobra.glb}
$GT copy "$IN" $B/raw.glb >/dev/null 2>&1   # meshopt eruit (Blender leest dat niet)
blender -b -P tools/cobra/maak.py -- $B/raw.glb $B/cobra.glb 2>&1 | grep -E "KLAAR|Error|Trace" || true
$GT resize $B/cobra.glb $B/cobra-r.glb --width 512 --height 512 >/dev/null; $GT webp $B/cobra-r.glb $B/cobra-w.glb >/dev/null; $GT meshopt $B/cobra-w.glb assets/spullen/cobra.glb --level medium >/dev/null
ls -la assets/spullen/cobra.glb
