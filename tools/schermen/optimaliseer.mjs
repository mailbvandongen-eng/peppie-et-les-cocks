// GLTF_NM=<node_modules met @gltf-transform en meshoptimizer> node tools/schermen/optimaliseer.mjs <in.glb> <uit.glb>
// Als tools/portofoon/optimaliseer.mjs (meshopt, lege knopen blijven), maar de uv van het schermvlak 'beeld' blijft staan:
// er hangt in het bestand geen afbeelding aan, het spel zet er zijn eigen beeld op (prune zou de uv anders weghalen).
import { createRequire } from "module"; import path from "path";
const req = createRequire(path.join(process.env.GLTF_NM ?? path.resolve("node_modules"), "x.js"));
const { NodeIO } = req("@gltf-transform/core"); const { ALL_EXTENSIONS } = req("@gltf-transform/extensions");
const { dedup, prune, weld, meshopt, getBounds } = req("@gltf-transform/functions");
const { MeshoptEncoder, MeshoptDecoder } = req("meshoptimizer");
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const [IN, UIT] = process.argv.slice(2); const doc = await io.read(IN);
await doc.transform(dedup(), prune({ keepLeaves: true, keepAttributes: true }), weld(), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
await io.write(UIT, doc);
const b = getBounds(doc.getRoot().listScenes()[0]); let tri = 0;
for (const n of doc.getRoot().listNodes()) { const m = n.getMesh(); if (m) for (const p of m.listPrimitives()) tri += p.getIndices().getCount() / 3; }
console.log(path.basename(UIT), "min", b.min.map((v) => +(v * 1000).toFixed(1)), "max", b.max.map((v) => +(v * 1000).toFixed(1)), "mm; driehoeken", tri,
  "; knopen", doc.getRoot().listNodes().map((n) => n.getName()).join(" "));
