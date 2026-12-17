// Pauls spullen in het spel (issue #12): de madenbak op de linker steiger (de kippen eten eruit), pellets met de voerschep
// en de Marine Halibut op de middelste steiger, de karpertent met stretcher en JBL op het gras bij de rechter steiger (de JBL
// kun je aan- en uitzetten, met echte muziek), en de zwembadrobot die in banen het zwembad schoonmaakt, met zijn drijvende
// kabel naar de voeding. De modellen zijn van Paul (assets/aas, spullen, kamperen, zwembad; zie bronnen.json).
import * as THREE from "three";
import { V, tussen, klem, glad, kortsteHoek, afstandXZ } from "./wiskunde.js";
import { laadGlb } from "./lader.js";
import { maakVoeren } from "./voeren.js";   // voeren met de schep, bak vullen, halibut, omscheppen (S11/S17, lokaal 1-12)


/**
 * dom = het domein (groep, gy, oeverZ, steigers, zwembad); W = de wereld; kippen; geluid { speel, zet };
 * blok(o) = zet o in de botsing; hand() = het handbot van de speler; DEK = hoogte van de steigers (lokaal).
 */
export async function laadSpullen({ scene, dom, W, kippen, geluid, blok, mixers }) {
  const D = dom.groep, st = (n) => dom.steigers.find((s) => s.naam === n);
  const schaduw = (o) => o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  /** Zet een model in het domein: lokaal (x, z), draai r (0 = met de voorkant naar het water). Het staat op W.vloer: de steiger (ook het verhoogde deel),
   *  de tegels, anders het gras. (lokaal 1-12; eerst één vaste dekhoogte voor alles met dek = true, en de grashoogte voor de rest: de zak, de fles en de
   *  schep zakten 18,5 cm in het verhoogde deel van de middelste steiger, de voeding van de zwembadrobot in de tegelrand.) dek blijft voor de oude aanroepen. */
  const zet = (o, x, z, r = 0, dek = false) => { const w = dom.wereld(x, 0, z); o.position.set(x, W.vloer(w.x, w.z), z); o.rotation.y = r; schaduw(o); D.add(o); o.updateMatrixWorld(true); return o; };
  const [maden, pellets, halibut, schep, tent, robotG, kabelG, voedingG, vakantieboot, zeilG, stalenG, koelG] = await Promise.all(["aas/madenbakje-open.glb", "aas/pellets-10kg-open.glb", "aas/halibut-dynamite-open.glb", "spullen/voerschep.glb",
    "kamperen/trakker-tempest.glb", "zwembad/robot.glb", "zwembad/kabel.glb", "zwembad/voeding.glb", "boten/vakantieboot.glb", "spullen/afdekzeil-uitklap.glb", "boten/stalen-bootje.glb", "spullen/koelvries.glb"].map(laadGlb));   // + het uitklapbare afdekzeil (Paul, lokaal 30-11)

  // ---------- 1. de madenbak op de linker steiger; de maden kruipen eruit, de kippen komen pikken ----------
  const SL = st("links"), bak = zet(maden.scene, SL.x + 2.8, SL.z0 + 0.9, 0.6, true);
  { const m = new THREE.AnimationMixer(bak), c = maden.animations.find((a) => a.name === "kruipen"); if (c) m.clipAction(c).play(); mixers.push(m); }
  const bakW = bak.getWorldPosition(V()); kippen.voer = [{ x: bakW.x, z: bakW.z }];

  // ---------- 2. pellets, voerschep en halibut op de middelste steiger ----------
  const SM = st("midden"), zak = zet(pellets.scene, SM.x - 3.35, SM.z0 + 0.15, 0.25, true);   // naast de grote zwarte bak (Paul, lokaal 30-11)
  // (lokaal 1-12, S17) de fles staat waar het personage hem op één knie kan pakken: 55 cm voor de grote zwarte bak (de prullenbak, src/domein.js) en dan
  // een halve meter verder naar het water (src/voeren.js giet); eerst stond hij naast de zak en kwam hij vanzelf omhoog
  const fles = zet(halibut.scene, SM.x - 4.08, SM.z0 + 1.23, 0.3, true);
  const schepM = schep.scene, schepRust = new THREE.Group(); zet(schepRust, SM.x - 3.55, SM.z0 + 0.75, 0.3, true);
  schepRust.add(schepM); schaduw(schepM);   // plat op het dek, de open kant boven (lokaal 1-12: eerst rotation.x = 90°, dan lag hij op zijn kant)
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
  const poepNu = (e, speler) => { const a = e.a, p = e.p, afst = speler?.pos ? afstandXZ(p, speler.pos) : 99;
    if (e.kip) { const yaw = e.d.g.rotation.y; W.teckels?.drolOp(p.x - Math.sin(yaw) * 0.12, p.z - Math.cos(yaw) * 0.12, a.poep.maat); e.d.wacht = Math.max(e.d.wacht ?? 0, 0.8); }
    else { e.d.wacht = Math.max(e.d.wacht ?? 0, 2.6); e.d.poepT = 1.8; e.d.doel = { x: p.x, z: p.z }; }   // de teckel hurkt eerst (teckels.js), dan ligt het er
    if (afst < 18 && Math.random() < a.poep.hoorbaar) geluid.speel("poep", { gain: Math.max(0.12, 0.7 - afst / 26), rate: e.kip ? 1.5 : tussen(0.9, 1.1) }); };
  const dieren = () => [...kippen.lijst.map((k) => ({ d: k, p: k.g.position, kip: true, a: aard(k, "dieren/kip.glb") })), ...(W.teckels?.lijst ?? []).map((t) => ({ d: t, p: t.groep.position, kip: false, a: aard(t, "dieren/teckel") }))];
  const vrij = (e) => (e.kip ? !e.d.vlucht : !e.d.jacht) && e.a.vol <= 0;
  /** Er valt voer op (x, z): elk dier dat het ruikt en trek heeft, besluit zelf of hij gaat (kans = zijn trek), en wanneer. */
  const lok = (x, z) => { for (const e of dieren()) if (vrij(e) && !e.a.komt && !e.a.pel && Math.hypot(e.p.x - x, e.p.z - z) < e.a.ruikt_m && Math.random() < e.a.trek) e.a.komt = { x: x + tussen(-0.6, 0.6), z: z + tussen(-0.6, 0.6), na: e.a.aarzelt_s * tussen(0.4, 1.3) }; };
  // (lokaal nr. 77) Een dier kiest één pellet en houdt die vast tot hij op is; daarna de dichtste van hetzelfde hoopje. Eerst koos elk dier om de paar
  // seconden een willekeurige pellet uit alles wat er lag (ook midden onder het eten) en rende hij er 2,5 s lang heen: wie er eerder was, bleef rennen en trilde over zijn doel.
  const dichtste = (x, z, max) => { let b = null, bd = max; for (const l of ligt) { const d = Math.hypot(l.p.x - x, l.p.z - z); if (d < bd) { bd = d; b = l; } } return b; };
  const naarPel = (e, l, ren) => { const dx = e.p.x - l.p.x, dz = e.p.z - l.p.z, d = Math.hypot(dx, dz) || 1, af = e.kip ? 0.1 : 0.24;   // met de bek bij de pellet, niet met het midden erop
    e.a.pel = l; e.d.doel = e.a.pelDoel = { x: l.p.x + (dx / d) * af, z: l.p.z + (dz / d) * af }; e.d.wacht = 0; e.d.eet = true; if (e.kip) e.d.ren = ren ? 1 : 0; else e.d.rent = ren ? 2.5 : 0; };
  const stuur = (e) => { const k = e.a.komt, ren = Math.random() < e.a.rent && afstandXZ(k, e.p) > 2, l = dichtste(k.x, k.z, 1.2); e.a.komt = null;
    if (l) naarPel(e, l, ren); else { e.d.doel = { x: k.x, z: k.z }; e.d.wacht = 0; if (e.kip) e.d.ren = ren ? 1 : 0; else e.d.rent = ren ? 2.5 : 0; } };

  // (lokaal 1-12, S11/S17) schep, bak, fles en de handelingen staan in src/voeren.js; hier alleen de pellets die vliegen (en daarna blijven liggen)
  const voer = { geweekt: 0 };
  const VR = maakVoeren({ scene, dom, W, geluid, zak, fles, schepM, schepRust, pelMat: pelMat[0],
    werp: (p, v, bron) => { vlucht.push({ p, v }); if (vlucht.length > N) vlucht.splice(0, vlucht.length - N); voer.geweekt = bron ?? 0; } });
  void greep; void midden; void pelKleur;

  // ---------- 3. de karpertent op het gras bij de linker steiger, net naast de boom, open naar de picknicktafel, met stretcher en JBL ----------
  // (Paul, lokaal 29-11: de tent stond bij de rechter steiger; daar ligt nu de vakantieboot)
  const SR = st("rechts"), tx = 22.8, tz = dom.oeverZ(tx) - 4.6, tentO = zet(tent.scene, tx, tz, Math.atan2(-6.5 - tx, dom.oeverZ(-6.5) - 6 - tz)); W.tent = tentO;   // (Bob 8-12) de stoeltjes, kratten en blikjes staan rondom de tent (main.js)
  // ---------- 3b. de vakantieboot (AM 780, 7,80 m, op ware grootte) afgemeerd langs de rechter steiger, tegen de banden ----------
  { const b = vakantieboot.scene; b.traverse((o) => { if (o.isMesh && [o.material].flat().some((m) => m?.name === "onzichtbaar")) o.visible = false; });   // loopvlak, botsvorm, watermasker
    b.position.set(SR.x, 0, SR.z0 + 2.15 + 0.3 + 1.26); b.rotation.y = Math.PI / 2; schaduw(b); D.add(b); b.updateMatrixWorld(true); W.vakantieboot = b; }
  // ---------- 3c. het stalen roeibootje (Bobs foto), omgekeerd op de kant tussen de picknicktafel en het water (Paul, lokaal 1-12) ----------
  // Ondersteboven zoals je een roeibootje op het gras laat liggen (geen regen erin), de punt schuin naar het water. Hij volgt de helling van het gras.
  { const b = stalenG.scene; b.traverse((o) => { if (o.isMesh && ([o.material].flat().some((m) => m?.name === "onzichtbaar") || /botsing|water-masker/.test(o.name))) o.visible = false; });
    // de elektromotor eraf en ernaast op het gras: met de motor erop leunde het omgekeerde bootje op de motorsteun en zweefde het (lokaal 1-12)
    const motor = b.getObjectByName("motor"), thuis = motor ? { p: motor.position.clone(), q: motor.quaternion.clone(), s: motor.scale.clone(), ouder: motor.parent } : null; if (motor) motor.removeFromParent();   // thuis: zo gaat hij er weer op als het bootje het water in gaat (src/blauweboot.js)
    const lx = -14, lz = dom.oeverZ(-14) - 4.2, g = new THREE.Group();   /* (Bob 8-12) niet meer onder de buitentafel (die is verplaatst): een stuk verder, naast de struiken bij de oever (die beginnen bij x -13) */ g.add(b); b.rotation.set(0, 0, Math.PI); b.updateMatrixWorld(true);   // omgekeerd om de lengteas
    const bb = new THREE.Box3(); b.traverse((o) => { if (o.isMesh && o.visible) bb.expandByObject(o); }); b.position.y = -bb.min.y;   // de rand op de grond
    const w = (x, z) => { const q = dom.wereld(x, 0, z); return W.vloer(q.x, q.z); }, r = 1.25, cr = Math.cos(r), sr = Math.sin(r);
    const yv = w(lx + sr * 1.6, lz + cr * 1.6), ya = w(lx - sr * 1.6, lz - cr * 1.6), yl = w(lx + cr * 0.45, lz - sr * 0.45), yr = w(lx - cr * 0.45, lz + sr * 0.45);
    zet(g, lx, lz, r); g.position.y = Math.min(yv, ya, yl, yr) + 0.01; g.rotation.set(Math.atan2(ya - yv, 3.2), r, Math.atan2(yl - yr, 0.9), "YXZ"); g.updateMatrixWorld(true);
    blok?.(g); W.stalenBootje = g;
    if (motor) { const m = new THREE.Group(); m.add(motor); motor.position.set(0, 0, 0); motor.rotation.set(0, 0, 0); motor.updateMatrixWorld(true);
      const mb = new THREE.Box3().setFromObject(motor), lang = mb.getSize(V()), plat = lang.y >= Math.max(lang.x, lang.z);   // de motor plat neerleggen: de lange steel langs het gras
      if (plat) motor.rotation.set(0, 0, Math.PI / 2); motor.updateMatrixWorld(true); const mb2 = new THREE.Box3().setFromObject(motor); motor.position.y = -mb2.min.y;
      const mx = lx - Math.cos(r) * 1.0, mz = lz + Math.sin(r) * 1.0; zet(m, mx, mz, r + 0.3); schaduw(m); W.stalenMotor = { motor, groep: m, thuis }; }   // naast het bootje, aan de landkant
  }
  blok?.(tentO);
  // de drank in de tent (S9, lokaal 1-12): de whiskyfles, het whiskyglaasje en een Kronenbourg (de gewone pils) rechtop op de grond, vóór de stretcher
  // links van het midden, zodat je ze door de opening ziet (de JBL staat rechts). Plek in de assen van de tent (x opzij, z = -diepte vanaf de opening).
  // Elk staat zo hoog als het hoogste stuk grond onder zijn voet (de grond helt), op ware grootte uit het bestand. Nog niet op te pakken: het spel kan
  // losse spullen alleen met twee handen dragen (src/fysica.js), en een fles pak je met één hand (R18).
  { const drank = await Promise.all(["drank/whisky.glb", "drank/whisky-glas.glb", "drank/kronenbourg-fles.glb"].map(laadGlb)), c = Math.cos(tentO.rotation.y), s = Math.sin(tentO.rotation.y);
    for (const [i, [lx, lz, r]] of [[-0.42, -0.3, 0.5], [-0.24, -0.22, 0], [-0.6, -0.2, 2.1]].entries()) { const g = drank[i].scene, x = tentO.position.x + lx * c + lz * s, z = tentO.position.z - lx * s + lz * c;
      zet(g, x, z, tentO.rotation.y + r); const bb = new THREE.Box3().setFromObject(g), rr = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2; let y = -Infinity;
      for (let a = 0; a < 6.28; a += 0.785) { const w = dom.wereld(x + Math.sin(a) * rr, 0, z + Math.cos(a) * rr); y = Math.max(y, W.vloer(w.x, w.z)); } g.position.y = Math.max(y, g.position.y); g.updateMatrixWorld(true); } }
  const jbl = tentO.getObjectByName("speaker");
  const muziek = { aan: false, nr: 0, lijst: ["muziek-zomer", "muziek-reggae"] };

  // ---------- 4. de zwembadrobot: rijdt in banen over de bodem, gaat de wand op tot de waterlijn, keert ----------
  const ZB = dom.zwembad, bodem = ZB.y - 1.5, waterY = ZB.y - 0.12;
  const robot = robotG.scene; schaduw(robot); D.add(robot); robot.userData.clips = robotG.animations;   /* src/main.js: wat beweegt, blijft apart in de bundel */
  const rm = new THREE.AnimationMixer(robot), rc = robotG.animations.find((a) => a.name === "rijden"); if (rc) { const a = rm.clipAction(rc); a.play(); } mixers.push(rm);
  const SNEL = 0.229, kop = robot.getObjectByName("kabel-aansluiting");
  // De koel-vriescombinatie rechts tegen de muur van het lage bakstenen gebouw aan de zwembadkant (gezien vanaf het zwembad), en de voeding van de
  // zwembadrobot ernaast. Straks komt hier om de hoek een deur naar een opbergruimte voor het aas en de accu's. (Paul, lokaal 1-12)
  // Muur: de voorgevel van het gebouw (domein.js, gebouw x 4,1–15,2, z −6,0–0); het raam rechts zit op x 13,15–14,05.
  const KX = 14.62, VX = 13.75;
  { const k = koelG.scene; k.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(k), diep = bb.max.z - bb.min.z; zet(k, KX, 0.03 + diep / 2 - (bb.max.z + bb.min.z) / 2, 0); blok?.(k); W.koelkast = k; }
  const voeding = voedingG.scene; zet(voeding, VX, 0.35, 0); blok?.(voeding);
  const kabelUit = voeding.getObjectByName("kabel-uit");
  const kabel = kabelG.scene; scene.add(kabel); let kabelBotten = [];
  kabel.traverse((o) => { if (o.isSkinnedMesh) o.frustumCulled = false; if (o.isBone && /^kabel_\d+$/.test(o.name)) kabelBotten[+o.name.split("_")[1]] = o; });
  kabelBotten = kabelBotten.filter(Boolean); const kabelRust = kabelBotten.map((b) => b.quaternion.clone());
  // de baan: x langs de lange kant, banen naast elkaar in z
  const R = { x: ZB.x - ZB.b / 2 + 2.0, baan: 0, rich: 1, fase: "rij", h: 0, t: 0 };
  const BANEN = Math.floor((ZB.d - 0.6) / 0.45), baanZ = (i) => ZB.z - ZB.d / 2 + 0.35 + i * 0.45;
  function stapRobot(dt) {
    const trap = ZB.trap ? ZB.trap.x1 - ZB.trap.x0 + 0.15 : 1.55;   // de trap loopt over de hele korte kant (domein.js, Bob 3-12): elke baan keert 15 cm vóór de onderste trede
    const wand = R.rich > 0 ? ZB.x + ZB.b / 2 - 0.25 : ZB.x - ZB.b / 2 + 0.25 + trap;
    let y = bodem, pitch = 0, x = R.x, z = baanZ(R.baan);
    if (R.fase === "rij") { R.x += R.rich * SNEL * dt; x = R.x; if ((R.x - wand) * R.rich >= 0) { R.x = wand; R.fase = "op"; R.h = 0; } }
    else if (R.fase === "op" || R.fase === "neer") {
      R.h += (R.fase === "op" ? 1 : -1) * SNEL * dt; const top = waterY - bodem - 0.3;
      if (R.fase === "op" && R.h >= top) { R.fase = "wacht"; R.t = 0; }
      if (R.fase === "neer" && R.h <= 0) { R.h = 0; R.fase = "rij"; R.rich *= -1; R.baan = (R.baan + 1) % BANEN; }
      x = wand + R.rich * 0.05; y = bodem + Math.max(0, R.h); pitch = R.h > 0.02 ? -Math.PI / 2 : 0;
    } else if (R.fase === "wacht") { R.t += dt; x = wand + R.rich * 0.05; y = waterY - 0.3; pitch = -Math.PI / 2; if (R.t > 1.5) R.fase = "neer"; }
    robot.position.set(x, y, z); robot.rotation.set(pitch, R.rich > 0 ? Math.PI / 2 : -Math.PI / 2, 0, "YXZ");
    rm.timeScale = R.fase === "wacht" ? 0 : 1;
    // de kabel: van de robot recht omhoog naar het water, drijvend naar de rand bij de voeding, over de rand naar de voeding
    robot.updateMatrixWorld(true); voeding.updateMatrixWorld(true);
    const a = kop.getWorldPosition(V()), e = kabelUit.getWorldPosition(V()), wy = dom.wereld(0, waterY, 0).y;
    // over de rand aan de kant van het gebouw, recht tegenover de voeding, en dan over de tegels en het gras naar de voeding (lokaal 1-12)
    const rand = dom.wereld(VX, ZB.y + 0.02, ZB.z - ZB.d / 2 + 0.3), opp = V(a.x, wy, a.z), voorRand = rand.clone().setY(wy);
    const grond = (lz) => { const q = dom.wereld(VX, 0, lz); q.y = W.vloer(q.x, q.z) + 0.012; return q; };
    const curve = new THREE.CatmullRomCurve3([a, a.clone().lerp(opp, 0.6), opp, opp.clone().lerp(voorRand, 0.5).setY(wy), voorRand, rand, grond(ZB.z - ZB.d / 2 - 0.25), grond(2.4), grond(1.0), e]);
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
  const opLijn = (lijst, t) => { let i = 0; while (i < lijst.length - 2 && t > lijst[i + 1][0]) i++; const [a, b] = [lijst[i], lijst[i + 1]]; return a[1] + (b[1] - a[1]) * klem((t - a[0]) / (b[0] - a[0])); };
  /** Zet het doek op tijd t van de clip (0 = pak, TL.duur = uitgespreid); de kreukels komen pas als een baan plat ligt. */
  function zetZeil(t) { zeil.t = klem(t / TL.duur) * TL.duur; za.time = Math.min(zeil.t, TL.duur - 1e-3); zm.update(0);
    TL.relief.forEach(([a, b], i) => { const k = glad(klem((zeil.t - a) / (b - a))); for (const o of zDoek) o.morphTargetInfluences[i] = k; }); zeilO.updateMatrixWorld(true);
    const p = zBot.speler.getWorldPosition(V()); if (zeil.vt >= 0 && Math.abs(zeil.t - zeil.vt) > 1e-4) zeil.v.copy(p).sub(zeil.vp).divideScalar(Math.abs(zeil.t - zeil.vt)); zeil.vp.copy(p); zeil.vt = zeil.t; }
  zetZeil(0);
  const opZeil = (pos, rand) => { const l = zeilO.worldToLocal(pos.clone()); return Math.abs(l.x) < 1.5 + rand && Math.abs(l.z) < 2 + rand; };
  // het uitgeklapte zeil is een vloer: je voeten, hoopjes en pellets liggen erop, niet eronder (lokaal 30-11)
  // (lokaal 1-12) en wel op de echte hoogte van het doek: het ligt niet vlak (kreukels, de randen en de naden liggen tot 6,5 cm hoger). Eén keer per keer
  // uitklappen een raster van 10 cm met het hoogste punt van het doek per vakje; eerst was de vloer overal 1,2 cm boven de grond en zakten de voeten erin.
  const zeilRaster = () => { const R = new Map(), v = V(), l = V(); zeilO.updateMatrixWorld(true);
    for (const o of zDoek) { const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); l.copy(v); zeilO.worldToLocal(l); const k = Math.round(l.x / 0.1) + "," + Math.round(l.z / 0.1), h = R.get(k); if (h === undefined || v.y > h) R.set(k, v.y); } }
    return R; };
  { const _z = V(); W.extraVloer?.push((x, z) => { if (!(zeil.open && !zeil.bezig && opZeil(_z.set(x, zeilO.position.y, z), 0))) return null; zeil.raster ??= zeilRaster(); zeilO.worldToLocal(_z.set(x, zeilO.position.y, z));
    const i = Math.round(_z.x / 0.1), j = Math.round(_z.z / 0.1); let h = zeil.raster.get(i + "," + j); if (h === undefined) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = zeil.raster.get(i + a + "," + (j + b)); if (q !== undefined && (h === undefined || q > h)) h = q; }
    return h ?? zeilO.position.y + 0.012; }); }
  const bijZeil = (pos) => zeil.open ? opZeil(pos, 1.3) : zeilO.localToWorld(V(-1.3125, 0, -1.8)).distanceTo(pos) < 1.6;
  function beginZeil() { zeil.raster = null; zeil.bezig = zeil.open ? "op" : "uit"; zeil.aanloop = true; zeil.vt = -1; zeil.v.set(0, 0, 0); zetZeil(zeil.open ? TL.duur : 0); }
  /** Lopen, hurken en staan door elkaar (gewichten): zo loopt hij gebukt, door de knieën, met het doek in zijn handen. */
  function zeilHouding(m, wl, wh, snel) {
    if (zeil.m !== m) { zeilLos(); zeil.m = m; zeil.act = {}; for (const n of ["hurken", "lopen", "staan"]) { m.zet(n); zeil.act[n] = m.actie; } zeil.dij = ["DEF-thighL", "DEF-thighR"].map((n) => m.object.getObjectByName(n)); zeil.wl = zeil.wh = 0; }
    const A = zeil.act, w = { lopen: wl, hurken: wh, staan: Math.max(0, 1 - wl - wh) };
    for (const n in A) { A[n].stopFading(); A[n].enabled = true; A[n].paused = false; A[n].setEffectiveWeight(w[n]); } A.lopen.timeScale = snel; }
  function zeilLos() { const m = zeil.m, A = zeil.act; if (!m) return; A.lopen.stop(); A.hurken.stop(); for (const n in A) A[n].setEffectiveWeight(1);   /* alle gewichten terug (anders bleef lopen op 0: armen wijd en glijden, Bob 30-11) */ m.actie = A.staan; m.huidig = null; m.los("DEF-hips"); m.los("DEF-spine001"); benenLos(); zeil.m = null; }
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
    // (lokaal 1-12: gemeten op de zolen zelf, het laagste punt van de huid van de voeten; eerst een vaste 8,5 cm onder het enkelbot, en bij hurken met
    //  de tenen omlaag stonden de voeten dan tot 7 cm in het gras)
    const zp = m.zool?.(true), zak = zp ? W.vloer(zp.x, zp.z) - zp.y : 0.085 - (Math.min(m.plek("DEF-footL", V()).y, m.plek("DEF-footR", V()).y) - sp.loop.pos.y);   // de laagste zool óp de vloer eronder (ook omlaag als hij zweeft)
    if (Math.abs(zak) > 0.005 && (zp || zak > 0)) { sp.g.position.y += zak; sp.g.updateMatrixWorld(true); armen(); }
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

  // ---------- 6. gevangen vissen in het zwembad (S16, lokaal 1-12) ----------
  // Wat je vangt (vrij spelen), neem je mee in je handen; bij het bad laat je hem los (knop "Loslaten"), bij de rivier gaat hij terug ("Terug").
  // In het bad zwemt hij rond op ware grootte voor zijn soort en lengte, tussen de wanden en boven de bodem, om de trap en de robot heen.
  // Het bad onthoudt wat erin zit (soort, lengte) in localStorage, ook na opnieuw laden; hooguit 12 vissen.
  // Zwak: er is nog geen visgreep in de greepbank; je draagt hem op twee open handen voor je buik, ook een meerval van twee meter (S16 vraagt daar meer man voor).
  const BAD = { max: 12, sleutel: "peppie-zwembad", vissen: [], inHand: null, handG: null, mee: null };
  const VISMODEL = { Meerval: "meerval", Karper: "karper", Brasem: "brasem", Snoekbaars: "snoekbaars", Barbeel: "snoekbaars" /* geen eigen model: de snoekbaars staat in (slank, zelfde vorm) */ };
  const VISSNEL = { Meerval: 0.22, Karper: 0.32, Brasem: 0.26, Snoekbaars: 0.32, Barbeel: 0.28 };
  const visBron = {}, laadVis = (soort) => { const n = VISMODEL[soort] ?? "brasem"; return (visBron[n] ??= Promise.all([laadGlb(`vis/${n}.glb`), import("../lib/three-addons.js")]).then(([g, { SkeletonUtils }]) => {
    g.scene.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g.scene); return { g, kloon: () => SkeletonUtils.clone(g.scene), L0: b.max.z - b.min.z, H0: b.max.y - b.min.y }; })); };
  /** Een vis op zijn lengte: het bestand heeft de gewone lengte van de soort (kop naar +z, midden in de oorsprong); hier alleen de lengte van dit exemplaar. */
  const maakVis = async (v) => { const M = await laadVis(v.soort), o = M.kloon(), g = new THREE.Group(), k = v.lengte / M.L0; o.scale.setScalar(k); g.add(o); o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } }); g.userData.half = (M.H0 * k) / 2; return g; };
  // (Bob 3-12) "de vissen in het zwembad zijn voor iedereen zichtbaar": het bad heeft 12 vaste plekken (slot 0-11). Elke verandering gaat via
  // steigertalk naar de anderen (spul "zbad-<slot>": [soort, lengte] of [-1] = leeg); de server onthoudt het, dus wie later inlogt, ziet dezelfde vissen.
  const SOORTEN = Object.keys(VISMODEL), meldSlot = (slot) => { const v = BAD.vissen.find((x) => x.slot === slot); W.samen?.spul?.(`zbad-${slot}`, v ? [SOORTEN.indexOf(v.soort), +v.lengte.toFixed(2)] : [-1]); };
  const vrijSlot = () => { for (let i = 0; i < BAD.max; i++) if (!BAD.vissen.some((v) => v.slot === i)) return i; return -1; };
  const badBewaar = () => { try { localStorage.setItem(BAD.sleutel, JSON.stringify(BAD.vissen.map((v) => ({ soort: v.soort, lengte: +v.lengte.toFixed(2), slot: v.slot })))); } catch {} };
  /** Een vis uit het bad halen (Nicole, of een ander deed het): weg, met een plons. */
  const uitBad = (v, plons = true) => { const i = BAD.vissen.indexOf(v); if (i < 0) return; BAD.vissen.splice(i, 1); if (plons) geluid.plons?.(0.3); v.g?.removeFromParent(); badBewaar(); };
  // de ruimte in het bad (lokaal, in de assen van het domein): binnenkant van de wanden, bovenkant van de bodem, het water; de trap in de hoek
  const BIN = { x0: ZB.x - ZB.b / 2 + 0.1, x1: ZB.x + ZB.b / 2 - 0.1, z0: ZB.z - ZB.d / 2 + 0.1, z1: ZB.z + ZB.d / 2 - 0.1, y0: ZB.y - 1.5, y1: waterY };
  const TRAP = { x1: BIN.x0 + 4 * 0.32, z1: BIN.z0 + 1.6 };
  const magIn = (v, x, y, z) => { const m = v.lengte / 2 + 0.08, h = v.half + 0.06; if (x < BIN.x0 + m || x > BIN.x1 - m || z < BIN.z0 + m || z > BIN.z1 - m || y < BIN.y0 + h + 0.05 || y > BIN.y1 - h - 0.08) return false;
    const t = v.lengte * 0.5 + 0.12; if (x < TRAP.x1 + t && z < TRAP.z1 + t) return false;   // niet in of tegen de trap
    const r = robot.position; if (Math.hypot(x - r.x, z - r.z) < v.lengte / 2 + 0.5 && Math.abs(y - r.y) < 0.7) return false;   // niet door de robot
    return true; };
  const nieuwDoel = (v) => { for (let i = 0; i < 40; i++) { const x = tussen(BIN.x0, BIN.x1), z = tussen(BIN.z0, BIN.z1), y = tussen(BIN.y0, BIN.y1); if (magIn(v, x, y, z)) { v.doel = V(x, y, z); return; } } v.doel = V(ZB.x + 1.5, BIN.y0 + 0.7, ZB.z + 0.5); };
  async function inBad(v, plons) { if (!(v.slot >= 0) || BAD.vissen.some((x) => x.slot === v.slot)) v.slot = vrijSlot(); if (v.slot < 0) return; BAD.vissen.push(v); const g = await maakVis(v); v.g = g; v.half = g.userData.half; v.snel = (VISSNEL[v.soort] ?? 0.25) * (0.7 + v.lengte * 0.3); v.h = Math.random() * 6.28; v.fase = Math.random() * 6;
    let p = null; for (let i = 0; i < 60 && !p; i++) { const x = tussen(BIN.x0, BIN.x1), z = tussen(BIN.z0, BIN.z1), y = tussen(BIN.y0, BIN.y1); if (magIn(v, x, y, z)) p = V(x, plons ? BIN.y1 - v.half - 0.1 : y, z); }
    if (plons && BAD.losPlek) { const q = BAD.losPlek; for (let i = 0; i < 30; i++) { const x = Math.min(BIN.x1 - v.lengte / 2 - 0.1, Math.max(BIN.x0 + v.lengte / 2 + 0.1, q.x)), z = Math.min(BIN.z1 - v.lengte / 2 - 0.1, Math.max(BIN.z0 + v.lengte / 2 + 0.1, q.z)); if (magIn(v, x, BIN.y1 - v.half - 0.1, z)) { p = V(x, BIN.y1 - v.half - 0.1, z); break; } q.x += (ZB.x - q.x) * 0.15; q.z += (ZB.z - q.z) * 0.15; } }
    g.position.copy(p ?? V(ZB.x + 1.5, BIN.y0 + 0.8, ZB.z + 0.5)); g.rotation.y = v.h; if (BAD.vissen.includes(v)) D.add(g); nieuwDoel(v); }
  try { for (const v of JSON.parse(localStorage.getItem(BAD.sleutel) ?? "[]").slice(0, BAD.max)) if (VISMODEL[v.soort] && v.lengte > 0.05 && v.lengte < 3) inBad({ soort: v.soort, lengte: v.lengte, slot: v.slot }); } catch {}
  /** Bij het bad: binnen 1,4 m van het water (lokaal). */
  const bijBad = (pos) => { const l = dom.lokaal(pos.clone()); return l.x > BIN.x0 - 1.4 && l.x < BIN.x1 + 1.4 && l.z > BIN.z0 - 1.4 && l.z < BIN.z1 + 1.4; };
  function stapBad(dt, speler) {
    for (const v of BAD.vissen) { if (!v.g) continue; const q = v.g.position; v.fase += dt * (3 + v.snel * 6);
      const d = v.doel.clone().sub(q), l = d.length(); if (l < 0.3 || Math.random() < dt * 0.04) nieuwDoel(v);
      let dh = kortsteHoek(Math.atan2(d.x, d.z) - v.h); v.h += Math.sign(dh) * Math.min(Math.abs(dh), dt * 0.9);
      const s = v.snel * (Math.abs(dh) > 1.2 ? 0.35 : 1), nx = q.x + Math.sin(v.h) * s * dt, nz = q.z + Math.cos(v.h) * s * dt, ny = q.y + Math.max(-0.08, Math.min(0.08, d.y)) * dt;
      if (magIn(v, nx, ny, nz)) q.set(nx, ny, nz); else if (magIn(v, q.x, ny, q.z)) { q.y = ny; nieuwDoel(v); } else { nieuwDoel(v); if (!magIn(v, q.x, q.y, q.z)) { const c = V(ZB.x + 1.2, (BIN.y0 + BIN.y1) / 2, ZB.z + 0.4); q.lerp(c, Math.min(1, dt * 0.5)); } }   // klem: zit hij ergens in, dan schuift hij terug naar het midden
      v.g.rotation.set(Math.sin(v.fase * 0.5) * 0.04, v.h + Math.sin(v.fase) * 0.09, 0); }
    // de vis in je handen (alleen bij vrij rondlopen, dan is speler.m er). Lokaal 2-12 (R29): zoals een visser hem vasthoudt, per soort en
    // lengte (assets/grepen.json "vissen"; W.houdVis in main.js): horizontaal voor de borst met een handpalm onder de kop en een onder de buik,
    // of met de duim in de bek. Zonder greep (geen grepen.json) nog de oude twee open handen.
    const H = BAD.handG; if (H) H.visible = !!(BAD.inHand && speler.m);
    if (H && H.visible && W.houdVis?.(speler.m, H.children[0], BAD.inHand.soort, BAD.inHand.lengte)) { /* de handen liggen op de vis */ }
    else if (H && H.visible) { const m = speler.m, y = speler.yaw, f = V(Math.sin(y), 0, Math.cos(y)), r = V(-Math.cos(y), 0, Math.sin(y)), L = BAD.inHand.lengte;
      const c = m.plek("DEF-spine002").clone().addScaledVector(f, 0.3 + Math.min(0.12, L * 0.05)).add(V(0, -0.12, 0)); H.position.copy(c); H.rotation.set(0, Math.atan2(-r.x, -r.z), 0);
      const onder = c.clone().add(V(0, -H.userData.half * 0.85, 0)), a = Math.min(0.32, L * 0.28);
      m.arm("L", onder.clone().addScaledVector(r, -a), V(0, -1, 0).addScaledVector(r, -0.6)); m.arm("R", onder.clone().addScaledVector(r, a), V(0, -1, 0).addScaledVector(r, 0.6));
      m.object.updateMatrixWorld(true); H.position.y = (m.plek("DEF-handL").y + m.plek("DEF-handR").y) / 2 + H.userData.half * 0.75 + 0.03; }   // de vis ligt óp de handen, niet erdoorheen
  }
  const zwembad = { BAD, bijBad, magIn, maakVis /* ook voor de onthaakmat (src/onthaakmat.js) */,
    get vissen() { return BAD.vissen; }, get inHand() { return BAD.inHand; },
    /** Een vangst meenemen (src/main.js vangst). Had je er al een, dan zwemt die terug de rivier in. */
    async neem(vis) { const v = { soort: vis.soort, lengte: vis.lengte }; const oud = BAD.inHand; BAD.inHand = v; BAD.handG?.removeFromParent(); BAD.handG = null;
      const g = await maakVis(v); if (BAD.inHand !== v) return; g.visible = false; scene.add(g); BAD.handG = g; return oud; },
    /** Loslaten in het bad (bij het bad). Geeft false als het bad vol is. */
    laatLos(pos) { const v = BAD.inHand; if (!v || BAD.vissen.length >= BAD.max) return false; BAD.inHand = null; BAD.handG?.removeFromParent(); BAD.handG = null; BAD.losPlek = pos ? dom.lokaal(pos.clone()) : null;
      geluid.plons?.(0.6); v.slot = vrijSlot(); inBad(v, true); badBewaar(); meldSlot(v.slot); return true; },
    /** Nicole schept er een uit (src/nicolenet.js): weg uit het bad, en bij de anderen ook. Geeft de vis (met zijn g) terug; de aanroeper laat hem verdwijnen. */
    vangUit(v) { const i = BAD.vissen.indexOf(v); if (i < 0) return null; BAD.vissen.splice(i, 1); badBewaar(); meldSlot(v.slot); return v; },
    /** Samen spelen: plek slot is bij een ander veranderd (w = [soort, lengte] of [-1] = leeg). */
    vanAnder(slot, w) { if (!(slot >= 0 && slot < BAD.max) || !Array.isArray(w)) return; const oud = BAD.vissen.find((x) => x.slot === slot);
      if (w[0] === -1 || !SOORTEN[w[0]]) { if (oud) uitBad(oud); return; }
      const soort = SOORTEN[w[0]], lengte = +w[1]; if (!(lengte > 0.05 && lengte < 3)) return; if (oud && oud.soort === soort && Math.abs(oud.lengte - lengte) < 0.02) return;
      if (oud) uitBad(oud, false); inBad({ soort, lengte, slot }, true).then(badBewaar); },
    /** Iedereen de stand van het hele bad sturen (bij binnenkomen, als de server nog niets van het bad weet). */
    meldAlles() { for (let i = 0; i < BAD.max; i++) meldSlot(i); },
    /** Terug de rivier in. */
    terug() { if (!BAD.inHand) return; BAD.inHand = null; BAD.handG?.removeFromParent(); BAD.handG = null; geluid.plons?.(0.5); },
    /** Het bad leeg (voor de tests). */
    leeg() { const sl = BAD.vissen.map((v) => v.slot); for (const v of BAD.vissen) v.g?.removeFromParent(); BAD.vissen.length = 0; badBewaar(); for (const i of sl) meldSlot(i); },
  };

  // ---------- het restaurantbelletje en de menukaart op de picknicktafel (Paul, lokaal 1-12) ----------
  // Vast op het blad (kind van de tafel, geen natuurkunde), op de middellijn aan het eind waar Wim (zit-3) niet zit. Tik je erop (A), dan klinkt "ding".
  // De hoogte wordt gemeten met een straal recht omlaag op het tafelmodel, zodat ze óp het hout staan (R16).
  let belP = null;
  if (W.tafel) { const T = W.tafel, tel = matchMedia("(pointer: coarse)").matches;
    const [belG, kaartG] = await Promise.all([laadGlb("spullen/bel.glb"), laadGlb("spullen/menukaart.glb", { tel })]);
    T.updateMatrixWorld(true); const wim = T.getObjectByName("zit-3"), e = wim ? -Math.sign(T.worldToLocal(wim.getWorldPosition(V())).x || 1) : 1;
    const opBlad = (o, lx, lz, ry) => { const w = T.localToWorld(V(lx, 0, lz)), raak = new THREE.Raycaster(V(w.x, w.y + 2, w.z), V(0, -1, 0), 0, 3).intersectObject(T, true)[0];
      o.position.copy(T.worldToLocal(V(w.x, raak ? raak.point.y : (W.tafelBlad ?? w.y + 0.765), w.z))); o.rotation.y = ry; schaduw(o); T.add(o); return o; };
    // elk midden op een plank (z = ±0,065), niet boven een kier tussen de planken (z = 0 en ±0,13); de kaart met de voorkant naar een lange kant, iets naar het midden gedraaid
    const bel = opBlad(belG.scene, e * 1.2, 0.065, 0.4); opBlad(kaartG.scene, e * 1.38, -0.065, -e * 0.5);
    // (lokaal 2-12) Chroom: de koepel is volledig metaal en spiegelde alleen de lucht van het spel (scene.environment, blauw en ook onder de horizon
    // licht): hij was donkerblauw. Nu een eigen kleine omgeving (64 x 32, een verloop): lichte lucht, witte horizon, donker bruingrijs eronder
    // (tafel en gras), zoals een verchroomde tafelbel buiten: licht van boven, een donkere band onderaan. Zie ook assets/bronnen.json.
    { const d = new Uint8Array(64 * 32 * 4), cb = new THREE.Color("#dfe4ea"), ch = new THREE.Color("#ffffff"), co = new THREE.Color("#6a5e54");
      for (let j = 0; j < 32; j++) { const y = (2 * j + 1) / 32 - 1, c = y > 0 ? ch.clone().lerp(cb, Math.min(1, y * 2.5)) : ch.clone().lerp(co, Math.min(1, -y * 6)); for (let i = 0; i < 64; i++) d.set([c.r, c.g, c.b, 1].map((x) => Math.round(x * 255)), (j * 64 + i) * 4); }
      const omg = new THREE.DataTexture(d, 64, 32); omg.mapping = THREE.EquirectangularReflectionMapping; omg.colorSpace = THREE.SRGBColorSpace; omg.needsUpdate = true;
      bel.traverse((o) => { if (o.isMesh && o.material?.metalnessMap) { o.material.envMap = omg; o.material.envMapIntensity = 1; o.material.roughness = 0.16; o.material.needsUpdate = true; } }); }
    bel.updateMatrixWorld(true); belP = bel.getWorldPosition(V()); }

  return {
    jbl, zak, zwembad, voeren: VR,   // VR: src/voeren.js (lokaal 1-12)
    /** Het afdekzeil (Paul, lokaal 30-11); naar(t, speler) zet doek en speler stil op tijd t van de clip (voor de tests). */
    zeil: { o: zeilO, bot: zBot, get tijdlijn() { return TL; }, get open() { return zeil.open; }, get bezig() { return zeil.bezig; }, get t() { return zeil.t; }, staat: zeil, begin: beginZeil,
      naar(t, sp) { zeil.aanloop = false; zetZeil(t - 0.1); zetZeil(t); if (sp?.m) zeilSpeler(0, sp); } },
    /** Wat kun je hier doen? Geeft { A, B } met { tekst, doe() } of null. */
    acties(pos, hand) {
      const bijJbl = jbl && jbl.getWorldPosition(V()).distanceTo(pos) < 2.6;
      if (zeil.bezig) return { A: { tekst: "", doe() {} }, B: { tekst: "", doe() {} }, voeren: true };   // tijdens het uitklappen geen knoppen (Paul, lokaal 30-11)
      const ma = W.mat?.acties(pos); if (ma?.alles) return ma;   // de onthaakmat: rollen, dragen, de vis erop (src/onthaakmat.js, Bob 4-12)
      if (BAD.inHand) { const vol = BAD.vissen.length >= BAD.max, rivier = W.oever(pos.x, pos.z) > -2.5 || W.opSteiger(pos.x, pos.z) !== null;   // een vis in je handen: loslaten in het bad of terug in de rivier, verder niets (S16, lokaal 1-12)
        return { A: ma?.A ?? (bijBad(pos) ? { tekst: vol ? "Bad vol" : "Loslaten", doe: () => { if (!vol) zwembad.laatLos(pos); } } : { tekst: "", doe() {} }), B: rivier ? { tekst: "Terug", doe: () => { if (!W.mat?.terug(pos)) zwembad.terug(); } } : null, voeren: true }; }   /* (Bob 4-12) op de onthaakmat leggen; terug: knielen aan de rand en hem laten wegzwemmen (src/onthaakmat.js) */
      let A = null, B = null;
      if (bijJbl) A = { tekst: muziek.aan ? "Stil" : "Muziek", doe: () => { muziek.aan = !muziek.aan; if (muziek.aan) muziek.nr = (muziek.nr + 1) % muziek.lijst.length; } };
      { const v = VR.acties(pos); if (v.voeren || v.A || v.B) { A = v.A ?? A; B = v.B ?? B; } if (VR.bezig) return v; }   // schep, bak vullen, voeren, halibut, omscheppen (src/voeren.js, lokaal 1-12)
      if (!A && !VR.voer.inHand && ma?.A) A = ma.A; if (!B && !VR.voer.inHand && ma?.B) B = ma.B;   // de onthaakmat uitrollen, oprollen, meenemen (Bob 4-12)
      if (!A && !VR.voer.inHand && bijZeil(pos)) A = { tekst: zeil.open ? "Opvouwen" : "Uitklappen", doe: beginZeil };   // het afdekzeil (Paul, lokaal 30-11)
      if (!A && belP && afstandXZ(belP, pos) < 1.4) A = { tekst: "Bel", doe: () => (W.chez ? W.chez.bel(pos) : geluid.speel("bel", { gain: 0.7 })) };   // Chez Jan et Nicole: de kaart (src/chezjan.js)   // het restaurantbelletje (lokaal 1-12)
      return { A, B, voeren: VR.voer.inHand };
    },
    /** dt; speler = { pos, yaw, m, g, loop } (m, g en loop alleen bij vrij rondlopen: voor het afdekzeil) */
    stap(dt, speler) {
      // over het uitgeklapte zeil lopen hoor je (geluid "zeil-stap": speelt zodra er een echte opname is, assets/geluid/zeil-stap.mp3)
      if (zeil.open && !zeil.bezig && speler.loop?.v > 0.4 && opZeil(speler.pos, 0)) { zeil.stapT = (zeil.stapT ?? 0) - dt * Math.max(1, speler.loop.v / 2.2); if (zeil.stapT <= 0) { zeil.stapT = 0.42; geluid.speel("zeil-stap", { gain: 0.35, rate: tussen(0.9, 1.15) }); } }
      VR.stap(dt, speler);   // de schep in de hand (greepbank), de zwaai, de bak en de halibut (src/voeren.js, lokaal 1-12)
      let n = 0;
      for (let i = vlucht.length - 1; i >= 0; i--) { const f = vlucht[i]; f.v.y -= 9.8 * dt; f.p.addScaledVector(f.v, dt);
        if (f.p.y < 0.02 && W.inWater(f.p.x, f.p.z)) { if (i % 6 === 0) geluid.speel("plons-meerval", { gain: 0.05, rate: 2.2 }); vlucht.splice(i, 1); continue; }
        { const gy = W.vloer(f.p.x, f.p.z); if (f.v.y < 0 && f.p.y <= gy + 0.011 && !W.inWater(f.p.x, f.p.z)) { f.p.y = gy + 0.011; ligt.push({ p: f.p, t: 60 }); if (ligt.length > LIGT) ligt.shift(); if (lokT <= 0) { lok(f.p.x, f.p.z); lokT = 0.6; }   /* één keer per worp */ vlucht.splice(i, 1); continue; } }
        if (f.p.y < -0.5) { vlucht.splice(i, 1); continue; }
        tmp.position.copy(f.p); tmp.updateMatrix(); bol.setMatrixAt(n++, tmp.matrix); }
      lokT -= dt;
      { const D = ligt.length || W.teckels ? dieren() : [];
        for (const e of D) { const a = e.a; if (a.vol > 0) a.vol -= dt; if (a.moet >= 0 && (a.moet -= dt) < 0 && (e.kip ? !e.d.vlucht : !e.d.jacht)) poepNu(e, speler); if (a.komt && (a.komt.na -= dt) <= 0) { if (vrij(e) && !a.pel) stuur(e); else a.komt = null; }
          // zijn pellet (nr. 77): op of weg, dan de dichtste binnen 80 cm (hetzelfde hoopje); ging hij iets anders doen (wegrennen, poepen, verder scharrelen), dan laat hij hem los
          if (a.pel) { const weg = e.d.doel !== a.pelDoel && afstandXZ(e.p, a.pel.p) > 0.5;
            if (!vrij(e) || weg) { a.pel = null; e.d.eet = false; }
            else if (!ligt.includes(a.pel)) { const l = dichtste(e.p.x, e.p.z, 0.8); if (l) naarPel(e, l, false); else { a.pel = null; e.d.eet = false; } } }
          // zolang er nog ligt: af en toe (ieder op zijn eigen moment) kijkt hij opnieuw, als hij nog trek heeft en niet al met een pellet bezig is
          if (ligt.length && !a.komt && !a.pel && vrij(e) && (a.kijk -= dt) <= 0) { a.kijk = a.terug_s * tussen(0.6, 1.5); const l = ligt[(Math.random() * ligt.length) | 0]; if (afstandXZ(e.p, l.p) < a.ruikt_m && Math.random() < a.trek * 0.6) a.komt = { x: l.p.x + tussen(-0.3, 0.3), z: l.p.z + tussen(-0.3, 0.3), na: tussen(0, 1.5) }; } }
        for (let i = ligt.length - 1; i >= 0; i--) { const l = ligt[i]; l.t -= dt; let weg = l.t <= 0;
          if (!weg) for (const e of D) if (vrij(e) && afstandXZ(e.p, l.p) < 0.45 && Math.random() < dt * 2.5) { weg = true; const a = e.a; if (++a.gegeten >= a.vol_na) { a.gegeten = 0; a.vol = a.vol_s * tussen(0.7, 1.3); } if (++a.buik >= a.poep.per_pellets && a.moet < 0) { a.buik = 0; a.moet = a.poep.na_s * tussen(0.6, 1.4); } break; }
          if (weg) { ligt.splice(i, 1); continue; } tmp.position.copy(l.p); tmp.updateMatrix(); bol.setMatrixAt(n++, tmp.matrix); } }
      bol.count = n; bol.instanceMatrix.needsUpdate = true; bol.material.color.set(voer.geweekt > 0.5 ? "#3a1a0c" : "#7a3a1c");
      stapRobot(dt);
      stapBad(dt, speler);   // vissen in het zwembad en de vis in je handen (S16, lokaal 1-12)
      stapZeil(dt, speler);   // het afdekzeil uitklappen / opvouwen (Paul, lokaal 30-11)
      W.mat?.stap(dt, speler);   // de onthaakmat (Bob 4-12, src/onthaakmat.js)
      // de JBL: muziek uit de speaker, zachter op afstand
      if (geluid.ctx && jbl) { const d = jbl.getWorldPosition(V()).distanceTo(speler.pos), sterk = muziek.aan ? Math.max(0, 0.55 * (1 - d / 28)) : 0;
        for (const [i, n_] of muziek.lijst.entries()) geluid.muziek(n_, i === muziek.nr ? sterk : 0); }
    },
  };
}
