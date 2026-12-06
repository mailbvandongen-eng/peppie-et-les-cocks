// node tools/rook-wijn/bekijk.mjs <in.glb> — de knopen, meshes, materialen en maten (cm) van een model (GLTF_NM = node_modules met @gltf-transform)
import { createRequire } from "module"; import path from "path";
const req = createRequire(path.join(process.env.GLTF_NM ?? "/root/tools/homo-assets/node_modules", "x.js"));
const { NodeIO } = req("@gltf-transform/core"); const { ALL_EXTENSIONS } = req("@gltf-transform/extensions"); const { getBounds } = req("@gltf-transform/functions");
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const doc = await io.read(process.argv[2]);
for (const n of doc.getRoot().listNodes()) { const m = n.getMesh(); if (!m) continue; const b = getBounds(n);
  console.log(n.getName(), "|", m.listPrimitives().map((p) => `${p.getMaterial()?.getName()} ${p.getIndices()?.getCount() / 3}`).join(", "), "| min", b.min.map((v) => +(v * 100).toFixed(1)), "max", b.max.map((v) => +(v * 100).toFixed(1))); }
for (const t of doc.getRoot().listTextures()) console.log("tex", t.getName(), t.getMimeType(), t.getSize());
for (const m of doc.getRoot().listMaterials()) console.log("mat", m.getName(), m.getBaseColorFactor().map((x) => +x.toFixed(2)), m.getAlphaMode(), m.getExtension("KHR_materials_transmission") ? "transm" : "");
