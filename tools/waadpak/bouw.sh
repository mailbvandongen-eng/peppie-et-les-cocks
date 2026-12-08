#!/bin/bash
# Bouwt de waadpakken, één tegelijk (één Blender).   tools/waadpak/bouw.sh [paul bob dave wim]
# Uit: assets/kleding/waadpak-<naam>.glb (gedragen, met skelet) en waadpak-<naam>-hangend.glb (over een railing).
# BLENDER = pad naar blender (standaard Blender 5.3 op Windows, anders 'blender'); WERK = map voor tussenbestanden (textuurvel, maten).
set -e
cd "$(dirname "$0")/../.."
BL=${BLENDER:-$( [ -x "/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" ] && echo "/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" || echo blender )}
WERK=${WERK:-${TMPDIR:-/tmp}/waadpak}; mkdir -p "$WERK" assets/kleding
namen=${@:-paul bob dave wim}
for n in $namen; do
  pak=$(python3 -c "import json,sys;print(json.dumps([p for p in json.load(open('tools/waadpak/waadpakken.json'))['pakken'] if p['naam']==sys.argv[1]][0]))" "$n")
  lijf=$(python3 -c "import json,sys;print(json.loads(sys.argv[1]).get('lijf', sys.argv[2]))" "$pak" "$n")   # (8-12) een pak zonder eigenaar past op het lijf van 'lijf'
  "$BL" -b --factory-startup -P tools/waadpak/bouw.py -- assets/mensen/$lijf.glb "$pak" assets/kleding/waadpak-$n.glb assets/kleding/waadpak-$n-hangend.glb "$WERK" 2>&1 | grep -E "^pak |nagemeten|hangend:|Error" || true
done
ls -la assets/kleding
