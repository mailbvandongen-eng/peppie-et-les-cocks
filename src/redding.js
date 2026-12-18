// De redding (Bob 17-12: "haal binnen en maak af", Pauls reddingsheli en reddingsboot uit PR #130).
// - De heli: fluit de badmeester (src/badmeester.js: iemand ligt in het zwembad en Bob blaast op zijn fluitje uit het raam), dan komt soms de
//   reddingsheli van de Sécurité Civile ("Dragon", EC145, luchtvaart/helikopter.glb). Hij komt van ver boven de rivier aanvliegen, remt af
//   (de neus omhoog), blijft boven het zwembad hangen met de lier boven het water, schuift de deur open, laat de lierhaak aan de kabel zakken,
//   haalt hem weer op en vliegt weg. De wind van de rotor blaast het water onder hem op (spetters) of het stof van het gras.
// - De boot: ligt er iemand in de Lot (met stoel en al, src/stoelwater.js, of jij zwemt daar), dan komt soms de rivier-reddingsboot van de
//   sapeurs-pompiers (boten/reddingsboot.glb) met volle vaart over de rivier, mindert vaart bij wie in het water ligt, blijft even liggen met het
//   blauwe zwaailicht aan en vaart dan verder, de bocht om.
// Zeldzaam en nergens in de weg: niets wacht erop, er verschijnt geen tekst, en je speelt gewoon door.
// Laden: pas als hij voor het eerst komt (de heli verschijnt 400 m verderop, er is tijd genoeg), op de telefoon de lichte .tel.glb. Na het laden
// worden de shaders en texturen vooraf gemaakt (compileAsync, initTexture), zodat het eerste beeld met de heli niet hapert.
// Geluid: echte opnames (assets/geluid/helikopter.mp3, reddingsboot.mp3, buitenboord.mp3), harder naarmate hij dichterbij is.
// Alle getallen: assets/gedrag.json "redding".
import * as THREE from "three";
import { V, tussen, bereik, klem, glad, kortsteHoek } from "./wiskunde.js";
import { laadGlb } from "./lader.js";

const STANDAARD = {
  heli_kans: 0.35, boot_kans: 0.4, rust_s: 480,
  heli_van_m: 420, heli_hoog_m: 75, heli_hang_m: 14, heli_snel_ms: 30, heli_rem_ms2: 2.2, heli_deur_s: 2.2, heli_lier_ms: 1.4, heli_lier_boven_m: 2.2, heli_haak_s: [5, 8], heli_wacht_s: [3, 5],
  boot_snel_ms: 9, boot_traag_ms: 1.6, boot_rem_m: 45, boot_wacht_s: [8, 14], boot_van_m: 170, boot_af_m: 6,
  geluid_m: 650, heli_sterk: 1.0, boot_sterk: 0.85,
};
const UP = V(0, 1, 0);

