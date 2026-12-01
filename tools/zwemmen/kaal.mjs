// node kaal.mjs <in.glb> <uit.glb> — alleen het skelet en de bewegingen: lijf, materialen en afbeeldingen eruit
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const [, , a, b] = process.argv, doc = await io.read(a);
for (const n of doc.getRoot().listNodes()) { if (n.getMesh()) n.setMesh(null); if (n.getSkin()) n.setSkin(null); }
for (const m of doc.getRoot().listMeshes()) m.dispose(); for (const s of doc.getRoot().listSkins()) s.dispose();
await doc.transform(prune()); await io.write(b, doc); console.log("kaal", doc.getRoot().listAnimations().map((x) => x.getName()));
