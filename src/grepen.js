// Grepen: hoe een personage een voorwerp vasthoudt — de handpalm op een vaste plek van het voorwerp, en de vingers eromheen.
// De data (assets/grepen.json) is los van het skelet: per voorwerp staan de handpalmen in de assen van het VOORWERP, en per
// vinger hoe krom hij is (0 = gestrekt, 1 = vuist). Het handpalmassenstelsel per personage rekenen we hier uit het skelet.
// Werkwijze zoals in VR-pakketten (Meta Interaction SDK hand-grab poses, Hurricane VR, Auto Hand, HPTK).
//
// Gebruik (na mixer.update, elke frame):
//   const H = maakHanden(mens);                       // één keer per personage
//   houd(H, item, data.voorwerpen[pad], "voeren", { modus: "hand" });   // of modus "wereld": het voorwerp staat al, de handen gaan erheen
//
// Handpalmassen (per hand, rechtshandig): +Y = langs de vingers, +Z = uit de handpalm (de normaal), +X = Y × Z
// (bij de rechterhand naar de wijsvinger, bij de linker naar de pink). Oorsprong: tussen de knokkels van wijs- en pinkvinger,
// een kwart naar de pols, ÓP de huid van de handpalm (gemeten op de huid, zie maakHanden).
//
// Anatomie (Kapandji, The Physiology of the Joints; AAOS-bewegingsuitslagen):
//   vingers: MCP (kootje 1) buigt tot ± 90°, PIP (2) tot ± 100–110°, DIP (3) tot ± 70–80°; spreiden in het MCP ± 15–20°.
//     Een vinger die vrij dichtgaat buigt in PIP en DIP samen (DIP ≈ ⅔ PIP); DIP ver gebogen met een gestrekt PIP kan niet.
//   duim: bot 1 = het middenhandsbeentje (CMC, het zadelgewricht: tegenoverstellen + spreiden), bot 2 = MCP (± 50°),
//     bot 3 = IP (± 80°). Tegenoverstellen brengt de duim vóór de handpalm, zodat hij tegenover de vingers om het voorwerp sluit.
//   pols: buigen ± 80°, strekken ± 70°, naar de duim (radiaal) ± 20°, naar de pink (ulnair) ± 35°; elleboog buigt tot ± 150°.
//   onderarm: draait ± 85–90° vanuit duim-boven (handpalm omhoog = supinatie, omlaag = pronatie); zie pronatie() en rolArm().
// De controle op deze grenzen staat in toets.js (en draait vanaf de opdrachtregel met tools/greepbank/test.cjs).
import * as THREE from "three";
import { V } from "./wiskunde.js";

export const VINGERS = ["duim", "wijs", "middel", "ring", "pink"];
const BOT = { duim: "thumb", wijs: "f_index", middel: "f_middle", ring: "f_ring", pink: "f_pinky" };
/** Grootste buiging per kootje (radialen) bij krom = 1. */
export const MAX = { duim: [0.45, 0.8, 1.0], wijs: [1.45, 1.7, 1.15], middel: [1.5, 1.75, 1.15], ring: [1.5, 1.75, 1.15], pink: [1.5, 1.7, 1.15] };
/** Spreiden (radialen bij spreid = 1), weg van de middelvinger. */
export const SPREID = { wijs: 0.3, middel: 0.2, ring: 0.25, pink: 0.35 };
/** Duim: tegenoverstellen (rad bij tegen = 1) en spreiden (rad per eenheid, rond spreid = 0,3). */
export const DUIM = { tegen: 1.1, spreid: 0.7, spreidNul: 0.3 };
/** Handbreedte (wijs- tot pinkknokkel) van het referentiepersonage (Paul), in meter. */
export const REF_BREEDTE = 0.0725;
const KNOKKEL = 0.012 / 0.0725;   // de knokkelrij ligt 1,2 cm (bij Pauls handbreedte) boven de oorsprong van de handpalm
/** Straal van een vinger als de huid niet te meten is (noodgreep). */
export const DIKTE = { duim: 0.011, wijs: 0.0105, middel: 0.011, ring: 0.0105, pink: 0.0095 };

const Q = () => new THREE.Quaternion();
const _p = V(), _q = Q(), _s = V(), _m = new THREE.Matrix4(), _q2 = Q(), _v = V(), _v2 = V();

/**
 * Bereid de handen van een personage voor (uit de bindhouding van het skelet, dus los van de beweging die nu speelt).
 * Alles wat met de HUID te maken heeft, wordt hier op de huid zelf gemeten (stralen op de driehoeken van de hand in de
 * bindhouding), niet geschat: waar de handpalm ligt (de oorsprong ligt óp de huid), hoe dik elk kootje is en waar zijn hart
 * ligt t.o.v. het bot (bolletjes), hoe lang het laatste kootje is, en de kussentjes van de handpalm (palmPunten).
 */
