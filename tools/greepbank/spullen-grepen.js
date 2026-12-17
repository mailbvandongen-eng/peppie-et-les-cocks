// De recepten voor de grepen van de spullen van 5-12 (wachtrij nr. 12-17): Marlboro-pakje en -slof, tennisbal, eierdoos, jampotten.
// Zelfde opzet als drank-grepen.js: een recept zegt WAAR en HOE de hand ligt; de handpalm komt daarna op het oppervlak en de vingers
// gaan dicht tot ze raken. Maken: node tools/greepbank/test.cjs --maak spullen/marlboro-pakje.glb,spullen/marlboro-slof.glb,...
//
// Doos (bouwsteen doos, eierdoos) en bal: de maten worden op het model gemeten (de doos om de zichtbare punten); geprobeerd worden alle
// kanten waar de handpalm tegen kan liggen (uit), met de wijsvinger langs elk van de twee andere assen (wijs). maakKern kiest de stand
// die het voorwerp het best omvat en waarbij de pols in de houdingen van de handeling (stand) het minst knikt.
// Zo is het één recept voor elke doos, van een pakje sigaretten van 2,2 cm dik tot een eierdoos van 10,6 cm.
import * as THREE from "three";
import { V } from "../../src/wiskunde.js";
import { RECEPTEN, omAs, vrij, lijst } from "./kern-grepen.js";
import { punten, rond } from "./auto.js";
import { omLijf } from "./drank-grepen.js";

const ASSEN = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]];   // (niet de onderkant: een hand van onderen is een dienblad, geen greep)
/** De doos om de zichtbare punten van het voorwerp, in zijn eigen assen: { min, max, c, half }. */
const doosVan = (item) => { const b = new THREE.Box3().setFromPoints(punten(item)); return { b, c: b.getCenter(V()), half: b.getSize(V()).multiplyScalar(0.5) }; };
/**
 * Eén hand om een doos (of bal): de handpalm tegen een kant (uit), de wijsvinger langs een andere as, het midden van de greep
 * `hoog` (fractie van de hoogte) boven de onderkant; schuin: hoe schuin de doos in de hand ligt.
 * soort: "power-cylinder" (om een doos) of "power-sphere" (om een bal); alleen: alleen deze kanten (uit); dy: lijst van verschuivingen naar de vingers (m).
 * (bal, 5-12: met dy 8 mm lag de handpalm bij Bob 7,3 mm van de bal, boven de grens van 7 mm: een bal ligt het best midden in de handpalm)
 */
const omDoos = (hand, { hoog = [0.5], schuin = [0], soort = "power-cylinder", alleen = ASSEN, dy = [0.004] } = {}) => ({ item }) => {
  const { b, c, half } = doosVan(item), uit = [];
  for (const u of alleen) for (const w of ASSEN.concat([[0, -1, 0]])) {
    if (Math.abs(u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) > 0.01) continue;                       // wijs dwars op uit
    const r = Math.abs(u[0]) * half.x + Math.abs(u[1]) * half.y + Math.abs(u[2]) * half.z;
    for (const [h, sch, d] of lijst(hoog, schuin, [dy].flat())) {
      const y = u[1] ? c.y : b.min.y + h * (b.max.y - b.min.y);
      uit.push({ hand, primair: hand === "R", soort, groep: `${u}/${w}/${sch}`, palm: omAs(hand, { c: [c.x, y, c.z], wijs: w, uit: u, r: r + 0.0005, schuin: sch, dy: d }), vingers: vrij() });
    }
  }
  return uit;
};
const VAST = [["vasthouden", 0]], BORST = [["voor je borst", 0]];

