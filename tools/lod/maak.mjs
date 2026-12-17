// node tools/lod/maak.mjs <assets/map/naam.glb> [ratio] — maakt <naam>.ver.glb: een lichte versie voor op afstand (snelheidsronde 13-12, plan-snelheid stap 6).
// meshopt simplify (standaard 15 % van de driehoeken, fout ten hoogste 1 % van de modelmaat), ZONDER texturen: het spel geeft de lichte versie de
// materialen van het volle model (zelfde naam), dus geen extra download of geheugen voor texturen (src/lod.js). Daarna meshopt-gecomprimeerd.
// Nodig: gltf-transform + meshoptimizer (GLTF_TRANSFORM = map met node_modules, standaard /root/tools/homo-assets/node_modules).
import path from "node:path"; import { createRequire } from "node:module";
const NM = process.env.GLTF_TRANSFORM ?? "/root/tools/homo-assets/node_modules", req = createRequire(path.join(NM, "x.js"));
const { NodeIO } = req("@gltf-transform/core"), { ALL_EXTENSIONS } = req("@gltf-transform/extensions"), { simplify, weld, prune, reorder, quantize } = req("@gltf-transform/functions"), { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } = req("meshoptimizer");
await MeshoptSimplifier.ready; await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const [IN, R = "0.15"] = process.argv.slice(2), UIT = IN.replace(/\.glb$/, ".ver.glb");
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(IN);
const voor = doc.getRoot().listMeshes().reduce((a, m) => a + m.listPrimitives().reduce((b, p) => b + (p.getIndices()?.getCount() ?? p.getAttribute("POSITION").getCount()) / 3, 0), 0);
await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: +R, error: 0.01 }));
for (const t of doc.getRoot().listTextures()) t.dispose();   // de texturen komen uit het volle model
for (const e of doc.getRoot().listExtensionsUsed()) if (/texture_basisu|texture_webp|texture_transform/i.test(e.extensionName)) e.dispose();
await doc.transform(prune(), reorder({ encoder: MeshoptEncoder }), quantize());
const ext = doc.createExtension(ALL_EXTENSIONS.find((E) => E.EXTENSION_NAME === "EXT_meshopt_compression")).setRequired(true).setEncoderOptions({ method: "quantize" });
const na = doc.getRoot().listMeshes().reduce((a, m) => a + m.listPrimitives().reduce((b, p) => b + (p.getIndices()?.getCount() ?? p.getAttribute("POSITION").getCount()) / 3, 0), 0);
await io.write(UIT, doc); console.log(`${UIT}: ${Math.round(voor)} → ${Math.round(na)} driehoeken, materialen: ${doc.getRoot().listMaterials().map((m) => m.getName()).join(", ")}`);
