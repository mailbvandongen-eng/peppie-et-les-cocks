// De pad bij het zwembad (Paul 30-11, wachtrij nr. 2d; lokaal 1-12; Bob 6-12 "de dikke pad"). Een gewone pad (Bufo spinosus, een flinke vrouw
// van 15 cm, dik en wrattig: assets/dieren/pad.glb, ref/zwembad-tegels-pad-zeehond.jpg).
// 's Avonds en 's nachts zit hij op de tegelrand boven de zwembadtrap, kop naar het water. Hij ademt, pompt met zijn keel en roept (echte
// opname van een gewone pad, assets/geluid/pad-roep.mp3). Kom je te dicht bij, dan maakt hij eerst een sprongetje naar de rand en springt
// dan met een plonsje het water in; na een tijdje (en als jij weg bent) zit hij er weer.
// (Bob 6-12) Overdag kruipt hij door de tuin rond het zwembad: een paar stapjes, even zitten, weer verder. Soms kruipt hij naar de rand en
// springt zelf het bad in; dan zwemt hij langs de wand (padden zoeken de kant). Nicole vist hem eruit met haar schepnetje en zet hem op het
// gras (src/nicolenet.js). Komt er niemand, dan klimt hij na een tijd zelf via de trap het bad uit.
// De bovenste trede ligt in het spel 10 cm onder water: daarom zit hij 's avonds op de rand erboven, niet op de trede zelf.
// Getallen per pad in assets/gedrag.json ("dieren/pad.glb"), elk een vaste waarde uit [laagste, hoogste] (R25).
import * as THREE from "three";
import { tussen, afstandXZ, kortsteHoek } from "./wiskunde.js";
import { laadGlb } from "./lader.js";

const STD = { schrik_m: [1.6, 2.4], hup_m: [3.0, 4.5], terug_s: [40, 90], weg_m: [6, 9], roep_s: [9, 22], keel_s: [3, 8], donker: [0.45, 0.6],
  kruip_mps: [0.07, 0.1], stapjes: [3, 8], rust_s: [4, 14], tuin_m: [2.2, 5], naar_bad_s: [90, 240], zwem_mps: [0.08, 0.12], zwem_max_s: [150, 300], stil_m: [0.8, 1.2] };

