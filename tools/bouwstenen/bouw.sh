#!/bin/sh
# sh tools/bouwstenen/bouw.sh <werkmap> <assetmap> naam [naam ...]   (vanuit de spelmap)
# Zet zelfgebouwde modellen uit <werkmap>/<naam>.glb geoptimaliseerd (meshopt, texturen webp ≤ 1024, lege knopen blijven) in assets/<assetmap>/.
# GLTF_NM = node_modules met @gltf-transform, meshoptimizer en sharp (op de server: /root/tools/homo-assets/node_modules).
set -e
W="$1"; M="$2"; shift 2; mkdir -p "assets/$M"
for n in "$@"; do GLTF_NM="${GLTF_NM:-/root/tools/homo-assets/node_modules}" node tools/portofoon/optimaliseer.mjs "$W/$n.glb" "assets/$M/$n.glb" | grep -v prune; done
