#!/bin/sh
# sh tools/vakantieboot/bouw.sh  — bouwt assets/boten/vakantieboot.glb (texturen, Blender, optimaliseren, lege punten terug, meten)
set -e
HIER="$(cd "$(dirname "$0")" && pwd)"; REPO="$HIER/../.."
NM="${GLTF_NM:?zet GLTF_NM op de map node_modules met @gltf-transform}"
BLENDER="${BLENDER:-C:/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
NODE_PATH="$NM" node "$HIER/tex.cjs"
"$BLENDER" -b -P "$HIER/vakantieboot.py" -- "$HIER/vakantieboot-ruw.glb" | grep -E "driehoeken|KLAAR|modifier|Error|Traceback" || true
mkdir -p "$REPO/assets/boten"
(cd "$NM/.." && npx gltf-transform optimize "$HIER/vakantieboot-ruw.glb" "$REPO/assets/boten/vakantieboot.glb" --compress meshopt --texture-compress webp --texture-size 1024 --simplify false --join false --flatten false --instance false --palette false)
GLTF_NM="$NM" node "$REPO/tools/zwembad/punten.mjs" "$HIER/vakantieboot-ruw.glb" "$REPO/assets/boten/vakantieboot.glb" \
  stuur stoel-stuur stoel-bijrijder instap-links instap-rechts instap-achter opstap-achter opstap-spiegel opstap-kuip zwemtrap   trap-boven trap-onder badkamer kooi-achter kooi-voor zit-salon motor boegschroef hekschroef anker-voor   bolder-voor bolder-midden-links bolder-midden-rechts bolder-achter-links bolder-achter-rechts binnen
GLTF_NM="$NM" node "$HIER/meet.mjs" "$REPO/assets/boten/vakantieboot.glb" ${MEER:-}
