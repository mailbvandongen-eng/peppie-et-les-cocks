// De toets: meet een greep na in getallen, zodat elk voorwerp te keuren is zonder alleen te kijken.
// Draait in de greepbank (het paneel "Controle") en vanaf de opdrachtregel: node tools/greepbank/test.cjs (zie daar).
//
// Per hand die een greep heeft:
//   vingers  — per vinger: de afstand van de vingertop tot het oppervlak (mm; negatief = erin), per kootje hoe diep de huid in het
//              voorwerp steekt (mm), of de vinger het voorwerp raakt, en de buiging per gewricht (graden)
//   palm     — de kleinste afstand van de huid van de handpalm tot het voorwerp (mm; zweven) en hoe diep de kussentjes erin steken
//   pols     — buigen (+) / strekken (−), naar de duim (+) / naar de pink (−), en de draai van de onderarm: 0 = de duim boven
//              (zoals je iemand een hand geeft), + = de handpalm omhoog (supinatie), − = omlaag (pronatie), gemeten t.o.v. de
//              scharnieras van de elleboog (niet t.o.v. een bot: het skelet heeft geen draaibotten in de onderarm)
//   arm      — elleboogbuiging (graden), hoe ver de arm reikt (1 = helemaal gestrekt), en of de pols zijn doel haalde
// En voor het hele personage (lijf.js): steekt het voorwerp in het lijf, steekt het lijf (hoofd, buik, been) in het voorwerp,
// zit een hand in het lijf. Dat is net zo nep als een vinger door een blikje.
// De grenzen (GRENS) zijn die van een mensenhand en -arm (Kapandji; AAOS-bewegingsuitslagen), met een paar graden speling.
// fouten = dit kan een mens niet of het is nep (door het voorwerp, zwevend, arm te kort); let op = het kan, maar het is krap.
import * as THREE from "three";
import { V } from "../../src/wiskunde.js";
import { VINGERS, MAX, SPREID, vingerPunten, palmPunten, palmWereld, vingerHoeken, pronatie, elleboogAs } from "./grepen.js";
import { afstand } from "./auto.js";
import { lijfMeting, lijfVorm, oppervlak, DEEL } from "./lijf.js";

const Q = () => new THREE.Quaternion(), GR = 180 / Math.PI;
export const GRENS = {
  vingerErin: 3,        // mm: zo diep mag de huid van een vinger in het voorwerp (huid geeft ± 2 mm mee)
  palmErin: 7,          // mm: de kussentjes van de handpalm geven meer mee
  raakt: 3,             // mm: binnen deze afstand telt een vinger als "raakt"
  knijp: 3,             // mm: bij een knijpgreep moeten de TOPPEN van duim en wijsvinger zo dicht op het voorwerp liggen
  zitGat: 20, voet: 15, // mm: zitten: zoveel lucht mag er tussen billen en zitvlak; zo ver mag een voetzool onder of (× 2) boven de grond
  lijf: 5,              // mm: zo diep mag een voorwerp in het lijf (of het lijf in een voorwerp) steken: kleren en huid geven mee
  palmZweeft: 7,        // mm: verder dan dit van het voorwerp = de handpalm zweeft (alleen grepen waar de handpalm aanligt)
  polsBuig: 80, polsStrek: 70, polsDuim: 25, polsPink: 40,   // graden
  polsDraai: [-95, 100],                                     // graden: pronatie ± 85–90°, supinatie ± 90° (AAOS), met een paar graden speling
  polsWring: 60,                                             // graden: zoveel draai mag er zichtbaar in de pols zelf zitten (de rest zit in de onderarm)
  elleboog: 150, bereik: 0.999, gestrekt: 0.985,
  mcp: [-25, 92], pip: [-3, 112], dip: [-8, 82], duimCmc: [-5, 45], duimMcp: [-10, 60], duimIp: [-15, 85], spreid: 22,
  haak: 100,            // graden: bij een haakgreep (hengsel, handgat) wijst het laatste kootje minstens zo ver terug t.o.v. de handpalm (0 = gestrekt)
  haakPalm: 25,         // mm: bij een handgat ligt de handpalm tegen de wand of de strook boven het gat; verder weg = de hand hangt er los boven
  dipLos: 25,           // graden: DIP mag hooguit zoveel verder gebogen zijn dan PIP (anders kan een vinger dat niet)
};
/** Bij welke soorten greep ligt de handpalm tegen het voorwerp, en hoeveel vingers moeten het minstens raken? */
const EIS = {
  "power-cylinder": { palm: true, vingers: 3, duim: true }, "power-sphere": { palm: true, vingers: 3, duim: true },
  pinch: { palm: false, vingers: 1, duim: true }, lateral: { palm: false, vingers: 1, duim: true },
  hook: { palm: false, vingers: 3, duim: false }, handgat: { palm: false, vingers: 2, duim: false },
  "palm-support": { palm: true, vingers: 0, duim: false }, "twee-handen": { palm: true, vingers: 2, duim: false },
};
const mm = (x) => Math.round(x * 10000) / 10;
const gr = (x) => Math.round(x * GR);

