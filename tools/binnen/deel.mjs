// node deel.mjs <in.glb> <uit.glb> <regex>: alleen de nodes houden waarvan de naam (of die van een voorouder) bij regex past; de rest eruit.
// Voor een los voorwerp uit een pakket (de kookpan uit "Kitchen props 001"). Daarna door maak.mjs voor de ware grootte.
//   cd /root/tools/homo-assets && node <spelmap>/tools/binnen/deel.mjs in.glb uit.glb '^cookingpot_8$'
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const [, , a, b, re_] = process.argv, re = new RegExp(re_), doc = await io.read(a), R = doc.getRoot();
const houd = (n) => { for (let p = n; p; p = p.getParentNode()) if (re.test(p.getName())) return true; return false; };
for (const n of R.listNodes()) if (n.getMesh() && !houd(n)) { n.getMesh().dispose(); n.setMesh(null); }
await doc.transform(prune());
await io.write(b, doc); console.log(b, R.listMeshes().length, "meshes");
