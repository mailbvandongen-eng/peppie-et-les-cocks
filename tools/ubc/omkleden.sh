#!/bin/bash
# tools/ubc/omkleden.sh <naam> — andere kleren voor een bestaande Cock (regel "omkleden" in tools/ubc/mensen.json), de rest blijft gelijk.
#   1. omkleden.mjs uit: het model uitpakken (texturen als PNG, originelen bewaard)   2. omkleden.py: de kleren in Blender
#   3. omkleden.mjs in: de oude texturen bit voor bit terug, meshopt + kwantisering   4. tools/ktx2/omzetten.mjs: nieuwe texturen naar KTX2
# Het begint altijd bij het model uit git (VAN, standaard main van 1-12), dus opnieuw draaien kleedt niet dubbel om. Eerst de klomp bouwen als die er nog niet is (tools/ubc/klomp.py).
# Omgeving: BLENDER (blender.exe), WERK (werkmap; standaard een tijdelijke map), GLTF_TRANSFORM en KTX zoals in tools/ktx2/omzetten.mjs.
set -e; cd "$(dirname "$0")/../.."; n=$1; [ -n "$n" ] || { echo "gebruik: tools/ubc/omkleden.sh <naam>"; exit 2; }
BL=${BLENDER:-"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"}; W=${WERK:-$(mktemp -d)}; mkdir -p "$W"; P=$(pwd -W 2>/dev/null || pwd)
CFG=$(${PYTHON:-$(command -v python || command -v python3)} -c "import json,sys;m=[m for m in json.load(open('tools/ubc/mensen.json',encoding='utf-8'))['mensen'] if m['naam']==sys.argv[1]][0];print(json.dumps(m['omkleden']))" "$n")
git show "${VAN:-d5a2bbf}:assets/mensen/$n.glb" > "$W/$n.voor-omkleden.glb"   # altijd vanaf het model van vóór het omkleden (VAN = git-versie; d5a2bbf = main op 1-12)
node tools/ubc/omkleden.mjs uit "$W/$n.voor-omkleden.glb" "$W/$n-werk.glb" "$W/tex-$n"
"$BL" -b --factory-startup -P tools/ubc/omkleden.py -- "$W/$n-werk.glb" "$W/$n-blender.glb" "$CFG" 2>&1 | grep -E "OMKLEDEN|LANG|VEST|PRINT|SCHOEN|KLAAR|Error|line [0-9]"
node tools/ubc/omkleden.mjs in "$W/$n-blender.glb" "$W/tex-$n" "assets/mensen/$n.glb"
node tools/ktx2/omzetten.mjs "assets/mensen/$n.glb"
ls -la "$W/$n.voor-omkleden.glb" "assets/mensen/$n.glb"
