// GLTF_NM=<node_modules met @gltf-transform, meshoptimizer en sharp> node tools/livescope/telefoon.mjs <vol.glb> <licht.tel.glb> [verhouding] [fout]
// Regel R17: een zware asset (meer dan ± 20.000 driehoeken of 1 MB) krijgt naast de volle uitvoering (pc) een lichte voor de telefoon.
// Dit maakt die lichte uitvoering uit het afgewerkte bestand: minder driehoeken (meshoptimizer simplify, de rand van elk stuk en de
// uv-naden blijven staan), textuur hooguit 512 px, verder hetzelfde als optimaliseer.mjs (meshopt, webp, lege knopen blijven, zelfde
// knoopnamen en dezelfde maat). Gebruikt voor de Garmin-sets (tools/livescope) en de Alecto-set (tools/portofoon).
import { createRequire } from "module"; import path from "path";
const req = createRequire(path.join(process.env.GLTF_NM ?? path.resolve("node_modules"), "x.js"));
const { NodeIO } = req("@gltf-transform/core"); const { ALL_EXTENSIONS } = req("@gltf-transform/extensions");
const { dequantize, weld, simplify, prune, textureCompress, meshopt, getBounds } = req("@gltf-transform/functions");
const { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } = req("meshoptimizer"); const sharp = req("sharp");
await MeshoptEncoder.ready; await MeshoptDecoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const [, , IN, UIT, R = "0.4", F = "0.004"] = process.argv; const doc = await io.read(IN);
const tel = () => { let t = 0; for (const n of doc.getRoot().listNodes()) { const m = n.getMesh(); if (m) for (const p of m.listPrimitives()) t += p.getIndices().getCount() / 3; } return t; };
const voor = tel(), b0 = getBounds(doc.getRoot().listScenes()[0]);
await doc.transform(dequantize(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: +R, error: +F, lockBorder: process.env.RAND !== "los" }), prune({ keepLeaves: true }),
  textureCompress({ encoder: sharp, targetFormat: "webp", resize: [512, 512], quality: 90 }),
  meshopt({ encoder: MeshoptEncoder, level: "medium" }));
const b1 = getBounds(doc.getRoot().listScenes()[0]); await io.write(UIT, doc);
const d = Math.max(...b0.min.map((v, i) => Math.abs(v - b1.min[i])), ...b0.max.map((v, i) => Math.abs(v - b1.max[i])));
console.log(path.basename(UIT), "driehoeken", voor, "->", tel(), "; maat wijkt", (d * 1000).toFixed(1), "mm af");
