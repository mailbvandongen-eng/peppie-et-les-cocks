// GLTF_NM=<node_modules met @gltf-transform> node tools/schepnet/masker.mjs <in.glb> <uit.glb>
// Het net is een plaatje met gaten (alfa): MASK met afkapwaarde 0,5 en dubbelzijdig, zodat het niet als doorzichtig vlak gesorteerd wordt
// (geen flikkerende mazen) en je het net van binnen en van buiten ziet.
import path from "node:path"; import { createRequire } from "node:module";
const req = createRequire(path.join(process.env.GLTF_NM, "x.js"));
const { NodeIO } = req("@gltf-transform/core"), { ALL_EXTENSIONS } = req("@gltf-transform/extensions");
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const [, , IN, UIT] = process.argv; const doc = await io.read(IN);
for (const m of doc.getRoot().listMaterials()) { console.log(m.getName(), "was", m.getAlphaMode()); m.setAlphaMode("MASK").setAlphaCutoff(0.5).setDoubleSided(true); }
await io.write(UIT, doc);
