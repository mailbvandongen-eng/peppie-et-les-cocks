// Voeren met de voerschep (S11) en halibut over de pellets in de grote zwarte bak (S17). (lokaal, 1-12)
// Zie tools/basis/onderzoek-voeren.md en onderzoek-halibut-en-omscheppen.md.
// - Voeren: een onderhandse zwaai met één hand (de arm als een slinger langs het lijf naar achteren en naar voren); de pellets
//   vertrekken met de snelheid van het bakje zelf op het moment van loslaten. Sta je bij de zwarte bak en zit er voer in, dan
//   schep je eerst uit de bak. Vervangt de bovenhandse worp (OverhandThrow).
// - Bak vullen: drie scheppen uit de zak in de zwarte bak (de prullenbak op de middelste steiger, src/domein.js).
// - Halibut: het personage pakt de fles van het dek (greep uit de greepbank), houdt hem ondersteboven boven de bak en giet:
//   een dikke straal die een paar tellen doorloopt; de pellets worden donker en glimmend. Daarna zet hij de fles terug.
// - Omscheppen: met de schep een paar slagen door de bak, de vrije hand op de rand.
// Voorwerpen bewegen alleen in een hand (W.houd: de hand op de greep, modus "wereld" = het voorwerp staat waar de beweging het
// wil en de arm gaat erheen; kan de arm er niet bij, dan komt het voorwerp naar de hand: nooit zwevend).
import * as THREE from "three";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const tussen = (a, b) => a + Math.random() * (b - a);
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const glad = (t) => { t = klem(t); return t * t * (3 - 2 * t); };
const D2R = Math.PI / 180;
/** Waarde op tijd t langs sleutels [[t, w], ...], glad tussen twee sleutels. */
const langs = (k, t) => { if (t <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) { const [a, va] = k[i], [b, vb] = k[i + 1]; if (t <= b) return va + (vb - va) * glad((t - a) / (b - a)); } return k[k.length - 1][1]; };
const KLIP = { /* korte namen uit src/mensen.js CLIP */ staan: "Idle_Loop", lopen: "Walk_Loop", knielPak: "PickUp_Kneeling", gieten: "Farm_Watering" };
const SCHEP = "spullen/voerschep.glb", FLES = "aas/halibut-dynamite-open.glb";

// De zwaai (s, graden): de arm (schouder → handpalm) draait als een slinger; phi = hoek van de arm met de loodlijn (+ = naar voren),
// alfa = de pols (de stand van de schep t.o.v. dwars op de arm; + = het bakje omhoog). Loslaten als de arm 18° voor het lijf is (het bakje gaat dan ± 40° omhoog),
// op het snelste moment van de zwaai; de pellets nemen de snelheid van het bakje mee.
const ZWAAI = { duur: 1.4, phi: [[0, 22], [0.4, -42], [0.78, 100], [1.4, 22]], alfa: [[0, -22], [0.4, 40], [0.56, 6], [0.62, -22], [0.8, -55], [1.4, -22]], romp: [[0, 0], [0.4, -14], [0.62, 8], [1.0, 0]], los: 18 };

