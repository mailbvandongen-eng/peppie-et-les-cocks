// Het recept voor de grepen van Nicoles oude schepnetje (spullen/schepnet.glb; Paul 2-12, src/nicolenet.js).
// Zelfde opzet als kern-grepen.js: het recept zegt waar en hoe de hand ligt, de dikte van het handvat wordt op het model gemeten.
// Maken: node tools/greepbank/test.cjs --maak spullen/schepnet.glb   (daarna de toets: node tools/greepbank/test.cjs spullen/schepnet.glb)
//   draag  : dragen (één hand, rechts): om het eind van het houten handvat, naast de heup, het net naar voren
//   achter : scheppen (op de hurken, één hand): de rechterhand om het eind van het handvat; de linkerhand blijft vrij (op de knie, zoals de
//            hurkhouding hem zet). Met twee handen kwam de linkeronderarm steeds over zijn grens (146-166° gedraaid, 2-12): die hand is eruit.
// De stand van het net bij elke handeling komt uit src/nicolenet.js (netStand): dezelfde als in het spel.
import * as THREE from "three";
import { RECEPTEN, omAs, vrij, lijst } from "./kern-grepen.js";
import { punten } from "./auto.js";
import { netAs, STEEL, HAAL } from "../../src/nicolenet.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** De straal van het handvat op tt m langs de steel (vanaf het midden van het handvat), gemeten op de hoekpunten. */
function straal(item, tt) {
  const { p, a } = netAs(item); let r = 0;
  for (const q of punten(item)) { const d = q.clone().sub(p), t = d.dot(a); if (Math.abs(t - tt) > 0.012) continue; const z = d.addScaledVector(a, -t).length(); if (z < 0.04) r = Math.max(r, z); }
  return r || 0.014;
}
/** Een cilindergreep om het handvat op tt, de wijsvinger naar het net (wijs = -1) of naar het eind (+1), de handpalm aan kant rol om de steel. */
const omSteel = (hand, tt, { rollen, schuin = [0, 0.2, 0.4], wijzen = [-1, 1] }) => ({ item }) => {
  const { p, a } = netAs(item), n1 = V(-a.y, a.x, 0).normalize(), n2 = V().crossVectors(a, n1).normalize(), r = straal(item, tt), c = p.clone().addScaledVector(a, tt);
  return lijst(rollen, schuin, wijzen).map(([rol, sch, wz]) => ({ hand, primair: hand === "R", soort: "power-cylinder", groep: `${rol}/${sch}/${wz}`,
    palm: omAs(hand, { c: c.toArray(), wijs: a.clone().multiplyScalar(wz).toArray(), uit: n1.clone().multiplyScalar(Math.cos(rol)).addScaledVector(n2, Math.sin(rol)).toArray(), r, schuin: sch, dy: 0.004 }),
    schuif: { as: a.toArray(), min: -0.04, max: 0.04 }, vingers: vrij() }));
};
const ROL = Array.from({ length: 12 }, (_, i) => +(-Math.PI + (i * Math.PI) / 6).toFixed(3));

Object.assign(RECEPTEN, {
  "spullen/schepnet.glb": { soort: "power-cylinder", spiegel: [0, 0, 1], regel: "recept: oud schepnetje, 115 cm; dragen met de rechterhand om het eind van het houten handvat; scheppen op de hurken met de rechterhand om het eind van het handvat (de linkerhand vrij)",
    handelingen: { vasthouden: ["draag"], scheppen: ["achter"], "scheppen vlak": ["achter"] },
    grepen: [
      { id: "draag", stand: [["vasthouden", 0]], varianten: omSteel("R", STEEL.achter, { rollen: ROL }) },
      { id: "achter", stand: [["scheppen", 0], ["scheppen", HAAL * 0.22], ["scheppen", HAAL * 0.45], ["scheppen", HAAL * 0.75], ["scheppen vlak", HAAL * 0.45], ["scheppen vlak", HAAL * 0.75]], varianten: omSteel("R", STEEL.achter, { rollen: ROL }) },
    ] },
});