/** Hoe diep steekt een bolletje (p, r) in het voorwerp (m; negatief = zo ver ervandaan)? */
export function diepte(vorm, q) { const a = afstand(vorm, q.p); return a.binnen ? q.r + a.d : q.r - a.d; }

/** De polshoeken van hand k (graden): buig (+ buigen, − strekken), zij (+ naar de duim, − naar de pink), draai (de onderarm: 0 = duim
 *  boven, + = supinatie, − = pronatie; null bij een gestrekte arm: dan is er geen scharnieras om het aan te meten), wring = de
 *  draai die in de pols zelf zit (het handbot t.o.v. het onderarmbot, t.o.v. de bindhouding). */
export function polsHoeken(H, k) {
  const h = H[k], delta = h.rustHand.clone().invert().multiply(h.hb.quaternion);   // de draaiing t.o.v. de rust, in de assen van het handbot
  const as = (v) => v.applyQuaternion(h.ql), x = as(V().set(1, 0, 0)), y = as(V().set(0, 1, 0)), z = as(V().set(0, 0, 1));
  // draai (twist) om de as van de hand, de rest is zwaai (buigen + opzij)
  const r = V().set(delta.x, delta.y, delta.z), p = y.clone().multiplyScalar(r.dot(y)), tw = Q().set(p.x, p.y, p.z, delta.w).normalize();
  let draai = 2 * Math.atan2(V().set(tw.x, tw.y, tw.z).dot(y), tw.w); if (draai > Math.PI) draai -= 2 * Math.PI; if (draai < -Math.PI) draai += 2 * Math.PI;
  const y2 = y.clone().applyQuaternion(delta.clone().multiply(tw.clone().invert())), teken = k === "R" ? 1 : -1;
  // supinatie loopt door tot ± 180° (handpalm omhoog): hoeken net voorbij −180° horen daarbij
  const wring = draai * teken * GR, el = elleboogAs(H, k), pn = V().set(0, 0, 1).applyQuaternion(palmWereld(H, k).q);
  return { buig: Math.atan2(y2.dot(z), y2.dot(y)) * GR, zij: Math.asin(Math.max(-1, Math.min(1, y2.dot(x)))) * teken * GR, draai: el ? pronatie(k, el.a, el.e, pn) * GR : null, wring };
}
/** De arm van hand k: elleboogbuiging (graden), bereik (schouder–pols / armlengte), en hoe ver de pols van zijn doel bleef (m). */
export function armStand(H, k, doel = null) {
  const h = H[k], a = h.arm.A.getWorldPosition(V()), b = h.arm.B.getWorldPosition(V()), c = h.hb.getWorldPosition(V()), hs = h.hb.getWorldScale(V()).x;
  return { elleboog: b.clone().sub(a).angleTo(c.clone().sub(b)) * GR, bereik: (doel ?? c).distanceTo(a) / ((h.la + h.lb) * hs), mis: doel ? c.distanceTo(doel) : 0 };
}

/**
 * Meet de grepen na. H = handen, vorm = botsVorm(item), res = wat houd() teruggaf, opt.soort = de soort van het voorwerp.
 * Geeft { handen: { R?: {...}, L?: {...} }, fouten: [tekst], letOp: [tekst], ok }.
 */
