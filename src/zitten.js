// Zelf zitten (PLAN §12, sandbox stap 2): ga op een losse stoel zitten (op een steiger of aan de oever), met je eigen drank
// (Wim een Fristi), je hengel uit op een steun naast je, het aas op de bodem, en wachten. Neem een slok wanneer je wilt.
// Pakt er iets, dan gaat de beetmelder en buigt de top: sla aan en je staat op en drilt hem (de dril van vissen vanaf de kant).
// De stoel draait naar het water; je zit waar de stoel staat, dus zet hem eerst waar je wilt (oppakken en neerzetten).
import * as THREE from "three";
import { Aasgedrag } from "./meerval.js";
import { HOUDING, legInHand, elleboogHengel } from "./hengel.js";   // de hengel in de hand (lokaal 1-12, S12/S18)

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tussen = (a, b) => a + Math.random() * (b - a);

// ---------- op een stoel zitten (lokaal 2-12, regel R30): voor iedereen en elke stoel dezelfde som ----------
// Eerst ging de heup naar het midden van de stoel, op een vaste hoogte (54 cm boven de onderkant). Bij de klapstoel ligt de zitting niet
// in het midden, en wie dik is (Wim) heeft zijn billen verder onder de heup: Wim zat vóór de zitting, met de rugleuning door zijn buik.
// Nu: de zitting wordt op het model zelf gemeten (één keer per soort), en de onderkant van de billen (m.billen) komt óp de zitting,
// zo ver naar achteren als de rug van dát personage toelaat. Een stoel met een knoop 'zit' (de kuipfauteuil) zegt zelf waar het heupbot komt.
const ZITTING = new Map(), _ray = new THREE.Raycaster();
const zichtbaarIn = (o, g) => { for (let x = o; x && x !== g.parent; x = x.parent) if (!x.visible) return false; return true; };
/** De zitting van een stoel, gemeten op het model (straal van boven op een raster van 2,5 cm), in de assen van de stoel (de voorkant is +z):
 *  { x: midden opzij, y: hoogte, voor, achter: de voor- en achterrand }. Het zitvlak is het grootste vlakke stuk tussen 25 en 65 cm hoog. */
export function zittingVan(stoel) {
  const g = stoel.g ?? stoel, K = stoel.kader ?? g, sleutel = stoel.soort ?? g.uuid; if (ZITTING.has(sleutel)) return ZITTING.get(sleutel);
  // kader (lokaal 2-12): een bank met meer plekken (de picknicktafel) meet je in de assen van één zitplek (K, oorsprong op de vloer, +z naar de tafel), binnen bereik
  g.updateMatrixWorld(true); K.updateMatrixWorld(true); const inv = K.matrixWorld.clone().invert(), delen = [], box = new THREE.Box3();
  g.traverse((o) => { if (o.isMesh && zichtbaarIn(o, g) && o.material?.name !== "onzichtbaar") { delen.push(o); o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld))); } });
  if (!delen.length) return null; if (stoel.bereik) box.intersect(stoel.bereik);
  const neer = V(0, -1, 0).transformDirection(K.matrixWorld), cellen = [];
  for (let x = box.min.x + 0.0125; x < box.max.x; x += 0.025) for (let z = box.min.z + 0.0125; z < box.max.z; z += 0.025) {
    _ray.set(K.localToWorld(V(x, box.max.y + 0.1, z)), neer); _ray.far = box.max.y - box.min.y + 0.2; const h = _ray.intersectObjects(delen, false)[0]; if (!h) continue;
    const p = K.worldToLocal(h.point.clone()), n = h.face.normal.clone().transformDirection(h.object.matrixWorld).transformDirection(inv); if (n.y > 0.75 && p.y > box.min.y + 0.25 && p.y < box.min.y + 0.65) cellen.push(p); }
  const mx = (box.min.x + box.max.x) / 2, bak = new Map(); for (const p of cellen) { if (Math.abs(p.x - mx) > 0.12) continue; const k = Math.round(p.y / 0.04); bak.set(k, (bak.get(k) ?? 0) + 1); }   // de hoogte uit de middelste strook: niet de armleuningen (adirondack)
  let bk = null, bn = 0; for (const [k, n] of bak) if (n > bn || (n === bn && k > bk)) { bk = k; bn = n; } if (bk == null) { ZITTING.set(sleutel, null); return null; }
  const zit = cellen.filter((p) => Math.abs(p.y - bk * 0.04) < 0.045 && Math.abs(p.x - mx) < 0.25), ys = zit.map((p) => p.y).sort((a, b) => a - b);
  const Z = { x: (Math.min(...zit.map((p) => p.x)) + Math.max(...zit.map((p) => p.x))) / 2, y: ys[Math.floor(ys.length / 2)], voor: Math.max(...zit.map((p) => p.z)), achter: Math.min(...zit.map((p) => p.z)) };
  ZITTING.set(sleutel, Z); return Z;
}
/** Hoe ver de rug (de huid tussen de billen en 25 cm erboven) achter de onderkant van de billen uitsteekt, in de zithouding (één keer per personage). */
function rugAchter(m, yaw) {
  if (m.zitRug != null) return m.zitRug; const b = m.billen(), f = V(Math.sin(yaw), 0, Math.cos(yaw)), v = V(); let r = 0.1;
  m.object.traverse((mesh) => { if (!mesh.isSkinnedMesh || !mesh.visible) return; const P = mesh.geometry.attributes.position;
    for (let i = 0; i < P.count; i += 2) { mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld); if (v.y < b.y || v.y > b.y + 0.25) continue; const a = -v.clone().sub(b).dot(f); if (a > r) r = a; } });
  return (m.zitRug = r);
}
/** Zet w (al in de zithouding, mixer bijgewerkt) op deze stoel ({ g, body, soort }; een bank: ook { kader, bereik }, zie W.tafelStoel in main.js, dan alleen de billen), met zijn gezicht naar yaw (de voorkant van de stoel).
 *  vloer(x, z) = de vloerhoogte (W.vloer): de voeten komen daarop (beensturing, elk beeld opnieuw met voetenStap). */
