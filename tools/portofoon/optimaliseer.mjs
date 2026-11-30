// GLTF_NM=<node_modules met @gltf-transform, meshoptimizer en sharp> node tools/portofoon/optimaliseer.mjs <in.glb> <uit.glb>
// Hetzelfde als "gltf-transform optimize --compress meshopt --texture-compress webp --texture-size 1024", maar de lege
// knopen blijven staan (prune met keepLeaves): greep, zit-links, zit-rechts en aansluiting zijn lege draaipunten zonder
// vorm en zouden anders verdwijnen. Niet platslaan en niet samenvoegen (join haalt de lege knopen weg en breekt de gedeelde meshes van de set): de benoemde knopen (antenne, ptt, display,
// riemclip, lamp ...) moeten los blijven.
import { createRequire } from "module"; import path from "path";
const req = createRequire(path.join(process.env.GLTF_NM ?? path.resolve("node_modules"), "x.js"));
const { NodeIO } = req("@gltf-transform/core"); const { ALL_EXTENSIONS } = req("@gltf-transform/extensions");
const { dedup, palette, prune, join, weld, reorder, quantize, meshopt, textureCompress, getBounds } = req("@gltf-transform/functions");
const { MeshoptEncoder, MeshoptDecoder } = req("meshoptimizer"); const sharp = req("sharp");
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const [, , IN, UIT] = process.argv; const doc = await io.read(IN);
await doc.transform(dedup(), prune({ keepLeaves: true }), weld(),
  textureCompress({ encoder: sharp, targetFormat: "webp", resize: [1024, 1024], quality: 92 }),
  meshopt({ encoder: MeshoptEncoder, level: "medium" }));
await io.write(UIT, doc);
const b = getBounds(doc.getRoot().listScenes()[0]); let tri = 0;
for (const n of doc.getRoot().listNodes()) { const m = n.getMesh(); if (m) for (const p of m.listPrimitives()) tri += p.getIndices().getCount() / 3; }
console.log(path.basename(UIT), "min", b.min.map((v) => +(v * 1000).toFixed(1)), "max", b.max.map((v) => +(v * 1000).toFixed(1)), "mm; driehoeken", tri,
  "; knopen", doc.getRoot().listNodes().filter((n) => !/-vorm/.test(n.getName())).map((n) => n.getName()).join(" "));
