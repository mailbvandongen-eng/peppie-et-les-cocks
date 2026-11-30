// Automatisch grijpen (alleen in de greepbank; het resultaat gaat in assets/grepen.json).
//
// 1. classificeer(item): welke soort greep past bij de vorm (naar de grijptaxonomie van Feix e.a. 2016 en Cutkosky 1989,
//    zoals VR-pakketten als Auto Hand, Hurricane VR en de Meta Interaction SDK hun handgreep kiezen):
//    - eerst een hengsel/handvat zoeken: een knoop met een naam als greep/hengsel/handvat/handle/grip, anders een dun
//      onderdeel (een staaf: twee dunne maten, of een boog/band: één dunne maat, bovenop het voorwerp);
//    - anders de hoofdassen (PCA) en de maten tegen de hand: dun en lang = cilindergreep, smal genoeg om te omvatten
//      (≤ 8,5 cm) = cilindergreep om de staande as, rond en klein = bolgreep, heel klein = pincet (duim tegen wijs- en
//      middelvinger), plat = laterale greep aan de rand, groot of zwaar = met twee handen dragen.
// 2. maakGrepen(...): de handpalm(en) leggen per soort, en elke vinger kootje voor kootje dichtdoen tot hij het voorwerp
//    raakt (zoals HPTK). De duim zoekt de stand waarin hij het voorwerp raakt én de krachten van handpalm, vingers en duim
//    elkaar zo goed mogelijk opheffen (tegenover de vingers, zoals een echte duim): niet meer "helemaal dicht zonder iets te raken".
// 3. pasAan(...): een greep (gemaakt met de referentiehand) voor een andere hand: de vingers en duim opnieuw dichtdoen.
// Botsen met three-mesh-bvh (dichtstbijzijnde punt op het voorwerp; binnen = aan de achterkant van die driehoek, alleen bij een
// DICHTE vorm: bij een open vel (een etiket, een wand van één laag) bestaat "binnen" niet en telt alleen de afstand).
// De vingers zijn bolletjes die in grepen.js op de huid gemeten zijn; raken = het bolletje ligt tegen het oppervlak
// (hooguit 0,5 mm erin), dus geen vingers door het voorwerp en geen zwevende vingers.
import * as THREE from "../../lib/three.module.js";
import { MeshBVH } from "./lib/three-mesh-bvh.js";
import { VINGERS, zetVingers, vingerPunten, palmPunten, palmWereld, handSchaal } from "./grepen.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const rond = (x) => Math.round(x * 10000) / 10000;
const bvhs = new WeakMap();
/** Telt dit stuk mee? (niet de hulpmiddelen van de greepbank die aan het voorwerp hangen) */
export const telt = (o) => { for (let x = o; x; x = x.parent) if (x.name === "palm-proxy" || x.userData?.hulp) return false; return o.isMesh && o.visible !== false && !!o.geometry?.attributes?.position; };
/** Een model met een skelet (vis, dier, made) als gewone vorm in de houding waarin het nu staat. Zonder dit meet je de ruwe punten van
 *  vóór het skelet: de verkeerde maat (een made van 2 m) en geen vorm om tegen te botsen. De houding wordt één keer vastgelegd. */
