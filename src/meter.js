// De meter van Wim (Bob 16-12): "Een signature move van Wim. De rest doet het soms na. Je armen strak tegen het lijf, iets naar achteren
// leunen en dan je onderarmen met gestrekte handen naar voren stekend, iets naar buiten toe. Alsof je een metervis aanwijst maar met je
// ellebogen strak tegen je heupen. Alleen Wim kan die beweging bewust maken dus hij krijgt een knop ervoor."
//  - Speel je Wim, dan staat er een knop met twee handen en een vis (vrij rondlopen en bij de steigertalk; controller L1, toets M).
//  - De houding wordt over elke beweging heen gelegd (ná alle mixers, vlak voor het tekenen): de bovenarmen langs het lijf met de ellebogen
//    tegen de heupen, het bovenlijf iets achterover, de onderarmen naar voren en iets naar buiten (een V), de handen plat en gestrekt met de
//    duim omhoog (de handpalmen naar elkaar toe). Twee korte knikjes met de onderarmen, en dan rustig terug. Staand en zittend (dan alleen
//    de armen en het achterover leunen, de onderarmen iets hoger: boven de dijen).
//  - Wat iemand in zijn rechterhand heeft (zijn drank), gaat mee met de hand. Wim legt bij de steigertalk de hengel even op de steun.
//  - De rest doet het soms na: wie binnen na_m staat of zit, Wim kan zien en niets anders doet (niet lopen, drinken, vechten, zwemmen,
//    dragen of rijden), doet het met kans na_kans na, na een korte pauze. Nooit jijzelf. Bij de steigertalk doet een van de anderen het
//    af en toe uit zichzelf (talk_per_min), en na een grote vangst soms ook (vangst_kans, vanaf vangst_m).
//  - Samen spelen: wie Wim speelt, stuurt een teller mee met zijn stand (src/samen.js); de anderen zien de beweging bij zijn figuur.
// Getallen: assets/gedrag.json "meter".
import * as THREE from "three";
import { V, tussen, bereik, klem, afstandXZ } from "./wiskunde.js";
import { icoon } from "./iconen.js";

const RUST = new Set(["Idle_Loop", "Idle_Talking_Loop", "Idle_FoldArms_Loop", "Sitting_Idle_Loop", "Sitting_Talking_Loop"]);   // wie zo staat of zit, doet niets anders
const VINGER = /^DEF-(f_(index|middle|ring|pinky)0[123]|thumb0[123])(L|R)$/;
const glad = (t) => { t = klem(t, 0, 1); return t * t * (3 - 2 * t); };
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), ma = new THREE.Matrix4(), mb = new THREE.Matrix4(), a = new THREE.Vector3(), b = new THREE.Vector3();

/** Draai bot n om de as (wereld) over hoek (rad); alles eronder draait mee. */
function draaiWereld(bot, as, hoek) { if (!bot || !hoek) return; bot.parent.updateWorldMatrix(true, false); bot.parent.getWorldQuaternion(qa);
  const lokaal = as.clone().applyQuaternion(qb.copy(qa).invert()).normalize(); bot.quaternion.premultiply(qc.setFromAxisAngle(lokaal, hoek)); bot.updateWorldMatrix(false, true); }
/** De hoek (om as d) van v naar naar, beide loodrecht op d gemaakt. */
function hoekOm(d, v, naar) { const p = v.clone().addScaledVector(d, -v.dot(d)), q = naar.clone().addScaledVector(d, -naar.dot(d)); if (p.lengthSq() < 1e-8 || q.lengthSq() < 1e-8) return 0;
  p.normalize(); q.normalize(); return Math.atan2(d.dot(p.clone().cross(q)), p.dot(q)); }

/**
 * opties: W, speler() -> { w, loop, naam }, modus() -> spel.modus, mensen() -> iedereen (de Cocks, Jan, Nicole; ook jij), invoer (toetsen)
 */
