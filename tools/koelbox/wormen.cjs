// NODE_PATH=<map met @gltf-transform> node tools/koelbox/wormen.cjs <koelvries.glb> <dauwworm-doosje.glb> <bekers.json> <uit.glb>
// Zet de bekertjes Canadese dauwwormen (assets/aas/dauwworm-doosje.glb, node "doosje") in de koelkast: de plekken komen uit
// bosch-kgv33vwea.py (bekers.json: [{p:[x,y,z] = onderkant beker, draai}], 4 breed x 3 diep, 3/3/2/1 hoog per plateau).
// Eén node "dauwwormen" met EXT_mesh_gpu_instancing (= één draw call in three.js, InstancedMesh). gltf-transform optimize
// doet dit zelf niet zodra er animaties in het bestand zitten, daarom hier, vóór optimize.
const { NodeIO } = require("@gltf-transform/core");
const { ALL_EXTENSIONS, EXTMeshGPUInstancing } = require("@gltf-transform/extensions");
const { mergeDocuments, prune, unpartition, weld, simplify } = require("@gltf-transform/functions");
const { MeshoptDecoder, MeshoptSimplifier } = require("meshoptimizer");
const VERHOUDING = +(process.env.BEKER_VERHOUDING ?? 0.3);   // 108 bekers: het bekertje lichter maken (2112 -> ~630 driehoeken)
const fs = require("fs");
(async () => {
  const [IN, BEKER, PLEK, UIT] = process.argv.slice(2);
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
  const doc = await io.read(IN); const beker = await io.read(BEKER);
  await MeshoptSimplifier.ready;
  await beker.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: VERHOUDING, error: 0.01 }));
  { let t = 0; for (const m of beker.getRoot().listMeshes()) for (const pr of m.listPrimitives()) t += pr.getIndices().getCount() / 3; console.log("bekertje:", t, "driehoeken"); }
  const scene = doc.getRoot().listScenes()[0];
  mergeDocuments(doc, beker);
  // de beker-scene uit het samengevoegde document halen; mesh + plaatsing van node "doosje" bewaren
  const bron = doc.getRoot().listNodes().find((n) => n.getName() === "doosje");
  const mesh = bron.getMesh(); const t0 = bron.getTranslation(), s0 = bron.getScale();
  for (const s of doc.getRoot().listScenes()) if (s !== scene) s.dispose();
  bron.dispose();
  const plekken = JSON.parse(fs.readFileSync(PLEK, "utf8"));
  const n = plekken.length, T = new Float32Array(n * 3), R = new Float32Array(n * 4), S = new Float32Array(n * 3);
  plekken.forEach((b, i) => {
    T.set([b.p[0] + t0[0], b.p[1] + t0[1], b.p[2] + t0[2]], i * 3);
    R.set([0, Math.sin(b.draai / 2), 0, Math.cos(b.draai / 2)], i * 4); S.set(s0, i * 3);
  });
  const buf = doc.getRoot().listBuffers()[0];
  const acc = (a, t) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf);
  const ext = doc.createExtension(EXTMeshGPUInstancing);
  const inst = ext.createInstancedMesh().setAttribute("TRANSLATION", acc(T, "VEC3")).setAttribute("ROTATION", acc(R, "VEC4")).setAttribute("SCALE", acc(S, "VEC3"));
  const nn = doc.createNode("dauwwormen").setMesh(mesh).setExtension("EXT_mesh_gpu_instancing", inst);
  const wortel = scene.listChildren().find((c) => c.getName() === "koelvries") || scene;
  wortel.addChild(nn);
  for (const e of doc.getRoot().listExtensionsUsed()) if (e.extensionName === "EXT_meshopt_compression") e.dispose();   // optimize comprimeert straks opnieuw
  await doc.transform(unpartition(), prune());
  await io.write(UIT, doc);
  console.log(`${n} bekertjes als instanties van ${mesh.getName()}`);
})();
