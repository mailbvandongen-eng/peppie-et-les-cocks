// NODE_PATH=<map met @gltf-transform> node tools/teckel/varianten.mjs <teckel.glb van Sketchfab> <map met vacht-*.jpg> <uitmap>
// Vijf teckels uit "Dashshund Dog" (spooneystone, Sketchfab, CC BY 4.0): eigen vachtkleur per variant (tools/teckel/vacht.py),
// het oude specular-glossiness-materiaal omgezet naar metal-rough (three.js leest het oude niet meer), op echte maat
// (± 60 cm lang van neus tot staart, schofthoogte ± 23 cm) en de bewegingen met Nederlandse namen.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path";
const require = createRequire(path.join(process.env.NODE_PATH ?? ".", "x.js"));
const { NodeIO, getBounds } = require("@gltf-transform/core"); const { ALL_EXTENSIONS } = require("@gltf-transform/extensions");
const { metalRough, prune } = require("@gltf-transform/functions");
const [bron, vachten, uit] = process.argv.slice(2);
const NAMEN = { Walk: "lopen", Run: "rennen", Jump: "springen", Idle_1: "staan", Idle_2: "staan-rondkijken", Eating: "eten" };
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const v of ["1-zwart", "2-donkerbruin", "3-bruin", "4-roodbruin", "5-lichtbruin"]) {
  const doc = await io.read(bron); await doc.transform(metalRough());
  for (const m of doc.getRoot().listMaterials()) {
    const t = m.getBaseColorTexture(); if (t) t.setImage(fs.readFileSync(path.join(vachten, `vacht-${v}.jpg`))).setMimeType("image/jpeg").setURI("");
    m.setMetallicFactor(0).setRoughnessFactor(0.85);
  }
  for (const a of doc.getRoot().listAnimations()) { const k = a.getName().replace(/^Armature\|/, ""); if (NAMEN[k]) a.setName(NAMEN[k]); else a.dispose(); }
  // op maat: langste horizontale kant 0,60 m, onderkant op y = 0, midden op x = z = 0
  const sc = doc.getRoot().listScenes()[0], b = getBounds(sc), lang = Math.max(b.max[0] - b.min[0], b.max[2] - b.min[2]), k = 0.6 / lang;
  const w = doc.createNode(`teckel-${v}`).setScale([k, k, k]).setTranslation([-(b.min[0] + b.max[0]) / 2 * k, -b.min[1] * k, -(b.min[2] + b.max[2]) / 2 * k]);
  for (const n of sc.listChildren()) { sc.removeChild(n); w.addChild(n); } sc.addChild(w);
  await doc.transform(prune()); const doel = path.join(uit, `teckel-${v}.glb`); await io.write(doel, doc);
  const nb = getBounds(sc); console.log(doel, "maat", nb.max.map((x, i) => +(x - nb.min[i]).toFixed(3)), doc.getRoot().listAnimations().map((a) => a.getName()).join(","));
}