export function toets(H, vorm, res, opt = {}) {
  const uit = { handen: {}, fouten: [], letOp: [] }, F = (t) => uit.fouten.push(t), W = (t) => uit.letOp.push(t);
  // opt.zit: een handeling zonder handen (ergens op zitten): dan telt of het personage er echt op zit (zie onderaan)
  // opt.hangt: een handeling zonder handen waarbij het voorwerp aan het lijf hangt (een portofoon aan de riem): dan telt of het
  // tegen het lijf aan ligt en er niet doorheen steekt (zie onderaan)
  if (!res?.grepen?.length && !opt.zit && !opt.hangt) { F("geen greep voor deze handeling"); uit.ok = false; return uit; }
  res = { ...res, grepen: res?.grepen ?? [] };
  H.mens.object.updateMatrixWorld(true);
  for (const g of res.grepen) {
    const k = g.hand, h = H[k]; if (!h) continue; const hn = k === "R" ? "rechts" : "links", soort = g.soort ?? opt.soort ?? "power-cylinder", eis = EIS[soort] ?? EIS["power-cylinder"];
    const hs = h.hb.getWorldScale(V()).x, M = { greep: g.id, soort, vingers: {} };
    let raken = 0; const toppen = {};
    for (const f of VINGERS) {
      const v = g.vingers?.[f] ?? {}, pt = vingerPunten(H, k, f), diep = [0, 0, 0]; let top = Infinity, dicht = Infinity;
      // raken: bij de duim telt alleen kootje 2 en 3 (het eerste "kootje" is het middenhandsbeentje in de duimmuis: dat ligt bij
      // elke greep tegen het voorwerp, ook als de duim zelf er centimeters vanaf staat)
      for (const q of pt) { const d = diepte(vorm, q); diep[q.j] = Math.max(diep[q.j], d); if (f !== "duim" || q.j > 0) dicht = Math.min(dicht, -d); if (q.top) top = -d; }
      toppen[f] = top / hs * 1000;
      const hoek = vingerHoeken(f, v), raakt = dicht < GRENS.raakt / 1000 * hs, los = v.los === true || v.modus === "vast" && v.los !== false && (v.krom ?? 0) < 0.12;
      M.vingers[f] = { top: mm(top / hs), erin: diep.map((d) => Math.max(0, mm(d / hs))), raakt, hoek: hoek.map(gr), los };
      const erin = Math.max(...diep) / hs * 1000;
      if (erin > GRENS.vingerErin) F(`${hn}: ${f} steekt ${erin.toFixed(1)} mm in het voorwerp (kootje ${diep.indexOf(Math.max(...diep)) + 1})`);
      if (f !== "duim") { if (raakt) raken++; }
      else if (eis.duim && !raakt && !los) W(`${hn}: de duim raakt het voorwerp niet (${mm(dicht / hs)} mm ervandaan)`);
      // gewrichten
      const [a0, a1, a2] = hoek.map((x) => x * GR), G = f === "duim" ? [GRENS.duimCmc, GRENS.duimMcp, GRENS.duimIp] : [GRENS.mcp, GRENS.pip, GRENS.dip];
      [a0, a1, a2].forEach((a, j) => { if (a < G[j][0] || a > G[j][1]) F(`${hn}: ${f} gewricht ${j + 1} staat op ${a.toFixed(0)}° (kan ${G[j][0]}…${G[j][1]}°)`); });
      if (f !== "duim") {
        if (a2 > a1 + GRENS.dipLos) W(`${hn}: ${f}: het topje is ${a2.toFixed(0)}° gebogen bij een middelste gewricht van ${a1.toFixed(0)}° (dat kan een vinger niet los van elkaar)`);
        const sp = Math.abs(v.spreid ?? 0) * SPREID[f] * GR; if (sp > GRENS.spreid) F(`${hn}: ${f} is ${sp.toFixed(0)}° gespreid (kan ± ${GRENS.spreid}°)`);
      }
    }
    M.raken = raken;
    // een haakgreep (hengsel, handgat, draaggat): het voorwerp hangt IN de gekromde vingers. Een vinger haakt als hij het voorwerp
    // raakt én zijn laatste kootje terugwijst (gemeten op de botten zelf, niet op de instelling): een gestrekte vinger die langs
    // de greep ligt, of een open hand erboven, houdt niets vast.
    if (soort === "hook" || soort === "handgat") {
      const pq = palmWereld(H, k).q, langs = V().set(0, 1, 0).applyQuaternion(pq); let haken = 0; M.haak = {};
      for (const f of VINGERS.slice(1)) { const pt = vingerPunten(H, k, f).filter((q) => q.j === 2); if (pt.length < 2) continue;
        const krul = pt.at(-1).p.clone().sub(pt[0].p).angleTo(langs) * GR; M.haak[f] = Math.round(krul); if (M.vingers[f].raakt && krul >= GRENS.haak) haken++; }
      M.haken = haken;
      if (haken < eis.vingers) F(`${hn}: maar ${haken} vinger(s) haken om de greep (gekromd tot het laatste kootje ≥ ${GRENS.haak}° terugwijst én tegen het voorwerp; deze greep: minstens ${eis.vingers}): de hand houdt het voorwerp niet vast`);
    }
    // een knijpgreep (pincet): het voorwerp zit tussen de TOP van de duim en de top van de wijsvinger, anders is het een open hand ernaast
    if (soort === "pinch") for (const f of ["duim", "wijs"]) if (toppen[f] > GRENS.knijp) F(`${hn}: knijpgreep, maar de top van de ${f === "duim" ? "duim" : "wijsvinger"} is ${toppen[f].toFixed(1)} mm van het voorwerp (hooguit ${GRENS.knijp} mm)`);
    if (raken < eis.vingers) F(`${hn}: maar ${raken} vinger(s) raken het voorwerp (deze greep: minstens ${eis.vingers})`);
    // de handpalm
    const pp = palmPunten(H, k); let gat = Infinity, erin = 0;
    for (const q of pp) { const a = afstand(vorm, q.p), d = a.binnen ? -a.d : a.d; gat = Math.min(gat, d); erin = Math.max(erin, -d); }
    M.palm = { gat: mm(Math.max(0, gat) / hs), erin: mm(Math.max(0, erin) / hs) };
    if (erin / hs * 1000 > GRENS.palmErin) F(`${hn}: de handpalm steekt ${(erin / hs * 1000).toFixed(1)} mm in het voorwerp`);
    if (eis.palm && gat / hs * 1000 > GRENS.palmZweeft) F(`${hn}: de handpalm zweeft ${(gat / hs * 1000).toFixed(1)} mm van het voorwerp`);
    if (!eis.palm && raken === 0 && gat / hs * 1000 > GRENS.palmZweeft) F(`${hn}: de hand raakt het voorwerp nergens`);
    if (soort === "handgat" && gat / hs * 1000 > GRENS.haakPalm) F(`${hn}: de handpalm is ${(gat / hs * 1000).toFixed(0)} mm van het voorwerp (handgat: hooguit ${GRENS.haakPalm} mm): de hand hangt los boven de greep`);
    // pols en arm
    const p = polsHoeken(H, k); M.pols = { buig: Math.round(p.buig), zij: Math.round(p.zij), draai: p.draai === null ? null : Math.round(p.draai), wring: Math.round(p.wring) };
    if (p.buig > GRENS.polsBuig) F(`${hn}: pols ${p.buig.toFixed(0)}° gebogen (kan ${GRENS.polsBuig}°)`); else if (p.buig > GRENS.polsBuig * 0.8) W(`${hn}: pols ${p.buig.toFixed(0)}° gebogen (krap)`);
    if (-p.buig > GRENS.polsStrek) F(`${hn}: pols ${(-p.buig).toFixed(0)}° gestrekt (kan ${GRENS.polsStrek}°)`); else if (-p.buig > GRENS.polsStrek * 0.8) W(`${hn}: pols ${(-p.buig).toFixed(0)}° gestrekt (krap)`);
    if (p.zij > GRENS.polsDuim) F(`${hn}: pols ${p.zij.toFixed(0)}° naar de duim geknikt (kan ${GRENS.polsDuim}°)`);
    if (-p.zij > GRENS.polsPink) F(`${hn}: pols ${(-p.zij).toFixed(0)}° naar de pink geknikt (kan ${GRENS.polsPink}°)`);
    if (p.draai !== null && (p.draai < GRENS.polsDraai[0] || p.draai > GRENS.polsDraai[1])) F(`${hn}: onderarm ${Math.abs(p.draai).toFixed(0)}° gedraaid, handpalm ${p.draai > 0 ? "omhoog" : "omlaag"} (kan ${-GRENS.polsDraai[0]}° omlaag … ${GRENS.polsDraai[1]}° omhoog vanuit duim-boven)`);
    if (Math.abs(p.wring) > GRENS.polsWring) W(`${hn}: de pols zelf is ${Math.abs(p.wring).toFixed(0)}° gewrongen (het skelet heeft geen draaibotten in de onderarm)`);
    const a = armStand(H, k, res.doel?.[k] ?? null); M.arm = { elleboog: Math.round(a.elleboog), bereik: Math.round(a.bereik * 1000) / 1000 };
    if (res.buiten?.[k] || a.bereik > GRENS.bereik) F(`${hn}: de arm is te kort (${(a.bereik * 100).toFixed(0)} % van zijn lengte nodig)`);
    else if (a.bereik > GRENS.gestrekt) W(`${hn}: de arm is helemaal gestrekt (${(a.bereik * 100).toFixed(1)} %)`);
    if (a.elleboog > GRENS.elleboog) F(`${hn}: elleboog ${a.elleboog.toFixed(0)}° gebogen (kan ${GRENS.elleboog}°)`);
    if (res.schuif?.[k]) W(`${hn}: hand ${Math.round(res.schuif[k] * 100)} cm langs de greep geschoven om erbij te kunnen`);
    uit.handen[k] = M;
  }
  if (res.verplaatst > 0.005) F(`het voorwerp is ${Math.round(res.verplaatst * 100)} cm naar de handen toe geschoven (de handeling zet het te ver weg)`);
  if (res.gevolgd) F("de eerste hand kon er niet bij: het voorwerp is naar de hand gesprongen");
  // het lijf: het voorwerp door het lijf, het lijf door het voorwerp, een hand in het lijf (opt.lijf: false = overslaan, een eerdere meting = hergebruiken)
  if (opt.lijf !== false) {
    const grijpt = res.grepen.map((g) => g.hand).filter((k) => H[k]), meet = opt.zit && !grijpt.length ? ["R", "L"].filter((k) => H[k]) : grijpt;   // zitten zonder greep: beide handen mogen niet in het lijf (de dijen) zitten
    const L = (uit.lijf = typeof opt.lijf === "object" && opt.lijf ? opt.lijf : lijfMeting(H.mens, vorm, afstand, grijpt, meet.map((k) => ({ k, punten: [...VINGERS.flatMap((f) => vingerPunten(H, k, f).map((q) => q.p)), ...palmPunten(H, k).map((q) => q.p)] })), !!opt.zit));
    if (L.item.diep * 1000 > GRENS.lijf) F(`het voorwerp steekt ${(L.item.diep * 1000).toFixed(0)} mm in ${DEEL(L.item.bot)}`);
    if (L.lijf.diep * 1000 > GRENS.lijf) F(`${DEEL(L.lijf.bot)} steekt ${(L.lijf.diep * 1000).toFixed(0)} mm in het voorwerp`);
    for (const [k, h] of Object.entries(L.hand)) if (h.diep * 1000 > GRENS.lijf) F(`${k === "R" ? "rechts" : "links"}: de hand zit ${(h.diep * 1000).toFixed(0)} mm in ${DEEL(h.bot)}`);
    // zitten: de billen op het voorwerp (hooguit 2 cm lucht, regel R13) en de voeten op de grond (y = 0 in de greepbank)
    if (opt.zit && L.zit) {
      uit.zit = { gat: mm(L.zit.gat), voet: mm(L.zit.voet) };
      if (L.zit.gat * 1000 > GRENS.zitGat) F(`het personage zweeft ${(L.zit.gat * 1000).toFixed(0)} mm boven het voorwerp (zit er niet op)`);
      if (L.zit.voet * 1000 < -GRENS.voet) F(`de voeten steken ${(-L.zit.voet * 1000).toFixed(0)} mm in de grond`); else if (L.zit.voet * 1000 > 2 * GRENS.voet) F(`de voeten zweven ${(L.zit.voet * 1000).toFixed(0)} mm boven de grond`);
    }
    // hangen (opt.hangt): het voorwerp hangt zonder hand aan het lijf (met een clip aan de broekband): het ligt tegen het lijf aan
    // (hooguit GRENS.palmZweeft mm lucht tussen het voorwerp en de huid of de kleren), anders zweeft het (regel R4)
    if (opt.hangt) {
      L.hangt ??= (() => { const Lv = lijfVorm(H.mens, {}); let gat = Infinity; for (const p of oppervlak(vorm)) { if (Lv.binnen(p)) return { gat: 0 }; gat = Math.min(gat, Lv.afstand(p).d); } return { gat }; })();
      uit.hangt = { gat: mm(L.hangt.gat) };
      if (L.hangt.gat * 1000 > GRENS.palmZweeft) F(`het voorwerp zweeft ${(L.hangt.gat * 1000).toFixed(0)} mm van het lijf (het hangt nergens aan)`);
    }
  }
  uit.ok = !uit.fouten.length; return uit;
}

/** Eén regel per hand, voor de opdrachtregel en het paneel. */
export function alsRegel(M) {
  const v = VINGERS.map((f) => { const x = M.vingers[f]; return `${f[0]}${x.raakt ? "●" : "○"}${Math.max(...x.erin) > 0.4 ? "-" + Math.max(...x.erin).toFixed(1) : ""}`; }).join(" ");
  return `${M.greep} [${v}] palm ${M.palm.erin > 0.4 ? "-" + M.palm.erin.toFixed(1) : "+" + M.palm.gat.toFixed(1)} mm · pols ${M.pols.buig}/${M.pols.zij}/${M.pols.draai ?? "–"}° · elleboog ${M.arm.elleboog}° · bereik ${(M.arm.bereik * 100).toFixed(0)} %`;
}
