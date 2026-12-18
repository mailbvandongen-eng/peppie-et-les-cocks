// Losse spullen met echte natuurkunde (cannon-es, MIT; lib/cannon-es.js): stoelen, emmers, het krukje, de Curver-box, de
// prullenbak, tafeltjes. Je kunt ze oppakken, dragen, neerzetten, opstapelen, verschuiven (je duwt ze opzij als je ertegenaan
// loopt, je loopt niet meer vast) en het water in gooien: daar drijven ze (stoelen, emmers, de box) of zinken ze.
// Een schop of klap geeft ze een zet. De grond is een hoogteveld van het terrein, de steigers zijn vaste planken.
import * as THREE from "three";
import { V, afstandXZ } from "./wiskunde.js";
import * as CANNON from "../lib/cannon-es.js";

const LOS = new Set(["krat", "kunststofstoel", "klapstoel", "adirondack", "rotanstoel", "tafeltje", "emmer", "krukje", "curver", "prullenbak", "kuipfauteuil"]);
const TERUG_S = 6;   // (hotfix 13-12) zoveel seconden in de Lot, dan staat een los ding weer op zijn eigen plek
const DRIJFT = new Set(["kunststofstoel", "klapstoel", "adirondack", "rotanstoel", "tafeltje", "emmer", "krukje", "curver", "prullenbak", "kuipfauteuil"]);
const GEWICHT = { krat: 11, kunststofstoel: 3, klapstoel: 4, adirondack: 12, rotanstoel: 6, tafeltje: 2.5, emmer: 1, krukje: 2, curver: 2.5, prullenbak: 4, kuipfauteuil: 5 };   // kuipfauteuil: holle gegoten kunststof, ± 5 kg (lokaal 1-12)

