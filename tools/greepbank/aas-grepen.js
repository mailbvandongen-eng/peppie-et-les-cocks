// De recepten voor de grepen van de groep "aas": de fles Marine Halibut (Dynamite Baits, 300 ml, open; S17, 1-12).
// Zelfde opzet als drank-grepen.js: het recept zegt waar en hoe de hand ligt, de maten worden op het model gemeten.
// Maken: node tools/greepbank/test.cjs --maak aas/halibut-dynamite-open.glb
//
// De open fles heeft zijn dop los naast zich liggen (knoop "dop"); die telt niet mee voor de vorm van de fles: anders schuift
// het midden 2,4 cm opzij en ligt de hand naast de fles.
import { RECEPTEN, omAs, vrij, lijst } from "./kern-grepen.js";
import { punten } from "./auto.js";
import { profiel } from "./drank-grepen.js";

const inDop = (o) => { for (let x = o; x; x = x.parent) if (x.name === "dop") return true; return false; };
/** Cilindergreep om het lijf van de fles (zonder de losse dop), op hoogtes y (m boven de bodem). */
const omFles = (hand, { y, rol = [0], schuin = [0], dy = 0.006, schuif = 0.02 }) => ({ item }) => {
  const v = profiel(item, punten(item, (o) => !inDop(o))), R = hand === "R";
  return lijst(y, rol, schuin).map(([yy, ro, sch]) => { const uit = [(R ? -1 : 1) * Math.cos(ro), 0, -Math.sin(ro)], yl = v.onder + yy / v.s;
    return { hand, primair: R, soort: "power-cylinder", groep: `${ro}/${sch}`, palm: omAs(hand, { c: [v.c.x, yl, v.c.z], wijs: [0, 1, 0], uit, r: v.ver(yl, uit) + 0.001 / v.s, schuin: sch, dy: dy / v.s }),
      schuif: { as: [0, 1, 0], min: -schuif / v.s, max: schuif / v.s }, vingers: vrij() }; });
};

Object.assign(RECEPTEN, {
  // Marine Halibut 300 ml (5,2 × 17,8 cm): om het lijf onder de schouder, zoals een flesje; bij het gieten draait de hand mee (S17)
  "aas/halibut-dynamite-open.glb": { soort: "power-cylinder", spiegel: [1, 0, 0], regel: "recept: fles van 5,2 cm, cilindergreep om het lijf onder de schouder (de losse dop telt niet mee); gieten: dezelfde greep, de fles ondersteboven boven de bak",
    handelingen: { vasthouden: ["greep"], gieten: ["greep"] },
    grepen: [{ id: "greep", varianten: omFles("R", { y: [0.08, 0.095, 0.11] }) }] },
});
