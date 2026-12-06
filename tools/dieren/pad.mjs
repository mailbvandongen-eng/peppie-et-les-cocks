// node tools/dieren/pad.mjs <bron.glb> <uit.glb>
// De pad bij het zwembad (wachtrij nr. 2d, 1-12). Soort: in de Lot-et-Garonne is de gewone pad de *Bufo spinosus* (crapaud épineux),
// de zuidwestelijke zustersoort van *Bufo bufo*; bruin tot roodbruin, wrattig, koperkleurige ogen, vrouwtjes 10-15 cm, mannetjes 7-9 cm.
// Model: "Toad" van denis_cliofas (Sketchfab e9bae0fdbd614c7e94098a7c20e8706a, CC BY 4.0; ophalen met
// `node tools/haal.mjs e9bae0fdbd614c7e94098a7c20e8706a <bron.glb>`): een echte bruine wrattige pad (retopo van een scan van een
// reuzenpad), zonder skelet. Alleen de pad gaat mee (blad en regendruppels eruit).
// Ware grootte (Bob 6-12, ref/zwembad-tegels-pad-zeehond.jpg: "de dikke pad", een flinke vrouw): van snuit tot achterpoten 15 cm, het lijf
// dikker gemaakt (25 % breder, 16 % hoger rond rug en flanken; de poten blijven); onderkant op y = 0, snuit naar +Z.
// Bewegingen (zonder skelet: twee vormsleutels en de knoop 'lijf'):
//   vormsleutel 'keel'     de keel zakt 3 mm (padden pompen lucht met de mondbodem; Bufo heeft geen kwaakblaas)
//   vormsleutel 'gestrekt' de achterpoten gestrekt naar achter (afzet bij springen)
//   clips: 'zitten' (ademen, lus 2,4 s), 'keel' (keel pompen, lus 1 s), 'hup' (één sprongetje van 11 cm vooruit, 0,5 s),
//          'duik' (het water in: 15 cm omhoog-vooruit, dan neus omlaag 30 cm diep en 40 cm ver, 0,8 s; door de waterlijn op ± 0,45 s),
//          'kruip' (één kruipstap: lijf wiegt, poten half gestrekt, lus 0,7 s; de code schuift hem vooruit),
//          'zwem' (schoolslag met de achterpoten, neus iets omhoog, lus 0,9 s)
// Modules: gltf-transform, meshoptimizer en sharp uit GLTF_MODULES (standaard de map node_modules van de kladmap 'blik').
import { createRequire } from "node:module";
const M = process.env.GLTF_MODULES ?? "node_modules"   /* zet GLTF_MODULES op de map node_modules met @gltf-transform */;
const req = createRequire(M.replace(/\/?$/, "/"));
const { NodeIO } = req("@gltf-transform/core"), { ALL_EXTENSIONS } = req("@gltf-transform/extensions");
const { transformPrimitive, textureCompress, meshopt, prune, dedup } = req("@gltf-transform/functions");
const MO = req("meshoptimizer"), sharp = req("sharp");
const [BRON, UIT] = process.argv.slice(2);
if (!BRON || !UIT) { console.log("gebruik: node tools/dieren/pad.mjs <bron.glb> <uit.glb>"); process.exit(1); }
const LENGTE = 0.15, DIK = { breed: 1.25, hoog: 1.16 };

await MO.MeshoptEncoder.ready; await MO.MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MO.MeshoptDecoder, "meshopt.encoder": MO.MeshoptEncoder });
const doc = await io.read(BRON), root = doc.getRoot(), scene = root.listScenes()[0];
const nd = root.listNodes().find((n) => n.getName() === "Frog_low_Frog_0"), mesh = nd.getMesh(), prim = mesh.listPrimitives()[0];
transformPrimitive(prim, nd.getWorldMatrix());
for (const m of root.listMeshes()) if (m !== mesh) m.dispose();
for (const n of root.listNodes()) n.dispose();

// op maat: snuit-achterpoot 12 cm, midden op x = z = 0, onderkant op y = 0
const P = prim.getAttribute("POSITION"), n = P.getCount(), e = [0, 0, 0], mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
for (let i = 0; i < n; i++) { P.getElement(i, e); for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], e[k]); mx[k] = Math.max(mx[k], e[k]); } }
const s = LENGTE / (mx[2] - mn[2]), c = [(mn[0] + mx[0]) / 2, mn[1], (mn[2] + mx[2]) / 2];
const pos = new Float32Array(n * 3);
for (let i = 0; i < n; i++) { P.getElement(i, e); for (let k = 0; k < 3; k++) pos[i * 3 + k] = (e[k] - c[k]) * s; }
P.setArray(pos);
let H = (mx[1] - mn[1]) * s, B = (mx[0] - mn[0]) * s; const L = LENGTE;
// dikker: rug en flanken naar buiten en omhoog, de poten (laag en ver naar opzij of achter) niet
{ const glad_ = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < n; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    const w = glad_(H * 0.12, H * 0.4, y) * (1 - glad_(L * 0.28, L * 0.46, Math.abs(z + L * 0.03))) * (1 - glad_(B * 0.36, B * 0.56, Math.abs(x)));
    pos[i * 3] = x * (1 + (DIK.breed - 1) * w); pos[i * 3 + 1] = H * 0.12 + (y - H * 0.12) * (1 + (DIK.hoog - 1) * w); }
  P.setArray(pos); let hy = 0, bx = 0; for (let i = 0; i < n; i++) { hy = Math.max(hy, pos[i * 3 + 1]); bx = Math.max(bx, Math.abs(pos[i * 3])); } H = hy; B = bx * 2; }