export function maakHanden(mens) {
  // de huid = het stuk (SkinnedMesh) met de meeste punten aan het handbot: een personage bestaat uit meer stukken (haar, kleren,
  // een grof en een fijn lijf), en alleen het fijne lijf heeft de handen
  let skel = null, huid = null, meeste = 0;
  mens.object.traverse((o) => { if (!o.isSkinnedMesh) return; const hi = o.skeleton.bones.findIndex((b) => b.name === "DEF-handR"); if (hi < 0) return;
    const SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight; let n = 0; for (let i = 0; i < SI.count; i++) for (let j = 0; j < 4; j++) if (SI.getComponent(i, j) === hi && SW.getComponent(i, j) > 0.3) n++;
    if (n > meeste) { meeste = n; huid = o; skel = o.skeleton; } });
  if (!huid) throw new Error("maakHanden: geen huid met een handbot (DEF-handR) gevonden");
  const bot = (n) => skel.bones.find((b) => b.name === n);
  const bind = (b) => new THREE.Matrix4().copy(skel.boneInverses[skel.bones.indexOf(b)]).invert();
  const pos = (b) => V().setFromMatrixPosition(bind(b));
  const draai = (b) => Q().setFromRotationMatrix(_m.extractRotation(bind(b)));
  const lokaal = (as, b) => as.clone().applyQuaternion(draai(b).invert()).normalize();   // een richting (bindruimte) in de assen van bot b
  const gP = huid.geometry.attributes.position, SI = huid.geometry.attributes.skinIndex, SW = huid.geometry.attributes.skinWeight, gI = huid.geometry.index;
  // De knokkels uit de HUID, niet uit de botten: de kop van het vingerbot zit niet precies op de zichtbare knokkel.
  // De knokkel = waar de huid van het handbot overgaat in die van het eerste vingerkootje (punten met gewicht op allebei).
  const knokkel = (k, f) => {
    const b1 = bot(`DEF-${BOT[f]}01${k}`), kop = pos(b1), d = pos(bot(`DEF-${BOT[f]}02${k}`)).sub(kop).normalize(), hi = skel.bones.indexOf(bot(`DEF-hand${k}`)), fi = skel.bones.indexOf(b1);
    const l = [], bs = bind(b1).getMaxScaleOnAxis();
    for (let i = 0; i < gP.count; i++) {
      let wh = 0, wf = 0; for (let j = 0; j < 4; j++) { const ix = SI.getComponent(i, j), wt = SW.getComponent(i, j); if (ix === hi) wh += wt; else if (ix === fi) wf += wt; }
      if (wh < 0.2 || wf < 0.2) continue;
      const q = _v.fromBufferAttribute(gP, i).applyMatrix4(huid.bindMatrix).sub(kop), t = q.dot(d);
      if (q.addScaledVector(d, -t).length() < 0.025 * bs) l.push(t);
    }
    if (l.length < 2) return kop;
    l.sort((a, c) => a - c); const t = Math.max(-0.03 * bs, Math.min(0.01 * bs, l[l.length >> 1]));
    return kop.addScaledVector(d, t);
  };
  const hand = (k) => {
    const hb = bot(`DEF-hand${k}`); if (!hb) return null;
    const vb = Object.fromEntries(VINGERS.map((f) => [f, [1, 2, 3].map((i) => bot(`DEF-${BOT[f]}0${i}${k}`))]));
    // de driehoeken van de huid van deze hand (bindhouding): alle punten die aan het handbot of een vingerbot hangen
    const eigen = new Set([hb, ...Object.values(vb).flat()].map((b) => skel.bones.indexOf(b))), bij = new Uint8Array(gP.count), HP = [];
    for (let i = 0; i < gP.count; i++) { let w = 0; for (let j = 0; j < 4; j++) if (eigen.has(SI.getComponent(i, j))) w += SW.getComponent(i, j); if (w > 0.45) { bij[i] = 1; HP[i] = V().fromBufferAttribute(gP, i).applyMatrix4(huid.bindMatrix); } }
    const tri = []; { const n = gI ? gI.count : gP.count, I = (t) => (gI ? gI.getX(t) : t); for (let t = 0; t < n; t += 3) { const a = I(t), b = I(t + 1), c = I(t + 2); if (bij[a] && bij[b] && bij[c]) tri.push([HP[a], HP[b], HP[c]]); } }
    const straal = new THREE.Ray(), _hit = V();
    /** Eerste huid langs een straal (bindruimte); geeft de afstand of null. Van binnenuit telt ook de achterkant. */
    const schiet = (o, d, max) => { straal.origin.copy(o); straal.direction.copy(d).normalize(); let best = null; for (const t of tri) { if (!straal.intersectTriangle(t[0], t[1], t[2], false, _hit)) continue; const a = _hit.distanceTo(o); if (a <= max && (best === null || a < best)) best = a; } return best; };

    const w = pos(hb), kn = ["wijs", "middel", "ring", "pink"].map((f) => knokkel(k, f)), k1 = kn[0], k4 = kn[3], duimTop = pos(vb.duim[2]);
    const mid = kn.reduce((a, p) => a.add(p), V()).multiplyScalar(0.25), y = mid.clone().sub(w).normalize(), naarDuim = k1.clone().sub(k4).normalize();
    const z = V().crossVectors(naarDuim, y); if (z.dot(duimTop.clone().sub(mid)) < 0) z.negate();
    z.addScaledVector(y, -z.dot(y)).normalize(); const x = V().crossVectors(y, z);
    // de bindruimte is geschaald (de armatuur heeft een eigen schaal): maten delen door bs voor meters
    const bs = bind(hb).getMaxScaleOnAxis(), breedte = k1.distanceTo(k4) / bs, hs0 = breedte / REF_BREEDTE, oorsprong = mid.clone().lerp(w, 0.25);
    // langs de hand: de zichtbare knokkelrij (de huid die half aan het handbot en half aan de vingers hangt) ligt bij elk
    // personage KNOKKEL × handbreedte boven de oorsprong (gemeten op Paul)
    { const hi = skel.bones.indexOf(hb), fi = ["wijs", "middel", "ring", "pink"].map((f) => skel.bones.indexOf(vb[f][0])), l = [];
      for (let i = 0; i < gP.count; i++) {
        let wh = 0, wf = 0; for (let j = 0; j < 4; j++) { const ix = SI.getComponent(i, j), wt = SW.getComponent(i, j); if (ix === hi) wh += wt; else if (fi.includes(ix)) wf += wt; }
        if (wh > 0.3 && wf > 0.3) l.push(_v.fromBufferAttribute(gP, i).applyMatrix4(huid.bindMatrix).sub(oorsprong).dot(y));
      }
      if (l.length > 4) { l.sort((a, c) => a - c); oorsprong.addScaledVector(y, l[l.length >> 1] - KNOKKEL * breedte * bs); } }
    // de oorsprong óp de huid van de handpalm: een straal van vóór de handpalm naar het bot (lukt dat niet: de oude schatting)
    { const van = oorsprong.clone().addScaledVector(z, 0.05 * bs), t = schiet(van, z.clone().negate(), 0.07 * bs); if (t !== null) oorsprong.copy(van).addScaledVector(z, -t); else oorsprong.addScaledVector(z, 0.017 * hs0 * bs); }
    const palm = new THREE.Matrix4().makeBasis(x, y, z).setPosition(oorsprong), inHand = bind(hb).invert().multiply(palm);
    const pl = V(), ql = Q(); inHand.decompose(pl, ql, _s);
    const handInv = bind(hb).invert();
    // de kussentjes van de handpalm: een rooster op de huid (p in de assen van het handbot; x, y, z in het palmstelsel, meters)
    const palmPunten = [];
    for (const px of [-0.03, -0.015, 0, 0.015, 0.03]) for (const py of [-0.055, -0.04, -0.025, -0.01, 0.005]) {
      const van = oorsprong.clone().addScaledVector(x, px * hs0 * bs).addScaledVector(y, py * hs0 * bs).addScaledVector(z, 0.05 * bs), t = schiet(van, z.clone().negate(), 0.062 * bs);
      // (niet de duimmuis met het middenhandsbeentje van de duim: die ligt 2–3 cm hoger en hoort bij de duim)
      if (t !== null && (0.05 * bs - t) / bs <= 0.016 * hs0) palmPunten.push({ p: van.addScaledVector(z, -t).applyMatrix4(handInv), x: px * hs0, y: py * hs0, z: (0.05 * bs - t) / bs });
    }
    const vingers = {};
    for (const f of VINGERS) {
      const b = vb[f], P = b.map(pos);
      const d = [P[1].clone().sub(P[0]).normalize(), P[2].clone().sub(P[1]).normalize()]; d.push(V().set(0, 1, 0).applyQuaternion(draai(b[2])).normalize());
      // het laatste kootje: tot waar de huid ophoudt (een straal langs het bot)
      const topT = schiet(P[2], d[2], 0.08 * bs), len = [P[0].distanceTo(P[1]) / bs, P[1].distanceTo(P[2]) / bs, (topT ?? P[1].distanceTo(P[2]) * 0.85) / bs];
      const rust = b.map((bb) => Q().copy(bind(bb.parent).invert().multiply(bind(bb)).decompose(_p, _q, _s) && _q));
      // buigas: draait de vinger naar de handpalm toe (a × b draait a naar b). De duim buigt elke keer naar het grijppunt
      // (vóór de handpalm, waar een steel zou liggen): die as rekent zetVingers uit, na het tegenoverstellen.
      const buig = b.map((bb, j) => lokaal(V().crossVectors(d[j], z).normalize(), bb));
      // bolletjes die de huid volgen: per kootje op drie plekken de doorsnede meten (8 stralen van het bot naar buiten);
      // het hart van de doorsnede (het bot ligt niet in het midden van de vinger) en de straal, in de assen van het bot
      const bol = [];
      for (let j = 0; j < 3; j++) {
        const L = len[j] * bs, e1 = V().crossVectors(d[j], Math.abs(d[j].dot(z)) < 0.9 ? z : x).normalize(), e2 = V().crossVectors(d[j], e1).normalize(), inv = bind(b[j]).invert();
        for (const t of j < 2 ? [0.25, 0.6, 0.95] : [0.3, 0.62, 0.86]) {
          const o = P[j].clone().addScaledVector(d[j], t * L), ds = [], rs = [];
          for (let i = 0; i < 8; i++) { const h = (i / 8) * Math.PI * 2, ri = V().addScaledVector(e1, Math.cos(h)).addScaledVector(e2, Math.sin(h)); ds.push(ri); rs.push(schiet(o, ri, 0.04 * bs)); }
          const geldig = rs.filter((r) => r !== null).sort((a, c) => a - c); if (geldig.length < 4) { bol.push({ j, t, c: o.applyMatrix4(inv), r: DIKTE[f] * hs0, top: j === 2 && t > 0.8 }); continue; }
          // een straal die bij de buurvinger of het vlies uitkomt (veel verder dan de rest) telt als de mediaan
          const med = geldig[geldig.length >> 1], rr = rs.map((r) => (r === null || r > 1.45 * med ? med : r)), c = V(); let r = 0;
          rr.forEach((ri, i) => { c.addScaledVector(ds[i], ri * 2 / 8); r += ri / 8; });
          if (j === 2 && t > 0.8) r = Math.min(r, (1 - t) * L + r * 0.35);   // de top is rond: het laatste bolletje steekt niet voorbij de vingertop
          bol.push({ j, t, c: o.add(c).applyMatrix4(inv), r: r / bs, top: j === 2 && t > 0.8 });
        }
      }
      const v = { b, len, rust, buig, bol };
      if (f === "duim") {
        // tegenoverstellen: de duim uit het vlak van de hand, naar voren voor de handpalm; spreiden: om de normaal, weg van de wijsvinger
        v.tegenAs = lokaal(V().crossVectors(d[0], z).normalize(), b[0]); v.tegenTeken = 1;
        v.spreidAs = lokaal(z, b[0]); v.spreidTeken = Math.sign(V().crossVectors(z, d[0]).dot(naarDuim)) || 1;
      } else {
        const weg = f === "wijs" || f === "middel" ? naarDuim : naarDuim.clone().negate();
        v.spreidAs = lokaal(z, b[0]); v.spreidTeken = Math.sign(V().crossVectors(z, d[0]).dot(weg)) || 1;
      }
      vingers[f] = v;
    }
    const arm = { A: bot(`DEF-upper_arm${k}`), B: bot(`DEF-forearm${k}`) };
    const la = pos(arm.A).distanceTo(pos(arm.B)) / bs, lb = pos(arm.B).distanceTo(w) / bs;
    // De scharnieras van de elleboog en de draai van de onderarm in de bindhouding (zie rolArm). De as staat dwars op boven- en
    // onderarm; is de arm in de bindhouding (bijna) recht, dan volgt hij uit de handpalm (die wijst daar omlaag: geproneerd).
    { const U0 = pos(arm.B).sub(pos(arm.A)).normalize(), A0 = w.clone().sub(pos(arm.B)).normalize(), kr = V().crossVectors(U0, A0);
      const e0 = kr.length() > 0.12 ? kr.normalize() : V().crossVectors(z, A0).normalize();
      arm.asA = lokaal(e0, arm.A); arm.asB = lokaal(e0, arm.B); arm.pro0 = pronatie(k, A0, e0, z); }
    const grijp = V().set(0, 0.012, 0.016).multiplyScalar(hs0).applyQuaternion(ql).add(pl);   // in de assen van het handbot
    // de rusthouding van de pols (het handbot t.o.v. de onderarm): voor de polshoeken in toets.js
    const rustHand = Q().copy(bind(hb.parent).invert().multiply(bind(hb)).decompose(_p, _q, _s) && _q);
    return { k, hb, k1b: vb.wijs[0], k4b: vb.pink[0], pl, ql, grijp, vingers, arm, la, lb, breedte, palmPunten, rustHand };
  };
  return { mens, R: hand("R"), L: hand("L") };
}