/** dom = het domein; W = de wereld; scene; geluid; speler() = waar de speler staat; spetter(p, n, k) = spetters. */
export async function maakPad({ dom, W, scene, geluid, speler, spetter }) {
  const gltf = await laadGlb("dieren/pad.glb");
  const aard = await fetch(`assets/gedrag.json?v=${window.VERSIE ?? ""}`).then((r) => r.json()).then((g) => g["dieren/pad.glb"] ?? {}).catch(() => ({}));
  const A = {}; for (const [k, v] of Object.entries({ ...STD, ...aard })) if (Array.isArray(v)) A[k] = tussen(v[0], v[1]);
  const pad = gltf.scene; pad.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); pad.visible = false; scene.add(pad);
  const lijf = pad.getObjectByName("lijf");
  const mixer = new THREE.AnimationMixer(pad), clip = (n) => { const c = THREE.AnimationClip.findByName(gltf.animations, n); return c ? mixer.clipAction(c) : null; };
  const zitten = clip("zitten"), keel = clip("keel"), hup = clip("hup"), duik = clip("duik"), kruip = clip("kruip") ?? zitten, zwem = clip("zwem") ?? zitten;
  for (const a of [hup, duik]) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
  keel.setLoop(THREE.LoopRepeat, 2);
  // de plek: op de tegelrand boven de trap (src/domein.js: treden over de hele korte kant), 25 cm van de waterkant, 1,3 m voorbij de leuning
  const ZB = dom.zwembad, rand = ZB.x - ZB.b / 2, zMid = ZB.z - ZB.d / 2 + 0.1 + 1.75, HB = ZB.b / 2, HD = ZB.d / 2;
  const thuis = (afstand) => { const p = dom.wereld(rand - afstand, 0, zMid); p.y = W.vloer(p.x, p.z); return p; };
  const naar = dom.wereld(1, 0, 0).sub(dom.wereld(0, 0, 0)), yaw = Math.atan2(naar.x, naar.z);   // kop naar het water (+x van het domein)
  const waterY = ZB.y - 0.12, trap = dom.wereld(rand + 0.4, waterY, zMid);
  const lok = (p) => dom.lokaal(p.clone()), wer = (x, z) => dom.wereld(x, 0, z);
  const yawLok = (dx, dz) => { const d = wer(dx, dz).sub(wer(0, 0)); return Math.atan2(d.x, d.z); };   // de kijkrichting (wereld) bij een richting in de assen van het domein
  const inBad = (l, m = 0) => Math.abs(l.x - ZB.x) < HB - m && Math.abs(l.z - ZB.z) < HD - m;
  const tx1 = () => (ZB.trap ? ZB.trap.x1 : ZB.x - HB);   // voorbij de treden begint het diepe
  const P = { fase: "weg", t: 0, roep: tussen(2, 6), keel: A.keel_s, plons: false, doel: null, stapjes: 0, stapT: 0, rust: 0, naarBad: A.naar_bad_s, zwemT: 0, uitTrap: false, wand: undefined };
  const fase = (f) => { P.fase = f; P.t = 0; };
  const lijfTerug = () => { if (lijf) { lijf.position.set(0, 0, 0); lijf.quaternion.identity(); lijf.scale.set(1, 1, 1); } };
  const speel = (a) => { mixer.stopAllAction(); lijfTerug(); a?.reset().play(); };
  function zet() { pad.position.copy(thuis(0.25)); pad.rotation.set(0, yaw, 0); speel(zitten); pad.visible = true; fase("zit"); P.plons = false; }
  function afstand() { const s = speler(); return s ? afstandXZ(s, pad.position) : Infinity; }
  function afstandThuis() { const s = speler(), h = thuis(0.25); return s ? afstandXZ(s, h) : Infinity; }
  function springIn() { hup.stop(); keel.stop(); pad.position.copy(thuis(0.14)); speel(duik); fase("duik"); }
  /** Mag de pad hier (wereld) kruipen? Op het gras of de tegels, niet in het bad, niet tegen een muur of meubel op. */
  const mag = (x, z) => { const l = lok(new THREE.Vector3(x, 0, z)); if (inBad(l, -0.06)) return false; if (W.inHuis?.(x, z, 0.05)) return false; if (W.botst?.(x, z, null)) return false; return W.magLoper?.(x, z, null, 0.06) !== false; };
  /** Een nieuw doel in de tuin rond het bad: tot tuin_m (± 2–5 m) van de waterkant, waar hij mag komen. */
  function tuinDoel() { for (let i = 0; i < 40; i++) { const ver = tussen(0.3, A.tuin_m + 1.5);
      const x = ZB.x + tussen(-HB - ver, HB + ver), z = Math.random() < 0.5 ? ZB.z - HD - tussen(0.3, ver) : ZB.z + HD + tussen(0.3, ver);
      const q = wer(x, z); if (mag(q.x, q.z) && afstandXZ(q, pad.position) > 0.6) return { p: q, bad: false }; }
    return { p: pad.position.clone(), bad: false }; }
  /** Het doel om het bad in te springen: op de rand, 12 cm van de waterkant, aan een lange kant voorbij de trap (niet bij de rol). */
  function badDoel() { const l = lok(pad.position), kant = l.z < ZB.z ? -1 : 1, x = Math.min(ZB.x + HB - 0.6, Math.max(tx1() + 0.4, l.x + tussen(-1, 1)));
    return { p: wer(x, ZB.z + kant * (HD + 0.12)), bad: true, kant }; }
  /** Op de grond zetten (wereld) en na een rustpauze verder kruipen. */
  function opGrond(p, rust = A.rust_s) { pad.position.set(p.x, W.vloer(p.x, p.z), p.z); pad.rotation.set(0, pad.rotation.y, 0); pad.visible = true; speel(zitten); fase("tuin"); P.doel = null; P.rust = rust; P.stapjes = 0; }

  // het geluid laden we zelf, de eerste keer dat er een geluid is (zelfde manier als de andere opnames)
  let laden = false; const laad = () => { if (laden || !geluid.ctx) return; laden = true; fetch(`assets/geluid/pad-roep.mp3?v=${window.VERSIE ?? ""}`).then((r) => (r.ok ? r.arrayBuffer() : null)).then((a) => a && geluid.ctx.decodeAudioData(a)).then((b) => { if (b) geluid.buf["pad-roep"] = b; }).catch(() => {}); };
  const plons = (p, k = 0.12) => { geluid.speel?.("plons-meerval", { gain: k, rate: 1.8 }); /* een klein plonsje */ spetter?.(p, 6, 0.25); };

  /** Overdag: door de tuin kruipen (stapjes, zitten), en soms naar de rand en het bad in. */
  function stapTuin(dt) {
    if (P.rust > 0) { P.rust -= dt; if (P.rust <= 0) { P.doel = P.naarBad <= 0 ? badDoel() : tuinDoel(); P.stapjes = Math.round(A.stapjes); speel(kruip); } return; }
    if (!P.doel) { P.rust = 0.01; return; }
    // sta je er vlak bij, dan blijft hij stil zitten (een pad vlucht niet, hij wacht af)
    if (afstand() < A.stil_m && !P.doel.bad) { speel(zitten); P.rust = 1.5; return; }
    const d = P.doel.p.clone().sub(pad.position).setY(0), l = d.length();
    if (P.doel.bad && l < 0.04) { pad.rotation.set(0, yawLok(0, -P.doel.kant), 0); speel(duik); fase("springt"); P.plons = false; return; }   // op de rand: kop naar het water en erin
    if (l < 0.04 || P.stapjes <= 0 && !P.doel.bad) { speel(zitten); P.rust = A.rust_s; P.doel = null; return; }
    const wil = Math.atan2(d.x, d.z); pad.rotation.y += kortsteHoek(wil - pad.rotation.y) * Math.min(1, dt * 3);
    const s = Math.min(l, A.kruip_mps * dt * Math.max(0.2, Math.cos(kortsteHoek(wil - pad.rotation.y)))), f = new THREE.Vector3(Math.sin(pad.rotation.y), 0, Math.cos(pad.rotation.y));
    const nx = pad.position.x + f.x * s, nz = pad.position.z + f.z * s;
    if (mag(nx, nz) || P.doel.bad && !inBad(lok(new THREE.Vector3(nx, 0, nz)), 0)) { pad.position.set(nx, W.vloer(nx, nz), nz); }
    else P.doel = P.doel.bad ? badDoel() : tuinDoel();
    if ((P.stapT += dt) > 0.7) { P.stapT = 0; P.stapjes--; }   // een kruipstap duurt 0,7 s: zoveel stapjes, dan zitten
  }
  /** In het bad: rustig zwemmen langs de wand (padden zoeken de kant), het lijf net onder water, de kop erboven. */
  function stapZwem(dt) {
    P.zwemT += dt; const l = lok(pad.position);
    if (!P.doel || afstandXZ(P.doel, l) < 0.15) {
      if (P.uitTrap || P.zwemT > A.zwem_max_s) { P.uitTrap = true; P.doel = new THREE.Vector3(tx1() - 0.05, 0, Math.min(ZB.z + HD - 0.3, Math.max(ZB.z - HD + 0.3, l.z))); }
      else { const kant = P.wand ?? (Math.random() < 0.5 ? -1 : 1); P.doel = new THREE.Vector3(Math.min(ZB.x + HB - 0.25, Math.max(tx1() + 0.25, l.x + tussen(-1.5, 1.5))), 0, ZB.z + kant * (HD - tussen(0.18, 0.35))); } }
    const d = P.doel.clone().sub(l).setY(0), n = d.length();
    if (n > 1e-3) { const wil = yawLok(d.x, d.z); pad.rotation.y += kortsteHoek(wil - pad.rotation.y) * Math.min(1, dt * 2);
      const q = l.clone().addScaledVector(d, Math.min(n, A.zwem_mps * dt) / n); q.x = Math.min(ZB.x + HB - 0.12, Math.max(ZB.trap ? ZB.trap.x0 + 0.05 : ZB.x - HB + 0.12, q.x)); q.z = Math.min(ZB.z + HD - 0.12, Math.max(ZB.z - HD + 0.12, q.z));
      const w = wer(q.x, q.z); pad.position.set(w.x, waterY - 0.045 + Math.sin(P.zwemT * 2.2) * 0.004, w.z); }
    // via de trap eruit: over de treden kruipt hij de rand op
    if (P.uitTrap && l.x < tx1()) { opGrond(wer(ZB.trap ? ZB.trap.x0 - 0.25 : ZB.x - HB - 0.25, l.z), 2); P.naarBad = A.naar_bad_s * tussen(1, 2); }
  }

  const P_ = {
    get fase() { return P.fase; }, pad, A,
    /** Zwemt hij in het bad? (src/nicolenet.js: dan haalt Nicole hem eruit) */
    get inBad() { return P.fase === "zwemt"; },
    /** Waar hij is, in de assen van het domein. */
    get lokaal() { return lok(pad.position); },
    /** Testen: de pad nu op de rand neerzetten (ook overdag). */
    zet,
    /** Testen: in de tuin neerzetten (wereld; zonder plek: 3 m naast het bad aan de huiskant). */
    zetTuin(p) { opGrond(p ?? wer(ZB.x, ZB.z - HD - 3), 0.5); },
    /** Testen: hij gaat nu naar het bad en springt erin. */
    naarHetBad() { if (P.fase !== "tuin") opGrond(pad.position.clone(), 0); P.naarBad = 0; P.rust = 0.01; P.doel = null; },
    /** Nicole: zwem naar de wand aan haar kant (k = -1 huiskant, 1 overkant, undefined = vrij), daar kan haar netje bij. */
    wand(k) { if (P.wand !== k) { P.wand = k; P.doel = null; } },
    /** Nicole heeft hem in het net: zij houdt hem vast (src/nicolenet.js zet hem in de beugel); hij spartelt. */
    pakOp() { if (P.fase !== "zwemt") return false; speel(zwem); fase("net"); P.wand = undefined; return true; },
    /** Nicole zet hem op het gras (wereld). */
    laatLos(p) { opGrond(p, A.rust_s); P.naarBad = A.naar_bad_s * tussen(1.5, 3); },
    stap(dt) {
      const donker = (W.nacht?.mate ?? 0) > A.donker; laad(); mixer.update(dt); P.t += dt;
      // roepen: 's avonds en 's nachts, ook als hij in het water zit; zachter hoe verder je weg bent
      if (donker && (P.roep -= dt) <= 0) { P.roep = A.roep_s; const s = speler(), d = s ? afstandXZ(s, trap) : 99; if (d < 40) geluid.speel("pad-roep", { gain: 0.55 * (1 - d / 40), rate: tussen(0.95, 1.05) }); }
      if (P.fase === "net") return;
      if (P.fase === "zwemt") { stapZwem(dt); return; }
      if (P.fase === "springt") { if (!P.plons && P.t > 0.42) { P.plons = true; const f = new THREE.Vector3(Math.sin(pad.rotation.y), 0, Math.cos(pad.rotation.y)); plons(pad.position.clone().addScaledVector(f, 0.3).setY(waterY), 0.14); }
        if (P.t > 0.8) { const f = new THREE.Vector3(Math.sin(pad.rotation.y), 0, Math.cos(pad.rotation.y)); pad.position.addScaledVector(f, 0.4).setY(waterY - 0.045); speel(zwem); fase("zwemt"); P.zwemT = 0; P.uitTrap = false; P.doel = null; P.naarBad = A.naar_bad_s; }
        return; }
      if (P.fase === "tuin") {
        if (donker) { if (afstand() > A.weg_m && afstandThuis() > A.weg_m) zet(); else stapTuin(dt); return; }   // 's avonds weer naar zijn plek op de rand (als jij het niet ziet)
        if (P.naarBad > 0) P.naarBad -= dt; stapTuin(dt); return; }
      if (P.fase === "weg") {
        if (donker && P.t > 0 && afstand() > A.weg_m && afstandThuis() > A.weg_m) zet();
        else if (!donker && P.t > 0) { const d = tuinDoel(), s = speler(); if (!s || afstandXZ(d.p, s) > A.weg_m) opGrond(d.p); }   // overdag duikt hij ergens in de tuin op (niet vlak voor je neus)
        return; }
      if (!donker && P.fase === "zit") { opGrond(pad.position.clone(), tussen(1, 4)); return; }   // overdag kruipt hij weg, de tuin in
      if (P.fase === "zit") { const d = afstand();
        if ((P.keel -= dt) <= 0) { P.keel = A.keel_s; keel.reset().play(); }
        if (d < A.schrik_m) springIn(); else if (d < A.hup_m && pad.position.distanceTo(thuis(0.25)) < 0.01) { hup.reset().play(); fase("hup"); } }
      else if (P.fase === "hup") { if (P.t > 0.5) { hup.stop(); lijfTerug(); pad.position.copy(thuis(0.14)); P.fase = "zit"; } if (afstand() < A.schrik_m) springIn(); }
      else if (P.fase === "duik") { if (!P.plons && P.t > 0.42) { P.plons = true; plons(dom.wereld(rand + 0.15, waterY, zMid)); }
        if (P.t > 0.8) { pad.visible = false; mixer.stopAllAction(); lijfTerug(); P.fase = "weg"; P.t = -A.terug_s; } }
    },
  };
  return P_;
}
