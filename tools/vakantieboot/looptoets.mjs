// GLTF_NM=<node_modules met @gltf-transform> node tools/vakantieboot/looptoets.mjs <model.glb>
// Looptoets (spec 10) op een raster van 2 cm, zonder met de hand gekozen tussenpunten:
//  1. maten: breedte over de berghouten, lengte, dek aan de steven, kuipboord, bolders;
//  2. elk route-knooppunt ligt op 'loopvlak' (binnen 3 cm);
//  3. per loopvlakcel: hoofdruimte boven de cel tegen het ZICHTBARE model (verborgen onderdelen en hulpmeshes tellen niet),
//     dus ook kussens, buizen en wanden op knie- of hoofdhoogte; zweeft de cel (geen zichtbaar oppervlak eronder)?
//     Uitzonderingen: de zijkant van een aangrenzend hoger loopvlak (een trede/bank/kist) en de traptreden die tot 0,17
//     boven de trap-helling uitsteken (de helling is een vereenvoudiging van de steile trap, spec 10);
//  4. routes: kortste weg (BFS) over het loopvlak; buren alleen als het hoogteverschil <= 0,30 is of een benoemde sprong;
//     geen gaten (4-buren op 2 cm, dus geen gat > 0,02);
//  5. negatieve toets zonder sprongen: zittingen, kooien en kist mogen dan niet bereikbaar zijn;
//  6. (ronde 2) breedte: langs elke route de vrije horizontale breedte dwars op de looprichting (tegen het zichtbare model,
//     voxels van 2 cm) op knie/heup (vloer + 0,40 / 0,70 / 1,00: >= 0,36) en schouder (vloer + 1,40 / 1,50: >= 0,53; spec 9:
//     borst 0,32-0,35, diepte 0,36-0,41, schouders 0,53). Tussen 0,42 en 0,53 op schouderhoogte = zijwaarts (gemeld);
//     zittingen, kooien en kruipen worden niet op breedte getoetst. 'Rechtop'-routes (steiger -> kajuitingang): elke staande
//     cel >= 1,83 vrij (personages kunnen niet gebukt lopen); de kortste weg vermijdt lage cellen als dat kan.
import { createRequire } from "node:module";
const req = createRequire(process.env.GLTF_NM.split(String.fromCharCode(92)).join("/").replace(/\/?$/, "/x.js"));
const { NodeIO } = req("@gltf-transform/core"); const { ALL_EXTENSIONS } = req("@gltf-transform/extensions"); const { MeshoptDecoder } = req("meshoptimizer");
await MeshoptDecoder.ready;
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder }).read(process.argv[2]);
const mul = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]];
const HULP = /^(loopvlak|romp-botsing|water-masker)$/;
const verborgen = (n) => { for (let p = n; p; p = p.getParentNode()) if (p.getExtras()?.verborgen) return true; return false; };
// beweegbare deuren (standaard dicht, het spel zet ze open) tellen niet als obstakel
const DEUR = /^deur-badkamer$/; const isDeur = (n) => { for (let p = n; p; p = p.getParentNode()) if (DEUR.test(p.getName())) return true; return false; };
const zicht = [], lv = [], punten = {}, namen = [];
for (const n of doc.getRoot().listNodes()) {
  const W = n.getWorldMatrix(); punten[n.getName()] = [W[12], W[13], W[14]];
  if (!n.getMesh()) continue;
  const T = n.getName() === "loopvlak" ? lv : HULP.test(n.getName()) || verborgen(n) || isDeur(n) ? null : zicht; if (!T) continue;
  let ni = namen.indexOf(n.getName()); if (ni < 0) { namen.push(n.getName()); ni = namen.length - 1; }
  for (const p of n.getMesh().listPrimitives()) {
    const pos = p.getAttribute("POSITION"), idx = p.getIndices(), e = [0, 0, 0]; const v = (i) => mul(W, pos.getElement(i, e).slice());
    for (let i = 0; i < idx.getCount(); i += 3) T.push([v(idx.getScalar(i)), v(idx.getScalar(i + 1)), v(idx.getScalar(i + 2)), ni]);
  }
}
const f2 = (v) => v.toFixed(2), f3 = (v) => v.toFixed(3);
// ---------- 1. maten ----------
const ext = (re) => { let mx = 0, z0 = 9, z1 = -9, y1 = -9; for (const [a, b, c, ni] of zicht) if (re.test(namen[ni])) for (const p of [a, b, c]) { mx = Math.max(mx, Math.abs(p[0])); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); y1 = Math.max(y1, p[1]); } return { mx, z0, z1, y1 }; };
function straal(T, x, z) {   // alle snijpunten van de verticale lijn (x, z) met de driehoeken: [y, naam], hoog -> laag
  const r = [];
  for (const [a, b, c, ni] of T) {
    if (x < Math.min(a[0], b[0], c[0]) || x > Math.max(a[0], b[0], c[0]) || z < Math.min(a[2], b[2], c[2]) || z > Math.max(a[2], b[2], c[2])) continue;
    const d1 = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]); if (Math.abs(d1) < 1e-12) continue;
    const u = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / d1, w = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / d1;
    if (u < -1e-9 || w < -1e-9 || u + w > 1 + 1e-9) continue; r.push([a[1] + u * (b[1] - a[1]) + w * (c[1] - a[1]), namen[ni]]);
  }
  return r.sort((p, q) => q[0] - p[0]);
}
const rompE = ext(/^romp$/), bhE = ext(/^berghout/), allesE = ext(/./), platE = ext(/^(zwemplatform|platform)/);
console.log("== maten");
console.log(`   breedte romphuid ${f3(2 * rompE.mx)} m, over de berghouten ${f3(2 * Math.max(bhE.mx, rompE.mx))} m (spec 2,52), zichtbaar breedst ${f3(2 * allesE.mx)} m`);
console.log(`   romp z ${f3(rompE.z0)} .. ${f3(rompE.z1)} = ${f3(rompE.z1 - rompE.z0)} m (spec 7,09); platform tot z ${f3(platE.z0)}; romp+platform ${f3(rompE.z1 - platE.z0)} m (spec 7,80); alles tot z ${f3(allesE.z1)}`);
const top = (x, z, re) => straal(zicht, x, z).find((q) => re.test(q[1]));
for (const [nm, x, z, re] of [["dek aan de steven (x 0, z 3,72)", 0, 3.72, /voordek|romp/], ["voordek z 3,45", 0, 3.45, /voordek/], ["kuipboordrand op het hart (z -3,30)", 0, -3.30, /kuipboord/],
  ["kuipboordrand zij (x 1,00, z -2,90)", 1.0, -2.90, /kuipboord/], ["zijdek z +0,40", 1.08, 0.40, /zijdek/], ["zwemplatform (0, -3,90)", 0, -3.90, /platform/], ["opstapkist (0, -3,50)", 0, -3.50, /motorkist/],
  ["kuipvloer (0, -2,0)", 0, -2.0, /kuipvloer/], ["kajuitvloer (0, 0)", 0, 0, /kajuitvloer/], ["dak (0, 1,0)", 0, 1.0, /opbouw/]]) { const t = top(x, z, re); console.log(`   ${nm}: ${t ? f3(t[0]) + " (" + t[1] + ")" : "-"}`); }
