#!/bin/sh
# sh tools/dam/bouw.sh <werkmap> <node_modules met @gltf-transform, meshoptimizer en sharp>
# Barrage du Temple, ronde 2 en 3 (9-12): atlas (beschildering.py, op ambientCG-beton CC0), vier onderdelen in Blender (dam.py), elk als
# pc- en telefoonuitvoering, meshopt (tools/portofoon/optimaliseer.mjs: de lege knopen blijven) en KTX2
# -> assets/dam/dam.glb (pc, atlas 1024) en dam.tel.glb (telefoon en ver weg, atlas 512), met de knopen stuw, centrale, sluis en oevers
# (ronde 4: eerst vier losse bestanden met elk een eigen kopie van de atlas; nu één).
# Blender draait op lage prioriteit (nice), één tegelijk; de KTX2-encoder doet dat zelf. Daarna: node E:/games/slot.cjs dam -- node tools/dam/kijk.cjs <map>
set -e
W="$1"; NM="$2"; BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"; mkdir -p "$W" assets/dam
for n in Concrete034 Concrete043A; do                      # ambientCG (CC0), 1K-JPG
  [ -f "$W/$n/${n}_1K-JPG_Color.jpg" ] || { curl -sL -o "$W/$n.zip" "https://ambientcg.com/get?file=${n}_1K-JPG.zip"; mkdir -p "$W/$n"; unzip -o -q "$W/$n.zip" -d "$W/$n"; }
done
python -I tools/dam/beschildering.py "$W/atlas.png" "$W"
d=dam                                                         # ronde 4: één bestand (de vier delen als knopen) = één atlas in het geheugen
for v in pc tel; do
  nice -n 10 "$BLENDER" -b --factory-startup -P tools/dam/dam.py -- "$W/$d-$v-ruw.glb" "$W/atlas.png" $d $v 2>&1 | grep -E "MAAT|Error|Traceback|rror:|line [0-9]" || true
done
GLTF_NM="$NM" node tools/portofoon/optimaliseer.mjs "$W/$d-pc-ruw.glb" assets/dam/$d.glb | grep -v -E "prune|quantize"
GLTF_NM="$NM" node tools/portofoon/optimaliseer.mjs "$W/$d-tel-ruw.glb" assets/dam/$d.tel.glb | grep -v -E "prune|quantize"
GLTF_TRANSFORM="$NM" node tools/ktx2/omzetten.mjs --opnieuw assets/dam/$d.glb | tail -1
KTX2_SCHAAL_KLEUR=0.5 GLTF_TRANSFORM="$NM" node tools/ktx2/omzetten.mjs --opnieuw assets/dam/$d.tel.glb | tail -1
python -I tools/dam/geluid.py "$W/geluid"                      # assets/geluid/stuw.mp3 (Freesound #413737, CC0)
ls -la assets/dam/
