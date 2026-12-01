#!/bin/bash
# Bouwt de vier Cocks (tools/ubc/bouw.py) naar assets/mensen/<naam>.glb.  tools/ubc/bouw.sh [naam...]
set -e; cd "$(dirname "$0")/../.."; GT=/root/tools/homo-assets/node_modules/.bin/gltf-transform; mkdir -p /tmp/lot/ubc
# het skelet van de bewegingen (DEF): uit assets/mensen/bewegingen.glb (zelfde rusthouding als de Universal Animation Library)
[ -f /tmp/fbs/ual1/UAL1.glb ] || { mkdir -p /tmp/fbs/ual1; node tools/ubc/ontpak.mjs assets/mensen/bewegingen.glb /tmp/fbs/ual1/UAL1.glb; }
# de bron: Universal Base Characters (Quaternius, CC0), uit een openbare repo (de .bin en textures via Git LFS)
if [ ! -f /tmp/ubc2/Regular_Female_FullBody.gltf ]; then mkdir -p /tmp/ubc2; R=slopwarefactory/terra/HEAD/art/characters/quaternius/universal-base-characters
  for f in Regular_Male_FullBody.gltf Regular_Female_FullBody.gltf Hair_Balding.gltf Hair_Beard.gltf Hair_Buzzed.gltf Hair_SimpleParted.gltf License_Source.txt; do curl -sfL -o /tmp/ubc2/$f https://raw.githubusercontent.com/$R/$f; done
  for f in Regular_Male_FullBody.bin Regular_Female_FullBody.bin T_Regular_Female_Normal_png.png T_Regular_Female_Dark_BaseColor_png.png T_Regular_Female_Roughness_png.png Hair_Balding.bin Hair_Beard.bin Hair_Buzzed.bin Hair_SimpleParted.bin T_Regular_Male_Normal_png.png T_Regular_Male_Dark_BaseColor_png.png T_Regular_Male_Roughness_png.png T_Hair_1_BaseColor.png T_Hair_1_Normal.png T_Hair_2_BaseColor.png T_Hair_2_Normal.png T_Eye_Brown.png T_Eye_Normal.png; do curl -sfL -o /tmp/ubc2/$f https://media.githubusercontent.com/media/$R/$f; done; fi
[ -f /tmp/mh/mh.npz ] || { mkdir -p /tmp/mh; python3 tools/ubc/mh.py; }
namen=${@:-$(python3 -c "import json;print(' '.join(m['naam'] for m in json.load(open('tools/ubc/mensen.json'))['mensen']))")}
for n in $namen; do cfg=$(python3 -c "import json,sys;print(json.dumps([m for m in json.load(open('tools/ubc/mensen.json'))['mensen'] if m['naam']==sys.argv[1]][0]))" "$n")
  blender -b --python-use-system-env -P tools/ubc/bouw.py -- /tmp/lot/ubc/$n.glb "$cfg" 2>&1 | grep -E "vlakken|KLAAR|Error|Trace|line |PET" || true
  $GT resize /tmp/lot/ubc/$n.glb /tmp/lot/ubc/$n-r.glb --width 1024 --height 1024 >/dev/null; $GT webp /tmp/lot/ubc/$n-r.glb /tmp/lot/ubc/$n-w.glb >/dev/null; $GT meshopt /tmp/lot/ubc/$n-w.glb assets/mensen/$n.glb --level medium >/dev/null
  # de GoPro op het hoofd is klein in beeld: zijn afbeeldingen op 128 px (anders 90 MB extra geheugen, en de iPhone loopt vast)
  node /root/tools/homo-assets/krimp.mjs assets/mensen/$n.glb assets/mensen/$n.glb "mesh:Nike|Shoe|Face|Plane|Hair|Beard|Brow|Eye" 256 >/dev/null   # schoenen, haar en ogen klein (geheugen iPhone, #25)
  grep -q '"gopro": true' <<< "$cfg" && { cp tools/krimp/krimp.mjs /root/tools/homo-assets/krimp.mjs; node /root/tools/homo-assets/krimp.mjs assets/mensen/$n.glb assets/mensen/$n.glb "mesh:^Object_4$" 128; }; done; ls -la assets/mensen
