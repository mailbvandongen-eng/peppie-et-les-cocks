// node tools/maaier/maak.mjs <sears.glb> <assets/autos/zitmaaier.glb> — de zitmaaier van Jan (PR bob/kies-karakter, 5-12).
// Bron: "Vintage SEARS Lawn Tractor" — haohao2210, Sketchfab (CC BY 4.0), uid bedf59489aa34256a34e4a332c07cccd (ophalen: node tools/haal.mjs <uid> <bestand>).
// Wat dit doet (verliesarm, het model blijft zoals het is): gelijke materialen samen, de 43 losse stukken per materiaal tot één mesh (minder tekenopdrachten),
// behalve de vier wielen (die draaien in het spel: wiel_vl, wiel_vr, wiel_al, wiel_ar), meshopt-compressie en de texturen als WebP (zelfde 1024 px).
// Modules uit /root/tools/homo-assets (gltf-transform, meshoptimizer, sharp): NODE_PATH=/root/tools/homo-assets/node_modules.
import { createRequire } from "node:module"; import path from "node:path";
const req = createRequire(path.join(process.env.NODE_PATH ?? "/root/tools/homo-assets/node_modules", "x.js"));
const { NodeIO, getBounds } = req("@gltf-transform/core"), { ALL_EXTENSIONS } = req("@gltf-transform/extensions"), { dedup, join, prune, flatten, weld, meshopt, textureCompress } = req("@gltf-transform/functions");
const { MeshoptDecoder, MeshoptEncoder } = req("meshoptimizer"), sharp = req("sharp");
const [, , inF, uitF] = process.argv;
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(inF);
// de wielen herkennen: rond (y ≈ z), dun in x, onderaan; voor = +z
for (const n of doc.getRoot().listNodes()) { const m = n.getMesh(); if (!m) continue; const b = getBounds(n), s = b.max.map((v, i) => v - b.min[i]), c = b.max.map((v, i) => (v + b.min[i]) / 2);
  const wiel = s[1] > 0.15 && Math.abs(s[1] - s[2]) < 0.01 && s[0] < 0.11 && c[1] < 0.07;
  if (wiel) { const naam = `wiel_${c[2] > 0 ? "v" : "a"}${c[0] < 0 ? "l" : "r"}`; n.setName(naam); m.setName(naam); console.log(naam, s.map((v) => v.toFixed(3)).join(" ")); }
  else { n.setName(""); m.setName(""); } }
await doc.transform(flatten(), dedup(), join({ keepNamed: true }), weld(), prune());
await doc.transform(textureCompress({ encoder: sharp, targetFormat: "webp", quality: 85 }), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
await io.write(uitF, doc);
let tri = 0, n = 0; for (const me of doc.getRoot().listMeshes()) for (const p of me.listPrimitives()) { n++; tri += p.getIndices().getCount() / 3; }
console.log(uitF, "stukken", n, "driehoeken", tri);
