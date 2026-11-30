// node (vanuit /root/tools/homo-assets, voor de modules) krimp.mjs <in.glb> <uit.glb> <regel> <maat>. Voorbeelden: esdoorn "Billboard" 256, paul "mesh:^Object_4$" 128.
// Verkleint alleen afbeeldingen die je in het spel nooit groot ziet: de verre plaatjes (Billboard) van de esdoorns, de GoPro op Pauls hoofd.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
const [, , inF, uitF, regel, maatS] = process.argv; const re = new RegExp(regel.replace(/^mesh:/, "")), maat = +maatS;
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(inF); let n = 0;
for (const t of doc.getRoot().listTextures()) {
  const gebruikers = []; if (!regel.startsWith("mesh:")) for (const m of doc.getRoot().listMaterials()) if ([m.getBaseColorTexture(), m.getNormalTexture(), m.getMetallicRoughnessTexture(), m.getOcclusionTexture(), m.getEmissiveTexture()].includes(t)) gebruikers.push(m.getName());
  for (const me of doc.getRoot().listMeshes()) for (const p of me.listPrimitives()) { const m = p.getMaterial(); if (m && [m.getBaseColorTexture(), m.getNormalTexture(), m.getMetallicRoughnessTexture()].includes(t)) gebruikers.push(me.getName()); }
  if (!gebruikers.length || !gebruikers.every((g) => re.test(g))) continue;
  const img = t.getImage(), meta = await sharp(Buffer.from(img)).metadata(); if (Math.max(meta.width, meta.height) <= maat) continue;
  const uit = await sharp(Buffer.from(img)).resize(maat, maat, { fit: "inside" }).webp({ quality: 85 }).toBuffer(); t.setImage(new Uint8Array(uit)).setMimeType("image/webp"); n++;
}
await io.write(uitF, doc); console.log("verkleind", n);
