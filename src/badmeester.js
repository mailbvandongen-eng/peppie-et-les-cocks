// De badmeester (Paul 2-12): "Als Bob niet online is en iemand springt in het water dan blaast hij op zijn badmeester fluitje vanuit
// het raam boven en gooit hij een reddingsboei het zwembad in." En: "let wel op, want ook de honden komen op het fluitje af en
// beginnen naar boven te blaffen."
// Springt of valt iemand in het zwembad en is Bob een bot (niet de speler, niet online), dan verschijnt Bob in de open raamopening
// van het torentje (W.huis.RAAM, boven de slaapkamer). Het torentje is van binnen nog niet begaanbaar (issue #39): hij staat daarom
// direct in de opening, met zijn bovenlijf boven de vensterbank. Hij haalt het fluitje (zwembad/fluitje.glb) naar zijn mond (greep
// "fluiten" uit de greepbank, assets/grepen.json), blaast drie stoten (geluid/fluitje.mp3), pakt de reddingsboei met twee handen
// (greep "dragen") en gooit hem in een boog het zwembad in. Daar drijft hij (eigen drijfkracht: de natuurkunde van src/fysica.js kent
// alleen de rivier) en blijft hij liggen; je kunt hem oppakken zoals elk los ding (W.fys.dingen). Daarna verdwijnt Bob weer en ligt
// hij terug waar hij was (meestal in bed: hij is "cocks").
// De teckels horen het fluitje: ze rennen naar het torentje, gaan onder het raam staan en blaffen naar boven (kop omhoog, ieder op
// zijn eigen moment, geluid/teckel-blaf.mp3). Is Bob weg, dan houden ze na een tijdje op en gaan ze weer hun eigen gang.
// Alle tijden en kansen: assets/gedrag.json "zwembad/badmeester".
// Wie springt: Bobs zwemmen (W.zwem, src/zwemmen.js: fase "lucht" = in de lucht boven het bad, "zakt" = erin gevallen) of iedereen
// (mensen()) die in het bad onder de rand staat. W.badmeester.alarm(p) zet het tafereel ook zelf in gang.
import * as THREE from "three";
import * as CANNON from "../lib/cannon-es.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const tussen = (a, b) => a + Math.random() * (b - a);
const uit = (x) => (Array.isArray(x) ? tussen(x[0], x[1]) : x);
const klem = (x, a, b) => Math.min(b, Math.max(a, x));
const glad = (x) => { const t = klem(x, 0, 1); return t * t * (3 - 2 * t); };
const STANDAARD = { kans: 1, opnieuw_s: 25, verschijnt_s: [0.6, 1.4], op_s: 0.5, fluit_s: 2.8, boei_s: 0.5, gooi_s: 1.1, kijkt_s: [7, 10], weg_s: 0.5, vlucht_s: 1.3,
  teckels: { hoort_m: 70, reageert_s: [0.2, 1.0], blaft_na_s: [6, 11], blaf_s: [0.7, 1.9], rent: 1 } };

