// De recepten voor de grepen van de eerste voorwerpen (voerschep, Fristi-blikje, hengel met molen, meervalhengel).
// Een recept zegt alleen WAAR en HOE de hand ligt (om welke as, van welke kant, hoe schuin); de handpalm komt daarna precies op het
// oppervlak (legPalm + ontlast) en de vingers en de duim gaan dicht tot ze het voorwerp raken (sluitVingers), op de
// referentiehand (Paul). Draaien: node tools/greepbank/test.cjs --maak kern   (schrijft assets/grepen.json en toetst daarna).
// Nieuwe voorwerpen met een eigen greep: een recept erbij in RECEPTEN; de rest gaat met "Automatisch" in de greepbank.
import * as THREE from "three";
import { legPalm, ontlast, sluitVingers, zetInHand, tijdelijk, botsVorm, rond, diep, palmStand, knijpStand, knijpPalm, afstand } from "./auto.js";
import { VINGERS, vingerPunten, handSchaal, zetVingers, palmWereld } from "./grepen.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/**
 * Een handpalm om een as (een steel, een blik, een hengel), in de assen van het voorwerp.
 * c = punt op de as, wijs = de kant van de as waar de wijsvinger zit, uit = van de as naar de handpalm, r = straal ter plekke,
 * schuin = hoe schuin de as door de hand loopt (rad; 0 = dwars op de vingers, > 0 = van de pinkmuis naar de basis van de
 * wijsvinger, zoals een hamer of een hengel in de hand ligt), dy = hoe ver het voorwerp naar de vingers toe ligt (m).
 */
export function omAs(hand, { c, wijs, uit, r, schuin = 0, dy = 0 }) {
  const w = V(...wijs).normalize(), n = V(...uit); n.addScaledVector(w, -n.dot(w)).normalize();
  const z = n.clone().negate(), R = hand === "R", b = V().crossVectors(z, R ? w : w.clone().negate()), co = Math.cos(schuin), si = Math.sin(schuin);
  const x = R ? w.clone().multiplyScalar(co).addScaledVector(b, -si) : w.clone().multiplyScalar(-co).addScaledVector(b, si), y = w.clone().multiplyScalar(si).addScaledVector(b, co);
  const pos = V(...c).addScaledVector(n, r + 0.0005).addScaledVector(y, -dy);
  return { pos: pos.toArray().map(rond), quat: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)).toArray().map(rond) };
}
/**
 * De vingers om de reelhouder van een hengel (1-12; Paul: "hij heeft de hengel niet goed beet", de vingers lagen gestrekt over de hengel).
 * sluitVingers sluit elke vinger tot hij iets raakt; onder de reelhouder hangt de molen (voet, steel, huis), dus een vinger die tegen de
 * steel of het huis stuit, bleef gestrekt 5 cm onder de hengel hangen. Hier per vinger (wijs → pink) het rooster van buigingen
 * (eerste kootje, middelste kootje; het topje buigt mee als het middelste) en spreidingen: de stand waarin hij nergens in het voorwerp
 * steekt (≤ 0,8 mm), niet door een vinger die al ligt, en zijn kootjes het dichtst tegen de hengel, de molenvoet of de steel liggen
 * (niet tegen het huis of de spoel: daar hoort hij niet omheen). Daarna de duim: bovenop of opzij langs de hengel, niet eronderdoor.
 * Geeft de vingers (allemaal modus "vast": sluitVingers laat ze zo).
 */
