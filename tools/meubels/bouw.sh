#!/bin/bash
# Haalt de meubelmodellen op (Poly Haven / Sketchfab) en zet ze op maat in assets/meubels/<naam>.glb.  tools/meubels/bouw.sh [naam...]
set -e; cd "$(dirname "$0")/../.."; H=/root/tools/homo-assets; GT=$H/node_modules/.bin/gltf-transform; B=/tmp/meub; mkdir -p $B assets/meubels
namen=${@:-$(python3 -c "import json;print(' '.join(m['naam'] for m in json.load(open('tools/meubels/meubels.json'))['meubels']))")}
for n in $namen; do cfg=$(python3 -c "import json,sys;print(json.dumps([m for m in json.load(open('tools/meubels/meubels.json'))['meubels'] if m['naam']==sys.argv[1]][0]))" "$n")
  bron=$(python3 -c "import json,sys;print(json.loads(sys.argv[1])['bron'])" "$cfg"); soort=${bron%%:*}; id=${bron#*:}
  if [ $soort = ph ]; then (cd $B && python3 -I $H/fetch.py model:$id >/dev/null); IN=$B/raw/$id/$id.gltf
  else [ -f $B/sf/$id/$id.glb ] || (cd $H && python3 -I scripts/sfget.py $id $B/sf/$id >/dev/null); IN=$B/sf/$id/$id.glb; fi
  blender -b -P tools/meubels/maak.py -- $IN $B/$n.glb "$cfg" 2>&1 | grep -E "KLAAR|Error|Trace" || true
  $GT resize $B/$n.glb $B/$n-r.glb --width 1024 --height 1024 >/dev/null; $GT webp $B/$n-r.glb $B/$n-w.glb >/dev/null; $GT meshopt $B/$n-w.glb assets/meubels/$n.glb --level medium >/dev/null; done; ls -la assets/meubels
