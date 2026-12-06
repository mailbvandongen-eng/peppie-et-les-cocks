// node tools/rook-wijn/metaal.mjs <in.glb> <uit.glb> — spec/gloss (oud) naar metal/rough, zodat three.js de texturen ziet
import { createRequire } from "module"; import path from "path";
const req = createRequire(path.join(process.env.GLTF_NM ?? "/root/tools/homo-assets/node_modules", "x.js"));
const { NodeIO } = req("@gltf-transform/core"); const { ALL_EXTENSIONS } = req("@gltf-transform/extensions"); const { metalRough } = req("@gltf-transform/functions");
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const doc = await io.read(process.argv[2]); await doc.transform(metalRough()); await io.write(process.argv[3], doc);
