// De cobra (Bob 7-12): "In Fatbike Sniper kun je cobra's gooien in de tuin. Die wil ik ook. Alleen Bob kan ze gooien."
// Speel je Bob, dan staat er in de vrije modus een knop met een staaf vuurwerk (en op de controller R1; op het toetsenbord C).
// Bob houdt de cobra bij zijn borst en steekt de lont aan (aansteker, sissen, vonkjes), gooit hem bovenhands in de kijkrichting
// (staat daar iemand of een stoel, dan mikt hij erop) en bukt met zijn handen voor zijn oren. De cobra blijft liggen, de lont
// sist nog even, en dan: de knal, de dreun die over het water naklinkt, een flits en een stofwolkje.
//  - Losse stoelen in de buurt vliegen omhoog en vallen terug (src/fysica.js, cannon-es); wie erop zat, valt eraf.
//  - Wie vlakbij staat of zit (de Cocks, Jan, Nicole, en jijzelf), valt achterover, blijft even liggen en krabbelt op (src/vechten.js omver).
//  - Kippen fladderen op en rennen weg, teckels en schapen rennen weg. Niemand raakt gewond.
// Getallen: assets/gedrag.json "cobra". Model: assets/spullen/cobra.glb (tools/cobra/bouw.sh). Geluid: echte opnames (Freesound, CC0):
// cobra-lont, cobra-knal, cobra-dreun (assets/bronnen.json). Het geluid neemt af met de afstand tot de camera.
import * as THREE from "three";
import { V, tussen, hoekNaar, afstandXZ } from "./wiskunde.js";

const PAD = "spullen/cobra.glb", LONT = V(0, 0.0097, 0.08);   // het puntje van de lont in het model (koker langs +Z, lont aan de +Z-kant)
const STOEL = /stoel|fauteuil|adirondack/;
const bereik = (w, std) => (Array.isArray(w) ? tussen(w[0], w[1]) : typeof w === "number" ? w : std);

/**
 * opties: scene, W, geluid, fx (src/effecten.js), camera, laad (laadGlb), kippen, spetter(p, n, k),
 *   speler() -> { w, loop, naam }, modus() -> spel.modus, mensen() -> iedereen behalve jou (de Cocks, Jan, Nicole),
 *   omverSpeler(r) -> jij valt achterover (r = richting weg van de knal), invoer (toetsen).
 */