const hekRij = [-3.33, -3.25, -3.1, -2.9, -2.7, -2.5].map((z) => { let mx = 0; for (const [a, b, c, ni] of zicht) if (/^(romp|berghout)$/.test(namen[ni])) for (const p of [a, b, c]) if (Math.abs(p[2] - z) < 0.02) mx = Math.max(mx, Math.abs(p[0])); return `z ${z}: ${f2(2 * mx)}`; });
console.log(`   breedte over berghout in de hekbocht: ${hekRij.join(", ")}`);
for (const nm of ["bolder-midden-links", "bolder-achter-links", "bolder-voor"]) { const m = ext(new RegExp("^" + nm + "-mesh$")); const p = punten[nm]; console.log(`   ${nm}: knoop (${p.map(f2).join(", ")}), mesh tot |x| ${f3(m.mx)}, top ${f3(m.y1)}`); }

// ---------- voxels (2 cm) ----------
const H = 0.02, X0 = -1.5, Y0 = -0.7, Z0 = -4.3, NX = 150, NY = 190, NZ = 455;
const VX = new Uint16Array(NX * NY * NZ);   // 0 = leeg, anders naam-index + 1
const vid = (i, j, k) => (k * NY + j) * NX + i;
for (const [a, b, c, ni] of zicht) {
  const L = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]));
  const n = Math.max(1, Math.ceil(L / (H * 0.4)));
  for (let u = 0; u <= n; u++) for (let w = 0; w <= n - u; w++) {
    const x = a[0] + (b[0] - a[0]) * u / n + (c[0] - a[0]) * w / n, y = a[1] + (b[1] - a[1]) * u / n + (c[1] - a[1]) * w / n, z = a[2] + (b[2] - a[2]) * u / n + (c[2] - a[2]) * w / n;
    const i = Math.floor((x - X0) / H), j = Math.floor((y - Y0) / H), k = Math.floor((z - Z0) / H);
    if (i >= 0 && j >= 0 && k >= 0 && i < NX && j < NY && k < NZ) VX[vid(i, j, k)] = ni + 1;
  }
}
// ---------- loopvlak bemonsteren: per cel alle lagen ----------
const cellen = new Map();   // key k*NX+i -> [y...]
for (const [a, b, c] of lv) {
  const i0 = Math.floor((Math.min(a[0], b[0], c[0]) - X0) / H), i1 = Math.floor((Math.max(a[0], b[0], c[0]) - X0) / H);
  const k0 = Math.floor((Math.min(a[2], b[2], c[2]) - Z0) / H), k1 = Math.floor((Math.max(a[2], b[2], c[2]) - Z0) / H);
  const d1 = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]); if (Math.abs(d1) < 1e-12) continue;
  for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) {
    const x = X0 + (i + 0.5) * H, z = Z0 + (k + 0.5) * H;
    const u = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / d1, w = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / d1;
    if (u < -1e-9 || w < -1e-9 || u + w > 1 + 1e-9) continue;
    const y = a[1] + u * (b[1] - a[1]) + w * (c[1] - a[1]); const key = k * NX + i; const arr = cellen.get(key) ?? [];
    if (!arr.some((q) => Math.abs(q - y) < 0.01)) arr.push(y); cellen.set(key, arr);
  }
}
const N = [], idx = new Map();
for (const [key, ys] of cellen) { ys.sort((p, q) => p - q); ys.forEach((y, l) => { idx.set(key + ":" + l, N.length); N.push({ i: key % NX, k: Math.floor(key / NX), y }); }); }
const X = (n) => X0 + (n.i + 0.5) * H, Z = (n) => Z0 + (n.k + 0.5) * H, pos = (n) => `(${f2(X(n))}, ${f2(n.y)}, ${f2(Z(n))})`;
const near = (a, b) => Math.abs(a - b) < 0.03;
const isTrap = (n) => X(n) > 0 && X(n) < 0.40 && Z(n) > -1.46 && Z(n) < -1.04 && n.y > -0.19 && n.y < 0.84;
// klasse per cel: benodigde vrije hoogte (spec 9/10: langste mens 1,83; badkamer = deurhoogte 1,77; zitten 0,95; liggen/kruipen 0,50)
const op = (a, b) => Math.abs(a - b) < 0.012;
function klasse(n) {
  const x = X(n), z = Z(n), y = n.y; const near = op;
  if (isTrap(n)) return ["trap (helling)", 1.83];
  if (near(y, 0.15)) return ["kooi (liggen)", 0.50];
  if (near(y, 0.25)) return z > 2.30 ? ["V-kooi (liggen)", 0.50] : ["zitting (zitten)", 0.95];
  if (near(y, -0.17)) return ["badkamer (deur 1,77: bukken tot 1,70)", 1.70];
  if (near(y, -0.20) && z < -1.04 && x > 0.40) return ["ingang achterkajuit (kruipen)", 0.85];
  if (y > 0.95) return ["dek/rand/bank buiten (bukken)", 1.00];
  return ["staan", 1.83];
}
function buren8(n) { const out = []; for (let di = -1; di <= 1; di++) for (let dk = -1; dk <= 1; dk++) { if (!di && !dk) continue; const ys = cellen.get((n.k + dk) * NX + n.i + di); if (ys) out.push(...ys); } return out; }
function vrij(n, tot) {   // eerste zichtbare voxel boven de cel (vanaf y + 0,045) die geen trede-zijkant of trapneus is: [hoogte, naam]
  const hoger = buren8(n).filter((y) => y > n.y + 0.05); const j0 = Math.floor((n.y + 0.045 - Y0) / H), j1 = Math.min(NY - 1, Math.floor((n.y + tot - Y0) / H));
  for (let j = Math.max(0, j0); j <= j1; j++) {
    const v = VX[vid(n.i, j, n.k)]; if (!v) continue; const hv = Y0 + j * H, nm = namen[v - 1];
    if (hoger.some((y) => hv <= y + 0.02)) continue;
    if (isTrap(n) && /^(traptrede|drempel)/.test(nm) && hv - n.y <= 0.17) continue;
    return [hv - n.y, nm];
  }
  return [9, null];
}
function onder(n) { for (let j = Math.floor((n.y + 0.04 - Y0) / H); j >= Math.floor((n.y - 0.10 - Y0) / H) && j >= 0; j--) if (VX[vid(n.i, j, n.k)]) return true; return false; }
// ---------- 3. per cel ----------
const fout = {}, zweef = {}; let nFout = 0;
const M = N.map((n) => { const [kl, nodig] = klasse(n); const [h, nm] = vrij(n, 2.2); if (h < nodig) { nFout++; const g = (fout[`${kl} onder '${nm}'`] ??= { c: 0, min: 9, x0: 9, x1: -9, z0: 9, z1: -9, y: n.y }); g.c++; g.min = Math.min(g.min, h); g.x0 = Math.min(g.x0, X(n)); g.x1 = Math.max(g.x1, X(n)); g.z0 = Math.min(g.z0, Z(n)); g.z1 = Math.max(g.z1, Z(n)); }
  if (!isTrap(n) && !onder(n)) { const g = (zweef[kl] ??= { c: 0, w: pos(n) }); g.c++; } return { h, kl, nodig }; });