/** scene, W, dom, geluid (main.js), fx (src/effecten.js), camera, renderer, telefoon, mensen() -> wie er rondloopt ({ g }), rivierSpeler() -> jouw positie als jij in de Lot zwemt. */
export function maakRedding({ scene, W, dom, geluid, fx, camera, renderer, telefoon = false, mensen = () => [], rivierSpeler = () => null }) {
  const C = { ...STANDAARD, ...(W.gedrag?.redding ?? {}) };
  const H = { fase: "weg", t: 0, rust: 0, laden: null, g: null, keer: 0 }, B = { fase: "weg", t: 0, rust: 0, laden: null, g: null, keer: 0 };
  const _a = V(), _b = V();
  // (Bob 18-12) het zoeklicht van de heli: op de pc één echte spotlamp, al bij het laden in de scène (uit: sterkte 0), zodat de shaders hem vanaf het begin
  // kennen en er later niets opnieuw gemaakt hoeft te worden; op de telefoon alleen de lichtbundel en de lichtvlek (geen extra lamp in elke shader)
  const zoekLamp = telefoon ? null : new THREE.SpotLight("#fff6e0", 0, 60, 0.2, 0.5, 1.2);
  if (zoekLamp) { zoekLamp.castShadow = false; scene.add(zoekLamp, zoekLamp.target); }
  let nachtK = 0;   // 0 = dag, 1 = nacht (glijdt mee met W.nacht)

  // ---------- laden (pas bij de eerste keer), daarna de shaders en texturen vooraf ----------
  async function voorbereid(g) {
    g.visible = true; g.position.set(0, -500, 0); g.updateMatrixWorld(true);
    try { await renderer?.compileAsync?.(g, camera, scene); } catch {}
    g.traverse((o) => { if (!o.isMesh) return; for (const m of [o.material].flat()) for (const k of ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "aoMap"]) if (m?.[k]) try { renderer?.initTexture?.(m[k]); } catch {} });
    g.visible = false; }
  const haalGeluid = (n) => { if (!geluid?.ctx || geluid.buf?.[n] || haalGeluid[n]) return; haalGeluid[n] = fetch(`assets/geluid/${n}.mp3?v=${window.VERSIE ?? ""}`).then((r) => r.arrayBuffer()).then((a) => geluid.ctx.decodeAudioData(a)).then((b) => (geluid.buf[n] = b)).catch(() => {}); };
  async function laadHeli() {
    const m = (await laadGlb("luchtvaart/helikopter.glb", { tel: telefoon })).scene;
    delete m.userData.pad;   // niet hard maken (W.hardUitCatalogus): hij vliegt; de botsdoos geldt alleen als hij geland staat
    m.traverse((o) => { if (!o.isMesh) return; if ([o.material].flat().some((q) => q?.name === "onzichtbaar") || o.name === "botsing") o.visible = false; else { o.castShadow = true; o.frustumCulled = false; } });
    const g = new THREE.Group(); g.name = "reddingsheli"; g.rotation.order = "YXZ"; g.add(m); g.userData.bundelEigen = true; scene.add(g);
    const k = (n) => m.getObjectByName(n);
    const deur = k("schuifdeur-rechts"), lier = k("lier");
    // de lierkabel (staal, 8 mm) en de haak met zijn gewicht: de lier zelf zit in het model, de kabel loopt pas uit als hij hangt
    const staal = new THREE.MeshStandardMaterial({ color: "#5c6166", metalness: 0.8, roughness: 0.4 }), oranje = new THREE.MeshStandardMaterial({ color: "#e2561f", roughness: 0.5 });
    const kabel = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 6), staal); kabel.geometry.translate(0, -0.5, 0); kabel.visible = false; kabel.castShadow = true;
    const haak = new THREE.Group(); { const gewicht = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.16, 14), oranje); gewicht.position.y = -0.08; haak.add(gewicht);
      const kram = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 8, 16, Math.PI * 1.4), staal); kram.position.y = -0.21; kram.rotation.z = -Math.PI * 0.2; haak.add(kram); }
    haak.visible = false; haak.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(kabel, haak);
    // ---------- de lichten (Bob 18-12): rood links en groen rechts aan de uiteinden van het staartvlak, een witte flitser achteraan, een rode
    // knipperlamp boven op de romp, en het zoeklicht onder de neus. De plekken komen uit het model zelf (de uiterste punten van de romp). ----------
    m.updateMatrixWorld(true); const _p = V(); let links = null, rechts = null, staart = null, top = null, neus = null;
    k("romp")?.traverse((c) => { const P_ = c.isMesh ? c.geometry.attributes.position : null; if (P_) for (let i = 0; i < P_.count; i++) { _p.fromBufferAttribute(P_, i).applyMatrix4(c.matrixWorld); m.worldToLocal(_p);
      if (_p.z < -4 && _p.z > -6.2) { if (!links || _p.x > links.x) links = _p.clone(); if (!rechts || _p.x < rechts.x) rechts = _p.clone(); }
      if (!staart || _p.z < staart.z) staart = _p.clone(); if (Math.abs(_p.z) < 1.2 && Math.abs(_p.x) < 0.3 && (!top || _p.y > top.y)) top = _p.clone();
      if (_p.z > 2.6 && _p.z < 3.3 && Math.abs(_p.x) < 0.3 && (!neus || _p.y < neus.y)) neus = _p.clone(); } });
    const lampTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.25, "rgba(255,255,255,0.6)"); r.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = r; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const lamp = (p, kleur, maat) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampTex, color: kleur, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sp.position.copy(p ?? V()); sp.scale.setScalar(maat); sp.userData.maat = maat; sp.visible = !!p; m.add(sp); return sp; };
    const lampen = { rood: lamp(links && links.clone().add(V(0.03, 0, 0)), "#ff2a1a", 0.45), groen: lamp(rechts && rechts.clone().add(V(-0.03, 0, 0)), "#22ff5a", 0.45),
      flits: lamp(staart && staart.clone().add(V(0, 0.05, -0.04)), "#ffffff", 0.7), baken: lamp(top && top.clone().add(V(0, 0.06, 0)), "#ff3010", 0.6) };
    // de lichtbundel van het zoeklicht: een smalle kegel die nauwelijks te zien is (alleen 's nachts), en een lichtvlek waar hij op schijnt
    const bundelMat = new THREE.MeshBasicMaterial({ color: "#fff3d6", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const bundel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 1, 1, 20, 1, true), bundelMat); bundel.geometry.translate(0, -0.5, 0); bundel.frustumCulled = false;
    const vlek = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ map: lampTex, color: "#fff1d0", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    vlek.rotation.x = -Math.PI / 2; vlek.frustumCulled = false; g.add(bundel, vlek);   // eerst in de heli, zodat ze bij het voorbereiden meegaan; daarna los in de scène
    Object.assign(H, { g, m, rotor: k("rotor"), staart: k("staartrotor"), deur, deur0: deur?.position.clone(), lier, kabel, haak, lampen, bundel, vlek, neus: neus ?? V(0, 0.7, 3) });
    await voorbereid(g); scene.attach(bundel); scene.attach(vlek); bundel.visible = vlek.visible = false; haalGeluid("helikopter"); return g; }
  async function laadBoot() {
    const [gl, cat] = await Promise.all([laadGlb("boten/reddingsboot.glb", { tel: telefoon }), fetch(`assets/catalogus.json?v=${window.VERSIE ?? ""}`).then((r) => r.json()).catch(() => [])]);
    const m = gl.scene; delete m.userData.pad;
    m.traverse((o) => { if (!o.isMesh) return; if (/water-masker/.test(o.name)) { o.visible = true; o.material = new THREE.MeshBasicMaterial({ colorWrite: false }); o.renderOrder = -1; }   /* geen water ín de boot (src/blauweboot.js) */
      else if ([o.material].flat().some((q) => q?.name === "onzichtbaar") || o.name === "botsing") o.visible = false; else { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
    const wl = m.getObjectByName("waterlijn"); m.position.y = -(wl?.position.y ?? 0);
    const g = new THREE.Group(); g.name = "reddingsboot"; g.rotation.order = "YXZ"; g.add(m); scene.add(g);
    const rij = (Array.isArray(cat) ? cat : []).find((r) => r.bestand === "boten/reddingsboot.glb"); if (rij?.botsing?.omtrek?.length >= 3) g.userData.omtrek = rij.botsing.omtrek.map(([x, z]) => [x, z]);   // W.botsBoot (src/main.js vormVan)
    // het blauwe zwaailicht (een lamp in het model, zonder eigen vorm): een blauw lichtje dat ronddraait, en het knippert
    const zw = m.getObjectByName("zwaailicht"), blauw = new THREE.Sprite(new THREE.SpriteMaterial({ color: "#3a7bff", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    blauw.scale.setScalar(0.35); blauw.visible = false; (zw ?? m).add(blauw);
    Object.assign(B, { g, m, motor: m.getObjectByName("motor"), schroef: m.getObjectByName("schroef"), blauw });
    await voorbereid(g); haalGeluid("reddingsboot"); haalGeluid("buitenboord"); return g; }

  // ---------- geluid: aanzwellen en wegsterven met de afstand tot de camera ----------
  const sterkte = (p, max) => { const d = Math.max(1, camera.position.distanceTo(p)); return max * Math.min(1, 30 / d) * Math.max(0, 1 - d / C.geluid_m) ** 1.2; };

  // ---------- de heli ----------
  const ZB = dom.zwembad, WATER = ZB.y - 0.12;
  /** De plek waar de lier boven hangt: het midden van het zwembad (een beetje willekeurig), en de draai van de heli daar (de lier aan de rechterkant). */
  function hangPlek() { const doel = dom.wereld(ZB.x + tussen(-1.5, 1.5), 0, ZB.z + tussen(-0.6, 0.6)); doel.y = WATER;
    const yaw = dom.yaw + Math.PI / 2 + tussen(-0.3, 0.3); return { doel, yaw }; }
  function heliBegin() {
    const { doel, yaw } = hangPlek(), hoog = WATER + C.heli_hang_m, lierL = H.lier ? H.lier.position.clone() : V(-1.1, 2.2, 1.75);
    const q = new THREE.Quaternion().setFromAxisAngle(UP, yaw), uit = lierL.clone().setY(0).applyQuaternion(q);
    const hang = doel.clone().sub(uit); hang.y = hoog - lierL.y;
    // van ver boven de rivier: in de assen van het domein ligt de Lot aan de +z-kant
    const van = dom.wereld(ZB.x + tussen(-120, 120), 0, ZB.z + C.heli_van_m); van.y = C.heli_hoog_m;
    const weg = dom.wereld(ZB.x + (Math.random() < 0.5 ? -1 : 1) * tussen(250, 380), 0, ZB.z + tussen(200, 320)); weg.y = C.heli_hoog_m + 20;
    Object.assign(H, { fase: "aan", t: 0, van, hang, weg, doel, yawHang: yaw, v: C.heli_snel_ms, vVorig: C.heli_snel_ms, kabelL: 0, haakT: 0, deurK: 0, keer: H.keer + 1 });
    H.g.position.copy(van); H.g.rotation.set(0, Math.atan2(hang.x - van.x, hang.z - van.z), 0); H.g.visible = true; }
  function heliKlaar() { H.g.visible = false; H.kabel.visible = H.haak.visible = false; H.bundel.visible = H.vlek.visible = false; if (zoekLamp) zoekLamp.intensity = 0; H.fase = "weg"; H.rust = C.rust_s; geluid?.zet?.("helikopter", 0); }
  /** Vliegen naar doel: snelheid met afremmen, de neus in de vliegrichting, voorover bij vaart en achterover bij het remmen. Geeft de afstand die nog over is. */
  function vlieg(dt, doel, vMax, remmen = true) {
    const g = H.g, p = g.position, d = _a.copy(doel).sub(p), l = d.length(); if (l < 0.02) { H.v = 0; return 0; }
    const vDoel = remmen ? Math.min(vMax, Math.sqrt(2 * C.heli_rem_ms2 * l)) : vMax; H.v += klem(vDoel - H.v, -C.heli_rem_ms2 * dt * 1.3, C.heli_rem_ms2 * dt);
    p.addScaledVector(d.multiplyScalar(1 / l), Math.min(l, H.v * dt));
    const acc = (H.v - H.vVorig) / Math.max(dt, 1e-3); H.vVorig = H.v;
    const koers = Math.atan2(doel.x - p.x, doel.z - p.z), naar = remmen && l < 45 ? H.yawHang : koers;
    g.rotation.y += kortsteHoek(naar - g.rotation.y) * Math.min(1, dt * (l < 45 ? 0.9 : 0.6));
    g.rotation.x += (klem(H.v / C.heli_snel_ms * 0.14 + acc * 0.03, -0.2, 0.2) - g.rotation.x) * Math.min(1, dt * 1.5);
    g.rotation.z += (klem(kortsteHoek(koers - g.rotation.y) * -0.25, -0.25, 0.25) * (l > 45 ? 1 : 0) - g.rotation.z) * Math.min(1, dt * 1.2);   // in de bocht helt hij over
    return l; }
  /** De wind van de rotor: wat er onder hem ligt waait op (water: spetters, gras: stof), sterker naarmate hij lager hangt. */
  function wind(dt) {
    const p = H.g.position, x = p.x, z = p.z, inBad = W.zwem?.inBad?.(V(x, WATER, z), 0) ?? false, grond = inBad ? WATER : W.vloer(x, z), h = p.y - grond;
    if (h > 30 || !fx) return; const k = (1 - h / 30) ** 1.5, n = Math.min(6, Math.floor(k * 90 * dt + Math.random()));
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = tussen(1.5, 5.5), px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, nat = (W.zwem?.inBad?.(V(px, WATER, pz), 0.2) ?? false) || W.inWater(px, pz);
      const y = nat ? (W.zwem?.inBad?.(V(px, WATER, pz), 0.2) ? WATER : 0.02) : W.vloer(px, pz) + 0.05;
      fx.deeltje(V(px, y, pz), { leven: tussen(0.6, 1.3), kleur: nat ? "#e9f3f6" : "#c9c1a8", r0: nat ? 0.08 : 0.12, r1: nat ? 0.45 : 0.7, a: nat ? 0.55 : 0.3, v: V(Math.sin(a) * tussen(2, 5) * k, tussen(0.2, 1.2), Math.cos(a) * tussen(2, 5) * k), g: nat ? 2 : 0.2 }); } }
  function zetLier() {   // kabel van de lier recht naar beneden (de heli hangt bijna stil), de haak aan het eind
    if (!H.lier) return; const top = H.lier.getWorldPosition(_b); H.kabel.position.copy(top); H.kabel.scale.set(1, Math.max(0.01, H.kabelL), 1); H.kabel.visible = H.haak.visible = H.kabelL > 0.02;
    H.haak.position.copy(top).addScaledVector(UP, -H.kabelL); H.haak.rotation.y += 0.01; }
  /** De lichten: knipperen (de flitser twee keer kort per 1,2 s, het rode baken één keer per seconde), overdag zwakker; het zoeklicht 's nachts op het doel. */
  function zetLichten(dt) {
    nachtK += ((W.nacht?.aan ? 1 : 0) - nachtK) * Math.min(1, dt / 2); const L = H.lampen, t = H.t, k = 0.45 + 0.55 * nachtK;
    const zet = (sp, aan) => { sp.material.opacity = aan * k; sp.scale.setScalar(sp.userData.maat * (0.7 + 0.6 * nachtK)); };
    zet(L.rood, 1); zet(L.groen, 1); const f = t % 1.2; zet(L.flits, f < 0.06 || (f > 0.16 && f < 0.22) ? 1 : 0); zet(L.baken, (t % 1) < 0.15 ? 1 : 0.08);
    // het zoeklicht: vanaf het naderen tot het wegvliegen, op de plek boven het water (of recht naar beneden en wat naar voren)
    const aan = nachtK > 0.05 && ["aan", "deur", "zakt", "haak", "op", "dicht", "wacht"].includes(H.fase) && H.g.position.distanceTo(H.hang) < 160;
    if (!aan) { H.bundel.visible = H.vlek.visible = false; if (zoekLamp) zoekLamp.intensity = 0; return; }
    const van = H.m.localToWorld(H.neus.clone()), doel = H.doel.clone(), d = doel.clone().sub(van), l = d.length();
    H.bundel.visible = H.vlek.visible = true; H.bundel.position.copy(van); H.bundel.quaternion.setFromUnitVectors(V(0, -1, 0), d.clone().normalize());
    const r = l * Math.tan(0.2); H.bundel.scale.set(r, l, r); H.bundel.material.opacity = 0.035 * nachtK;
    H.vlek.position.copy(doel).add(V(0, 0.03, 0)); H.vlek.scale.setScalar(r * 1.3); H.vlek.material.opacity = 0.55 * nachtK;
    if (zoekLamp) { zoekLamp.position.copy(van); zoekLamp.target.position.copy(doel); zoekLamp.target.updateMatrixWorld(); zoekLamp.intensity = 900 * nachtK; zoekLamp.distance = l + 25; } }
  function stapHeli(dt) {
    if (H.fase === "weg" || H.fase === "laden") return; const g = H.g; H.t += dt;
    H.rotor && (H.rotor.rotation.y += dt * 40); H.staart && (H.staart.rotation.x += dt * 190);
    if (H.fase === "aan") { const l = vlieg(dt, H.hang, C.heli_snel_ms); if (l < 0.3 && H.v < 0.5) { H.fase = "deur"; H.t = 0; g.rotation.x = g.rotation.z = 0; } }
    else { const bob = Math.sin(H.t * 0.9) * 0.12, zwaai = Math.sin(H.t * 0.37) * 0.015;
      if (H.fase !== "vertrek") { g.position.set(H.hang.x + Math.sin(H.t * 0.23) * 0.15, H.hang.y + bob, H.hang.z + Math.cos(H.t * 0.31) * 0.15); g.rotation.y += kortsteHoek(H.yawHang + zwaai - g.rotation.y) * Math.min(1, dt * 1.5); g.rotation.x *= 1 - Math.min(1, dt * 2); g.rotation.z *= 1 - Math.min(1, dt * 2); }
      if (H.fase === "deur") { H.deurK = Math.min(1, H.t / C.heli_deur_s); if (H.deurK >= 1) { H.fase = "zakt"; H.t = 0; } }
      else if (H.fase === "zakt") { g.updateMatrixWorld(true); const max = H.lier.getWorldPosition(_b).y - (H.doel.y + C.heli_lier_boven_m); H.kabelL = Math.min(max, H.kabelL + C.heli_lier_ms * dt); if (H.kabelL >= max - 0.01) { H.fase = "haak"; H.t = 0; H.haakT = bereik(C.heli_haak_s); } }
      else if (H.fase === "haak") { if (H.t >= H.haakT) { H.fase = "op"; H.t = 0; } }
      else if (H.fase === "op") { H.kabelL = Math.max(0, H.kabelL - C.heli_lier_ms * 1.3 * dt); if (H.kabelL <= 0) { H.fase = "dicht"; H.t = 0; } }
      else if (H.fase === "dicht") { H.deurK = Math.max(0, 1 - H.t / C.heli_deur_s); if (H.deurK <= 0) { H.fase = "wacht"; H.t = 0; H.wachtT = bereik(C.heli_wacht_s); } }
      else if (H.fase === "wacht") { if (H.t >= H.wachtT) { H.fase = "vertrek"; H.t = 0; H.v = 0; H.vVorig = 0; H.yawHang = Math.atan2(H.weg.x - g.position.x, H.weg.z - g.position.z); } }
      else if (H.fase === "vertrek") { const doel = H.t < 4 ? _b.copy(H.hang).setY(H.hang.y + 6) : H.weg; const l = vlieg(dt, doel, C.heli_snel_ms * 1.1, H.t < 4); if ((H.t >= 4 && l < 20) || H.t > 60) { heliKlaar(); return; } } }
    if (H.deur && H.deur0) H.deur.position.z = H.deur0.z - 1.3 * glad(H.deurK);
    g.updateMatrixWorld(true); zetLier(); wind(dt); zetLichten(dt);
    geluid?.zet?.("helikopter", sterkte(g.position, C.heli_sterk), 1 + klem(H.v / C.heli_snel_ms, 0, 1) * 0.06);
  }

  // ---------- de boot: de middellijn van de Lot langs het domein, in de assen van het domein ----------
  let RIVIER = null;
  function rivier() { if (RIVIER) return RIVIER; const pts = [];
    for (let x = -C.boot_van_m - 40; x <= C.boot_van_m + 40; x += 4) { const oz = dom.oeverZ(x); let best = null, bs = -1;
      for (let z = oz + 2; z < oz + 90; z += 1.5) { const w = dom.wereld(x, 0, z); if (!W.inWater(w.x, w.z)) continue; const s = W.oever ? W.oever(w.x, w.z) : z - oz; if (s > bs) { bs = s; best = z; } }
      if (best != null) pts.push([x, best]); }
    // gladstrijken
    let g = pts; for (let k = 0; k < 3; k++) g = g.map((_, i) => { let z = 0, n = 0; for (let j = Math.max(0, i - 3); j <= Math.min(g.length - 1, i + 3); j++) { z += g[j][1]; n++; } return [g[i][0], z / n]; });
    return (RIVIER = g); }
  /** Punt op de middellijn bij lokale x, zij meter naar de kant van het domein. */
  const opRivier = (x, zij = 0) => { const R = rivier(); if (!R.length) return null; let i = R.findIndex((p) => p[0] >= x); if (i < 1) i = i < 0 ? R.length - 1 : 1; const a = R[i - 1], b = R[i], u = klem((x - a[0]) / (b[0] - a[0] || 1), 0, 1);
    const w = dom.wereld(x, 0, a[1] + (b[1] - a[1]) * u - zij); w.y = 0; return w; };
  function bootBegin(p) {
    const l = dom.lokaal(p.clone()), r = Math.random() < 0.5 ? 1 : -1, x0 = l.x + r * C.boot_van_m, x1 = l.x - r * (C.boot_van_m + 20);
    const oz = dom.oeverZ(l.x), mid = rivier().find((q) => Math.abs(q[0] - l.x) < 3)?.[1] ?? oz + 15, zij = klem(mid - l.z - C.boot_af_m, 0, Math.max(0, mid - oz - 5));   // naast wie in het water ligt, niet erbovenop
    Object.assign(B, { fase: "aan", t: 0, x: x0, x0, x1, xDoel: l.x, zij, zijNu: 0, v: C.boot_snel_ms, r: -r, wie: p.clone(), keer: B.keer + 1 });
    const w = opRivier(x0, 0); if (!w) { B.fase = "weg"; return; } B.g.position.copy(w); B.g.visible = true; W.reddingsboot = B.g; }
  function bootKlaar() { B.g.visible = false; B.blauw.visible = false; B.fase = "weg"; B.rust = C.rust_s; W.reddingsboot = null; geluid?.zet?.("reddingsboot", 0); geluid?.zet?.("buitenboord", 0); }
  function stapBoot(dt) {
    if (B.fase === "weg" || B.fase === "laden") return; const g = B.g; B.t += dt;
    let vDoel = C.boot_snel_ms;
    if (B.fase === "aan") { const rest = (B.xDoel - B.x) * B.r; vDoel = rest < C.boot_rem_m ? C.boot_traag_ms + (C.boot_snel_ms - C.boot_traag_ms) * klem(rest / C.boot_rem_m, 0, 1) ** 2 : C.boot_snel_ms;
      if (rest < 6) vDoel = Math.max(0, rest / 6) * C.boot_traag_ms; if (rest <= 0.3) { B.fase = "ligt"; B.t = 0; B.wachtT = bereik(C.boot_wacht_s); } }
    else if (B.fase === "ligt") { vDoel = 0; if (B.t > B.wachtT) { B.fase = "verder"; B.t = 0; } }
    else if (B.fase === "verder") { vDoel = B.t < 5 ? C.boot_traag_ms * 1.5 : C.boot_snel_ms; if ((B.x - B.x1) * B.r > 0) { bootKlaar(); return; } }
    if (B.fase === "aan" && B.t > 90) { B.fase = "verder"; B.t = 0; }   // te lang onderweg (iets in de weg): dan maar verder
    B.v += klem(vDoel - B.v, -2.5 * dt, 1.6 * dt);
    const zij = B.zijNu + ((B.fase === "verder" && B.t > 5 ? 0 : B.zij) - B.zijNu) * Math.min(1, dt * 0.5), x = B.x + B.r * B.v * dt;
    const p = opRivier(x, zij), p2 = opRivier(x + B.r * 2, zij); if (!p || !p2) { bootKlaar(); return; }
    // botsen met andere boten (W.botsBoot): niet verder, vaart eruit; zodra het vrij is gaat hij weer
    const raak = B.v > 0.05 ? W.botsBoot?.(p.x, p.z, 0, g) : null; if (raak) B.v *= 0.5; else { B.x = x; B.zijNu = zij; g.position.set(p.x, 0, p.z); }
    let koers = Math.atan2(p2.x - p.x, p2.z - p.z); if (B.fase === "ligt") koers = g.rotation.y + kortsteHoek(Math.atan2(B.wie.x - g.position.x, B.wie.z - g.position.z) - g.rotation.y) * 0.3;
    g.rotation.y += kortsteHoek(koers - g.rotation.y) * Math.min(1, dt * 1.5);
    const plan = klem((B.v - 3) / 5, 0, 1);   // planeren: de boeg omhoog
    g.rotation.x = -0.07 * plan + Math.sin(B.t * 1.7) * 0.012; g.rotation.z = Math.sin(B.t * 1.3) * 0.02; g.position.y = 0.06 * plan + Math.sin(B.t * 2.1) * 0.025;
    if (B.schroef) B.schroef.rotation.z += dt * (8 + B.v * 12);
    // het zwaailicht: rond als hij er bijna is en terwijl hij ligt
    B.blauw.visible = B.fase !== "verder" || B.t < 6; if (B.blauw.visible) { const k = (Math.sin(B.t * 9) + 1) / 2; B.blauw.material.opacity = 0.25 + 0.75 * k * k; B.blauw.scale.setScalar(0.25 + 0.2 * k); }
    // kielzog
    if (fx && B.v > 1 && camera.position.distanceTo(g.position) < 120 && Math.random() < dt * (6 + B.v * 3)) { const achter = V(Math.sin(g.rotation.y), 0, Math.cos(g.rotation.y)).multiplyScalar(-2.3).add(g.position);
      fx.deeltje(achter.setY(0.05), { leven: tussen(0.8, 1.6), kleur: "#f2f6f6", r0: 0.15, r1: 0.6 + B.v * 0.05, a: 0.5, v: V(tussen(-0.5, 0.5), 0.15, tussen(-0.5, 0.5)) }); }
    const s = sterkte(g.position, C.boot_sterk);
    geluid?.zet?.("reddingsboot", s * plan, 0.92 + 0.1 * plan); geluid?.zet?.("buitenboord", s * (1 - plan) * (B.fase === "ligt" ? 0.55 : 0.9), 0.85 + 0.15 * (B.v / C.boot_traag_ms) * (1 - plan));
  }

  // ---------- wanneer: de badmeester fluit (heli), iemand ligt in de Lot (boot) ----------
  let fluitVorig = null;
  const inDeLot = () => { const z = rivierSpeler(); if (z) return z; for (const w of mensen()) { const p = w?.g?.position; if (!p || !w.g.visible) continue; if (p.y < 0.15 && W.inWater(p.x, p.z) && W.opSteiger(p.x, p.z) == null && !(W.zwem?.inBad?.(p, 0) ?? false)) return p; } return null; };
  let lotT = 0;
  async function start(soort, p = null) {
    const S = soort === "heli" ? H : B; if (S.fase !== "weg") return false; S.fase = "laden";
    try { await (S.laden ??= soort === "heli" ? laadHeli() : laadBoot()); } catch (e) { console.warn("redding:", e.message); S.fase = "weg"; S.rust = 1e9; return false; }
    if (soort === "heli") heliBegin(); else bootBegin(p); return true; }

  return {
    get heli() { return H.g; }, get boot() { return B.g; },
    info: () => ({ heli: { fase: H.fase, t: H.t, keer: H.keer, kabel: +H.kabelL?.toFixed?.(2), deur: H.deurK, haak: H.haak?.visible ? +H.haak.position.y.toFixed(2) : null, lampen: H.lampen ? Object.values(H.lampen).filter((l) => l.visible).length : 0, zoeklicht: !!H.bundel?.visible, pos: H.g?.position.toArray().map((v) => +v.toFixed(1)), rust: H.rust }, boot: { fase: B.fase, t: B.t, keer: B.keer, x: B.x, v: B.v, pos: B.g?.position.toArray().map((v) => +v.toFixed(1)), rust: B.rust } }),
    /** Meteen laten komen (testen): "heli" of "boot" (p = wie er in de Lot ligt). */
    nu: (soort, p = null) => start(soort, p ?? (soort === "boot" ? dom.wereld(0, 0, dom.oeverZ(0) + 6) : null)),
    stap(dt) {
      if (W.gedrag?.redding && W.gedrag.redding !== C.bron) Object.assign(C, W.gedrag.redding, { bron: W.gedrag.redding });   // (de getallen kunnen tijdens het spel veranderen: tests)
      if (H.rust > 0) H.rust -= dt; if (B.rust > 0) B.rust -= dt;
      const f = W.badmeester?.fase ?? null; if (f === "fluit" && fluitVorig !== "fluit" && H.fase === "weg" && H.rust <= 0 && Math.random() < C.heli_kans) start("heli"); fluitVorig = f;
      if ((lotT -= dt) <= 0) { lotT = 1; const p = B.fase === "weg" && B.rust <= 0 ? inDeLot() : null; if (p) { if (Math.random() < C.boot_kans) start("boot", p); else B.rust = 60; } }
      stapHeli(dt); stapBoot(dt); },
  };
}