/**
 * De draai van de onderarm (rad): 0 = de duim boven (zoals je iemand een hand geeft), + = de handpalm omhoog (supinatie),
 * − = de handpalm omlaag (pronatie). a = de richting van de onderarm, e = de scharnieras van de elleboog (bovenarm × onderarm),
 * n = de normaal van de handpalm (alles in dezelfde ruimte). Een mens haalt ± 85–90° naar beide kanten.
 */
export function pronatie(k, a, e, n) { const om = V().crossVectors(a, e); return Math.atan2(-n.dot(om), k === "R" ? -n.dot(e) : n.dot(e)); }
/** De scharnieras van de elleboog van hand k zoals de arm nu staat (wereld), of null als de arm (bijna) gestrekt is. */
export function elleboogAs(H, k) {
  const h = H[k], S = h.arm.A.getWorldPosition(V()), E = h.arm.B.getWorldPosition(V()), W = h.hb.getWorldPosition(V()), a = W.sub(E).normalize(), e = V().crossVectors(E.sub(S).normalize(), a);
  return e.length() > 0.14 ? { e: e.normalize(), a } : null;
}
const _rq = Q(), _rq2 = Q(), _rq3 = Q();
/**
 * Rol de arm zoals een arm zit, nadat de armsturing (m.arm) elleboog en pols heeft neergezet en vóór de hand gedraaid wordt.
 * De armsturing zwaait de botten alleen naar hun plek; om hun eigen as staan ze dan willekeurig. Hier:
 * 1. de bovenarm om zijn as tot zijn scharnieras dwars op de buiging staat (de elleboog buigt als een scharnier, de biceps
 *    naar de onderarm toe);
 * 2. de onderarm om zijn as: zijn scharnieras gelijk, plus de helft van de draai die de hand vraagt (qH = de stand van het
 *    handbot in de wereld). Het skelet heeft geen draaibotten: de andere helft blijft in de pols. Zo is de pols nooit meer
 *    dan half zo ver gedraaid als de hand (bij duim-boven vrijwel niet).
 * Elleboog en pols blijven op hun plek. Bij een (bijna) gestrekte arm is er geen scharnieras: dan blijft de arm zoals hij is.
 */
