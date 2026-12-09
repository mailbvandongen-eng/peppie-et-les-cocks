// GLTF_NM=<node_modules met @gltf-transform> node tools/brug/alfa.mjs <in.glb> [<materiaal> ...]
// Zet de genoemde materialen (standaard 'balustrade') op alfa-masker (MASK, grens 0,5) en dubbelzijdig, in hetzelfde bestand.
// Blender 5.3 schrijft een gekoppelde alfa als BLEND (doorzichtig, sorteren, duurder); voor doorkijkgaten is een masker goed en goedkoper.
import { createRequire } from "module"; import path from "path";
const req = createRequire(path.join(process.env.GLTF_NM ?? path.resolve("node_modules"), "x.js"));
const { NodeIO } = req("@gltf-transform/core"); const { ALL_EXTENSIONS } = req("@gltf-transform/extensions");
const [, , IN, ...namen] = process.argv; const doel = namen.length ? namen : ["balustrade"];
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const doc = await io.read(IN); let n = 0;
for (const m of doc.getRoot().listMaterials()) if (doel.includes(m.getName())) { m.setAlphaMode("MASK").setAlphaCutoff(0.5).setDoubleSided(true); n++; }
await io.write(IN, doc); console.log(path.basename(IN), "alfa-masker op", n, "materiaal");
