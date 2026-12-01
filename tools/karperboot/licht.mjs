// node tools/karperboot/licht.mjs <vol.glb> <tel.glb> — lichte uitvoering voor de telefoon (R17):
// zonder normal maps; het binnenwerk van de tent blijft (door de open achterkant zie je een lege tent meteen, en het kost maar ± 1.200 driehoeken).
// De texturen gaan daarna in bouw.sh op de helft (512 px) bij het omzetten naar KTX2.
import path from "node:path"; import os from "node:os"; import { createRequire } from "node:module";
const NM = process.env.GLTF_TRANSFORM ?? path.join(os.tmpdir(), "claude/e8776558374a48e5/29bd7a28-667b-4b8c-b091-ff0391000952/scratchpad/blik/node_modules");
const req = createRequire(path.join(NM, "x.js"));
const { NodeIO } = req("@gltf-transform/core"), { ALL_EXTENSIONS } = req("@gltf-transform/extensions"), { prune } = req("@gltf-transform/functions");
const [IN, UIT] = process.argv.slice(2); const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(IN);
for (const m of doc.getRoot().listMaterials()) m.setNormalTexture(null);
await doc.transform(prune());
await io.write(UIT, doc); console.log(UIT, "zonder normal maps");
