// Andere kleren voor een bestaande Cock, zonder de rest van zijn figuur te veranderen (Paul 1-12: Wims shirt en klompen, Daves outfit).
// De Cocks in assets/mensen/ zijn ooit met tools/ubc/bouw.py gemaakt, maar dat script is sindsdien verder gegaan (Bob zette de lijven op
// 30-11 terug); opnieuw bouwen zou hun lijf veranderen. Daarom gaat het bestaande model door Blender (tools/ubc/omkleden.py) en komt
// alles wat niet verandert, terug zoals het was:
//   node tools/ubc/omkleden.mjs uit <persoon.glb> <werk.glb> <map>   → werk.glb: zonder meshopt/kwantisering, texturen als PNG (voor Blender);
//                                                                        de originele KTX2-texturen bewaard in <map>
//   node tools/ubc/omkleden.mjs in  <blender.glb> <map> <uit.glb>      → texturen die al bestonden (zelfde naam) krijgen hun originele
//                                                                        KTX2 terug (bit voor bit); nieuwe texturen blijven PNG (daarna
//                                                                        tools/ktx2/omzetten.mjs); geometrie met meshopt + kwantisering
// Nodig: gltf-transform, meshoptimizer en sharp (GLTF_TRANSFORM = map met node_modules) en ktx.exe van KTX-Software (KTX).
import path from "node:path"; import fs from "node:fs"; import os from "node:os"; import { execFileSync } from "node:child_process"; import { createRequire } from "node:module";
const KLAD = path.join(os.tmpdir(), "claude/e8776558374a48e5/29bd7a28-667b-4b8c-b091-ff0391000952/scratchpad");
const NM = process.env.GLTF_TRANSFORM ?? path.join(KLAD, "blik/node_modules"), KTX = process.env.KTX ?? path.join(KLAD, "ktx2/ktxsw/bin/ktx.exe");
const req = createRequire(path.join(NM, "x.js"));
const { NodeIO } = req("@gltf-transform/core"), { ALL_EXTENSIONS, KHRTextureBasisu, KHRMeshQuantization, EXTMeshoptCompression } = req("@gltf-transform/extensions");
const { dequantize, quantize, reorder } = req("@gltf-transform/functions"), { MeshoptDecoder, MeshoptEncoder } = req("meshoptimizer"), sharp = req("sharp");
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const [modus, a, b, c] = process.argv.slice(2);

if (modus === "uit") {
  const doc = await io.read(a), map = c; fs.mkdirSync(map, { recursive: true }); const lijst = {};
  for (const [i, t] of doc.getRoot().listTextures().entries()) {
    if (t.getMimeType() !== "image/ktx2") continue;
    const naam = t.getName() || `tex${i}`, k = path.join(map, `${i}.ktx2`), uitP = path.join(map, `${i}.png`); fs.writeFileSync(k, t.getImage());
    execFileSync(KTX, ["extract", "--transcode", "rgba8", "--level", "0", k, uitP], { stdio: "ignore", windowsHide: true });   // ETC1S/UASTC → PNG
    const png = fs.readFileSync(uitP);
    lijst[naam] = { ktx2: `${i}.ktx2`, png: `${i}.png` };
    t.setImage(new Uint8Array(png)).setMimeType("image/png");
  }
  for (const e of doc.getRoot().listExtensionsUsed()) if ([KHRTextureBasisu.EXTENSION_NAME, EXTMeshoptCompression.EXTENSION_NAME].includes(e.extensionName)) e.dispose();
  await doc.transform(dequantize());
  for (const e of doc.getRoot().listExtensionsUsed()) if (e.extensionName === KHRMeshQuantization.EXTENSION_NAME) e.dispose();
  fs.writeFileSync(path.join(map, "texturen.json"), JSON.stringify(lijst, null, 1)); await io.write(b, doc);
  console.log("uit:", b, Object.keys(lijst).length, "texturen bewaard");
} else if (modus === "in") {
  const doc = await io.read(a), map = b, lijst = JSON.parse(fs.readFileSync(path.join(map, "texturen.json"), "utf8")); let terug = 0, nieuw = [];
  for (const t of doc.getRoot().listTextures()) {
    const o = lijst[t.getName()];
    // op naam: omkleden.py verandert geen bestaande afbeelding en geeft nieuwe een eigen naam (Blender schrijft een PNG soms anders weg)
    if (o && t.getMimeType() !== "image/ktx2") { t.setImage(new Uint8Array(fs.readFileSync(path.join(map, o.ktx2)))).setMimeType("image/ktx2"); terug++; }
    else nieuw.push(t.getName());
  }
  if (terug) doc.createExtension(KHRTextureBasisu).setRequired(true);
  // zoals de bouwstraat (gltf-transform meshopt --level medium): kwantiseren en meshopt
  await doc.transform(reorder({ encoder: MeshoptEncoder, target: "size" }), quantize({ pattern: /^(POSITION|NORMAL|TANGENT|TEXCOORD_\d+|JOINTS_\d+|WEIGHTS_\d+)$/ }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  await io.write(c, doc);
  console.log("in:", c, terug, "texturen origineel terug; nieuw/veranderd:", nieuw.join(", ") || "geen");
} else { console.error("gebruik: omkleden.mjs uit <persoon.glb> <werk.glb> <map> | in <blender.glb> <map> <uit.glb>"); process.exit(2); }