export function maakVoeren({ scene, dom, W, geluid, zak, fles, schepM, schepRust, werp, pelMat }) {
  const midden = schepM.getObjectByName("schep-midden");
  // de bak: het losse meubel "prullenbak" (src/fysica.js); hij kan verplaatst worden, dus elke keer opnieuw kijken waar hij staat
  const bakDing = () => W.fys?.dingen?.find((d) => d.soort === "prullenbak");
  const bakG = bakDing()?.g;
  const LX = dom.wereld(1, 0, 0).sub(dom.wereld(0, 0, 0)).setY(0).normalize(), LZ = dom.wereld(0, 0, 1).sub(dom.wereld(0, 0, 0)).setY(0).normalize();
  const bak = { vol: 0, geweekt: 0, gemengd: 0 };
  const BAK = { bodem: 0.502, dik: 0.02, rand: 0.76, r: 0.197 };   // de zwarte zak in de bak: bodem op 50 cm, rand op 76 cm (gemeten in meubels/prullenbak.glb)
  /** Waar de bak is, of null als hij weg is (gedragen, omgevallen, in het water). */
  const bakInfo = () => { const d = bakDing(); if (!d || W.fys.vast === d) return null; const g = d.g; g.updateMatrixWorld(true); const c = g.getWorldPosition(V());
    if (V(0, 1, 0).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion())).y < 0.97 || W.inWater(c.x, c.z) && W.opSteiger(c.x, c.z) === null) return null;
    return { c, top: c.y + BAK.bodem + BAK.dik * bak.vol, rand: c.y + BAK.rand }; };

  // ---- wat je ziet in de bak: een laag pellets, losse bolletjes erop en (na het gieten) een plas halibut ----
  const laagMat = (pelMat ?? new THREE.MeshStandardMaterial({ color: "#7a3a1c" })).clone(); if (laagMat.map) { laagMat.map = laagMat.map.clone(); laagMat.map.wrapS = laagMat.map.wrapT = THREE.RepeatWrapping; laagMat.map.repeat.set(1.6, 1.6); laagMat.map.needsUpdate = true; }
  const laagKleur = laagMat.color.clone();
  const laag = new THREE.Mesh(new THREE.CircleGeometry(BAK.r, 28), laagMat); laag.rotation.x = -Math.PI / 2; laag.visible = false; laag.receiveShadow = true;
  const bolMat = new THREE.MeshStandardMaterial({ color: "#7a3a1c", roughness: 0.7 }), bolKleur = bolMat.color.clone();
  const NB = 80, bollen = new THREE.InstancedMesh(new THREE.SphereGeometry(0.011, 6, 5), bolMat, NB); bollen.count = 0;
  { const o = new THREE.Object3D(); for (let i = 0; i < NB; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * (BAK.r - 0.012); o.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); o.updateMatrix(); bollen.setMatrixAt(i, o.matrix); } }
  const vloeiMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.30, 0.05, 0.0), roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 });
  const plas = new THREE.Mesh(new THREE.CircleGeometry(1, 24), vloeiMat); plas.rotation.x = -Math.PI / 2; plas.visible = false;
  const inBak = new THREE.Group(); inBak.add(laag, bollen, plas); bakG?.add(inBak);
  function toonBak() {
    const y = BAK.bodem + BAK.dik * bak.vol; laag.visible = bak.vol > 0.01; laag.position.y = y; bollen.position.y = y + 0.004; bollen.count = Math.round(NB * klem(bak.vol));
    const donker = klem(bak.geweekt) * (0.55 + 0.45 * klem(bak.gemengd));   // gieten maakt donker waar het valt; omscheppen verdeelt het
    laagMat.color.copy(laagKleur).multiplyScalar(1 - 0.6 * donker); laagMat.roughness = 0.9 - 0.75 * donker; laagMat.metalness = 0.05 + 0.2 * donker;
    bolMat.color.copy(bolKleur).multiplyScalar(1 - 0.55 * donker); bolMat.roughness = 0.7 - 0.6 * donker;
    const pr = 0.03 + 0.12 * klem(bak.geweekt) * (1 - klem(bak.gemengd)); plas.visible = laag.visible && bak.geweekt > 0.02 && bak.gemengd < 0.98; plas.scale.set(pr, pr, 1); plas.position.y = y + 0.006; }
  toonBak();

  // ---- pellets in de schep, pellets die in de bak vallen, de straal halibut ----
  const pelGeo = new THREE.SphereGeometry(0.011, 6, 5), schepPel = new THREE.InstancedMesh(pelGeo, bolMat, 10); schepPel.count = 0; schepPel.frustumCulled = false; scene.add(schepPel);
  const val = new THREE.InstancedMesh(pelGeo, bolMat, 40); val.count = 0; val.frustumCulled = false; scene.add(val); const vallers = [];
  const NS = 260, straal = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6), vloeiMat, NS); straal.count = 0; straal.frustumCulled = false; scene.add(straal); const druppels = [];
  const tmp = new THREE.Object3D(), Y = V(0, 1, 0);

  // ---- de voorwerpen ----
  const flesRust = { parent: fles.parent, p: fles.position.clone(), q: fles.quaternion.clone() };
  { const dop = fles.getObjectByName("dop"); if (dop) fles.parent.attach(dop); }   // de dop ligt los naast de fles en blijft op het dek liggen
  schepM.updateMatrixWorld(true);
  const lok = (o, w) => o.worldToLocal(w.clone());
  const middenL = lok(schepM, midden.getWorldPosition(V()));
  const palmVan = (pad, item, terug) => { const g = W.grepen?.voorwerpen?.[pad]?.grepen?.find((x) => x.primair) ?? W.grepen?.voorwerpen?.[pad]?.grepen?.[0]; return g ? V().fromArray(g.palm.pos) : terug; };
  const mondL = V(0, 0.178, 0);
  const voer = { inHand: false, vol: false, bron: 0 };
  let act = null;
  let bakVast = null;   // (nr. 78) de bak staat stil zolang je hem vult: de bak met pellets schuif je niet weg als je ertegenaan staat (src/fysica.js duwt met een zuil van 30 cm)

  /** Zet een voorwerp in de wereld (houdt rekening met zijn ouder). */
  const zetW = (o, p, q) => { if (o.parent !== scene) scene.attach(o); o.position.copy(p); o.quaternion.copy(q); o.updateMatrixWorld(true); };
  /** De stand van de schep: d = van de steel naar het bakje, op = de open kant; het punt pt (wereld) is het bakje (wat = "bak") of de handpalm ("greep"). */
  function schepStand(pt, d, op, wat = "greep", rol = 0) {
    const X = d.clone().normalize().negate(), Yl = op.clone().addScaledVector(X, -op.dot(X)).normalize(); if (rol) Yl.applyAxisAngle(X, rol);
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Yl, V().crossVectors(X, Yl)));
    const l = wat === "bak" ? middenL : palmVan(SCHEP, schepM, schepM.getObjectByName("greep").position);
    return { p: pt.clone().sub(l.clone().applyQuaternion(q)), q };
  }
  /** Houd een voorwerp vast waar het nu staat (de arm gaat erheen; kan hij er niet bij, dan komt het voorwerp naar de hand). */
  const houdW = (m, item, pad, h, buig) => W.houd?.(m, item, pad, h, { modus: "wereld", trek: false, buig: buig ? { R: buig } : undefined });
  /** Houd een voorwerp in de hand zoals de beweging de hand zet; zonder grepen (?grepen=uit) aan het handbot. */
  function houdH(m, item, pad, h) {
    if (W.houd?.(m, item, pad, h)) return; const hb = m.object.getObjectByName("DEF-handR"); hb.updateMatrixWorld(true);
    const q = hb.getWorldQuaternion(new THREE.Quaternion()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, Math.PI)));
    zetW(item, hb.getWorldPosition(V()).sub(palmVan(pad, item, V()).applyQuaternion(q)), q); }
  const assen = (yaw) => ({ f: V(Math.sin(yaw), 0, Math.cos(yaw)), r: V(-Math.cos(yaw), 0, Math.sin(yaw)) });
  /** Voorover leunen uit de rug (graden); de mixer zet het bot elk beeld terug (mensen.js), dus dit geldt één beeld. */
  function leun(m, f, graden) { if (Math.abs(graden) < 0.5) return; const as = m.plek("DEF-spine001", V()), top = m.plek("DEF-upper_armL", V()).add(m.plek("DEF-upper_armR", V())).multiplyScalar(0.5), van = top.sub(as).normalize();
    m.buig("DEF-spine001", van, van.clone().multiplyScalar(Math.cos(graden * D2R)).addScaledVector(f, Math.sin(graden * D2R)).normalize()); }
  /** Romp om de lengteas draaien (graden, + = de rechterschouder naar voren). */
  function draaiRomp(m, r, graden) { if (Math.abs(graden) < 0.5) return; m.buig("DEF-spine001", r.clone(), r.clone().applyAxisAngle(Y, -graden * D2R)); }
  function houding(m, naam, tijd = null) { if (m.huidig !== KLIP[naam]) m.zet(naam, tijd == null ? 1 : 0, tijd ?? null); if (tijd != null && m.actie) { m.actie.timeScale = 0; m.actie.time = Math.min(tijd, m.actie.getClip().duration - 1e-3); } }
  const linksOpRand = (m, b, sterk) => { if (sterk < 0.01 || !b) return; const { f, r } = assen(act.yaw), p = b.c.clone().addScaledVector(f, -0.24).addScaledVector(r, -0.17).setY(b.rand + 0.06), h = m.plek("DEF-handL", V());
    m.arm("L", h.lerp(p, sterk), V(0, -1, 0).addScaledVector(r, -0.7)); };
  const elleboog = (r, f) => V(0, -1, 0).addScaledVector(f, -0.35).addScaledVector(r, 0.4);

  // ---------- de zwaai ----------
  /** De stand van de schep op tijd t van de zwaai, vanaf schouder sch (wereld). */
  function zwaaiStand(sch, f, r, t) {
    const phi = langs(ZWAAI.phi, t) * D2R, alfa = langs(ZWAAI.alfa, t) * D2R, a = f.clone().multiplyScalar(Math.sin(phi)).addScaledVector(Y, -Math.cos(phi)), p = phi + alfa;
    const greep = sch.clone().addScaledVector(r, 0.05 * act.k).addScaledVector(a, act.arm), d = f.clone().multiplyScalar(Math.cos(p)).addScaledVector(Y, Math.sin(p)), op = Y.clone().multiplyScalar(Math.cos(p)).addScaledVector(f, -Math.sin(p));
    return schepStand(greep, d, op); }
  /** De snelheid van het bakje op tijd t (uit de zwaai zelf, niet uit twee beelden: dan hangt hij niet af van hoe snel het spel loopt). */
  function zwaaiSnelheid(sp, t) { const { f, r } = assen(act.yaw), sch = sp.m.plek("DEF-upper_armR", V()), h = 0.004, b = (x) => { const s = zwaaiStand(sch, f, r, x); return middenL.clone().applyQuaternion(s.q).add(s.p); };
    return b(t + h).sub(b(t - h)).divideScalar(2 * h); }
  function zwaaiPose(sp, t, menging = 1, van = null) {
    const m = sp.m, { f, r } = assen(act.yaw);
    draaiRomp(m, r, langs(ZWAAI.romp, t));
    const s = zwaaiStand(m.plek("DEF-upper_armR", V()), f, r, t);
    if (van && menging < 1) { s.p.lerpVectors(van.p, s.p, menging); s.q.copy(van.q.clone().slerp(s.q, menging)); }
    zetW(schepM, s.p, s.q); houdW(m, schepM, SCHEP, "voeren", elleboog(r, f));
  }
  const schepNu = () => ({ p: schepM.getWorldPosition(V()), q: schepM.getWorldQuaternion(new THREE.Quaternion()) });
  const meet = (m) => { const a = m.plek("DEF-upper_armR", V()), b = m.plek("DEF-forearmR", V()), c = m.plek("DEF-handR", V()); return { arm: (a.distanceTo(b) + b.distanceTo(c)) * 0.96 + 0.06 * m.object.scale.x / 0.9945, k: m.object.scale.x / 0.9945 }; };

  /** Schep in de bak (of de zak): het bakje gaat schuin naar beneden in het voer, schept, en komt vol en vlak omhoog. */
  function schepUit(sp, u, plek, top, van) {
    const { f, r } = assen(act.yaw), b = plek.clone().setY(0).sub(V(sp.g.position.x, 0, sp.g.position.z)).normalize();
    const pitch = langs([[0, -10], [0.35, -50], [0.7, -40], [1, -5]], u) * D2R, d = b.clone().multiplyScalar(Math.cos(pitch)).addScaledVector(Y, Math.sin(pitch));
    const op = Y.clone().multiplyScalar(Math.cos(pitch)).addScaledVector(b, -Math.sin(pitch));
    const pos = plek.clone().setY(top + langs([[0, 0.3], [0.35, 0.0], [0.7, -0.005], [1, 0.25]], u)).addScaledVector(b, langs([[0, 0], [0.35, 0.07], [0.7, -0.06], [1, -0.05]], u));
    const s = schepStand(pos, d, op, "bak"); const w = glad(u / 0.25); if (van && w < 1) { s.p.lerpVectors(van.p, s.p, w); s.q.copy(van.q.clone().slerp(s.q, w)); }
    leun(sp.m, f, langs([[0, 0], [0.35, 18], [0.8, 14], [1, 4]], u)); zetW(schepM, s.p, s.q); houdW(sp.m, schepM, SCHEP, "voeren", elleboog(r, f));
  }

  /** Een reeks stappen: elke stap { duur, start(sp), stap(u, t, dt, sp), klaar(sp) → true = eerder klaar, eind(sp) }. */
  function begin(soort, stappen, sp) { const L = sp.loop; act = { soort, stappen, i: 0, t: 0, nieuw: true, yaw: L.yaw, eind: () => opruimen(false), ...meet(sp.m) }; }
  /** Eén opruimplek voor elke uitgang van een handeling (klaar, onderbroken, de speler gaat iets anders doen): de fles staat weer op zijn plek op het dek,
   *  en met schep = true gaat ook de schep terug bij de zak (wie niet meer vrij rondloopt, heeft hem niet in zijn hand). (lokaal 1-12: eerst bleef de
   *  halibut-fles soms in de lucht hangen, en de schep waar je hand was als je bijvoorbeeld in je boot stapte) */
  function opruimen(schep) {
    act = null;
    if (bakVast) { const d = bakVast; bakVast = null; if (W.fys?.vast !== d) { d.body.type = d.body.constructor.DYNAMIC; d.body.velocity.setZero(); d.body.angularVelocity.setZero(); d.body.wakeUp(); } }
    if (fles.parent !== flesRust.parent || !fles.position.equals(flesRust.p) || !fles.quaternion.equals(flesRust.q)) { flesRust.parent.attach(fles); fles.position.copy(flesRust.p); fles.quaternion.copy(flesRust.q); fles.updateMatrixWorld(true); }
    if (schep && (voer.inHand || schepM.parent !== schepRust)) legSchep();
  }
  function stapAct(dt, sp) {
    const s = act.stappen[act.i]; if (act.nieuw) { act.nieuw = false; s.start?.(sp); }
    act.t += dt; const u = s.duur ? klem(act.t / s.duur) : 0; s.stap?.(u, act.t, dt, sp);
    if ((s.duur && act.t >= s.duur) || s.klaar?.(sp)) { s.eind?.(sp); act.i++; act.t = 0; act.nieuw = true; if (act.i >= act.stappen.length) { const a = act; act = null; a.eind?.(sp); } }
  }
  /** Naar een plek lopen en daarna een kant op kijken. */
  /** Loopt de rechte lijn van p naar doel door de bak (binnen 40 cm van zijn midden), dan eerst naar een punt 70 cm opzij van de bak, aan de kant waar
   *  het dek is (lokaal 1-12: wie van het gras kwam om te scheppen, liep dwars door de bak naar de overkant). */
  function omBak(p, doel) { const b = bakInfo(); if (!b) return doel; const c = b.c, dx = doel.x - p.x, dz = doel.z - p.z, l = Math.hypot(dx, dz); if (l < 0.05) return doel;
    const ux = dx / l, uz = dz / l, t = klem((c.x - p.x) * ux + (c.z - p.z) * uz, 0, l), qx = p.x + ux * t - c.x, qz = p.z + uz * t - c.z; if (Math.hypot(qx, qz) > 0.4 || t >= l - 0.05) return doel;
    const ql = Math.hypot(qx, qz), zx = ql > 0.01 ? qx / ql : -uz, zz = ql > 0.01 ? qz / ql : ux;   // opzij: de kant waar de lijn al langs gaat, anders loodrecht
    for (const k of [1, -1]) { const o = V(c.x + zx * k * 0.7, 0, c.z + zz * k * 0.7); if (Math.hypot(o.x - p.x, o.z - p.z) > 0.1 && (W.opSteiger(o.x, o.z) != null || !W.inWater(o.x, o.z))) return o; }
    return doel; }
  /** Mag je hier staan: op een steiger of op de kant, niet boven het water (de bak staat op de hoek van de steiger; lokaal 2-12). */
  const TREDE = 0.45;   // hoogste trede die hij bij deze handelingen op- of afstapt: de lage steiger ligt 35 cm onder het verhoogde dek met de bak, het gras ± 57 cm (lokaal 2-12)
  const magStaan = (x, z, y) => (W.opSteiger(x, z) != null || !W.inWater(x, z)) && Math.abs(W.vloer(x, z) - y) < TREDE;
  const loopNaar = (doel, yaw) => [{ klaar(sp) { return Math.hypot(doel().x - sp.loop.pos.x, doel().z - sp.loop.pos.z) < 0.04 || (this.vast ?? 0) > 1; },
    stap(u, t, dt, sp) { const L = sp.loop, d = omBak(L.pos, doel()); let dx = d.x - L.pos.x, dz = d.z - L.pos.z; const l = Math.hypot(dx, dz), st = Math.min(l, 1.2 * dt); if (l < 1e-4) return;
      // de rechte weg gaat over het water (om de hoek van de steiger): een stukje opzij, en lukt dat niet, dan blijft hij staan (lokaal 2-12: "hij valt van de steiger")
      if (!magStaan(L.pos.x + dx / l * st, L.pos.z + dz / l * st, L.pos.y)) { const a = [0.5, -0.5, 1, -1, 1.5, -1.5].find((a) => magStaan(L.pos.x + (dx * Math.cos(a) + dz * Math.sin(a)) / l * st, L.pos.z + (dz * Math.cos(a) - dx * Math.sin(a)) / l * st, L.pos.y));
        if (a === undefined) { this.vast = (this.vast ?? 0) + dt; houding(sp.m, "staan"); vastHouden(sp); return; } [dx, dz] = [dx * Math.cos(a) + dz * Math.sin(a), dz * Math.cos(a) - dx * Math.sin(a)]; }
      L.pos.x += dx / l * st; L.pos.z += dz / l * st; L.pos.y = W.vloer(L.pos.x, L.pos.z); act.yaw = L.yaw = Math.atan2(dx, dz); houding(sp.m, l > 0.15 ? "lopen" : "staan"); vastHouden(sp); } },
    draai(yaw)];
  const draai = (yaw, duur = 0.4) => ({ duur, start() { this.y0 = act.yaw; }, stap(u, t, dt, sp) { const y = yaw(), dy = Math.atan2(Math.sin(y - this.y0), Math.cos(y - this.y0)); act.yaw = sp.loop.yaw = this.y0 + dy * glad(u); houding(sp.m, "staan"); vastHouden(sp); } });
  /** Tijdens lopen en draaien: wat je vasthebt blijft in je hand (de schep, of de fles tijdens het gieten). */
  const vastHouden = (sp) => { if (act?.fles) houdH(sp.m, fles, FLES, "vasthouden"); else if (voer.inHand) houdH(sp.m, schepM, SCHEP, "vasthouden"); };

  // ---------- 1. voeren ----------
  function voeren(sp) {
    const b = bakInfo(), uitBak = b && bak.vol > 0.05 && Math.hypot(b.c.x - sp.loop.pos.x, b.c.z - sp.loop.pos.z) < 1.3, yaw0 = sp.loop.yaw, st = [];
    if (uitBak && !voer.vol) st.push(draai(() => Math.atan2(b.c.x - sp.loop.pos.x, b.c.z - sp.loop.pos.z), 0.35),
      { duur: 1.1, start() { this.van = schepNu(); }, stap(u, t, dt, s) { schepUit(s, u, b.c, b.top, this.van); if (u > 0.7 && !voer.vol) { voer.vol = true; voer.bron = bak.geweekt * (0.55 + 0.45 * bak.gemengd); } } },
      draai(() => yaw0, 0.35));
    st.push({ duur: ZWAAI.duur, start() { this.van = schepNu(); this.vorig = null; voer.vol = true; },
      stap(u, t, dt, s) { zwaaiPose(s, t, glad(t / 0.3), this.van); const p = midden.getWorldPosition(V());
        if (!this.los && langs(ZWAAI.phi, t) >= ZWAAI.los && t > 0.4) { this.los = true; const tl = t - (langs(ZWAAI.phi, t) - ZWAAI.los) / 400, v = zwaaiSnelheid(s, tl); act.vLos = v.clone();
          for (let i = 0; i < 24; i++) werp(p.clone().add(V(tussen(-0.03, 0.03), tussen(0, 0.02), tussen(-0.03, 0.03))), v.clone().multiplyScalar(tussen(0.88, 1.08)).add(V(tussen(-0.35, 0.35), tussen(-0.25, 0.25), tussen(-0.35, 0.35))), voer.bron);
          voer.vol = false; geluid.speel("zwiep", { gain: 0.35, rate: 1.2 }); }
        this.vorig = p; } });
    if (!uitBak && !voer.vol) voer.bron = 0;
    begin("voeren", st, sp);
  }

  // ---------- 2. de bak vullen: drie scheppen uit de zak ----------
  function vullen(sp) {
    const b = bakInfo(), z = zak.getWorldPosition(V()), zakTop = (() => { const p = zak.getObjectByName("pellets"); const bb = new THREE.Box3().setFromObject(p ?? zak); return bb.max.y - 0.005; })();
    const plek = () => { const q = b.c.clone().lerp(z, 0.5); return q.addScaledVector(V().subVectors(z, b.c).setY(0).normalize().applyAxisAngle(Y, Math.PI / 2), -0.52); };   // tussen bak en zak, een halve meter ervoor
    const kijk = () => { const p = plek(), q = b.c.clone().lerp(z, 0.5); return Math.atan2(q.x - p.x, q.z - p.z); };
    // (nr. 78, Paul: "schep omkeren, nu ziet het er raar uit") vanaf de plek tussen zak en bak staat zijn schouder 70-90 cm van het midden van de bak:
    // de hand komt er niet bij. Dus met de volle schep een stap naar de bak: op armlengte (48 cm van het midden; de bak is ± 26 cm breed vanaf het midden,
    // de rand 76 cm hoog), aan de kant van de plek, met beide voeten op hetzelfde dek als de bak, en met zijn gezicht naar de bak. Eén keer gekozen.
    const P0 = plek(), y0 = W.vloer(b.c.x, b.c.z), TON = (() => { const c = b.c, d = V(P0.x - c.x, 0, P0.z - c.z); if (d.length() < 0.1) d.copy(LZ); d.normalize();
      const goed = (q) => [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]].every(([x, zz]) => W.opSteiger(q.x + x, q.z + zz) != null && Math.abs(W.vloer(q.x + x, q.z + zz) - y0) < 0.03) && !W.botst?.(q.x, q.z, c);
      for (const af of [0.48, 0.54]) for (let i = 0; i < 9; i++) { const q = c.clone().addScaledVector(d.clone().applyAxisAngle(Y, (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 10)), af); if (goed(q)) return q.setY(0); }
      return null; })();
    const st = [...loopNaar(plek, kijk)];
    for (let n = 0; n < 3; n++) { st.push(
      { duur: 1.4, start() { this.van = schepNu(); },   // door de knieën (PickUp_Kneeling tot halverwege) en uit de zak scheppen
        stap(u, t, dt, s) { houding(s.m, "knielPak", langs([[0, 0], [0.35, 0.55], [0.75, 0.55], [1, 0.1]], u)); s.m.mixer.update(0); schepUit(s, u, z, zakTop, this.van); if (u > 0.7) voer.vol = true; } },
      ...(TON ? loopNaar(() => TON, () => Math.atan2(b.c.x - TON.x, b.c.z - TON.z)) : []),
      { duur: 1.7, start() { this.van = schepNu(); },   // over de bak en echt omkeren (nr. 78): de open kant naar beneden, het bakje iets omlaag, twee tikjes, rustig terug
        stap(u, t, dt, s) { houding(s.m, "staan"); const bk = bakInfo() ?? b, { f, r } = assen(act.yaw), bb = bk.c.clone().sub(V(s.g.position.x, 0, s.g.position.z)).setY(0).normalize();
          // eerst (tot nr. 78) draaide hij hem in 0,25 s maar 137° om de steel en meteen terug, en vielen de pellets er al bij 80° uit: half gekanteld, nooit omgekeerd
          const rol = langs([[0, 0], [0.28, 0], [0.5, 2.75], [0.58, 2.95], [0.64, 2.7], [0.7, 2.95], [0.76, 2.75], [0.84, 2.85], [1, 0]], u), kiep = langs([[0, 0], [0.28, 0], [0.5, 0.4], [0.84, 0.4], [1, 0]], u);
          // en hij kwam er niet bij: het bakje moest boven het midden van de bak (schouder ± 77 cm ervan), dus hing de schep gewoon in zijn hand naast de bak.
          // Nu stapt hij eerst naar de bak (TON), leunt ernaartoe en houdt het bakje 11 cm boven de rand, precies boven het midden van de opening (lokaal 2-12: eerst 4 cm naar hem toe en 16 cm hoog: van opzij leek het boven de rand te hangen); reikt zijn arm niet, dan hooguit 12 cm terug.
          leun(s.m, bb, langs([[0, 0], [0.28, 20], [0.84, 20], [1, 6]], u));
          const d = bb.clone().multiplyScalar(Math.cos(kiep)).addScaledVector(Y, -Math.sin(kiep)), sch = s.m.plek("DEF-upper_armR", V()), greepL = palmVan(SCHEP, schepM, schepM.getObjectByName("greep").position);
          let pos = bk.c.clone().setY(bk.rand + 0.11), s_ = schepStand(pos, d, Y, "bak", rol);
          { const te = greepL.clone().applyQuaternion(s_.q).add(s_.p).distanceTo(sch) - act.arm * 0.95; if (te > 0) { pos.addScaledVector(bb, -Math.min(te, 0.12)); s_ = schepStand(pos, d, Y, "bak", rol); } }
          const w = glad(u / 0.28);
          // (nr. 78) niet s_.q.slerpQuaternions(van.q, s_.q, w): three doet eerst this.copy(van.q), dus bleef de schep de hele stap in zijn beginstand (nooit omgekeerd)
          s_.p.lerpVectors(this.van.p, s_.p, w); s_.q.copy(this.van.q.clone().slerp(s_.q, w)); zetW(schepM, s_.p, s_.q); houdW(s.m, schepM, SCHEP, "voeren", elleboog(r, f));
          if (rol > 2 && voer.vol) { voer.vol = false; const p = midden.getWorldPosition(V()); for (let i = 0; i < 18; i++) vallers.push({ p: p.clone().add(V(tussen(-0.03, 0.03), 0, tussen(-0.03, 0.03))), v: V(tussen(-0.2, 0.2), tussen(-0.3, 0.1), tussen(-0.2, 0.2)), n }); geluid.speel("pellets-bak", { gain: 0.4 }); } } });
      if (TON && n < 2) st.push(...loopNaar(plek, kijk)); }   // terug naar de zak voor de volgende schep
    st.push({ duur: 0.5, start() { this.van = schepNu(); }, stap(u, t, dt, s) { zwaaiPose(s, 0, glad(u), this.van); } });
    begin("vullen", st, sp);
    // de bak staat zolang vast (eerst schoof je hem bij het lopen naar je plek ± 80 cm weg: de doos in src/fysica.js is 60 × 66 cm, jij een zuil van 30 cm); opruimen() laat hem weer los
    { const d = bakDing(); if (d && W.fys.vast !== d) { bakVast = d; d.body.type = d.body.constructor.KINEMATIC; d.body.velocity.setZero(); d.body.angularVelocity.setZero(); } }
  }

  // ---------- 3. halibut gieten ----------
  function giet(sp) {
    const b = bakInfo(), F0 = () => flesRust.parent.localToWorld(flesRust.p.clone());
    // waar hij staat om de fles te pakken (PickUp_Kneeling: de rechterhand komt ± 48 cm voor en 8 cm rechts van de voeten; hij kijkt naar het water,
    // de fles staat daar op het dek) en waar hij giet (55 cm voor de bak, met zijn gezicht naar de bak)
    const pakYaw = () => Math.atan2(LZ.x, LZ.z);
    const pakPlek = () => { const { f, r } = assen(pakYaw()); return F0().addScaledVector(f, -0.48).addScaledVector(r, -0.08); };
    const gietYaw = () => { const p = sp.loop.pos; return Math.atan2(b.c.x - p.x, b.c.z - p.z); };
    const gietPlek = () => { const d = pakPlek().sub(b.c).setY(0); if (d.length() < 0.1) d.copy(LZ); return b.c.clone().addScaledVector(d.normalize(), 0.55).setY(0); };
    const pak = (op) => ({ duur: 1.93, start() { this.gepakt = !op; },
      stap(u, t, dt, s) { const m = s.m, T = t; houding(m, "knielPak", T); m.mixer.update(0); m.object.updateMatrixWorld(true);
        const w = op ? langs([[0.35, 0], [0.8, 1], [1.05, 1], [1.45, 0]], T) : langs([[0.35, 0], [0.8, 1], [1.05, 1], [1.45, 0]], T);
        if (!op && T >= 0.8 && !this.gelegd) { this.gelegd = true; act.fles = false; flesRust.parent.attach(fles); fles.position.copy(flesRust.p); fles.quaternion.copy(flesRust.q); fles.updateMatrixWorld(true); geluid.speel("fles-neer", { gain: 0.4 }); }
        if (op && T >= 0.8) act.fles = true;
        if (act.fles && !op && T > 0.45) { houdH(m, fles, FLES, "vasthouden"); const k = glad((T - 0.45) / 0.33), rp = F0(), rq = flesRust.parent.getWorldQuaternion(new THREE.Quaternion()).multiply(flesRust.q);   // de fles gaat met de hand naar zijn plek op het dek
          zetW(fles, fles.getWorldPosition(V()).lerp(rp, k), fles.getWorldQuaternion(new THREE.Quaternion()).slerp(rq, k)); houdW(m, fles, FLES, "vasthouden"); return; }
        if (act.fles) { houdH(m, fles, FLES, "vasthouden"); return; }
        if (w > 0) { const h0 = m.plek("DEF-handR", V()); if (op || !this.gelegd) houdW(m, fles, FLES, "vasthouden"); else W.houd?.(m, fles, FLES, "vasthouden", { modus: "wereld", trek: false, volg: false });   /* neergezet: de hand laat los, de fles blijft staan (eerst kwam hij mee als de arm er niet meer bij kon, en bleef hij in de lucht; lokaal 1-12) */ if (w < 1) { const { f, r } = assen(act.yaw); m.arm("R", h0.lerp(m.plek("DEF-handR", V()), w), elleboog(r, f)); } } } });
    const st = [...loopNaar(pakPlek, pakYaw), pak(true), ...loopNaar(gietPlek, gietYaw),
      { duur: 6.2, start() { this.mond0 = fles.localToWorld(mondL.clone()); this.puls = 0; },
        stap(u, t, dt, s) { const m = s.m, { f, r } = assen(act.yaw), bk = bakInfo() ?? b;
          houding(m, "gieten", langs([[0, 0], [0.7, 0.95], [5.6, 2.3], [6.2, 2.85]], t)); m.mixer.update(0); m.object.updateMatrixWorld(true);
          const kant = langs([[0, 0], [0.8, -138], [5.0, -138], [5.6, -128], [6.2, 0]], t) + (t > 0.8 && t < 5 ? Math.sin(t * 5) * 6 : 0), th = kant * D2R;
          const schud = t > 5.0 && t < 5.6 ? Math.sin((t - 5) * Math.PI * 6.7) * 0.04 : 0;
          const doel = bk.c.clone().addScaledVector(f, Math.cos(t * 2) * 0.08 - 0.03).addScaledVector(r, Math.sin(t * 2) * 0.08).setY(bk.rand + 0.17 + schud);
          const mond = this.mond0.clone().lerp(doel, langs([[0, 0], [0.8, 1], [5.6, 1], [6.2, 0]], t));
          // de fles om de voorwaartse as gekanteld (pronatie: de bovenkant naar links), de handpalm komt dan boven-links van de fles
          const a = Y.clone().multiplyScalar(Math.cos(th)).addScaledVector(r, Math.sin(th)), Xl = r.clone().multiplyScalar(-Math.cos(th)).addScaledVector(Y, Math.sin(th));   // x van de fles: −r gedraaid, de handpalm blijft aan de kant van de hand
          const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Xl, a, V().crossVectors(Xl, a)));
          leun(m, f, langs([[0, 0], [0.8, 12], [5.6, 12], [6.2, 0]], t)); m.object.updateMatrixWorld(true);
          zetW(fles, mond.clone().sub(mondL.clone().applyQuaternion(q)), q); houdW(m, fles, FLES, "gieten", V(0, -0.3, 0).addScaledVector(r, 1));
          linksOpRand(m, bk, langs([[0, 0], [0.8, 1], [5.6, 1], [6.2, 0]], t));
          // de straal: alleen als de fles verder dan 110° gekanteld is; met pulsen (klokken: lucht moet de fles in)
          const mw = fles.localToWorld(mondL.clone());
          if (-kant > 110 && t < 5.0) { this.puls += dt; const tempo = 150 * (0.55 + 0.45 * Math.abs(Math.sin(this.puls * Math.PI * 3.5)));
            for (let k = Math.floor((this.puls - dt) * tempo); k < Math.floor(this.puls * tempo); k++) druppels.push({ p: mw.clone().add(V(tussen(-0.004, 0.004), 0, tussen(-0.004, 0.004))), v: a.clone().multiplyScalar(0.45).add(V(tussen(-0.04, 0.04), 0, tussen(-0.04, 0.04))), bk });
            if (Math.floor((this.puls - dt) * 3.5) !== Math.floor(this.puls * 3.5)) geluid.speel("klokken", { gain: 0.5, rate: tussen(0.9, 1.1) }); }
          else if (t > 5.0 && t < 5.6 && Math.random() < dt * 12) druppels.push({ p: mw.clone(), v: a.clone().multiplyScalar(0.2), bk }); } },
      ...loopNaar(pakPlek, pakYaw), pak(false), draai(gietYaw, 0.6)];
    begin("giet", st, sp);
  }

  // ---------- 4. omscheppen ----------
  function omscheppen(sp) {
    // waar hij staat: 56 cm van de bak, aan jouw kant, maar met beide voeten op hetzelfde dek als de bak (lokaal 1-12: de bak staat op de hoek van het
    // verhoogde deel; kwam je van het gras of van opzij, dan lag die plek naast de steiger en stapte hij eraf). Eén keer gekozen, niet elk beeld opnieuw.
    const b = bakInfo(), P = (() => { const c = b.c, p = sp.loop.pos, d = V(p.x - c.x, 0, p.z - c.z), y0 = W.vloer(c.x, c.z); if (d.length() < 0.1) d.copy(LZ); d.normalize();
      const RING = [[0, 0], [0.32, 0], [-0.32, 0], [0, 0.32], [0, -0.32], [0.23, 0.23], [-0.23, 0.23], [0.23, -0.23], [-0.23, -0.23]];   // de voeten staan tot ± 30 cm van het midden (de achterste voet bij het voorover leunen; op beeld gezien 1-12)
      const opDek = (q) => RING.every(([x, z]) => W.opSteiger(q.x + x, q.z + z) != null && Math.abs(W.vloer(q.x + x, q.z + z) - y0) < 0.03) && !W.botst?.(q.x, q.z);
      for (const af of [0.56, 0.66, 0.76]) for (let i = 0; i < 16; i++) { const q = c.clone().addScaledVector(d.clone().applyAxisAngle(Y, (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 8)), af); if (opDek(q)) return q.setY(0); }
      // (lokaal 2-12) geen plek met de hele ring op het dek: dan toch met zijn midden op hetzelfde dek als de bak, nooit ernaast (eerst: zomaar 56 cm de kant van de speler op)
      for (let i = 0; i < 16; i++) { const q = c.clone().addScaledVector(d.clone().applyAxisAngle(Y, (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 8)), 0.56); if (W.opSteiger(q.x, q.z) != null && Math.abs(W.vloer(q.x, q.z) - y0) < 0.03) return q.setY(0); }
      return V(p.x, 0, p.z); })(), plek = () => P;
    const kijk = () => { const p = sp.loop.pos; return Math.atan2(b.c.x - p.x, b.c.z - p.z); };
    // (lokaal 2-12, Paul: "de beweging is niet netjes") Rustig roeren: hij staat stil (de Idle-beweging bevroren, geen gewieg), leunt licht voorover met zijn
    // linkerhand op de rand, en de schep gaat in de pellets: eerst 3 keer omscheppen (achterin insteken, door de pellets naar je toe trekken, iets optillen
    // en het bakje een halve slag omkeren), dan 3 rustige rondjes door de pellets. De hand blijft boven de rand aan zijn kant, zodat de steel altijd
    // óver de rand loopt en nooit door de wand (eerst: 5 snelle slagen met een steile/vlakke steel die door de wand van de bak stak).
    const IN = 0.7, SLAG = 1.8, N = 3, RONDJE = 2.0, NR = 3, UIT = 0.7, ROER = N * SLAG + NR * RONDJE;
    const st = [...loopNaar(plek, kijk), { duur: IN + ROER + UIT, start() { this.van = schepNu(); },
      stap(u, t, dt, s) { const m = s.m, { f, r } = assen(act.yaw), bk = bakInfo() ?? b, top = bk.top, c = bk.c; houding(m, "staan", 0.5); m.mixer.update(0);
        let B, rol = 0; const tt = t - IN;
        if (tt < 0) B = c.clone().addScaledVector(f, 0.08).setY(top + 0.12);
        else if (tt < N * SLAG) { const i = Math.floor(tt / SLAG), x = (tt % SLAG) / SLAG, ver = f.clone().applyAxisAngle(Y, (i - 1) * 0.45);
          B = c.clone().addScaledVector(ver, langs([[0, 0.1], [0.25, 0.11], [0.6, -0.07], [0.8, -0.04], [1, 0.1]], x)).setY(top + langs([[0, 0.08], [0.25, -0.008], [0.6, -0.004], [0.8, 0.07], [1, 0.08]], x));
          rol = langs([[0, 0], [0.62, 0], [0.8, 1.5], [1, 0]], x);
          if (x > 0.3 && x <= 0.3 + dt / SLAG) geluid.speel("pellets-roeren", { gain: 0.35, rate: tussen(0.9, 1.05) }); }
        else if (tt < ROER) { const w = (tt - N * SLAG) / RONDJE * Math.PI * 2; B = c.clone().addScaledVector(f, Math.cos(w) * 0.1).addScaledVector(r, Math.sin(w) * 0.1).setY(top - 0.005);
          if (Math.floor((tt - dt - N * SLAG) / RONDJE) !== Math.floor((tt - N * SLAG) / RONDJE)) geluid.speel("pellets-roeren", { gain: 0.3, rate: tussen(0.85, 1.0) }); }
        else B = c.clone().addScaledVector(f, 0.1).setY(top + langs([[0, 0], [1, 0.22]], (tt - ROER) / UIT));
        bak.gemengd = Math.max(bak.gemengd, klem(tt / ROER));
        const H = c.clone().addScaledVector(f, -0.32).setY(bk.rand + 0.32), d = B.clone().sub(H).normalize();   // de steel: van de hand (boven de rand aan zijn kant) naar het bakje
        const s_ = schepStand(B, d, Y, "bak", rol), w = glad(t / IN) * (1 - glad((t - IN - ROER) / UIT)); if (t < IN) { s_.p.lerpVectors(this.van.p, s_.p, glad(t / IN)); s_.q.copy(this.van.q.clone().slerp(s_.q, glad(t / IN))); }
        leun(m, f, 14 * w); m.object.updateMatrixWorld(true); zetW(schepM, s_.p, s_.q); houdW(m, schepM, SCHEP, "voeren", elleboog(r, f)); linksOpRand(m, bk, w); } },
      { duur: 0.5, start() { this.van = schepNu(); }, stap(u, t, dt, s) { zwaaiPose(s, 0, glad(u), this.van); } }];
    begin("om", st, sp);
  }

  // ---------- de schep pakken en neerleggen (zoals eerst: bij de zak) ----------
  function pakSchep() { voer.inHand = true; voer.vol = false; scene.attach(schepM); }
  // (Bob 1-12) de schep kun je overal neerleggen, en daar blijft hij liggen (ook na herladen): schepRust verhuist mee. Zonder plek: terug waar hij het laatst lag.
  const BEWAAR = "peppie-schep";
  function legSchep(pos = null) { voer.inHand = false; voer.vol = false;
    if (pos) { const l = dom.lokaal(V(pos.x, 0, pos.z)); schepRust.position.set(l.x, W.vloer(pos.x, pos.z), l.z); schepRust.rotation.y = Math.random() * 6.28; schepRust.updateMatrixWorld(true); try { localStorage.setItem(BEWAAR, JSON.stringify([l.x, schepRust.position.y, l.z, schepRust.rotation.y])); } catch {} uit.opVerplaatst?.("schep", [l.x, schepRust.position.y, l.z, schepRust.rotation.y]); }
    schepRust.add(schepM); schepM.position.set(0, 0, 0); schepM.rotation.set(0, 0, 0); }
  const uit = { opVerplaatst: null };   // samen spelen (Bob 1-12)
  const schepStart = schepRust.position.clone();   // de vaste plek bij de zak
  try { const b = JSON.parse(localStorage.getItem(BEWAAR) ?? "null"); if (b) { schepRust.position.set(b[0], b[1], b[2]); schepRust.rotation.y = b[3]; schepRust.updateMatrixWorld(true); } } catch {}

  return {
    get opVerplaatst() { return uit.opVerplaatst; }, set opVerplaatst(f) { uit.opVerplaatst = f; },
    /** Samen spelen: een ander legde de schep hier ([x, y, z, draai] in de assen van het domein). Wie hem vasthoudt, houdt hem. */
    zetSchepVanAnder(w) { if (voer.inHand || !Array.isArray(w) || w.length < 4) return false; schepRust.position.set(w[0], w[1], w[2]); schepRust.rotation.y = w[3]; schepRust.updateMatrixWorld(true); if (schepM.parent !== schepRust) { schepRust.add(schepM); schepM.position.set(0, 0, 0); schepM.rotation.set(0, 0, 0); } try { localStorage.setItem(BEWAAR, JSON.stringify(w)); } catch {} return true; },
    /** Ligt de schep ergens anders dan bij de zak? Dan de plek (voor de zoekknop). */
    schepWeg() { return schepM.parent === schepRust && schepRust.position.distanceTo(schepStart) > 0.5 ? schepM.getWorldPosition(V()) : null; },
        bak, voer, get bezig() { return act?.soort ?? null; }, get act() { return act; }, bakInfo, delen: { fles, schep: schepM },   // delen: voor de tests (de waakhond kijkt of ze nergens blijven hangen)
    /** De knoppen bij de zak en de bak (en voeren met de schep in de hand, waar je ook bent). */
    acties(pos) {
      if (act) return { A: { tekst: "", doe() {} }, B: { tekst: "", doe() {} }, voeren: true };
      const bijZak = zak.getWorldPosition(V()).distanceTo(pos) < 1.7, b = bakInfo(), bijBak = b && Math.hypot(b.c.x - pos.x, b.c.z - pos.z) < 1.7;
      const bez = (f) => ({ doe: () => { act = { soort: "wacht", f }; } });
      const bijSchep = schepM.parent === schepRust && schepM.getWorldPosition(V()).distanceTo(pos) < 1.6;
      if (!voer.inHand) return { A: bijSchep ? { tekst: "Schep", doe: pakSchep } : null, B: bijBak && bak.vol > 0.05 && bak.geweekt < 0.99 && fles.parent === flesRust.parent ? { tekst: "Halibut", ...bez(giet) } : null, voeren: false };
      const A = bijBak && bijZak && bak.vol < 0.99 ? { tekst: "Bak vullen", ...bez(vullen) } : bijBak && bak.geweekt > 0.05 && bak.gemengd < 0.99 && Math.abs(W.vloer(pos.x, pos.z) - W.vloer(b.c.x, b.c.z)) < TREDE ? { tekst: "Omscheppen", ...bez(omscheppen) } : { tekst: "Voeren", ...bez(voeren) };   /* omscheppen alleen als je hooguit één trede (TREDE) onder of boven de bak staat (lokaal 2-12: vanaf het gras liep hij tegen de zijkant van het verhoogde dek op en viel hij eraf) */
      return { A, B: { tekst: "Neerleggen", doe: () => legSchep(pos) }, voeren: true };   /* overal (Bob 1-12) */
    },
    /** dt; speler = { pos, yaw, m, g, loop } (m, g, loop alleen bij vrij rondlopen). */
    stap(dt, sp) {
      if (act?.soort === "wacht") { const f = act.f; act = null; if (sp.m && sp.loop) f(sp); }
      if ((act || voer.inHand) && (!sp.m || !sp.loop)) opruimen(true);   // iets anders gaan doen (boot, menu, zitten): alles terug, ook de schep
      if (act) { sp.loop.wankel = Math.max(sp.loop.wankel ?? 0, 0.1); stapAct(dt, sp); if (sp.g) { sp.g.position.copy(sp.loop.pos); sp.g.rotation.set(0, sp.loop.yaw, 0); } }
      else if (voer.inHand && sp.m) houdH(sp.m, schepM, SCHEP, "vasthouden");
      // pellets in de schep
      if (voer.inHand && voer.vol) { schepPel.count = 10; for (let i = 0; i < 10; i++) { const a = i * 2.4, rr = 0.012 + 0.025 * ((i * 7) % 10) / 10; tmp.position.copy(middenL).add(V(Math.cos(a) * rr * 1.6, 0.012 + (i % 3) * 0.006, Math.sin(a) * rr)); tmp.position.applyMatrix4(schepM.matrixWorld); tmp.updateMatrix(); schepPel.setMatrixAt(i, tmp.matrix); } schepPel.instanceMatrix.needsUpdate = true; }
      else schepPel.count = 0;
      // pellets die in de bak vallen
      const b = bakInfo(); let n = 0;
      for (let i = vallers.length - 1; i >= 0; i--) { const q = vallers[i]; q.v.y -= 9.8 * dt; q.p.addScaledVector(q.v, dt); const top = b ? b.top : -9;
        if (q.p.y <= top + 0.01 || q.p.y < -1) { vallers.splice(i, 1); if (b) { bak.vol = Math.min(1, bak.vol + 1 / 54); bak.gemengd = Math.min(bak.gemengd, bak.vol > 0 ? bak.gemengd : 0); } continue; }
        tmp.position.copy(q.p); tmp.updateMatrix(); val.setMatrixAt(n++, tmp.matrix); }
      val.count = n; val.instanceMatrix.needsUpdate = true;
      // de straal halibut: druppels langs een boog naar beneden, gerekt in hun looprichting; waar ze op de pellets vallen worden die donker
      n = 0; for (let i = druppels.length - 1; i >= 0; i--) { const q = druppels[i]; q.v.y -= 9.8 * dt; q.p.addScaledVector(q.v, dt); const bk = b ?? q.bk;
        if (q.p.y <= bk.top + 0.004) { druppels.splice(i, 1); if (Math.hypot(q.p.x - bk.c.x, q.p.z - bk.c.z) < BAK.r + 0.05) { bak.geweekt = Math.min(1, bak.geweekt + 1 / 620); bak.gemengd = Math.max(0, bak.gemengd - 1 / 300); } continue; }
        if (n >= NS) continue; const sn = q.v.length(); tmp.position.copy(q.p); tmp.quaternion.setFromUnitVectors(Y, q.v.clone().normalize()); tmp.scale.set(0.0055, Math.max(0.012, sn * 0.022), 0.0055); tmp.updateMatrix(); straal.setMatrixAt(n++, tmp.matrix); }
      straal.count = n; straal.instanceMatrix.needsUpdate = true; tmp.quaternion.identity(); tmp.scale.set(1, 1, 1);
      toonBak();
    },
    /** Voor de tests: een handeling meteen beginnen (zonder knop). */
    doe: { voeren, vullen, giet, omscheppen, pakSchep, legSchep },
  };
}