console.log(`pad: ${(B * 100).toFixed(1)} breed, ${(H * 100).toFixed(1)} hoog, ${(L * 100).toFixed(1)} cm lang (schaal ${s.toFixed(3)})`);

// vormsleutels
const glad = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const keel = new Float32Array(n * 3), strek = new Float32Array(n * 3);
for (let i = 0; i < n; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
  // keel: onder de kop (voorste 40 %, onderste 35 % van de hoogte), het midden het meest
  const w = glad(L * 0.1, L * 0.3, z) * (1 - glad(H * 0.2, H * 0.4, y)) * (1 - glad(B * 0.12, B * 0.25, Math.abs(x)));
  keel[i * 3 + 1] = -0.003 * w; keel[i * 3 + 2] = 0.001 * w;
  // achterpoten: alles achter het lijf en laag, hoe verder naar achter hoe meer naar achter getrokken (1,9 ×)
  const a = 1 - glad(H * 0.35, H * 0.55, y);
  if (z < -L * 0.02) { strek[i * 3 + 2] = -(-L * 0.02 - z) * 0.9 * a; strek[i * 3 + 1] = -0.002 * a; } }
const acc = (arr) => doc.createAccessor().setType("VEC3").setArray(arr);
prim.addTarget(doc.createPrimitiveTarget("keel").setAttribute("POSITION", acc(keel)));
prim.addTarget(doc.createPrimitiveTarget("gestrekt").setAttribute("POSITION", acc(strek)));
mesh.setWeights([0, 0]).setName("pad").setExtras({ targetNames: ["keel", "gestrekt"] });

const pad = doc.createNode("pad"), lijf = doc.createNode("lijf").setMesh(mesh); pad.addChild(lijf); scene.addChild(pad);

// clips
const buf = root.listBuffers()[0];
const kanaal = (anim, pad_, tijden, waarden, type) => { const smp = doc.createAnimationSampler().setInput(doc.createAccessor().setType("SCALAR").setArray(new Float32Array(tijden)).setBuffer(buf))
    .setOutput(doc.createAccessor().setType(type).setArray(new Float32Array(waarden.flat())).setBuffer(buf)).setInterpolation("LINEAR");
  anim.addSampler(smp).addChannel(doc.createAnimationChannel().setTargetNode(lijf).setTargetPath(pad_).setSampler(smp)); };
const qx = (g) => { const h = (g * Math.PI) / 360; return [Math.sin(h), 0, 0, Math.cos(h)]; };   // draaien om x: + = neus omlaag
const clip = (naam, f) => { const a = doc.createAnimation(naam); f(a); };
clip("zitten", (a) => { kanaal(a, "scale", [0, 1.2, 2.4], [[1, 1, 1], [1.02, 1.03, 1], [1, 1, 1]], "VEC3"); kanaal(a, "weights", [0, 2.4], [[0, 0], [0, 0]], "SCALAR"); });
clip("keel", (a) => { const t = [0, 0.15, 0.3, 0.5, 0.65, 0.8, 1.0]; kanaal(a, "weights", t, [[0, 0], [1, 0], [0.2, 0], [1, 0], [0.1, 0], [0.8, 0], [0, 0]], "SCALAR"); });
clip("hup", (a) => { const t = [0, 0.08, 0.2, 0.36, 0.5];
  kanaal(a, "translation", t, [[0, 0, 0], [0, 0.004, 0.005], [0, 0.045, 0.06], [0, 0.012, 0.1], [0, 0, 0.11]], "VEC3");
  kanaal(a, "rotation", t, [qx(0), qx(-18), qx(-5), qx(8), qx(0)], "VEC4");
  kanaal(a, "weights", t, [[0, 0], [0, 0.6], [0, 1], [0, 0.3], [0, 0]], "SCALAR"); });
clip("duik", (a) => { const t = [0, 0.1, 0.25, 0.45, 0.6, 0.8];
  kanaal(a, "translation", t, [[0, 0, 0], [0, 0.01, 0.02], [0, 0.07, 0.15], [0, -0.1, 0.28], [0, -0.2, 0.34], [0, -0.3, 0.4]], "VEC3");
  kanaal(a, "rotation", t, [qx(0), qx(-25), qx(0), qx(45), qx(55), qx(60)], "VEC4");
  kanaal(a, "weights", t, [[0, 0], [0, 0.7], [0, 1], [0, 1], [0, 1], [0, 1]], "SCALAR"); });

clip("kruip", (a) => { const t = [0, 0.18, 0.35, 0.53, 0.7], qz = (g) => { const h = (g * Math.PI) / 360; return [0, 0, Math.sin(h), Math.cos(h)]; };
  kanaal(a, "translation", t, [[0, 0, 0], [0, 0.006, 0], [0, 0.002, 0], [0, 0.006, 0], [0, 0, 0]], "VEC3");
  kanaal(a, "rotation", t, [qz(0), qz(6), qz(0), qz(-6), qz(0)], "VEC4");
  kanaal(a, "weights", t, [[0, 0], [0, 0.35], [0, 0], [0, 0.35], [0, 0]], "SCALAR"); });
clip("zwem", (a) => { const t = [0, 0.25, 0.45, 0.9];
  kanaal(a, "rotation", t, [qx(-10), qx(-6), qx(-10), qx(-10)], "VEC4");
  kanaal(a, "weights", t, [[0, 0], [0, 1], [0, 0.4], [0, 0]], "SCALAR"); });

await doc.transform(dedup(), prune({ keepLeaves: true }), textureCompress({ encoder: sharp, targetFormat: "webp", resize: [512, 512] }), meshopt({ encoder: MO.MeshoptEncoder, level: "medium" }));
await io.write(UIT, doc);
console.log("geschreven:", UIT);