export function maakMeter({ W, speler, modus, mensen, invoer }) {
  const G = () => W.gedrag?.meter ?? {};
  const knop = document.querySelector("#meterKnop"); if (knop) knop.innerHTML = icoon("meter");
  const S = { bezig: new Map(), wacht: [], teller: 0, gezien: new Map(), vorigM: false, log: [] };

  // ---------- per figuur: de botten en de rusthouding van de vingers (gestrekt, uit het model zelf) ----------
  function botten(m) { if (m.__meter) return m.__meter; const B = {}; m.object.traverse((o) => { if (o.isBone) B[o.name] = o; });
    // de rusthouding (bind pose) per vingerbot: lokaal = ouder⁻¹ × bot, uit de inverse bindmatrices van de huid
    const rust = new Map(); m.object.traverse((o) => { if (!o.isSkinnedMesh) return; const sk = o.skeleton; sk.bones.forEach((bt, i) => { if (!VINGER.test(bt.name) || rust.has(bt.name)) return;
      const j = sk.bones.indexOf(bt.parent); if (j < 0) return; ma.copy(sk.boneInverses[j]); mb.copy(sk.boneInverses[i]).invert(); const l = ma.multiply(mb);   // ouder⁻¹ × bot (in de ruimte van de huid)
      const q = new THREE.Quaternion(); l.decompose(a, q, b); rust.set(bt.name, q); }); });
    const vingers = { L: [], R: [] }; for (const [n, q] of rust) if (B[n]) vingers[n.endsWith("L") ? "L" : "R"].push([B[n], q]);
    const rug = ["DEF-spine001", "DEF-spine002", "DEF-spine003"].map((n) => B[n]).filter(Boolean);
    const lijst = [...rug, B["DEF-neck"], ...["L", "R"].flatMap((k) => [B[`DEF-upper_arm${k}`], B[`DEF-forearm${k}`], B[`DEF-hand${k}`]]), ...vingers.L.map((x) => x[0]), ...vingers.R.map((x) => x[0])].filter(Boolean);
    // telt elke stap van de beweging: komt er geen (ver weg, stilgezet), dan eerst terug naar de stand van vóór de vorige keer, anders telt het op
    const oud = m.mixer.update.bind(m.mixer); m.mixer.update = (dt) => { m.__meterTel = (m.__meterTel ?? 0) + 1; return oud(dt); };
    return (m.__meter = { B, rug, vingers, lijst, stand: lijst.map(() => new THREE.Quaternion()), tel: -1 }); }

  // ---------- wie mag ----------
  const zit = (w) => /^Sitting/.test(w.m.huidig ?? "");   // naar de beweging zelf (w.zit kan nog van de bot zijn als jij hem net bent gaan spelen)
  function jijMag() { const sp = speler(); if (sp?.naam !== "wim" || !sp.w) return false; const w = sp.w, L = sp.loop, md = modus();
    if (S.bezig.has(w)) return false;
    if (md === "vrij") return !L.trap && !w.inDeLot && !W.fys?.vast && !L.ruim && !(L.wankel > 0) && !L.tafel && !W.cobra?.bezig && !W.vecht?.bezig && !(w.proostT > 0) && !W.stoelWater?.heeft?.(w);
    if (md === "talk") return !w.valt && !w.mep && !(W.leven?.staat(w)?.slok >= 0) && !W.stoelWater?.heeft?.(w);
    return false; }
  /** Doet w nu niets anders (voor het nadoen)? */
  function vrij(w) { if (!w?.m || !w.g.visible || S.bezig.has(w) || w.extern || w.weg || w.helpt || w.vecht || w.inDeLot || w.valt || w.mep || w.volgt || w.terugLoop || w.linksBezig || w.bestuurd) return false;
    if (W.stoelWater?.heeft?.(w) || !RUST.has(w.m.huidig)) return false; const st = W.leven?.staat(w); if (st && (st.slok >= 0 || st.wacht > 0)) return false; return true; }

  // ---------- starten ----------
  function doe(w, { leider = false, extern = false } = {}) { if (!w?.m || S.bezig.has(w)) return false; const g = G();
    S.bezig.set(w, { t: 0, in: g.in_s ?? 0.35, houd: bereik(g.houd_s, 1.9), uit: g.uit_s ?? 0.45, leider, extern, groot: leider ? 1 : tussen(0.85, 1) });
    S.log.push({ wie: w.m.naam, leider, extern }); if (S.log.length > 40) S.log.shift();
    if (leider) nadoen(w); if (leider && w.m.naam === "wim") W.worms?.zeg("meter", { dader: w, na: 1.0 });   /* (Bob 25-12) soms roept een ander AMAZING of BRILLIANT (src/wormsstem.js) */ return true; }
  /** De anderen zien het: wie dichtbij is, Wim kan zien en niets doet, doet het met kans na_kans na (na een korte pauze). */
  function nadoen(w) { const g = G(), r = g.na_m ?? 8, kans = g.na_kans ?? 0.3, p = w.g.position, sp = speler()?.w;
    for (const x of mensen()) { if (x === w || x === sp || !vrij(x)) continue; const q = x.g.position; if (afstandXZ(p, q) > r || Math.abs(p.y - q.y) > 2.5) continue;
      const f = V(Math.sin(x.g.rotation.y), 0, Math.cos(x.g.rotation.y)), d = V(p.x - q.x, 0, p.z - q.z).normalize(); if (f.dot(d) < (g.zicht_cos ?? -0.35)) continue;   // hij moet het kunnen zien
      if ((S.kans ?? Math.random)() >= kans) continue; S.wacht.push({ w: x, na: bereik(g.na_vertraging_s, tussen(0.5, 2)) }); } }
  /** Jouw knop (alleen als Wim). */
  function knopDoe() { if (!jijMag()) return false; const ok = doe(speler().w, { leider: true }); if (ok) S.teller++; return ok; }
  if (knop) knop.addEventListener("pointerdown", (e) => { e.preventDefault(); knopDoe(); });

  // ---------- de houding ----------
  function zet(w, s, k) { const m = w.m, B = botten(m), g = G();
    // geen stap van de beweging sinds de vorige keer: eerst terug, anders telt het op
    if (B.tel === m.__meterTel) B.lijst.forEach((bt, i) => bt.quaternion.copy(B.stand[i])); else B.lijst.forEach((bt, i) => B.stand[i].copy(bt.quaternion)); B.tel = m.__meterTel;
    m.object.updateMatrixWorld(true);
    // vasthouden: wat in de rechterhand zit (de drank), gaat mee met de hand; waar het zit ten opzichte van de hand, vóór de houding
    const ding = vastIn(w), rel = ding ? relatief(ding, B.B["DEF-handR"].matrixWorld) : null;
    const yaw = w.g.rotation.y, f = V(Math.sin(yaw), 0, Math.cos(yaw)), links = V(Math.cos(yaw), 0, -Math.sin(yaw)), op = V(0, 1, 0), zitten = zit(w);
    // de knikjes: twee keer kort de onderarmen omlaag en terug (en het lijf leunt even mee)
    const th = s.t - s.in, n = g.knikjes ?? 2, kd = g.knik_s ?? 0.32; let knik = 0;
    for (let i = 0; i < n; i++) { const u = (th - 0.08 - i * (kd + 0.08)) / kd; if (u > 0 && u < 1) knik = Math.sin(Math.PI * u) ** 2; }
    // 1. iets achterover (zittend minder), het hoofd houdt de blik grotendeels recht
    const achter = ((zitten ? g.achterover_zit : g.achterover) ?? (zitten ? 0.12 : 0.24)) * k * s.groot + knik * 0.03 * k;
    const as = links.clone();   // om de as naar links: negatief = achterover
    B.rug.forEach((bt, i) => draaiWereld(bt, as, -achter * [0.4, 0.3, 0.3][i]));
    draaiWereld(B.B["DEF-neck"], as, achter * 0.6);
    m.object.updateMatrixWorld(true);
    // 2. de armen: bovenarm langs het lijf (de elleboog tegen de heup), onderarm naar voren en iets naar buiten, handen plat, duim omhoog
    const nek = m.plek("DEF-neck"), heup = m.plek("DEF-hips"), langs = heup.clone().sub(nek).normalize();   // langs het bovenlijf omlaag (leunt mee)
    const terug = f.clone().addScaledVector(langs, -f.dot(langs)).normalize().negate();   // naar achteren, loodrecht op het lijf
    const buiten = ((g.buiten_graden ?? 25) * Math.PI) / 180 * s.groot, hoog = (((zitten ? g.hoog_zit_graden : g.hoog_graden) ?? (zitten ? 14 : 4)) * Math.PI) / 180, knikH = (((g.knik_graden ?? 11) * Math.PI) / 180) * knik;
    for (const kant of ["L", "R"]) { const zij = kant === "L" ? links : links.clone().negate();
      const A = B.B[`DEF-upper_arm${kant}`], Bf = B.B[`DEF-forearm${kant}`], C = B.B[`DEF-hand${kant}`]; if (!A || !Bf || !C) continue;
      const sch = A.getWorldPosition(V()), el0 = Bf.getWorldPosition(V()), h0 = C.getWorldPosition(V()), la = sch.distanceTo(el0), lb = el0.distanceTo(h0);
      // de elleboog: vanaf de schouder langs het lijf omlaag, iets naar binnen (tegen de heup) en iets naar achteren
      const elDir = langs.clone().addScaledVector(zij, -(g.in ?? 0.16)).addScaledVector(terug, g.achter ?? 0.1).normalize(), el = sch.clone().addScaledVector(elDir, la);
      const D = f.clone().multiplyScalar(Math.cos(buiten)).addScaledVector(zij, Math.sin(buiten)); D.multiplyScalar(Math.cos(hoog - knikH)).addScaledVector(op, Math.sin(hoog - knikH)).normalize();
      const hand = el.clone().addScaledVector(D, lb);
      const doelH = h0.clone().lerp(hand, k), doelE = el0.clone().lerp(el, k), buig = doelE.sub(sch.clone().lerp(doelH, 0.5));
      m.arm(kant, doelH, buig.lengthSq() > 1e-6 ? buig : terug);
      // de onderarm draaien (pronatie) en de pols recht: de duim omhoog, de handpalm naar binnen
      m.object.updateMatrixWorld(true); const e = Bf.getWorldPosition(V()), hp = C.getWorldPosition(V()), d = hp.clone().sub(e).normalize();
      const dwars = () => { const i1 = B.B[`DEF-f_index01${kant}`], p1 = B.B[`DEF-f_pinky01${kant}`]; return i1 && p1 ? i1.getWorldPosition(V()).sub(p1.getWorldPosition(V())) : null; };
      let dw = dwars(); if (dw) { const hk = hoekOm(d, dw, op) * k; draaiWereld(Bf, d, hk * 0.65); draaiWereld(C, d, hk * 0.35); }
      const mid = B.B[`DEF-f_middle01${kant}`]; if (mid) { m.object.updateMatrixWorld(true); const hd = mid.getWorldPosition(V()).sub(C.getWorldPosition(V())).normalize(), naar = hd.clone().lerp(d, k).normalize();
        const as2 = hd.clone().cross(naar), sin = as2.length(); if (sin > 1e-5) draaiWereld(C, as2.normalize(), Math.atan2(sin, hd.dot(naar))); }
      m.object.updateMatrixWorld(true); dw = dwars(); if (dw) draaiWereld(C, d, hoekOm(d, dw, op) * k);   // wat de pols nog scheef had
      // vingers gestrekt en tegen elkaar: de kootjes recht (de rusthouding uit het model: daar zijn de vingers recht), het eerste kootje van
      // elke vinger in de richting van de onderarm (in rust staan ze gespreid); de duim gestrekt zoals in rust
      const houdt = kant === "R" && !!ding;
      if (!houdt) { for (const [bt, q] of B.vingers[kant]) if (!/01[LR]$/.test(bt.name) || /thumb/.test(bt.name)) bt.quaternion.slerp(q, k);
        for (const v of ["index", "middle", "ring", "pinky"]) { const v1 = B.B[`DEF-f_${v}01${kant}`], v2 = B.B[`DEF-f_${v}02${kant}`]; if (!v1 || !v2) continue; const rq = B.vingers[kant].find((x) => x[0] === v1)?.[1];
          if (rq) v1.quaternion.slerp(rq, k); m.object.updateMatrixWorld(true); const nu = v2.getWorldPosition(V()).sub(v1.getWorldPosition(V())).normalize(), naar = nu.clone().lerp(d, k).normalize(), as3 = nu.clone().cross(naar), sn = as3.length();
          if (sn > 1e-5) draaiWereld(v1, as3.normalize(), Math.atan2(sn, nu.dot(naar))); } }
      m.object.updateMatrixWorld(true);
      if (houdt && rel) zetRelatief(ding, C.matrixWorld, rel);
    }
  }
  /** Wat w in zijn rechterhand heeft: zijn drank (src/leven.js), of null. */
  function vastIn(w) { const st = W.leven?.staat(w); return st?.inHand && st.inHand.visible !== false ? st.inHand : null; }
  const mw = new THREE.Matrix4(), mi = new THREE.Matrix4();
  /** Waar het ding zit ten opzichte van de hand (van vóór de houding). Zet niemand het ding opnieuw (geen leven-stap), dan de vorige. */
  function relatief(ding, hand) { ding.updateWorldMatrix(true, false); const u = ding.userData;
    if (u.meterGezet && u.meterGezet.equals(ding.matrixWorld) && u.meterRel) return u.meterRel;
    return (u.meterRel = mi.copy(hand).invert().multiply(ding.matrixWorld).clone()); }
  function zetRelatief(ding, hand, rel) { mw.copy(hand).multiply(rel); ding.parent.updateWorldMatrix(true, false); mi.copy(ding.parent.matrixWorld).invert().multiply(mw);
    mi.decompose(ding.position, ding.quaternion, a); ding.updateMatrixWorld(true); (ding.userData.meterGezet ??= new THREE.Matrix4()).copy(ding.matrixWorld); }

  return {
    /** Mag jij nu (Wim, vrij rondlopen of bij de steigertalk, niets anders bezig)? */
    get kan() { return jijMag(); },
    /** Doet w de meter nu? */
    doet: (w) => S.bezig.has(w),
    /** (samen spelen) hoe vaak jij hem deed: gaat met je stand mee */
    get teller() { return S.teller; },
    /** (voor de test) wie het deden; kans = functie in plaats van Math.random voor het nadoen */
    get log() { return S.log; },
    set kans(f) { S.kans = f; },
    get wacht() { return S.wacht.map((x) => ({ wie: x.w.m.naam, na: x.na })); },
    /** (voor de test) hoe ver w is: 0..1 (in, houden, uit), of null */
    fase(w) { const s = S.bezig.get(w); return s ? { t: s.t, k: s.k ?? 0, duur: s.in + s.houd + s.uit } : null; },
    knop: knopDoe,
    doe,
    vrij,
    /** (Bob) na een vangst: een grote vis, dan doet iemand dichtbij het soms uit zichzelf. */
    vangst(lengte) { const g = G(); if (!(lengte >= (g.vangst_m ?? 0.8)) || Math.random() >= (g.vangst_kans ?? 0.5)) return; const sp = speler(); const p = sp?.w?.g.position; if (!p) return;
      const l = mensen().filter((x) => x !== sp.w && vrij(x) && afstandXZ(x.g.position, p) < (g.na_m ?? 8)); if (l.length) { const x = l[(Math.random() * l.length) | 0]; S.wacht.push({ w: x, na: tussen(0.6, 1.6), leider: true }); } },
    /** Jij als Wim bij vrij rondlopen: zolang je de meter doet, sta je stil (src/main.js stapVrij). Beweeg je, dan houdt hij op. Geeft true zolang hij bezig is. */
    stapSpeler(dt, beweegt) { const sp = speler(), w = sp?.w, s = w && S.bezig.get(w); if (!s) return false;
      if (beweegt && s.t < s.in + s.houd) s.t = s.in + s.houd; if (s.t >= s.in + s.houd + s.uit * 0.5 && beweegt) return false;   // halverwege terug mag je al lopen
      const L = sp.loop; L.v = 0; w.m.zet("staan"); w.m.mixer.update(dt); w.g.position.copy(L.pos); w.g.rotation.set(0, L.yaw, 0); return true; },
    /** Elk beeld, ná alle bewegingen en vlak voor het tekenen. */
    stap(dt) { const g = G(), sp = speler();
      if (knop) { knop.hidden = !(sp?.naam === "wim" && (modus() === "vrij" || modus() === "talk") && (jijMag() || S.bezig.has(sp.w))); knop.classList.toggle("bezig", !!sp?.w && S.bezig.has(sp.w)); }
      const t = !!invoer?.toets?.KeyM; if (t && !S.vorigM) knopDoe(); S.vorigM = t;
      // samen spelen: een ander die Wim speelt en de meter doet (zijn teller loopt op)
      for (const [naam, o] of W.samen?.online ?? []) { if (o.meter == null) continue; const oud = S.gezien.get(naam); S.gezien.set(naam, o.meter); if (oud == null || o.meter === oud) continue;
        const w = mensen().find((x) => x.m.naam === naam); if (w) doe(w, { leider: true, extern: true }); }
      // bij de steigertalk doet een van de anderen het af en toe uit zichzelf
      if (W.talk?.aan && Math.random() < dt * (g.talk_per_min ?? 0.25) / 60) { const l = (W.talk.wie ?? []).filter((x) => x !== sp?.w && vrij(x)); if (l.length) doe(l[(Math.random() * l.length) | 0], { leider: true }); }
      // wie het zo gaat nadoen
      for (const x of [...S.wacht]) { x.na -= dt; if (x.na > 0) continue; S.wacht.splice(S.wacht.indexOf(x), 1); if (vrij(x.w)) doe(x.w, { leider: !!x.leider }); }
      // de houding van wie bezig is
      for (const [w, s] of [...S.bezig]) { s.t += dt; const duur = s.in + s.houd + s.uit;
        if (s.t >= duur || !w.g.visible || (!s.extern && w !== sp?.w && (w.vecht || w.weg || w.inDeLot || w.valt || W.stoelWater?.heeft?.(w)))) { S.bezig.delete(w); continue; }
        s.k = s.t < s.in ? glad(s.t / s.in) : s.t < s.in + s.houd ? 1 : 1 - glad((s.t - s.in - s.houd) / s.uit);
        const st = W.leven?.staat(w); if (st && st.slok < 0) st.slokT = Math.max(st.slokT ?? 0, duur - s.t + 1);   // geen slok midden in de meter
        zet(w, s, s.k); }
    },
  };
}