export function zetOpStoel(w, stoel, yaw, vloer = null) {
  const g = stoel.g; if (stoel.body) { g.position.copy(stoel.body.position); g.quaternion.copy(stoel.body.quaternion); } g.updateMatrixWorld(true);
  for (const n of BEEN) w.m.los(n); w.zitVoet = null; w.zitHak = 0; w.g.rotation.set(0, yaw, 0); w.g.updateMatrixWorld(true);
  const zk = g.getObjectByName("zit"), Z = zk ? null : zittingVan(stoel);
  if (zk) w.g.position.add(zk.getWorldPosition(V()).sub(w.m.heup.getWorldPosition(V())));
  else if (!Z) { const o = g.getWorldPosition(V()), hp = w.m.heup.getWorldPosition(V()); w.g.position.add(V(o.x - hp.x, o.y + 0.54 - hp.y, o.z - hp.z)); }
  else {
    // de onderkant van de billen: zo ver naar achteren dat de rug 1 cm voor de achterrand van de zitting blijft, maar minstens 6 cm op de zitting
    const K = stoel.kader ?? g;   // de assen van de zitplek (zie zittingVan)
    const z = Math.min(Math.max(Z.achter + rugAchter(w.m, yaw) + 0.01, Z.achter + 0.06), Z.voor - 0.06), doel = K.localToWorld(V(Z.x, Z.y, z));
    _ray.set(doel.clone().add(V(0, 0.3, 0)), V(0, -1, 0)); _ray.far = 0.5; const h = _ray.intersectObject(g, true).find((x) => zichtbaarIn(x.object, g) && Math.abs(x.point.y - doel.y) < 0.05); if (h) doel.y = h.point.y;
    // opzij: het heupbot (het midden van het lijf) boven het midden van de zitting; het laagste punt van de billen ligt vaak onder één bil, tot 8 cm opzij
    const b = K.worldToLocal(w.m.billen()), hp = K.worldToLocal(w.m.plek("DEF-hips")), nu = K.localToWorld(V(hp.x, b.y, b.z)), naar = K.localToWorld(V(Z.x, K.worldToLocal(doel.clone()).y - 0.002, z));   // 2 mm indrukken (zoals de greepbank)
    w.g.position.add(naar.sub(nu));
  }
  w.g.updateMatrixWorld(true); if (!vloer) return;
  // de voeten: de zithouding is gemaakt voor een stoel van ± 46 cm; is de zitting lager (of het personage langer, zoals Wim), dan zakten de voeten
  // tot 16 cm door de vloer. Eén keer meten waar elke enkel moet komen (de zool op de vloer); voetenStap zet ze daar elk beeld (de knieën gaan omhoog).
  // Waar de enkel komt: waar de zithouding hem zet, maar minstens 9 cm vóór wat er van de stoel onder de zitting zit (de kuip van een kuipfauteuil,
  // de voorpoten van een monobloc), anders komen de kuiten tegen de stoel: gemeten met drie stralen van voren op kuithoogte.
  const zool = w.m.zool(true); if (!zool || stoel.kader) return; /* een bank met kader: alleen de billen (lokaal 2-12) */ w.zitVoet = {}; const terug = V(0, 0, -1).transformDirection(g.matrixWorld);
  for (const k of ["L", "R"]) { const e = w.m.plek("DEF-foot" + k), boven = e.y - zool.y, l = g.worldToLocal(e.clone()); let voorkant = -Infinity;
    for (const hy of [0.12, 0.24, 0.36]) { _ray.set(g.localToWorld(V(l.x, hy, 1.5)), terug); _ray.far = 3; const h = _ray.intersectObject(g, true).find((x) => zichtbaarIn(x.object, g)); if (h) voorkant = Math.max(voorkant, g.worldToLocal(h.point.clone()).z); }
    l.z = Math.max(l.z, voorkant + 0.09); e.copy(g.localToWorld(l));
    w.zitVoet[k] = V(e.x, vloer(e.x, e.z) + boven, e.z); }
  voetenStap(w);
  // (lokaal 2-12, R30) Hiel omhoog: met de voeten plat komt de knie niet hoger dan het onderbeen lang is. Zit de knie dan minder dan 13 cm boven de
  // zitting (Paul, Dave en Bob op de monobloc: 8-9 cm), dan ligt de dij plat en drukt de voorrand van de zitting 3-3,5 cm in de dij of knie.
  // Hoger of verder naar achteren zitten maakte het erger. Nu gaan de hielen omhoog (de voeten op de neus van de schoen), zodat de
  // knieën hoger komen en de dij schuin omhoog loopt; de voeten 4 cm naar voren, anders komen de schenen tegen de opgerolde voorrand.
  if (!Z) return; const zy = g.localToWorld(V(Z.x, Z.y, 0)).y, kn = Math.max(w.m.plek("DEF-shinL").y, w.m.plek("DEF-shinR").y), hak = klem(0.13 - (kn - zy), 0, 0.06); if (hak < 0.005) return;
  const voor = V(0, 0, 1).transformDirection(g.matrixWorld).setY(0).normalize(); w.zitHak = hak;
  for (const k of ["L", "R"]) w.zitVoet[k].add(V(0, hak, 0)).addScaledVector(voor, 0.04); voetenStap(w);
  const z2 = w.m.zool(true); if (z2) { const lo = z2.y - vloer(z2.x, z2.z); for (const k of ["L", "R"]) w.zitVoet[k].y -= lo; voetenStap(w); }   // de neus van de schoen precies op de vloer
}
// ---------- beensturing (twee botten, zoals eropZitten in tools/greepbank/handelingen.js): de enkel op een punt, de knie omhoog en naar voren ----------
const BEEN = ["DEF-thighL", "DEF-shinL", "DEF-footL", "DEF-thighR", "DEF-shinR", "DEF-footR"];
const klem = (x, a, b) => Math.min(b, Math.max(a, x));
function been(m, k, doel, buig, hak = 0) {
  const a = m.plek("DEF-thigh" + k), b = m.plek("DEF-shin" + k), e = m.plek("DEF-foot" + k), teen = m.plek("DEF-toe" + k).sub(e);
  // hak: de enkel staat hak hoger en de voet kantelt naar voren (de schoen is stijf: hij staat op zijn neus; zetOpStoel zet de zool daarna op de vloer)
  if (hak) { const L = teen.length(), sy = klem((teen.y - hak) / L, -0.95, 0.95), hz = V(teen.x, 0, teen.z).normalize(); teen.copy(hz.multiplyScalar(L * Math.sqrt(1 - sy * sy))).setY(L * sy); }
  const la = a.distanceTo(b), lb = b.distanceTo(e), naar = doel.clone().sub(a), d = klem(naar.length(), Math.abs(la - lb) + 1e-3, la + lb - 1e-3), n = naar.normalize();
  const p = buig.clone().addScaledVector(n, -buig.dot(n)).normalize(), hoek = Math.acos(klem((la * la + d * d - lb * lb) / (2 * la * d), -1, 1));
  const knie = a.clone().addScaledVector(n, la * Math.cos(hoek)).addScaledVector(p, la * Math.sin(hoek));
  m.buig("DEF-thigh" + k, b.clone().sub(a), knie.clone().sub(a)); m.object.updateMatrixWorld(true);
  m.buig("DEF-shin" + k, m.plek("DEF-foot" + k).sub(m.plek("DEF-shin" + k)), doel.clone().sub(m.plek("DEF-shin" + k))); m.object.updateMatrixWorld(true);
  m.buig("DEF-foot" + k, m.plek("DEF-toe" + k).sub(m.plek("DEF-foot" + k)), teen); m.object.updateMatrixWorld(true);
}
/** Elk beeld na mixer.update (zolang w zit): de voeten op de vloer zoals gemeten bij zetOpStoel. */
export function voetenStap(w) {
  const doel = w.zitVoet; if (!doel || !w.zit) return; const m = w.m; for (const n of BEEN) m.los(n); w.g.updateMatrixWorld(true);
  const f = V(Math.sin(w.g.rotation.y), 0, Math.cos(w.g.rotation.y)), buig = V(0, 1, 0).addScaledVector(f, 0.6);
  for (const k of ["L", "R"]) if (m.plek("DEF-foot" + k).distanceTo(doel[k]) > 0.003 || w.zitHak) been(m, k, doel[k], buig, w.zitHak ?? 0);
}

