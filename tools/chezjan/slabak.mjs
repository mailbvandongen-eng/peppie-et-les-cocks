// node slabak.mjs <in.glb> <uit.glb> <maat m> <naam> [wit]: op ware grootte (grootste maat), onderkant op 0, midden in de oorsprong; optioneel wit plastic
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune, getBounds, weld, simplify } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const [, , a, b, maatS, naam, wit] = process.argv, doc = await io.read(a);
await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.08, error: 0.002 }), prune());
const sc = doc.getRoot().listScenes()[0]; let bb = getBounds(sc); const groot = Math.max(bb.max[0] - bb.min[0], bb.max[1] - bb.min[1], bb.max[2] - bb.min[2]);
const s = +maatS / groot, w = doc.createNode(naam).setScale([s, s, s]); for (const n of sc.listChildren()) { sc.removeChild(n); w.addChild(n); } sc.addChild(w);
bb = getBounds(sc); w.setTranslation([-(bb.min[0] + bb.max[0]) / 2, -bb.min[1], -(bb.min[2] + bb.max[2]) / 2]);
if (wit) for (const m of doc.getRoot().listMaterials()) if (wit === "alles" || m.getName() === wit) { m.setBaseColorTexture(null).setBaseColorFactor([0.95, 0.95, 0.93, 1]).setRoughnessFactor(0.45).setMetallicFactor(0); }
let n = 0; for (const me of doc.getRoot().listMeshes()) for (const p of me.listPrimitives()) n += (p.getIndices()?.getCount() ?? 0) / 3;
await io.write(b, doc); bb = getBounds(sc); console.log(naam, "driehoeken", Math.round(n), "maat", bb.min.map((x) => x.toFixed(3)), bb.max.map((x) => x.toFixed(3)));
