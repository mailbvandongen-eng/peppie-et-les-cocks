// Pauls spullen in het spel (issue #12): de madenbak op de linker steiger (de kippen eten eruit), pellets met de voerschep
// en de Marine Halibut op de middelste steiger, de karpertent met stretcher en JBL op het gras bij de rechter steiger (de JBL
// kun je aan- en uitzetten, met echte muziek), en de zwembadrobot die in banen het zwembad schoonmaakt, met zijn drijvende
// kabel naar de voeding. De modellen zijn van Paul (assets/aas, spullen, kamperen, zwembad; zie bronnen.json).
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tussen = (a, b) => a + Math.random() * (b - a);
const glad = (t) => t * t * (3 - 2 * t);

/**
 * dom = het domein (groep, gy, oeverZ, steigers, zwembad); W = de wereld; kippen; geluid { speel, zet };
 * blok(o) = zet o in de botsing; hand() = het handbot van de speler; DEK = hoogte van de steigers (lokaal).
 */
export async function laadSpullen({ scene, dom, W, kippen, geluid, blok, mixers }) {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import("../lib/three-addons.js"), import("../lib/meshopt_decoder.mjs")]);
  const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), laad = (p) => L.loadAsync(`assets/${p}?v=${window.VERSIE ?? ""}`);
  const D = dom.groep, st = (n) => dom.steigers.find((s) => s.naam === n), DEK = st("midden").dek + 0.035;   // de bovenkant van de planken: het dek is 7 cm dik rond .dek (domein.js), anders zakt alles 3,5 cm in het hout (Paul, lokaal 30-11)
  const schaduw = (o) => o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  /** Zet een model in het domein: lokaal (x, z), op het dek of op de grond, draai r (0 = met de voorkant naar het water). */
  const zet = (o, x, z, r = 0, dek = false) => { o.position.set(x, dek ? DEK : dom.gy(x, z), z); o.rotation.y = r; schaduw(o); D.add(o); o.updateMatrixWorld(true); return o; };
  const [maden, pellets, halibut, schep, tent, robotG, kabelG, voedingG, vakantieboot, zeilG] = await Promise.all(["aas/madenbakje-open.glb", "aas/pellets-10kg-open.glb", "aas/halibut-dynamite-open.glb", "spullen/voerschep.glb",
    "kamperen/trakker-tempest.glb", "zwembad/robot.glb", "zwembad/kabel.glb", "zwembad/voeding.glb", "boten/vakantieboot.glb", "spullen/afdekzeil-uitklap.glb"].map(laad));   // + het uitklapbare afdekzeil (Paul, lokaal 30-11)

  // ---------- 1. de madenbak op de linker steiger; de maden kruipen eruit, de kippen komen pikken ----------
  const SL = st("links"), bak = zet(maden.scene, SL.x + 2.8, SL.z0 + 0.9, 0.6, true);
  { const m = new THREE.AnimationMixer(bak), c = maden.animations.find((a) => a.name === "kruipen"); if (c) m.clipAction(c).play(); mixers.push(m); }
  const bakW = bak.getWorldPosition(V()); kippen.voer = [{ x: bakW.x, z: bakW.z }];

  // ---------- 2. pellets, voerschep en halibut op de middelste steiger ----------
  const SM = st("midden"), zak = zet(pellets.scene, SM.x - 3.35, SM.z0 + 0.15, 0.25, true);   // naast de grote zwarte bak (Paul, lokaal 30-11)
  const fles = zet(halibut.scene, SM.x - 3.05, SM.z0 + 0.6, 0.3, true), flesRust = { p: fles.position.clone(), r: fles.rotation.clone() };
  const schepM = schep.scene, schepRust = new THREE.Group(); zet(schepRust, SM.x - 3.55, SM.z0 + 0.75, 0.3, true);
  schepM.rotation.set(Math.PI / 2, 0, 0); schepRust.add(schepM); schaduw(schepM);   // plat op het dek
  const greep = schepM.getObjectByName("greep"), midden = schepM.getObjectByName("schep-midden");
  // de pellets bovenin de zak: worden donker en glimmend als de halibut erover gaat
  const pelMat = []; zak.traverse((o) => { if (o.isMesh && /pellets-boven/.test(o.material.name)) { o.material = o.material.clone(); pelMat.push(o.material); } });
  const pelKleur = pelMat.map((m) => m.color.clone());
  for (const o of [bak, zak, fles]) blok?.(o);
  // de pellets die je ingooit: echte bolletjes (20 mm), rood-bruin
  const N = 40, LIGT = 120, bol = new THREE.InstancedMesh(new THREE.SphereGeometry(0.011, 6, 5), new THREE.MeshStandardMaterial({ color: "#7a3a1c", roughness: 0.7 }), N + LIGT);
  bol.frustumCulled = false; bol.count = 0; scene.add(bol); const vlucht = [], tmp = new THREE.Object3D();
  // Pellets die op het land vallen blijven liggen, en de kippen en de teckels komen erop af en eten ze op (Paul, lokaal 30-11). Wie gegeten heeft, moet eerder poepen.
  // Hoe graag, hoe snel en van hoe ver verschilt per dier: zijn aard komt uit assets/gedrag.json (per asset een bereik, per dier één vaste waarde daarin).
  // Elke worp beslist elk dier voor zichzelf, na zijn eigen aarzeling: nooit "iedereen" of "niemand". (Paul, lokaal 30-11)
  const ligt = []; let lokT = 0;
  const STD = { trek: [0.3, 0.95], ruikt_m: [8, 32], aarzelt_s: [0.2, 6], tempo: [0.7, 1.35], rent: [0.15, 0.9], vol_na: [4, 14], vol_s: [20, 70], terug_s: [3, 10] };
  const POEP = { per_pellets: [2, 5], na_s: [3, 12], hoorbaar: [0.5, 0.9], maat: [0.9, 1.2] };
  const aard = (d, soort) => (d.aard ??= (() => { const g = { ...STD, ...(W.gedrag?.[soort]?.voer ?? {}) }, gp = { ...POEP, ...(W.gedrag?.[soort]?.poep ?? {}) }, a = { gegeten: 0, vol: 0, komt: null, kijk: 0, buik: 0, moet: -1, poep: {} };
    for (const k of Object.keys(STD)) a[k] = tussen(g[k][0], g[k][1]); for (const k of Object.keys(POEP)) a.poep[k] = tussen(gp[k][0], gp[k][1]); a.poep.per_pellets = Math.max(1, Math.round(a.poep.per_pellets)); d.tempo = a.tempo; return a; })());
  // Wie gegeten heeft, moet poepen: elke paar pellets een hoopje, even later, vaak hoorbaar (Paul, lokaal 30-11). Nicole ruimt ze op (W.teckels.drollen).
  // Het geluid "poep" speelt alleen als er een echte opname is (assets/geluid/poep.mp3); die moet nog gezocht worden.
  const poepNu = (e, speler) => { const a = e.a, p = e.p, afst = speler?.pos ? Math.hypot(p.x - speler.pos.x, p.z - speler.pos.z) : 99;
    if (e.kip) { const yaw = e.d.g.rotation.y; W.teckels?.drolOp(p.x - Math.sin(yaw) * 0.12, p.z - Math.cos(yaw) * 0.12, a.poep.maat); e.d.wacht = Math.max(e.d.wacht ?? 0, 0.8); }
    else { e.d.wacht = Math.max(e.d.wacht ?? 0, 2.6); e.d.poepT = 1.8; e.d.doel = { x: p.x, z: p.z }; }   // de teckel hurkt eerst (teckels.js), dan ligt het er
    if (afst < 18 && Math.random() < a.poep.hoorbaar) geluid.speel("poep", { gain: Math.max(0.12, 0.7 - afst / 26), rate: e.kip ? 1.5 : tussen(0.9, 1.1) }); };
  const dieren = () => [...kippen.lijst.map((k) => ({ d: k, p: k.g.position, kip: true, a: aard(k, "dieren/kip.glb") })), ...(W.teckels?.lijst ?? []).map((t) => ({ d: t, p: t.groep.position, kip: false, a: aard(t, "dieren/teckel") }))];
  const vrij = (e) => (e.kip ? !e.d.vlucht : !e.d.jacht) && e.a.vol <= 0;
  /** Er valt voer op (x, z): elk dier dat het ruikt en trek heeft, besluit zelf of hij gaat (kans = zijn trek), en wanneer. */
  const lok = (x, z) => { for (const e of dieren()) if (vrij(e) && !e.a.komt && Math.hypot(e.p.x - x, e.p.z - z) < e.a.ruikt_m && Math.random() < e.a.trek) e.a.komt = { x: x + tussen(-0.6, 0.6), z: z + tussen(-0.6, 0.6), na: e.a.aarzelt_s * tussen(0.4, 1.3) }; };
  const stuur = (e) => { const k = e.a.komt, ren = Math.random() < e.a.rent; e.a.komt = null; e.d.doel = { x: k.x, z: k.z }; e.d.wacht = 0; if (e.kip) e.d.ren = ren ? 1 : 0; else e.d.rent = ren ? 2.5 : 0; };

  const voer = { inHand: false, geweekt: 0, giet: -1, gooi: -1 };
  function pakSchep(hand) { // de greep van de schep in de hand
    voer.inHand = true; const h = new THREE.Group(); hand.add(h); h.add(schepM); schepM.rotation.set(0, 0, 0); schepM.position.set(0, 0, 0);
    schepM.updateMatrixWorld(true); schepM.position.copy(greep.position).multiplyScalar(-1); h.rotation.set(-Math.PI / 2, 0, Math.PI); h.scale.setScalar(1 / hand.getWorldScale(V()).x); voer.houder = h; }
  function legSchep() { voer.inHand = false; schepRust.add(schepM); schepM.position.set(0, 0, 0); schepM.rotation.set(Math.PI / 2, 0, 0); voer.houder?.removeFromParent(); }
  function gooi(richting) { // een schep pellets het water in
    const p = midden.getWorldPosition(V());
    for (let i = 0; i < 24; i++) vlucht.push({ p: p.clone().add(V(tussen(-0.04, 0.04), 0, tussen(-0.04, 0.04))), v: richting.clone().multiplyScalar(tussen(4.5, 7.5)).add(V(tussen(-0.8, 0.8), tussen(2.2, 3.6), tussen(-0.8, 0.8))) });
    if (vlucht.length > N) vlucht.splice(0, vlucht.length - N);
  }

  // ---------- 3. de karpertent op het gras bij de linker steiger, net naast de boom, open naar de picknicktafel, met stretcher en JBL ----------
  // (Paul, lokaal 29-11: de tent stond bij de rechter steiger; daar ligt nu de vakantieboot)
  const SR = st("rechts"), tx = 22.8, tz = dom.oeverZ(tx) - 4.6, tentO = zet(tent.scene, tx, tz, Math.atan2(-6.5 - tx, dom.oeverZ(-6.5) - 6 - tz));
  // ---------- 3b. de vakantieboot (AM 780, 7,80 m, op ware grootte) afgemeerd langs de rechter steiger, tegen de banden ----------
  { const b = vakantieboot.scene; b.traverse((o) => { if (o.isMesh && [o.material].flat().some((m) => m?.name === "onzichtbaar")) o.visible = false; });   // loopvlak, botsvorm, watermasker
    b.position.set(SR.x, 0, SR.z0 + 2.15 + 0.3 + 1.26); b.rotation.y = Math.PI / 2; schaduw(b); D.add(b); b.updateMatrixWorld(true); W.vakantieboot = b; }
  blok?.(tentO);
  const jbl = tentO.getObjectByName("speaker");
  const muziek = { aan: false, nr: 0, lijst: ["muziek-zomer", "muziek-reggae"] };

  // ---------- 4. de zwembadrobot: rijdt in banen over de bodem, gaat de wand op tot de waterlijn, keert ----------
  const ZB = dom.zwembad, bodem = ZB.y - 1.5, waterY = ZB.y - 0.12;
  const robot = robotG.scene; schaduw(robot); D.add(robot);
  const rm = new THREE.AnimationMixer(robot), rc = robotG.animations.find((a) => a.name === "rijden"); if (rc) { const a = rm.clipAction(rc); a.play(); } mixers.push(rm);
  const SNEL = 0.229, kop = robot.getObjectByName("kabel-aansluiting");
  const voeding = voedingG.scene; zet(voeding, ZB.x - ZB.b / 2 - 0.45, ZB.z + ZB.d / 2 + 0.55, -0.5); blok?.(voeding);
  const kabelUit = voeding.getObjectByName("kabel-uit");
  const kabel = kabelG.scene; scene.add(kabel); let kabelBotten = [];
  kabel.traverse((o) => { if (o.isSkinnedMesh) o.frustumCulled = false; if (o.isBone && /^kabel_\d+$/.test(o.name)) kabelBotten[+o.name.split("_")[1]] = o; });
  kabelBotten = kabelBotten.filter(Boolean); const kabelRust = kabelBotten.map((b) => b.quaternion.clone());
  // de baan: x langs de lange kant, banen naast elkaar in z
  const R = { x: ZB.x - ZB.b / 2 + 2.0, baan: 0, rich: 1, fase: "rij", h: 0, t: 0 };
  const BANEN = Math.floor((ZB.d - 0.6) / 0.45), baanZ = (i) => ZB.z - ZB.d / 2 + 0.35 + i * 0.45;
  function stapRobot(dt) {
    const trap = baanZ(R.baan) < ZB.z - ZB.d / 2 + 2.0 ? 1.55 : 0;   // de banen langs de zwembadtrap (domein.js) keren vóór de onderste trede (lokaal 30-11)
    const wand = R.rich > 0 ? ZB.x + ZB.b / 2 - 0.25 : ZB.x - ZB.b / 2 + 0.25 + trap;
    let y = bodem, pitch = 0, x = R.x, z = baanZ(R.baan);
    if (R.fase === "rij") { R.x += R.rich * SNEL * dt; x = R.x; if ((R.x - wand) * R.rich >= 0) { R.x = wand; R.fase = "op"; R.h = 0; } }
    else if (R.fase === "op" || R.fase === "neer") {
      R.h += (R.fase === "op" ? 1 : -1) * SNEL * dt; const top = waterY - bodem - 0.3; pitch = -Math.PI / 2 * Math.min(1, R.h / 0.15 + (R.fase === "op" ? 0 : 0));
      if (R.fase === "op" && R.h >= top) { R.fase = "wacht"; R.t = 0; }
      if (R.fase === "neer" && R.h <= 0) { R.h = 0; R.fase = "rij"; R.rich *= -1; R.baan = (R.baan + 1) % BANEN; }
      x = wand + R.rich * 0.05; y = bodem + Math.max(0, R.h); pitch = R.h > 0.02 ? -Math.PI / 2 : 0;
    } else if (R.fase === "wacht") { R.t += dt; x = wand + R.rich * 0.05; y = waterY - 0.3; pitch = -Math.PI / 2; if (R.t > 1.5) R.fase = "neer"; }
    robot.position.set(x, y, z); robot.rotation.set(pitch, R.rich > 0 ? Math.PI / 2 : -Math.PI / 2, 0, "YXZ");
    rm.timeScale = R.fase === "wacht" ? 0 : 1;
    // de kabel: van de robot recht omhoog naar het water, drijvend naar de rand bij de voeding, over de rand naar de voeding
    robot.updateMatrixWorld(true); voeding.updateMatrixWorld(true);
    const a = kop.getWorldPosition(V()), e = kabelUit.getWorldPosition(V()), wy = dom.wereld(0, waterY, 0).y;
    const rand = dom.wereld(ZB.x - ZB.b / 2 + 0.05, ZB.y + 0.02, ZB.z + ZB.d / 2 - 0.3), opp = V(a.x, wy, a.z), voorRand = rand.clone().setY(wy);
    const curve = new THREE.CatmullRomCurve3([a, a.clone().lerp(opp, 0.6), opp, opp.clone().lerp(voorRand, 0.5).setY(wy), voorRand, rand, e]);
    kabelBotten.forEach((b, i) => { const u = i / (kabelBotten.length - 1), p = curve.getPointAt(u), t = curve.getTangentAt(u);
      b.parent.updateMatrixWorld(true); b.parent.worldToLocal(p); b.position.copy(p);
      t.applyQuaternion(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert()); b.quaternion.setFromUnitVectors(V(0, 0, 1), t.normalize()).multiply(kabelRust[i]); });
  }

  // ---------- 5. het witte afdekzeil (3 x 4 m) op het gras tussen het zwembad en de middelste steiger (Paul, lokaal 30-11) ----------
  // Het ligt er opgevouwen (pak van 37,5 x 40 cm, tools/zeil/afdekzeil-uitklap.py). Sta je ernaast, dan klap je het met knop A uit:
  // eerst baan voor baan in de lengte (je loopt achteruit met het pak in je handen), dan vier keer langs de strook, waarbij de
  // stapel als een golf met je mee opzij klapt. Opvouwen is dezelfde beweging achterstevoren. De clip in het model stuurt het doek,
  // de botten speler / kijk / greepL / greepR zeggen waar je staat, waarheen je kijkt en waar je polsen zijn.
  const zeilO = zet(zeilG.scene, 2.0, 15.2, 0.3); zeilO.traverse((o) => { if (o.isSkinnedMesh) o.frustumCulled = false; });
  { let y = -9; for (let lx = -1.5; lx <= 1.5; lx += 0.5) for (let lz = -2; lz <= 2; lz += 0.5) { const q = D.worldToLocal(zeilO.localToWorld(V(lx, 0, lz))); y = Math.max(y, dom.gy(q.x, q.z)); }
    zeilO.position.y = y + 0.006; zeilO.updateMatrixWorld(true); }   // op het hoogste punt van het gras eronder: nergens door de grond
  const zm = new THREE.AnimationMixer(zeilO), za = zm.clipAction(zeilG.animations.find((a) => a.name === "uitklappen")); za.play();
  const zBot = Object.fromEntries(["speler", "kijk", "greepL", "greepR"].map((n) => [n, zeilO.getObjectByName(n)]));
  let TL = null; const zDoek = []; zeilO.traverse((o) => { if (o.userData.tijdlijn) TL = JSON.parse(o.userData.tijdlijn); if (o.morphTargetInfluences) zDoek.push(o); });
  const zeil = { open: false, bezig: null, aanloop: false, t: 0, tempo: 1, vt: -1, vp: V(), v: V(), wl: 0, wh: 0, m: null, act: null, dij: null };
  const klem = (x) => Math.min(1, Math.max(0, x)), opLijn = (lijst, t) => { let i = 0; while (i < lijst.length - 2 && t > lijst[i + 1][0]) i++; const [a, b] = [lijst[i], lijst[i + 1]]; return a[1] + (b[1] - a[1]) * klem((t - a[0]) / (b[0] - a[0])); };
  /** Zet het doek op tijd t van de clip (0 = pak, TL.duur = uitgespreid); de kreukels komen pas als een baan plat ligt. */
  function zetZeil(t) { zeil.t = klem(t / TL.duur) * TL.duur; za.time = Math.min(zeil.t, TL.duur - 1e-3); zm.update(0);
    TL.relief.forEach(([a, b], i) => { const k = glad(klem((zeil.t - a) / (b - a))); for (const o of zDoek) o.morphTargetInfluences[i] = k; }); zeilO.updateMatrixWorld(true);
    const p = zBot.speler.getWorldPosition(V()); if (zeil.vt >= 0 && Math.abs(zeil.t - zeil.vt) > 1e-4) zeil.v.copy(p).sub(zeil.vp).divideScalar(Math.abs(zeil.t - zeil.vt)); zeil.vp.copy(p); zeil.vt = zeil.t; }
  zetZeil(0);
  const opZeil = (pos, rand) => { const l = zeilO.worldToLocal(pos.clone()); return Math.abs(l.x) < 1.5 + rand && Math.abs(l.z) < 2 + rand; };
  // het uitgeklapte zeil is een vloer: je voeten, hoopjes en pellets liggen erop, niet eronder (lokaal 30-11)
  { const _z = V(); W.extraVloer?.push((x, z) => (zeil.open && !zeil.bezig && opZeil(_z.set(x, zeilO.position.y, z), 0) ? zeilO.position.y + 0.012 : null)); }
  const bijZeil = (pos) => zeil.open ? opZeil(pos, 1.3) : zeilO.localToWorld(V(-1.3125, 0, -1.8)).distanceTo(pos) < 1.6;
  function beginZeil() { zeil.bezig = zeil.open ? "op" : "uit"; zeil.aanloop = true; zeil.vt = -1; zeil.v.set(0, 0, 0); zetZeil(zeil.open ? TL.duur : 0); }
  /** Lopen, hurken en staan door elkaar (gewichten): zo loopt hij gebukt, door de knieën, met het doek in zijn handen. */
  function zeilHouding(m, wl, wh, snel) {
    if (zeil.m !== m) { zeilLos(); zeil.m = m; zeil.act = {}; for (const n of ["hurken", "lopen", "staan"]) { m.zet(n); zeil.act[n] = m.actie; } zeil.dij = ["DEF-thighL", "DEF-thighR"].map((n) => m.object.getObjectByName(n)); zeil.wl = zeil.wh = 0; }
    const A = zeil.act, w = { lopen: wl, hurken: wh, staan: Math.max(0, 1 - wl - wh) };
    for (const n in A) { A[n].stopFading(); A[n].enabled = true; A[n].paused = false; A[n].setEffectiveWeight(w[n]); } A.lopen.timeScale = snel; }
  function zeilLos() { const m = zeil.m, A = zeil.act; if (!m) return; A.lopen.stop(); A.hurken.stop(); A.staan.setEffectiveWeight(1); m.actie = A.staan; m.huidig = null; m.los("DEF-hips"); m.los("DEF-spine001"); benenLos(); zeil.m = null; }
  const benenLos = () => zeil.dij?.forEach((b) => { const u = b.userData; if (u.zna && b.quaternion.equals(u.zna)) b.quaternion.copy(u.zvoor); u.zna = null; });   // als m.los: de mixer zet een stilstaand bot niet opnieuw
  const _q = new THREE.Quaternion(), naarToe = (van, naar, k, max) => van.clone().lerp(naar, Math.min(k, max / Math.max(van.angleTo(naar), 1e-4))).normalize();
  /** Voorover buigen (uit de heup, de benen blijven staan, en een stuk uit de rug) tot de schouders boven de greep hangen; dan de polsen op de greep. */
  function reik(sp, m, sterk) {
    m.los("DEF-hips"); m.los("DEF-spine001"); benenLos(); sp.g.updateMatrixWorld(true); if (sterk < 0.01) return;
    const gl = zBot.greepL.getWorldPosition(V()), gr = zBot.greepR.getWorldPosition(V()), voor = V(Math.sin(sp.loop.yaw), 0, Math.cos(sp.loop.yaw)), links = V(voor.z, 0, -voor.x);
    const doel = gl.clone().add(gr).multiplyScalar(0.5).add(V(0, 0.44, 0)).addScaledVector(voor, -0.1), sch = () => m.plek("DEF-upper_armL", V()).add(m.plek("DEF-upper_armR", V())).multiplyScalar(0.5);
    let as = m.plek("DEF-hips", V()), van = sch().sub(as).normalize(); const dq = zeil.dij.map((b) => b.getWorldQuaternion(new THREE.Quaternion()));
    m.buig("DEF-hips", van, naarToe(van, doel.clone().sub(as).normalize(), sterk * 0.7, 1.25));
    zeil.dij.forEach((b, i) => { const u = b.userData; u.zvoor = (u.zvoor ?? new THREE.Quaternion()).copy(b.quaternion); b.quaternion.copy(b.parent.getWorldQuaternion(_q).invert().multiply(dq[i])); u.zna = (u.zna ?? new THREE.Quaternion()).copy(b.quaternion); b.updateWorldMatrix(false, true); });   // de benen blijven waar ze waren
    as = m.plek("DEF-spine001", V()); van = sch().sub(as).normalize(); m.buig("DEF-spine001", van, naarToe(van, doel.clone().sub(as).normalize(), sterk, 0.75));
    const armen = () => { for (const [kant, g, z] of [["L", gl, 1], ["R", gr, -1]]) m.arm(kant, m.plek("DEF-hand" + kant, V()).lerp(g, sterk), V(0, 0.25, 0).addScaledVector(links, z * 0.9).addScaledVector(voor, -0.35)); };
    armen();
    // half lopen, half hurken laat de voeten wat in de grond zakken: het hele lijf zoveel omhoog, en de polsen opnieuw op de greep
    const zak = 0.085 - (Math.min(m.plek("DEF-footL", V()).y, m.plek("DEF-footR", V()).y) - sp.loop.pos.y);
    if (zak > 0.005) { sp.g.position.y += zak; sp.g.updateMatrixWorld(true); armen(); }
  }
  function stapZeil(dt, sp) {
    if (!zeil.bezig) return;
    const m = sp.m, L = sp.loop, uit = zeil.bezig === "uit";
    if (!m || !L) zeilLos();                                   // je bent iets anders gaan doen: het doek maakt zijn beweging af
    else { L.wankel = 0.3;                                     // de speler doet dit, niet de stick (main.js: stapVrij)
      if (zeil.aanloop) {                                      // eerst naar de plek waar de beweging begint
        const p = zBot.speler.getWorldPosition(V()), dx = p.x - L.pos.x, dz = p.z - L.pos.z, d = Math.hypot(dx, dz), s = Math.min(d, 2.2 * dt);
        if (d > 0.05) { L.pos.x += dx / d * s; L.pos.z += dz / d * s; L.pos.y = Math.max(0, W.hoogte(L.pos.x, L.pos.z)); L.yaw = Math.atan2(dx, dz); zeilHouding(m, 1, 0, 1.2); sp.g.position.copy(L.pos); sp.g.rotation.set(0, L.yaw, 0); return; }
        for (const k of kippen.lijst ?? []) if (opZeil(k.g.position, 0.6)) { const c = zeilO.getWorldPosition(V()), a = Math.atan2(k.g.position.x - c.x, k.g.position.z - c.z); k.doel = { x: c.x + Math.sin(a) * 5, z: c.z + Math.cos(a) * 5 }; k.ren = 1; k.wacht = 0; }   // kippen van het zeil af
      } }
    zeil.aanloop = false;
    const t0 = zeil.t; zetZeil(zeil.t + (uit ? 1 : -1) * dt * zeil.tempo);
    for (const k of TL.klap) if ((t0 - k) * (zeil.t - k) < 0) geluid.speel("zwiep", { gain: 0.14, rate: 0.7 });   // het doek slaat om
    if (m && L) zeilSpeler(dt, sp);
    if (uit ? zeil.t >= TL.duur : zeil.t <= 0) { zeil.open = uit; zeil.bezig = null; zeilLos(); if (L) L.wankel = 0; }
  }
  /** De speler volgt de clip: voeten en kijkrichting uit de botten, houding uit zijn snelheid en de hoogte van zijn handen. */
  function zeilSpeler(dt, sp) {
    const m = sp.m, L = sp.loop, p = zBot.speler.getWorldPosition(V()), k = zBot.kijk.getWorldPosition(V()), sterk = opLijn(TL.greep, zeil.t);
    L.pos.set(p.x, Math.max(0, W.hoogte(p.x, p.z)), p.z); L.yaw = Math.atan2(k.x - p.x, k.z - p.z); sp.g.position.copy(L.pos); sp.g.rotation.set(0, L.yaw, 0);
    const vaart = Math.hypot(zeil.v.x, zeil.v.z), vooruit = (zeil.v.x * Math.sin(L.yaw) + zeil.v.z * Math.cos(L.yaw)) * (zeil.bezig === "op" ? -1 : 1) >= -0.05 ? 1 : -1;
    const hand = (zBot.greepL.getWorldPosition(V()).y + zBot.greepR.getWorldPosition(V()).y) / 2 - L.pos.y, loopt = klem((vaart - 0.12) / 0.25);
    const wh = sterk * klem((0.62 - hand) / 0.4) * (1 - 0.45 * loopt), wl = loopt * (1 - wh), f = dt > 0 ? Math.min(1, dt * 7) : 1;
    zeil.wl += (wl - zeil.wl) * f; zeil.wh += (wh - zeil.wh) * f; zeilHouding(m, zeil.wl, zeil.wh, vooruit * Math.min(1.5, Math.max(0.5, vaart / 1.2)));
    if (dt === 0) m.mixer.update(0);
    reik(sp, m, sterk);
  }

  return {
    jbl, zak,
    /** Het afdekzeil (Paul, lokaal 30-11); naar(t, speler) zet doek en speler stil op tijd t van de clip (voor de tests). */
    zeil: { o: zeilO, bot: zBot, get tijdlijn() { return TL; }, get open() { return zeil.open; }, get bezig() { return zeil.bezig; }, get t() { return zeil.t; }, staat: zeil, begin: beginZeil,
      naar(t, sp) { zeil.aanloop = false; zetZeil(t - 0.1); zetZeil(t); if (sp?.m) zeilSpeler(0, sp); } },
    /** Wat kun je hier doen? Geeft { A, B } met { tekst, doe() } of null. */
    acties(pos, hand) {
      const bijZak = zak.getWorldPosition(V()).distanceTo(pos) < 1.7, bijJbl = jbl && jbl.getWorldPosition(V()).distanceTo(pos) < 2.6;
      if (zeil.bezig) return { A: { tekst: "", doe() {} }, B: { tekst: "", doe() {} }, voeren: true };   // tijdens het uitklappen geen knoppen (Paul, lokaal 30-11)
      let A = null, B = null;
      if (bijJbl) A = { tekst: muziek.aan ? "Stil" : "Muziek", doe: () => { muziek.aan = !muziek.aan; if (muziek.aan) muziek.nr = (muziek.nr + 1) % muziek.lijst.length; } };
      if (bijZak && !voer.inHand) { A = { tekst: "Schep", doe: () => pakSchep(hand()) }; if (voer.giet < 0) B = { tekst: "Halibut", doe: () => { voer.giet = 0; } }; }
      else if (voer.inHand) { A = bijZak ? { tekst: "Neerleggen", doe: legSchep } : { tekst: "Voeren", doe: () => { voer.gooi = 0; } }; }
      if (!A && !voer.inHand && bijZeil(pos)) A = { tekst: zeil.open ? "Opvouwen" : "Uitklappen", doe: beginZeil };   // het afdekzeil (Paul, lokaal 30-11)
      return { A, B, voeren: voer.inHand };
    },
    /** dt; speler = { pos, yaw, m, g, loop } (m, g en loop alleen bij vrij rondlopen: voor het afdekzeil) */
    stap(dt, speler) {
      // over het uitgeklapte zeil lopen hoor je (geluid "zeil-stap": speelt zodra er een echte opname is, assets/geluid/zeil-stap.mp3)
      if (zeil.open && !zeil.bezig && speler.loop?.v > 0.4 && opZeil(speler.pos, 0)) { zeil.stapT = (zeil.stapT ?? 0) - dt * Math.max(1, speler.loop.v / 2.2); if (zeil.stapT <= 0) { zeil.stapT = 0.42; geluid.speel("zeil-stap", { gain: 0.35, rate: tussen(0.9, 1.15) }); } }
      // de schep in de hand volgens de greepbank (assets/grepen.json): de steel in de handpalm, de vingers eromheen (lokaal 30-11)
      if (voer.inHand && speler.m) W.houd?.(speler.m, schepM, "spullen/voerschep.glb", voer.gooi >= 0 ? "voeren" : "vasthouden");
      // gooien: na een halve seconde zwaaien vliegen de pellets
      if (voer.gooi >= 0) { voer.gooi += dt; if (voer.gooi > 0.42 && !voer.gegooid) { voer.gegooid = true; gooi(V(Math.sin(speler.yaw), 0, Math.cos(speler.yaw))); geluid.speel("zwiep", { gain: 0.4, rate: 1.3 }); } if (voer.gooi > 1.1) { voer.gooi = -1; voer.gegooid = false; } }
      let n = 0;
      for (let i = vlucht.length - 1; i >= 0; i--) { const f = vlucht[i]; f.v.y -= 9.8 * dt; f.p.addScaledVector(f.v, dt);
        if (f.p.y < 0.02 && W.inWater(f.p.x, f.p.z)) { if (i % 6 === 0) geluid.speel("plons-meerval", { gain: 0.05, rate: 2.2 }); vlucht.splice(i, 1); continue; }
        { const gy = W.vloer(f.p.x, f.p.z); if (f.v.y < 0 && f.p.y <= gy + 0.011 && !W.inWater(f.p.x, f.p.z)) { f.p.y = gy + 0.011; ligt.push({ p: f.p, t: 60 }); if (ligt.length > LIGT) ligt.shift(); if (lokT <= 0) { lok(f.p.x, f.p.z); lokT = 0.6; }   /* één keer per worp */ vlucht.splice(i, 1); continue; } }
        if (f.p.y < -0.5) { vlucht.splice(i, 1); continue; }
        tmp.position.copy(f.p); tmp.updateMatrix(); bol.setMatrixAt(n++, tmp.matrix); }
      lokT -= dt;
      { const D = ligt.length || W.teckels ? dieren() : [];
        for (const e of D) { const a = e.a; if (a.vol > 0) a.vol -= dt; if (a.moet >= 0 && (a.moet -= dt) < 0 && (e.kip ? !e.d.vlucht : !e.d.jacht)) poepNu(e, speler); if (a.komt && (a.komt.na -= dt) <= 0) { if (vrij(e)) stuur(e); else a.komt = null; }
          // zolang er nog ligt: af en toe (ieder op zijn eigen moment) kijkt hij opnieuw, als hij nog trek heeft
          if (ligt.length && !a.komt && vrij(e) && (a.kijk -= dt) <= 0) { a.kijk = a.terug_s * tussen(0.6, 1.5); const l = ligt[(Math.random() * ligt.length) | 0]; if (Math.hypot(e.p.x - l.p.x, e.p.z - l.p.z) < a.ruikt_m && Math.random() < a.trek * 0.6) a.komt = { x: l.p.x + tussen(-0.3, 0.3), z: l.p.z + tussen(-0.3, 0.3), na: tussen(0, 1.5) }; } }
        for (let i = ligt.length - 1; i >= 0; i--) { const l = ligt[i]; l.t -= dt; let weg = l.t <= 0;
          if (!weg) for (const e of D) if (vrij(e) && Math.hypot(e.p.x - l.p.x, e.p.z - l.p.z) < 0.45 && Math.random() < dt * 2.5) { weg = true; const a = e.a; if (++a.gegeten >= a.vol_na) { a.gegeten = 0; a.vol = a.vol_s * tussen(0.7, 1.3); } if (++a.buik >= a.poep.per_pellets && a.moet < 0) { a.buik = 0; a.moet = a.poep.na_s * tussen(0.6, 1.4); } break; }
          if (weg) { ligt.splice(i, 1); continue; } tmp.position.copy(l.p); tmp.updateMatrix(); bol.setMatrixAt(n++, tmp.matrix); } }
      bol.count = n; bol.instanceMatrix.needsUpdate = true; bol.material.color.set(voer.geweekt > 0.5 ? "#3a1a0c" : "#7a3a1c");
      // de halibut gieten: de fles komt omhoog, kantelt boven de zak, giet en gaat terug
      if (voer.giet >= 0) { voer.giet += dt; const t = voer.giet, boven = zak.position.clone().add(V(0, 0.55, 0)), k = t < 0.8 ? glad(t / 0.8) : t < 2.8 ? 1 : 1 - glad((t - 2.8) / 0.8);
        fles.position.copy(flesRust.p).lerp(boven, k); fles.rotation.set(0, flesRust.r.y, k * 2.1);
        if (t > 0.8 && t < 2.8) { voer.geweekt = Math.min(1, voer.geweekt + dt / 2); pelMat.forEach((m, i) => { m.color.copy(pelKleur[i]).multiplyScalar(1 - 0.45 * voer.geweekt); m.roughness = 0.9 - 0.6 * voer.geweekt; }); }
        if (t > 3.6) { voer.giet = -1; fles.position.copy(flesRust.p); fles.rotation.copy(flesRust.r); } }
      stapRobot(dt);
      stapZeil(dt, speler);   // het afdekzeil uitklappen / opvouwen (Paul, lokaal 30-11)
      // de JBL: muziek uit de speaker, zachter op afstand
      if (geluid.ctx && jbl) { const d = jbl.getWorldPosition(V()).distanceTo(speler.pos), sterk = muziek.aan ? Math.max(0, 0.55 * (1 - d / 28)) : 0;
        for (const [i, n_] of muziek.lijst.entries()) geluid.muziek(n_, i === muziek.nr ? sterk : 0); }
    },
  };
}
