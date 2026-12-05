// De recepten voor de grepen van het tuingereedschap van 5-12 (wachtrij nr. 18-22): riek, schop, schep, hark, schoffel.
// Eén recept voor de hele klasse (bouwsteen tools/bouwstenen/gereedschap.py): de steel ligt in het bestand langs x, en het model draagt
// zelf waar de handen horen: de lege knopen "greep-achter" (rechterhand, naar het eind van de steel) en "greep-voor" (linkerhand, naar de kop),
// 45 cm uit elkaar rond het zwaartepunt. De dikte van de steel wordt ter plekke op het model gemeten.
// Maken: node tools/greepbank/test.cjs --maak spullen/riek.glb,spullen/schop.glb,spullen/schep.glb,spullen/hark.glb,spullen/schoffel.glb
//   dragen     : twee handen om de steel, het gereedschap dwars voor het lijf (de kop links), zoals je een spade of hark draagt
//                als je hem niet op de schouder legt; dezelfde grepen bij neerzetten (op de knieën, met twee handen: R18).
// Een werkhouding (spitten, harken, scheppen, schoffelen) is er nog niet in de greepbank of het spel; die komt pas als Paul erom vraagt.
import { V } from "../../src/wiskunde.js";
import { RECEPTEN, omAs, vrij, lijst } from "./kern-grepen.js";
import { punten } from "./auto.js";

/** De as van de steel in de assen van het voorwerp: p = de knoop van de greep, a = langs de steel (van het eind naar de kop). */
function steelAs(item, knoop) {
  item.updateMatrixWorld(true); const inv = item.matrixWorld.clone().invert(), plek = (n) => item.getObjectByName(n).getWorldPosition(V()).applyMatrix4(inv);
  const ach = plek("greep-achter"), voor = plek("greep-voor");
  return { p: knoop === "greep-voor" ? voor : ach, a: voor.clone().sub(ach).normalize() };
}
/** De straal van de steel bij p (gemeten op de hoekpunten binnen 1,2 cm langs de as en 3 cm ervan af). */
function straal(item, p, a) {
  let r = 0; for (const q of punten(item)) { const d = q.clone().sub(p), t = d.dot(a); if (Math.abs(t) > 0.012) continue; const z = d.addScaledVector(a, -t).length(); if (z < 0.03) r = Math.max(r, z); }
  return r || 0.018;
}
/** Een cilindergreep om de steel bij de knoop, de handpalm aan kant rol om de steel, de wijsvinger naar de kop (+1) of naar het eind (-1). */
const omSteel = (hand, knoop, { rollen, schuin = [0, 0.2, 0.4], wijzen = [-1, 1] }) => ({ item }) => {
  const { p, a } = steelAs(item, knoop), n1 = V(-a.y, a.x, 0).normalize(), n2 = V().crossVectors(a, n1).normalize(), r = straal(item, p, a);
  return lijst(rollen, schuin, wijzen).map(([rol, sch, wz]) => ({ hand, primair: hand === "R", soort: "power-cylinder", groep: `${rol}/${sch}/${wz}`,
    palm: omAs(hand, { c: p.toArray(), wijs: a.clone().multiplyScalar(wz).toArray(), uit: n1.clone().multiplyScalar(Math.cos(rol)).addScaledVector(n2, Math.sin(rol)).toArray(), r, schuin: sch, dy: 0.004 }),
    schuif: { as: a.toArray(), min: -0.06, max: 0.06 }, vingers: vrij() }));
};
const STAND = [["dragen", 0], ["neerzetten", 0], ["neerzetten", 1.25], ["neerzetten", 1.9], ["neerzetten", 2.4]];   // ook de eindstand van neerzetten (op de knieën, de steel op de grond): daar knikt de pols het meest
const ROL = Array.from({ length: 12 }, (_, i) => +(-Math.PI + (i * Math.PI) / 6).toFixed(3));
const recept = (wat) => ({ soort: "power-cylinder", spiegel: [0, 0, 1],
  regel: `recept: ${wat}; dragen met twee handen om de steel (rechts naar het eind, links naar de kop, 45 cm uit elkaar rond het zwaartepunt: knopen greep-achter en greep-voor), dwars voor het lijf; neerzetten met dezelfde twee handen`,
  handelingen: { dragen: ["achter", "voor"], neerzetten: ["achter", "voor"] },
  grepen: [{ id: "achter", stand: STAND, varianten: omSteel("R", "greep-achter", { rollen: ROL }) },
    { id: "voor", stand: STAND, varianten: omSteel("L", "greep-voor", { rollen: ROL }) }] });

Object.assign(RECEPTEN, {
  "spullen/riek.glb": recept("riek (spitvork, 126 cm, T-handvat)"),
  "spullen/schop.glb": recept("schop (spade, 125 cm, T-handvat)"),
  "spullen/schep.glb": recept("schep (bolle puntschep, 155 cm, bolsteel)"),
  "spullen/hark.glb": recept("hark (166 cm, 12 tanden)"),
  "spullen/schoffel.glb": recept("schoffel (Hollandse duwschoffel, 173 cm)"),
});
