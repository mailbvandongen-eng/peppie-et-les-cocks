// node tools/ktx2/meshopt.mjs <bestand.glb> ... — verliesloos kleiner: EXT_meshopt_compression op .glb's die nog ruwe geometrie hebben,
// ZONDER kwantisering en ZONDER filters (alleen de meshopt-codec op dezelfde bytes). Daarna wordt gecontroleerd dat alle punten, normalen, uv's,
// gewichten, morph-doelen, botmatrices en animaties bit voor bit gelijk zijn; alleen de volgorde van de drie hoekpunten binnen een driehoek
// mag draaien (zelfde driehoek, zelfde draairichting). Zo niet, dan blijft het bestand zoals het was.
// Waarom: KTX2-texturen zijn op de telefoon 4–8× lichter in het geheugen, maar soms iets groter om te downloaden dan WebP; dit maakt dat goed
// (plan-snelheid stap 7). Let op: wie zo'n bestand laadt, moet setMeshoptDecoder(...) doen (alle laders in src/ en tools/ doen dat al,
// behalve die van drank/fristi.glb in src/main.js: dat bestand dus niet).
import path from "node:path"; import fs from "node:fs"; import os from "node:os"; import { createRequire } from "node:module";
const NM = process.env.GLTF_TRANSFORM ?? path.join(os.tmpdir(), "claude/e8776558374a48e5/29bd7a28-667b-4b8c-b091-ff0391000952/scratchpad/blik/node_modules");
const req = createRequire(path.join(NM, "x.js"));
const { NodeIO } = req("@gltf-transform/core"), { ALL_EXTENSIONS, EXTMeshoptCompression } = req("@gltf-transform/extensions"), { MeshoptDecoder, MeshoptEncoder } = req("meshoptimizer");
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

const delen = (d) => { const out = [];
  for (const m of d.getRoot().listMeshes()) for (const [j, p] of m.listPrimitives().entries()) { const k = `${m.getName()}#${j}`;
    for (const s of p.listSemantics()) out.push([k + s, p.getAttribute(s)]); if (p.getIndices()) out.push([k + ":idx", p.getIndices(), p]);
    for (const [i, t] of p.listTargets().entries()) for (const s of t.listSemantics()) out.push([k + ":t" + i + s, t.getAttribute(s)]); }
  for (const a of d.getRoot().listAnimations()) for (const [i, s] of a.listSamplers().entries()) { out.push([a.getName() + i + "in", s.getInput()]); out.push([a.getName() + i + "out", s.getOutput()]); }
  for (const s of d.getRoot().listSkins()) if (s.getInverseBindMatrices()) out.push(["ibm" + s.getName(), s.getInverseBindMatrices()]);
  return out; };
/** Zelfde driehoeken (elke driehoek mag rondgedraaid zijn: abc = bca = cab), zelfde volgorde van driehoeken. */
const zelfdeDriehoeken = (x, y) => { if (x.length !== y.length || x.length % 3) return false;
  for (let i = 0; i < x.length; i += 3) { const a = [x[i], x[i + 1], x[i + 2]], b = [y[i], y[i + 1], y[i + 2]];
    if (!(a[0] === b[0] && a[1] === b[1] && a[2] === b[2]) && !(a[0] === b[1] && a[1] === b[2] && a[2] === b[0]) && !(a[0] === b[2] && a[1] === b[0] && a[2] === b[1])) return false; }
  return true; };
const gelijk = (A, B) => { const a = delen(A), b = delen(B); if (a.length !== b.length) return "aantal onderdelen";
  for (let i = 0; i < a.length; i++) { const x = a[i][1].getArray(), y = b[i][1].getArray(); if (a[i][0] !== b[i][0]) return "volgorde " + a[i][0];
    if (a[i][0].endsWith(":idx")) { const mode = a[i][2].getMode(); if (mode === 4 ? !zelfdeDriehoeken(x, y) : (x.length !== y.length || x.some((v, k) => v !== y[k]))) return "driehoeken " + a[i][0]; continue; }
    if (x.length !== y.length || x.constructor !== y.constructor) return "soort " + a[i][0];
    for (let k = 0; k < x.length; k++) if (x[k] !== y[k] && !(Number.isNaN(x[k]) && Number.isNaN(y[k]))) return "waarde " + a[i][0]; }
  return null; };

for (const f of process.argv.slice(2)) {
  const d = await io.read(f);
  if (d.getRoot().listExtensionsUsed().some((e) => e.extensionName === "EXT_meshopt_compression")) { console.log(`${f}: heeft al meshopt`); continue; }
  d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });   // QUANTIZE zonder quantize() = geen filters
  const bin = await io.writeBinary(d), voor = fs.statSync(f).size;
  const fout = gelijk(await io.read(f), await io.readBinary(bin));
  if (fout) { console.log(`${f}: NIET gedaan, verschil in ${fout}`); continue; }
  if (bin.byteLength >= voor) { console.log(`${f}: niet kleiner (${voor} → ${bin.byteLength})`); continue; }
  fs.writeFileSync(f, bin); console.log(`${f}: ${(voor / 1024).toFixed(0)} → ${(bin.byteLength / 1024).toFixed(0)} kB, alles gelijk`);
}