export function rolArm(H, k, qH) {
  const h = H[k], A = h.arm.A, B = h.arm.B; A.updateWorldMatrix(true, true);
  const as = elleboogAs(H, k); if (!as) return;
  const om = (bot, richting, van, naar, extra = 0) => {   // draai bot (wereld) om `richting` zodat `van` op `naar` komt (beide dwars op richting gemeten), plus extra rad
    const v = van.clone().addScaledVector(richting, -van.dot(richting)), n = naar.clone().addScaledVector(richting, -naar.dot(richting)); if (v.lengthSq() < 1e-6 || n.lengthSq() < 1e-6) return;
    const hoek = Math.atan2(V().crossVectors(v, n).dot(richting), v.dot(n)) + extra;
    bot.getWorldQuaternion(_rq).premultiply(_rq2.setFromAxisAngle(richting, hoek)); bot.parent.getWorldQuaternion(_rq3).invert(); bot.quaternion.copy(_rq3.multiply(_rq)); bot.updateWorldMatrix(false, true);
  };
  const U = B.getWorldPosition(V()).sub(A.getWorldPosition(V())).normalize(), qB = B.getWorldQuaternion(Q());
  om(A, U, h.arm.asA.clone().applyQuaternion(A.getWorldQuaternion(Q())), as.e);
  // de onderarm bleef aan de bovenarm hangen en draaide mee: terug naar waar hij was, dan zijn eigen rol
  A.getWorldQuaternion(_rq3).invert(); B.quaternion.copy(_rq3.multiply(qB)); B.updateWorldMatrix(false, true);
  om(B, as.a, h.arm.asB.clone().applyQuaternion(B.getWorldQuaternion(Q())), as.e);
  // nu staat de onderarm zoals in de bindhouding t.o.v. de elleboog: de hele draai van de hand zit in de pols. De helft naar de onderarm.
  const wring = () => polsWring(h, B.getWorldQuaternion(Q()).invert().multiply(qH)), w0 = wring(); if (Math.abs(w0) < 0.03) return;
  const qB0 = B.quaternion.clone(); om(B, as.a, as.e, as.e, w0 / 2); if (Math.abs(wring()) > Math.abs(w0)) { B.quaternion.copy(qB0); B.updateWorldMatrix(false, true); om(B, as.a, as.e, as.e, -w0 / 2); }
}
/** De draai (rad) die in de pols zelf zit: het handbot (qLokaal = t.o.v. het onderarmbot) om de as van de hand, t.o.v. de bindhouding. */
export function polsWring(h, qLokaal) {
  const delta = h.rustHand.clone().invert().multiply(qLokaal), y = V().set(0, 1, 0).applyQuaternion(h.ql), r = V().set(delta.x, delta.y, delta.z).dot(y);
  let w = 2 * Math.atan2(r, delta.w); if (w > Math.PI) w -= 2 * Math.PI; if (w < -Math.PI) w += 2 * Math.PI; return w;
}