export async function maakBadmeester({ scene, dom, W, bob, speler, mensen, geluid, spetter, camera, mag = () => true, laad }) {
  const G = { ...STANDAARD, ...(W.gedrag?.["zwembad/badmeester"] ?? {}) }; G.teckels = { ...STANDAARD.teckels, ...(G.teckels ?? {}) };
  const [fluitM, boeiM] = await Promise.all(["zwembad/fluitje.glb", "zwembad/reddingsboei.glb"].map((p) => laad(p)));
  const fluitje = fluitM.scene, boei = boeiM.scene;
  for (const o of [fluitje, boei]) { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } }); o.visible = false; o.userData.bundel = { soort: "los" }; scene.add(o); }
  boei.userData.pad = "zwembad/reddingsboei.glb";
  const knoop = (item, naam) => { const o = item.getObjectByName(naam); const q = item.quaternion.clone(), p = item.position.clone(); item.position.set(0, 0, 0); item.quaternion.identity(); item.updateMatrixWorld(true);
    const v = o ? o.getWorldPosition(V()) : V(); item.position.copy(p); item.quaternion.copy(q); item.updateMatrixWorld(true); return v; };
  const MOND = knoop(fluitje, "mond"), GREEP = knoop(fluitje, "greep");
  // de boei: een doos om de ring (60 × 10 × 60 cm), het midden t.o.v. de oorsprong
  const bb = new THREE.Box3().setFromObject(boei, true), BOEI_MID = bb.getCenter(V()), BOEI_HALF = bb.getSize(V()).multiplyScalar(0.5);

  // ---------- het raam boven: de open raamopening van het torentje (src/domein.js RAAM) ----------
  const H = W.huis, R = H.RAAM, zRaam = H.naarBinnen(H.raam.clone()).z;
  const naarBuiten = H.uit(0, 0, 1).sub(H.uit(0, 0, 0)).setY(0).normalize(), YAW = Math.atan2(naarBuiten.x, naarBuiten.z);
  const RAAM_PLEK = H.uit(R.x, 0, zRaam - 0.42),   /* zo ver naar binnen dat zijn schoenen niet door de muur onder het raam steken (30 cm dik) */ VENSTERBANK = H.raam.y - R.h / 2, VOET_Y = VENSTERBANK - 0.93;   // de heup net boven de vensterbank: het bovenlijf in de opening
  RAAM_PLEK.y = VOET_Y;
  // ---------- het zwembad ----------
  const ZB = dom.zwembad, WATER = ZB.y - 0.12, BODEM = ZB.y - 1.5, HB = ZB.b / 2, HD = ZB.d / 2;
  const inBad = (p, marge = 0) => { const l = dom.lokaal(p.clone()); return Math.abs(l.x - ZB.x) < HB - marge && Math.abs(l.z - ZB.z) < HD - marge; };
  // waar de boei landt: in het bad, 0,75 m van de rand aan de kant van het torentje (zo pak je hem vanaf de rand), iets naar het midden
  const doelPlek = () => { const t = dom.lokaal(H.raam.clone()), x = klem(t.x + 7.4, ZB.x - HB + 2.8, ZB.x + HB - 1) + tussen(-0.5, 0.5),   /* niet boven de trap in de hoek (± 2 m breed) */ z = t.z < ZB.z ? ZB.z - HD + 0.75 : ZB.z + HD - 0.75;
    const p = dom.wereld(x, 0, z); p.y = WATER; return p; };

  // ---------- geluid: pas geladen bij de eerste keer (zoals de portofoon in main.js) ----------
  const buf = (n) => { const c = geluid.ctx; if (!c || geluid.buf[n]) return; geluid.buf[n] = null; fetch(`assets/geluid/${n}.mp3?v=${window.VERSIE ?? ""}`).then((r) => r.arrayBuffer()).then((a) => c.decodeAudioData(a)).then((b) => { geluid.buf[n] = b; }).catch(() => { delete geluid.buf[n]; }); };
  const sterk = (p, max = 1, ver = 70) => max * klem(1 - camera.position.distanceTo(p) / ver, 0.08, 1);
  const tel = { fluit: 0, blaf: 0 };

  // ---------- de boei als los ding (W.fys.dingen), met een eigen drijfkracht in het zwembad ----------
  let D = null, wereld = null;
  function boeiDing() {
    if (D) return D; wereld = W.fys?.dingen.find((x) => x.body.world)?.body.world; if (!wereld) return null;
    const half = new CANNON.Vec3(BOEI_HALF.x, Math.max(0.04, BOEI_HALF.y), BOEI_HALF.z), body = new CANNON.Body({ mass: 2.5, linearDamping: 0.15, angularDamping: 0.3, allowSleep: true, sleepSpeedLimit: 0.15, sleepTimeLimit: 0.6 });
    body.addShape(new CANNON.Box(half), new CANNON.Vec3(BOEI_MID.x, BOEI_MID.y, BOEI_MID.z)); body.type = CANNON.Body.KINEMATIC; body.collisionResponse = false; wereld.addBody(body);
    D = { g: boei, soort: "reddingsboei", body, half, lok: BOEI_MID.clone(), drijft: true, nat: false };   // pas bij het loslaten in W.fys.dingen (zolang Bob hem vasthoudt is het geen los ding)
    // drijven in het zwembad: Archimedes (een derde onder water), remmen in het water, rechtop trekken, en binnen de wanden blijven. In het
    // bad botst hij niet met het gras (het hoogteveld van src/fysica.js ligt daar op de hoogte van het water): de bodem en de wanden doen we hier.
    const op = new CANNON.Vec3(), mid = new CANNON.Vec3(), as = V(), boven = V();
    wereld.addEventListener("preStep", () => { const b = D.body; if (W.fys.vast === D || b.type !== CANNON.Body.DYNAMIC) return;
      b.pointToWorldFrame(new CANNON.Vec3(BOEI_MID.x, BOEI_MID.y, BOEI_MID.z), mid); const p = V(mid.x, mid.y, mid.z), erin = inBad(p, 0.05) && mid.y < ZB.y + 0.4;
      D.inBad = erin; b.collisionResponse = !erin; if (!erin) return;
      const h = half.y * 2, onder = klem((WATER - (mid.y - half.y)) / h, 0, 1);   // hoeveel van de dikte onder water
      op.set(-b.velocity.x * b.mass * 5, b.mass * 9.82 * 3 * onder - b.velocity.y * b.mass * 16 * (onder > 0 ? 1 : 0.3), -b.velocity.z * b.mass * 5); b.applyForce(op);   // het water remt hard (anders dobbert hij meters op en neer)
      b.angularVelocity.scale(0.94, b.angularVelocity);
      boven.set(0, 1, 0).applyQuaternion(new THREE.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)); as.crossVectors(boven, V(0, 1, 0));   // rechtop: plat op het water
      b.angularVelocity.x += as.x * 0.25; b.angularVelocity.z += as.z * 0.25;
      if (mid.y - half.y < BODEM) { b.position.y += BODEM - (mid.y - half.y); if (b.velocity.y < 0) b.velocity.y = 0; }
      // de wanden: het midden blijft een straal van de rand af
      const l = dom.lokaal(p), r = Math.max(half.x, half.z) + 0.03, lx = klem(l.x, ZB.x - HB + r, ZB.x + HB - r), lz = klem(l.z, ZB.z - HD + r, ZB.z + HD - r);
      if (lx !== l.x || lz !== l.z) { const w = dom.wereld(lx, 0, lz), o = dom.wereld(l.x, 0, l.z); b.position.x += w.x - o.x; b.position.z += w.z - o.z; b.velocity.x *= 0.3; b.velocity.z *= 0.3; } });
    return D;
  }

  // ---------- de teckels: op het fluitje af, onder het raam, kop omhoog, blaffen ----------
  const T = W.teckels, honden = new Map();   // teckel → { plek, wacht, blafT, schok, klaar }
  const plekOnder = (i, n) => { for (let k = 0; k < 6; k++) { const x = R.x + (i - (n - 1) / 2) * 0.75 + tussen(-0.15, 0.15), z = zRaam + 1.5 + (i % 2) * 0.55 + k * 0.35, p = H.uit(x, 0, z);
      if (!W.inHuis(p.x, p.z, 0.3) && W.magLoper(p.x, p.z, null, 0.28) && !W.inBlok?.(p.x, p.z, 0.1)) return p; } return H.uit(R.x, 0, zRaam + 2.6); };
  const kopRaam = () => H.raam.clone();
  function roepHonden(p) { if (!T) return; const lijst = T.lijst.filter((t) => t.groep.position.distanceTo(p) < G.teckels.hoort_m); lijst.sort((a, b) => a.groep.position.x - b.groep.position.x);
    lijst.forEach((t, i) => { const h = honden.get(t) ?? {}; Object.assign(h, { plek: plekOnder(i, lijst.length), wacht: uit(G.teckels.reageert_s), blafT: tussen(0.2, 1.2), schok: 0, klaar: null, zoekt: 0 }); honden.set(t, h); }); }
  if (T) { const stap0 = T.stap.bind(T);
    // vóór de eigen stap van de teckels: zijn doel is de plek onder het raam (rennend), en daar blijft hij staan (geen nieuw doel, niet eten)
    const voor = (dt) => { for (const [t, h] of honden) { if (h.wacht > 0) { h.wacht -= dt; continue; } const p = t.groep.position, l = Math.hypot(h.plek.x - p.x, h.plek.z - p.z);
        t.jacht = null; t.doel = { x: h.plek.x, z: h.plek.z }; t.wacht = l < 0.3 ? 5 : 0; t.rent = l > 0.35 ? 9 * G.teckels.rent : 0; t.snuf = 0.9; t.poepT = 0; h.aan = l < 0.45; } };
    // na de stap (de beweging is gezet): naar het raam kijken, kop omhoog, en blaffen
    const na = (dt) => { for (const [t, h] of [...honden]) { const p = t.groep.position;
        // Bob is weg: na blaft_na_s houdt hij op; komt hij niet bij zijn plek (iets in de weg), dan geeft hij het na 15 s op
        if ((h.klaar != null && (h.klaar -= dt) <= 0) || (!h.aan && (h.zoekt = (h.zoekt ?? 0) + dt) > 15)) { honden.delete(t); t.wacht = 0; t.rent = 0; t.doel = { x: p.x + tussen(-3, 3), z: p.z + tussen(-3, 3) }; continue; }
        if (h.wacht > 0 || !h.aan) continue; const r = kopRaam();
        let d = Math.atan2(r.x - p.x, r.z - p.z) - t.groep.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); t.groep.rotation.y += d * Math.min(1, dt * 6); t.groep.updateMatrixWorld(true);
        if ((h.blafT -= dt) <= 0) { h.blafT = uit(G.teckels.blaf_s); h.schok = 0.18; tel.blaf++; geluid.stuk?.("teckel-blaf", 0.55, sterk(p, 0.9, 45)); }
        h.schok = Math.max(0, h.schok - dt); kopOp(t, 0.55 + (h.schok > 0 ? 0.35 * Math.sin((h.schok / 0.18) * Math.PI) : 0)); } };
    T.stap = (dt, sp) => { voor(dt); stap0(dt, sp); na(dt); }; }
  /** De kop omhoog: hals en kop samen a rad omhoog gedraaid (om de as dwars op de neus), bovenop de beweging. */
  const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), qC = new THREE.Quaternion();
  function kopOp(t, a) { const f = V(Math.sin(t.groep.rotation.y), 0, Math.cos(t.groep.rotation.y)), as = V().crossVectors(f, V(0, 1, 0)).normalize();
    for (const [b, deel] of [[t.kop?.parent, 0.55], [t.kop, 0.45]]) { if (!b?.isBone) continue; b.updateWorldMatrix(true, false); b.getWorldQuaternion(qA); qB.setFromAxisAngle(as, a * deel).multiply(qA);
      b.parent.getWorldQuaternion(qC).invert(); b.quaternion.copy(qC.multiply(qB)); b.updateWorldMatrix(false, true); } }

  // ---------- Bob bij het raam ----------
  const B = { fase: "rust", t: 0, wacht: 0, rust: 0, bewaard: null, doel: null, kijkt: 0, wie: new Map() };
  const isBot = () => bob !== speler() && !bob.extern && !W.samen?.online?.has?.("bob");
  function begin(p) {
    if (B.fase !== "rust" || B.rust > 0 || !isBot() || !mag() || Math.random() > G.kans) return false;
    B.fase = "wacht"; B.t = 0; B.wacht = uit(G.verschijnt_s); B.p = p.clone(); buf("fluitje"); buf("teckel-blaf"); return true;
  }
  function verschijn() {
    B.bewaard = { p: bob.g.position.clone(), r: bob.g.rotation.clone(), clip: bob.m.huidig, zicht: bob.g.visible, weg: bob.weg, zit: bob.zit };
    bob.weg = true; bob.badmeester = true; bob.zit = false; bob.g.visible = true; bob.m.zet("staan", 1, null, true); B.fase = "op"; B.t = 0; B.doel = doelPlek();
  }
  function klaar(terug = true) {
    fluitje.visible = false; if (D && D.body.type === CANNON.Body.KINEMATIC && W.fys.vast !== D) { boei.visible = false; }
    if (terug && B.bewaard) { const s = B.bewaard; bob.g.position.copy(s.p); bob.g.rotation.copy(s.r); bob.g.visible = s.zicht; bob.zit = s.zit; if (s.clip) { bob.m.zet(s.clip, 1, "eind", true); bob.m.mixer.update(0.5); } }
    bob.weg = B.bewaard?.weg ?? false; bob.badmeester = false; B.bewaard = null; B.fase = "rust"; B.rust = G.opnieuw_s;
    for (const h of honden.values()) h.klaar ??= uit(G.teckels.blaft_na_s);
  }
  /** Het lijf in de raamopening: hoe ver het al omhoog is gekomen (0 = net onder de vensterbank, 1 = het bovenlijf erboven). */
  function zetInRaam(op, dt) { bob.g.position.set(RAAM_PLEK.x, VOET_Y - 0.55 * (1 - glad(op)), RAAM_PLEK.z); bob.g.rotation.set(0, YAW, 0); bob.m.zet("staan"); bob.m.mixer.update(dt); bob.g.updateMatrixWorld(true); }
  const voorBob = () => V(Math.sin(YAW), 0, Math.cos(YAW)), rechtsBob = () => V(-Math.cos(YAW), 0, Math.sin(YAW));
  /** Het fluitje: anker (een punt van het fluitje in zijn eigen assen) op wereldpunt p, het mondstuk naar je toe (zoals de greepbank, tools/greepbank/handelingen.js fluiten). */
  function zetFluitje(anker, p, kantel, gier, rol) { fluitje.rotation.set(-kantel, YAW + Math.PI + gier, rol, "YXZ"); fluitje.updateMatrixWorld(true); fluitje.position.copy(p).sub(anker.clone().applyQuaternion(fluitje.quaternion)); fluitje.updateMatrixWorld(true); }
  function stapFluit(t) {
    const k = glad((t / G.fluit_s - 0.08) / 0.27) * (1 - glad((t / G.fluit_s - 0.72) / 0.22)), f = voorBob(), j = 1 - k;
    const rust = bob.m.plek("DEF-upper_armR").addScaledVector(f, 0.3).addScaledVector(rechtsBob(), 0.02).add(V(0, -0.33, 0));
    // de knoop "mond" van het fluitje 1,7 cm vóór de lippen (m.lippen(): de spleet tussen de lippen, op de huid van het gezicht gemeten). Eerst een vaste 9,5 cm vóór
    // en 0,2 cm boven het hoofdbot plus 3,2 cm: rechtop precies dezelfde plek (de huid zit 11 cm vóór het hoofdbot), maar nu gaat hij mee met het hoofd (dave-drinken 2-12)
    const mond = (bob.m.lippen?.() ?? bob.m.plek("DEF-head").addScaledVector(f, 0.11).add(V(0, 0.005, 0))).addScaledVector(f, 0.017).add(V(0, -0.003, 0));
    zetFluitje(GREEP.clone().lerp(MOND, k), rust.lerp(mond, k), 0.4 * k + 1.3 * j, 0.4 * k + 0.3 * j, 0.6 * k + 0.2 * j);   /* de hand ónder het fluitje, het gezicht vrij (greepbank fluiten, 2-12) */ fluitje.visible = true;
    W.houd(bob.m, fluitje, "zwembad/fluitje.glb", "fluiten", { modus: "wereld", trek: false, volg: false, buig: { R: V(0, -1, 0).addScaledVector(rechtsBob(), 0.3).addScaledVector(f, -0.3 * j) } });   /* de elleboog laag en dicht bij het lijf */
    if (k > 0.9 && !B.gefloten) { B.gefloten = true; tel.fluit++; geluid.speel?.("fluitje", { gain: sterk(mond, 1, 90) }); roepHonden(H.raam); }
  }
  /** De boei met twee handen: van de borst omhoog boven het hoofd (uithalen) en dan naar voren; op het eind laat hij los. */
  function stapBoei(t, gooi) {
    const f = voorBob(), borst = bob.m.plek("DEF-spine003"), u = gooi ? klem(t / G.gooi_s, 0, 1) : 0;
    const vasthouden = borst.clone().addScaledVector(f, 0.42).add(V(0, -0.05, 0)), haal = borst.clone().addScaledVector(f, 0.1).add(V(0, 0.55, 0)), los = borst.clone().addScaledVector(f, 0.62).add(V(0, 0.38, 0));
    const p = u < 0.55 ? vasthouden.lerp(haal, glad(u / 0.55)) : haal.lerp(los, glad((u - 0.55) / 0.3));
    boei.rotation.set(u < 0.55 ? -0.5 * glad(u / 0.55) : -0.5 + 0.9 * glad((u - 0.55) / 0.3), YAW, 0, "YXZ"); boei.updateMatrixWorld(true);
    boei.position.copy(p).sub(BOEI_MID.clone().applyQuaternion(boei.quaternion)); boei.updateMatrixWorld(true); boei.visible = true;
    W.houd(bob.m, boei, "zwembad/reddingsboei.glb", "dragen", { modus: "wereld", trek: false, volg: false });
    const d = boeiDing(); if (d) { d.body.position.set(boei.position.x, boei.position.y, boei.position.z); d.body.quaternion.set(boei.quaternion.x, boei.quaternion.y, boei.quaternion.z, boei.quaternion.w); }
    return u;
  }
  /** Loslaten: een boog naar het doel in het bad (zonder luchtweerstand: de demping staat even uit tot hij het water raakt). */
  function werp() {
    const d = boeiDing(); if (!d) return; const b = d.body, van = boei.localToWorld(BOEI_MID.clone()), naar = B.doel, T_ = G.vlucht_s;
    if (!W.fys.dingen.includes(d)) W.fys.dingen.push(d);
    b.type = CANNON.Body.DYNAMIC; b.collisionResponse = true; b.linearDamping = 0.01; b.wakeUp(); b.allowSleep = true;
    b.velocity.set((naar.x - van.x) / T_, (naar.y - van.y + 0.5 * 9.82 * T_ * T_) / T_, (naar.z - van.z) / T_); b.angularVelocity.set(tussen(-0.6, 0.6), tussen(-2, 2), tussen(-0.6, 0.6));
    d.vliegt = true; d.nat = false; geluid.speel?.("zwiep", { gain: 0.25, rate: 0.7 });
  }

  return {
    get fase() { return B.fase; }, get boei() { return D; }, get doel() { return B.doel; }, fluitje, raam: RAAM_PLEK, tel, honden,
    /** Iemand ligt (op p) in het zwembad: begin het tafereel (als Bob een bot is, met de kans uit gedrag.json). Geeft true als hij komt. */
    alarm: (p) => begin(p),
    stap(dt) {
      if (B.rust > 0) B.rust -= dt;
      // wie springt: Bobs zwemmen (W.zwem) of iemand die in het bad onder de rand staat
      { const z = W.zwem?.fase; if (z && (z === "lucht" || z === "zakt") && B.zwemVorig !== z && B.zwemVorig !== "lucht") begin(speler().g.position); B.zwemVorig = z;
        for (const w of mensen()) { if (!w.g.visible || w === bob) continue; const nu = w.g.position.y < ZB.y - 0.2 && inBad(w.g.position); if (nu && !B.wie.get(w)) begin(w.g.position); B.wie.set(w, nu); } }
      // de boei: na de plons in het water (een plons, spetters); drijft hij in het bad, dan telt hij als nat (geen "zweeft")
      if (D) { const b = D.body, p = V(b.position.x, b.position.y, b.position.z);
        if (D.vliegt && D.inBad && p.y < WATER + 0.25) { D.vliegt = false; b.linearDamping = 0.15; b.velocity.scale(0.3, b.velocity);   /* de plons neemt de vaart eruit */ spetter?.(p.clone().setY(WATER + 0.02), 40, 0.9); geluid.plons?.(0.7); }
        if (D.inBad && W.fys.vast !== D) { D.nat = true; D.drijft = false; } else if (!D.inBad) D.drijft = true; }
      if (B.fase === "rust") return;
      if (!isBot()) { klaar(false); return; }   // iemand speelt nu Bob (of logt in als Bob): weg met het tafereel
      B.t += dt;
      if (B.fase === "wacht") { if (B.t >= B.wacht) verschijn(); return; }
      if (B.fase === "op") { zetInRaam(B.t / G.op_s, dt); if (B.t >= G.op_s) { B.fase = "fluit"; B.t = 0; B.gefloten = false; } return; }
      zetInRaam(1, dt);
      if (B.fase === "fluit") { stapFluit(B.t); if (B.t >= G.fluit_s) { fluitje.visible = false; B.fase = "boei"; B.t = 0; } return; }
      if (B.fase === "boei") { if (W.fys.vast && W.fys.vast === D) { B.fase = "kijkt"; B.t = 0; B.kijkt = 1; return; }   // jij hebt de boei vast: alleen fluiten
        if (B.t === dt && D) { const i = W.fys.dingen.indexOf(D); if (i >= 0) W.fys.dingen.splice(i, 1); D.body.type = CANNON.Body.KINEMATIC; D.body.collisionResponse = false; D.body.velocity.setZero(); D.body.angularVelocity.setZero(); D.nat = false; }
        stapBoei(B.t, false); if (B.t >= G.boei_s) { B.fase = "gooi"; B.t = 0; } return; }
      if (B.fase === "gooi") { const u = stapBoei(B.t, true); if (u >= 0.85) { werp(); B.fase = "kijkt"; B.t = 0; B.kijkt = uit(G.kijkt_s); } return; }
      if (B.fase === "kijkt") { if (B.t >= B.kijkt) { B.fase = "weg"; B.t = 0; } return; }
      if (B.fase === "weg") { zetInRaam(1 - B.t / G.weg_s, 0); if (B.t >= G.weg_s) klaar(true); }
    },
  };
}
