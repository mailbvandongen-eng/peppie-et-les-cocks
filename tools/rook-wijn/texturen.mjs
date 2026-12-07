// node tools/rook-wijn/texturen.mjs <in.glb> <map> — schrijf de texturen per materiaal weg (om te bekijken)
import { createRequire } from "module"; import path from "path"; import fs from "fs";
const req = createRequire(path.join(process.env.GLTF_NM ?? "/root/tools/homo-assets/node_modules", "x.js"));
const { NodeIO } = req("@gltf-transform/core"); const { ALL_EXTENSIONS } = req("@gltf-transform/extensions");
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(process.argv[2]); fs.mkdirSync(process.argv[3], { recursive: true });
for (const m of doc.getRoot().listMaterials()) for (const [k, t] of [["kleur", m.getBaseColorTexture()], ["normaal", m.getNormalTexture()], ["mr", m.getMetallicRoughnessTexture()], ["licht", m.getEmissiveTexture()]]) if (t) { const f = path.join(process.argv[3], `${m.getName().replace(/\W+/g, "_")}-${k}.${t.getMimeType().split("/")[1]}`); fs.writeFileSync(f, t.getImage()); console.log(f, t.getSize()); }
