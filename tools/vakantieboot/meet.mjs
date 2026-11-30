// GLTF_NM=<node_modules met @gltf-transform> node tools/vakantieboot/meet.mjs <model.glb>
// Drukt af: wereld-omhullende in meters (zichtbare meshes, en apart de hulpmeshes), driehoeken, bestandsgrootte, alle nodes.
import { createRequire } from "node:module"; import fs from "node:fs";
const NM = process.env.GLTF_NM; const req = createRequire(NM.replace(/\\/g, "/").replace(/\/?$/, "/x.js"));
const { NodeIO } = req("@gltf-transform/core"); const { ALL_EXTENSIONS } = req("@gltf-transform/extensions");
const { MeshoptDecoder } = req("meshoptimizer"); const { getBounds } = req("@gltf-transform/core");
await MeshoptDecoder.ready;
const f = process.argv[2]; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(f); const root = doc.getRoot();
const HULP = /^(loopvlak|romp-botsing|water-masker)$/;
const mul = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]];
const box = () => ({ min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] }); const zicht = box(), hulp = box(); let tris = 0, trisHulp = 0;
const perNode = [];
for (const n of root.listNodes()) {
  const m = n.getMesh(); if (!m) continue; const W = n.getWorldMatrix(); const isH = HULP.test(n.getName()); let t = 0;
  for (const p of m.listPrimitives()) {
    const pos = p.getAttribute("POSITION"); const idx = p.getIndices(); t += (idx ? idx.getCount() : pos.getCount()) / 3;
    const b = isH ? hulp : zicht; const e = [0, 0, 0];
    for (let i = 0; i < pos.getCount(); i++) { const w = mul(W, pos.getElement(i, e)); for (let k = 0; k < 3; k++) { b.min[k] = Math.min(b.min[k], w[k]); b.max[k] = Math.max(b.max[k], w[k]); } }
  }
  if (isH) trisHulp += t; else tris += t; perNode.push([n.getName(), t]);
}
const r = (v) => v.map((x) => x.toFixed(3)).join(", ");
console.log("bestand", f, (fs.statSync(f).size / 1024 / 1024).toFixed(2), "MB");
console.log("zichtbaar  min", r(zicht.min), " max", r(zicht.max), " maat (x,y,z)", r(zicht.max.map((v, i) => v - zicht.min[i])));
console.log("hulpmeshes min", r(hulp.min), " max", r(hulp.max));
console.log("driehoeken zichtbaar", tris, " hulp", trisHulp, " totaal", tris + trisHulp);
console.log("texturen", root.listTextures().map((t) => `${t.getName() || t.getURI()} ${t.getImage()?.byteLength} ${t.getMimeType()}`).join(" | "));
console.log("materialen", root.listMaterials().map((m) => m.getName()).join(", "));
const leeg = root.listNodes().filter((n) => !n.getMesh() ).map((n) => n.getName() + "(" + n.getTranslation().map((v) => v.toFixed(2)).join(",") + ")");
console.log("lege/ouder-nodes", leeg.join(" "));
console.log("mesh-nodes", perNode.map(([n]) => n).join(" "));
if (process.argv[3]) console.log(perNode.sort((a, b) => b[1] - a[1]).slice(0, 400).map(([n, t]) => n + " " + t).join("\n"));
