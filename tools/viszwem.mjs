// node tools/viszwem.mjs — snelle regressietest (zonder browser) van het vloeiende zwemmen (src/viszwem.js) en het aasgedrag (src/meerval.js):
// 40 meervallen en 20 andere vissen zwemmen 120 s rond een aas, met een aanbeet, een dril, wolken en een jager. Per 0,1 s (een ping):
//   - geen sprongen: niemand schuift meer dan 0,12 m per ping (de snelste uitschieter op Bobs opname: 0,6–0,9 m/s);
//   - draaien begrensd: een meerval draait nooit sneller dan 0,9 rad/s (52°/s), en de draaisnelheid verandert geleidelijk;
//   - snelheden zoals op Bobs opname (ref/livescope-echt.mp4): mediaan 0,08–0,3 m/s, 90 % onder 0,5 m/s;
//   - de nieuwsgierige meervallen blijven 0,3–2 m van het aas (op de opname 0,4–1,2 m); de jager blijft 0,6–3 m achter de gehaakte vis;
//   - geen NaN, niemand boven het water of onder de bodem.
import { register } from "node:module";
// src/meerval.js haalt (via src/wiskunde.js) three.js op: in node wijst "three" naar lib/three.module.js
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n) { return s === "three" ? { url: ${JSON.stringify(new URL("../lib/three.module.js", import.meta.url).href)}, shortCircuit: true } : n(s, c); }`));
const { zwem, zwerfDoel } = await import("../src/viszwem.js");
let zaad = 11; Math.random = () => { zaad = (zaad * 16807) % 2147483647; return (zaad - 1) / 2147483646; };
const { Aasgedrag, Dril, Wolken, jaagAchter, drilPlek } = await import("../src/meerval.js");
const bodem = (x, z) => 7 + Math.sin(x * 0.2) * 0.8 + Math.cos(z * 0.15) * 0.6;
const AAS = { x: 0, z: 0 }, aasD = 4;
const vissen = []; for (let i = 0; i < 60; i++) { const mv = i < 40, x = (Math.random() - 0.5) * 30, z = (Math.random() - 0.5) * 30;
  vissen.push({ id: i, soort: mv ? "Meerval" : "Brasem", lengte: mv ? 0.6 + Math.random() * 0.9 : 0.35, x, z, d: 3, h: Math.random() * 6.28, tx: x, tz: z, x0: x, z0: z, straal: 8, boven: 0.3 + Math.random() * 2, zin: 0 }); }
const aas = new Aasgedrag(), wolken = new Wolken(), jacht = {}; let dril = null, vis = null, t = 0, fout = 0;
const moet = (ok, wat) => { console.log(ok ? "  ok  " : "  FOUT", wat); if (!ok) fout++; };
let maxStap = 0, maxW = 0, maxDW = 0, nan = 0, buiten = 0; const snel = [], bijAas = [], jager = [], vorig = new Map();
for (let k = 0; k < 1200 * 3; k++) { const dt = 1 / 30; t += dt;
  const r = aas.stap(dt, vissen.filter((v) => v.soort === "Meerval"), AAS, aasD, bodem(0, 0));
  if (r.pakt && !dril && t > 40) { vis = r.pakt; aas.pakt = null; vis.nieuws = false; vis.lok = null; vis.vast = true; dril = new Dril(vis, aasD); wolken.aanbeet(vis, 0, 0, aasD); }
  if (dril) { dril.stap(dt, { draait: dril.lijn > 2.5, op: false, neer: false, slip: 0.6 }); drilPlek(vis, dril, { x: 0, z: 0 }, dt, bodem); }
  for (const v of vissen) { if (v.vast) continue; if (!v.nieuws && !v.jaagt && Math.hypot(v.tx - v.x, v.tz - v.z) < 1.5) zwerfDoel(v); v.doelD = Math.max(0.4, bodem(v.x, v.z) - v.boven);
    const w0 = v.w ?? 0; zwem(v, dt, { bodem }); if (v.soort === "Meerval") { maxW = Math.max(maxW, Math.abs(v.w)); maxDW = Math.max(maxDW, Math.abs(v.w - w0) / dt); } }
  wolken.stap(dt, vis, dril?.fase); const j = jaagAchter(dt, vissen, vis, jacht); if (j && vis) jager.push(Math.hypot(j.x - vis.x, j.z - vis.z));
  if (k % 3 === 2) for (const v of vissen) { const o = vorig.get(v.id); if (![v.x, v.z, v.d].every(Number.isFinite)) nan++; if (v.d < 0.2 || v.d > bodem(v.x, v.z) + 0.01) buiten++;
    if (o) { const s = Math.hypot(v.x - o[0], v.z - o[1], v.d - o[2]); maxStap = Math.max(maxStap, s); if (v.soort === "Meerval" && !v.vast) snel.push(s / 0.1); }
    if (v.nieuws && v.rondT > 15) bijAas.push(Math.hypot(v.x - AAS.x, v.z - AAS.z)); vorig.set(v.id, [v.x, v.z, v.d]); } }
const p = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? NaN; };
moet(nan === 0, `geen NaN (${nan})`); moet(buiten === 0, `niemand boven het water of onder de bodem (${buiten})`);
moet(maxStap < 0.12, `grootste stap per ping ${maxStap.toFixed(3)} m (< 0,12)`);
moet(maxW <= 0.9 + 1e-6, `meerval draait hooguit ${(maxW * 57.3).toFixed(0)}°/s (≤ 52°/s)`); moet(maxDW <= 1.6 + 1e-6, `de draaisnelheid verandert geleidelijk (hooguit ${maxDW.toFixed(2)} rad/s²)`);
moet(p(snel, 0.5) > 0.08 && p(snel, 0.5) < 0.3 && p(snel, 0.9) < 0.5, `snelheid meerval mediaan ${p(snel, 0.5).toFixed(2)}, 90 % onder ${p(snel, 0.9).toFixed(2)} m/s (Bob: 0,13 en 0,35)`);
moet(bijAas.length > 100 && p(bijAas, 0.1) > 0.2 && p(bijAas, 0.9) < 2.2, `nieuwsgierig bij het aas: ${p(bijAas, 0.1).toFixed(2)}–${p(bijAas, 0.9).toFixed(2)} m (Bob: 0,4–1,2 m; ${bijAas.length} metingen)`);
moet(!!dril, "er is gebeten en gedrild"); moet(jager.length > 30 && p(jager, 0.5) > 0.6 && p(jager, 0.5) < 3, `de jager zwemt ${p(jager, 0.5).toFixed(2)} m achter de gehaakte vis (Bob: 1,1–2,2 m)`);
console.log(fout ? `${fout} FOUT(EN)` : "alles goed"); process.exit(fout ? 1 : 0);
