#!/bin/sh
# sh tools/schepnet/bouw.sh <werkmap met rust_coarse_01_diff.jpg (Poly Haven, 1k, CC0)> <node_modules met @gltf-transform, meshoptimizer, sharp>
# Haalt "Fishing Supplies Set" (FrodoUndead, CC BY), maakt het netje oud en zet het met KTX2 in assets/spullen/schepnet.glb.
set -e
W="$1"; BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
[ -f "$W/visset.glb" ] || node tools/haal.mjs 8742c7af23584443a42c24e52d25b60c "$W/visset.glb"
# de atlas van de set als png (set_Image_0/1/2.png) voor de textuur
"$BLENDER" -b --python-expr "import bpy;bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=r'$W/visset.glb')
for i in bpy.data.images: i.filepath_raw=r'$W/set_'+i.name+'.png'; i.file_format='PNG'; i.save()" >/dev/null 2>&1
python tools/schepnet/schepnet-textuur.py "$W" "$W/rust_coarse_01_diff.jpg" "$W"
"$BLENDER" -b -P tools/schepnet/schepnet.py -- "$W/visset.glb" "$W" "$W/schepnet.glb" 2>&1 | grep -E "MAAT|Error|Traceback"
GLTF_NM="$2" node tools/schepnet/masker.mjs "$W/schepnet.glb" "$W/schepnet-m.glb"
GLTF_NM="$2" node tools/portofoon/optimaliseer.mjs "$W/schepnet-m.glb" assets/spullen/schepnet.glb | grep -v -E "prune|quantize"
node tools/ktx2/omzetten.mjs assets/spullen/schepnet.glb | tail -1
