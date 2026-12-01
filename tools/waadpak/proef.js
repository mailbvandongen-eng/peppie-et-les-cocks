// Proef voor de waadpakken in het echte spel (waakhond --eval, raakt src/ niet aan):
//   node tools/waakhond/waakhond.cjs --scenario zitten --eval <kopie van dit bestand met de eerste regel ingevuld> --uit <map>
// Per eigenaar: zijn pak (assets/kleding/waadpak-<naam>.glb) op zijn eigen skelet (zelfde DEF-botten, op naam gekoppeld), in toonstijl
// zoals src/mensen.js cartoon() de kleren tekent. Dan staan, lopen en zitten (elke soort stoel, de echte code: start("zit")), en per beeld meten:
//   - pak in het lijf: punten van het pak die in de huid zitten (lijf.js binnen/afstand, met armen, zonder handen), diepte per lichaamsdeel;
//   - lijf door het pak: punten van romp en benen (onder de bovenrand van het pak) die buiten de stof liggen: vier horizontale stralen,
//     elk moet de stof een oneven aantal keer kruisen; anders steekt dat stuk lijf naar buiten (diepte = afstand tot de stof).
//   - (2-12) bij het aantrekken verbergt src/kleding.js verbergOnder() wat onder het pak zit (broek, huid, shirt, sneakers): het lijf telt
//     dan alleen nog wat zichtbaar is; 'lijfBuitenPak' kijkt alleen naar zichtbare punten;
//   - rek: hoe ver de randen van het pak uitrekken t.o.v. staan (een scheur begint als een rand ver uitrekt): grootste factor, aantal > 1,6x.
//     gaap: hoeveel cm een rand langer wordt dan bij staan (grootste, aantal > 2 cm, en waar in rust: x, y, z in cm).
// Grens zoals de waakhond: meer dan 1,5 cm = fout.
const NAMEN = ["paul", "bob", "dave", "wim"];   // deze regel kan een proefscript vervangen (alleen deze namen)
const h = H.hulp(), { S, W, T, V } = h, LJ = h.lijf();
const [{ GLTFLoader }, { MeshoptDecoder }, { verbergOnder }] = await Promise.all([import("/lib/three-addons.js"), import("/lib/meshopt_decoder.mjs"), import(`/src/kleding.js?v=${Date.now()}`)]);
const r = S.renderer, cam = new T.PerspectiveCamera(30, r.domElement.width / r.domElement.height, 0.05, 300);
const TOON = (() => { const d = new Uint8Array([120, 150, 185, 215, 240, 255]), t = new T.DataTexture(d, 6, 1, T.RedFormat); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; })();
const LIJN = new T.MeshBasicMaterial({ color: "#1b1612", side: T.BackSide });
LIJN.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  transformed += normalize(objectNormal) * 0.006;"); };
const uit = [], cm = (x) => Math.round(x * 1000) / 10;
const isStoel = (d) => /stoel|adirondack|fauteuil/.test(d.soort) && !d.knuppel && d.soort !== "stoelpoot", soorten = new Map();
for (const d of W.fys.dingen) if (isStoel(d) && !soorten.has(d.soort)) soorten.set(d.soort, d);
const SM = W.domein.steigers.find((s) => s.naam === "midden"), plek = W.domein.wereld(SM.x - 0.85, 0, SM.z0 + 1.55); plek.y = W.opSteiger(plek.x, plek.z) ?? SM.dek;

