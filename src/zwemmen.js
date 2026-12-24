// Zwemmen in het zwembad (Bob 30-11). Vanaf de tegelrand: een bommetje (knieën tegen de borst, armen om de schenen, grote plons)
// of een kopsprong (armen gestrekt boven het hoofd, handen eerst het water in, onder water uitglijden). In het water: watertrappen
// als je stil ligt, schoolslag als je de joystick gebruikt (trekken, ademen, schoppen, glijden; zie tools/zwemmen/LEESMIJ.md),
// A = onder water duiken of weer boven komen, B = er aan de rand uit klimmen. Gevangen vissen kun je in het bad loslaten
// (knop bij de rand); daar zwemmen ze rond, en jij ertussen.
// Bewegingen: de Universal Animation Library (Swim_Idle_Loop, Swim_Fwd_Loop, Climb_Exit, Sitting_Idle_Loop, Jump_Loop) en de schoolslag
// (een echte opname, zie hieronder); de kopsprong en het bommetje worden er per beeld bovenop gelegd (armen met IK, benen per bot).
import * as THREE from "three";
import { V, tussen, klem, gladTussen, kortsteHoek, afstandXZ } from "./wiskunde.js";
import { registreerClip } from "./mensen.js";


export async function maakZwemmen({ scene, dom, W, geluid, spetter, laad }) {
  // de schoolslag: een echte opname (CMU Graphics Lab Motion Capture Database, proefpersoon 125 "Swimming", opname 2, één slag van
  // 1,65 s), overgezet op het skelet van het spel met tools/zwemmen/ (amc2bvh.py, overzet.py). Alleen de draaiingen per bot.
  // (Bob 3-12) de schoolslag (mensen/schoolslag.glb) wordt niet meer geladen: hij werkte niet (het lijf vouwde dubbel)
  const ZB = dom.zwembad, WATER = ZB.y - 0.12, BODEM = ZB.y - 1.5, HB = ZB.b / 2, HD = ZB.d / 2;
  const lok = (p) => dom.lokaal(p.clone()), wer = (lx, y, lz) => { const p = dom.wereld(lx, 0, lz); p.y = y; return p; };
  /** Sta je op de trap (de treden aan de huiskant, src/domein.js ZB.trap)? Daar loop je, je zwemt niet. */
  const opTrap = (p) => { const t = ZB.trap; if (!t) return false; const l = lok(p); return l.x >= t.x0 - 0.2 && l.x <= t.x1 && Math.abs(l.z - ZB.z) < HD; };
  const inBad = (p, marge = 0) => { const l = lok(p); return Math.abs(l.x - ZB.x) < HB - marge && Math.abs(l.z - ZB.z) < HD - marge; };
  /** Het dichtste punt op de waterrand (wereld) en de richting het water in. */
  function rand(p) { const l = lok(p), x = klem(l.x, ZB.x - HB, ZB.x + HB), z = klem(l.z, ZB.z - HD, ZB.z + HD); const naar = wer(ZB.x, 0, ZB.z).sub(wer(x, 0, z)).setY(0).normalize(); return { p: wer(x, 0, z), naar }; }
  // ---------- de vissen in het bad ----------
  const modellen = {}; for (const [soort, pad] of [["Blackbass", "vis/blackbass.glb"], ["Karper", "vis/karper.glb"], ["Brasem", "vis/brasem.glb"], ["Snoekbaars", "vis/snoekbaars.glb"], ["Meerval", "vis/meerval.glb"]]) { try { modellen[soort] = await laad(pad); } catch {} }
  const vissen = [];
  function laatLos(v, van) {
    const g = modellen[v.soort] ?? modellen.Blackbass; if (!g) return; const binnen = g.scene.clone(true), groep = new THREE.Group(); groep.add(binnen);
    binnen.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; } }); binnen.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(binnen, true), L0 = Math.max(bb.max.z - bb.min.z, bb.max.x - bb.min.x, 0.05), c = bb.getCenter(V()); binnen.position.sub(c);
    if (v.soort === "Blackbass") binnen.rotation.y = Math.PI; groep.scale.setScalar(Math.min(v.lengte, 1.2) / L0); scene.add(groep);
    const mixer = g.animations[0] ? new THREE.AnimationMixer(binnen) : null; mixer?.clipAction(g.animations[0]).play();
    const p = van.clone(); p.y = WATER - 0.2; groep.position.copy(p);
    vissen.push({ g: groep, mixer, p, doel: null, t: Math.random() * 6, snel: tussen(0.25, 0.5) }); spetter?.(van.clone().setY(WATER), 12, 0.4); geluid.speel("plons-meerval", { gain: 0.2, rate: 1.8 });
  }
  function stapVissen(dt, zwemmer) {
    for (const f of vissen) { f.t += dt; f.mixer?.update(dt);
      if (!f.doel || f.p.distanceTo(f.doel) < 0.3) { const l = V(ZB.x + tussen(-HB + 0.5 + (ZB.trap ? ZB.trap.x1 - ZB.trap.x0 : 0), HB - 0.5), 0,   /* niet in de treden (Bob 3-12) */ ZB.z + tussen(-HD + 0.5, HD - 0.5)); f.doel = wer(l.x, tussen(BODEM + 0.25, WATER - 0.3), l.z); }
      if (zwemmer && zwemmer.distanceTo(f.p) < 1.0) f.doel = f.p.clone().add(f.p.clone().sub(zwemmer).setY(0).normalize().multiplyScalar(1.5)).setY(f.p.y);   // ze wijken uit voor jou
      if (!inBad(f.doel, 0.4)) f.doel = null; else { const d = f.doel.clone().sub(f.p), l = d.length(); f.p.addScaledVector(d, Math.min(1, (f.snel * dt) / l)); f.g.position.copy(f.p); f.g.lookAt(f.p.clone().add(d)); f.g.rotateY(Math.sin(f.t * 7) * 0.12); } }
  }
  // ---------- de zwemmer ----------
  /** Waar je na het eruit klimmen staat: vanaf de waterrand naar buiten de eerste plek waar je echt kunt lopen (Bob 1-12: je bleef boven de rand hangen en alles zat vast). */
  function landPlek(r) { for (let d = 0.45; d < 3; d += 0.1) { const q = r.p.clone().addScaledVector(r.naar, -d); if (inBad(q, -0.2)) continue; if (W.magLoper?.(q.x, q.z, null, 0.3) === false || W.botst?.(q.x, q.z, null)) continue; q.y = W.vloer?.(q.x, q.z) ?? ZB.y; return q; }
    const q = r.p.clone().addScaledVector(r.naar, -1.2); q.y = W.vloer?.(q.x, q.z) ?? ZB.y; return q; }
  const S = { fase: "uit", t: 0, p: V(), v: V(), yaw: 0, onder: false, slag: 0, snel: 0, naar: V(), emmer: 0 };
  const zet = (f) => { S.fase = f; S.t = 0; };
  function draai(w, naam, as, hoek) { const b = w.m.object.getObjectByName(naam); if (!b) return; b.parent.updateWorldMatrix(true, false); const wq = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert(), a = as.clone().applyQuaternion(w.g.quaternion).applyQuaternion(wq).normalize(); b.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(a, hoek)); b.updateWorldMatrix(false, true); }
  const X = V(1, 0, 0);
  /** Bommetje: knieën tegen de borst, armen om de schenen. */
  function bal(w) { for (const [k] of [["L"], ["R"]]) { draai(w, `DEF-thigh${k}`, X, -1.0); draai(w, `DEF-shin${k}`, X, 1.2); } draai(w, "DEF-spine002", X, 0.35); for (const k of ["L", "R"]) w.m.arm(k, w.m.plek(`DEF-shin${k}`).add(V(0, 0.05, 0)), V(0, 1, 0)); }
  /** Kopsprong: armen gestrekt boven het hoofd, handen op elkaar. */
  function pijl(w) { const kop = w.m.plek("DEF-head"), op = V(0, 1, 0).applyQuaternion(w.g.quaternion); for (const k of ["L", "R"]) w.m.arm(k, kop.clone().addScaledVector(op, 0.55), V(0, 0, -1).applyQuaternion(w.g.quaternion)); }
  /** Zet het lijf zo dat het hoofd op de goede hoogte zit (de zwembewegingen hebben hun eigen hoogte). */
  function hoofdOp(w, y, snel = 6, dt = 0.05) { w.g.updateMatrixWorld(true); const k = w.m.plek("DEF-head").y; w.g.position.y += (y - k) * Math.min(1, dt * snel); }

  return {
    vissen, inBad, opTrap, peil: WATER /* het waterpeil van het bad (src/fysica.js: drijven) */, __ZB: ZB, __lok: lok, __wer: wer,   /* (tests) */
    get fase() { return S.fase; },
    get emmer() { return S.emmer; },
    /** Voeg een gevangen vis toe aan de emmer (vangst). */
    inEmmer(v) { S.emmer++; (S.lijst ??= []).push(v); },
    /** Sta je op de tegelrand, vlak bij het water? Geeft { p, naar } of null. */
    bijRand(p) { if (inBad(p, -0.05)) return null; const r = rand(p); return afstandXZ(p, r.p) < 1.15 ? r : null; },
    /** In het water vallen (je liep het bad in): meteen zwemmen. */
    val(w, p) { S.p.copy(p); S.p.y = WATER - 0.3; S.v.set(0, 0, 0); S.yaw = w.g.rotation.y; S.onder = false; spetter?.(p.clone().setY(WATER), 30, 0.7); geluid.speel("plons-meerval", { gain: 0.5, rate: 1.2 }); zet("zakt"); },
    /** De vissen uit de emmer in het bad. */
    loslaten(p) { const r = rand(p); for (const v of S.lijst ?? []) laatLos(v, r.p.clone().addScaledVector(r.naar, tussen(0.4, 1.2))); S.lijst = []; S.emmer = 0; },
    /** Springen: soort = "bommetje" of "kopsprong"; w = de speler. */
    spring(soort, w, p) { W.worms?.zeg("spring", { dader: w, na: 0.15 });   /* (Bob 25-12) soms JUMP (src/wormsstem.js) */ const r = rand(p); S.soort = soort; S.naar.copy(r.naar); S.yaw = Math.atan2(r.naar.x, r.naar.z); S.p.copy(r.p).addScaledVector(r.naar, -0.2); S.p.y = ZB.y;
      const ver = soort === "kopsprong" ? 2.6 : 1.4, op = soort === "kopsprong" ? 2.4 : 3.6; S.v.copy(r.naar).multiplyScalar(ver).setY(op); S.onder = false; zet("afzet"); },
    /** Eén stap. c = { w, stuur {x, y}, invoer, camYaw }. Geeft { klaar: plek op de kant | null, A, B, hoofd }. */
    stap(dt, c) {
      const { w, invoer } = c; S.t += dt; stapVissen(dt, S.fase === "uit" ? null : S.p);
      if (S.fase === "uit") return { klaar: null };
      let A = null, B = null;
      if (S.fase === "afzet") {   // even door de knieën, dan af
        w.m.zet(S.soort === "bommetje" ? "staan" : "staan"); w.m.mixer.update(dt); w.g.position.set(S.p.x, ZB.y, S.p.z); w.g.rotation.set(0, S.yaw, 0);
        if (S.t > 0.25) { zet("lucht"); geluid.speel("zwiep", { gain: 0.3, rate: 0.8 }); }
      } else if (S.fase === "lucht") {
        S.v.y -= 9.8 * dt; S.p.addScaledVector(S.v, dt);
        if (S.soort === "bommetje") { w.m.zet("zitten", 1, 0.4); w.m.mixer.update(dt); w.g.rotation.set(-0.35, S.yaw, 0); w.g.position.set(S.p.x, S.p.y, S.p.z); w.g.updateMatrixWorld(true); bal(w); }
        else { w.m.zet("vliegen", 1, 0.3); w.m.mixer.update(dt); const k = klem(S.t / 0.75, 0, 1); w.g.rotation.set(k * 2.1, S.yaw, 0, "YXZ"); const op = V(0, 1, 0).applyEuler(w.g.rotation); w.g.position.copy(S.p).addScaledVector(op, -0.9); w.g.updateMatrixWorld(true); pijl(w); }
        if (S.p.y <= WATER) {   // de plons
          const groot = S.soort === "bommetje"; spetter?.(S.p.clone().setY(WATER), groot ? 160 : 40, groot ? 2.2 : 0.8); geluid.speel("plons-meerval", { gain: groot ? 1 : 0.45, rate: groot ? 0.75 : 1.3 });
          S.onder = true; S.p.y = WATER - 0.6; S.v.setY(0).multiplyScalar(groot ? 0.3 : 0.8); zet(groot ? "zakt" : "glijdt"); }
      } else if (S.fase === "zakt" || S.fase === "glijdt") {   // na de plons: onder water, en dan weer boven
        const k = S.t / (S.fase === "zakt" ? 1.0 : 1.3); S.p.addScaledVector(S.v, dt); S.v.multiplyScalar(1 - dt * 1.5);
        w.m.zet("staan"); w.m.mixer.update(dt); w.g.rotation.set(0, S.yaw, 0); w.g.position.x = S.p.x; w.g.position.z = S.p.z; hoofdOp(w, WATER - 0.7 + k * 0.85, 8, dt);
        if (S.fase === "glijdt") { w.g.updateMatrixWorld(true); pijl(w); }
        if (k >= 1) { S.onder = false; zet("zwemt"); }
      } else if (S.fase === "zwemt" || S.fase === "klimt") {
        const s = c.stuur, kracht = Math.hypot(s.x, s.y);
        if (S.fase === "klimt") {   // aan de rand eruit
          w.m.zet("klimRand", 1, 0); w.m.mixer.update(dt); const k = klem(S.t / 1.4, 0, 1); w.g.rotation.set(0, S.yaw, 0); w.g.position.lerpVectors(S.klimVan, S.klimNaar, gladTussen(0.1, 1, k)); if (k >= 1) { zet("uit"); return { klaar: S.klimNaar.clone() }; } return { klaar: null };
        }
        // sturen: de joystick zoals te voet (vooruit = van de camera af)
        if (kracht > 0.15) { const dx = -Math.sin(c.camYaw) * s.y + Math.cos(c.camYaw) * s.x, dz = -Math.cos(c.camYaw) * s.y - Math.sin(c.camYaw) * s.x; let d = kortsteHoek(Math.atan2(dx, dz) - S.yaw); S.yaw += d * Math.min(1, dt * 2.5); }
        const f = V(Math.sin(S.yaw), 0, Math.cos(S.yaw));
        // (Bob 3-12: "haal die schoolslag eruit, dat werkt niet") vooruit: de crawl van de Universal Animation Library (Swim_Fwd_Loop, gemaakt voor dit
        // skelet); stil: rechtop in het water, het hoofd erboven (geen Swim_Idle_Loop: die armen wijd, Bob 30-11). De vaart komt rustig op en zakt rustig uit.
        S.snel += ((kracht > 0.15 ? 1.3 * Math.min(1, kracht) : 0) - S.snel) * Math.min(1, dt * (kracht > 0.15 ? 1.5 : 0.8));
        const n = S.p.clone().addScaledVector(f, Math.max(0, S.snel) * dt); if (inBad(n, 0.35)) S.p.copy(n); else S.snel = 0;
        // (Bob 3-12) zwem je tegen de trap aan, dan sta je op de onderste trede en loop je eruit (eerst kon je er alleen aan de rand uit klimmen)
        if (!S.onder && ZB.trap && S.t > 1 && lok(S.p).x < ZB.trap.x1 - 0.1) {   /* pas na een seconde in het water, en echt boven de onderste trede: anders stond je meteen na het instappen weer op de trap (pingpong) */ const l = lok(S.p), q = wer(Math.min(l.x, ZB.trap.x1 - 0.17), 0, l.z); q.y = W.vloer?.(q.x, q.z) ?? (ZB.y - 1.06); zet("uit"); return { klaar: q }; }
        if (invoer.Atik) S.onder = !S.onder;
        const zwemt = kracht > 0.15 || S.snel > 0.25; w.m.zet(zwemt ? "zwemmen" : "staan", zwemt ? 0.7 + 0.4 * Math.min(1, S.snel) : 1); w.m.mixer.update(dt);
        w.g.rotation.set(0, S.yaw, 0); w.g.position.x = S.p.x - f.x * (zwemt ? 0.0 : 0); w.g.position.z = S.p.z; hoofdOp(w, S.onder ? WATER - 0.95 : WATER + (zwemt ? 0.04 : 0.14), 4, dt);   // stil: rechtop, de kin boven water
        if (zwemt) { if (!S.onder && Math.random() < dt * 2) spetter?.(w.m.plek("DEF-handR").setY(WATER), 3, 0.2); }
        S.p.y = w.m.plek("DEF-head").y;
        A = S.onder ? "Boven" : "Duiken";
        const r = rand(S.p), aanRand = afstandXZ(S.p, r.p) < 0.7; if (aanRand && !S.onder) B = "Eruit";
        if (B && invoer.Btik) { S.klimVan = w.g.position.clone(); S.klimNaar = landPlek(r); S.yaw = Math.atan2(-r.naar.x, -r.naar.z); zet("klimt"); spetter?.(r.p.clone().setY(WATER), 10, 0.4); }
      }
      return { klaar: null, A, B, hoofd: w.m.plek("DEF-head"), onderWater: S.onder };
    },
  };
}
