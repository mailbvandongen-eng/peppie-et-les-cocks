// node tools/rook-wijn/maak.mjs <map met de ruwe Sketchfab-modellen> — sigaret, pakje Marlboro, rode en witte wijnfles en een wijnglas met witte wijn
// voor de steigertalk met Jan en Nicole (Bob 5-12). Haal de ruwe modellen eerst op met tools/haal.mjs (uid's hieronder; bronnen in assets/bronnen.json).
// Per model: oude spec/gloss-materialen naar metal/rough (three.js kent alleen dat), alleen de stukken die we willen, alles in één assenstelsel
// (de bodem op y = 0, midden op x = z = 0; de sigaret ligt langs +z met het filter op z = 0), op de echte maat, texturen webp en meshopt.
// GLTF_NM = node_modules met @gltf-transform, meshoptimizer en sharp (standaard /root/tools/homo-assets/node_modules).
import { createRequire } from "module"; import path from "path";
const req = createRequire(path.join(process.env.GLTF_NM ?? "/root/tools/homo-assets/node_modules", "x.js"));
const { NodeIO } = req("@gltf-transform/core"); const { ALL_EXTENSIONS } = req("@gltf-transform/extensions");
const { metalRough, flatten, clearNodeTransform, transformMesh, prune, dedup, weld, textureCompress, meshopt, getBounds } = req("@gltf-transform/functions");
const { MeshoptEncoder } = req("meshoptimizer"); const sharp = req("sharp"); await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const RUW = process.argv[2] ?? "tools/rook-wijn/ruw";

/** bron: ruw bestand; weg: regex van knopen die eruit gaan; maat: { as: "x"|"y"|"z" (de lengteas in het ruwe model), lengte (m) };
 *  liggend: de lengteas wordt +z en het begin (filter) komt op z = 0; omdraaien: het andere uiteinde is het begin. */
async function maak({ bron, uit, weg = null, as = "y", lengte, liggend = false, omdraaien = false, tex = 512, kleur = null }) {
  const doc = await io.read(path.join(RUW, bron)); await doc.transform(metalRough());
  const root = doc.getRoot(), scene = root.listScenes()[0];
  if (weg) for (const n of root.listNodes()) if (weg.test(n.getName())) n.dispose();
  await doc.transform(flatten());
  for (const n of root.listNodes()) if (n.getMesh()) clearNodeTransform(n);
  for (const n of root.listNodes()) if (!n.getMesh() && !n.listChildren().length) n.dispose();
  const b = getBounds(scene), i = { x: 0, y: 1, z: 2 }[as], L = b.max[i] - b.min[i], s = lengte / L;
  const c = [0, 1, 2].map((k) => (b.min[k] + b.max[k]) / 2);
  // de matrix (kolom-voor-kolom): eerst verschuiven, dan schalen, dan de as draaien
  const M = new Array(16).fill(0); M[15] = 1;
  if (!liggend) { for (let k = 0; k < 3; k++) M[k * 5] = s; M[12] = -c[0] * s; M[13] = -b.min[1] * s; M[14] = -c[2] * s; }
  else { // lengteas -> z (begin op 0), de andere twee om het midden
    const rest = [0, 1, 2].filter((k) => k !== i), r = omdraaien ? -1 : 1, start = omdraaien ? b.max[i] : b.min[i];
    // nieuwe x = oude rest[0], nieuwe y = oude rest[1], nieuwe z = r * (oude i - start)
    M[rest[0] * 4 + 0] = s; M[rest[1] * 4 + 1] = s * r; M[i * 4 + 2] = s * r;   // r ook op y: een spiegeling op één as zou de vlakken binnenstebuiten keren
    M[12] = -c[rest[0]] * s; M[13] = -c[rest[1]] * s * r; M[14] = -start * s * r; }
  for (const m of root.listMeshes()) transformMesh(m, M);
  if (kleur) for (const m of root.listMaterials()) { const k = kleur[m.getName()]; if (k) { m.setBaseColorFactor(k.kleur); if (k.ruw != null) m.setRoughnessFactor(k.ruw); if (k.metaal != null) m.setMetallicFactor(k.metaal); } }
  await doc.transform(prune(), dedup(), weld(), textureCompress({ encoder: sharp, targetFormat: "webp", resize: [tex, tex], quality: 90 }), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
  await io.write(uit, doc);
  const n = getBounds(root.listScenes()[0]); let tri = 0; for (const m of root.listMeshes()) for (const p of m.listPrimitives()) tri += (p.getIndices()?.getCount() ?? 0) / 3;
  console.log(uit, "min", n.min.map((v) => +(v * 100).toFixed(2)), "max", n.max.map((v) => +(v * 100).toFixed(2)), "cm; driehoeken", tri, "; materialen", root.listMaterials().map((m) => m.getName()).join(", "));
}
// sigaret: “Cigarette - daily3D” van RomanMaksy (sketchfab eff40b1550e0466a9c3273a519139143, CC-BY 4.0); echt 84 mm lang, Ø 7,8 mm
await maak({ bron: "sigaret-daily.glb", uit: "assets/drank/sigaret.glb", as: "x", lengte: 0.084, liggend: true, omdraaien: process.env.OMDRAAIEN === "1", tex: 256 });
// pakje: “Marlboro Pack of 20 Cigarettes” van vmek3d (sketchfab 4eb251a5b2874b3ea329da82db428a5d, CC-BY 4.0); echt 5,5 cm breed, 8,8 cm hoog, 2,2 cm dik (dicht)
await maak({ bron: "pakje-vmek.glb", uit: "assets/drank/marlboro-pakje.glb", as: "x", lengte: 0.055, tex: 512 });
// rode wijn: de fles uit “Wine Bottle and Glass” van JoeDev (sketchfab 13027525814d4c4ea07d4e12549cb9ef, CC-BY 4.0); 75 cl, 30 cm hoog
await maak({ bron: "wijn-joedev.glb", uit: "assets/drank/wijnfles-rood.glb", weg: /^polySurface[34]_/, as: "y", lengte: 0.30, tex: 512 });
// witte wijn: “Classic wine bottle with label” van ilya.terekhin (sketchfab 7ce93c8c3db74d3eb6421b5579717938, CC-BY 4.0); groen glas, 30 cm
await maak({ bron: "fles-ilya.glb", uit: "assets/drank/wijnfles-wit.glb", as: "y", lengte: 0.30, tex: 512 });
// wijnglas: “VINUM EXTREME CHARDONNAY” van 3DDomino (sketchfab 3883d1fa36dc4030a9754366e6d35774, CC-BY 4.0); 21 cm hoog, de wijn lichtgeel (witte wijn)
await maak({ bron: "wit-vinum.glb", uit: "assets/drank/wijnglas-wit.glb", as: "y", lengte: 0.21, kleur: { Clear_Shiny_Plastic_Yellow: { kleur: [0.86, 0.72, 0.28, 0.55], ruw: 0.05, metaal: 0 }, Glass_Basic_White: { kleur: [0.9, 0.94, 0.95, 0.22], ruw: 0.04, metaal: 0 } } });
