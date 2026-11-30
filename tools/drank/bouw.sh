#!/bin/sh
# sh tools/drank/bouw.sh <map met de ruwe productfoto's> [tussenmap]
# Texturen -> Blender -> zes flesjes als één herhaalde mesh -> comprimeren (meshopt, webp) -> assets/drank/kronenbourg-*.glb
# Nodig: python (numpy, opencv, pillow), Blender (BLENDER), node met @gltf-transform/cli (NODE_PATH wijst naar node_modules).
set -e
HIER=$(cd "$(dirname "$0")" && pwd); SPEL=$(cd "$HIER/../.." && pwd)
FOTO=$1; TUS=${2:-$SPEL/../kronenbourg-bouw}; BLENDER=${BLENDER:-blender}; GT="node $NODE_PATH/@gltf-transform/cli/bin/cli.js"
mkdir -p "$TUS"
[ -n "$FOTO" ] && python "$HIER/kronenbourg-textuur.py" "$FOTO"
"$BLENDER" -b -P "$HIER/kronenbourg.py" -- "$TUS" | grep -E "klaar|Error|error|Traceback" || true
node "$HIER/kronenbourg-instancing.cjs" "$TUS/kronenbourg-panier-ruw.glb" "$TUS/kronenbourg-panier.glb"
for n in kronenbourg-1664-fles kronenbourg-fles kronenbourg-panier; do
  $GT optimize "$TUS/$n.glb" "$SPEL/assets/drank/$n.glb" --compress meshopt --texture-compress webp --texture-size 1024 --simplify false --join false --flatten false --instance false --palette false > /dev/null
  ls -l "$SPEL/assets/drank/$n.glb"
done