export function vingersOmHengel(H, item, greep, { stap = 0.05, spreid = [-0.6, -0.3, 0, 0.3, 0.6, 0.9, 1.2] } = {}) {
  const vorm = botsVorm(item), inMolen = (v, namen) => { for (let x = v.o; x && x !== item; x = x.parent) if (namen.includes(x.name)) return true; return false; };
  const klem = vorm.filter((v) => !inMolen(v, ["molen"]) || inMolen(v, ["voet", "steel"])), gat = (q) => { const a = afstand(klem, q.p); return a.binnen ? 0 : Math.max(0, a.d - q.r); };
  return tijdelijk(H, item, () => {
    zetInHand(H, item, greep); const k = greep.hand, inv = item.matrixWorld.clone().invert(), vg = {}, liggen = [];
    vg.duim = { tegen: 0, spreid: 0.3, g: [0, 0, 0], krom: 0, modus: "vast" }; zetVingers(H, k, vg, "duim");
    const prijs = (f, metGat) => { let pen = 0, g = 0, bots = 0; for (const q of vingerPunten(H, k, f)) { pen += Math.max(0, diep(vorm, q) - 0.0008); if (metGat) g += (q.j >= 1 ? 1 : 0.3) * gat(q); for (const o of liggen) bots += Math.max(0, q.r + o.r - 0.001 - q.p.distanceTo(o.p)); } return { pen, g, bots }; };
    for (const f of ["wijs", "middel", "ring", "pink"]) {
      let best = null;
      for (const sp of spreid) for (let a = 0; a <= 1.0001; a += stap) for (let b = 0; b <= 1.0001; b += stap) {
        vg[f] = { g: [a, b, Math.min(1, b)], spreid: sp, modus: "vast" }; zetVingers(H, k, vg, f);
        const p = prijs(f, true), c = p.g + 1000 * (p.pen + p.bots) + 0.002 * Math.abs(sp - 0.3);
        if (!best || c < best.c) best = { c, a, b, sp };
      }
      vg[f] = { g: [best.a, best.b, Math.min(1, best.b)].map(rond), spreid: rond(best.sp), krom: rond((best.a + 2 * Math.min(1, best.b)) / 3), modus: "vast" }; zetVingers(H, k, vg, f); liggen.push(...vingerPunten(H, k, f));
    }
    let bd = null;
    for (let te = 0; te <= 1.0001; te += 0.1) for (let s = -0.2; s <= 1.0001; s += 0.15) for (let kr = 0; kr <= 0.8001; kr += 0.1) {
      vg.duim = { tegen: te, spreid: s, g: [kr, kr, kr], krom: kr, modus: "vast" }; zetVingers(H, k, vg, "duim");
      const P = vingerPunten(H, k, "duim"); let pen = 0, g = 0, bots = 0; for (const q of P) { pen += Math.max(0, diep(vorm, q) - 0.0008); if (q.j >= 1) g += gat(q); for (const o of liggen) bots += Math.max(0, q.r + o.r - 0.001 - q.p.distanceTo(o.p)); }
      const tip = P.at(-1).p.clone().applyMatrix4(inv), c = g + 1000 * (pen + bots) + 2 * Math.max(0, 0.005 - tip.y);
      if (!bd || c < bd.c) bd = { c, te, s, kr };
    }
    vg.duim = { tegen: rond(bd.te), spreid: rond(bd.s), g: [bd.kr, bd.kr, bd.kr].map(rond), krom: rond(bd.kr), modus: "vast" };
    return vg;
  });
}
export const vrij = (duim = {}, rest = {}) => Object.fromEntries(VINGERS.map((f) => [f, f === "duim" ? { krom: 0.5, spreid: 0.3, tegen: 0.8, modus: "vrij", ...duim } : { krom: 0.6, spreid: 0, modus: "vrij", ...(rest[f] ?? {}) }]));