/** Hoe groot deze hand is t.o.v. de referentiehand (na schaal van het personage). */
export function handSchaal(H, k) { const h = H[k]; return h.k1b.getWorldPosition(_v).distanceTo(h.k4b.getWorldPosition(_v2)) / REF_BREEDTE; }

/** Een vingerafdruk van de hand (maten t.o.v. de handbreedte, in cm): gelijke afdruk = dezelfde greep werkt zonder aanpassen. */
export function handAfdruk(H, k) {
  const h = H[k]; return [h.breedte, ...VINGERS.flatMap((f) => h.vingers[f].len), ...VINGERS.flatMap((f) => h.vingers[f].rust.flatMap((q) => q.toArray()))].map((x) => Math.round(x * 200)).join(",");
}

/** Het handpalmassenstelsel in de wereld (matrixWorld moet bijgewerkt zijn). */
export function palmWereld(H, k, uitP = V(), uitQ = Q()) {
  const h = H[k]; h.hb.matrixWorld.decompose(_p, _q, _s);
  uitP.copy(h.pl).applyMatrix4(h.hb.matrixWorld); uitQ.copy(_q).multiply(h.ql); return { p: uitP, q: uitQ };
}

/** De buiging per kootje (radialen) van een vinger uit zijn instelling ({ krom, g? }). */
export const vingerHoeken = (f, v) => [0, 1, 2].map((j) => (v?.g ? v.g[j] : v?.krom ?? 0) * MAX[f][j]);

const _ra = Q();
/** Zet de vingers van één hand. vingers = { duim: { krom, spreid, tegen, g? }, wijs: { krom, spreid, g? }, ... } (g = per kootje 0..1). */
export function zetVingers(H, k, vingers, alleen = null) {
  const h = H[k]; if (!h || !vingers) return;
  for (const f of alleen ? [alleen] : VINGERS) {
    const v = vingers[f]; if (!v) continue; const c = h.vingers[f];
    for (let j = 0; j < 3; j++) {
      const q = c.b[j].quaternion.copy(c.rust[j]);
      if (j === 0) {
        if (f === "duim") { q.multiply(_ra.setFromAxisAngle(c.tegenAs, c.tegenTeken * (v.tegen ?? 0.6) * DUIM.tegen)); q.multiply(_ra.setFromAxisAngle(c.spreidAs, c.spreidTeken * ((v.spreid ?? DUIM.spreidNul) - DUIM.spreidNul) * DUIM.spreid)); }
        else q.multiply(_ra.setFromAxisAngle(c.spreidAs, c.spreidTeken * (v.spreid ?? 0) * SPREID[f]));
      }
      const a = (v.g ? v.g[j] : v.krom ?? 0) * MAX[f][j];
      if (f === "duim") {   // de duim buigt naar het grijppunt: zo gaat hij na het tegenoverstellen óm de steel heen
        const b = c.b[j]; b.updateWorldMatrix(false, false); b.matrixWorld.decompose(_p, _q, _s);
        const doel = _v.copy(h.grijp).applyMatrix4(h.hb.matrixWorld).sub(_p), d = _v2.set(0, 1, 0).applyQuaternion(_q), as = d.cross(doel);
        if (as.lengthSq() > 1e-12) q.multiply(_ra.setFromAxisAngle(as.normalize().applyQuaternion(_q.invert()), a));
        b.updateWorldMatrix(false, false);
      } else q.multiply(_ra.setFromAxisAngle(c.buig[j], a));
    }
    c.b[0].updateWorldMatrix(false, true);
  }
}

/** Spiegel een greep naar de andere hand (in de assen van het voorwerp, door het vlak met normaal n door de oorsprong). */
export function spiegelGreep(g, n = [1, 0, 0]) {
  const N = new THREE.Vector3().fromArray(n).normalize(), M = (v) => v.addScaledVector(N, -2 * v.dot(N));
  const q = Q().fromArray(g.palm.quat), x = M(V().set(1, 0, 0).applyQuaternion(q)).negate(), y = M(V().set(0, 1, 0).applyQuaternion(q)), z = M(V().set(0, 0, 1).applyQuaternion(q));
  const uit = structuredClone(g); uit.hand = g.hand === "R" ? "L" : "R";
  uit.palm = { pos: M(V().fromArray(g.palm.pos)).toArray(), quat: Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)).toArray() };
  if (g.schuif) uit.schuif = { ...g.schuif, as: M(V().fromArray(g.schuif.as)).toArray() };
  if (g.anker) uit.anker = M(V().fromArray(g.anker)).toArray();
  if (g.knijp) uit.knijp = { ...g.knijp, c: M(V().fromArray(g.knijp.c)).toArray(), A: M(V().fromArray(g.knijp.A)).toArray(), R: M(V().fromArray(g.knijp.R)).toArray() };
  return uit;
}
/** Het spiegelvlak van een voorwerp: uit de data, anders loodrecht op de hoofdas (x, tenzij die de hoofdas is). */
export const spiegelVlak = (vw) => vw?.spiegel ?? (vw?.grepen?.[0]?.schuif && Math.abs(vw.grepen[0].schuif.as[0]) > 0.7 ? [0, 0, 1] : [1, 0, 0]);

/**
 * De grepen voor een handeling, eventueel gespiegeld (linkshandig). Er zijn GEEN instellingen per personage: een greep geldt
 * voor iedereen; een hand van een andere maat doet alleen zijn vingers opnieuw dicht (auto.js pasAan).
 */
export function kiesGrepen(vw, handeling, naam = null, spiegel = false) {
  if (!vw?.grepen?.length) return [];
  const ids = vw.handelingen?.[handeling]?.grepen;
  let l = (ids ? ids.map((id) => vw.grepen.find((g) => g.id === id)).filter(Boolean) : vw.grepen.slice());
  if (spiegel) { const n = spiegelVlak(vw); l = l.map((g) => spiegelGreep(g, n)); }
  return l.sort((a, b) => (b.primair ? 1 : 0) - (a.primair ? 1 : 0));
}

