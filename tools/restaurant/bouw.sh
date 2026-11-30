#!/bin/sh
# sh tools/restaurant/bouw.sh <werkmap> <node_modules met @gltf-transform, meshoptimizer, sharp>   (vanuit de spelmap)
# Restaurantbelletje en menukaart voor de picknicktafel, met KTX2 (tools/ktx2/omzetten.mjs) zoals de andere assets.
# Nodig in <werkmap>: Paper002_1K-JPG_Color.jpg (ambientCG, CC0) en oak_diff.jpg, oak_nor_gl.jpg, oak_rough.jpg (Poly Haven oak_veneer_01, 1k, CC0).
set -e
W="$1"; BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
[ -f "$W/bel-bron.glb" ] || node tools/haal.mjs cc21b304c4bb4750bdde7a8fb538b116 "$W/bel-bron.glb"   # "Desk Bell", clintonabbott.art, CC BY
"$BLENDER" -b -P tools/restaurant/bel.py -- "$W/bel-bron.glb" "$W/bel.glb" 2>&1 | grep -E "MAAT|Error|Traceback"
GLTF_NM="$2" node tools/portofoon/optimaliseer.mjs "$W/bel.glb" assets/spullen/bel.glb | grep -v -E "prune|quantize"
node tools/ktx2/omzetten.mjs assets/spullen/bel.glb | tail -1
python tools/restaurant/menukaart-tekst.py "$W/Paper002_1K-JPG_Color.jpg" "$W/menu.png" "$W/papier.png"
"$BLENDER" -b -P tools/restaurant/menukaart.py -- "$W/menu.png" "$W/papier.png" "$W" "$W/menukaart.glb" 2>&1 | grep -E "MAAT|Error|Traceback"
# geen optimaliseer.mjs: die verkleint naar 1024 x 1024, en de tekst heeft 1024 x 2048 nodig om scherp te blijven
cp "$W/menukaart.glb" assets/spullen/menukaart.glb; node tools/ktx2/omzetten.mjs assets/spullen/menukaart.glb | tail -1; node tools/ktx2/meshopt.mjs assets/spullen/menukaart.glb
cp "$W/menukaart.glb" assets/spullen/menukaart.tel.glb
KTX2_SCHAAL_KLEUR=0.5 KTX2_SCHAAL_NORMAL=0.5 KTX2_SCHAAL_RUWHEID=0.5 node tools/ktx2/omzetten.mjs assets/spullen/menukaart.tel.glb | tail -1; node tools/ktx2/meshopt.mjs assets/spullen/menukaart.tel.glb