/** dom, W, scene, fys (losse spullen), leven, geluid, vb (de vissen), maakHengel (lange hengel met molen), drank { fles, blik } */
export function maakZitten({ dom, W, scene, fys, leven, geluid, vb, maakHengel, drank }) {
  const D = dom.groep, lok = (x, y, z) => D.localToWorld(V(x, y, z));
  const naarWater = lok(0, 0, 1).sub(lok(0, 0, 0)).setY(0).normalize(), yawWater = Math.atan2(naarWater.x, naarWater.z), rechts = V(-naarWater.z, 0, naarWater.x);
  const hengel = maakHengel(); hengel.g.visible = false;
  const zw = new THREE.MeshStandardMaterial({ color: "#1a1b1d", metalness: 0.5, roughness: 0.4 });
  const stok = new THREE.Group(); { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.0, 8), zw); s.position.y = 0.5; stok.add(s);
    const v = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 12, Math.PI), zw); v.rotation.z = Math.PI; v.position.y = 1.02; stok.add(v); } stok.visible = false; scene.add(stok);
  const lijn = new THREE.Line(new THREE.BufferGeometry().setFromPoints(new Array(14).fill(0).map(() => V())), new THREE.LineBasicMaterial({ color: "#c9d6c4", transparent: true, opacity: 0.7 })); lijn.frustumCulled = false; lijn.visible = false; scene.add(lijn);
  const aas = new Aasgedrag();
  const Z = { aan: false, w: null, stoel: null, plek: null, stokVoet: null, aasPunt: null, beet: null, beetT: 0, piepT: 0, t: 0, bodem: 5 };

  /** Een plek in het water recht voor p, waar het diep genoeg is (12 tot 24 m ver), of null. */
  function waterVoor(p) { for (let d = 14; d <= 26; d += 2) { const q = p.clone().addScaledVector(naarWater, d); if (W.inWater(q.x, q.z) && (W.diepte(q.x, q.z) ?? 0) > 1.8) return q.setY(0); } return null; }
  const isStoel = (d) => /stoel|adirondack|fauteuil/.test(d.soort);   // fauteuil: de kuipfauteuils bij het zwembad (lokaal 1-12)
  const rechtop = (d) => 1 - 2 * (d.body.quaternion.x ** 2 + d.body.quaternion.z ** 2) > 0.7;   // niet op een omgevallen stoel (lokaal 1-12)

  return {
    get aan() { return Z.aan; },
    get beet() { return !!Z.beet; },
    testBeet() { Z.beet = { soort: "Meerval", lengte: 1.4 }; Z.beetT = 0; },
    /** De stoel waar je op kunt gaan zitten (binnen 1,3 m, met water ervoor), of null. */
    stoelBij(p) { let best = null, bd = 1.3; for (const d of fys.dingen) { if (!isStoel(d) || d === fys.vast || d.nat || !rechtop(d)) continue; const b = d.body.position, l = Math.hypot(b.x - p.x, b.z - p.z); if (l < bd && Math.abs(b.y - p.y) < 0.6 && waterVoor(V(b.x, 0, b.z))) { bd = l; best = d; } } return best; },
    /** Ga zitten op deze stoel: de stoel draait naar het water, de hengel gaat uit op een steun naast je. */
    begin(w, stoel) {
      const b = stoel.body.position, p = V(b.x, b.y, b.z);
      const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yawWater); stoel.body.quaternion.set(q.x, q.y, q.z, q.w); stoel.body.velocity.setZero(); stoel.body.angularVelocity.setZero(); stoel.body.type = 4; stoel.body.sleep();   // 4 = kinematisch: blijft staan
      Object.assign(Z, { aan: true, w, stoel, plek: p, beet: null, t: 0 });
      // zitten: de heup op de zitting (± 45 cm boven de onderkant van de stoel), naar het water
      w.g.visible = true; w.g.position.copy(p); w.g.rotation.set(0, yawWater, 0); hengel.links?.(w.m.naam === "wim"); w.m.zet("zitten", 1, 0, true); w.m.mixer.update(0.01);   /* direct: de heup wordt hierna gemeten (lokaal 30-11) */ w.zit = true; w.houding = "zitten"; w.klets = false;
      zetOpStoel(w, stoel, yawWater, W.vloer);   // de billen óp de zitting, gemeten op stoel en lijf (lokaal 2-12, R30; eerst de heup op 54 cm boven het midden van de stoel)
      w.eigen ??= (() => { const d = (w.m.naam === "wim" ? drank.blik : drank.fles).clone(true); d.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(d); return d; })(); w.eigen.visible = true;
      // de steun rechts voor je, de hengel erover naar het water; het aas ligt op de bodem
      Z.stokVoet = p.clone().addScaledVector(rechts, 0.75).addScaledVector(naarWater, 0.55); Z.stokVoet.y = W.vloer(Z.stokVoet.x, Z.stokVoet.z);
      stok.position.copy(Z.stokVoet); stok.rotation.set(0, yawWater, 0); stok.visible = true; hengel.g.visible = true; lijn.visible = true;
      Z.aasPunt = waterVoor(p).addScaledVector(rechts, tussen(-3, 3)); Z.bodem = W.diepte(Z.aasPunt.x, Z.aasPunt.z) || 5;
      geluid.speel("plons-meerval", { gain: 0.2, rate: 1.8 });
    },
    stop() { if (!Z.aan) return; Z.aan = false; const w = Z.w; w.zit = false; w.houding = null; w.zitVoet = null; if (w.eigen) w.eigen.visible = false;
      Z.stoel.body.type = 1; Z.stoel.body.wakeUp(); stok.visible = hengel.g.visible = lijn.visible = false; geluid.zet("beetmelder", 0); Z.beet = null;
      // je staat op naast de stoel
      return Z.plek.clone().addScaledVector(rechts, -0.75); },
    slok() { if (Z.w) leven.slok(Z.w); },
    /** Je slaat aan: wat zit er en waar (voor de dril vanaf de kant). */
    dril() { const v = Z.beet; Z.beet = null; return { vis: { soort: v?.soort ?? "Meerval", lengte: v?.lengte ?? tussen(0.9, 1.8) }, doel: Z.aasPunt.clone(), steiger: Z.stokVoet.clone().addScaledVector(naarWater, -0.3) }; },
    /** De camera: schuin achter je, iets hoog, met het water en je hengel in beeld. */
    camera(camera, dt) { const p = Z.plek, k = p.clone().addScaledVector(naarWater, -1.2).addScaledVector(rechts, -2.1).add(V(0, 1.6, 0)), d = p.clone().addScaledVector(naarWater, 4).addScaledVector(rechts, 0.9).add(V(0, 0.5, 0));   /* schuin opzij: je ziet jezelf, je drank en de hengel */
      camera.position.lerp(k, Math.min(1, dt * 2)); camera.lookAt(d); },
    stap(dt) {
      if (!Z.aan) return; Z.t += dt; const w = Z.w;
      w.m.mixer.update(dt); voetenStap(w);   // de voeten op de vloer (lokaal 2-12, R30)
      // de hengel: kolf op de grond achter de steun, over de V, top naar het water; bij een beet trekt hij krom.
      // (lokaal 1-12, S18) Bij een beet pak je hem zittend op: de reelhouder in je hand boven de knie, de kolf langs de buitenkant van je dij
      // (src/hengel.js HOUDING.zitten, gemeten in de greepbank: nergens door het lijf), de hand via de greep uit de greepbank. Je drank zet je
      // zolang naast de stoel neer (regel R19: wie iets vasthoudt, doet met die hand niets anders); Wim (linkshandig) houdt hem gewoon vast.
      const links = w.m.naam === "wim", vast = !!Z.beet && !!W.houd;
      if (!vast || links) leven.stap(w, dt, null); else if (w.eigen) { leven.los?.(w); /* de drank is uit de hand: hier neergezet, niet door leven.ruimOp weggehaald (lokaal 1-12) */ const d =Z.plek.clone().addScaledVector(rechts, -0.42).addScaledVector(naarWater, 0.12); d.y = W.vloer(d.x, d.z); w.eigen.position.copy(d); w.eigen.rotation.set(0, yawWater, 0); }
      let top;
      if (vast) { top = legInHand(hengel, w.m, yawWater, { ...HOUDING.zitten, bocht: 0.3 + Math.sin(Z.t * 10) * 0.08 }, links); W.houd(w.m, hengel.g, "hengels/hengel.glb", "zitten", { modus: "wereld", trek: false, volg: false, spiegel: links, buig: elleboogHengel(yawWater, links) }); }
      else { const steun = Z.stokVoet.clone().add(V(0, 1.02, 0)), kolf = steun.clone().addScaledVector(naarWater, -1.3); kolf.y = Z.stokVoet.y + 0.04;
        hengel.buig(Z.beet ? 0.3 + Math.sin(Z.t * 10) * 0.08 : 0.05); top = hengel.leg(kolf, steun.clone().sub(kolf).normalize()); }
      const p = lijn.geometry.attributes.position, eind = Z.aasPunt.clone().setY(Z.beet ? -0.02 : 0.0);
      for (let i = 0; i < 14; i++) { const f = i / 13, q = top.clone().lerp(eind, f); q.y -= Math.sin(f * Math.PI) * (Z.beet ? 0.05 : 0.7); p.setXYZ(i, q.x, q.y, q.z); } p.needsUpdate = true;
      // het aas op de bodem: wat er langs komt (meerval, brasem, karper) kan het pakken
      const res = aas.stap(dt, vb.lijst, { x: Z.aasPunt.x, z: Z.aasPunt.z }, Z.bodem - 0.3, Z.bodem);
      if (res.pakt && !Z.beet) { Z.beet = res.pakt; Z.beetT = 0; }
      if (Z.beet) { Z.beetT += dt; Z.piepT -= dt; if (Z.piepT <= 0) { geluid.speel("beetmelder", { gain: 0.9, rate: tussen(0.98, 1.04) }); Z.piepT = Z.beet.soort === "Meerval" ? tussen(0.08, 0.14) : tussen(0.3, 0.6); } if (Z.beetT > 8) Z.beet = null; }
    },
  };
}