const gebakken = new WeakMap();
export function vormVan(o) {
  if (!o.isSkinnedMesh) return o.geometry;
  let g = gebakken.get(o); if (g) return g;
  const p = o.geometry.attributes.position, f = new Float32Array(p.count * 3), v = new THREE.Vector3();
  o.skeleton?.update(); for (let i = 0; i < p.count; i++) { o.getVertexPosition(i, v); f[i * 3] = v.x; f[i * 3 + 1] = v.y; f[i * 3 + 2] = v.z; }
  g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(f, 3)); if (o.geometry.index) g.setIndex(o.geometry.index.clone());
  gebakken.set(o, g); return g;
}
/** Een BVH per geometrie (met gewone float-punten: de modellen zijn vaak ingepakt als gehele getallen). */
function bvhVan(geo) {
  let b = bvhs.get(geo); if (b) return b;
  const p = geo.attributes.position, f = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { f[i * 3] = p.getX(i); f[i * 3 + 1] = p.getY(i); f[i * 3 + 2] = p.getZ(i); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(f, 3)); if (geo.index) g.setIndex(geo.index.clone());
  b = { bvh: new MeshBVH(g), g, dicht: isDicht(g) }; bvhs.set(geo, b); return b;
}
/** Is deze vorm dicht (elke rand van precies twee driehoeken, naden van uv's meegerekend)? Dan heeft hij een binnenkant. */
function isDicht(g) {
  const p = g.attributes.position, idx = g.index, n = idx ? idx.count : p.count, I = (k) => (idx ? idx.getX(k) : k), sleutel = new Map(), id = new Int32Array(p.count);
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 20000)},${Math.round(p.getY(i) * 20000)},${Math.round(p.getZ(i) * 20000)}`; let j = sleutel.get(k); if (j === undefined) { j = sleutel.size; sleutel.set(k, j); } id[i] = j; }
  const rand = new Map(); let tel = 0;
  for (let t = 0; t + 2 < n; t += 3) for (let e = 0; e < 3; e++) { const a = id[I(t + e)], b = id[I(t + (e + 1) % 3)]; if (a === b) continue; const k = a < b ? a * 4194304 + b : b * 4194304 + a; rand.set(k, (rand.get(k) ?? 0) + 1); tel++; }
  let los = 0; for (const c of rand.values()) if (c === 1) los++;
  return rand.size > 0 && los / rand.size < 0.03;
}
/** Alle stukken van een voorwerp om tegen te botsen, ook elke instantie (de flesjes in een krat: daar mogen vingers niet doorheen). */
export function botsVorm(item) {
  const l = []; item.traverse((o) => {
    if (!telt(o)) return;
    if (!o.isInstancedMesh) { l.push({ o, ...bvhVan(vormVan(o)) }); return; }
    // per instantie een stand-in met de wereldmatrix van die instantie (rekent mee als het voorwerp beweegt)
    // (de instantiematrix wordt elke keer opnieuw gelezen: een handeling kan één flesje uit het krat tillen)
    for (let i = 0; i < o.count; i++) { const im = new THREE.Matrix4(), mw = new THREE.Matrix4(), wm = () => { o.getMatrixAt(i, im); return mw.multiplyMatrices(o.matrixWorld, im); };
      l.push({ o: { get matrixWorld() { return wm(); }, getWorldScale: (s) => s.setFromMatrixScale(wm()), material: o.material }, ...bvhVan(o.geometry) }); }
  });
  return l;
}
const _ray = new THREE.Ray(), _l = V(), _inv = new THREE.Matrix4(), _tri = new THREE.Triangle(), _n = V(), _s = V(), _nm = new THREE.Matrix3(), doel = { point: V(), distance: 0, faceIndex: 0 };
const STRALEN = [V(0.371, 0.842, 0.391).normalize(), V(-0.62, 0.21, 0.756).normalize(), V(0.13, -0.47, -0.873).normalize()];
/** Afstand (wereld) van p tot het voorwerp, of p erin zit, en de normaal (wereld, naar buiten) van het dichtstbijzijnde vlak. */
export function afstand(vorm, p, metNormaal = false) {
  let best = Infinity, binnen = false, n = null;
  for (const v of vorm) {
    _inv.copy(v.o.matrixWorld).invert(); _l.copy(p).applyMatrix4(_inv);
    const s = v.o.getWorldScale(_s).x;
    // (een stuk waarvan de omhullende doos al verder weg is dan het dichtste tot nu toe, kan niet dichterbij zijn: de flesjes in een krat)
    if (best < Infinity) { v.g.boundingBox ?? v.g.computeBoundingBox(); if (v.g.boundingBox.distanceToPoint(_l) * Math.abs(s) > best) continue; }
    const r = v.bvh.closestPointToPoint(_l, doel); if (!r) continue;
    const d = r.distance * Math.abs(s);
    if (d < best) {
      best = d; const idx = v.g.index, a = r.faceIndex * 3, P = v.g.attributes.position, I = (k) => (idx ? idx.getX(a + k) : a + k);
      _tri.setFromAttributeAndIndices(P, I(0), I(1), I(2)); _tri.getNormal(_n);
      binnen = v.dicht && _l.clone().sub(r.point).dot(_n) < -1e-5;
      // ver van het oppervlak is de normaal van de dichtstbijzijnde driehoek geen bewijs (randen, holle vormen): dan tellen hoe vaak een straal naar buiten het oppervlak kruist
      // (drie stralen, de meerderheid telt: één straal die precies langs een rand scheert, telt een kruising te veel of te weinig)
      if (binnen && d > 0.004) { let oneven = 0; for (const r of STRALEN) { _ray.origin.copy(_l); _ray.direction.copy(r); if (v.bvh.raycast(_ray, THREE.DoubleSide).length % 2 === 1) oneven++; } binnen = oneven >= 2; }
      if (metNormaal) { // de richting van het vlak naar p is betrouwbaarder dan de driehoeksnormaal (dubbelzijdig, randen)
        const w = r.point.clone().applyMatrix4(v.o.matrixWorld), naar = p.clone().sub(w);
        n = naar.lengthSq() > 1e-10 ? naar.normalize() : _n.clone().applyMatrix3(_nm.getNormalMatrix(v.o.matrixWorld)).normalize();
        if (binnen) n.negate();
      }
    }
  }
  return { d: best, binnen, n };
}
/** Raakt een bolletje (p, r) het voorwerp? */
export const raakt = (vorm, q, ruim = 1) => { const a = afstand(vorm, q.p); return a.binnen || a.d < q.r * ruim; };
/** Hoe diep steekt een bolletje in het voorwerp (m; negatief = zo ver ervandaan)? */
export const diep = (vorm, q) => { const a = afstand(vorm, q.p); return a.binnen ? q.r + a.d : q.r - a.d; };
/** Hoe diep steken de kussentjes van de handpalm in het voorwerp (m, het diepste), en hoe ver is de handpalm er op zijn dichtst vandaan? */
export function palmStand(H, k, vorm) {
  let erin = 0, gat = Infinity; for (const q of palmPunten(H, k)) { const a = afstand(vorm, q.p), d = a.binnen ? -a.d : a.d; erin = Math.max(erin, -d); gat = Math.min(gat, d); }
  return { erin, gat: Math.max(0, gat) };
}

// ---------- soorten ----------
// tegen/spreid = beginstand van de duim (de duim zoekt daarna zelf); afst = handpalm tot het oppervlak; max = hoe ver de vingers dicht mogen
const SOORT = {
  "power-cylinder": { tegen: 0.8, spreid: 0.3, afst: 0.0005, uitleg: "cilindergreep (power, medium wrap): om een steel, blik of fles" },
  "power-sphere": { tegen: 0.7, spreid: 0.6, afst: 0.0005, vspreid: 0.6, uitleg: "bolgreep: vingers gespreid om iets ronds" },
  pinch: { tegen: 1, spreid: 0.5, afst: 0.03, uitleg: "pincetgreep (precisie, drie vingers): iets kleins tussen duim, wijs- en middelvinger" },
  lateral: { tegen: 0.3, spreid: 0.1, afst: 0.0005, uitleg: "laterale greep: iets plats tussen de duim en de zijkant van de vingers" },
  hook: { tegen: 0.1, spreid: 0.05, afst: 0.008, W: [0.3, 1, 0.8], duimVast: { krom: 0.25, tegen: 0.1, spreid: 0.05 }, uitleg: "haakgreep: een hengsel of handvat in de gekromde vingers, de duim los (tassen, emmers)" },
  // handgat (een krat): de handpalm plat tegen de wand boven het gat, de vingers door het gat en achter de rand omhoog gekruld
  // (zoals je een vol krat aan gestrekte armen draagt). start = beginstand per kootje: de eerste kootjes al haaks, het gat in.
  handgat: { tegen: 0.15, spreid: 0.4, afst: 0.003, W: [0.15, 1, 0.8], start: [0.97, 0, 0], vspreid: -0.45, duimVast: { krom: 0.1, tegen: 0, spreid: 0.35 }, uitleg: "handgat: vingers door het handgat van een krat, achter de rand gekruld (haakgreep), de handpalm tegen de wand" },
  "palm-support": { tegen: 0.2, spreid: 0.4, afst: 0.0005, max: 0.35, duimVast: { krom: 0.1, tegen: 0.25, spreid: 0.5 }, uitleg: "handpalm eronder (dienblad)" },
  "twee-handen": { tegen: 0.15, spreid: 0.6, afst: 0.0005, max: 0.45, maxRond: 0.85, duimVast: { krom: 0.15, tegen: 0.15, spreid: 0.6 }, uitleg: "met twee handen dragen: een handpalm aan elke kant, vingers eromheen" },
};
export const SOORTEN = Object.keys(SOORT);
export const soortUitleg = (s) => SOORT[s]?.uitleg ?? "";

// ---------- vorm van het voorwerp ----------
const HANDVAT = /greep|hengsel|handvat|handgreep|hendel|handle|grip|strap|beugel/i;
/** Welke punten gebruikt een driehoek? (een geometrie kan losse punten houden: src/hengel.js haalt de molen uit de hengel via de index) */
const indexen = new WeakMap();
function inIndex(geo) { if (!geo.index) return null; let u = indexen.get(geo); if (!u) { u = new Uint8Array(geo.attributes.position.count); const a = geo.index.array; for (let i = 0; i < geo.index.count; i++) u[a[i]] = 1; indexen.set(geo, u); } return u; }
/** Alle punten van het voorwerp in zijn eigen assen (met instanties; hooguit ± 40.000). */
export function punten(item, filter = null) {
  item.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(item.matrixWorld).invert(), uit = [], im = new THREE.Matrix4();
  let n = 0; item.traverse((o) => { if (telt(o) && (!filter || filter(o))) n += vormVan(o).attributes.position.count * (o.isInstancedMesh ? o.count : 1); });
  const stap = Math.max(1, Math.floor(n / 40000));
  item.traverse((o) => { if (!telt(o) || (filter && !filter(o))) return; const p = vormVan(o).attributes.position, m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), gebruikt = inIndex(vormVan(o));
    const k = o.isInstancedMesh ? o.count : 1;
    for (let j = 0; j < k; j++) { const mm = o.isInstancedMesh ? m.clone().multiply((o.getMatrixAt(j, im), im)) : m; for (let i = 0; i < p.count; i += stap) if (!gebruikt || gebruikt[i]) uit.push(V().fromBufferAttribute(p, i).applyMatrix4(mm)); } });
  return uit;
}
/** Hoofdassen (PCA) van punten: { m (midden), assen [a1,a2,a3] (lang → kort), maat [L1,L2,L3] (volle lengtes), min/max langs de assen }. */
export function hoofdassen(P) {
  const m = P.reduce((a, p) => a.add(p), V()).multiplyScalar(1 / Math.max(1, P.length)), C = new THREE.Matrix3(), c = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (const p of P) { const d = [p.x - m.x, p.y - m.y, p.z - m.z]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) c[i * 3 + j] += d[i] * d[j]; }
  C.fromArray(c); // symmetrisch
  // machtsmethode met deflatie (3×3 is klein genoeg)
  const mul = (v) => V(c[0] * v.x + c[1] * v.y + c[2] * v.z, c[3] * v.x + c[4] * v.y + c[5] * v.z, c[6] * v.x + c[7] * v.y + c[8] * v.z);
  const as = (start, weg) => { let v = start.clone(); for (let k = 0; k < 60; k++) { for (const w of weg) v.addScaledVector(w, -v.dot(w)); v = mul(v); for (const w of weg) v.addScaledVector(w, -v.dot(w)); if (v.lengthSq() < 1e-20) { v = start.clone(); for (const w of weg) v.addScaledVector(w, -v.dot(w)); break; } v.normalize(); } return v.normalize(); };
  const a1 = as(V(0.31, 0.83, 0.47), []), a2 = as(V(0.7, -0.2, 0.6), [a1]), a3 = V().crossVectors(a1, a2).normalize();
  const A = [a1, a2, a3], lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of P) for (let i = 0; i < 3; i++) { const t = p.clone().sub(m).dot(A[i]); lo[i] = Math.min(lo[i], t); hi[i] = Math.max(hi[i], t); }
  const idx = [0, 1, 2].sort((i, j) => hi[j] - lo[j] - (hi[i] - lo[i]));
  return { m, assen: idx.map((i) => A[i]), maat: idx.map((i) => hi[i] - lo[i]), lo: idx.map((i) => lo[i]), hi: idx.map((i) => hi[i]) };
}
/** Onderdelen: per mesh, en binnen een mesh de losse stukken (driehoeken die aan elkaar vastzitten). Punten in de assen van het voorwerp. */
function onderdelen(item) {
  item.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(item.matrixWorld).invert(), uit = [];
  item.traverse((o) => {
    if (!telt(o) || o.isInstancedMesh) return; const g = vormVan(o), p = g.attributes.position, m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    const W = []; for (let i = 0; i < p.count; i++) W.push(V().fromBufferAttribute(p, i).applyMatrix4(m));
    // punten op dezelfde plek (naden van de uv's) samen nemen, dan union-find over de driehoeken
    const sleutel = new Map(), wortel = new Int32Array(p.count); const vind = (i) => { while (wortel[i] !== i) i = wortel[i] = wortel[wortel[i]]; return i; };
    for (let i = 0; i < p.count; i++) { const k = `${Math.round(W[i].x * 2000)},${Math.round(W[i].y * 2000)},${Math.round(W[i].z * 2000)}`; const j = sleutel.get(k); wortel[i] = j ?? i; if (j === undefined) sleutel.set(k, i); }
    const idx = g.index; const n = idx ? idx.count : p.count, I = (k) => (idx ? idx.getX(k) : k);
    for (let t = 0; t < n; t += 3) { const a = vind(I(t)); for (const k of [1, 2]) { const b = vind(I(t + k)); if (a !== b) wortel[b] = a; } }
    const groep = new Map(); for (let i = 0; i < p.count; i++) { const r = vind(i); if (!groep.has(r)) groep.set(r, []); groep.get(r).push(W[i]); }
    for (const P of groep.values()) if (P.length >= 8) uit.push({ o, P });
  });
  return uit;
}
/** Hoe dik is een staaf (rond de as a door m): mediaan van de afstand tot de as ×2. */
const dikte = (P, m, a) => { const d = P.map((p) => { const q = p.clone().sub(m); return q.addScaledVector(a, -q.dot(a)).length(); }).sort((x, y) => x - y); return 2 * (d[Math.floor(d.length * 0.6)] ?? 0.02); };

/**
 * Handgaten in de korte kanten van iets kistvormigs (een krat): stralen van buiten naar binnen over het bovenste deel van de
 * wand (in de assen van het voorwerp). Een cel is open als de straal duidelijk dieper komt dan de wand in die rij; het grootste
 * open stuk (≥ 4,5 cm breed, ≥ 1,4 cm hoog, ongeveer in het midden) is het handgat, de wand erboven de rand waar de vingers achter haken.
 * Geeft per kant (-1 = de kant van de rechterhand, +1 = links) { kant, as, u (as langs de wand), uMid, yLo, yHi, wand (buitenkant boven het gat) } of null.
 */
export function zoekHandgaten(item, box) {
  item.updateMatrixWorld(true); const maat = box.getSize(V()), mesh = []; item.traverse((o) => { if (telt(o)) mesh.push(o); });
  const langsX = maat.x >= maat.z, as = langsX ? V(1, 0, 0) : V(0, 0, 1), u = langsX ? V(0, 0, 1) : V(1, 0, 0), ai = langsX ? "x" : "z", ui = langsX ? "z" : "x";
  const rc = new THREE.Raycaster(), M = item.matrixWorld, S = item.getWorldScale(V()).x, st = 0.004, uit = {};
  const diep = (y, uu, kant) => { const o = V(); o[ai] = kant < 0 ? box.min[ai] - 0.05 : box.max[ai] + 0.05; o.y = y; o[ui] = uu;
    rc.set(o.clone().applyMatrix4(M), as.clone().multiplyScalar(-kant).transformDirection(M)); rc.far = (maat[ai] + 0.1) * S;
    const h = rc.intersectObjects(mesh, false)[0]; return h ? h.distance / S - 0.05 : 9; };
  for (const kant of [-1, 1]) {
    const ys = [], us = []; for (let y = box.max.y - 0.002; y > box.min.y + maat.y * 0.5; y -= st) ys.push(y); for (let x = box.min[ui] + maat[ui] * 0.12; x < box.max[ui] - maat[ui] * 0.12; x += st) us.push(x);
    const D = ys.map((y) => us.map((x) => diep(y, x, kant)));
    const ref = D.map((r) => r.slice().sort((a, b) => a - b)[Math.floor(r.length * 0.2)]), open = D.map((r, i) => r.map((d) => d > ref[i] + 0.015));
    // samenhangende open stukken
    const gezien = open.map((r) => r.map(() => false)); let best = null;
    for (let i = 0; i < ys.length; i++) for (let j = 0; j < us.length; j++) {
      if (!open[i][j] || gezien[i][j]) continue; const st_ = [[i, j]], cel = []; gezien[i][j] = true;
      while (st_.length) { const [a, b] = st_.pop(); cel.push([a, b]); for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = a + da, y = b + db; if (x >= 0 && y >= 0 && x < ys.length && y < us.length && open[x][y] && !gezien[x][y] && Math.abs(ref[x] - ref[a]) < 0.01) { gezien[x][y] = true; st_.push([x, y]); } } }   // niet naar een rij met een andere wanddiepte (een venster in een verdiepte band)
      const ia = cel.map((c) => c[0]), ja = cel.map((c) => c[1]), yHi = ys[Math.min(...ia)], yLo = ys[Math.max(...ia)], u0 = us[Math.min(...ja)], u1 = us[Math.max(...ja)];
      const breed = u1 - u0 + st, hoog = yHi - yLo + st, uMid = (u0 + u1) / 2, midden = (box.min[ui] + box.max[ui]) / 2;
      if (breed < 0.045 || hoog < 0.014 || hoog > 0.08 || Math.abs(uMid - midden) > maat[ui] * 0.2 || Math.min(...ia) === 0) continue;   // niet open tot de bovenrand: dan is het geen gat
      const k = { kant, as: as.clone().multiplyScalar(kant), u: u.clone(), uMid, yLo: yLo - st / 2, yHi: yHi + st / 2, breed, n: cel.length };
      // de buitenkant van de wand vlak boven het gat (waar de handpalm tegenaan ligt)
      const boven = []; for (let x = uMid - 0.015; x <= uMid + 0.015; x += st) boven.push(diep(k.yHi + 0.006, x, kant));
      k.wand = (kant < 0 ? box.min[ai] : box.max[ai]) - kant * Math.min(...boven);
      // het bovenste gat wint (een handgat zit vlak onder de rand; lager zitten vensters), bij gelijke hoogte het grootste
      if (!best || k.yHi > best.yHi + 0.01 || (Math.abs(k.yHi - best.yHi) <= 0.01 && k.n > best.n)) best = k;
    }
    uit[kant] = best;
  }
  return uit[-1] && uit[1] ? uit : null;
}

/**
 * Een draaggat: een greep die een platte strook is (karton, een plaat: hooguit 4 mm dik) met er recht onder een gat in hetzelfde
 * vlak (de draagmand van een sixpack, een kartonnen doos met een uitgestanst handvat, een tas met een gestanst gat). Zo'n greep
 * draag je niet als een hengsel aan de vingertoppen: de vingers gaan door het gat en krullen om de strook, de handpalm ligt
 * tegen de strook (zoals het handgat van een krat, maar dan bovenop en met één hand).
 * Stralen dwars door het vlak, onder de strook: zolang ze niets raken is het gat open. Geeft { n (de kant van de hand), u (langs
 * de strook), mid (midden van het gat), breed, hoog, dik } of null.
 */
export function zoekDraaggat(item, hv) {
  const h = hv.h ?? hoofdassen(hv.P), [, l2, l3] = h.maat; if (l3 > 0.004 || l2 < 0.01) return null;
  const n = h.assen[2].clone().setY(0), u = h.assen[0].clone().setY(0); if (n.lengthSq() < 0.5 || u.lengthSq() < 0.5) return null;
  n.normalize(); u.normalize(); if (n.z < 0 || (n.z === 0 && n.x < 0)) n.negate();
  item.updateMatrixWorld(true); const mesh = []; item.traverse((o) => { if (telt(o)) mesh.push(o); });
  const rc = new THREE.Raycaster(), M = item.matrixWorld, S = item.getWorldScale(V()).x, c = h.m.clone(), yOnder = Math.min(...hv.P.map((p) => p.y));
  const open = (uu, y) => { const o = c.clone().addScaledVector(u, uu).setY(y).addScaledVector(n, 0.012); rc.set(o.applyMatrix4(M), n.clone().negate().transformDirection(M)); rc.far = 0.024 * S; return rc.intersectObjects(mesh, false).length === 0; };
  let hoog = 0; while (hoog < 0.09 && open(0, yOnder - 0.002 - hoog)) hoog += 0.002;
  if (hoog < 0.014 || hoog >= 0.09) return null;
  const ym = yOnder - hoog / 2; let a = 0, b = 0; while (a < 0.1 && open(-a - 0.002, ym)) a += 0.002; while (b < 0.1 && open(b + 0.002, ym)) b += 0.002;
  if (a + b < 0.045) return null;
  return { n, u, mid: c.clone().addScaledVector(u, (b - a) / 2).setY(ym), breed: a + b, hoog, dik: l3 };
}

/**
 * Welke greep past bij dit voorwerp? Geeft { soort, handen (1|2), regel (tekst), handvat?: { soort: "staaf"|"boog", m, as, dik } , vorm (hoofdassen) }.
 * De regels (de maten in meters; een hand: ± 8–9 cm breed, omvat een cilinder tot ± 8,5 cm doorsnee):
 */
/** Wat een mens bij het indelen (stap 5 van de straat) over dit voorwerp heeft vastgelegd: { tillen: "een-hand" | "twee-handen" | "hengsel" |
 *  "dier-oppakken" | "vis-vasthouden" | "dragen-lichaam" }. De automaat hoeft dan niet te raden. Zet hem vlak voor maakGrepen, daarna weer op null. */
let HINT = null; export const zetHint = (h) => { HINT = h; };
const LIJF = ["dier-oppakken", "vis-vasthouden", "dragen-lichaam"];
export function classificeer(item, log = null) {
  const P = punten(item), H = hoofdassen(P), box = new THREE.Box3().setFromPoints(P), maat = box.getSize(V()), top = box.max.y;
  const uit = { vorm: H, box, maat };
  const [L1, L2, L3] = H.maat, volume = maat.x * maat.y * maat.z;
  // 1. een hengsel of handvat: met naam, anders een dun onderdeel
  // een dier of een vis (een model met een skelet, of zo ingedeeld) heeft geen hengsel of handgaten: niet zoeken (dat kost bij veren en vinnen minuten)
  const tillen = HINT?.tillen ?? null;
  let levend = LIJF.includes(tillen); item.traverse((o) => { if (o.isSkinnedMesh && telt(o)) levend = true; });
  // de mens zei "twee handen": dan geen hengsel zoeken (een rand of een beugel bovenop is dan geen draaggreep voor één hand)
  const zoekHengsel = !levend && tillen !== "twee-handen";
  const kand = [];
  if (zoekHengsel) item.traverse((o) => { if (!o.isMesh && HANDVAT.test(o.name) || (o.isMesh && HANDVAT.test(o.name) && !HANDVAT.test(o.parent?.name ?? ""))) { const set = new Set(); o.traverse((x) => set.add(x)); const Q = punten(item, (x) => set.has(x)); if (Q.length > 8) kand.push({ P: Q, naam: o.name }); } });
  const geom = kand.length || !zoekHengsel ? [] : onderdelen(item).filter((d) => d.P.length < P.length * 0.6);
  const vorm = botsVorm(item), vrij = (p, r) => { const a = afstand(vorm, p.clone().applyMatrix4(item.matrixWorld)); return !a.binnen && a.d > r; };
  /** Is er rondom het midden van dit onderdeel (de top van een boog) ruimte voor vingers? In ≥ 6 van 8 richtingen loodrecht op de staaf. */
  const vrijRond = (d) => {
    const top = d.P.reduce((a, p) => (p.y > a.y ? p : a), d.P[0]), c = d.soort === "boog" ? d.P.filter((p) => p.y > top.y - 0.015).reduce((a, p, i, l) => a.add(p.clone().multiplyScalar(1 / l.length)), V()) : d.h.m.clone();
    let as = d.soort === "boog" ? hoofdassen(d.P.filter((p) => p.y > top.y - 0.015).concat([top])).assen[0] : d.h.assen[0];
    if (d.soort === "boog") { as = as.clone().setY(0); if (as.lengthSq() < 1e-4) as = d.h.assen[0].clone(); as.normalize(); }
    const u = Math.abs(as.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0), e1 = u.addScaledVector(as, -u.dot(as)).normalize(), e2 = V().crossVectors(as, e1), r = d.dik / 2;
    if (d.soort === "boog") c.y -= r;   // het hart van de staaf, niet de bovenkant
    let n = 0; for (let i = 0; i < 8; i++) { const h = (i / 8) * Math.PI * 2, q = c.clone().addScaledVector(e1, Math.cos(h) * (r + 0.02)).addScaledVector(e2, Math.sin(h) * (r + 0.02)); if (vrij(q, 0.008)) n++; }
    // en aan de kant van het voorwerp (waar de vingers tussen handvat en voorwerp door moeten) moet het vrij zijn
    const naar = box.getCenter(V()).sub(c); naar.addScaledVector(as, -naar.dot(as)); if (naar.lengthSq() < 1e-6) naar.set(0, -1, 0); naar.normalize();
    return n >= 6 && vrij(c.clone().addScaledVector(naar, r + 0.02), 0.008);
  };
  for (const d of [...kand, ...geom]) {
    const h = hoofdassen(d.P), [l1, l2, l3] = h.maat, dt = dikte(d.P, h.m, h.assen[0]);
    const hoog = new THREE.Box3().setFromPoints(d.P).max.y >= top - 0.03;
    log?.(`${d.naam ?? d.o?.name} n${d.P.length} maat ${h.maat.map((x) => (x * 100).toFixed(1))} top ${new THREE.Box3().setFromPoints(d.P).max.y.toFixed(3)} hoog ${hoog}`);
    // staaf: lang en aan twee kanten dun (een steel of een handvat); boog/band: in één richting dun, bovenop (hengsel, hengsel van een tas)
    if (l1 >= 0.07 && l2 <= 0.055 && l3 <= 0.05 && l1 >= 2.2 * l2 && (d.naam || hoog)) d.soort = "staaf";
    else if (l1 >= 0.07 && l3 <= 0.045 && l2 >= 0.02 && l1 >= 1.5 * l2 && (d.naam || hoog)) d.soort = "boog";   // langwerpig: een schijf (deksel) is geen hengsel
    else if (d.naam) d.soort = l2 > 0.05 ? "boog" : "staaf";
    if (d.soort) { d.h = h; d.dik = Math.max(0.006, Math.min(0.05, d.soort === "staaf" ? dt : l3)); }
    // een onderdeel zonder naam is pas een handvat als er ruimte voor de vingers omheen is (anders is het een rand, rits of deksel)
    if (d.soort && !d.naam && !vrijRond(d)) d.soort = null;
  }
  const hv = [...kand, ...geom].filter((d) => d.soort).sort((a, b) => (b.naam ? 1 : 0) - (a.naam ? 1 : 0) || b.P.length - a.P.length)[0];
  if (hv) {
    const hvTop = Math.max(...hv.P.map((p) => p.y)), dragend = hv.soort === "boog" || (hv.soort === "staaf" && Math.abs(hv.h.assen[0].y) < 0.5 && hvTop > top - 0.03 && maat.y > 0.08);
    uit.handvat = { soort: hv.soort, naam: hv.naam, P: hv.P, h: hv.h, dik: hv.dik };
    // een platte strook met een gat eronder (een draagmand van karton): de vingers door het gat en om de strook, niet aan de vingertoppen
    const dg = dragend ? zoekDraaggat(item, hv) : null;
    if (dg) return { ...uit, soort: "handgat", handen: 1, draaggat: dg, regel: `${hv.naam ? `knoop "${hv.naam}"` : "platte strook bovenop"} (${(dg.dik * 1000).toFixed(1)} mm dik) met een draaggat eronder (${(dg.breed * 100).toFixed(1)} × ${(dg.hoog * 100).toFixed(1)} cm) → één hand, de vingers door het gat en om de strook gekruld, de handpalm tegen de strook` };
    if (dragend) return { ...uit, soort: "hook", handen: 1, regel: `${hv.naam ? `knoop "${hv.naam}"` : "dun onderdeel bovenop"} (${hv.soort}, ${(hv.dik * 100).toFixed(1)} cm dik) → haakgreep aan het hengsel` };
    return { ...uit, soort: "power-cylinder", handen: 1, regel: `${hv.naam ? `knoop "${hv.naam}"` : "dunne staaf"} (${(hv.dik * 100).toFixed(1)} cm dik, ${(hv.h.maat[0] * 100).toFixed(0)} cm lang) → cilindergreep om het handvat` };
  }
  // 2. de vorm als geheel
  const breedte = Math.min(maat.x, maat.z), staand = maat.y >= 0.8 * breedte, cm3 = `${(maat.x * 100).toFixed(0)} × ${(maat.y * 100).toFixed(0)} × ${(maat.z * 100).toFixed(0)} cm`;
  // een handgat is een gat voor één hand (± 7–13 cm breed): een spleet tussen latten of spijlen van 20–40 cm is er geen
  const echteGaten = () => { const g = !levend && maat.y >= 0.12 && Math.max(maat.x, maat.z) >= 0.22 ? zoekHandgaten(item, box) : null; return g && g[-1].breed <= 0.16 && g[1].breed <= 0.16 ? g : null; };
  const metGaten = (gaten) => ({ ...uit, soort: "handgat", handen: 2, handgaten: gaten, regel: `groot (${cm3}) met handgaten (${(gaten[-1].breed * 100).toFixed(1)} × ${((gaten[-1].yHi - gaten[-1].yLo) * 100).toFixed(1)} cm) in de korte kanten → twee handen, de vingers door de handgaten` });
  const tweeH = (waarom) => ({ ...uit, soort: "twee-handen", handen: 2, regel: `${waarom} (${cm3}, ${(volume * 1000).toFixed(1)} l) → met twee handen dragen` });
  // de mens zei "twee handen" (of: tegen het lijf dragen): niet raden naar een greep voor één hand
  if (tillen === "twee-handen" || tillen === "dragen-lichaam" || tillen === "dier-oppakken") {
    if (L1 >= 3 * L2 && L2 <= 0.07 && tillen !== "dier-oppakken") return { ...uit, soort: "power-cylinder", handen: 2, staaf: true, regel: `ingedeeld als ${tillen}; lang en dun (${(L1 * 100).toFixed(0)} × ${(L2 * 100).toFixed(1)} cm) → cilindergreep met twee handen` };
    const gaten = tillen === "twee-handen" ? echteGaten() : null; if (gaten) return metGaten(gaten);
    return { ...tweeH(`ingedeeld als ${tillen}`), flanken: tillen === "dier-oppakken" };
  }
  // de mens zei "één hand", maar het is te groot om te omvatten: aan de bovenrand (een zak aan zijn las, een stoel aan de rugleuning)
  //  - een lat of buis met ruimte eronder (de bovenlat van een rugleuning): haakgreep, de vingers eronderdoor, het voorwerp hangt naast het been
  //  - een dunne rand (de las van een zak, een plaat): knijpgreep, de vingers langs de ene kant en de duim langs de andere, het hangt eronder
  //  - een dikke bovenkant tot ± 9 cm (een volle zak): van boven omklemd, de handpalm erop, vóór het lijf
  //  - dikker: dat houdt één hand niet, dan toch twee handen (staat in de regel)
  const eenHand = tillen === "een-hand", groot = (k) => {
    if (!eenHand) return k; const r = zoekBovenrand(item, vorm, P, box), kop = `ingedeeld als één hand, te groot om te omvatten (${cm3})`;
    if (!r) return { ...k, regel: `${k.regel}; ingedeeld als één hand, maar de bovenkant is te dik om met één hand te pakken` };
    const knijp = r.dik <= 0.035 ? { ...uit, soort: "lateral", handen: 1, rand: r, regel: `${kop} → knijpgreep aan de bovenrand (${(r.dik * 100).toFixed(1)} cm dik), het voorwerp hangt eronder` }
      : { ...uit, soort: "power-cylinder", handen: 1, klem: r, regel: `${kop} → van boven omklemd (bovenkant ${(r.dik * 100).toFixed(1)} cm dik): de handpalm erop, vingers en duim langs de kanten` };
    if (r.vrij) return { ...uit, soort: "hook", handen: 1, anders: knijp, handvat: { soort: "staaf", rand: true, P: r.P, h: hoofdassen(r.P), dik: Math.max(0.006, Math.min(0.05, r.dik)) }, regel: `${kop} → haakgreep om de bovenrand (${(r.dik * 100).toFixed(1)} cm dik, ruimte eronder), het voorwerp hangt naast het been` };
    return knijp;
  };
  if (L1 >= 3 * L2 && L2 <= 0.07) return { ...uit, soort: "power-cylinder", handen: L1 >= 0.6 && !eenHand ? 2 : 1, staaf: true, regel: `lang en dun (${(L1 * 100).toFixed(0)} × ${(L2 * 100).toFixed(1)} cm) → cilindergreep${L1 >= 0.6 ? ", met twee handen (langer dan 60 cm)" : ""}` };
  if (L1 <= 0.045) return { ...uit, soort: "pinch", handen: 1, regel: `klein (${(L1 * 100).toFixed(1)} cm) → pincetgreep` };
  if (L3 <= 0.03 && L2 >= 0.05) return L1 <= 0.3 ? { ...uit, soort: "lateral", handen: 1, plat: true, regel: `plat (${(L3 * 100).toFixed(1)} cm dik) → laterale greep aan de rand` } : groot({ ...uit, soort: "twee-handen", handen: 2, plat: true, regel: `plat en groot (${(L1 * 100).toFixed(0)} cm) → met twee handen` });
  if (staand && breedte <= 0.085 && maat.y >= 0.05) return { ...uit, soort: "power-cylinder", handen: 1, regel: `staand en smal (${(breedte * 100).toFixed(1)} cm, de hand omvat tot ± 8,5 cm) → cilindergreep om de staande as` };
  if (L1 <= 0.12 && L1 / Math.max(1e-3, L3) < 1.5) return { ...uit, soort: "power-sphere", handen: 1, regel: `rond en klein (${(L1 * 100).toFixed(1)} cm) → bolgreep` };
  if (L1 <= 0.16 && Math.abs(maat.x - maat.z) < 0.2 * L1 && maat.y < 0.7 * L1) return { ...uit, soort: "power-sphere", handen: 1, schijf: true, regel: `rond en plat (${(L1 * 100).toFixed(1)} × ${(maat.y * 100).toFixed(1)} cm) → schijfgreep van boven, vingers gespreid over de rand` };
  if (L1 <= 0.2 && breedte <= 0.11 && volume < 0.003) return { ...uit, soort: "power-cylinder", handen: 1, regel: `klein genoeg voor één hand (${(breedte * 100).toFixed(1)} cm breed) → cilindergreep (wijd)` };
  // iets kistvormigs met handgaten in de korte kanten (een krat): de vingers door de handgaten
  const gaten = eenHand ? null : echteGaten();
  if (gaten) return metGaten(gaten);
  return groot(tweeH("groot"));
}
/**
 * De bovenrand van iets groots dat je met één hand draagt (de las van een zak voer, de bovenlat van een rugleuning): het hoogste
 * stuk, zijn richting (horizontaal) en hoe dik het daar is. Geeft { c (midden van de rand, bovenkant), b (langs de rand), n (dwars), dik } of
 * null als de bovenkant te dik is om tussen duim en vingers te nemen (> 5 cm).
 */
function zoekBovenrand(item, vorm, P, box) {
  const top = box.max.y, S = P.filter((p) => p.y >= top - 0.02); if (S.length < 4) return null;
  let b = hoofdassen(S).assen[0].clone().setY(0); if (b.lengthSq() < 1e-4) b.set(1, 0, 0); b.normalize(); if (b.x < 0 || (Math.abs(b.x) < 1e-6 && b.z < 0)) b.negate();
  const n = V().crossVectors(OP, b).normalize(), t = S.map((p) => p.dot(b)).sort((x, y) => x - y), tm = (t[0] + t[t.length - 1]) / 2;
  // de doorsnede in het midden van de rand (± 4 cm langs de rand), over de bovenste 5 cm
  const D = P.filter((p) => Math.abs(p.dot(b) - tm) < 0.04 && p.y >= top - 0.05), Dt = D.filter((p) => p.y >= top - 0.02); if (Dt.length < 2) return null;
  const nm = Dt.reduce((a, p) => a + p.dot(n), 0) / Dt.length, bij = D.filter((p) => Math.abs(p.dot(n) - nm) < 0.06).map((p) => p.dot(n));
  const lo = Math.min(...bij), hi = Math.max(...bij), dik = hi - lo; if (dik > 0.09) return null;
  const ytop = Math.max(...Dt.map((p) => p.y)), c = b.clone().multiplyScalar(tm).addScaledVector(n, (lo + hi) / 2).setY(ytop);
  // ruimte onder de rand? Van 8 cm eronder omhoog: de onderkant van de lat; daaronder moet 2,5 cm vrij zijn (voor de vingers) en de lat is hooguit 5 cm hoog
  item.updateMatrixWorld(true); const d = totOppervlak(item, vorm, c.clone().setY(ytop - 0.08), OP, 0.08), hoog = isFinite(d) ? 0.08 - d : 0;
  const vrij = isFinite(d) && d >= 0.025 && hoog <= 0.05 && dik <= 0.05;
  return { c, b, n, dik, vrij, hoog, P: vrij ? P.filter((p) => p.y >= ytop - hoog - 0.004 && Math.abs(p.dot(n) - (lo + hi) / 2) < dik / 2 + 0.01 && Math.abs(p.dot(b) - tm) < 0.12) : null };
}

// ---------- handpalmen leggen ----------
/** Een handpalmassenstelsel: z = handpalm naar het voorwerp, i = waar de wijsvinger heen wijst (langs de greep). */
function palmStelsel(k, z, i, pos) {
  z = z.clone().normalize(); const x = (k === "R" ? i.clone() : i.clone().negate()); x.addScaledVector(z, -x.dot(z)).normalize();
  const y = V().crossVectors(z, x).normalize(); x.crossVectors(y, z).normalize();
  return { pos: pos.toArray().map(rond), quat: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)).toArray().map(rond) };
}
const standaardVingers = (soort) => Object.fromEntries(VINGERS.map((f) => [f, f === "duim" ? { krom: 0.5, spreid: SOORT[soort]?.spreid ?? 0.3, tegen: SOORT[soort]?.tegen ?? 0.8, modus: "vrij" } : { krom: 0.6, spreid: SOORT[soort]?.vspreid ?? 0, modus: "vrij" }]));
const OP = V(0, 1, 0);
/** Hoe ver (m, in de assen van het voorwerp) is het van punt p in richting d tot het oppervlak (hooguit max; Infinity = niets geraakt)?
 *  Stapt telkens zo ver als het oppervlak op dat moment minstens weg is. */
function totOppervlak(item, vorm, p, d, max) {
  const s = item.getWorldScale(V()).x; let x = 0;
  for (let i = 0; i < 80 && x <= max; i++) { const a = afstand(vorm, p.clone().addScaledVector(d, x).applyMatrix4(item.matrixWorld)); if (a.binnen || a.d < 0.001 * s) return x; x += Math.max(0.001, (a.d / s) * 0.9); }
  return Infinity;
}
/**
 * Grepen voor een voorwerp volgens zijn soort (in de assen van het voorwerp). Het voorwerp staat rechtop zoals in het spel;
 * +z = waar het personage heen kijkt als hij het voor zich houdt, -x = zijn rechterkant.
 */
export function legGrepen(item, k) {
  const { soort, maat, box, vorm, handvat } = k, mid = box.getCenter(V()), uit = [], s = 1;   // s: referentiehand
  const greep = (id, hand, primair, palm, schuif, srt = soort) => uit.push({ id, hand, primair, soort: srt, palm, ...(schuif ? { schuif } : {}), vingers: standaardVingers(srt) });
  if (handvat) {
    const h = handvat.h; let r = handvat.dik / 2;
    if (k.draaggat) { // zoals het handgat van een krat: de handpalm tegen de strook (normaal het vlak in), de vingers omlaag, de knokkels op de hoogte van het gat
      const g = k.draaggat, z = g.n.clone().negate(), y = V(0, -1, 0), x = V().crossVectors(y, z), pos = g.mid.clone(); pos.y += 0.014 * s; pos.addScaledVector(g.n, g.dik / 2 + SOORT.handgat.afst);
      uit.push({ id: "hengsel", hand: "R", primair: true, soort: "handgat", palm: { pos: pos.toArray().map(rond), quat: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)).toArray().map(rond) }, vingers: standaardVingers("handgat"),
        gat: { mid: g.mid.toArray().map(rond), u: g.u.toArray().map(rond), b: rond(g.breed), h: rond(g.hoog), draag: true } });
      return uit;
    }
    if (soort === "hook") {
      // de top van het hengsel: daar hangt het voorwerp aan de vingers (de middelste kootjes), handpalm verticaal, vingers omlaag
      const P = handvat.P, ytop = Math.max(...P.map((p) => p.y)), apex = P.filter((p) => p.y >= ytop - Math.max(0.015, handvat.dik * 1.2));
      const a = apex.length > 6 ? hoofdassen(apex) : h, c = (apex.length ? apex : P).reduce((q, p) => q.add(p), V()).multiplyScalar(1 / Math.max(1, (apex.length ? apex : P).length));
      let b = a.assen[0].clone().setY(0); if (b.lengthSq() < 1e-4) b = h.assen[0].clone().setY(0); if (b.lengthSq() < 1e-4) b.set(1, 0, 0); b.normalize();
      // (de bovenrand van iets groots, zoals de bovenlat van een stoel, zit niet boven het midden: de hand aan de kant waar het voorwerp NIET uitsteekt,
      //  dan hangt het voorwerp aan de buitenkant van de arm en niet in het been)
      if (handvat.rand && c.clone().sub(mid).dot(V().crossVectors(OP, b)) < -0.03) b.negate();
      const z = V().crossVectors(OP, b).normalize(), y = OP.clone().negate();
      // de doorsnede van het hengsel ter plekke (2 cm aan weerskanten): dikte (z) en onderkant; de vingers haken onder de onderkant
      // (een hengsel van weinig punten, een dunne draadbeugel, heeft soms geen punt binnen die 2 cm: dan de punten die er langs het hengsel het dichtst bij liggen)
      let sn = P.filter((p) => Math.abs(p.clone().sub(c).dot(b)) < 0.02 && p.y > ytop - 0.1);
      const ijl = sn.length < 3; if (ijl) sn = P.filter((p) => p.y > ytop - 0.1).sort((p, q) => Math.abs(p.clone().sub(c).dot(b)) - Math.abs(q.clone().sub(c).dot(b))).slice(0, 8);
      const dz = sn.map((p) => p.clone().sub(c).dot(z));
      const zlo = Math.min(...dz), zhi = Math.max(...dz); r = Math.max(0.003, Math.min(0.02, (zhi - zlo) / 2 || r)); c.addScaledVector(z, (zlo + zhi) / 2);
      const onder = Math.min(...sn.filter((p) => Math.abs(p.clone().sub(c).dot(z)) < r + 0.003).map((p) => p.y)); if (isFinite(onder)) c.y = Math.min(c.y, onder + r);
      if (ijl) { // te weinig punten om de doorsnede uit de punten te halen: op het oppervlak zelf meten (van boven, van onder en van opzij)
        item.updateMatrixWorld(true); const bv = botsVorm(item), c0 = (apex.length ? apex : P).reduce((q, p) => q.add(p), V()).multiplyScalar(1 / Math.max(1, (apex.length ? apex : P).length));
        const dt = totOppervlak(item, bv, V(c0.x, ytop + 0.01, c0.z), V(0, -1, 0), 0.12);
        if (isFinite(dt)) { const yt = ytop + 0.01 - dt, db = totOppervlak(item, bv, V(c0.x, yt - 0.05, c0.z), V(0, 1, 0), 0.05), yb = isFinite(db) ? yt - 0.05 + db : yt - 0.006, ym = (yt + yb) / 2;
          const d1 = totOppervlak(item, bv, V(c0.x, ym, c0.z).addScaledVector(z, 0.03), z.clone().negate(), 0.03), d2 = totOppervlak(item, bv, V(c0.x, ym, c0.z).addScaledVector(z, -0.03), z, 0.03);
          const dik = isFinite(d1) && isFinite(d2) ? 0.06 - d1 - d2 : yt - yb; r = Math.max(0.003, Math.min(0.02, dik / 2));
          c.set(c0.x, yb + r, c0.z); if (isFinite(d1) && isFinite(d2)) c.addScaledVector(z, (d2 - d1) / 2); } }
      // de staaf ligt ± 6,5 cm langs de vingers (de middelste kootjes) en een vingerdikte voor de handpalm; c = midden van de staaf
      const hart = c.clone(), pos = hart.clone().addScaledVector(y, -0.072 * s).addScaledVector(z, -(r + 0.004 * s));   // de staaf voor het middelste gewricht
      greep("hengsel", "R", true, palmStelsel("R", z, b, pos), { as: b.toArray().map(rond), min: -0.02, max: 0.02 });
      return uit;
    }
    // staaf: de hand om het midden (of het deel het verst van het voorwerp af), handpalm van opzij/boven
    const a = h.assen[0].clone(), c = h.m.clone(); if (a.dot(V(1, 0.01, 0.02)) < 0) a.negate();
    const verticaal = Math.abs(a.y) > 0.7, zz = verticaal ? V(1, 0, 0) : V(0, -1, 0), i = verticaal ? OP.clone() : a;
    greep("handvat", "R", true, palmStelsel("R", zz, i, c.clone().addScaledVector(zz, -(r + SOORT["power-cylinder"].afst))), { as: a.toArray().map(rond), min: -Math.min(0.04, h.maat[0] * 0.3), max: Math.min(0.04, h.maat[0] * 0.3) });
    return uit;
  }
  if (k.rand) { // aan de bovenrand: de hand rechtop boven de rand, de vingers omlaag langs de ene kant, de duim langs de andere
    // (de hand aan de kant waar het voorwerp niet uitsteekt: dan hangt het aan de buitenkant van de arm, niet in het been)
    const r = k.rand, z = r.n.clone(); if (r.c.clone().sub(mid).dot(z) < -0.03) z.negate(); const i = V().crossVectors(OP.clone().negate(), z), pos = r.c.clone().addScaledVector(OP, 0.035).addScaledVector(z, -(r.dik / 2 + 0.012));
    greep("rand", "R", true, palmStelsel("R", z, i, pos)); return uit;
  }
  if (k.klem) { // van boven omklemd: de handpalm op de bovenkant, de vingers over de ene kant omlaag, de duim over de andere
    const r = k.klem; greep("klem", "R", true, palmStelsel("R", OP.clone().negate(), r.b, r.c.clone().addScaledVector(OP, 0.002))); return uit;
  }
  if (k.staaf) { // lang en dun: langs de hoofdas; één hand op een derde, de tweede op het andere eind
    const a = vorm.assen[0].clone(); if (a.y < -0.1 || (Math.abs(a.y) < 0.1 && a.x + a.z < 0)) a.negate();
    const r = vorm.maat[1] / 2, verticaal = Math.abs(a.y) > 0.7, z = verticaal ? V(1, 0, 0) : V(0, -1, 0), i = verticaal ? OP.clone() : a.clone();
    const p1 = verticaal ? V(vorm.m.x, box.min.y + maat.y * 0.38, vorm.m.z) : vorm.m.clone().addScaledVector(a, -vorm.maat[0] * 0.15);   // staand (een fles): laag om het lijf
    greep("greep", "R", true, palmStelsel("R", z, i, p1.clone().addScaledVector(z, -(r + 0.002))), { as: a.toArray().map(rond), min: -0.05, max: 0.05 });
    if (k.handen === 2) { const p2 = vorm.m.clone().addScaledVector(a, vorm.maat[0] * 0.3); greep("tweede", "L", false, palmStelsel("L", z, i, p2.clone().addScaledVector(z, -(r + 0.002))), { as: a.toArray().map(rond), min: -0.1, max: 0.1 }); }
    return uit;
  }
  switch (soort) {
    case "power-cylinder": { // staand: van rechts, de wijsvinger naar boven, op ± 45 % van de hoogte
      const r = Math.min(maat.x, maat.z) / 2, y = box.min.y + maat.y * 0.45, z = V(1, 0, 0);
      greep("greep", "R", true, palmStelsel("R", z, OP, V(mid.x - r - SOORT["power-cylinder"].afst, y, mid.z)), { as: [0, 1, 0], min: -maat.y * 0.2, max: maat.y * 0.25 }); break;
    }
    case "power-sphere": {
      if (k.schijf) { greep("greep", "R", true, palmStelsel("R", V(0, -1, 0), V(1, 0, 0), V(mid.x, box.max.y + 0.002, mid.z).addScaledVector(V(0, 0, 1), -0.02))); break; }   // van boven, de handpalm op het deksel
      const r = Math.max(maat.x, maat.z) / 2; greep("greep", "R", true, palmStelsel("R", V(1, 0, 0), OP, V(mid.x - r - 0.002, mid.y, mid.z))); break;
    }
    case "pinch": { // het voorwerp tussen de toppen: de handpalm 3 cm ervandaan, het voorwerp ter hoogte van de middelste kootjes
      const z = V(1, 0, 0); greep("greep", "R", true, palmStelsel("R", z, OP, mid.clone().addScaledVector(z, -(maat.x / 2 + 0.03)).addScaledVector(V(0, 0, 1), -0.065))); break;
    }
    case "lateral": { // plat (een tablet, een plank): de korte rand rechts in de hand, de vingers achterlangs (of eronder) naar het midden, de duim ervoor (erop).
      // De handpalm zelf zit naast de rand (3 cm erbuiten): de knokkels vlak binnen de rand, zodat de vingers óp het vlak liggen.
      // Staat het plat rechtop: de handpalm kijkt naar het personage (de vingers aan de achterkant); ligt het: de handpalm eronder.
      const n = vorm.assen[2].clone(), a = vorm.assen[0].clone(); if (a.x > 0) a.negate();
      const z = Math.abs(n.y) > 0.7 ? n.clone().multiplyScalar(Math.sign(n.y)) : n.clone().multiplyScalar(n.z > 0 ? -1 : 1), y = a.clone().negate();
      const pos = vorm.m.clone().addScaledVector(a, vorm.maat[0] / 2 + 0.03).addScaledVector(z, -(vorm.maat[2] / 2 + 0.008));
      greep("greep", "R", true, palmStelsel("R", z, V().crossVectors(y, z), pos)); break;
    }
    case "handgat": { // de handpalm plat tegen de wand boven het gat (normaal naar binnen), de vingers omlaag; de knokkels op de hoogte van het gat
      for (const kant of [-1, 1]) {
        const g = k.handgaten[kant], hand = kant < 0 ? "R" : "L", z = g.as.clone().negate(), y = V(0, -1, 0), x = V().crossVectors(y, z);
        const pos = g.as.clone().multiplyScalar(kant * g.wand).add(g.u.clone().multiplyScalar(g.uMid)); pos.y = (g.yLo + g.yHi) / 2 + 0.014 * s; pos.addScaledVector(z, -SOORT.handgat.afst);
        // de as van het voorwerp die bij deze kant hoort is langs de wand: as = as langs x of z; de andere coördinaat (u) = uMid
        uit.push({ id: hand === "R" ? "rechts" : "links", hand, primair: hand === "R", soort: "handgat", palm: { pos: pos.toArray().map(rond), quat: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)).toArray().map(rond) }, vingers: standaardVingers("handgat"),
          gat: { mid: g.as.clone().multiplyScalar(kant * g.wand).add(g.u.clone().multiplyScalar(g.uMid)).setY((g.yLo + g.yHi) / 2).toArray().map(rond), u: g.u.toArray(), b: rond(g.breed), h: rond(g.yHi - g.yLo) } });
      }
      break;
    }
    case "palm-support": greep("greep", "R", true, palmStelsel("R", OP, V(0, 0, 1), V(mid.x, box.min.y - 0.002, mid.z))); break;
    default: { // twee handen: aan de korte kanten (de lange as dwars voor het lichaam), handpalmen naar binnen, vingers naar voren
      // (een dier: aan de flanken, dus over de smalle kant). De hoogte: waar aan beide kanten iets is om de handpalm tegen te leggen
      // (± 60 % als dat kan; een tafel heeft daar alleen lucht tussen de poten, een zak is er smaller dan zijn omhullende doos).
      const langsX = (maat.x >= maat.z) !== !!k.flanken, half = (langsX ? maat.x : maat.z) / 2, as = langsX ? V(1, 0, 0) : V(0, 0, 1);
      item.updateMatrixWorld(true); const bv = botsVorm(item);
      const gat = (t, kant) => totOppervlak(item, bv, mid.clone().setY(box.min.y + maat.y * t).addScaledVector(as, kant * (half + 0.002)), as.clone().multiplyScalar(-kant), half);
      // Boven de handpalm zit de duimmuis en eronder de pinkmuis: steekt het voorwerp daar verder uit dan waar de handpalm ligt (een
      // tafelblad boven de rand eronder, de kraag van een bak), dan zit de hand erin. Zo'n hoogte valt af (telt 1 m zwaarder).
      const past = (t, kant, g0) => [0.05, -0.04].every((dy) => { const t2 = t + dy / maat.y; return t2 > 1 || t2 < 0 || gat(t2, kant) >= g0 - 0.008; });
      let best = null; for (const t of [0.6, 0.5, 0.7, 0.4, 0.8, 0.3, 0.9, 0.2, 0.96, 0.1, 0.985]) { const g = [gat(t, -1), gat(t, 1)], m = Math.max(...g) + (past(t, -1, g[0]) && past(t, 1, g[1]) ? 0 : 1); if (!best || m < best.m - 0.02) best = { t, g, m }; if (m <= 0.015) break; }
      const y = box.min.y + maat.y * best.t, vlak = best.t === 0.6 && Math.max(...[0.36, 0.45, 0.52, 0.68, 0.78].flatMap((t) => [gat(t, -1), gat(t, 1)])) <= 0.004;   // alleen langs een rechte wand mag de hand omhoog of omlaag schuiven
      const schuif = vlak ? { as: [0, 1, 0], min: -maat.y * 0.25, max: maat.y * 0.2 } : null, in_ = (g) => (isFinite(g) ? Math.max(0, g - 0.004) : 0);
      greep("rechts", "R", true, palmStelsel("R", as, OP, mid.clone().setY(y).addScaledVector(as, -half - 0.002 + in_(best.g[0]))), schuif);
      greep("links", "L", false, palmStelsel("L", as.clone().negate(), OP, mid.clone().setY(y).addScaledVector(as, half + 0.002 - in_(best.g[1]))), schuif);
    }
  }
  return uit;
}

/** Leg de handpalm van een bestaande greep g opnieuw precies op het oppervlak (de as van de greep blijft, de afstand klopt weer). */
export function legPalm(item, g, soort) {
  const S = SOORT[soort] ?? SOORT["power-cylinder"], q0 = new THREE.Quaternion().fromArray(g.palm.quat), p0 = V().fromArray(g.palm.pos);
  const z0 = V(0, 0, 1).applyQuaternion(q0);
  if (soort === "hook" || soort === "pinch" || soort === "handgat") return g;   // daar ligt de handpalm niet op het oppervlak
  // langs de normaal van de handpalm lopen tot het oppervlak (in mm-stapjes, met het echte oppervlak: de BVH, niet de hoekpunten)
  item.updateMatrixWorld(true); const vorm = botsVorm(item), sch = item.getWorldScale(V()).x; let t = null;
  for (let x = -0.008; x < 0.08; x += 0.001) { const w = p0.clone().addScaledVector(z0, x).applyMatrix4(item.matrixWorld), a = afstand(vorm, w); if (a.binnen || a.d < 0.001 * sch) { t = x; break; } }
  if (t === null) return g;
  const pos = p0.clone().addScaledVector(z0, t - S.afst);
  return { ...g, palm: { pos: pos.toArray().map(rond), quat: g.palm.quat } };
}

// ---------- de vingers dichtdoen ----------
/** Hoe snel elk kootje dichtgaat (in delen van zijn uitslag): MCP en PIP ongeveer even hard, DIP ≈ ⅔ van PIP (zoals een vinger vrij buigt). */
const W_STD = [1, 0.85, 0.83];
/** Zit dit bolletje in de eigen handpalm? (een vinger die om iets duns sluit, stopt op de huid van de handpalm) */
function inPalm(H, k, q, pw, hs) {
  const l = q.p.clone().sub(pw.p).applyQuaternion(pw.qi).multiplyScalar(1 / hs); if (l.y > 0.016 || Math.abs(l.x) > 0.046 || l.y < -0.075) return false;
  let z = 0, bd = Infinity; for (const p of H[k].palmPunten) { const d = (p.x - l.x) ** 2 + (p.y - l.y) ** 2; if (d < bd) { bd = d; z = p.z; } }
  return l.z < z + (q.r / hs) * 0.8;
}
/**
 * Een vinger krult dicht, alle kootjes tegelijk (zoals een echte vinger); raakt een kootje het voorwerp (of een andere vinger,
 * of de eigen handpalm), dan staan dat kootje en de kootjes ervóór stil en krullen alleen de kootjes erna verder (de vinger
 * "wikkelt" om het voorwerp). Het raakpunt wordt fijn gezocht (halveren), zodat de huid óp het oppervlak ligt: hooguit
 * 0,5 mm erin, en niet een stap ervoor blijven zweven.
 * Een bolletje dat in de beginstand al in het voorwerp steekt, telt pas mee als het een keer vrij is geweest.
 */
function sluit(H, k, vingers, f, vorm, limiet, anderen = null, W = W_STD, start = null) {
  const v = vingers[f], gg = start ? start.map((x) => Math.min(limiet, x)) : [0, 0, 0], STAP = 0.03, actief = [true, true, true]; v.g = gg;
  const hs = handSchaal(H, k), TOL = 0.0005 * hs, pw0 = palmWereld(H, k), pw = { p: pw0.p.clone(), qi: pw0.q.clone().invert() };
  const botst = (q) => { const a = afstand(vorm, q.p); if (a.binnen || a.d < q.r - TOL) return true;
    if (anderen && q.j >= 1 && anderen.some((o) => o.j >= 1 && o.p.distanceTo(q.p) < (o.r + q.r) * 0.8)) return true;
    return q.j >= (f === "duim" ? 2 : 1) && inPalm(H, k, q, pw, hs); };
  // Begint de gestrekte vinger al tegen iets aan (de molen onder een hengel, een rand), dan eerst de top krommen (de middelste en
  // laatste kootjes) tot hij vrij is: zo pakt een hand ook iets beet, met de vingers al wat gekromd.
  const verste = () => { let r = -1; for (const q of vingerPunten(H, k, f)) if (q.j > r && botst(q)) r = q.j; return r; };
  zetVingers(H, k, vingers, f);
  // (de minst gekromde vrije stand uit een rooster: middelste gewricht 0,1 … 1, het topje mee of half mee, het eerste gewricht recht of iets gebogen)
  if (!start && verste() >= 1) { const bew = gg.slice(); let ok = false;
    zoek: for (let g1 = 0.1; g1 <= Math.min(1, limiet) + 1e-6; g1 += 0.075) for (const g0 of [0, 0.15, 0.3]) for (const d of [0.35, 0.75]) { gg[0] = Math.min(limiet, g0); gg[1] = g1; gg[2] = Math.min(limiet, g1 * d); zetVingers(H, k, vingers, f); if (verste() < 1) { ok = true; break zoek; } }
    if (!ok) { gg.splice(0, 3, ...bew); zetVingers(H, k, vingers, f); } }
  const vrij = vingerPunten(H, k, f).map((q) => !botst(q));
  /** Het verste kootje dat nu botst (-1 = geen). leer = bolletjes die vrij zijn onthouden. */
  const raak = (leer) => { let r = -1; vingerPunten(H, k, f).forEach((q, i) => { const b = botst(q); if (!b) { if (leer) vrij[i] = true; } else if (vrij[i] && q.j > r) r = q.j; }); return r; };
  for (let keer = 0; keer < 140 && actief.some(Boolean); keer++) {
    const voor = gg.slice(), stap = (s) => { for (let j = 0; j < 3; j++) if (actief[j]) gg[j] = Math.min(limiet, voor[j] + s * W[j]); zetVingers(H, k, vingers, f); };
    stap(STAP); let r = raak(false);
    if (r < 0) { raak(true); for (let j = 0; j < 3; j++) if (gg[j] >= limiet - 1e-6) actief[j] = false; continue; }
    // raakt een verder kootje iets terwijl het eerste nog vrij is: eerst proberen die kootjes verder te krommen (de top krult
    // dan langs het obstakel naar binnen), en pas als dat niet helpt daar stoppen
    if (r >= 1 && actief[0]) { let los = false; for (let e = 1; e <= 8 && !los; e++) { gg[0] = voor[0]; for (let j = 1; j < 3; j++) gg[j] = Math.min(limiet, voor[j] + STAP * (W[j] + e)); zetVingers(H, k, vingers, f); los = raak(false) < 0; }
      if (los) { raak(true); continue; } }
    let lo = 0, hi = STAP; for (let i = 0; i < 6; i++) { const mid = (lo + hi) / 2; stap(mid); const rr = raak(false); if (rr < 0) lo = mid; else { hi = mid; r = rr; } }
    stap(lo); raak(true);
    for (let j = 0; j <= r; j++) actief[j] = false;
  }
  zetVingers(H, k, vingers, f);
}
/** Contacten van een vinger: de bolletjes die het voorwerp (bijna) raken, met de normaal. */
function contacten(H, k, f, vorm, ruim = 0.0025) {
  const uit = [], hs = handSchaal(H, k); for (const q of vingerPunten(H, k, f)) { const a = afstand(vorm, q.p, true); if (a.binnen || a.d < q.r + ruim * hs) uit.push({ ...q, n: a.n }); } return uit;
}
/**
 * Doe de vingers van greep g dicht tegen het voorwerp (het voorwerp moet al in de hand staan: palm op palm).
 * modus "vast" blijft zoals hij is, "beperkt" gaat niet verder dan zijn huidige kromming, "vrij" tot een vuist.
 * Daarna zoekt de duim (als hij niet vast staat): voor elke stand van tegenoverstellen en spreiden dichtdoen, en de stand
 * kiezen waarin hij het voorwerp raakt en de krachten (handpalm + vingers + duim, elk loodrecht op het oppervlak) elkaar het
 * best opheffen. Raakt hij in geen enkele stand, dan de stand die het dichtst bij het voorwerp komt (en dat staat in `meld`).
 */
export function sluitVingers(H, g, vorm, soort, meld = null) {
  const S = SOORT[soort] ?? SOORT["power-cylinder"], k = g.hand, vingers = structuredClone(g.vingers ?? standaardVingers(soort));
  for (const f of VINGERS) vingers[f] ??= f === "duim" ? { krom: 0.5, spreid: 0.3, tegen: 0.8, modus: "vrij" } : { krom: 0.5, modus: "vrij" };
  // eerst de duim uit de weg (gestrekt, langs de hand), dan de vier vingers
  const d0 = { ...vingers.duim }; if (vingers.duim.modus !== "vast") { vingers.duim = { ...vingers.duim, tegen: 0, spreid: 0.3, g: [0, 0, 0], krom: 0 }; zetVingers(H, k, vingers, "duim"); }
  // De vingers één voor één (wijs → pink); een vinger gaat niet door een vinger die al ligt. g.zoekSpreid: staat er iets tussen
  // de vingers (het voetje van een molen), dan per vinger de spreidstand zoeken waarin hij het verst om het voorwerp sluit.
  const liggen = [];
  for (const f of VINGERS.slice(1)) {
    const v = vingers[f]; if (v.modus === "vast") { zetVingers(H, k, vingers, f); liggen.push(...vingerPunten(H, k, f)); continue; }
    if (S.vspreid !== undefined && v.modus === "vrij" && v.spreid === undefined) v.spreid = S.vspreid;
    const lim = Math.min(S.max ?? 1, v.modus === "beperkt" ? (v.krom ?? 1) : 1), sp0 = v.spreid ?? 0;
    const hs = handSchaal(H, k), doe = (sp, lim_ = lim) => { v.spreid = sp; sluit(H, k, vingers, f, vorm, lim_, liggen, S.W, v.buiten ? null : S.start);
      // een stand waarin de vinger aan het eind in het voorwerp steekt (hij begon erin en kwam er niet uit) is geen goede stand
      const erin = Math.max(...vingerPunten(H, k, f).map((q) => diep(vorm, q))) > ERIN * hs;
      return { sp, g: v.g.slice(), c: v.g[0] + v.g[1] + v.g[2] - 0.25 * Math.abs(sp - sp0) - (erin ? 10 : 0) }; };   // buiten: past niet in het handgat
    let best = doe(sp0);
    // Bij de vlakke hand (twee handen) krommen de vingers maar een beetje. Loopt het voorwerp daar rond weg (een rugzak, een boei) en
    // raakt de vinger zo niets, dan krult hij verder tot hij het wel raakt; raakt hij ook dan niets, dan blijft hij in de vlakke stand.
    if (S.maxRond && lim < S.maxRond && v.modus === "vrij" && !contacten(H, k, f, vorm).length) { const r = doe(sp0, S.maxRond); if (contacten(H, k, f, vorm).length) best = r; else best = doe(sp0); }
    if (g.zoekSpreid && v.modus === "vrij") for (const sp of [-0.6, -0.3, 0, 0.3, 0.6, 1]) { if (Math.abs(sp - sp0) < 0.05) continue; const r = doe(sp); if (r.c > best.c + 0.02) best = r; }
    v.spreid = rond(best.sp); v.g = best.g.map(rond); v.krom = rond((v.g[0] + v.g[1] + v.g[2]) / 3); zetVingers(H, k, vingers, f); liggen.push(...vingerPunten(H, k, f));
  }
  // de duim
  const dv = vingers.duim;
  if (d0.modus === "vast") { vingers.duim = d0; zetVingers(H, k, vingers, "duim"); return vingers; }
  if (S.duimVast) { // de duim ligt los in een vaste stand: hij gaat uit de gestrekte stand dicht tot die stand of tot hij het voorwerp raakt
    // (niet erdoorheen: een zak of een ronde wand ligt soms dichterbij dan de vaste stand aanneemt). Steekt hij dan nog in het
    // voorwerp (hij begon erin), dan een stand verder open; de stand die het minst diep steekt wint.
    const hs = handSchaal(H, k), and = VINGERS.slice(1).flatMap((f) => vingerPunten(H, k, f));
    const zet = (st) => { vingers.duim = { ...d0, ...st, modus: d0.modus }; delete vingers.duim.g; sluit(H, k, vingers, "duim", vorm, st.krom, and);
      const dv2 = vingers.duim; dv2.g = dv2.g.map(rond); dv2.krom = rond((dv2.g[0] + dv2.g[1] + dv2.g[2]) / 3); zetVingers(H, k, vingers, "duim");
      return { d: Math.max(...vingerPunten(H, k, "duim").map((q) => diep(vorm, q))), duim: structuredClone(dv2) }; };
    let best = zet(S.duimVast);
    if (best.d > ERIN * hs) for (const st of [{ krom: 0.1, tegen: 0, spreid: 1 }, { krom: 0.1, tegen: 0, spreid: 0.6 }, { krom: 0.1, tegen: 0, spreid: 0.2 }, { krom: 0.1, tegen: 0, spreid: -0.2 }, { krom: 0.3, tegen: 0.4, spreid: 1 }]) { const r = zet(st); if (r.d < best.d - 1e-4) best = r; if (r.d <= ERIN * hs) break; }
    vingers.duim = best.duim; zetVingers(H, k, vingers, "duim"); return vingers; }
  const anderen = VINGERS.slice(1).flatMap((f) => vingerPunten(H, k, f));
  const vc = VINGERS.slice(1).flatMap((f) => contacten(H, k, f, vorm));
  const pw = palmWereld(H, k), pz = V(0, 0, 1).applyQuaternion(pw.q), palmRaakt = palmStand(H, k, vorm).gat < 0.004 * handSchaal(H, k);
  // de krachten zonder de duim: handpalm duwt langs +z, elke vinger loodrecht op het oppervlak (naar binnen)
  const F0 = V(); if (palmRaakt) F0.add(pz); for (const c of vc) F0.addScaledVector(c.n, -1 / Math.max(1, vc.filter((x) => x.f === c.f).length));
  let best = null; const limiet = d0.modus === "beperkt" ? (d0.krom ?? 1) : 1;
  for (const tegen of [0.2, 0.35, 0.5, 0.65, 0.8, 0.95]) for (const spreid of [-0.2, 0.1, 0.4, 0.7, 1]) {
    vingers.duim = { ...dv, tegen, spreid };
    sluit(H, k, vingers, "duim", vorm, limiet, anderen);
    const c = contacten(H, k, "duim", vorm), top = c.filter((q) => q.j >= 1);
    let kost;
    if (!top.length) { // raakt niet met de top: hoe ver blijft de top weg?
      const tp = vingerPunten(H, k, "duim").at(-1); kost = 10 + afstand(vorm, tp.p).d * 100;
    } else {
      const F = F0.clone(); for (const q of top) F.addScaledVector(q.n, -1 / top.length);
      const n = (palmRaakt ? 1 : 0) + new Set(vc.map((x) => x.f)).size + 1;
      kost = F.length() / n + 0.15 * Math.abs(tegen - 0.6) + 0.05 * Math.abs(spreid - 0.3) + (c.some((q) => q.j === 0) && !top.some((q) => q.j === 2) ? 0.1 : 0);
    }
    // een duim die (al bij de start) in het voorwerp steekt, telt niet als raken: zo'n stand liever niet (zelfde maat als de rode controle)
    if (vingerPunten(H, k, "duim").some((q) => diep(vorm, q) > ERIN * handSchaal(H, k))) kost += 5;
    if (!best || kost < best.kost) best = { kost, tegen, spreid, g: vingers.duim.g.slice() };
  }
  vingers.duim = { ...dv, tegen: best.tegen, spreid: best.spreid, g: best.g.map(rond), krom: rond((best.g[0] + best.g[1] + best.g[2]) / 3) };
  zetVingers(H, k, vingers, "duim");
  if (meld && best.kost >= 10) meld(`duim (${k}) raakt het voorwerp niet (${((best.kost - 10)).toFixed(1)} cm ervandaan)`);
  return vingers;
}
/** Zo diep (m, bij de referentiehand) mag de huid van een vinger in het voorwerp voor het als "erin" telt (huid geeft mee). */
const ERIN = 0.0025;
/** Zet het voorwerp (tijdelijk) zo dat de handpalm van greep g in de hand ligt. */
export function zetInHand(H, item, g) {
  const { p, q } = palmWereld(H, g.hand), qi = q.clone().multiply(new THREE.Quaternion().fromArray(g.palm.quat).invert());
  const pi = p.clone().sub(V().fromArray(g.palm.pos).multiplyScalar(item.getWorldScale(V()).x).applyQuaternion(qi));
  const m = new THREE.Matrix4().compose(pi, qi, item.getWorldScale(V()));
  if (item.parent) { item.parent.updateWorldMatrix(true, false); m.premultiply(new THREE.Matrix4().copy(item.parent.matrixWorld).invert()); }
  m.decompose(item.position, item.quaternion, V()); item.updateMatrixWorld(true);
}
/** Doe iets met het voorwerp tijdelijk in de hand; daarna staat alles (voorwerp en vingers) weer zoals het was. */
export function tijdelijk(H, item, doe) {
  const p = item.position.clone(), q = item.quaternion.clone();
  const kq = []; for (const k of ["R", "L"]) if (H[k]) for (const f of VINGERS) for (const b of H[k].vingers[f].b) kq.push([b, b.quaternion.clone()]);
  const hq = ["R", "L"].filter((k) => H[k]).map((k) => [H[k].hb, H[k].hb.quaternion.clone()]);
  try { return doe(); } finally { item.position.copy(p); item.quaternion.copy(q); item.updateMatrixWorld(true); for (const [b, x] of [...kq, ...hq]) b.quaternion.copy(x); H.mens.object.updateMatrixWorld(true); }
}
/** Auto-greep voor één greep: palm op het oppervlak, voorwerp in de hand, vingers en duim dicht. Geeft de nieuwe greep. */
export function autoGreep(H, item, g, soort, meld) {
  const vorm = botsVorm(item);
  if (soort === "handgat" && g.gat) return zoekGatStand(H, item, { ...g, soort }, vorm);
  const n = tijdelijk(H, item, () => { const n = ontlast(H, item, legPalm(item, g, soort), vorm, soort); zetInHand(H, item, n); n.vingers = sluitVingers(H, n, vorm, soort); return n; });
  // steekt er iets in het voorwerp, of raakt de duim niet: de handpalm een paar mm–cm verschuiven tot het wel klopt
  return verfijn(H, item, n, soort, vorm, meld);
}
/**
 * De handpalm is hol: de kussentjes (duimmuis, pinkmuis, de hiel) liggen hoger dan het midden. Ligt het midden op een vlak of
 * bol oppervlak, dan steken de kussentjes erin: de handpalm langs zijn normaal terug tot ze hooguit 3 mm indrukken (zoals vlees meegeeft).
 */
export function ontlast(H, item, g, vorm = botsVorm(item), soort = g.soort) {
  if (soort === "hook" || soort === "pinch" || soort === "handgat") return g;
  const z = V(0, 0, 1).applyQuaternion(new THREE.Quaternion().fromArray(g.palm.quat)), hs = handSchaal(H, g.hand); let n = g;
  for (let i = 0; i < 14; i++) {
    const e = tijdelijk(H, item, () => { zetInHand(H, item, n); return palmStand(H, n.hand, vorm).erin; });
    if (e <= 0.003 * hs) break;
    n = { ...n, palm: { pos: V().fromArray(n.palm.pos).addScaledVector(z, -Math.max(0.001, e - 0.003 * hs) / item.getWorldScale(V()).x).toArray().map(rond), quat: n.palm.quat } };
  }
  return n;
}
/** Ligt deze greep goed? kost = vingerpunten in het voorwerp (zwaar), duim raakt niet, weinig vingers die raken. */
function beoordeel(H, k, vorm, soort, vasteDuim = false) {
  // (bij een greep waarin de duim los hoort te zijn, zoals een haak of handpalm eronder, telt de duim niet)
  const t = telGreep(H, k, vorm), duim = SOORT[soort]?.duimVast || vasteDuim ? true : contacten(H, k, "duim", vorm).some((q) => q.j >= 1);
  return { kost: t.erin * 10 + (duim ? 0 : 6) - t.haak, t, duim };
}
/**
 * Verfijnen: als de greep vingers in het voorwerp heeft of de duim niets raakt, de handpalm in kleine stappen langs zijn eigen
 * assen verschuiven (± 2 cm; bij een kleine dop of hals scheelt dat alles) en de vingers opnieuw dichtdoen; de beste stand wint
 * (geen punten erin, de duim raakt, zoveel mogelijk vingers raken, zo weinig mogelijk verschoven).
 */
const PALM_AAN = ["palm-support", "twee-handen"];   // de vlakke hand; de grepen om iets heen (cilinder, bol) blijven zoals ze waren
export function verfijn(H, item, g, soort, vorm = botsVorm(item), meld = null) {
  const q = new THREE.Quaternion().fromArray(g.palm.quat), as = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)].map((a) => a.applyQuaternion(q)), p0 = V().fromArray(g.palm.pos);
  const proef = (d) => { const n = { ...g, palm: { pos: d ? p0.clone().addScaledVector(as[0], d[0]).addScaledVector(as[1], d[1]).addScaledVector(as[2], d[2]).toArray().map(rond) : g.palm.pos, quat: g.palm.quat }, vingers: structuredClone(g.vingers) };
    return tijdelijk(H, item, () => { zetInHand(H, item, n); if (d) n.vingers = sluitVingers(H, n, vorm, soort); const b = beoordeel(H, n.hand, vorm, soort, g.vingers?.duim?.modus === "vast");
      // (bij een greep waar de handpalm aanligt mag het verschuiven hem niet laten zweven: meer dan 6 mm lucht telt als fout, net als in de toets)
      const zweeft = PALM_AAN.includes(soort) && palmStand(H, n.hand, vorm).gat > 0.006 * handSchaal(H, n.hand);
      return { n, ...b, zweeft, kost: b.kost + (zweeft ? 4 : 0) + (d ? Math.hypot(...d) * 40 : 0) }; }); };
  let best = proef(null);
  if (best.t.erin || !best.duim) {
    // van dichtbij naar verder weg; de eerste stand waar alles klopt wint (verder weg kan alleen nog slechter zijn: elke mm kost)
    const st = [-0.016, -0.008, 0, 0.008, 0.016], alle = []; for (const x of st) for (const y of st) for (const z of PALM_AAN.includes(soort) ? [-0.006, -0.003, 0, 0.003, 0.006] : [-0.006, 0, 0.006]) if (x || y || z) alle.push([x, y, z]);
    alle.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
    for (const d of alle) { if (Math.hypot(...d) * 40 >= best.kost) break; const r = proef(d); if (r.kost < best.kost) best = r; if (!r.t.erin && r.duim && !r.zweeft) break; }
  }
  if (meld) { if (!best.duim) meld(`duim (${g.hand}) raakt het voorwerp niet`); if (best.t.erin) meld(`${best.t.erin} vingerpunt(en) in het voorwerp: ${best.t.waar}`); }
  return best.n;
}
/** Hoeveel vingerpunten steken in het voorwerp (zoals de rode controle van de greepbank), en hoeveel vingers haken (kootje 2/3 raakt)? */
function telGreep(H, k, vorm) {
  let erin = 0, haak = 0; const waar = [], hs = handSchaal(H, k);
  for (const f of VINGERS) { let raak = false; for (const q of vingerPunten(H, k, f)) { const d = diep(vorm, q); if (d > ERIN * hs) { erin++; waar.push(f + q.j); } else if (f !== "duim" && q.j >= 1 && d > -0.0025 * hs) raak = true; } if (raak) haak++; }
  return { erin, haak, waar: waar.join(" ") };
}
/**
 * Handgat (een krat): de vingers haken van buiten door het gat achter de rand erboven, zoals je een krat aan hangende armen
 * draagt. De hand staat rechtop tegen de buitenkant (vingers omlaag, de handpalm naar het krat). Twee manieren, allebei
 * uitgerekend uit de maten van het gat en van de hand (de hand wordt in de haakstand opgemeten: waar zitten de gewrichten,
 * hoe dik zijn de vingers), en de beste wint:
 *  B. een SMALLE rand (een stang van 1–3 cm, het gat vlak onder de bovenkant): de knokkels op de hoogte van het gat, de
 *     handpalm tegen de rand, de eerste kootjes door het gat naar binnen, de volgende kootjes achter de rand omhoog gekruld;
 *  A. een HOGE rand: de handpalm en de eerste kootjes tegen de buitenwand, het middelste gewricht buigt ± 90° vlak onder de
 *     bovenrand van het gat, het middelste kootje steekt door het gat en het topje krult omhoog.
 * Per vinger wordt de haak gezocht die nergens in steekt (de wand, de rand, een flesje vlak achter het gat), door het gat gaat
 * en het voorwerp raakt. Vingers die niet naast elkaar in het gat passen (smal gat: drie of twee vingers) blijven buiten tegen
 * de wand; de duim ook. Rond de uitgerekende plek een klein rooster (lager, verder van de wand) voor ribbels en dikke randen.
 * g.gat = { mid (midden van het gat op de buitenwand), u (langs de wand), b (breedte), h (hoogte) } in de assen van het voorwerp.
 */
function zoekHandgatStand(H, item, g, vorm) {
  const k = g.hand, h = H[k], q = new THREE.Quaternion().fromArray(g.palm.quat), op = V(0, -1, 0).applyQuaternion(q), Z = V(0, 0, 1).applyQuaternion(q), buiten = Z.clone().negate();
  const gat = g.gat, mid = V().fromArray(gat.mid), u = V().fromArray(gat.u), s = item.getWorldScale(V()).x, hs = handSchaal(H, k), F4 = VINGERS.slice(1), rand = mid.dot(op) + gat.h / 2;
  const SOORTEN_HAAK = { B: { g: [0.97, 0.3, 0.2], bot: 0, mcp: [0.97, 0.9, 1, 0.82, 0.74], pip: [1, 0.85, 0.7, 0.55, 0.4, 0.25] }, A: { g: [0, 0.93, 0.2], bot: 1, mcp: [0, 0.08, 0.16, 0.24], pip: [0.93, 0.85, 1, 0.77, 0.69] } };
  let best = null;
  // kantel: de hand hangt niet altijd plat tegen de wand. Past het zo niet (de duimmuis of een vinger die buiten blijft zit in de
  // wand), dan de pols een stukje van de wand af (de hand kantelt om de lijn van de knokkels, de vingers wijzen dan schuin naar
  // binnen): zo hangt een hand ook echt aan een handgat als de arm iets naar voren staat. Plat tegen de wand gaat voor.
  zoek: for (const kantel of [0, 0.14, 0.28]) { const gk = kantel ? { ...g, palm: { pos: g.palm.pos, quat: new THREE.Quaternion().setFromAxisAngle(V().crossVectors(op, buiten).normalize(), kantel).multiply(q).toArray().map(rond) } } : g;
  for (const [soortHaak, T] of Object.entries(SOORTEN_HAAK)) {
    const leeg = () => Object.fromEntries(VINGERS.map((f) => [f, f === "duim" ? { krom: 0, tegen: 0, spreid: 0.35, modus: "vrij" } : { g: T.g.slice(), krom: 0.4, spreid: 0, modus: "vrij" }]));
    // 1. de hand in deze haakstand opmeten (in de assen van het voorwerp): het gewricht dat ter hoogte van het gat buigt, en de
    //    dikte van het kootje dat door het gat steekt
    const M = tijdelijk(H, item, () => { zetInHand(H, item, gk); zetVingers(H, k, leeg()); H.mens.object.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(item.matrixWorld).invert(), uit = {};
      for (const f of F4) { const p = h.vingers[f].b[T.bot].getWorldPosition(V()).applyMatrix4(inv), r = Math.max(...vingerPunten(H, k, f).filter((x) => x.j === T.bot).map((x) => x.r)) / s; uit[f] = { p, r, o: p.clone().sub(mid).dot(u) }; }
      return uit; });
    // 2. welke vingers passen naast elkaar in het gat?
    const past = (l) => Math.max(...l.map((f) => M[f].o + M[f].r)) - Math.min(...l.map((f) => M[f].o - M[f].r)) <= gat.b + 0.004 / s;   // (vingers naast elkaar drukken een paar mm in)
    const S = [F4, ["wijs", "middel", "ring"], ["middel", "ring", "pink"], ["wijs", "middel"], ["middel", "ring"]].find(past); if (!S) continue;
    // 3. de plek: die vingers in het midden van het gat, het hoogste gewricht net onder de rand, de vinger (A) of de knokkel (B) tegen de wand
    const gem = (fn) => S.reduce((a, f) => a + fn(M[f]), 0) / S.length;
    const p0 = V().fromArray(g.palm.pos).addScaledVector(u, -gem((x) => x.o)).addScaledVector(op, rand - gem((x) => x.r) - 0.0005 / s - Math.max(...S.map((f) => M[f].p.dot(op))))
      .addScaledVector(buiten, gem((x) => x.r) + 0.0005 / s - gem((x) => x.p.clone().sub(mid).dot(buiten)));
    // (B: de knokkels mogen tot ± 2,5 cm van de wand af staan: dan steekt het eerste kootje minder ver naar binnen, als er vlak
    //  achter het gat een flesje staat)
    for (const dOp of [0, -0.004, -0.008, 0.004]) for (const dUit of soortHaak === "B" ? [0, 0.006, 0.012, 0.018, 0.024] : [0, 0.004, 0.008]) {
      const n = { ...g, palm: { pos: p0.clone().addScaledVector(op, dOp / s).addScaledVector(buiten, dUit / s).toArray().map(rond), quat: gk.palm.quat }, vingers: leeg() };
      tijdelijk(H, item, () => {
        zetInHand(H, item, n); zetVingers(H, k, n.vingers); H.mens.object.updateMatrixWorld(true);
        const inv = new THREE.Matrix4().copy(item.matrixWorld).invert(), vrij = (f) => vingerPunten(H, k, f).every((x) => diep(vorm, x) <= 0.001 * hs); let punten = 0;
        for (const f of F4) { const v = n.vingers[f];
          if (!S.includes(f)) { v.buiten = true; v.g = [0, 0, 0]; sluit(H, k, n.vingers, f, vorm, 0.5); v.g = v.g.map(rond); v.krom = rond((v.g[0] + v.g[1] + v.g[2]) / 3); continue; }
          let bv = null;
          for (const mcp of T.mcp) for (const pip of T.pip) { v.g = [mcp, pip, 0.2]; zetVingers(H, k, n.vingers, f); if (!vrij(f)) continue;
            let dip = 0.2; for (let d = 0.3; d <= 1.0001; d += 0.1) { v.g[2] = d; zetVingers(H, k, n.vingers, f); if (!vrij(f)) break; dip = d; }
            v.g[2] = dip; zetVingers(H, k, n.vingers, f); const P = vingerPunten(H, k, f), door = P.at(-1).p.clone().applyMatrix4(inv).sub(mid).dot(Z) > 0.004 / s, raak = Math.min(...P.map((x) => -diep(vorm, x))) < 0.002 * hs;
            const krul = mcp * 1.45 + pip * 1.7 + dip * 1.15, sc = (door ? 10 : 0) + (raak ? 4 : 0) + Math.min(krul, 3.2) - Math.abs(mcp - T.mcp[0]) * 4; if (!bv || sc > bv.sc) bv = { sc, g: v.g.slice(), door, raak, krul }; if (door && raak && krul > 2.6) break; }
          if (bv) { v.g = bv.g.map(rond); punten += (bv.door ? 5 : 0) + (bv.raak ? 3 : 0) + (bv.krul > 1.9 ? 2 : 0); }
          // geen haak die vrij is (er staat een flesje pal achter het gat): deze vinger blijft buiten tegen de wand liggen, de andere haken
          else { v.buiten = true; v.g = [0, 0, 0]; zetVingers(H, k, n.vingers, f); sluit(H, k, n.vingers, f, vorm, 0.5); punten -= 3; }
          v.krom = rond((v.g[0] + v.g[1] + v.g[2]) / 3); zetVingers(H, k, n.vingers, f); }
        // de duim blijft buiten: de eerste stand (langs de wand, of op de rand) waarin hij nergens in steekt
        // (zit hij in elke stand ergens in, dan de stand waarin hij er het minst in zit)
        { let bd = null; const DUIM = [{ krom: 0.1, tegen: 0, spreid: 0.35 }]; for (const tegen of [0, 0.25, 0.5]) for (const spreid of [0.8, 0.35, 1, -0.2]) for (const krom of [0, 0.2, 0.4]) DUIM.push({ krom, tegen, spreid });
          for (const d of DUIM) {
            n.vingers.duim = { ...n.vingers.duim, ...d }; delete n.vingers.duim.g; zetVingers(H, k, n.vingers, "duim");
            const e = Math.max(...vingerPunten(H, k, "duim").map((x) => diep(vorm, x))); if (!bd || e < bd.e) bd = { e, d }; if (e <= 0.001 * hs) break; }
          n.vingers.duim = { ...n.vingers.duim, ...bd.d }; zetVingers(H, k, n.vingers, "duim"); n._duim = bd.e; }
        const t = telGreep(H, k, vorm), ps = palmStand(H, k, vorm);
        // (de handpalm hoort tegen de wand of de rand te liggen: verder dan 2 cm ervandaan kost)
        n._kost = -punten * (4 / S.length) - S.length + t.erin * 10 + Math.max(0, ps.erin / hs - 0.004) * 2000 + Math.max(0, ps.gat / hs - 0.02) * 400 + Math.max(0, n._duim / hs - 0.0015) * 8000 + Math.abs(dOp) * 150 + Math.abs(dUit) * 60 + kantel * 40;   // (de duimmuis mag niet in de wand: dan de hand iets van de wand af)
        n._goed = punten >= 10 * S.length && !t.erin && ps.gat / hs <= 0.02;
        globalThis.__gatlog?.push([kantel, soortHaak, S.join("+"), dOp, dUit, punten, t.erin, t.waar, +ps.gat.toFixed(4), +n._duim.toFixed(4), +n._kost.toFixed(1), n._goed, F4.map((f) => n.vingers[f].g.join("/") + (n.vingers[f].buiten ? "B" : "")).join(" ")].join(" | "));   // (alleen voor onderzoek: zet globalThis.__gatlog = [])
      });
      // (een stand waarin alles klopt wint altijd van een stand die alleen goedkoper is)
      if (n._goed) { best = n; break zoek; }
      if (!best || n._kost < best._kost) best = n;
    }
  } }
  if (!best) return g;
  const { _kost, _goed, _duim, ...uit } = best; return uit;
}
/**
 * Draaggat (een platte strook met een gat eronder, bv. de kartonnen draagmand van een sixpack; zie zoekDraaggat): de beste stand
 * van de handpalm zoeken. Anders dan bij het handgat van een krat (daar hangt het krat aan gestrekte armen aan de haak van de
 * vingers en ligt de hand hoog tegen de wand) is de strook maar een paar cm hoog: de handpalm ligt tegen de strook, de eerste
 * kootjes gaan haaks door het gat en de rest van de vingers krult achter de strook omhoog. De strook ligt zo in de gekromde
 * vingers. Gezocht: hoe hoog (de vingers midden door het gat, niet over de onderrand), hoe ver opzij en hoe ver van de strook.
 * Een vinger die niet meer in het gat past (een brede hand, een smal gat) blijft ervoor en krult tegen het vlak.
 */
function zoekDraaggatStand(H, item, g, vorm, bij = false) {
  const gat = g.gat, mid = V().fromArray(gat.mid), u = V().fromArray(gat.u), k = g.hand, hs = handSchaal(H, k), F4 = VINGERS.slice(1), s = item.getWorldScale(V()).x;
  // de rechte stand: de handpalm recht naar het vlak (N = het vlak in), de vingers omlaag
  const Zg = V(0, 0, 1).applyQuaternion(new THREE.Quaternion().fromArray(g.palm.quat)).setY(0), N = V().crossVectors(V(0, 1, 0), u).normalize(); if (N.dot(Zg) < 0) N.negate();
  const Y = V(0, -1, 0), q0 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(Y, N), Y, N)), OP = V(0, 1, 0);
  const gier0 = Math.atan2(V().crossVectors(N, Zg).dot(OP), N.dot(Zg));   // hoe ver de greep die binnenkomt om de staande as gedraaid is
  let best = null;
  // Past een vinger niet door het gat, dan moet hij vóór het vlak krommen: daar is alleen plek als de hand iets om de staande as
  // draait (de kant van die vinger van het vlak af). Daarom ook gedraaide standen (gier), tot ± 26°.
  for (const gier of bij ? [gier0, gier0 + 0.3, gier0 - 0.3] : [0, 0.3, -0.3, 0.45, -0.45]) {
    const q = new THREE.Quaternion().setFromAxisAngle(OP, gier).multiply(q0), quat = q.toArray().map(rond), Z = V(0, 0, 1).applyQuaternion(q);
    // de handpalm 14 mm boven het midden van het gat, vlak voor het vlak (zoals legGrepen hem legt)
    const p0 = mid.clone().addScaledVector(OP, 0.014).addScaledVector(Z, -(SOORT.handgat.afst + 0.0005));
    // De hand in de haakstand opmeten (knokkels haaks, de vingers tegen elkaar): per vinger waar hij langs het gat ligt (o), hoe
    // dik hij is (r) en hoe hoog hij door het vlak gaat (y). De grootste rij buren die naast elkaar past, gaat door het gat.
    const M = tijdelijk(H, item, () => { zetInHand(H, item, { ...g, palm: { pos: p0.toArray(), quat } });
      zetVingers(H, k, Object.fromEntries(F4.map((f) => [f, { g: [0.97, 0, 0], spreid: SOORT.handgat.vspreid }]))); H.mens.object.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(item.matrixWorld).invert(), uit = {};
      for (const f of F4) { const P = vingerPunten(H, k, f).filter((x) => x.j === 0).map((x) => ({ l: x.p.clone().applyMatrix4(inv).sub(mid), r: x.r / s }));
        uit[f] = { o: P.reduce((a, x) => a + x.l.dot(u), 0) / P.length, r: Math.max(...P.map((x) => x.r)), y: P.reduce((a, x) => a + x.l.y, 0) / P.length }; }
      return uit; });
    const lo = (l) => Math.min(...l.map((f) => M[f].o - M[f].r)), hi = (l) => Math.max(...l.map((f) => M[f].o + M[f].r));
    const IN = [F4, ["wijs", "middel", "ring"], ["middel", "ring", "pink"], ["wijs", "middel"], ["middel", "ring"]].find((l) => hi(l) - lo(l) <= gat.b + 0.004) ?? ["middel"];   // 4 mm: vingers geven mee (2 mm per kant)
    if (IN.length === 4 && gier && !bij) continue;                                 // alles past: dan gewoon recht
    const du0 = -(hi(IN) + lo(IN)) / 2, dy0 = -IN.reduce((a, f) => a + M[f].y, 0) / IN.length;   // de vingers midden in het gat, opzij en in de hoogte
    for (const dy of [dy0, dy0 + 0.003, dy0 - 0.003]) for (const dz of IN.length < 4 ? [0, 0.006, 0.012, 0.018, 0.024] : [0, 0.004, 0.008, 0.012]) {
      const n = { ...g, palm: { pos: p0.clone().addScaledVector(OP, dy).addScaledVector(Z, -dz).addScaledVector(u, du0).toArray().map(rond), quat }, vingers: standaardVingers("handgat") };
      tijdelijk(H, item, () => {
        zetInHand(H, item, n); const inv = new THREE.Matrix4().copy(item.matrixWorld).invert();
        for (const f of F4) { if (IN.includes(f)) delete n.vingers[f].buiten; else n.vingers[f].buiten = true; }
        n.vingers = sluitVingers(H, n, vorm, "handgat");
        // een vinger die niet door het gat past: los gekromd vóór het vlak (de meest gekromde stand waarin hij nergens in steekt),
        // niet gestrekt omlaag langs het vlak (daar staat wat er in de mand zit)
        let recht = 0;
        for (const f of F4) if (n.vingers[f].buiten) { const v = n.vingers[f], was = v.g?.slice(); let vrij = null, bc = 0;
          for (const mcp of [0.9, 0.75, 0.6, 0.45, 0.3, 0.15, 0.07, 0]) for (const pip of [1, 0.85, 0.7, 0.55]) for (const dip of [1, 0.8, 0.5]) { if (mcp + pip + dip <= bc) continue; v.g = [mcp, pip, dip]; zetVingers(H, k, n.vingers, f);
            if (!vingerPunten(H, k, f).some((x) => diep(vorm, x) > ERIN * hs)) { vrij = v.g.slice(); bc = mcp + pip + dip; } }
          v.g = (vrij ?? was ?? [0, 0, 0]).map(rond); v.krom = rond((v.g[0] + v.g[1] + v.g[2]) / 3); v.modus = "vast"; v.los = true; zetVingers(H, k, n.vingers, f); recht += Math.max(0, 2 - bc); }
        for (const d of [{ krom: 0.1, tegen: 0, spreid: 0.35 }, { krom: 0, tegen: 0, spreid: 0.8 }, { krom: 0.2, tegen: 0.25, spreid: 1 }, { krom: 0, tegen: 0.1, spreid: -0.2 }, { krom: 0.35, tegen: 0.45, spreid: 1 }]) {
          n.vingers.duim = { ...n.vingers.duim, ...d }; delete n.vingers.duim.g; zetVingers(H, k, n.vingers, "duim");
          if (!vingerPunten(H, k, "duim").some((x) => diep(vorm, x) > 0.002 * hs)) break;
        }
        const t = telGreep(H, k, vorm), langs = V(0, 1, 0).applyQuaternion(palmWereld(H, k).q);
        // hoeveel vingers gaan door het gat én krullen achter de strook terug (het laatste kootje wijst ≥ 100° terug)?
        let om = 0, mis = 0;
        for (const f of F4) { if (n.vingers[f].buiten) { mis++; continue; } const P = vingerPunten(H, k, f), e = P.filter((x) => x.j === 2);
          const door = P.at(-1).p.clone().applyMatrix4(inv).sub(mid).dot(N) > 0.004 / s, krul = e.length > 1 ? e.at(-1).p.clone().sub(e[0].p).angleTo(langs) : 0;
          if (door && krul > 1.75) om++; else mis++; }
        n._kost = t.erin * 10 + mis * 6 - om * 4 + recht * 3 + palmStand(H, k, vorm).gat / hs * 200 + dz * 50 + Math.abs(dy - dy0) * 100 + Math.abs(gier) * 4;
      });
      if (!best || n._kost < best._kost) best = n;
    }
  }
  const { _kost, ...uit } = best; return uit;
}
/** Het handgat van een krat of een draaggat (g.gat.draag)? */
/**
 * Haakgreep aan een hengsel: de uitgerekende plek (de staaf voor het middelste kootje) klopt voor een ronde beugel, maar een
 * band, een dubbel hengsel of een dikke greep zit de vingers dan in de weg: ze krommen niet om de greep. Daarom rond die plek
 * zoeken (langs de vingers en van de handpalm af, in stappen van ± 1 cm) naar de stand waarin de meeste vingers echt haken:
 * het laatste kootje wijst ≥ 105° terug én de vinger raakt het hengsel (dezelfde maat als de toets, met 5° speling), en er
 * steekt niets in het voorwerp. De eerste stand waarin alle vier haken wint; anders de beste.
 */
let HAKEN = 0;   // hoeveel vingers haakten er bij de laatste zoektocht (0 ook als er iets in het voorwerp stak)
function zoekHaakStand(H, item, g, vorm) {
  const q = new THREE.Quaternion().fromArray(g.palm.quat), ax = V(1, 0, 0).applyQuaternion(q), ay = V(0, 1, 0).applyQuaternion(q), az = V(0, 0, 1).applyQuaternion(q), p0 = V().fromArray(g.palm.pos), s = item.getWorldScale(V()).x;
  const proef = (dy, dz, dx = 0) => tijdelijk(H, item, () => {
    const n = { ...g, palm: { pos: p0.clone().addScaledVector(ax, dx / s).addScaledVector(ay, dy / s).addScaledVector(az, dz / s).toArray().map(rond), quat: g.palm.quat }, vingers: structuredClone(g.vingers) };
    zetInHand(H, item, n); n.vingers = sluitVingers(H, n, vorm, "hook");
    const hs = handSchaal(H, n.hand), langs = V(0, 1, 0).applyQuaternion(palmWereld(H, n.hand).q); let haken = 0, erin = 0;
    for (const f of VINGERS) { const pt = vingerPunten(H, n.hand, f), d = pt.map((x) => diep(vorm, x)); if (Math.max(...d) > ERIN * hs) erin++;
      if (f === "duim") continue; const top = pt.filter((x) => x.j === 2); if (top.length < 2) continue;
      if (Math.max(...d) > -0.002 * hs && top.at(-1).p.clone().sub(top[0].p).angleTo(langs) * 180 / Math.PI >= 105) haken++; }
    return { n, haken, erin, kost: -Math.min(3, haken) * 10 - haken + erin * 25 + (Math.abs(dx) + Math.abs(dy) + Math.abs(dz)) * 40 }; });
  let best = proef(0, 0); HAKEN = best.haken; if (best.haken === 4 && !best.erin) return best.n;
  // (een kort lusje: ook langs het hengsel schuiven, zodat een vinger die ernaast in het voorwerp zou steken vrij komt; dan volstaan drie vingers)
  let bd = [0, 0];
  zoek: for (const dz of [0, 0.006, -0.005, 0.012, 0.02, 0.03]) for (const dy of [0, -0.01, 0.01, -0.02, 0.02, -0.03, 0.03]) { if (!dy && !dz) continue; const r = proef(dy, dz); if (r.kost < best.kost) { best = r; bd = [dy, dz]; } if (r.haken === 4 && !r.erin) break zoek; }
  if (best.haken < 3 || best.erin) zij: for (const dx of [0.012, -0.012, 0.024, -0.024]) for (const dy of [0, -0.01, 0.01]) for (const dz of [0, 0.006]) { const r = proef(bd[0] + dy, bd[1] + dz, dx); if (r.kost < best.kost) best = r; if (r.haken >= 3 && !r.erin) break zij; }
  HAKEN = best.erin ? 0 : best.haken; return best.n;
}
const zoekGatStand = (H, item, g, vorm, bij = false) => (g.gat?.draag ? zoekDraaggatStand(H, item, g, vorm, bij) : zoekHandgatStand(H, item, g, vorm));
/** Alles automatisch: classificeren, grepen leggen, vingers dicht (met hand H, de referentiehand). Geeft { soort, regel, grepen, handelingen }. */
export function maakGrepen(H, item, meld) {
  // (een greep zonder plek, een rekenfout bij een vreemde vorm, mag er nooit uit: dan liever geen greep, dat ziet de toets)
  let k = classificeer(item), grepen = legGrepen(item, k).filter((g) => [...g.palm.pos, ...g.palm.quat].every(Number.isFinite)), vorm = botsVorm(item);
  for (const [i, g] of grepen.entries()) {
    if (g.soort === "handgat") { grepen[i] = zoekGatStand(H, item, g, vorm); continue; }
    if (g.soort === "hook") { grepen[i] = zoekHaakStand(H, item, g, vorm);
      // een bovenrand waar de vingers toch niet omheen kunnen (er zit een rugvlak of bekleding achter): dan de knijp- of klemgreep aan die rand
      if (HAKEN < 3 && k.anders) { k = k.anders; const g2 = legGrepen(item, k)[0]; if (g2) { grepen[i] = g2; const n = ontlast(H, item, legPalm(item, g2, g2.soort), vorm, g2.soort); g2.palm = n.palm;
        const erin = tijdelijk(H, item, () => { zetInHand(H, item, g2); g2.vingers = sluitVingers(H, g2, vorm, g2.soort, meld); return telGreep(H, g2.hand, vorm).erin; }); if (erin) { const m = verfijn(H, item, g2, g2.soort, vorm, meld); g2.palm = m.palm; g2.vingers = m.vingers; } } }
      continue; }
    { const n = ontlast(H, item, legPalm(item, g, g.soort), vorm, g.soort); g.palm = n.palm; }
    const erin = tijdelijk(H, item, () => { zetInHand(H, item, g); g.vingers = sluitVingers(H, g, vorm, g.soort, meld); return telGreep(H, g.hand, vorm).erin; });
    // steekt er een vinger of de duim in het voorwerp: de handpalm een paar mm verschuiven tot het klopt (zoals de knop Auto doet)
    if (erin) { const n = verfijn(H, item, g, g.soort, vorm, meld); g.palm = n.palm; g.vingers = n.vingers; }
  }
  const ids = grepen.map((g) => g.id), prim = grepen.find((g) => g.primair)?.id;
  const handelingen = k.soort === "hook" || k.draaggat || k.rand ? { "aan de hand": { grepen: [prim] } } : k.handen === 2 ? { dragen: { grepen: ids } } : k.klem ? { vasthouden: { grepen: [prim] } } : { vasthouden: { grepen: [prim] }, "voor je borst": { grepen: [prim] } };
  return { soort: k.soort, regel: k.regel, grepen, handelingen };
}
/**
 * De knijpstand van een hand (pincet) voor iets van `dikte` m dik: de top van de duim tegenover de top van de wijsvinger, de
 * kussentjes naar elkaar toe, met precies de dikte ertussen. Uit de hand zelf uitgerekend (alle standen van wijsvinger en duim
 * doorlopen), los van het voorwerp. De middelvinger ligt naast de wijsvinger en sluit daarna zelf tot hij het voorwerp raakt
 * (drie-vinger pincet als het voorwerp lang genoeg is), ring en pink krommen mee. Geeft { vingers, c, a, rij } in het
 * handpalmstelsel: c = het midden van wat je vastknijpt (iets naar de middelvinger toe), a = de knijprichting (van de
 * wijsvinger naar de duim), rij = van wijs- naar middelvinger (dwars op a).
 */
export function knijpStand(H, item, k, dikte) {
  return tijdelijk(H, item, () => {
    const pw = palmWereld(H, k), p0 = pw.p.clone(), qi = pw.q.clone().invert(), hs = handSchaal(H, k), lok = (p) => p.clone().sub(p0).applyQuaternion(qi);
    const tip = (f) => { const l = vingerPunten(H, k, f), t = l.at(-1), v = l.at(-3); return { p: lok(t.p), r: t.r, d: lok(t.p).sub(lok(v.p)).normalize() }; };
    const W = [], D = [];
    for (const g0 of [0.25, 0.35, 0.45, 0.55, 0.65]) for (const g1 of [0.25, 0.35, 0.45, 0.55, 0.65]) for (const g2 of [0.2, 0.35, 0.5]) { const g = [g0, g1, g2]; zetVingers(H, k, { wijs: { g, spreid: 0 }, middel: { g, spreid: 0 } }); H.mens.object.updateMatrixWorld(true); W.push({ g, w: tip("wijs"), m: tip("middel") }); }
    for (const tegen of [0.5, 0.65, 0.8, 0.9, 1]) for (const spreid of [-0.2, 0.1, 0.4, 0.7, 1]) for (const krom of [0.1, 0.25, 0.4, 0.55]) { zetVingers(H, k, { duim: { tegen, spreid, krom } }); H.mens.object.updateMatrixWorld(true); D.push({ tegen, spreid, krom, t: tip("duim") }); }
    let best = null;
    for (const x of W) for (const d of D) { const a = d.t.p.clone().sub(x.w.p), afst = a.length(); a.normalize();
      // de dikte klopt (1 mm indrukken), de kussentjes staan tegenover elkaar (de knijprichting dwars op de laatste kootjes), een ontspannen stand
      const kost = Math.abs(afst - (dikte + x.w.r + d.t.r - 0.001 * hs)) * 300 + Math.abs(a.dot(x.w.d)) * 0.6 + Math.abs(a.dot(d.t.d)) * 0.6 + Math.abs(x.g[0] - 0.45) * 0.3 + Math.abs(x.g[1] - 0.45) * 0.2 + Math.abs(d.tegen - 0.8) * 0.2;
      if (!best || kost < best.kost) best = { kost, x, d, a }; }
    const { x, d, a } = best, rij = x.m.p.clone().sub(x.w.p); rij.addScaledVector(a, -rij.dot(a)).normalize();
    const gem = rond((x.g[0] + x.g[1] + x.g[2]) / 3), vast = { g: x.g.map(rond), krom: gem, spreid: 0, modus: "vast", los: false };
    return { c: x.w.p.clone().addScaledVector(a, x.w.r + dikte / 2 - 0.0005 * hs).addScaledVector(rij, 0.006 * hs), a, rij,
      vingers: { duim: { tegen: d.tegen, spreid: d.spreid, krom: d.krom, g: [d.krom, d.krom, d.krom], modus: "vast", los: false }, wijs: { ...vast }, middel: { krom: rond(Math.min(1, gem + 0.25)), spreid: 0, modus: "beperkt" },
        ring: { krom: rond(Math.min(1, gem + 0.3)), spreid: 0, modus: "beperkt" }, pink: { krom: rond(Math.min(1, gem + 0.35)), spreid: 0, modus: "beperkt" } } };
  });
}
/** De handpalm (assen van het voorwerp) als knijpstand K om punt c knijpt, met de duim aan kant A (richting) en de vingers op een rij langs R. */
export function knijpPalm(K, c, A, R) {
  const a = V(...A).normalize(), r = V(...R); r.addScaledVector(a, -r.dot(a)).normalize();
  const naar = new THREE.Matrix4().makeBasis(a, r, V().crossVectors(a, r)), van = new THREE.Matrix4().makeBasis(K.a, K.rij, V().crossVectors(K.a, K.rij)).transpose();
  const q = new THREE.Quaternion().setFromRotationMatrix(naar.multiply(van));
  return { pos: V(...c).sub(K.c.clone().applyQuaternion(q)).toArray().map(rond), quat: q.toArray().map(rond) };
}
/**
 * Een knijpgreep (pincet) op een andere hand: de duim en de wijsvinger staan vast in de stand van de referentiehand, maar bij
 * een grotere hand liggen de toppen dan een paar mm van het voorwerp af. Beide een klein beetje verder dicht (hooguit 0,3) tot
 * de top het voorwerp raakt.
 */
function knijpDicht(H, item, g, vorm, welke = ["wijs", "duim"]) {
  return tijdelijk(H, item, () => { zetInHand(H, item, g); const k = g.hand, hs = handSchaal(H, k), vingers = structuredClone(g.vingers); zetVingers(H, k, vingers); H.mens.object.updateMatrixWorld(true);
    for (const f of welke) { const v = vingers[f]; if (!v) continue; const g0 = v.g ? v.g.slice() : [v.krom ?? 0, v.krom ?? 0, v.krom ?? 0]; let goed = g0, beste = Infinity;
      if (f === "middel" && -diep(vorm, vingerPunten(H, k, f).at(-1)) > 0.006 * hs) continue;   // de middelvinger doet alleen mee als hij er al (bijna) op ligt
      for (let e = 0; e <= 0.3001; e += 0.01) { v.g = g0.map((x, j) => Math.min(1, x + e * [1, 1, 0.6][j])); zetVingers(H, k, vingers, f); const P = vingerPunten(H, k, f);
        if (P.some((x) => x.j >= 1 && diep(vorm, x) > 0.002 * hs)) break;
        // (de stand waarin de top het dichtst bij het voorwerp is: verder dichtknijpen kan de top ook lángs een klein voorwerp laten schuiven)
        const gat = -diep(vorm, P.at(-1)); if (gat < beste - 1e-5) { beste = gat; goed = v.g.slice(); } if (gat < 0.001 * hs) break; }   // (alleen kootje 2 en 3: de duimmuis ligt er vaak al tegenaan)
      v.g = goed.map(rond); v.krom = rond((goed[0] + goed[1] + goed[2]) / 3); zetVingers(H, k, vingers, f); }
    return { ...g, vingers }; });
}
/**
 * Een greep voor een andere hand dan de referentiehand (andere maat of andere botten): de handpalm blijft op dezelfde plek
 * van het voorwerp, de vingers en de duim gaan opnieuw dicht tot ze het voorwerp raken.
 */
export function pasAan(H, item, g, soort, vorm = botsVorm(item)) {
  // een handgat: de handpalm opnieuw zoeken voor deze hand (een grotere hand past anders door het gat)
  if ((g.soort ?? soort) === "handgat" && g.gat) return { ...zoekGatStand(H, item, g, vorm, true), aangepast: true };
  // een greep met de vingertoppen om één punt (g.anker, bv. de knop van een slinger): een grotere hand staat verder van dat punt
  // af; de handpalm schuift mee vanaf het anker, zodat de toppen op dezelfde plek van het voorwerp uitkomen
  // Een knijpgreep waarvan het recept bewaard is (g.knijp: om welk punt c, de duim aan kant A, de vingers op een rij langs R,
  // hoe dik): de knijpstand opnieuw uit DEZE hand uitrekenen. De duim van een andere hand staat anders op de handpalm; met de
  // vingerstanden van de referentiehand komt zijn top dan centimeters naast het voorwerp uit.
  if (g.knijp && (g.soort ?? soort) === "pinch") { const K = knijpStand(H, item, g.hand, g.knijp.dikte), n = { ...g, palm: knijpPalm(K, g.knijp.c, g.knijp.A, g.knijp.R), vingers: structuredClone(K.vingers) };
    const m = tijdelijk(H, item, () => { zetInHand(H, item, n); return { ...n, vingers: sluitVingers(H, n, vorm, "pinch") }; });
    return { ...knijpDicht(H, item, m, vorm), aangepast: true }; }
  if (g.anker) { const hs = handSchaal(H, g.hand), a = V().fromArray(g.anker); g = { ...g, palm: { pos: a.clone().add(V().fromArray(g.palm.pos).sub(a).multiplyScalar(hs)).toArray().map(rond), quat: g.palm.quat } }; }
  // (eerst de kussentjes van deze handpalm ontlasten: een grotere hand heeft dikkere kussentjes)
  g = ontlast(H, item, g, vorm, g.soort ?? soort);
  // Een grotere hand heeft een hollere handpalm: op dezelfde plek zweeft hij dan soms een centimeter boven het oppervlak. Bij een
  // greep waar de handpalm aanligt: langs zijn normaal terug naar het oppervlak (tot ± 2 mm), en dan opnieuw de kussentjes ontlasten.
  if (!g.anker && ["palm-support", "twee-handen"].includes(g.soort ?? soort)) {
    const hs = handSchaal(H, g.hand), gat = tijdelijk(H, item, () => { zetInHand(H, item, g); return palmStand(H, g.hand, vorm).gat; });
    if (gat > 0.005 * hs && gat < 0.03) { const z = V(0, 0, 1).applyQuaternion(new THREE.Quaternion().fromArray(g.palm.quat));
      g = ontlast(H, item, { ...g, palm: { pos: V().fromArray(g.palm.pos).addScaledVector(z, (gat - 0.002 * hs) / item.getWorldScale(V()).x).toArray().map(rond), quat: g.palm.quat } }, vorm, g.soort ?? soort); } }
  const n = tijdelijk(H, item, () => { zetInHand(H, item, g); return { ...g, vingers: sluitVingers(H, g, vorm, g.soort ?? soort) }; });
  // (een greep om een anker blijft op zijn anker: de vingertoppen bepalen de greep, verschuiven maakt hem los)
  if (g.anker) { if ((g.soort ?? soort) !== "pinch") return { ...n, aangepast: true };
    // Een knijpgreep is de stand van de toppen: lukt het opnieuw sluiten bij deze hand niet (een top blijft meer dan 3 mm van het
    // voorwerp), dan de vingers van de referentiehand zelf. Die hand is alleen groter of kleiner en staat vanaf het anker even
    // veel verder weg, dus de toppen komen op dezelfde plek uit; knijpDicht haalt de laatste mm weg.
    const los = (x) => tijdelijk(H, item, () => { zetInHand(H, item, x); zetVingers(H, x.hand, x.vingers); H.mens.object.updateMatrixWorld(true); return Math.max(...["duim", "wijs"].map((f) => -diep(vorm, vingerPunten(H, x.hand, f).at(-1)))); });
    let a = knijpDicht(H, item, n, vorm);
    if (los(a) > 0.003 && g.vingers) { const b = knijpDicht(H, item, { ...g, vingers: structuredClone(g.vingers) }, vorm, ["wijs", "middel", "duim"]); if (los(b) < los(a)) a = b; }
    return { ...a, aangepast: true }; }
  // raakt de duim van deze hand niet, of steekt er iets in: de handpalm een beetje verschuiven (zoals bij de referentiehand)
  return { ...verfijn(H, item, n, g.soort ?? soort, vorm), aangepast: true };
}
