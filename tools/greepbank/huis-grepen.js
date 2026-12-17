// De recepten voor de grepen van groep D van 5-12 (wachtrij nr. 23, 25, 26): de hoorn van de vaste telefoon, de asbak, het bloempotje.
// Zelfde opzet als spullen-grepen.js. Maken: node tools/greepbank/test.cjs --maak binnen/telefoon-hoorn.glb,spullen/asbak.glb,spullen/bloempot.glb
//   hoorn     : één hand om de handgreep (knoop "greep"), de handpalm op de bovenkant van de greep (van het hoofd af), de wijsvinger naar het
//               oorstuk of het spreekstuk; de dikte van de greep wordt per kant op het model gemeten (de greep is plat-ovaal, 24 × 16 mm).
//   asbak     : één hand van boven (klauwgreep): de handpalm op de rand, de vingers over de rand langs de buitenkant omlaag.
//   bloempot  : één hand om het potje (cilindergreep, zoals een jampot).
import { V } from "../../src/wiskunde.js";
import { RECEPTEN, omAs, vrij, lijst } from "./kern-grepen.js";
import { punten } from "./auto.js";
import { omLijf } from "./drank-grepen.js";

/** De afstand van de as (p, a) tot de buitenkant in richting d (gemeten op de hoekpunten binnen 1,2 cm langs de as en binnen 30° van d). */
function straalNaar(item, p, a, d) {
  let r = 0; for (const q of punten(item)) { const v = q.clone().sub(p), t = v.dot(a); if (Math.abs(t) > 0.012) continue; v.addScaledVector(a, -t); const l = v.length(); if (l > 0.03 || l < 1e-6) continue; if (v.dot(d) / l > 0.866) r = Math.max(r, l); }
  return r || 0.01;
}
/** Eén hand om de handgreep van de hoorn: de as van de greep loopt langs x (van het spreekstuk naar het oorstuk), door de knoop "greep". */
const omGreep = (hand, { rollen, schuin = [0, 0.25, 0.5], wijzen = [-1, 1] }) => ({ item }) => {
  item.updateMatrixWorld(true); const g = item.getObjectByName("greep"), p = g ? g.getWorldPosition(V()).applyMatrix4(item.matrixWorld.clone().invert()) : V(0, 0.022, 0);
  const a = V(1, 0, 0), n1 = V(0, 1, 0), n2 = V(0, 0, 1);
  return lijst(rollen, schuin, wijzen).map(([rol, sch, wz]) => { const uit = n1.clone().multiplyScalar(Math.cos(rol)).addScaledVector(n2, Math.sin(rol));
    return { hand, primair: hand === "R", soort: "power-cylinder", groep: `${rol}/${sch}/${wz}`,
      palm: omAs(hand, { c: p.toArray(), wijs: a.clone().multiplyScalar(wz).toArray(), uit: uit.toArray(), r: straalNaar(item, p, a, uit), schuin: sch, dy: 0.003 }),
      schuif: { as: a.toArray(), min: -0.03, max: 0.03 }, vingers: vrij() }; });
};
// de handpalm op de bovenkant van de greep (± 60°): aan het oor is dat de kant van het hoofd af, de vingers krullen eronder door langs de wang
// (rondom geprobeerd: dan koos maakKern een handpalm aan de kant van het hoofd en zat de hand 2-5 cm in het hoofd)
/** Van boven om een lage, brede schaal (asbak): de handpalm plat op de rand, de vingers over de rand en langs de buitenkant omlaag
 *  (een klauwgreep, zoals je een asbak van tafel pakt). De wijsvinger in een van acht richtingen; dy = hoe ver de schaal naar de vingers ligt. */
const vanBoven = (hand, { dy = [0.01, 0.02, 0.03], schuin = [0] } = {}) => ({ item }) => {
  const pts = punten(item); let top = 0; for (const q of pts) top = Math.max(top, q.y);
  const uit = [];
  for (let i = 0; i < 8; i++) { const h = i * Math.PI / 4, w = [Math.cos(h), 0, Math.sin(h)];
    for (const [d, sch] of lijst(dy, schuin)) uit.push({ hand, primair: hand === "R", soort: "power-sphere", groep: `${i}/${d}/${sch}`,
      palm: omAs(hand, { c: [0, 0, 0], wijs: w, uit: [0, 1, 0], r: top, schuin: sch, dy: d }), vingers: vrij() }); }
  return uit;
};
const ROL = [-1.047, -0.524, 0, 0.524, 1.047];
const VAST = [["vasthouden", 0]];

Object.assign(RECEPTEN, {
  "binnen/telefoon-hoorn.glb": { soort: "power-cylinder", spiegel: [1, 0, 0], regel: "recept: de hoorn in één hand om de handgreep (knoop greep), de vingers eromheen; bellen = het oorstuk tegen het oor",
    handelingen: { vasthouden: ["greep"], bellen: ["greep"] },
    grepen: [{ id: "greep", stand: [...VAST, ["bellen", 0], ["bellen", 2.0]], varianten: omGreep("R", { rollen: ROL }) }] },
  "spullen/asbak.glb": { soort: "power-sphere", spiegel: [1, 0, 0], regel: "recept: asbak (Ø 11 cm, 3,4 cm hoog) van boven: de handpalm op de rand, de vingers over de rand langs de buitenkant omlaag (om het lijf met de vingers dwars raakten er maar 2: te laag)",
    handelingen: { vasthouden: ["greep"], neerzetten: ["greep"] },
    grepen: [{ id: "greep", stand: VAST, varianten: vanBoven("R") }] },
  "spullen/bloempot.glb": { soort: "power-cylinder", spiegel: [1, 0, 0], regel: "recept: bloempotje (Ø 9 cm) in één hand, cilindergreep om de pot",
    handelingen: { vasthouden: ["greep"], neerzetten: ["greep"] },
    grepen: [{ id: "greep", stand: VAST, varianten: omLijf("R", { y: [0.03, 0.04, 0.05] }) }] },
});
