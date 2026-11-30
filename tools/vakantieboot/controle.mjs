// GLTF_NM=<node_modules met @gltf-transform> node tools/vakantieboot/controle.mjs <model.glb>
// Meet met stralen: halve breedte van 'romp' tegen 'romp-botsing', waterlijnlengte op het hart, rompbodem bij de schroeven,
// en de hoogte van 'loopvlak' boven de matrassen.
import { createRequire } from "node:module";
const req = createRequire(process.env.GLTF_NM.split(String.fromCharCode(92)).join("/").replace(/\/?$/, "/x.js"));
const { NodeIO } = req("@gltf-transform/core"); const { ALL_EXTENSIONS } = req("@gltf-transform/extensions"); const { MeshoptDecoder } = req("meshoptimizer");
await MeshoptDecoder.ready;
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder }).read(process.argv[2]);
const mul = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]];
function tris(name) {
  const out = [];
  for (const n of doc.getRoot().listNodes()) {
    if (n.getName() !== name || !n.getMesh()) continue; const W = n.getWorldMatrix();
    for (const p of n.getMesh().listPrimitives()) {
      const pos = p.getAttribute("POSITION"), idx = p.getIndices(), e = [0, 0, 0];
      const v = (i) => mul(W, pos.getElement(i, e).slice());
      for (let i = 0; i < idx.getCount(); i += 3) out.push([v(idx.getScalar(i)), v(idx.getScalar(i + 1)), v(idx.getScalar(i + 2))]);
    }
  }
  return out;
}
// snijpunten van een lijn o + t*d met driehoeken -> lijst t
function hits(T, o, d) {
  const r = [];
  for (const [a, b, c] of T) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const p = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]];
    const det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2]; if (Math.abs(det) < 1e-12) continue;
    const s = [o[0] - a[0], o[1] - a[1], o[2] - a[2]]; const u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / det; if (u < 0 || u > 1) continue;
    const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]];
    const w = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; if (w < 0 || u + w > 1) continue;
    r.push((e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det);
  }
  return r.sort((a, b) => a - b);
}
const romp = tris("romp"), bots = tris("romp-botsing"), lv = tris("loopvlak");
const hw = (T, y, z) => { const h = hits(T, [-5, y, z], [1, 0, 0]); return h.length ? (Math.max(...h) - 5) : NaN; };
console.log("halve breedte (m)   z     y   zichtbaar  botsing  verschil");
let slechtst = 0;
for (const z of [-3.52, -3.45, -3.4, -3.3, -3.2, -3.0, -2.9, -2.5, -2.0, -1.0, 0, 1.0, 2.0, 2.5, 2.8, 3.0, 3.2, 3.4, 3.6])
  for (const y of [-0.3, 0.0, 0.3, 0.6, 1.0]) {
    const a = hw(romp, y, z), b = hw(bots, y, z); if (isNaN(a)) continue; slechtst = Math.min(slechtst, (b || 0) - a);
    console.log(`  ${z.toFixed(2).padStart(6)} ${y.toFixed(1).padStart(5)}  ${a.toFixed(3).padStart(8)} ${(isNaN(b) ? "  --  " : b.toFixed(3)).padStart(8)} ${((b || 0) - a).toFixed(3).padStart(8)}`);
  }
console.log("grootste uitsteek zichtbare romp buiten botsing:", (-slechtst).toFixed(3), "m");
const wl = hits(romp, [0, 0, -6], [0, 0, 1]).map((t) => t - 6);
console.log("romp kruist y=0 op het hart bij z =", wl.map((v) => v.toFixed(3)).join(", "), " LWL ~", (wl.at(-1) - wl[0]).toFixed(2), "midden", ((wl.at(-1) + wl[0]) / 2).toFixed(2));
for (const [n, z] of [["boegschroef", 2.55], ["hekschroef", -3.2]]) console.log(n, "rompbodem op hart bij z", z, "=", hits(romp, [0, 3, z], [0, -1, 0]).map((t) => (3 - t).toFixed(3)).join(", "));
for (const [n, z] of [["achterkooi", -2.3], ["V-kooi", 2.4], ["kajuitvloer", 0.8]]) console.log("loopvlak", n, "y =", hits(lv, [0, 3, z], [0, -1, 0]).map((t) => (3 - t).toFixed(3)).join(", "));
