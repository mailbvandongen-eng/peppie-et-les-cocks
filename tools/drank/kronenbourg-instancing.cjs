// NODE_PATH=<map met @gltf-transform> node tools/drank/kronenbourg-instancing.cjs <in.glb> <uit.glb>
// De zes flesjes in de panier (nodes "fles-1".."fles-6", één gedeelde mesh) worden één node "flessen" met
// EXT_mesh_gpu_instancing: één draw call in three.js (InstancedMesh), zoals de flesjes in het Heineken-krat.
const { NodeIO } = require("@gltf-transform/core");
const { ALL_EXTENSIONS, EXTMeshGPUInstancing } = require("@gltf-transform/extensions");
(async () => {
  const [IN, UIT] = process.argv.slice(2);
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const doc = await io.read(IN);
  // het glas van de flesjes in de mand: donkerder (in elkaars schaduw, geen licht door het bier): op de fabrikantfoto is het glas
  // in de mand (41, 74, 19) tegen (96, 126, 45) bij de losse fles
  // (controle 30-11) niet meer: de fles in de mand moet er hetzelfde uitzien als de losse fles; de schaduw komt van het licht in het spel
  // for (const m of doc.getRoot().listMaterials()) if (m.getName() === "fles-glas") m.setBaseColorFactor([0.3, 0.46, 0.3, 1]);
  const ext = doc.createExtension(EXTMeshGPUInstancing), buf = doc.getRoot().listBuffers()[0];
  const nodes = doc.getRoot().listNodes().filter((n) => /^fles-\d+$/.test(n.getName()) && n.getMesh());
  const ouder = doc.getRoot().listNodes().find((n) => n.getName() === "flessen");
  if (nodes.length < 2 || !ouder) throw new Error("geen flesjes of geen node 'flessen' gevonden");
  const T = new Float32Array(nodes.length * 3), R = new Float32Array(nodes.length * 4), S = new Float32Array(nodes.length * 3);
  nodes.forEach((n, i) => { T.set(n.getTranslation(), i * 3); R.set(n.getRotation(), i * 4); S.set(n.getScale(), i * 3); });
  const acc = (a, t) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf);
  const inst = ext.createInstancedMesh().setAttribute("TRANSLATION", acc(T, "VEC3")).setAttribute("ROTATION", acc(R, "VEC4")).setAttribute("SCALE", acc(S, "VEC3"));
  ouder.setMesh(nodes[0].getMesh()).setExtension("EXT_mesh_gpu_instancing", inst);
  for (const n of nodes) n.dispose();
  console.log(`flessen: ${nodes.length} flesjes als één herhaalde mesh`);
  await io.write(UIT, doc);
})();