async function trekAan(w, naam) {
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`/assets/kleding/waadpak-${naam}.glb?v=${Date.now()}`);
  let pak = null; g.scene.traverse((o) => { if (o.isSkinnedMesh) pak = o; });
  let lijf = null; w.m.object.traverse((o) => { if (o.isSkinnedMesh && !lijf && o.skeleton.bones.length > 40 && o.visible) lijf = o; });
  const botten = pak.skeleton.bones.map((b) => lijf.skeleton.bones.find((x) => x.name === b.name));
  if (botten.some((b) => !b)) throw new Error("bot niet gevonden in " + naam);
  const oud = pak.material; pak.material = new T.MeshToonMaterial({ map: oud.map, gradientMap: TOON, side: T.DoubleSide });
  lijf.parent.add(pak); pak.position.copy(lijf.position); pak.quaternion.copy(lijf.quaternion); pak.scale.copy(lijf.scale); pak.updateMatrixWorld(true);
  pak.bind(new T.Skeleton(botten, pak.skeleton.boneInverses), lijf.bindMatrix); pak.frustumCulled = false; pak.castShadow = true;
  const l = new T.SkinnedMesh(pak.geometry, LIJN); l.bind(pak.skeleton, pak.bindMatrix); l.frustumCulled = false; lijf.parent.add(l); l.position.copy(pak.position); pak.userData.lijn = l;
  // wat onder het pak zit, verbergen (src/kleding.js); de omlijning van het pak heeft dezelfde geometrie en wordt dus overgeslagen
  const uittrekken = verbergOnder(w.m, pak);
  // welke punten van het lijf moet het pak bedekken: romp en benen onder de bovenrand (in rust), geen armen, hoofd, hals
  const bedekt = []; let bovenrand = Infinity;
  w.m.object.traverse((o) => { if (!o.isSkinnedMesh || o === pak || o === l || !o.visible) return; const P = o.geometry.attributes.position, SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight, bn = o.skeleton.bones.map((b) => b.name), v = V();
    const zicht = new Uint8Array(P.count), I = o.geometry.index; if (I) for (let t = 0; t < I.count; t++) zicht[I.getX(t)] = 1; else zicht.fill(1);
    for (let i = 0; i < P.count; i += 2) { if (!zicht[i]) continue; let bj = 0, bw = -1; for (let j = 0; j < 4; j++) { const q = SW.getComponent(i, j); if (q > bw) { bw = q; bj = SI.getComponent(i, j); } } const b = bn[bj] ?? "";
      if (!/hips|spine001|spine002|thigh|shin|foot|toe/.test(b)) continue; v.fromBufferAttribute(P, i); if (v.y > 1.15) continue; bedekt.push([o, i]); } });
  // de bovenrand: punten van het pak die in rust tussen 1,27 en 1,36 m zitten (daar boven telt het lijf niet: het pak is daar open)
  const rand = []; { const P = pak.geometry.attributes.position, v = V(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(pak.bindMatrix); if (v.y > 1.27 && v.y < 1.36) rand.push(i); } }
  // randen van het pak (voor de rek)
  const randen = new Set(), I = pak.geometry.index; for (let t = 0; t < I.count; t += 3) for (let j = 0; j < 3; j++) { const a = I.getX(t + j), b = I.getX(t + (j + 1) % 3); randen.add(a < b ? a * 65536 + b : b * 65536 + a); }
  return { pak, lijn: l, bedekt, uittrekken, rand, randen: [...randen].map((k) => [Math.floor(k / 65536), k % 65536]), rust: null };
}
function meet(w, A, wat) {
  w.m.object.updateMatrixWorld(true); A.pak.visible = A.lijn.visible = false;
  const L = LJ.lijfVorm(w.m, {}); A.pak.visible = A.lijn.visible = true;
  const P = LJ.lijfVorm({ object: A.pak }, {});
  const v = V(); let inLijf = 0, diepst = 0, deel = "", n1 = 0;
  const Pp = A.pak.geometry.attributes.position;
  for (let i = 0; i < Pp.count; i++) { A.pak.getVertexPosition(i, v).applyMatrix4(A.pak.matrixWorld); if (!L.box.containsPoint(v) || !L.binnen(v)) continue; const a = L.afstand(v); inLijf++; if (a.d > 0.015) n1++; if (a.d > diepst) { diepst = a.d; deel = LJ.DEEL(a.bot); } }
  let buiten = 0, uitst = 0, n2 = 0, waar = null; const R = [V(1, 0, 0), V(-1, 0, 0), V(0, 0, 1), V(0, 0, -1)];
  let topLaag = Infinity; for (const i of A.rand) { A.pak.getVertexPosition(i, v).applyMatrix4(A.pak.matrixWorld); topLaag = Math.min(topLaag, v.y); }
  for (const [o, i] of A.bedekt) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); if (v.y > topLaag - 0.04) continue;
    let uitw = false; for (const d of R) { if (P.straal(v, v.clone().addScaledVector(d, 0.6)).length % 2 === 0) { uitw = true; break; } }
    if (!uitw) continue; const a = P.afstand(v); buiten++; if (a.d > 0.015) n2++; if (a.d > uitst) { uitst = a.d; waar = v.clone().sub(w.g.position); } }
  const Q = Array.from({ length: Pp.count }, (_, i) => A.pak.getVertexPosition(i, V()).applyMatrix4(A.pak.matrixWorld)), lens = A.randen.map(([a, b]) => Q[a].distanceTo(Q[b]));
  if (!A.rust) A.rust = lens; let rek = 1, n16 = 0, rekWaar = null; const RP = A.pak.geometry.attributes.position;
  let gaap = 0, gaapWaar = null, nG = 0;
  lens.forEach((d, k) => { const e = d - A.rust[k]; if (e > 0.02) nG++; if (e > gaap) { gaap = e; const [a] = A.randen[k]; gaapWaar = [RP.getX(a), RP.getY(a), RP.getZ(a)].map((x) => Math.round(x * 100)); } });
  lens.forEach((d, k) => { const f = d / Math.max(A.rust[k], 1e-4); if (f > rek) { rek = f; const [a, b] = A.randen[k]; rekWaar = [a, b].map((i) => [RP.getX(i), RP.getY(i), RP.getZ(i)].map((x) => Math.round(x * 100))); } if (f > 1.6) n16++; });
  const r_ = { naam: w.m.naam, wat, rek: Math.round(rek * 100) / 100, rekMeerDan16: n16, rekWaar, gaap_cm: cm(gaap), gaapMeerDan2cm: nG, gaapWaar, pakInLijf: inLijf, pakInLijfMeerDan15: n1, diepstePakInLijf_cm: cm(diepst), waar: deel, lijfBuitenPak: buiten, lijfBuitenPakMeerDan15: n2, verstLijfBuiten_cm: cm(uitst), plek: waar && [waar.x, waar.y, waar.z].map((x) => Math.round(x * 100)) };
  uit.push(r_); return r_;
}
function foto(w, naam, hoek, af = 3.0, hoog = 0.95, doel = 0.85) {
  const o = w.g.getWorldPosition(V()).add(V(0, doel, 0)), y = w.g.rotation.y + hoek; cam.position.set(o.x + Math.sin(y) * af, o.y + hoog - doel + 0.1, o.z + Math.cos(y) * af); cam.lookAt(o); cam.updateMatrixWorld(); h.teken(cam, naam, 2);
}
for (const naam of NAMEN) {
  S.kiesSpeler(naam); S.start("vrij"); await h.wacht(0.5); const w = S.peppie;
  const A = await trekAan(w, naam); await h.wacht(0.3);
  meet(w, A, "staan"); for (const [k, a] of [["voor", 0], ["schuin", 0.7], ["opzij", Math.PI / 2], ["achter", Math.PI]]) foto(w, `waadpak-${naam}-staan-${k}`, a);
  // lopen: naar de steiger, elke 0,25 s meten
  const doel = plek.clone(); let ergst = null;
  for (let k = 0; k < 6; k++) { await h.loopNaar(doel, { r: 0.6, max: 0.5, wat: "steiger" }); const m_ = meet(w, A, `lopen ${k}`); if (k === 2) { foto(w, `waadpak-${naam}-lopen-opzij`, Math.PI / 2); foto(w, `waadpak-${naam}-lopen-voor`, 0.3); } }
  // zitten op elke soort stoel (de echte zitcode)
  for (const [soort, d] of soorten) {
    const oud = { p: d.body.position.clone(), q: d.body.quaternion.clone() };
    const q = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), 0.3); d.body.type = 1; d.body.position.set(plek.x + 1.2, plek.y + 0.001, plek.z); d.body.quaternion.set(q.x, q.y, q.z, q.w); d.body.velocity.setZero(); d.body.angularVelocity.setZero(); d.body.sleep(); d.g.position.copy(d.body.position); d.g.quaternion.copy(d.body.quaternion);
    S.start("zit", { stoel: d }); await h.wacht(0.8);
    if (S.spel.modus === "zit") { meet(w, A, `zitten op ${soort}`); if (soort === [...soorten.keys()][0] || naam === "wim") { foto(w, `waadpak-${naam}-zitten-${soort}-opzij`, Math.PI / 2, 2.6, 0.9, 0.6); foto(w, `waadpak-${naam}-zitten-${soort}-voor`, 0.4, 2.6, 0.9, 0.6); } }
    else uit.push({ naam, wat: `kon niet zitten op ${soort}` });
    W.zit.stop(); w.m.zet("staan", 1, 0, true); S.start("vrij"); await h.wacht(0.2);
    d.body.position.copy(oud.p); d.body.quaternion.copy(oud.q); d.g.position.copy(oud.p); d.g.quaternion.copy(oud.q);
  }
  A.uittrekken(); A.pak.parent.remove(A.pak); A.lijn.parent.remove(A.lijn);
}
return JSON.stringify(uit);