/** Zet een object op een plek/draaiing in de wereld (rekening houdend met zijn ouder). */
function zetInWereld(o, p, q) {
  const s = o.getWorldScale(_s).clone(); _m.compose(p, q, s);
  if (o.parent) { o.parent.updateWorldMatrix(true, false); _m.premultiply(new THREE.Matrix4().copy(o.parent.matrixWorld).invert()); }
  _m.decompose(o.position, o.quaternion, _v); o.updateMatrixWorld(true);
}

const _pT = V(), _qT = Q(), _sh = V(), _pi = Q();
/** Schuif een greep langs zijn schuifas (in de assen van het voorwerp). */
const geschoven = (g, t) => (t ? { ...g, palm: { ...g.palm, pos: g.palm.pos.map((x, i) => x + g.schuif.as[i] * t) }, geschoven: t } : g);
/**
 * Houd een voorwerp vast. Roep aan NA mixer.update (en na m.object.updateMatrixWorld) en na alles wat het lijf nog buigt.
 * Volgorde: 1. het voorwerp (modus "hand": in de eerste hand zoals de beweging hem houdt; modus "wereld": het staat al),
 * 2. per hand de arm (schouder → elleboog → pols) naar de plek waar de handpalm op de greep ligt, 3. het handbot draaien zoals
 * de greep wil, 4. de vingers. De vingers komen altijd ná de pols (de duim rekent zijn buigas uit de stand van de hand).
 * modus "hand": de eerste (primaire) greep zet het voorwerp in de hand; de andere handen gaan er met armsturing heen.
 * modus "wereld": het voorwerp staat al goed (de handeling zette het neer); alle handen gaan er met armsturing heen.
 * opt.spiegel = linkshandig (grepen gespiegeld); opt.buig = { R, L } elleboogrichting; opt.grepen = de grepen zelf (bv. aangepast aan deze hand).
 * Kan een hand er niet bij, dan eerst de greep langs zijn schuifas naar de schouder schuiven; lukt dat niet en zette de handeling
 * het voorwerp neer (modus "wereld"), dan komt het voorwerp dichterbij (opt.trek = false zet dat uit). Nooit nep: lukt het
 * dan nog niet, dan staat het in buiten. Alles wat zo verschoven is staat in het resultaat (en de toets keurt het af:
 * de handeling hoort het voorwerp zo te zetten dat de handen er gewoon bij kunnen).
 * Geeft { grepen, buiten: { R, L }, doel: { R, L }, schuif: { R, L }, verplaatst, gevolgd } (buiten = de arm is te kort; doel = waar de pols heen moest).
 */
export function houd(H, item, vw, handeling, opt = {}) {
  const grepen = opt.grepen ?? kiesGrepen(vw, handeling, opt.naam, opt.spiegel), buiten = {}, doel = {}, schuif = {};
  if (!grepen.length) return { grepen, buiten, doel, schuif };
  const m = H.mens; m.object.updateMatrixWorld(true);
  const rechts = V().set(-1, 0, 0).applyQuaternion(m.object.getWorldQuaternion(_q));
  /** Het voorwerp zo zetten dat greep g in de hand ligt zoals die nu staat. */
  const inHand = (g) => {
    palmWereld(H, g.hand, _pT, _qT);
    const qi = _qT.clone().multiply(_q2.fromArray(g.palm.quat).invert());
    const si = item.getWorldScale(_s).x, pi = _pT.clone().sub(_v.fromArray(g.palm.pos).multiplyScalar(si).applyQuaternion(qi));
    zetInWereld(item, pi, qi);
  };
  /** Waar het handbot (de pols) moet staan zodat de handpalm op greep g ligt; en hoe ver de schouder ervandaan is t.o.v. de armlengte. */
  const doelVan = (g) => {
    const h = H[g.hand]; item.updateMatrixWorld(true); item.matrixWorld.decompose(_p, _pi, _s);
    _pT.fromArray(g.palm.pos).applyMatrix4(item.matrixWorld); _qT.copy(_pi).multiply(_q2.fromArray(g.palm.quat));
    const qH = _qT.clone().multiply(_q2.copy(h.ql).invert()), hs = h.hb.getWorldScale(_sh).x;
    const pH = _pT.clone().sub(_v.copy(h.pl).multiplyScalar(hs).applyQuaternion(qH));
    const sch = h.arm.A.getWorldPosition(V()), bereik = (h.la + h.lb) * hs;
    return { qH, pH, sch, bereik, te: sch.distanceTo(pH) - bereik * 0.999 };
  };
  /** Een hand met armsturing naar greep g op het voorwerp; geeft false als de arm te kort is. */
  const pak = (g) => {
    const h = H[g.hand]; if (!h) return true;
    const d = doelVan(g), kort = d.te > 0;
    buiten[g.hand] = kort; doel[g.hand] = d.pH.clone();
    m.arm(g.hand, d.pH, opt.buig?.[g.hand] ?? V().set(0, -1, 0).addScaledVector(rechts, g.hand === "R" ? 0.6 : -0.6));
    rolArm(H, g.hand, d.qH);
    // de hand zelf draaien zoals de greep wil
    h.hb.parent.updateWorldMatrix(true, false); h.hb.parent.getWorldQuaternion(_q).invert();
    h.hb.quaternion.copy(_q.multiply(d.qH)); h.hb.updateWorldMatrix(false, true);
    return !kort;
  };
  /** Te ver? Dan de greep langs zijn schuifas naar de schouder (binnen min..max). */
  const dichterbij = (g) => {
    if (!g.schuif || !H[g.hand] || doelVan(g).te <= 0) return g;
    let best = g, bt = doelVan(g).te;
    for (let i = 0; i <= 8; i++) { const t = g.schuif.min + (g.schuif.max - g.schuif.min) * (i / 8), x = geschoven(g, t), te = doelVan(x).te; if (te < bt - 1e-4) { bt = te; best = x; } }
    if (best !== g) schuif[g.hand] = best.geschoven;
    return best;
  };
  let [eerste, ...rest] = grepen, verplaatst = 0, gevolgd = false;
  const wereld = (opt.modus ?? "hand") !== "hand";
  if (!wereld) inHand(eerste);
  else {
    eerste = dichterbij(eerste);
    // het voorwerp dichterbij als de handen er (ook na het schuiven) niet bij kunnen; hooguit 25 cm, en alleen als de handeling het neerzette
    if (opt.trek !== false) for (let keer = 0; keer < 3; keer++) {
      const te = [eerste, ...rest.map(dichterbij)].filter((g) => H[g.hand]).map((g) => ({ g, d: doelVan(g) })).filter((x) => x.d.te > 0);
      if (!te.length || verplaatst > 0.25) break;
      const r = V(); for (const x of te) r.add(x.d.sch.clone().sub(x.d.pH).normalize().multiplyScalar(x.d.te + 0.01));
      r.multiplyScalar(1 / te.length); if (r.length() + verplaatst > 0.25) r.setLength(0.25 - verplaatst);
      item.updateMatrixWorld(true); const wp = item.getWorldPosition(V()).add(r), wq = item.getWorldQuaternion(Q()); zetInWereld(item, wp, wq); verplaatst += r.length();
    }
    // modus "wereld": de eerste hand gaat naar het voorwerp; kan hij er niet bij, dan komt het voorwerp naar de hand
    // (anders zweeft de hand ernaast). opt.volg = false zet dat uit.
    if (!pak(eerste) && opt.volg !== false) { inHand(eerste); gevolgd = true; }
  }
  zetVingers(H, eerste.hand, eerste.vingers);
  const gebruikt = [eerste];
  for (let g of rest) { g = dichterbij(g); pak(g); zetVingers(H, g.hand, g.vingers); gebruikt.push(g); }
  item.updateMatrixWorld(true);
  return { grepen: gebruikt, buiten, doel, schuif, verplaatst, gevolgd };
}

