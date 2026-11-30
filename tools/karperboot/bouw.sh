#!/bin/bash
# Bouwt assets/boten/karperboot.glb (pc) en assets/boten/karperboot.tel.glb (telefoon).   bash tools/karperboot/bouw.sh
# 1. tex.py: kleurtexturen op kleur (uit de ambientCG-sets in dl/, zie bronnen.md)  2. Blender-script  3. KTX2 (tools/ktx2/omzetten.mjs)  4. meshopt (verliesloos)
# Telefoon: zelfde model, texturen op de helft (512 px) en zonder normal maps.
set -e; cd "$(dirname "$0")/../.."
BLENDER=${BLENDER:-"C:/Program Files/Blender Foundation/Blender 5.3/blender.exe"}; T=${TMPDIR:-/tmp}/karperboot; mkdir -p $T
python -I tools/karperboot/tex.py
"$BLENDER" -b --factory-startup -P tools/karperboot/karperboot.py -- $T/ruw.glb 2>&1 | grep -E "MAAT|KLAAR|Error|Trace" || true
node tools/karperboot/licht.mjs $T/ruw.glb $T/tel.glb
cp $T/ruw.glb assets/boten/karperboot.glb; cp $T/tel.glb assets/boten/karperboot.tel.glb
node tools/ktx2/omzetten.mjs assets/boten/karperboot.glb --proef
KTX2_SCHAAL_KLEUR=0.5 KTX2_SCHAAL_RUWHEID=0.5 KTX2_SCHAAL_NORMAL=0.5 node tools/ktx2/omzetten.mjs assets/boten/karperboot.tel.glb
node tools/ktx2/meshopt.mjs assets/boten/karperboot.glb assets/boten/karperboot.tel.glb
ls -la assets/boten/karperboot*.glb
