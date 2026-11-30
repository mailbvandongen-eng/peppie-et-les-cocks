// Het lijf als botsvorm: gaat een voorwerp door het lijf (of het lijf door een voorwerp, of een hand door de buik)?
// De huid van een personage is een SkinnedMesh: three rekent de botten pas mee bij het tekenen. Hier wordt de huid in de
// houding van NU uitgerekend (elk punt met zijn botten), als gewone driehoeken in een BVH gezet (three-mesh-bvh) en daarop
// gemeten. Gebruikt door de toets (toets.js: fouten "… gaat door het lijf") en door de handelingen (handelingen.js: een
// hengel zo neerzetten dat de kolf langs het lijf loopt en niet erdoor).
//
//   const L = lijfVorm(mens, { zonder: ["R"] });     // zonder = de armen (hand + onderarm) die het voorwerp vasthouden
//   L.binnen(p)      → zit wereldpunt p in het lijf? (zes stralen raken allemaal huid binnen 30 cm)
//   L.afstand(p)     → { d, bot }: afstand tot de huid en het bot (lichaamsdeel) van die huid
//   L.straal(a, b)   → [{ t, bot }]: waar het lijnstuk a→b de huid kruist (t in meters vanaf a)
import * as THREE from "../../lib/three.module.js";
import { MeshBVH } from "./lib/three-mesh-bvh.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const HAND = /hand|f_index|f_middle|f_ring|f_pinky|thumb/;
/** Het lichaamsdeel bij een bot, in gewone woorden. */
export const DEEL = (bot = "") => /head/.test(bot) ? "het hoofd" : /neck/.test(bot) ? "de nek" : /spine003|spine002/.test(bot) ? "de borst" : /spine001/.test(bot) ? "de buik" : /hips/.test(bot) ? "de heupen"
  : /thigh/.test(bot) ? "het bovenbeen" : /shin/.test(bot) ? "het onderbeen" : /foot|toe/.test(bot) ? "de voet" : /shoulder/.test(bot) ? "de schouder" : /upper_arm/.test(bot) ? "de bovenarm" : /forearm/.test(bot) ? "de onderarm" : HAND.test(bot) ? "de hand" : "het lijf";

const _v = V(), _a = V(), _b = V(), _c = V(), _ray = new THREE.Ray(), _doel = { point: V(), distance: 0, faceIndex: 0 };
const ZES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((d) => V(...d));

/**
 * De huid van dit personage zoals hij nu staat, als botsvorm (wereld).
 * zonder = ["R", "L"]: van die armen de hand en de onderarm weglaten (die houden het voorwerp vast en raken het dus);
 * armen = false: alle armen en handen weglaten (alleen romp, hoofd en benen: om een houding te zoeken vóór de armen gezet zijn).
 * De handen zelf tellen nooit mee (die meet de greeptoets).
 */