const _vp = V();
/**
 * Een vinger als bolletjes op de huid (wereld): [{ p, r, j, f, k, top }] — voor het dichtdoen (auto.js) en de toets (toets.js).
 * De bolletjes zijn in maakHanden op de huid gemeten (drie per kootje; top = het bolletje in de vingertop).
 */
export function vingerPunten(H, k, f, uit = []) {
  const h = H[k], c = h.vingers[f], s = h.hb.getWorldScale(_vp).x;
  for (const b of c.bol) uit.push({ p: b.c.clone().applyMatrix4(c.b[b.j].matrixWorld), r: b.r * s, j: b.j, f, k, top: !!b.top });
  return uit;
}
/** De kussentjes van de handpalm (wereld): [{ p, x, y, z }] (x, y, z = de plek in het palmstelsel, meters bij schaal 1). */
export function palmPunten(H, k, uit = []) {
  const h = H[k]; for (const q of h.palmPunten) uit.push({ p: q.p.clone().applyMatrix4(h.hb.matrixWorld), x: q.x, y: q.y, z: q.z });
  return uit;
}

// ---------- een vis vasthouden (lokaal 2-12; Paul: "vissen vasthouden moet ook een verbetering ondergaan") ----------
// Welke houding bij welke soort en lengte hoort, staat in assets/grepen.json "vissen" (data); de grepen zelf per model in
// "voorwerpen" (gemaakt en getoetst in de greepbank: tools/greepbank/vis-grepen.js). zetVis legt de vis zo voor het lijf als de
// houding zegt; daarna gaan de handen er met houd(…, { modus: "wereld" }) op. De greepbank gebruikt dezelfde zetVis.
/** { pad, handeling } voor een vis van deze soort en lengte (m), of null als de soort er niet in staat. */
export function visGreep(data, soort, lengte) {
  const s = data?.vissen?.soorten?.[soort]; if (!s?.houdingen?.length) return null;
  const h = s.houdingen.find((x) => lengte < (x.tot ?? Infinity)) ?? s.houdingen[s.houdingen.length - 1];
  return { pad: s.model, handeling: h.handeling };
}
const _visBox = new WeakMap(), _buik = new WeakMap();
/** De box van een vis in zijn eigen assen (zonder zijn eigen schaal). */
function visBox(item) {
  const sc = item.getWorldScale(_s).x; let b = _visBox.get(item);
  if (!b) { b = new THREE.Box3(); item.updateMatrixWorld(true); const inv = item.matrixWorld.clone().invert(), x = new THREE.Box3();
    // een model met een skelet: de huid zelf (de box van zijn geometrie staat in de bindhouding, niet waar hij te zien is)
    item.traverse((o) => { if (!o.isMesh) return; if (o.isSkinnedMesh) { o.skeleton?.update(); const P = o.geometry.attributes.position, st = Math.max(1, Math.floor(P.count / 2000)); for (let i = 0; i < P.count; i += st) b.expandByPoint(o.getVertexPosition(i, _v).applyMatrix4(o.matrixWorld).applyMatrix4(inv)); return; }
      o.geometry.boundingBox ?? o.geometry.computeBoundingBox(); b.union(x.copy(o.geometry.boundingBox).applyMatrix4(_m.multiplyMatrices(inv, o.matrixWorld))); });
    b.min.multiplyScalar(sc); b.max.multiplyScalar(sc); b.s = sc; _visBox.set(item, b); }   // eigen assen, zonder de schaal van de vis zelf
  return new THREE.Box3(b.min.clone().multiplyScalar(sc / b.s), b.max.clone().multiplyScalar(sc / b.s));
}
/** Hoe ver de voorkant van het lijf (buik, borst) vóór de oorsprong van de mens zit op hoogte y (wereld), gemeten op zijn huid; per 5 cm bewaard. */
function buikVoor(m, y, o, f, r) {
  let c = _buik.get(m); if (!c) _buik.set(m, (c = {})); const k = Math.round((y - o.y) * 20); if (c[k] !== undefined) return c[k];
  let best = 0.12; m.object.traverse((x) => { if (!x.isSkinnedMesh || !x.visible) return; const P = x.geometry.attributes.position; for (let i = 0; i < P.count; i += 3) { x.getVertexPosition(i, _v).applyMatrix4(x.matrixWorld);
    if (Math.abs(_v.y - y) > 0.12) continue; _v.sub(o); if (Math.abs(_v.dot(r)) > 0.2) continue; best = Math.max(best, _v.dot(f)); } });
  return (c[k] = best);
}
/**
 * Leg een vis (item: het model op zijn lengte, kop langs zijn z) voor mens m zoals handeling vraagt; hz = de houding uit
 * assets/grepen.json vissen.houdingen[handeling]: { soort: "horizontaal" | "hangend", … }. Geeft de grepen die je daarna aan houd geeft.
 *  horizontaal: de vis dwars voor de borst, rechtop, de kop naar de hand van de kop- of bekgreep; de handpalmen hz.onderElleboog × de
 *               bovenarm onder de schouders, de rug van de vis hz.marge (m) vóór de buik (gemeten op de huid van dit personage)
 *  hangend:     aan de bekgreep, de kop omhoog; de handpalm hz.voor (m) vóór en hz.onder onder de schouder van die hand, hz.opzij naar buiten
 */
