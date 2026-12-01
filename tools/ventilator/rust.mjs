// GLTF_NM=<node_modules met @gltf-transform> node tools/ventilator/rust.mjs <in.glb> <uit.glb>
// Zet de rustand van de ventilator recht: 'kop' naar voren en 'bladen' op 0 (de Blender-export schrijft de stand van het laatst
// berekende beeld van de animatie als rustand weg, dan staat de kop scheef). De animaties 'zwaaien' en 'bladen' blijven zoals ze zijn.
import path from "node:path"; import { createRequire } from "node:module";
const req = createRequire(path.join(process.env.GLTF_NM, "x.js"));
const { NodeIO } = req("@gltf-transform/core"), { ALL_EXTENSIONS } = req("@gltf-transform/extensions");
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const [, , IN, UIT] = process.argv; const doc = await io.read(IN);
for (const n of doc.getRoot().listNodes()) if (["kop", "bladen"].includes(n.getName())) { console.log(n.getName(), "was", n.getRotation().map((v) => +v.toFixed(3))); n.setRotation([0, 0, 0, 1]); }
await io.write(UIT, doc);