export function lijfVorm(mens, { zonder = [], armen = true } = {}) {
  mens.object.updateMatrixWorld(true);
  const pos = [], idx = [], botVan = [], punten = [];
  mens.object.traverse((o) => {
    if (!o.isSkinnedMesh) return; for (let x = o; x; x = x.parent) if (!x.visible) return;
    o.skeleton.update();
    const P = o.geometry.attributes.position, SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight, namen = o.skeleton.bones.map((b) => b.name), n0 = pos.length / 3, weg = new Uint8Array(P.count), bot = new Array(P.count);
    for (let i = 0; i < P.count; i++) {
      let bj = 0, bw = -1; for (let j = 0; j < 4; j++) { const w = SW.getComponent(i, j); if (w > bw) { bw = w; bj = SI.getComponent(i, j); } }
      const bn = namen[bj] ?? ""; bot[i] = bn;
      weg[i] = HAND.test(bn) || (!armen && /arm|shoulder/.test(bn)) || zonder.some((k) => bn === `DEF-forearm${k}`) ? 1 : 0;
      o.getVertexPosition(i, _v).applyMatrix4(o.matrixWorld); pos.push(_v.x, _v.y, _v.z);
      if (!weg[i]) punten.push({ p: _v.clone(), bot: bn });
    }
    const I = o.geometry.index, n = I ? I.count : P.count;
    for (let t = 0; t + 2 < n; t += 3) { const a = I ? I.getX(t) : t, b = I ? I.getX(t + 1) : t + 1, c = I ? I.getX(t + 2) : t + 2; if (weg[a] || weg[b] || weg[c]) continue; idx.push(n0 + a, n0 + b, n0 + c); botVan.push(bot[a]); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx);
  // de BVH zet de driehoeken in een andere volgorde: het bot per driehoek via zijn eerste punt terugzoeken
  const botPunt = new Array(pos.length / 3); for (let t = 0; t < botVan.length; t++) botPunt[idx[t * 3]] = botVan[t];
  const bvh = new MeshBVH(g), gi = g.index, box = new THREE.Box3().setFromBufferAttribute(g.attributes.position);
  const botBij = (face) => botPunt[gi.getX(face * 3)] ?? botPunt[gi.getX(face * 3 + 1)] ?? botPunt[gi.getX(face * 3 + 2)] ?? "";
  const L = {
    punten, box,
    afstand(p) { const r = bvh.closestPointToPoint(p, _doel); return r ? { d: r.distance, bot: botBij(r.faceIndex), punt: r.point.clone() } : { d: Infinity, bot: "" }; },
    /**
     * In het lijf? In alle zes de richtingen huid binnen ver meter; of in vijf van de zes als het punt bovendien ACHTER de
     * dichtstbijzijnde huid ligt (de huid heeft gaten waar iets is weggelaten: een armsgat, de hals van een shirt; één straal
     * die door zo'n gat ontsnapt maakt een punt midden in de borst niet "buiten").
     */
    binnen(p, ver = 0.3) {
      if (!box.containsPoint(p)) return false;
      let mis = 0; for (const d of ZES) { _ray.origin.copy(p); _ray.direction.copy(d); if (!bvh.raycastFirst(_ray, THREE.DoubleSide, 0, ver) && ++mis > 1) return false; }
      if (!mis) return true;
      const r = bvh.closestPointToPoint(p, _doel); if (!r) return false;
      const P = g.attributes.position, i = r.faceIndex * 3; _a.fromBufferAttribute(P, gi.getX(i)); _b.fromBufferAttribute(P, gi.getX(i + 1)).sub(_a); _c.fromBufferAttribute(P, gi.getX(i + 2)).sub(_a);
      return _v.copy(p).sub(r.point).dot(_b.cross(_c)) < 0;
    },
    straal(a, b) { const d = b.clone().sub(a), len = d.length(); if (len < 1e-6) return []; _ray.origin.copy(a); _ray.direction.copy(d.normalize()); return bvh.raycast(_ray, THREE.DoubleSide, 0, len).map((h) => ({ t: h.distance, bot: botBij(h.faceIndex) })).sort((x, y) => x.t - y.t); },
  };
  return L;
}

// ---------- het voorwerp als wolk van punten op zijn oppervlak (± 1,5 cm uit elkaar) ----------
/** Punten op het oppervlak van het voorwerp (wereld), hooguit ± stap m uit elkaar: grote driehoeken krijgen er meer
 *  (langs de langste zijde, en naar het derde hoekpunt toe zoveel rijen als de driehoek breed is: een lange dunne driehoek
 *  van een hengel krijgt één rij, geen heel rooster). */
export function oppervlak(vorm, stap = 0.015, max = 6000) {
  const uit = [], P3 = [V(), V(), V()], e = V();
  for (const v of vorm) {
    const geo = v.g, P = geo.attributes.position, I = geo.index, n = I ? I.count : P.count, M = v.o.matrixWorld;
    const sla = Math.max(1, Math.ceil(n / 3 / max));   // heel fijne modellen: niet elke driehoek
    for (let t = 0; t + 2 < n; t += 3 * sla) {
      for (let i = 0; i < 3; i++) P3[i].fromBufferAttribute(P, I ? I.getX(t + i) : t + i).applyMatrix4(M);
      const l = [P3[0].distanceTo(P3[1]), P3[1].distanceTo(P3[2]), P3[2].distanceTo(P3[0])], li = l.indexOf(Math.max(...l)), a = P3[li], b = P3[(li + 1) % 3], c = P3[(li + 2) % 3];
      if (l[li] <= stap) { uit.push(V((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3)); continue; }
      // hoogte van c boven de langste zijde
      const hoog = l[li] > 1e-9 ? e.crossVectors(b.clone().sub(a), c.clone().sub(a)).length() / l[li] : 0, na = Math.min(200, Math.ceil(l[li] / stap)), nh = Math.min(40, Math.max(1, Math.round(hoog / stap)));
      for (let i = 0; i <= na; i++) { const q = a.clone().lerp(b, i / na); for (let j = 0; j < nh; j++) uit.push(q.clone().lerp(c, j / nh)); }
      uit.push(c.clone());
    }
  }
  return uit;
}
/** Zit wereldpunt p in het voorwerp? Dicht model: de binnenkant van de dichtstbijzijnde driehoek; anders zes stralen. */
const _inv = new THREE.Matrix4(), _l = V(), _d = V();
export function inVoorwerp(vorm, p, ver = 0.5) {
  for (const d of ZES) {
    let raak = false;
    for (const v of vorm) { _inv.copy(v.o.matrixWorld).invert(); _ray.origin.copy(p).applyMatrix4(_inv); _ray.direction.copy(d).transformDirection(_inv); const s = v.o.getWorldScale(_d).x || 1; if (v.bvh.raycastFirst(_ray, THREE.DoubleSide, 0, ver / s)) { raak = true; break; } }
    if (!raak) return false;
  }
  return true;
}

/**
 * Meet lijf tegen voorwerp. vorm = botsVorm(item), afstandTot = afstand uit auto.js, handen = [{ k, punten: [wereldpunten] }].
 * Geeft { item: { diep (m), bot, n }, lijf: { diep, bot, n }, hand: { k: { diep, bot } } }:
 *   item = het voorwerp steekt zo diep IN het lijf (punten van het voorwerp die in het lijf zitten),
 *   lijf = het lijf steekt zo diep IN het voorwerp (huidpunten die in het voorwerp zitten),
 *   hand = de hand zit in het lijf.
 */
export function lijfMeting(mens, vorm, afstandTot, grijpt = [], handen = [], zit = false) {
  const L = lijfVorm(mens, { zonder: grijpt }), uit = { item: { diep: 0, bot: "", n: 0 }, lijf: { diep: 0, bot: "", n: 0 }, hand: {} };
  // 1. het voorwerp in het lijf
  const ruim = L.box.clone().expandByScalar(0.001);
  for (const p of oppervlak(vorm)) { if (!ruim.containsPoint(p) || !L.binnen(p)) continue; const a = L.afstand(p); uit.item.n++; if (a.d > uit.item.diep) { uit.item.diep = a.d; uit.item.bot = a.bot; uit.item.p = p.toArray(); } }
  // 2. het lijf in het voorwerp
  const ib = new THREE.Box3(); for (const v of vorm) { v.g.boundingBox ?? v.g.computeBoundingBox(); ib.union(v.g.boundingBox.clone().applyMatrix4(v.o.matrixWorld)); }
  for (const q of L.punten) { if (!ib.containsPoint(q.p) || !inVoorwerp(vorm, q.p)) continue; const d = afstandTot(vorm, q.p).d; uit.lijf.n++; if (d > uit.lijf.diep) { uit.lijf.diep = d; uit.lijf.bot = q.bot; } }
  // 3. een hand in het lijf (de arm eindigt als een stomp in de buik)
  // 4. zitten (zit = true): hoeveel lucht zit er tussen billen/dijen en het voorwerp, en hoe hoog staat de laagste voetzool (wereld-y)
  if (zit) { const ruimIb = ib.clone().expandByScalar(0.15); let gat = Infinity, voet = Infinity;
    for (const q of L.punten) { if (/foot|toe/.test(q.bot)) voet = Math.min(voet, q.p.y); else if (/hips|thigh/.test(q.bot) && ruimIb.containsPoint(q.p)) gat = Math.min(gat, afstandTot(vorm, q.p).d); }
    uit.zit = { gat: isFinite(gat) ? gat : 9, voet }; }
  for (const h of handen) { let diep = 0, bot = ""; for (const p of h.punten) { if (!L.binnen(p)) continue; const a = L.afstand(p); if (a.d > diep) { diep = a.d; bot = a.bot; } } uit.hand[h.k] = { diep, bot }; }
  return uit;
}