export function zetVis(m, item, vw, handeling, hz, opt = {}) {
  const grepen = opt.grepen ?? kiesGrepen(vw, handeling, opt.naam, opt.spiegel); if (!grepen.length || !hz) return grepen;
  m.object.updateMatrixWorld(true); const mq = m.object.getWorldQuaternion(Q()), f = V().set(0, 0, 1).applyQuaternion(mq).setY(0).normalize(), r = V().set(-1, 0, 0).applyQuaternion(mq).setY(0).normalize();
  const o = m.object.getWorldPosition(V()), s = item.getWorldScale(_s).x, q = Q(), op = V().set(0, 1, 0), pos = (g) => V().fromArray(g.palm.pos).multiplyScalar(s);
  if (hz.soort === "hangend") {
    const g = grepen[0], zij = g.hand === "R" ? r : r.clone().negate(), sch = m.plek(`DEF-upper_arm${g.hand}`);
    // de kop omhoog: de kant van de bekgreep (zijn anker t.o.v. het midden van de vis)
    const b = visBox(item), kz = Math.sign((g.anker?.[2] ?? g.palm.pos[2]) * s - (b.min.z + b.max.z) / 2) || 1, q0 = Q().setFromUnitVectors(V().set(0, 0, kz), op);
    // om de staande as: de handpalm naar het midden van het lijf, de vingers naar voren (zoals je iets aan je hand laat hangen)
    // (hz.kantel: hoe ver hij schuin mag hangen, naar voren of opzij; liever recht)
    let best = -Infinity; const qp = Q().fromArray(g.palm.quat), kan = hz.kantel ?? 0.5;
    for (const k of [0, kan / 2, kan]) for (const as of [f, zij]) for (let i = 0; i < 24; i++) { const qq = Q().setFromAxisAngle(as, k).multiply(Q().setFromAxisAngle(op, (i / 24) * Math.PI * 2)).multiply(q0), pq = qq.clone().multiply(qp);
      const z = V().set(0, 0, 1).applyQuaternion(pq), y = V().set(0, 1, 0).applyQuaternion(pq), c = -z.dot(zij) + 0.5 * y.dot(f) - 0.3 * Math.abs(y.y) - 0.3 * k; if (c > best) { best = c; q.copy(qq); } }
    const doel = sch.addScaledVector(f, hz.voor ?? 0.3).addScaledVector(zij, hz.opzij ?? 0.1).add(V().set(0, -(hz.onder ?? 0.15), 0));
    zetInWereld(item, doel.sub(pos(g).applyQuaternion(q)), q); return grepen;
  }
  // horizontaal: de lijn van de rechter- naar de linkerhand dwars voor het lijf (naar links)
  // (de greepbank maakt de grepen één voor één: is er nog maar één, dan staat de andere hand gespiegeld over het midden van de vis)
  const b0 = visBox(item), spiegelZ = (g) => { const p = pos(g); p.z = b0.min.z + b0.max.z - p.z; return p; };
  const gR = grepen.find((g) => g.hand === "R"), gL = grepen.find((g) => g.hand === "L"); if (!gR && !gL) return grepen;
  const pR = gR ? pos(gR) : spiegelZ(gL), pL = gL ? pos(gL) : spiegelZ(gR);
  const d = pL.clone().sub(pR), th = Math.atan2(-r.x, -r.z) - Math.atan2(d.x, d.z) + (hz.gier ?? 0);   /* hz.gier < 0: de kop meer naar voren */ q.setFromAxisAngle(op, th);
  const mid = pL.clone().add(pR).multiplyScalar(0.5).applyQuaternion(q), sR = m.plek("DEF-upper_armR"), sL = m.plek("DEF-upper_armL"), sch = sR.clone().add(sL).multiplyScalar(0.5);
  const yP = sch.y - sR.distanceTo(m.plek("DEF-forearmR")) * (hz.onderElleboog ?? 0.92);
  // de achterkant van de vis (langs f), t.o.v. zijn oorsprong
  const b = b0; let ach = Infinity, voorK = -Infinity; for (let i = 0; i < 8; i++) { const p = V().set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyQuaternion(q); ach = Math.min(ach, p.dot(f)); voorK = Math.max(voorK, p.y); }
  let buik = 0; for (let y = yP - mid.y + b.min.y; y < yP - mid.y + voorK; y += 0.05) buik = Math.max(buik, buikVoor(m, y, o, f, r));
  const p = o.clone().addScaledVector(f, buik + (hz.marge ?? 0.02) - ach).addScaledVector(r, sch.clone().sub(o).dot(r) - mid.dot(r)); p.y = yP - mid.y;
  zetInWereld(item, p, q); return grepen;
}
