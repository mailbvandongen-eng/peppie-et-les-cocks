import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune, center, getBounds } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const [, , a, b] = process.argv, doc = await io.read(a), houd = /^(Plate_Plastic_0|Rice_Rice_0|Chicken_Chicken_0|Chicken_Skin_Chicken Skin_0)$/;
for (const n of doc.getRoot().listNodes()) if (n.getMesh() && !houd.test(n.getName())) { n.setMesh(null); }
await doc.transform(prune());
const sc = doc.getRoot().listScenes()[0]; let bb = getBounds(sc); const breed = Math.max(bb.max[0] - bb.min[0], bb.max[2] - bb.min[2]);
// op ware grootte: een bord van 24 cm, onderkant op y = 0, midden in de oorsprong
const s = 0.24 / breed, wortel = doc.createNode("bord").setScale([s, s, s]); for (const n of sc.listChildren()) { sc.removeChild(n); wortel.addChild(n); } sc.addChild(wortel);
bb = getBounds(sc); wortel.setTranslation([-(bb.min[0] + bb.max[0]) / 2, -bb.min[1], -(bb.min[2] + bb.max[2]) / 2]);
await io.write(b, doc); bb = getBounds(sc); console.log("maat", bb.min.map((x) => x.toFixed(3)), bb.max.map((x) => x.toFixed(3)));