export async function maakCobra({ scene, W, geluid, fx, camera, laad, kippen, spetter, speler, modus, mensen, omverSpeler, invoer }) {
  const G = () => W.gedrag?.cobra ?? {};
  const model = (await laad(PAD)).scene; model.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const inHand = model.clone(true); inHand.visible = false; scene.add(inHand);
  const knop = document.querySelector("#cobraKnop");

  // ---------- geluid: de eigen opnames, met een eigen volumeknop (de lont moet je kunnen stoppen) ----------
  const NAMEN = ["cobra-lont", "cobra-knal", "cobra-dreun"]; let geladen = false;
  function laadGeluid() { const c = geluid.ctx; if (geladen || !c) return; geladen = true;
    for (const n of NAMEN) if (!geluid.buf?.[n]) fetch(`assets/geluid/${n}.mp3?v=${window.VERSIE ?? ""}`).then((r) => (r.ok ? r.arrayBuffer() : null)).then((a) => a && c.decodeAudioData(a)).then((b) => { if (b) (geluid.buf ??= {})[n] = b; }).catch(() => {}); }
  const hoor = (p, R) => Math.max(0, 1 - camera.position.distanceTo(p) / R);
  function speel(n, gain, { rate = 1, na = 0, lus = false } = {}) { const c = geluid.ctx, b = geluid.buf?.[n]; if (!c || !b || gain <= 0.003) return null;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = lus; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g); g.connect(c.destination); s.start(c.currentTime + na); return { s, g }; }
  const gehoord = [];   // (voor de test) welke geluiden er klonken, met hun sterkte

  // ---------- de worp van Bob ----------
  const S = { worp: null, vlucht: [], knallen: 0, laatste: null, vorigC: false };
  const mag = () => { const sp = speler(); return sp?.naam === "bob" && modus() === "vrij" && !S.worp && !sp.loop.trap && !sp.w?.inDeLot && !W.fys?.vast && !sp.loop.ruim && !(sp.loop.wankel > 0); };
  /** Waar hij heen gaat: in de kijkrichting; staat daar iemand of een stoel (werp_min_m..werp_max_m, binnen mik_graden), dan vlak daarvoor. */
  function doelVoor(pos) {
    const g = G(), d = camera.getWorldDirection(V()).setY(0); if (d.lengthSq() < 1e-4) d.set(Math.sin(speler().loop.yaw), 0, Math.cos(speler().loop.yaw)); d.normalize();
    const min = g.werp_min_m ?? 4, max = g.werp_max_m ?? 16, cos = Math.cos(((g.mik_graden ?? 22) * Math.PI) / 180);
    let best = null, bs = -Infinity;
    const kijk = (q) => { const dx = q.x - pos.x, dz = q.z - pos.z, l = Math.hypot(dx, dz); if (l < min || l > max) return; const c = (dx * d.x + dz * d.z) / l; if (c < cos) return; const s = c * 3 - l / max; if (s > bs) { bs = s; best = { q, l }; } };
    for (const w of mensen()) if (w.g.visible && !w.extern) kijk(w.g.position);
    for (const x of W.fys?.dingen ?? []) if (STOEL.test(x.soort)) kijk(x.body.position);
    const l = best ? Math.max(min * 0.8, best.l - 0.9) : (g.werp_m ?? 9);
    const p = pos.clone().addScaledVector(d, l); return p;
  }
  function gooi(naar = null) {
    if (!mag()) return false; geluid.start?.(); laadGeluid();
    const sp = speler(), pos = sp.loop.pos.clone(), doel = naar ? V(naar.x, 0, naar.z) : doelVoor(pos);
    sp.loop.yaw = hoekNaar(pos, doel); sp.loop.v = 0;
    S.worp = { t: 0, doel, los: false, clip: 0, aan: false, sis: null, bukt: 0 };
    W.worms?.zeg("cobra-gooi", { dader: sp.w, na: 0.35 });   // (Bob 25-12) soms een Worms-zin: FIRE, TAKECOVER … (src/wormsstem.js)
    speel("talk/aansteker", 0.5 * hoor(pos, 20) + 0.15);   // de aansteker (dezelfde opname als bij de sigaret, src/rookwijn.js)
    return true;
  }
  if (knop) knop.addEventListener("pointerdown", (e) => { e.preventDefault(); geluid.start?.(); laadGeluid(); gooi(); });

  /** De handen bij de worp (ná mixer.update): de cobra in de rechterhand bij de borst, de linker met de aansteker bij de lont;
   *  na het gooien gebukt met de handen voor de oren (zoals in Fatbike Sniper: worpHanden). */
  function handen(m, yaw, w) {
    const fx_ = Math.sin(yaw), fz_ = Math.cos(yaw), links = V(fz_, 0, -fx_), voor = V(fx_, 0, fz_), omlaag = V(0, -1, 0), aanT = G().aansteken_s ?? 0.6;
    if (w.t < aanT) {
      const borst = m.plek("DEF-neck").clone().addScaledVector(voor, 0.3).add(V(0, -0.2, 0));
      m.arm("R", borst.clone().addScaledVector(links, -0.06), omlaag.clone().addScaledVector(links, -0.7));
      if (!W.houd?.(m, inHand, PAD, "aansteken")) { inHand.position.copy(m.plek("DEF-handR")); inHand.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2, yaw, 0, "YXZ")); }
      inHand.updateMatrixWorld(true); const tip = inHand.localToWorld(LONT.clone());
      m.arm("L", tip.addScaledVector(links, 0.03).add(V(0, -0.02, 0)), omlaag.clone().addScaledVector(links, 0.7));
    } else if (!w.los) { if (!W.houd?.(m, inHand, PAD, "gooien")) inHand.position.copy(m.plek("DEF-handR")); }
    else if (w.bukt) { const hoofd = m.plek("DEF-head").clone().add(V(0, 0.07, 0));
      m.arm("R", hoofd.clone().addScaledVector(links, -0.1), links.clone().multiplyScalar(-1).add(V(0, -0.3, 0)));
      m.arm("L", hoofd.clone().addScaledVector(links, 0.1), links.clone().add(V(0, -0.3, 0))); }
  }
  /** Jouw kant (vanuit src/main.js stapVrij): geeft true zolang je bezig bent (dan doet stapVrij verder niets). */
  function stapSpeler(dt) {
    const w = S.worp; if (!w) return false; const sp = speler(), m = sp.w.m, L = sp.loop, aanT = G().aansteken_s ?? 0.6;
    w.t += dt; L.v = 0; inHand.visible = !w.los;
    if (w.t < aanT) { m.zet("staan"); if (!w.aan && w.t > aanT * 0.55) { w.aan = true; w.sis = speel("cobra-lont", 0.35 * hoor(L.pos, G().lont_hoorbaar_m ?? 18), { lus: true }); } }
    else if (!w.los) { if (!w.clip) { w.clip = 1; m.zet("gooien", 1.5, 0); } if (w.t >= aanT + 0.27) laatLos(m, w); }
    else if (w.t >= aanT + 0.65) { if (!w.bukt) { w.bukt = 1; m.zet("hurken"); } }
    m.mixer.update(dt); sp.w.g.position.copy(L.pos); sp.w.g.rotation.set(0, L.yaw, 0); sp.w.g.updateMatrixWorld(true);
    handen(m, L.yaw, w);
    if (w.aan && !w.los && Math.random() < dt * 22) { inHand.updateMatrixWorld(true); fx.vonken(inHand.localToWorld(LONT.clone())); }
    if (w.sis && !w.los) w.sis.g.gain.value = 0.35 * hoor(L.pos, G().lont_hoorbaar_m ?? 18);
    // klaar: even na de knal (of als het te lang duurt: dan was de cobra weg)
    if ((w.knal != null && w.t > w.knal + 0.7) || w.t > 9) { S.worp = null; inHand.visible = false; m.zet("staan"); return false; }
    return true;
  }
  /** De cobra verlaat de hand: in een boog naar het doel. */
  function laatLos(m, w) {
    w.los = true; inHand.updateMatrixWorld(true); const van = inHand.getWorldPosition(V()), naar = w.doel, T = 0.55 + van.distanceTo(naar) * 0.035;
    const c = model.clone(true); c.position.copy(van); c.quaternion.copy(inHand.getWorldQuaternion(new THREE.Quaternion())); scene.add(c);
    const grond = W.vloer(naar.x, naar.z, 0.5);
    S.vlucht.push({ m: c, v: V((naar.x - van.x) / T, (grond + 0.01 - van.y) / T + 4.9 * T, (naar.z - van.z) / T), spin: V(tussen(6, 11), tussen(-3, 3), tussen(-2, 2)), fase: "lucht", lont: G().lont_s ?? 1.1, sis: w.sis, worp: w, t: 0 });
    w.sis = null; geluid.speel?.("zwiep", { gain: 0.4, rate: 1.2 });
  }

  // ---------- in de lucht, op de grond, en de knal ----------
  const inWater = (x, z) => W.inWater(x, z) && W.opSteiger(x, z) == null && !W.zwem?.inBad?.(V(x, 0, z), 0);
  function stapVlucht(dt) {
    for (const c of [...S.vlucht]) { const m = c.m, p = m.position; c.t += dt;
      if (c.fase === "lucht") {
        c.v.y -= 9.8 * dt; p.addScaledVector(c.v, dt); m.rotation.x += c.spin.x * dt; m.rotation.y += c.spin.y * dt; m.rotation.z += c.spin.z * dt;
        if (Math.random() < dt * 25) fx.vonken(m.localToWorld(LONT.clone()));
        const nat = inWater(p.x, p.z), vloer = nat ? 0 : W.vloer(p.x, p.z, p.y);
        if (p.y <= vloer + 0.01 && c.v.y < 0) {
          if (nat) { c.fase = "water"; p.y = 0; spetter(p.clone(), 14, 0.5); geluid.plons?.(0.25 * (0.2 + hoor(p, 60))); }
          else { c.fase = "ligt"; p.y = vloer; m.rotation.set(0, Math.atan2(c.v.x, c.v.z) + tussen(-0.6, 0.6), 0); }
          c.v.set(0, 0, 0); }
        if (c.t > 6) c.lont = 0;   // nooit eeuwig in de lucht
      } else if (c.fase === "water") { p.y = Math.max(-0.5, p.y - dt * 0.35); m.rotation.x += dt * 0.4; c.lont -= dt; if (Math.random() < dt * 6) fx.deeltje(V(p.x, 0.03, p.z), { leven: 0.6, kleur: "#e8f2f4", r0: 0.03, r1: 0.12, v: V(0, 0.3, 0), a: 0.7 }); }
      else { c.lont -= dt; if (Math.random() < dt * 22) fx.vonken(m.localToWorld(LONT.clone())); }
      if (c.sis) c.sis.g.gain.value = (c.fase === "water" ? 0.08 : 0.35) * hoor(p, G().lont_hoorbaar_m ?? 18);
      if (c.fase !== "lucht" && c.lont <= 0) { S.vlucht.splice(S.vlucht.indexOf(c), 1); m.removeFromParent(); try { c.sis?.s.stop(); } catch {} if (c.worp) c.worp.knal = c.worp.t; ontplof(p.clone(), c.fase === "water"); }
    }
  }
  /** De knal op p. water = onder water (een waterzuil in plaats van stof). */
  function ontplof(p, water = false) {
    const g = G(), r = g.straal_m ?? 3.5, rs = g.stoel_straal_m ?? 5, ver = g.schrik_m ?? 14, k = hoor(p, g.knal_hoorbaar_m ?? 220);
    S.knallen++; const uit = { p: p.clone(), water, omver: [], stoelen: [], spullen: 0, kippen: 0, jij: false };
    // geluid: knal + dreun, en de dreun nog eens terug van de overkant (echte opnames, zie bovenaan)
    const kg = water ? 0.45 : 1, kn = speel("cobra-knal", Math.min(1, 1.15 * k * kg), { rate: water ? 0.8 : 1 }), dr = speel("cobra-dreun", Math.min(1, 1.0 * (0.25 + 0.75 * k)), { na: 0.03, rate: water ? 0.9 : 1 });
    speel("cobra-dreun", Math.min(1, (g.echo ?? 0.3) * (0.3 + 0.7 * k)), { na: g.echo_s ?? 0.55, rate: 0.97 });
    gehoord.push({ knal: +(kn?.g.gain.value ?? 0).toFixed(3), dreun: +(dr?.g.gain.value ?? 0).toFixed(3), afstand: +camera.position.distanceTo(p).toFixed(1) });
    // beeld: een felle flits, een stofwolk en snippers (of een waterzuil)
    const op = p.clone().add(V(0, 0.15, 0));
    fx.deeltje(op, { leven: 0.14, kleur: "#fffbe8", licht: true, r0: 1.2, r1: 4.5, a: 1 });
    for (let i = 0; i < 8; i++) fx.deeltje(op, { leven: 0.12 + Math.random() * 0.12, kleur: i % 2 ? "#ffe9a8" : "#ffb347", licht: true, r0: 0.3, r1: 1.8, v: V(tussen(-4, 4), tussen(0.5, 4), tussen(-4, 4)) });
    if (water) { spetter(p.clone().setY(0), 160, 1.7); spetter(p.clone().setY(0), 60, 0.8); }
    else { fx.klap(op); for (let i = 0; i < 16; i++) fx.deeltje(op.clone().add(V(tussen(-0.4, 0.4), 0, tussen(-0.4, 0.4))), { leven: tussen(1.6, 3.2), kleur: i % 3 ? "#bdb3a2" : "#8f8676", r0: 0.25, r1: tussen(1.4, 2.6), v: V(tussen(-1.6, 1.6), tussen(0.4, 1.6), tussen(-1.6, 1.6)), a: 0.7 });
      for (let i = 0; i < 10; i++) fx.brok(op, i % 2 ? "#b3261e" : "#e7dcc4", 0.02 + Math.random() * 0.02, V(tussen(-5, 5), tussen(3, 7), tussen(-5, 5))); }   // snippers rood papier en karton
    // de losse spullen: stoelen vliegen omhoog en weg, draaiend; de rest krijgt een zet
    for (const d of W.fys?.dingen ?? []) { if (d === W.fys.vast) continue; const b = d.body, dx = b.position.x - p.x, dz = b.position.z - p.z, l = Math.hypot(dx, dz), dy = b.position.y - p.y, stoel = STOEL.test(d.soort);
      if (l > (stoel ? rs : r) || Math.abs(dy) > 3) continue;
      const ux = l > 1e-3 ? dx / l : Math.random() - 0.5, uz = l > 1e-3 ? dz / l : Math.random() - 0.5, f = 0.55 + 0.45 * (1 - l / (stoel ? rs : r)), zwaar = Math.min(1, Math.sqrt(6 / b.mass));
      if (b.type !== 1) b.type = 1;   // dynamisch (een stoel van de steigertalk staat kinematisch)
      b.wakeUp(); const omhoog = (stoel ? bereik(g.stoel_omhoog_ms, 7) : bereik(g.spul_omhoog_ms, 4)) * f * zwaar, weg = (stoel ? bereik(g.stoel_weg_ms, 3) : 2) * f * zwaar, dr_ = (g.stoel_draai_rads ?? 7) * f;
      b.velocity.set(ux * weg, omhoog, uz * weg); b.angularVelocity.set(tussen(-dr_, dr_), tussen(-dr_ / 2, dr_ / 2), tussen(-dr_, dr_));
      if (stoel) uit.stoelen.push(d.id); else uit.spullen++; }
    // mensen binnen de straal vallen achterover (niemand raakt gewond); wie er niet bij hoort (in het huis, in de Lot, op het water), niet
    const binnenHuis = W.inHuis?.(p.x, p.z);
    for (const w of mensen()) { if (!w.g.visible || w.extern || w.weg || w.helpt || w.inDeLot || W.stoelWater?.heeft?.(w)) continue; const q = w.g.position;
      if (afstandXZ(q, p) > r || Math.abs(q.y - p.y) > 2.2 || !!W.inHuis?.(q.x, q.z) !== !!binnenHuis) continue;
      if (W.vecht?.omver(w, p, { duw: g.duw_ms ?? 2.4, lig: bereik(g.lig_s, 1.5), vloer: (x, z) => W.vloer(x, z, q.y + 0.6) })) uit.omver.push(w.m.naam); }
    const sp = speler(); if (sp?.w && modus() === "vrij" && afstandXZ(sp.loop.pos, p) <= r && Math.abs(sp.loop.pos.y - p.y) < 2.2) { uit.jij = true; omverSpeler?.(V(sp.loop.pos.x - p.x, 0, sp.loop.pos.z - p.z).normalize()); }
    // (Bob 25-12) soms een Worms-zin van Bob of van wie omvalt, en als hij weer staat soms wraak; vliegen er alleen stoelen: iemand in de buurt (src/wormsstem.js)
    if (W.worms) { const slacht = mensen().find((w) => w.m?.naam === uit.omver[0]) ?? (uit.jij ? sp?.w : null), dader = sp?.naam === "bob" && modus() === "vrij" ? sp.w : null, lig = Array.isArray(g.lig_s) ? g.lig_s[1] : g.lig_s ?? 1.5;
      if (slacht) { W.worms.zeg("cobra-raak", { dader, slachtoffer: slacht, na: 0.5 }); W.worms.zeg("wraak", { slachtoffer: slacht, dader: null, vervolg: true, na: 1.3 + lig + 2.2 + bereik(W.gedrag?.wormsstem?.wraak_na_s, 1.5) }); }
      else if (uit.stoelen.length) W.worms.zeg("valt", { dader, bij: p, na: 0.6 }); }
    // dieren schrikken en rennen weg
    uit.kippen = kippen?.knal?.(p, r, ver) ?? 0;
    for (const t of W.teckels?.lijst ?? []) { const q = t.groep.position, dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); if (l > ver || l < 1e-3) continue; t.doel = { x: q.x + (dx / l) * 7, z: q.z + (dz / l) * 7 }; t.rent = 2.5; t.wacht = 0; t.jacht = null; }
    W.weide?.knal?.(p, ver);
    S.laatste = uit;
  }

  return {
    /** Mag je nu gooien (Bob, vrije modus, niet bezig)? */
    get kan() { return mag(); },
    get bezig() { return !!S.worp; },
    /** (voor de test) de cobra's in de lucht of op de grond: [{ fase, p, lont }] */
    get vlucht() { return S.vlucht.map((c) => ({ fase: c.fase, p: c.m.position.clone(), lont: c.lont })); },
    get knallen() { return S.knallen; },
    /** (voor de test) wat er bij de laatste knal gebeurde */
    get laatste() { return S.laatste; },
    get gehoord() { return gehoord; },
    /** De worp van Bob; naar = { x, z } (wereld), of null: in de kijkrichting. */
    gooi,
    /** (voor de test en de bediening) een knal op p, zonder worp. */
    ontplof,
    stapSpeler,
    /** Elk beeld: de knop, de toets C, en de cobra's in de lucht en op de grond. */
    stap(dt) {
      if (geluid.ctx && !geladen) laadGeluid();
      const kan = mag(); if (knop) knop.hidden = !(kan || S.worp) || speler()?.naam !== "bob" || modus() !== "vrij"; if (knop) knop.classList.toggle("bezig", !!S.worp);
      const c = !!invoer?.toets?.KeyC; if (c && !S.vorigC) gooi(); S.vorigC = c;
      stapVlucht(dt);
    },
  };
}
