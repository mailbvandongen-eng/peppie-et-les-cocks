// (Bob 5-12) De koel-vriescombinatie van de keuken in de duiventil, met deuren die later open kunnen (koelkast openen, biertje pakken).
// Bron: "Refrigerator" — patrakeevasveta, Sketchfab (uid 38a739d5361547b7b8b7d87ab73c9fa3), CC BY 4.0: twee koelkasten, één dicht en één open,
// met losse deuren, glazen plateaus en laden. We houden de dichte, en hangen elke deur aan een eigen scharnier-node ("deur" boven, "vriesdeur"
// onder): draai die om y en de deur zwaait open om de scharnierkant. Ware grootte: 1,80 m hoog (de koelkast op de video komt tot schouderhoogte).
// Voorkant +Z, onderkant op y = 0, midden in de oorsprong.
//   cd /root/tools/homo-assets && node <spelmap>/tools/binnen/koelkast.mjs <in.glb> <uit.glb>
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { prune, dedup, getBounds, textureCompress, meshopt, flatten, clearNodeTransform, metalRough } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const [, , a, b, hoogS = "1.80"] = process.argv, doc = await io.read(a), R = doc.getRoot(), sc = R.listScenes()[0];
// de open koelkast eruit (de node "refrigerator" met zijn kinderen; de dichte heet "refrigerator.001")
const weg = (n) => { for (const c of n.listChildren()) weg(c); n.getMesh()?.dispose(); n.dispose(); };
for (const n of R.listNodes()) if (n.getName() === "refrigerator") weg(n);
await doc.transform(flatten());
for (const n of R.listNodes()) if (n.getMesh()) clearNodeTransform(n);
const meshNodes = R.listNodes().filter((n) => n.getMesh());
const bb = getBounds(sc), H = bb.max[1] - bb.min[1], s = +hoogS / H;
// deuren: alles met "door" of "handle" in de naam, boven of onder de naad (de vriesdeur is de onderste 0,88 van 2,03 m)
const naad = bb.min[1] + 0.88 / 2.03 * H, deuren = { deur: [], vriesdeur: [] };
for (const n of meshNodes) { if (!/door|handle/i.test(n.getName())) continue; const nb = getBounds(n); deuren[(nb.min[1] + nb.max[1]) / 2 > naad ? "deur" : "vriesdeur"].push(n); }
const top = doc.createNode("koelkast"), schaal = doc.createNode("schaal").setScale([s, s, s]); top.addChild(schaal);
for (const n of sc.listChildren()) { sc.removeChild(n); schaal.addChild(n); }
sc.addChild(top);
for (const [naam, lijst] of Object.entries(deuren)) {
  // het scharnier: aan de kant zonder handgreep
  const db = lijst.map((n) => getBounds(n)).reduce((p, q) => ({ min: p.min.map((v, i) => Math.min(v, q.min[i])), max: p.max.map((v, i) => Math.max(v, q.max[i])) }));
  const greep = lijst.filter((n) => /handle/i.test(n.getName())).map((n) => getBounds(n))[0], gx = (greep.min[0] + greep.max[0]) / 2, hx = Math.abs(gx - db.min[0]) > Math.abs(gx - db.max[0]) ? db.min[0] : db.max[0];
  // diepte: de voorkant van het deurblad (zonder de greep): daar zit het scharnier van een echte koelkast, zo zwaait de deur naar buiten
  const hz = Math.max(...lijst.filter((n) => !/handle/i.test(n.getName())).map((n) => getBounds(n).max[2]));
  const piv = doc.createNode(naam).setTranslation([hx, 0, hz]); schaal.addChild(piv);
  for (const n of lijst) { schaal.removeChild(n); n.setTranslation([-hx, 0, -hz]); piv.addChild(n); }
  piv.setExtras({ scharnier: hx > (bb.min[0] + bb.max[0]) / 2 ? "rechts" : "links" });
  console.log(naam, lijst.map((n) => n.getName()).join(", "), "scharnier", hx > (bb.min[0] + bb.max[0]) / 2 ? "rechts (+x)" : "links (-x)");
}
// midden in de oorsprong, onderkant op 0
const nb = getBounds(sc); top.setTranslation([-(nb.min[0] + nb.max[0]) / 2, -nb.min[1], -(nb.min[2] + nb.max[2]) / 2]);
await doc.transform(metalRough(), dedup(), prune(), textureCompress({ encoder: sharp, targetFormat: "webp", resize: [512, 512], quality: 85 }), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
await io.write(b, doc);
const eind = getBounds(sc); let tri = 0; for (const m of R.listMeshes()) for (const p of m.listPrimitives()) tri += (p.getIndices()?.getCount() ?? 0) / 3;
console.log(b, "driehoeken", tri, "maat", eind.min.map((v) => v.toFixed(3)), eind.max.map((v) => v.toFixed(3)));