/** meubels = dom.meubels ({ g, soort }); W = de wereld; dom = het domein; scene. Geeft het fysica-object. */
export function maakFysica({ meubels, W, dom, scene, geluid }) {
  const wereld = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
  wereld.broadphase = new CANNON.SAPBroadphase(wereld); wereld.allowSleep = true;
  wereld.defaultContactMaterial.friction = 0.45; wereld.defaultContactMaterial.restitution = 0.08;
  const dingen = [];
  /** Zet een los meubel bij het begin echt op de vloer (W.vloer: steiger, tegels, gras). Het lichaam slaapt tot je het aanraakt, dus waar het hier staat,
   *  blijft het staan. Op het gras (de wal) kantelt het mee met de helling, op steiger en tegels staat het recht; dan zo hoog dat geen poot erdoor zakt.
   *  Eerst stond elk meubel op de grashoogte van zijn midden: door de tegels, en op de wal met de poten aan de hoge kant in het gras. (lokaal 1-12) */
  function zetOpVloer(g, lok, maat, pos, q) {
    if (V(0, 1, 0).applyQuaternion(g.quaternion).y < 0.5) { q.copy(g.quaternion); return; }   // omgevallen neergezet (de kuipfauteuil op zijn kop): zo laten liggen (lokaal 1-12)
    const yaw = new THREE.Euler().setFromQuaternion(g.quaternion, "YXZ").y, qy = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), c = Math.cos(yaw), s = Math.sin(yaw), hx = maat.x / 2, hz = maat.z / 2;
    const punt = (a, b) => { const lx = lok.x + a * hx, lz = lok.z + b * hz; return [pos.x + lx * c + lz * s, pos.z - lx * s + lz * c]; };
    const h = {}; let gras = true; for (const a of [-1, 0, 1]) for (const b_ of [-1, 0, 1]) { const [x, z] = punt(a, b_); h[a + "," + b_] = W.vloer(x, z); if (W.opSteiger(x, z) != null || dom.opVlak?.(x, z) != null || W.inWater(x, z)) gras = false; }
    let tilt = new THREE.Quaternion();
    if (gras) { const kant = (k, as) => [-1, 0, 1].reduce((t, j) => t + (as === "x" ? h[k + "," + j] : h[j + "," + k]), 0) / 3, klem = (v) => Math.max(-0.6, Math.min(0.6, v));
      const sx = (kant(1, "x") - kant(-1, "x")) / (2 * hx), sz = (kant(1, "z") - kant(-1, "z")) / (2 * hz); tilt.setFromEuler(new THREE.Euler(klem(-Math.atan(sz)), 0, klem(Math.atan(sx)), "XYZ")); }
    g.quaternion.copy(qy).multiply(tilt);
    let y = -Infinity; for (const a of [-1, 0, 1]) for (const b_ of [-1, 0, 1]) { const v = V(lok.x + a * hx, lok.y - maat.y / 2, lok.z + b_ * hz).applyQuaternion(g.quaternion); y = Math.max(y, W.vloer(pos.x + v.x, pos.z + v.z) - v.y); }
    pos.y = y; g.position.copy(pos); q.copy(g.quaternion); g.updateMatrixWorld(true); }
  // de losse spullen: uit hun groep in de wereld zetten, met een doos om hun vorm
  const b = new THREE.Box3(), maat = V(), mid = V(), q = new THREE.Quaternion();
  for (const m of meubels) {
    if (!LOS.has(m.soort)) continue;
    const g = m.g; g.updateMatrixWorld(true);
    const model = g.children[g.children.length - 1]; b.setFromObject(model); if (b.isEmpty()) continue;
    // de maat in de eigen assen van het meubel (zonder draaiing): even recht zetten om te meten
    const pos = g.getWorldPosition(V()); g.getWorldQuaternion(q);
    scene.attach(g); const qOud = g.quaternion.clone(); g.quaternion.identity(); g.updateMatrixWorld(true); b.setFromObject(model); b.getSize(maat); b.getCenter(mid); g.quaternion.copy(qOud); g.updateMatrixWorld(true);
    const half = new CANNON.Vec3(Math.max(0.05, maat.x / 2), Math.max(0.05, maat.y / 2), Math.max(0.05, maat.z / 2));
    const lok = mid.clone().sub(g.position);   // het midden van de doos t.o.v. de oorsprong van het meubel (onderkant)
    zetOpVloer(g, lok, maat, pos, q);
    const body = new CANNON.Body({ mass: GEWICHT[m.soort] ?? 3, shape: new CANNON.Box(half), linearDamping: 0.15, angularDamping: 0.3, allowSleep: true, sleepSpeedLimit: 0.15, sleepTimeLimit: 0.6 });
    body.shapeOffsets[0].set(lok.x, lok.y, lok.z);
    body.position.set(pos.x, pos.y + 0.002, pos.z); body.quaternion.set(q.x, q.y, q.z, q.w);
    wereld.addBody(body); body.sleep();
    dingen.push({ g, soort: m.soort, id: `${m.soort}-${dingen.filter((d) => d.soort === m.soort).length}`, start: pos.clone(), startQ: q.clone(), body, half, lok, drijft: DRIJFT.has(m.soort), nat: false });   // lok: het midden van de doos t.o.v. de oorsprong (lokaal 1-12)
  }
  // de vaste ondergrond: de dekken van de steigers (planken als dozen) en het terrein rond de spullen (hoogteveld)
  for (const s of dom.steigers) for (const stuk of s.stukken) { const dek = stuk.children[0], p = dek.geometry.parameters; dek.updateMatrixWorld(true);
    const body = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(p.width / 2, p.height / 2, p.depth / 2)) }); const wp = dek.getWorldPosition(V()), wq = dek.getWorldQuaternion(new THREE.Quaternion());
    body.position.set(wp.x, wp.y, wp.z); body.quaternion.set(wq.x, wq.y, wq.z, wq.w); wereld.addBody(body); }
  // de tegelrand en het terras van het zwembad, het stenen terras en de treden van de trap (dom.vlakken): vaste dozen met de bovenkant op hun hoogte, in de
  // assen van het domein. Eerst kende de natuurkunde alleen het gras, en zakte wat je daar neerzette of wat erop viel 6-11 cm door de tegels. (lokaal 1-12)
  const qDom = dom.groep.getWorldQuaternion(new THREE.Quaternion());
  for (const [x0, z0, x1, z1, top] of dom.vlakken ?? []) { const c = dom.wereld((x0 + x1) / 2, top - 0.3, (z0 + z1) / 2), body = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3((x1 - x0) / 2, 0.3, (z1 - z0) / 2)) });
    body.position.set(c.x, c.y, c.z); body.quaternion.set(qDom.x, qDom.y, qDom.z, qDom.w); wereld.addBody(body); }
  if (dingen.length) {
    // het gras als hoogteveld, fijn genoeg (30 cm) om de wal te volgen; onder de vlakken en steigers ligt het een eind onder hun bovenkant, zodat daar de dozen gelden
    // (Bob 1-12) overal kunnen neerleggen: de grond onder het hele erf (eerst alleen 14 m rond de spullen; verder weg viel wat je neerzette erdoorheen)
    const hoeken = dom.erf ? [[-62, -112], [52, -112], [-62, 26], [52, 26]].map(([x, z]) => dom.wereld(x, 0, z)) : [];
    const xs = [...dingen.map((d) => d.body.position.x), ...hoeken.map((q) => q.x)], zs = [...dingen.map((d) => d.body.position.z), ...hoeken.map((q) => q.z)], R = 14, S = hoeken.length ? 0.45 : 0.3;
    const x0 = Math.min(...xs) - R, x1 = Math.max(...xs) + R, z0 = Math.min(...zs) - R, z1 = Math.max(...zs) + R, nx = Math.ceil((x1 - x0) / S) + 1, nz = Math.ceil((z1 - z0) / S) + 1;
    const gras = (x, z) => { const h = Math.max(-4, W.hoogte(x, z)), op = W.opSteiger(x, z) ?? dom.opVlak?.(x, z); return op == null ? h : Math.min(h, op - 0.12); };
    const data = []; for (let i = 0; i < nx; i++) { const rij = []; for (let j = 0; j < nz; j++) rij.push(gras(x0 + i * S, z1 - j * S)); data.push(rij); }
    const veld = new CANNON.Body({ mass: 0, shape: new CANNON.Heightfield(data, { elementSize: S }) });
    veld.quaternion.setFromEuler(-Math.PI / 2, 0, 0); veld.position.set(x0, 0, z1); wereld.addBody(veld);
  }
  // drijven: in elke rekenstap een opwaartse kracht naar hoe diep het ding in het water ligt (Archimedes, met een dichtheid
  // zodat hij met ± een derde onder water drijft), plus de stroming die hem langzaam meeneemt
  const op = new CANNON.Vec3(), stroom = new CANNON.Vec3();
  wereld.addEventListener("preStep", () => { for (const d of dingen) { if (!d.nat || d === vast || !d.drijft) continue; const bp = d.body.position, h = d.half.y * 2 + 0.02;
    const peil = d.badPeil ?? 0.02, onder = Math.max(0, Math.min(1, (peil - bp.y + h * 0.5) / h)); op.set(0, d.body.mass * 9.82 * 2.8 * onder, 0); d.body.applyForce(op); if (d.badPeil == null) { stroom.set(0.12 * d.body.mass, 0, 0.04 * d.body.mass); d.body.applyForce(stroom); } } });   /* (Bob 3-12) in het zwembad: drijven op het waterpeil van het bad, zonder stroming */
  // (17-12) een vast lichaam rekent zijn omhullende doos (AABB) uit bij het maken, toen het nog in de oorsprong stond, en daarna nooit meer: de vlakken
  // (tegels, vloeren) en de dekken lagen voor de botsingen dus allemaal in de oorsprong en wat erop viel, zakte erdoor tot op het gras eronder. Nu op hun plek.
  for (const b_ of wereld.bodies) if (b_.mass === 0) b_.updateAABB();
  // jij: een onzichtbare zuil die de spullen opzij duwt
  const jij = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC, shape: new CANNON.Cylinder(0.3, 0.3, 1.7, 10) }); wereld.addBody(jij);
  // (Bob 1-12) wat je ergens neerlegt, blijft daar liggen, ook na herladen: de plek van elk verplaatst ding in de browser bewaard
  const BEWAAR = "peppie-spullen-v1", leg = (d, w) => { d.body.position.set(w[0], w[1], w[2]); d.body.quaternion.set(w[3], w[4], w[5], w[6]); d.g.position.set(w[0], w[1], w[2]); d.g.quaternion.set(w[3], w[4], w[5], w[6]); d.body.velocity.setZero(); d.body.angularVelocity.setZero(); d.body.sleep(); };
  try { const b = JSON.parse(localStorage.getItem(BEWAAR) ?? "{}"); for (const d of dingen) if (b[d.id]) leg(d, b[d.id]); } catch {}
  let bewaarT = 0; const bewaar = () => { const b = {}; for (const d of dingen) { if (d === vast || !d.start || d.id == null) continue;   /* (Bob 6-12, fouten.log) de reddingsboei van de badmeester (en wat later bij de dingen komt) heeft geen beginplek: niet bewaren; eerst brak dit de beeldlus (het beeld bevroor) */ const p = d.body.position, q = d.body.quaternion; if (afstandXZ(p, d.start) > 0.3 || Math.abs(p.y - d.start.y) > 0.3) b[d.id] = [p.x, p.y, p.z, q.x, q.y, q.z, q.w].map((v) => +v.toFixed(3)); }
    try { localStorage.setItem(BEWAAR, JSON.stringify(b)); } catch {} };
  let vast = null; const vorige = V();

  const f = {
    dingen,
    get vast() { return vast; },
    /** Het dichtstbijzijnde losse ding binnen bereik (vóór je). */
    dichtste(p, yaw, r = 1.3) { let best = null, bd = r; const fx = Math.sin(yaw), fz = Math.cos(yaw);
      for (const d of dingen) { if (d === vast) continue; const dx = d.body.position.x - p.x, dz = d.body.position.z - p.z, l = Math.hypot(dx, dz); const maatL = l - ((dx * fx + dz * fz) / (l || 1)) * 0.3; if (maatL < bd && Math.abs(d.body.position.y - p.y) < 1.4) { bd = maatL; best = d; } } return best; },
    pak(d) { vast = d; f.voor = null; d.body.type = CANNON.Body.KINEMATIC; d.body.velocity.setZero(); d.body.angularVelocity.setZero(); d.body.collisionResponse = false; },
    /** Waar hangt wat je draagt: laag voor je, dicht tegen je lijf (een vol krat hangt op heuphoogte). haal (0..1) = uithalen voor een worp met twee
     *  handen: het ding komt omhoog naar je borst en iets naar je toe. Ook gebruikt door de armen, zodat de handen nooit een beeld achterlopen. (lokaal 30-11) */
    haal: 0,
    /** voor = hoe ver het lijf op die hoogte naar voren steekt (gemeten door wie draagt, main.js stapVrij); de dichte kant van het ding komt daar. (lokaal 1-12) */
    voor: null,
    draagPlek(p, yaw, midden = false) { if (!vast) return null; const h = f.haal, af = (f.voor ?? 0.2 - 0.05 * h) + vast.half.z, s = Math.sin(yaw), c = Math.cos(yaw), l = midden ? { x: 0, z: 0 } : vast.lok ?? { x: 0, z: 0 };   /* het midden van de doos op af vóór je, de oorsprong van het ding daar vandaan (lokaal 1-12) */
      return V(p.x + s * af - (c * l.x + s * l.z), p.y + (vast.draagY ?? Math.max(0.62, 1.0 - vast.half.y * 2)) + 0.3 * h,   /* draagY: een eigen draaghoogte (de reddingsboei, main.js; lokaal 2-12) */ p.z + c * af - (-s * l.x + c * l.z)); },
    /** Neerzetten (zacht, vóór je) of gooien (met vaart). */
    laatLos(gooi, yaw) { const d = vast; if (!d) return; vast = null; d.body.type = CANNON.Body.DYNAMIC; d.body.collisionResponse = true; d.body.wakeUp();
      const fx = Math.sin(yaw), fz = Math.cos(yaw);
      if (gooi) { const k = 7 / Math.sqrt(d.body.mass); d.body.velocity.set(fx * k, 3.2, fz * k); d.body.angularVelocity.set(fz * 1.5 + (Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 1, -fx * 1.5 + (Math.random() - 0.5) * 1.5);   /* met twee handen van de borst geduwd: hij kantelt rustig voorover in plaats van wild te tollen (lokaal 30-11) */ geluid?.speel("zwiep", { gain: 0.6 }); }
      else d.body.velocity.set(0, -0.3, 0); },
    /** Een zet (een schop of een klap) vanaf p in richting r. */
    duw(p, r, kracht = 1, bereik = 1.3) { for (const d of dingen) { if (d === vast) continue; const dx = d.body.position.x - p.x, dz = d.body.position.z - p.z, l = Math.hypot(dx, dz); if (l > bereik || (dx * r.x + dz * r.z) / (l || 1) < 0.2) continue;
        if (d.body.type === CANNON.Body.KINEMATIC) d.body.type = CANNON.Body.DYNAMIC;   /* (Bob 6-12) een stoel van de steigertalk staat kinematisch: met een zet zou hij eeuwig doorschuiven */ d.body.wakeUp(); const k = (6 * kracht) / Math.sqrt(d.body.mass); d.body.velocity.set(r.x * k, 2 * kracht, r.z * k); d.body.angularVelocity.set((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 5); } },
    /** dt; speler = { pos (voeten), yaw }. hand: waar je iets vasthoudt (vóór je borst). */
    stap(dt, speler) {
      const p = speler.pos; jij.collisionResponse = !speler.geen; jij.position.set(p.x, p.y + 0.85, p.z); jij.velocity.set((p.x - vorige.x) / Math.max(dt, 1e-3), 0, (p.z - vorige.z) / Math.max(dt, 1e-3)); vorige.copy(p);
      if (vast) { const q = f.draagPlek(p, speler.yaw); vast.body.position.set(q.x, q.y, q.z); vast.body.quaternion.setFromEuler(0, speler.yaw, 0); }
      // nat of droog (de drijfkracht zelf werkt in elke rekenstap, zie preStep hieronder)
      for (const d of dingen) { if (d === vast) continue; const bp = d.body.position, bad = W.zwem?.inBad?.(V(bp.x, bp.y, bp.z), 0.1) ? W.zwem.peil : null, nat = bad != null ? bp.y < bad + 0.15 : W.inWater(bp.x, bp.z) && bp.y < 0.15; d.badPeil = bad;   /* het zwembad telt ook als water (Bob 3-12: er ligt geen onzichtbare tegelvloer meer over het bad) */
        if (nat && !d.nat) { d.nat = true; d.body.allowSleep = false; d.body.wakeUp(); d.body.linearDamping = 0.55; d.body.angularDamping = 0.6; if (d.body.velocity.y < -1.5 && !(d.plonsT > 0)) { geluid?.plons?.(Math.min(1, -d.body.velocity.y / 8)); d.plonsT = 3; } }   /* (hotfix 13-12) één plons, niet bij elk op en neer */
        else if (!nat && d.nat && bp.y > 0.3 && (bad != null || !W.inWater(bp.x, bp.z) || bp.y > 2)) {   /* (hotfix 13-12) boven de Lot even omhoog gestuiterd: nog steeds nat (anders telkens een nieuwe plons) */ d.nat = false; d.body.allowSleep = true; d.body.linearDamping = 0.15; d.body.angularDamping = 0.3; } }
      // (hotfix 13-12, Bob: "wat in het water valt, stuitert heen en weer en drijft de verkeerde kant op") Wat in de Lot ligt (niet in het zwembad),
      // staat na TERUG_S seconden weer op zijn eigen plek, stil. Niet: wat je vasthoudt, een stoel met iemand erin (src/stoelwater.js), wat geen
      // eigen plek heeft (de reddingsboei van de badmeester). Boten, mensen en dieren zijn geen losse dingen en doen dus niet mee.
      for (const d of dingen) { if (d.plonsT > 0) d.plonsT -= dt; if (d === vast || !d.start || !d.nat || d.badPeil != null || W.stoelWater?.stoelBezig?.(d)) { d.natT = 0; continue; }
        if ((d.natT = (d.natT ?? 0) + dt) < TERUG_S) continue; d.natT = 0; d.nat = false; d.body.allowSleep = true; d.body.linearDamping = 0.15; d.body.angularDamping = 0.3;
        const s = d.start, q0 = d.startQ ?? { x: 0, y: 0, z: 0, w: 1 }; leg(d, [s.x, s.y + 0.002, s.z, q0.x, q0.y, q0.z, q0.w]); d.gemeld = false; d.terugGezet = (d.terugGezet ?? 0) + 1; }
      wereld.step(1 / 60, dt, 3);
      for (const d of dingen) { const bp = d.body.position, bq = d.body.quaternion; d.g.position.set(bp.x, bp.y, bp.z); d.g.quaternion.set(bq.x, bq.y, bq.z, bq.w); }
      if ((bewaarT -= dt) <= 0) { bewaarT = 3; bewaar(); }
      // samen spelen (Bob 1-12): wat jij verplaatst (oppakken, neerzetten, gooien, schoppen, opzij duwen), meld je als het weer stilligt
      for (const d of dingen) { if (d === vast) continue; const wakker = d.body.sleepState !== CANNON.Body.SLEEPING; if (wakker && !d.vanAnder) d.gemeld = false; if (!wakker && d.gemeld === false) { d.gemeld = true; const p = d.body.position, q = d.body.quaternion; f.opVerplaatst?.(d.id, [p.x, p.y, p.z, q.x, q.y, q.z, q.w]); } if (!wakker) d.vanAnder = false; }
    },
    /** Samen spelen: een ander legde dit ding hier (w = [x, y, z, qx, qy, qz, qw]). */
    zetVanAnder(id, w) { const d = dingen.find((x) => x.id === id); if (!d || d === vast || !Array.isArray(w) || w.length < 7) return false; leg(d, w); d.vanAnder = true; d.gemeld = true; return true; },
    opVerplaatst: null,
    /** (Bob 6-12) meld nu waar dit ding staat (samen spelen), ook als het niet wakker was (de steigertalk zet de stoelen in een rij). */
    meld(d) { const p = d.body.position, q = d.body.quaternion; d.gemeld = true; f.opVerplaatst?.(d.id, [p.x, p.y, p.z, q.x, q.y, q.z, q.w]); },
    /** Wat niet meer op zijn eigen plek staat (voor de zoekknop): [{ pos, soort }]. */
    verplaatst() { return dingen.filter((d) => d !== vast && d.start && afstandXZ(d.body.position, d.start) > 1).map((d) => ({ pos: d.g.position, soort: d.soort })); },
    /** (17-12, Pauls spullen) Een los ding dat na het begin bijkomt: g staat al op zijn plek (in de scene of in het domein). soort = de naam (ook voor
     *  het bewaren: soort-n), massa in kg, drijft, bol = straal (een bal rolt: een bol in plaats van een doos). Het slaapt tot je het aanraakt;
     *  een eerder bewaarde plek (je legde het ergens anders neer) gaat voor. Geeft het ding (zoals in dingen). */
    voegToe(g, { soort, massa = 1, drijft = false, bol = null } = {}) {
      g.updateMatrixWorld(true); const pos = g.getWorldPosition(V()), q = g.getWorldQuaternion(new THREE.Quaternion());
      scene.attach(g); const qOud = g.quaternion.clone(); g.quaternion.identity(); g.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(g), maat = bb.getSize(V()), mid = bb.getCenter(V()); g.quaternion.copy(qOud); g.updateMatrixWorld(true);
      const half = bol ? new CANNON.Vec3(bol, bol, bol) : new CANNON.Vec3(Math.max(0.012, maat.x / 2), Math.max(0.012, maat.y / 2), Math.max(0.012, maat.z / 2)), lok = mid.sub(g.position);
      const body = new CANNON.Body({ mass: massa, shape: bol ? new CANNON.Sphere(bol) : new CANNON.Box(half), linearDamping: bol ? 0.08 : 0.15, angularDamping: bol ? 0.15 : 0.3, allowSleep: true, sleepSpeedLimit: 0.15, sleepTimeLimit: 0.6 });
      body.shapeOffsets[0].set(lok.x, lok.y, lok.z); body.position.set(pos.x, pos.y + 0.002, pos.z); body.quaternion.set(q.x, q.y, q.z, q.w); wereld.addBody(body); body.sleep();
      const d = { g, soort, id: `${soort}-${dingen.filter((x) => x.soort === soort).length}`, start: pos.clone(), startQ: q.clone(), body, half, lok, drijft, nat: false, bol: !!bol };
      dingen.push(d); try { const b_ = JSON.parse(localStorage.getItem(BEWAAR) ?? "{}"); if (b_[d.id]) leg(d, b_[d.id]); } catch {}
      return d; },
    /** (17-12) Een vaste plank onder losse spullen die op een tafel of aanrecht staan (anders vielen ze erdoorheen als je ertegen liep): een dunne doos met de
     *  bovenkant op p.y, midden p (wereld), yaw, halve maten hx en hz. */
    steun(p, yaw, hx, hz) { const body = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(hx, 0.02, hz)) }); body.position.set(p.x, p.y - 0.02, p.z); body.quaternion.setFromEuler(0, yaw, 0); body.updateAABB(); wereld.addBody(body); return body; },
    /** Alles terug op zijn eigen plek (voor de tests). */ __terug() { for (const d of dingen) { if (!d.start) continue; d.body.position.set(d.start.x, d.start.y, d.start.z); d.body.sleep(); } try { localStorage.removeItem(BEWAAR); } catch {} },
  };
  return f;
}
