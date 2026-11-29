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
  const D = dom.groep, st = (n) => dom.steigers.find((s) => s.naam === n), DEK = st("midden").dek;
  const schaduw = (o) => o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  /** Zet een model in het domein: lokaal (x, z), op het dek of op de grond, draai r (0 = met de voorkant naar het water). */
  const zet = (o, x, z, r = 0, dek = false) => { o.position.set(x, dek ? DEK : dom.gy(x, z), z); o.rotation.y = r; schaduw(o); D.add(o); o.updateMatrixWorld(true); return o; };
  const [maden, pellets, halibut, schep, tent, robotG, kabelG, voedingG] = await Promise.all(["aas/madenbakje-open.glb", "aas/pellets-10kg-open.glb", "aas/halibut-dynamite-open.glb", "spullen/voerschep.glb",
    "kamperen/trakker-tempest.glb", "zwembad/robot.glb", "zwembad/kabel.glb", "zwembad/voeding.glb"].map(laad));

  // ---------- 1. de madenbak op de linker steiger; de maden kruipen eruit, de kippen komen pikken ----------
  const SL = st("links"), bak = zet(maden.scene, SL.x + 2.8, SL.z0 + 0.9, 0.6, true);
  { const m = new THREE.AnimationMixer(bak), c = maden.animations.find((a) => a.name === "kruipen"); if (c) m.clipAction(c).play(); mixers.push(m); }
  const bakW = bak.getWorldPosition(V()); kippen.voer = [{ x: bakW.x, z: bakW.z }];

  // ---------- 2. pellets, voerschep en halibut op de middelste steiger ----------
  const SM = st("midden"), zak = zet(pellets.scene, SM.x + 3.3, SM.z0 + 0.0, -0.4, true);
  const fles = zet(halibut.scene, SM.x + 3.75, SM.z0 + 0.3, 0.3, true), flesRust = { p: fles.position.clone(), r: fles.rotation.clone() };
  const schepM = schep.scene, schepRust = new THREE.Group(); zet(schepRust, SM.x + 2.85, SM.z0 - 0.15, 1.2, true);
  schepM.rotation.set(Math.PI / 2, 0, 0); schepRust.add(schepM); schaduw(schepM);   // plat op het dek
  const greep = schepM.getObjectByName("greep"), midden = schepM.getObjectByName("schep-midden");
  // de pellets bovenin de zak: worden donker en glimmend als de halibut erover gaat
  const pelMat = []; zak.traverse((o) => { if (o.isMesh && /pellets-boven/.test(o.material.name)) { o.material = o.material.clone(); pelMat.push(o.material); } });
  const pelKleur = pelMat.map((m) => m.color.clone());
  for (const o of [bak, zak, fles]) blok?.(o);
  // de pellets die je ingooit: echte bolletjes (20 mm), rood-bruin
  const N = 40, bol = new THREE.InstancedMesh(new THREE.SphereGeometry(0.011, 6, 5), new THREE.MeshStandardMaterial({ color: "#7a3a1c", roughness: 0.7 }), N);
  bol.frustumCulled = false; bol.count = 0; scene.add(bol); const vlucht = [], tmp = new THREE.Object3D();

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

  // ---------- 3. de karpertent op het gras bij de rechter steiger, open naar het water, met stretcher en JBL ----------
  const SR = st("rechts"), tx = SR.x - 3.8, tz = dom.oeverZ(tx) - 4.2, tentO = zet(tent.scene, tx, tz, 0.15);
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
  const R = { x: ZB.x - ZB.b / 2 + 0.4, baan: 0, rich: 1, fase: "rij", h: 0, t: 0 };
  const BANEN = Math.floor((ZB.d - 0.6) / 0.45), baanZ = (i) => ZB.z - ZB.d / 2 + 0.35 + i * 0.45;
  function stapRobot(dt) {
    const wand = R.rich > 0 ? ZB.x + ZB.b / 2 - 0.25 : ZB.x - ZB.b / 2 + 0.25;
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

  return {
    jbl, zak,
    /** Wat kun je hier doen? Geeft { A, B } met { tekst, doe() } of null. */
    acties(pos, hand) {
      const bijZak = zak.getWorldPosition(V()).distanceTo(pos) < 1.7, bijJbl = jbl && jbl.getWorldPosition(V()).distanceTo(pos) < 2.6;
      let A = null, B = null;
      if (bijJbl) A = { tekst: muziek.aan ? "Stil" : "Muziek", doe: () => { muziek.aan = !muziek.aan; if (muziek.aan) muziek.nr = (muziek.nr + 1) % muziek.lijst.length; } };
      if (bijZak && !voer.inHand) { A = { tekst: "Schep", doe: () => pakSchep(hand()) }; if (voer.giet < 0) B = { tekst: "Halibut", doe: () => { voer.giet = 0; } }; }
      else if (voer.inHand) { A = bijZak ? { tekst: "Neerleggen", doe: legSchep } : { tekst: "Voeren", doe: () => { voer.gooi = 0; } }; }
      return { A, B, voeren: voer.inHand };
    },
    /** dt; speler = { pos, yaw, m } */
    stap(dt, speler) {
      // gooien: na een halve seconde zwaaien vliegen de pellets
      if (voer.gooi >= 0) { voer.gooi += dt; if (voer.gooi > 0.42 && !voer.gegooid) { voer.gegooid = true; gooi(V(Math.sin(speler.yaw), 0, Math.cos(speler.yaw))); geluid.speel("zwiep", { gain: 0.4, rate: 1.3 }); } if (voer.gooi > 1.1) { voer.gooi = -1; voer.gegooid = false; } }
      let n = 0;
      for (let i = vlucht.length - 1; i >= 0; i--) { const f = vlucht[i]; f.v.y -= 9.8 * dt; f.p.addScaledVector(f.v, dt);
        if (f.p.y < 0.02 && W.inWater(f.p.x, f.p.z)) { if (i % 6 === 0) geluid.speel("plons-meerval", { gain: 0.05, rate: 2.2 }); vlucht.splice(i, 1); continue; }
        if (f.p.y < -0.5) { vlucht.splice(i, 1); continue; }
        tmp.position.copy(f.p); tmp.updateMatrix(); bol.setMatrixAt(n++, tmp.matrix); }
      bol.count = n; bol.instanceMatrix.needsUpdate = true; bol.material.color.set(voer.geweekt > 0.5 ? "#3a1a0c" : "#7a3a1c");
      // de halibut gieten: de fles komt omhoog, kantelt boven de zak, giet en gaat terug
      if (voer.giet >= 0) { voer.giet += dt; const t = voer.giet, boven = zak.position.clone().add(V(0, 0.55, 0)), k = t < 0.8 ? glad(t / 0.8) : t < 2.8 ? 1 : 1 - glad((t - 2.8) / 0.8);
        fles.position.copy(flesRust.p).lerp(boven, k); fles.rotation.set(0, flesRust.r.y, k * 2.1);
        if (t > 0.8 && t < 2.8) { voer.geweekt = Math.min(1, voer.geweekt + dt / 2); pelMat.forEach((m, i) => { m.color.copy(pelKleur[i]).multiplyScalar(1 - 0.45 * voer.geweekt); m.roughness = 0.9 - 0.6 * voer.geweekt; }); }
        if (t > 3.6) { voer.giet = -1; fles.position.copy(flesRust.p); fles.rotation.copy(flesRust.r); } }
      stapRobot(dt);
      // de JBL: muziek uit de speaker, zachter op afstand
      if (geluid.ctx && jbl) { const d = jbl.getWorldPosition(V()).distanceTo(speler.pos), sterk = muziek.aan ? Math.max(0, 0.55 * (1 - d / 28)) : 0;
        for (const [i, n_] of muziek.lijst.entries()) geluid.muziek(n_, i === muziek.nr ? sterk : 0); }
    },
  };
}
