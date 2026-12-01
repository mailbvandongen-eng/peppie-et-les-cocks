// GLTF_NM=<node_modules met @gltf-transform> node tools/badmeester/reddingsboei.mjs [assets/boten/vakantieboot.glb] [assets/zwembad/reddingsboei.glb]
// Knipt de reddingsboei van de vakantieboot (knoop "reddingsboei-ring", tools/vakantieboot/vakantieboot.py) eruit als eigen asset.
// De boot blijft zoals hij is. Dezelfde vorm (32 x 12 segmenten), dezelfde twee materialen (boei-oranje met vier witte banden boei-wit).
// Ware grootte: op de boot is de ring 53 cm (hart 21,5 cm, buis 10 cm dik); een gewone ringboei is 60 cm buiten en 40 cm binnen
// (ook de foto van de echte boot geeft 0,59 m, tools/vakantieboot/spec.md P2). Daarom: de buis blijft 10 cm dik (straal 5 cm), het hart
// van de ring gaat van 21,5 naar 25 cm. Zo is hij 60 cm buiten en 40 cm binnen.
// Assen: de ring ligt plat (zoals hij op de grond of op het water ligt), onderkant op y = 0, midden op x = z = 0.
// Knopen: "greep-rechts" en "greep-links" (de buitenkant van de ring, links en rechts: daar pak je hem met twee handen).
import { createRequire } from "node:module";
const NM = process.env.GLTF_NM; if (!NM) { console.log("zet GLTF_NM op de node_modules-map met @gltf-transform"); process.exit(1); }
const req = createRequire(NM.replace(/\\/g, "/").replace(/\/?$/, "/x.js"));
const { NodeIO, Document } = req("@gltf-transform/core"); const { ALL_EXTENSIONS } = req("@gltf-transform/extensions");
const { MeshoptDecoder } = req("meshoptimizer"); await MeshoptDecoder.ready;
const [bron = "assets/boten/vakantieboot.glb", doel = "assets/zwembad/reddingsboei.glb"] = process.argv.slice(2);
const HART0 = 0.215, HART = 0.25, BUIS = 0.05, HOEK = 35 * Math.PI / 180;   // uit vakantieboot.py: ring 0,215, buis 0,05, 35 graden gedraaid
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const boot = await io.read(bron);
const knoop = boot.getRoot().listNodes().find((n) => n.getName() === "reddingsboei-ring"); if (!knoop) { console.log("geen reddingsboei-ring in", bron); process.exit(1); }
const W = knoop.getWorldMatrix(), ouder = knoop.getParentNode().getWorldMatrix();   // het midden van de ring = de knoop "reddingsboei"
const mid = [ouder[12], ouder[13], ouder[14]], ca = Math.cos(HOEK), sa = Math.sin(HOEK);
const zet = (m, v, w) => { const x = v[0], y = v[1], z = v[2]; return [m[0] * x + m[4] * y + m[8] * z + w * m[12], m[1] * x + m[5] * y + m[9] * z + w * m[13], m[2] * x + m[6] * y + m[10] * z + w * m[14]]; };
const doc = new Document(); const buf = doc.createBuffer(), sc = doc.createScene("reddingsboei"), wortel = doc.createNode("reddingsboei"); sc.addChild(wortel);
const mesh = doc.createMesh("reddingsboei-ring"); let n = 0, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
for (const p of knoop.getMesh().listPrimitives()) {
  const P = p.getAttribute("POSITION"), N = p.getAttribute("NORMAL"), pos = [], nor = [];
  for (let i = 0; i < P.getCount(); i++) {
    // naar de wereld van de boot, terug naar het midden van de ring, de 35 graden terugdraaien: de ring staat dan rechtop in het xy-vlak
    const w = zet(W, P.getElement(i, []), 1), d = [w[0] - mid[0], w[1] - mid[1], w[2] - mid[2]];
    const l = [d[0] * ca - d[2] * sa, d[1], d[0] * sa + d[2] * ca];
    // het hart van de ring groter (de buis blijft even dik): het punt op de hartlijn verschuift naar buiten
    const r = Math.hypot(l[0], l[1]), c = [l[0] / r, l[1] / r], h = [l[0] - c[0] * HART0, l[1] - c[1] * HART0, l[2]];
    const g = [c[0] * HART + h[0], c[1] * HART + h[1], h[2]];
    // plat leggen: het xy-vlak wordt het xz-vlak (y -> z), onderkant op y = 0
    const q = [g[0], g[2] + BUIS, g[1]]; pos.push(...q); for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], q[k]); hi[k] = Math.max(hi[k], q[k]); }
    let nv = zet(W, N.getElement(i, []), 0); const nl = Math.hypot(...nv); nv = nv.map((v) => v / nl);
    const nr = [nv[0] * ca - nv[2] * sa, nv[1], nv[0] * sa + nv[2] * ca]; nor.push(nr[0], nr[2], nr[1]);
  }
  const ix = p.getIndices(), m0 = p.getMaterial();
  const mat = doc.createMaterial(m0.getName()).setBaseColorFactor(m0.getBaseColorFactor()).setRoughnessFactor(m0.getRoughnessFactor()).setMetallicFactor(m0.getMetallicFactor());
  const prim = doc.createPrimitive().setMaterial(mat)
    .setAttribute("POSITION", doc.createAccessor().setType("VEC3").setArray(new Float32Array(pos)).setBuffer(buf))
    .setAttribute("NORMAL", doc.createAccessor().setType("VEC3").setArray(new Float32Array(nor)).setBuffer(buf));
  // het plat leggen spiegelt (y en z wisselen): de driehoeken andersom, anders kijkt de buitenkant naar binnen
  if (ix) { const a = Array.from(ix.getArray()); for (let i = 0; i < a.length; i += 3) [a[i + 1], a[i + 2]] = [a[i + 2], a[i + 1]]; prim.setIndices(doc.createAccessor().setType("SCALAR").setArray(new Uint16Array(a)).setBuffer(buf)); n += a.length / 3; }
  mesh.addPrimitive(prim);
}
wortel.addChild(doc.createNode("reddingsboei-ring").setMesh(mesh));
for (const [naam, x] of [["greep-rechts", -(HART + BUIS)], ["greep-links", HART + BUIS]]) wortel.addChild(doc.createNode(naam).setTranslation([x, BUIS, 0]));
const { writeFileSync } = await import("node:fs"); writeFileSync(doel, await new NodeIO().writeBinary(doc));
console.log(`${doel}: ${n} driehoeken, ${((hi[0] - lo[0]) * 100).toFixed(1)} x ${((hi[1] - lo[1]) * 100).toFixed(1)} x ${((hi[2] - lo[2]) * 100).toFixed(1)} cm (b x h x d), binnen ${((HART - BUIS) * 200).toFixed(0)} cm`);