/** Leg één greep op het voorwerp (referentiehand): handpalm op het oppervlak, vingers en duim dicht. Geeft de greep en zijn cijfer. */
export function maakGreep(H, item, g, vorm = botsVorm(item), keur = null, extra = null) {
  let n = { ...g, vingers: structuredClone(g.vingers ?? vrij()) };
  if (g.soort !== "pinch" && g.legPalm !== false) n = ontlast(H, item, legPalm(item, n, g.soort), vorm, g.soort);
  delete n.legPalm;
  return tijdelijk(H, item, () => {
    zetInHand(H, item, n); n.vingers = sluitVingers(H, n, vorm, g.soort);
    // het cijfer: hoeveel vingers raken, hoe ver ze dicht zijn, wat erin steekt, of de handpalm aanligt
    const hs = handSchaal(H, n.hand); let raken = 0, erin = 0, dicht = 0;
    const top = {};
    for (const f of VINGERS) { let r = false; for (const q of vingerPunten(H, n.hand, f)) { const d = diep(vorm, q); if (d > 0.0025 * hs) erin++; if (d > -0.003 * hs) r = true; if (q.top) top[f] = -d / hs; } if (r) raken++; if (f !== "duim") dicht += n.vingers[f].krom ?? 0; }
    const p = palmStand(H, n.hand, vorm), knijp = g.soort === "pinch";
    // een knijpgreep: de TOPPEN van duim en wijsvinger moeten op het voorwerp liggen (elke mm ervandaan kost), de handpalm niet;
    // anders: de handpalm ligt aan
    // (bij een knijpgreep tellen andere vingers of een handpalm die ergens tegenaan liggen niet mee: die horen juist vrij te zijn)
    const cijfer = (knijp ? 0 : raken * 2 + dicht) - erin * 6 + (knijp ? 8 - 2000 * (Math.max(0, top.duim - 0.001) + Math.max(0, top.wijs - 0.001)) - Math.max(0, 0.02 * hs - p.gat) * 300 : -p.gat / hs * 150 - Math.max(0, p.erin / hs - 0.004) * 400) + (keur ? keur({ H, item, hand: n.hand, greep: n, extra }) : 0);
    return { greep: n, cijfer, raken, erin };
  });
}
// (knijpStand en knijpPalm staan in auto.js: pasAan rekent er de knijpgreep van een andere hand mee uit)
export { knijpStand, knijpPalm };
export const lijst = (...l) => l.reduce((a, b) => a.flatMap((x) => b.map((y) => [...x, y])), [[]]);   // alle combinaties

/**
 * De recepten. Per voorwerp: { soort, regel, spiegel, handelingen, grepen: [{ id, stand, varianten(ctx) }] }.
 * varianten(ctx) geeft de standen van de hand die geprobeerd worden (ctx = { H, item, extra, klaar: { id: greep } });
 * stand = [[handeling, tijdstip], …]: de houdingen waarin de pols en de arm van die greep goed moeten zijn.
 * maakKern kiest de variant die het voorwerp het best omvat (vingers raken, niets erin, handpalm ligt aan) én waarbij de
 * pols in die houdingen het minst geknikt is: zo komt de hand vanzelf van de kant waar de onderarm vandaan komt.
 */