console.log(`\n== loopvlak: ${N.length} cellen van 2 cm (${(N.length * H * H).toFixed(1)} m2), ${lv.length} driehoeken`);
console.log(`   te weinig vrije hoogte: ${nFout} cellen${nFout ? "" : " (geen)"}`);
for (const [k, g] of Object.entries(fout).sort((p, q) => q[1].c - p[1].c)) console.log(`     ${g.c} x ${k}: min ${f2(g.min)} bij y ${f2(g.y)}, x ${f2(g.x0)}..${f2(g.x1)}, z ${f2(g.z0)}..${f2(g.z1)}`);
const zw = Object.entries(zweef); console.log(`   zwevend (geen zichtbaar oppervlak binnen 0,10 eronder): ${zw.length ? zw.map(([k, g]) => `${g.c} x ${k} bv. ${g.w}`).join("; ") : "geen"}`);
const perKl = {}; N.forEach((n, q) => { const g = (perKl[M[q].kl] ??= { c: 0, min: 9 }); g.c++; g.min = Math.min(g.min, M[q].h); });
console.log(`   per klasse (cellen, kleinste vrije hoogte): ${Object.entries(perKl).map(([k, g]) => `${k} ${g.c} / ${f2(g.min)}`).join("; ")}`);
// ---------- graaf ----------
const SPRONG = [
  ["platform 0,30 -> opstapkist 0,73 (opstap-achter)", 0.30, 0.73], ["opstapkist 0,73 -> kuipboordrand 1,18 (opstap-spiegel)", 0.73, 1.18],
  ["kuipbank 1,27 -> kuipvloer 0,85 (van de zitting af)", 1.27, 0.85], ["kajuitvloer -0,20 -> zitting/V-kooi 0,25", -0.20, 0.25], ["kajuitvloer -0,20 -> matras achterkooi 0,15 (kruipen)", -0.20, 0.15]];
