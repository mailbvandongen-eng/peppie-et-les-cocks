// (ook voor de duiventil, tools/binnen) GEEN_MESHOPT=1: niet samenpersen (de ventilator: dan kloppen zijn uv's niet meer)
// FOUT=0.01: grover vereenvoudigen (standaard 0.001; de eierdoos had 39 000 driehoeken)
// node (vanuit /root/tools/homo-assets, voor de modules) maak.mjs <in.glb> <uit.glb> <hoogte m> <tex px> [weg-regex] [simplify] [anim-regex]
// hoogte 0: niet schalen (dieren met een skelet: hun maat meet het spel zelf, getBounds kent de houding niet).
// Een dier of gebouwtje voor de schapenweide (Bob 1-12): op ware hoogte, pootjes/onderkant op 0, midden in de oorsprong,
// afbeeldingen als webp op tex px, meshopt. weg-regex: meshes die eruit gaan (het zadel van de ezel).
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune, dedup, getBounds, textureCompress, meshopt, weld, simplify, metalRough, resample } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const [, , a, b, hoogS, texS, weg, simp, anim] = process.argv, doc = await io.read(a), R = doc.getRoot();
if (weg) { const re = new RegExp(weg); for (const n of R.listNodes()) if (n.getMesh() && re.test(n.getMesh().getName())) { n.getMesh().dispose(); n.dispose(); } }
if (anim) { const re = new RegExp(anim); for (const x of R.listAnimations()) if (!re.test(x.getName())) { for (const s of x.listSamplers()) { s.getInput()?.dispose(); s.getOutput()?.dispose(); s.dispose(); } for (const c of x.listChannels()) c.dispose(); x.dispose(); } }
if (simp && +simp < 1) await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: +simp, error: +(process.env.FOUT ?? 0.001) }));
const sc = R.listScenes()[0]; let bb = getBounds(sc);
if (+hoogS > 0) { const s = +hoogS / (bb.max[1] - bb.min[1]);
const w = doc.createNode("schaal").setScale([s, s, s]); for (const n of sc.listChildren()) { sc.removeChild(n); w.addChild(n); } sc.addChild(w);
bb = getBounds(sc); w.setTranslation([-(bb.min[0] + bb.max[0]) / 2, -bb.min[1], -(bb.min[2] + bb.max[2]) / 2]); }
await doc.transform(metalRough(), resample(), dedup(), prune(), textureCompress({ encoder: sharp, targetFormat: "webp", resize: [+texS, +texS], quality: 85 }), ...(process.env.GEEN_MESHOPT ? [] : [meshopt({ encoder: MeshoptEncoder, level: "medium" })]));
await io.write(b, doc); bb = getBounds(sc);
let n = 0; for (const me of R.listMeshes()) for (const p of me.listPrimitives()) n += (p.getIndices()?.getCount() ?? 0) / 3;
console.log(b, "driehoeken", Math.round(n), "maat", bb.min.map((x) => x.toFixed(2)), bb.max.map((x) => x.toFixed(2)));