export const RECEPTEN = {
  // Voerschep: de steel als een hamer in de vuist, de bak aan de kant van de duim en wijsvinger, de open kant naar de pols
  // (hangt de arm, dan wijst de bak naar voren met de open kant omhoog: de pellets blijven erin).
  "spullen/voerschep.glb": { soort: "power-cylinder", spiegel: [0, 0, 1], regel: "recept: de steel (2,7 cm dik) als een hamer in de vuist, de bak aan de duimkant, de open kant naar de pols",
    handelingen: { vasthouden: ["greep"], voeren: ["greep"] },
    grepen: [{ id: "greep", varianten: () => lijst([0.125, 0.132, 0.14], [0.15, 0.3]).map(([x, schuin]) => ({ hand: "R", primair: true, soort: "power-cylinder",
      palm: omAs("R", { c: [x, 0.0145, 0], wijs: [-1, 0, 0], uit: [0, 0, -1], r: 0.0135, schuin, dy: 0.004 }), schuif: { as: [1, 0, 0], min: -0.03, max: 0.03 }, vingers: vrij() })) }] },
  // Fristi-blikje (5,7 × 13,5 cm): cilindergreep om het midden, de wijsvinger boven, de duim eromheen
  "drank/fristi.glb": { soort: "power-cylinder", spiegel: [1, 0, 0], regel: "recept: blikje van 5,7 cm, cilindergreep om het midden",
    handelingen: { vasthouden: ["greep"], drinken: ["greep"], proosten: ["greep"], neerzetten: ["greep"] },
    grepen: [{ id: "greep", varianten: () => [0.062, 0.068, 0.074].map((y) => ({ hand: "R", primair: true, soort: "power-cylinder",
      palm: omAs("R", { c: [0, y, 0], wijs: [0, 1, 0], uit: [-1, 0, 0], r: 0.0285, schuin: 0, dy: 0.006 }), schuif: { as: [0, 1, 0], min: -0.02, max: 0.02 }, vingers: vrij() })) }] },
  // Portofoon Alecto FR300OE (lijf 57 x 38 mm in de taille), drie grepen met de rechterhand (aan de riem hangt hij zonder hand):
  //   greep : vasthouden. Als een blikje, het display naar je toe: de handpalm tegen de rechterzijkant (+x, onder de poortklep),
  //           de vingers om de rug naar de linkerzijkant, de duim op de voorkant naast het display
  //   boven : dezelfde greep hoger om het lijf (over de poortklep): de hand blijft boven de rand van het laadstation
  //   rug   : praten. De handpalm tegen de rug (over de riemclip), de vingers om de linkerzijkant (-x) waar de spreektoets zit
  //           (de wijsvinger erop), de duim om de rechterzijkant; gekozen op de polsbelasting bij de mond en in rust
  "spullen/alecto-fr300oe.glb": { soort: "power-cylinder", spiegel: [1, 0, 0], regel: "recept: portofoon in één hand; vasthouden als een blikje met het display naar je toe, praten met de handpalm tegen de rug en de vingers op de spreektoets",
    handelingen: { vasthouden: ["greep"], praten: ["rug"], "in de lader": ["boven"] },
    grepen: [
      { id: "greep", varianten: () => [0.05, 0.057, 0.064].map((y) => ({ hand: "R", primair: true, soort: "power-cylinder",
        palm: omAs("R", { c: [0, y, 0], wijs: [0, 1, 0], uit: [1, 0, 0], r: 0.029, schuin: 0, dy: 0.004 }), schuif: { as: [0, 1, 0], min: -0.015, max: 0.015 }, vingers: vrij() })) },
      { id: "boven", varianten: () => [0.084, 0.09].map((y) => ({ hand: "R", primair: true, soort: "power-cylinder",
        palm: omAs("R", { c: [0, y, 0], wijs: [0, 1, 0], uit: [1, 0, 0], r: 0.0305, schuin: 0, dy: 0.004 }), vingers: vrij() })) },
      { id: "rug", stand: [["praten", 1.6], ["praten", 0]],
        varianten: () => lijst([0.064, 0.072], [0.5, 0.7], [0, 0.01]).map(([y, schuin, dy]) => ({ hand: "R", primair: true, soort: "power-cylinder", groep: y + "/" + schuin + "/" + dy,
          palm: omAs("R", { c: [0, y, 0], wijs: [0, 1, 0], uit: [0, 0, -1], r: 0.0255, schuin, dy }), vingers: vrij() })) },
    ] },
  // Hengel met vaste-spoelmolen onder de hengel: de hengelhand om de reelhouder (4 cm dik), het voetje (de steel) van de
  // molen tussen middel- en ringvinger, de duim bovenop. molen-worp: dezelfde hand, de wijsvinger los van de hengel naar de lijn.
  // slinger: de andere hand met de vingertoppen om de knop. kolf: de andere hand lager om de kolf (inwerpen met twee handen).
  "hengels/hengel.glb": { soort: "power-cylinder", spiegel: [1, 0, 0], regel: "recept: hengelhand om de reelhouder, het voetje van de molen tussen middel- en ringvinger",
    handelingen: { vasthouden: ["molen"], lopen: ["molen"], rennen: ["molen"], sprinten: ["molen"], zitten: ["molen"], wachten: ["molen", "slinger"], drillen: ["molen", "slinger"], inwerpen: ["molen-worp", "kolf"] },
    grepen: [
      { id: "molen", stand: [["vasthouden", 0], ["wachten", 0], ["drillen", 1.12], ["drillen", 3.37], ["inwerpen", 0], ["inwerpen", 0.8], ["inwerpen", 1.15], ["inwerpen", 1.6]], als: ["molen-worp"],
        // de eis van deze greep: de steel van de molen (gemeten op het model: extra.molen.steel, recht onder de hengel) tussen middel- en ringvinger
        // én (1-12, Paul: "de vingers gestrekt over de hengel") de vingers sluiten OM de reelhouder: het middelste kootje van elke vinger ligt
        // tegen de hengel of de steel (hooguit 6 mm lucht), en de duim ligt bovenop/opzij langs de hengel, niet eronderdoor
        keur: ({ H, item, hand, greep, extra }) => { const st = extra.molen.steel, midden = (st.min.z + st.max.z) / 2, onder = extra.molen.voet.max.y - 0.002; if ((greep.vingers.middel.krom ?? 0) < 0.45 || (greep.vingers.ring.krom ?? 0) < 0.45) return -14; /* de vingers moeten onder de hengel door */
          // waar een vinger onder de hengel langs de steel gaat (het hart van zijn huid, in de assen van de hengel): de middelvinger
          // helemaal vóór het midden van de steel, de ringvinger erachter. Dat ze er niet doorheen gaan, bewaakt het dichtdoen zelf.
          const inv = item.matrixWorld.clone().invert(), z = (f, kant) => { let b = kant > 0 ? -Infinity : Infinity; for (const q of vingerPunten(H, hand, f)) { const p = q.p.clone().applyMatrix4(inv); if (p.y > onder || Math.abs(p.x) > st.max.x + q.r) continue; b = kant > 0 ? Math.max(b, p.z) : Math.min(b, p.z); } return b; };
          const zm = z("middel", -1), zr = z("ring", 1); if (!isFinite(zm) || !isFinite(zr)) return -14; const mis = Math.max(0, midden + 0.003 - zm) + Math.max(0, zr - (midden - 0.003));
          // om de hengel: het middelste kootje (j = 1) van elke vinger, afstand van zijn huid tot de as van de hengel (straal ± 2 cm)
          let los = 0; for (const f of ["wijs", "middel", "ring", "pink"]) { const l = vingerPunten(H, hand, f).filter((q) => q.j === 1); let d = 0; for (const q of l) { const p = q.p.clone().applyMatrix4(inv); d += Math.hypot(p.x, p.y) - q.r; } los += Math.max(0, d / l.length - 0.026); }
          const dt = vingerPunten(H, hand, "duim").at(-1).p.clone().applyMatrix4(inv), duim = Math.max(0, -0.004 - dt.y);
          return (mis > 0 ? -8 - mis * 1000 : 0) - los * 600 - duim * 400; },
        // (1-12) de vingers uit vingersOmHengel (om de reelhouder, de steel tussen middel- en ringvinger), de handpalm precies zoals omAs hem legt
        varianten: ({ H, item, extra }) => lijst([0.2, 0.4], [0, 0.15], [-0.012, -0.006, 0]).map(([rol, schuin, d]) => { const g = { hand: "R", primair: true, soort: "power-cylinder", legPalm: false, groep: rol + "/" + schuin,
          palm: omAs("R", { c: [0, 0, (extra.molen.steel.min.z + extra.molen.steel.max.z) / 2 + d], wijs: [0, 0, 1], uit: [-Math.cos(rol), Math.sin(rol), 0], r: 0.02, schuin, dy: 0.004 }) };
          return { ...g, vingers: vingersOmHengel(H, item, g) }; }) },
      // inwerpen: dezelfde handpalm; de wijsvinger laat de hengel los en haakt de lijn vóór de steel (half gestrekt naar de spoel)
      { id: "molen-worp", varianten: ({ klaar }) => { const m = structuredClone(klaar.molen), w = m.vingers.wijs, g = w.g ?? [w.krom, w.krom, w.krom];
          return [{ ...m, primair: true, legPalm: false, vingers: { ...m.vingers, wijs: { krom: rond((g[0] * 0.8 + g[1] * 0.7 + 0.08) / 3), g: [rond(g[0] * 0.8), rond(g[1] * 0.7), 0.08], spreid: 0 /* niet gespreid (30-11): gespreid naar de duim hield hij bij Bobs dikkere hand de middelvinger van de hengel */, modus: "vast", los: true } } }]; } },
      // slinger: de knop (gemeten: extra.molen.knop; een staafje van ± 1,7 cm dik en 3,7 cm lang, langs de hengel) tussen de top van
      // de duim en de top van de wijsvinger (pincet), de andere vingers meegekromd. Het staafje is rond: de duim kan er aan elke
      // kant tegenaan (rondom, per 30°), de vingers op een rij langs het staafje; de stand waarin niets tegen de slinger of de
      // molen botst én de pols het minst geknikt is, wint.
      { id: "slinger", stand: [["wachten", 0], ["drillen", 1.12], ["drillen", 3.37]],
        varianten: ({ H, item, extra }) => { const m = extra.molen, K = knijpStand(H, item, "L", (m.knopMaat.x + m.knopMaat.y) / 2);
          return lijst([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], [1, -1], [-0.3, 0.3]).map(([i, sr, kantel]) => { const A = [Math.cos(i * Math.PI / 6), Math.sin(i * Math.PI / 6), 0];
            return { hand: "L", primair: false, soort: "pinch", anker: m.knop.toArray().map(rond), knijp: { c: m.knop.toArray().map(rond), A, R: V(0, 0, sr).applyAxisAngle(V(...A), kantel).toArray().map(rond), dikte: rond((m.knopMaat.x + m.knopMaat.y) / 2) }, palm: knijpPalm(K, m.knop.toArray(), A, V(0, 0, sr).applyAxisAngle(V(...A), kantel).toArray()), vingers: structuredClone(K.vingers) }; }); } },
      { id: "kolf", stand: [["inwerpen", 0], ["inwerpen", 0.5], ["inwerpen", 0.8], ["inwerpen", 1.0], ["inwerpen", 1.15], ["inwerpen", 1.6]],
        varianten: () => lijst([-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4, 3.14], [0.2, 0.4]).map(([rol, schuin]) => ({ hand: "L", primair: false, soort: "power-cylinder",
          palm: omAs("L", { c: [0, 0, 0.46], wijs: [0, 0, 1], uit: [Math.cos(rol), Math.sin(rol), 0], r: 0.0172, schuin, dy: 0.004 }), schuif: { as: [0, 0, 1], min: -0.1, max: 0.08 }, vingers: vrij() })) },
    ] },
  // Meervalhengel (de reel bovenop): de reelhand om het handvat vlak achter de reel, de andere hand om de voorgreep.
  "proc/meervalhengel": { soort: "power-cylinder", spiegel: [1, 0, 0], regel: "recept: reelhand om het handvat vlak achter de reel, de andere hand om de voorgreep",
    handelingen: { vasthouden: ["reel", "voorgreep"], inwerpen: ["reel", "voorgreep"] },
    grepen: [
      { id: "reel", stand: [["vasthouden", 0], ["inwerpen", 0.45], ["inwerpen", 0.9]],
        varianten: () => lijst([-0.9, -0.5, -0.1, 0.3, 0.7, 1.1], [0.2, 0.4], [0.248, 0.258]).map(([rol, schuin, z]) => ({ hand: "R", primair: true, soort: "power-cylinder",
          palm: omAs("R", { c: [0, 0, z], wijs: [0, 0, 1], uit: [-Math.cos(rol), Math.sin(rol), 0], r: 0.0165, schuin, dy: 0.004 }), schuif: { as: [0, 0, 1], min: -0.06, max: 0.01 }, vingers: vrij() })) },
      { id: "voorgreep", stand: [["vasthouden", 0], ["inwerpen", 0.45], ["inwerpen", 0.9]],
        varianten: () => lijst([-1.5, -1.1, -0.7, -0.3, 0.1], [0.2, 0.4]).map(([rol, schuin]) => ({ hand: "L", primair: false, soort: "power-cylinder",
          palm: omAs("L", { c: [0, 0, 0.535], wijs: [0, 0, 1], uit: [Math.cos(rol), Math.sin(rol), 0], r: 0.015, schuin, dy: 0.004 }), schuif: { as: [0, 0, 1], min: -0.065, max: 0.03 }, vingers: vrij() })) },
    ] },
};

