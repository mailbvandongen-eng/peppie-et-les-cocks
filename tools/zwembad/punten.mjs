// node tools/zwembad/punten.mjs <ruw.glb> <geoptimaliseerd.glb> <naam> [naam ...]
// "gltf-transform optimize" gooit lege nodes (zonder mesh/kinderen) weg. Dit zet de genoemde lege punten (zoals
// kabel-aansluiting en kabel-uit) uit het ruwe bestand terug in het geoptimaliseerde bestand, met dezelfde transformatie
// en dezelfde ouder (op naam). De gltf-transform-pakketten komen uit GLTF_NM (map met node_modules).
import { createRequire } from "node:module";
const NM = process.env.GLTF_NM; if (!NM) { console.log("zet GLTF_NM op de node_modules-map met @gltf-transform"); process.exit(1); }
const req = createRequire(NM.replace(/\\/g, "/").replace(/\/?$/, "/x.js"));
const { NodeIO } = req("@gltf-transform/core"); const { ALL_EXTENSIONS } = req("@gltf-transform/extensions");
const { MeshoptDecoder, MeshoptEncoder } = req("meshoptimizer");
const [ruw, doel, ...namen] = process.argv.slice(2);
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const a = await io.read(ruw), b = await io.read(doel);
const sceneB = b.getRoot().getDefaultScene() ?? b.getRoot().listScenes()[0];
for (const naam of namen) {
  if (b.getRoot().listNodes().some(n => n.getName() === naam)) { console.log(naam, "staat er al"); continue; }
  const n = a.getRoot().listNodes().find(n => n.getName() === naam); if (!n) { console.log(naam, "niet in", ruw); continue; }
  const m = b.createNode(naam).setTranslation(n.getTranslation()).setRotation(n.getRotation()).setScale(n.getScale());
  const ouderA = n.getParentNode(); const ouderB = ouderA && b.getRoot().listNodes().find(x => x.getName() === ouderA.getName());
  if (ouderB) ouderB.addChild(m); else sceneB.addChild(m);
  console.log(naam, "terug:", n.getTranslation().map(v => v.toFixed(4)).join(", "), ouderB ? "onder " + ouderB.getName() : "in de scène");
}
await io.write(doel, b);
