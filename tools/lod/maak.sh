#!/bin/sh
# tools/lod/maak.sh <assets/map/naam.glb> [ratio] — maakt <naam>.ver.glb: een lichte versie voor op afstand (snelheidsronde 13-12, plan-snelheid stap 6).
# meshopt simplify (gltf-transform), standaard 15 % van de driehoeken, fout ten hoogste 1 % van de modelmaat; texturen blijven precies dezelfde (KTX2).
# Het spel toont hem pas verder dan een paar meter weg (src/meubels.js, src/bundel.js "ver" met "licht"); dichtbij blijft het volle model.
# Nodig: gltf-transform (GLTF_CLI, standaard /root/tools/homo-assets/node_modules/@gltf-transform/cli/bin/cli.js).
set -e
G="node ${GLTF_CLI:-/root/tools/homo-assets/node_modules/@gltf-transform/cli/bin/cli.js}"
IN="$1"; R="${2:-0.15}"; UIT="${IN%.glb}.ver.glb"; T="$(mktemp -d)"
$G simplify "$IN" "$T/s.glb" --ratio "$R" --error 0.01
$G meshopt "$T/s.glb" "$UIT"
rm -rf "$T"; ls -la "$UIT"