Object.assign(RECEPTEN, {
  // Marlboro-pakje (55 x 88 x 22 mm): in één hand, zoals je een pakje of een telefoon vasthoudt
  "spullen/marlboro-pakje.glb": { soort: "power-cylinder", spiegel: [1, 0, 0], regel: "recept: pakje sigaretten in één hand, de handpalm tegen een kant, de vingers eromheen (de kant en de stand op de pols gekozen)",
    handelingen: { vasthouden: ["greep"], "voor je borst": ["greep"], neerzetten: ["greep"] },
    grepen: [{ id: "greep", stand: [...VAST, ...BORST], varianten: omDoos("R", { hoog: [0.4, 0.55], schuin: [0, 0.3] }) }] },
  // Slof (280 x 46 x 90 mm, plat): in één hand, om het midden
  "spullen/marlboro-slof.glb": { soort: "power-cylinder", spiegel: [1, 0, 0], regel: "recept: slof in één hand om het midden, de handpalm tegen een kant, de vingers om de dunne kant (4,6 cm)",
    handelingen: { vasthouden: ["greep"], "voor je borst": ["greep"] },
    grepen: [{ id: "greep", stand: [...VAST, ...BORST], varianten: omDoos("R", { hoog: [0.5], schuin: [0, 0.3] }) }] },
  // Tennisbal (6,7 cm): bolgreep, de vingers gespreid om de bal; gooien met één hand (R18)
  "spullen/tennisbal.glb": { soort: "power-sphere", spiegel: [1, 0, 0], regel: "recept: tennisbal in één hand (bolgreep, vingers gespreid eromheen); gooien met dezelfde hand, bovenhands",
    handelingen: { vasthouden: ["greep"], gooien: ["greep"] },
    grepen: [{ id: "greep", stand: [...VAST, ["gooien", 0]], varianten: omDoos("R", { hoog: [0.5], soort: "power-sphere", schuin: [0, 0.3], dy: [0, 0.003] }) }] },
  // Eierdoos (157 x 69 x 106 mm, dicht): met één hand (om de korte kant) of met twee handen aan de korte kanten, plat houden (eieren!)
  "eten/eierdoos.glb": { soort: "power-cylinder", spiegel: [1, 0, 0], regel: "recept: eierdoos plat; één hand om de korte kant (de handpalm ertegen, de vingers over boven- en onderkant) of twee handen aan de korte kanten",
    handelingen: { vasthouden: ["greep"], dragen: ["rechts", "links"] },
    // (één hand: de doos draait om zijn staande as tot de pols recht staat; "voor je borst" met één hand knikte de pols 96°: dan twee handen)
    grepen: [{ id: "greep", stand: VAST, varianten: omDoos("R", { hoog: [0.35, 0.5, 0.65], schuin: [-0.3, 0, 0.3, 0.6], alleen: [[-1, 0, 0], [1, 0, 0], [0, 0, 1], [0, 0, -1]] }) },
      { id: "rechts", stand: [["dragen", 0]], varianten: omDoos("R", { hoog: [0.45, 0.6], alleen: [[-1, 0, 0]] }) },
      { id: "links", stand: [["dragen", 0]], varianten: omDoos("L", { hoog: [0.45, 0.6], alleen: [[1, 0, 0]] }) }] },
  // Jampotten (Ø 76 x 102 mm): cilindergreep om het lijf, zoals een fles (omLijf meet de straal op het model)
  "eten/jampot-leeg.glb": { soort: "power-cylinder", spiegel: [1, 0, 0], regel: "recept: jampot van 7,6 cm, cilindergreep om het lijf",
    handelingen: { vasthouden: ["greep"], "voor je borst": ["greep"], neerzetten: ["greep"] },
    grepen: [{ id: "greep", stand: [...VAST, ...BORST], varianten: omLijf("R", { y: [0.04, 0.05, 0.06] }) }] },
  "eten/jampot-vol.glb": { soort: "power-cylinder", spiegel: [1, 0, 0], regel: "recept: jampot van 7,6 cm, cilindergreep om het lijf (over het etiket)",
    handelingen: { vasthouden: ["greep"], "voor je borst": ["greep"], neerzetten: ["greep"] },
    grepen: [{ id: "greep", stand: [...VAST, ...BORST], varianten: omLijf("R", { y: [0.04, 0.05, 0.06] }) }] },
});