const sprong = (a, b) => SPRONG.find(([, p, q]) => (near(a, p) && near(b, q)) || (near(a, q) && near(b, p)));
// buren: direct aangrenzend (geen gat) bij een stap <= 0,30; bij een benoemde sprong mag er hooguit 0,06 (3 cellen) tussen
// zitten (over het berghout of de voorkant van een bank/kist heen stappen); de route meldt die afstand
function buren(a, metSprong) {
  const n = N[a], out = [];
  for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let s = 1; s <= (metSprong ? 4 : 1); s++) {
    const key = (n.k + dk * s) * NX + n.i + di * s; const ys = cellen.get(key); if (!ys) continue;
    ys.forEach((y, l) => { const d = y - n.y; if ((s === 1 && Math.abs(d) <= 0.30) || (metSprong && sprong(n.y, y) && !(s === 1 && Math.abs(d) <= 0.30))) out.push(idx.get(key + ":" + l)); });
  }
  return out;
}
function bij(p, tol = 0.03) { const i = Math.floor((p[0] - X0) / H + 1e-6), k = Math.floor((p[2] - Z0) / H + 1e-6); const ys = cellen.get(k * NX + i); if (!ys) return null; let l = -1, b = 9; ys.forEach((y, q) => { if (Math.abs(y - p[1]) < b) { b = Math.abs(y - p[1]); l = q; } }); return b <= tol ? idx.get(k * NX + i + ":" + l) : null; }
// kortste weg (Dijkstra): een cel verder kost 1, een benoemde sprong 40, zodat een route alleen springt als het moet
function kortst(s, rechtop = false) {
  const kost = new Float64Array(N.length).fill(Infinity), prev = new Int32Array(N.length).fill(-2); kost[s] = 0; prev[s] = -1;
  const heap = [[0, s]]; const push = (x) => { heap.push(x); let c = heap.length - 1; while (c) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
  const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let c = 0; for (;;) { let m = c; const a = 2 * c + 1, b = a + 1; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return t; };
  while (heap.length) { const [k, a] = pop(); if (k > kost[a]) continue;
    for (const b of buren(a, true)) { const n = N[a], m = N[b]; const k2 = k + Math.abs(n.i - m.i) + Math.abs(n.k - m.k) + (Math.abs(m.y - n.y) > 0.30 || Math.abs(n.i - m.i) + Math.abs(n.k - m.k) > 1 ? 40 : 0) + (rechtop && M[b].h < 1.83 && M[b].nodig > 0.95 ? 60 : 0);
      if (k2 < kost[b]) { kost[b] = k2; prev[b] = a; push([k2, b]); } } }
  return prev;
}
function bfs(s, metSprong) { const prev = new Int32Array(N.length).fill(-2); prev[s] = -1; const q = [s]; for (let h = 0; h < q.length; h++) for (const b of buren(q[h], metSprong)) if (prev[b] === -2) { prev[b] = q[h]; q.push(b); } return prev; }
let goed = true; const waarsch = [];
// ---------- 6. breedte dwars op de looprichting ----------
function bezet(x, y, z) { const i = Math.floor((x - X0) / H), j = Math.floor((y - Y0) / H), k = Math.floor((z - Z0) / H); return i >= 0 && j >= 0 && k >= 0 && i < NX && j < NY && k < NZ && VX[vid(i, j, k)] ? namen[VX[vid(i, j, k)] - 1] : null; }
function straalH(x, y, z, dx, dz) { for (let t = 0.01; t <= 1.6; t += 0.01) { const nm = bezet(x + dx * t, y, z + dz * t); if (nm) return [t, nm]; } return [1.6, "-"]; }
function breedte(x, y, z, dx, dz) { const a = straalH(x, y, z, -dz, dx), b = straalH(x, y, z, dz, -dx); return [a[0] + b[0], a[1] + "|" + b[1]]; }
const KNIE = [0.40, 0.66, 1.00], SCHOUDER = [1.40, 1.50];
const zonderBreedte = (kl) => /zitting|kooi|kruipen/.test(kl);
// ---------- 2. knooppunten op het loopvlak ----------
const ROUTEPUNTEN = ["instap-links", "instap-rechts", "instap-achter", "opstap-achter", "opstap-spiegel", "opstap-kuip", "trap-boven", "trap-onder", "badkamer", "kooi-achter", "kooi-voor", "zit-salon"];
console.log("\n== knooppunten");
for (const nm of ROUTEPUNTEN) { const p = punten[nm]; const c = p && bij(p); if (c == null) goed = false; console.log(`   ${nm} (${p ? p.map(f2).join(", ") : "ONTBREEKT"}): ${c == null ? "NIET op het loopvlak" : "op het loopvlak, vrije hoogte " + f2(M[c].h) + " (" + M[c].kl + ")"}`); }
{ const p = punten["zwemtrap"]; let b = 9; for (const n of N) if (near(n.y, 0.30)) b = Math.min(b, Math.hypot(X(n) - p[0], Z(n) - p[2])); console.log(`   zwemtrap (${p.map(f2).join(", ")}): scharnier op de platformrand, dichtstbijzijnde platformcel op ${f2(b)} m`); if (b > 0.25) goed = false; }
for (const nm of ["stoel-stuur", "stoel-bijrijder"]) { const p = punten[nm]; const t = straal(zicht, p[0], p[2]).find((q) => q[0] <= p[1] + 0.03); console.log(`   ${nm}: zitpunt ${f2(p[1])}, kussen eronder ${t ? f3(t[0]) + " (" + t[1] + ")" : "-"}`); }
// ---------- 4. routes ----------
// [van, naar, rechtop, klim]: rechtop = staande cellen >= 1,83 vrij; klim = toegang tot zijdek/voordek langs het kuipboord
// naast de stuurstoelen (klauterpassage, breedte alleen gemeld)
const ROUTES = [["instap-links", "trap-boven", true], ["instap-rechts", "trap-boven", true], ["instap-achter", "trap-boven", true],
  ["instap-links", "kooi-voor", true], ["instap-links", "kooi-achter", true], ["instap-rechts", "trap-onder", true], ["instap-rechts", "badkamer", true],
  ["trap-onder", [-0.22, null, 0.0, "kombuis (gangpad z 0)"]], ["trap-onder", "zit-salon"], ["trap-onder", "kooi-voor"], ["trap-boven", "opstap-kuip", true],
  ["instap-rechts", [0, null, 3.2, "voordek z 3,2"], false, true], ["instap-rechts", [-1.05, null, 0.4, "zijdek sb z 0,4"], false, true], ["instap-links", [1.05, null, 0.4, "zijdek bb z 0,4"], false, true]];
console.log("\n== routes (kortste weg over het loopvlak, stap <= 0,30 of benoemde sprong)");
for (const [van, naar, rechtop = false, klim = false] of ROUTES) {
  const s = bij(punten[van]); let t, nnaar;
  if (typeof naar === "string") { t = bij(punten[naar]); nnaar = naar; }
  else { const k = Math.floor((naar[2] - Z0) / H), i = Math.floor((naar[0] - X0) / H); const ys = cellen.get(k * NX + i); t = ys ? idx.get(k * NX + i + ":" + (ys.length - 1)) : null; nnaar = naar[3]; }
  if (s == null || t == null) { console.log(`   ${van} -> ${nnaar}: begin/eind niet op het loopvlak`); goed = false; continue; }
  const prev = kortst(s, rechtop);
  if (prev[t] === -2) { console.log(`   ${van} -> ${nnaar}: NIET BEREIKBAAR`); goed = false; continue; }
  const pad = []; for (let c = t; c !== -1; c = prev[c]) pad.push(c); pad.reverse();
  let maxStap = 0, minV = 9, waar = "", sprongen = [], laag = 0;
  for (let q = 0; q < pad.length; q++) { const n = N[pad[q]];
    if (q) { const m = N[pad[q - 1]], d = n.y - m.y, gat = (Math.abs(n.i - m.i) + Math.abs(n.k - m.k) - 1) * H; if (gat > 0.001 || Math.abs(d) > 0.30) sprongen.push(`${d > 0 ? "+" : ""}${f2(d)} ${sprong(n.y, m.y)[0]} bij ${pos(n)}${gat > 0.001 ? ", over " + f2(gat) + " m (berghout/voorkant)" : ""}`); else maxStap = Math.max(maxStap, Math.abs(d)); }
    if (M[pad[q]].h - M[pad[q]].nodig < minV) { minV = M[pad[q]].h - M[pad[q]].nodig; waar = `${f2(M[pad[q]].h)} (${M[pad[q]].kl}) bij ${pos(n)}`; }
    if (M[pad[q]].h < M[pad[q]].nodig) laag++; }
  if (laag) goed = false;
  console.log(`   ${van} -> ${nnaar}: ${f2(pad.length * H)} m, ${pad.length} cellen, grootste gewone stap ${f3(maxStap)}, krapste vrije hoogte ${waar}${laag ? `, ${laag} cellen te laag` : ""}`);
  for (const s_ of sprongen) console.log(`       sprong ${s_}`);
  // rechtop: staande cellen (niet zitting/kooi/kruipen) moeten >= 1,83 vrij hebben
  if (rechtop) { let n_ = 0, w_ = "", mn = 9; for (const c of pad) { if (zonderBreedte(M[c].kl)) continue; if (M[c].h < mn) { mn = M[c].h; w_ = pos(N[c]); } if (M[c].h < 1.83) n_++; }
    if (n_) waarsch.push(`${van} -> ${typeof naar === "string" ? naar : naar[3]}: ${n_} cellen`); console.log(`       rechtop: ${n_ ? n_ + " cellen < 1,83 vrij (laagste " + f2(mn) + " bij " + w_ + ")" : "overal >= 1,83 vrij (laagste " + f2(mn) + ")"}`); }
  // breedte dwars op de looprichting
  { let minK = [9], minS = [9], zij = 0; const teSmal = [], nabijSprong = new Set();
    for (let q = 1; q < pad.length; q++) { const a = N[pad[q - 1]], b = N[pad[q]]; if (Math.abs(a.y - b.y) > 0.30 || Math.abs(a.i - b.i) + Math.abs(a.k - b.k) > 1) for (let r = q - 4; r <= q + 3; r++) nabijSprong.add(r); }
    for (let q = 0; q < pad.length; q++) { const n = N[pad[q]], kl = M[pad[q]].kl; if (zonderBreedte(kl)) continue;
      const pa = N[pad[Math.max(0, q - 4)]], pb = N[pad[Math.min(pad.length - 1, q + 4)]]; let dx = X(pb) - X(pa), dz = Z(pb) - Z(pa); const L = Math.hypot(dx, dz); if (L < 1e-6) continue; dx /= L; dz /= L;
      for (const hh of [...KNIE, ...SCHOUDER]) { if (hh >= M[pad[q]].h - 0.05) continue; const [w, nm] = breedte(X(n), n.y + hh, Z(n), dx, dz); const sch = hh > 1.2;
        const rec = [w, `${f2(w)} op +${f2(hh)} bij ${pos(n)} (${nm})`];
        if (sch) { if (w < minS[0]) minS = rec; } else if (w < minK[0]) minK = rec;
        const eis = sch ? 0.53 : 0.36; if (w < eis) { if (sch && w >= 0.42) { zij++; continue; } if (!nabijSprong.has(q)) teSmal.push(rec[1]); else teSmal.push("[bij benoemde stap] " + rec[1]); } } }
    const echt = teSmal.filter((t) => !t.startsWith("[bij")); if (echt.length && !klim) goed = false;
    console.log(`       breedte: knie/heup min ${minK[0] < 9 ? minK[1] : "-"}; schouder min ${minS[0] < 9 ? minS[1] : "-"}${zij ? `; ${zij} x zijwaarts (0,42-0,53 op schouderhoogte)` : ""}`);
    if (teSmal.length) console.log(`       ${klim ? "klauterpassage (gemeld, geen fout)" : echt.length ? "TE SMAL" : "smal alleen bij een benoemde stap (gemeld)"}: ${teSmal.length} metingen, bv. ${[...new Set(teSmal)].slice(0, 4).join("; ")}`);
    if (typeof naar === "string" && /kooi-voor/.test(naar)) console.log(`       over de lange bank (zitting z < 1,30): ${pad.filter((c) => op(N[c].y, 0.25) && Z(N[c]) < 1.30).length} cellen`); }
}
// ---------- 5. negatief: zonder sprongen ----------
console.log("\n== zonder sprongen (moet NIET bereikbaar zijn)");
for (const [van, doel, test] of [["trap-onder", "zitting/V-kooi 0,25", (n) => !isTrap(n) && op(n.y, 0.25)], ["trap-onder", "matras achterkooi 0,15", (n) => !isTrap(n) && op(n.y, 0.15)], ["trap-boven", "matras achterkooi 0,15", (n) => !isTrap(n) && op(n.y, 0.15)],
  ["instap-achter", "opstapkist 0,73", (n) => near(n.y, 0.73)], ["trap-boven", "zwemplatform 0,30", (n) => near(n.y, 0.30) && Z(n) < -3.3]]) {
  const prev = bfs(bij(punten[van]), false); let hit = null; for (let q = 0; q < N.length; q++) if (prev[q] !== -2 && test(N[q])) { hit = q; break; }
  if (hit != null) goed = false;
  console.log(`   ${van} -> ${doel}: ${hit == null ? "niet bereikbaar" : "WEL bereikbaar, bv. " + pos(N[hit])}`);
}
console.log(`\nresultaat: ${goed && !nFout ? "alles in orde" : "ER ZIJN FOUTEN"} (cellen met te weinig vrije hoogte: ${nFout})`);
if (waarsch.length) console.log(`waarschuwing 'rechtop' (staand < 1,83 vrij, alleen met bukken; zie spec): ${waarsch.join("; ")}`);