/** Hoe zwaar staat de pols (0 = ontspannen)? Uit de toets van één hand: knikken opzij telt zwaarder dan buigen. */
const polsLast = (M) => (M ? Math.max(0, Math.abs(M.pols.zij + 5) - 12) / 20 + Math.max(0, Math.abs(M.pols.buig + 12) - 22) / 35 + Math.max(0, Math.abs(M.pols.draai ?? 0) - 45) / 40 + Math.max(0, M.arm.bereik - 0.95) * 20 : 5);

/** Maak de grepen van alle (of de genoemde) recepten op de referentiehand; gb = window.greepbank. Geeft { pad: voorwerp }. */
export async function maakKern(gb, paden = Object.keys(RECEPTEN), ref = "paul", log = () => {}) {
  const uit = {};
  for (const pad of paden) {
    const R = RECEPTEN[pad], eerste = gb.voorwerpen().find((v) => v.pad === pad).handelingen[0], klaar = {};
    const data = (extra) => { const g = [...Object.values(klaar), ...extra], ids = g.map((x) => x.id); return { versie: 2, soort: R.soort, regel: R.regel, spiegel: R.spiegel, grepen: g, handelingen: Object.fromEntries(Object.entries(R.handelingen).map(([h, l]) => [h, { grepen: l.filter((id) => ids.includes(id)) }]).filter(([h, v]) => v.grepen.length || !R.handelingen[h].length)) }; };
    for (const spec of R.grepen) {
      gb.data.voorwerpen[pad] = data([]); gb.zetData(gb.data); await gb.zetStand({ naam: ref, pad, handeling: eerste, t: 0 });
      const F = gb.figuren[ref]; F.m.object.updateMatrixWorld(true);
      // spec.maak: de greep komt kant en klaar uit een eigen zoeker (bv. de handgaten van een krat: auto.js zoekt gat en stand)
      if (spec.maak) { const g = { ...spec.maak({ H: F.H, item: F.item, extra: F.extra, klaar }), id: spec.id }; for (const f of VINGERS) { const x = g.vingers[f]; for (const k of Object.keys(x)) if (typeof x[k] === "number") x[k] = rond(x[k]); } klaar[spec.id] = g; log(`${pad} · ${spec.id}: eigen zoeker (${g.soort})`); continue; }
      const vorm = botsVorm(F.item), kand = spec.varianten({ H: F.H, item: F.item, extra: F.extra, klaar }).map((g) => { const { groep, ...rest } = g, r = maakGreep(F.H, F.item, { ...rest, id: spec.id }, vorm, spec.keur, F.extra); r.groep = groep ?? JSON.stringify(g.palm); return r; }).sort((a, b) => b.cijfer - a.cijfer);
      // de pols en de arm in de houdingen van de handeling: per groep (dezelfde kant en schuinte van de hand) de variant die het
      // voorwerp het best omvat, en daarvan alleen die waar niets extra in het voorwerp steekt
      const perGroep = [...new Map(kand.slice().reverse().map((k) => [k.groep, k])).values()].sort((a, b) => b.cijfer - a.cijfer);
      const top = spec.stand ? perGroep.filter((k) => k.erin <= kand[0].erin && k.cijfer > kand[0].cijfer - 5) : kand.slice(0, 1);
      if (spec.stand) for (const k of top) {
        gb.data.voorwerpen[pad] = data([k.greep, ...(spec.als ?? []).map((id) => ({ ...k.greep, id }))]); gb.zetData(gb.data); k.last = 0;
        for (const [h, t] of spec.stand) { await gb.zetStand({ naam: ref, pad, handeling: h, t }); const T = gb.toets(ref), M = T?.handen?.[k.greep.hand], hn = k.greep.hand === "R" ? "rechts" : "links";
          k.last = Math.max(k.last, polsLast(M) + (T?.fouten ?? []).filter((x) => x.startsWith(hn) && /pols|arm|elleboog|hand /.test(x) || /^(het voorwerp steekt|de |het ).* in (de|het) /.test(x)).length); }
        k.totaal = k.cijfer - 6 * k.last;
      }
      const b = spec.stand ? top.sort((x, y) => y.totaal - x.totaal)[0] : top[0];
      log(`${pad} · ${spec.id}: ${kand.length} varianten, cijfer ${b.cijfer.toFixed(1)}${spec.stand ? `, polslast ${b.last.toFixed(2)}` : ""}, ${b.raken} vingers raken, ${b.erin} bolletjes erin`);
      for (const f of VINGERS) { const x = b.greep.vingers[f]; for (const k of Object.keys(x)) if (typeof x[k] === "number") x[k] = rond(x[k]); }
      klaar[spec.id] = b.greep;
    }
    uit[pad] = data([]); gb.data.voorwerpen[pad] = uit[pad]; gb.zetData(gb.data);
  }
  return uit;
}
