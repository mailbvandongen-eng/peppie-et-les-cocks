// De grepen van het rijdende kledingrek (6-12, wachtrij nr. 24, kleding/kledingrek.glb, bouwscript tools/kledingrek/kledingrek.py).
// Je tilt het rek niet (21 kg, 1,6 m hoog): je duwt het. Beide handen om de twee staanders aan jouw kant van het rek, op ± 1,15 m hoogte
// (de knopen greep-rechts en greep-links in het bestand, aan de -x-kant; het rek rijdt naar +x). De staander is een ronde buis van
// 2,5 cm: een cilindergreep om een staande as; de hand mag langs de buis schuiven (± 12 cm), zodat lange en korte Cocks hun eigen hoogte vinden.
// Maken: node tools/greepbank/test.cjs --maak kleding/kledingrek.glb
import { V } from "../../src/wiskunde.js";
import { RECEPTEN, omAs, vrij, lijst, maakGreep } from "./kern-grepen.js";
import { punten } from "./auto.js";
import { spiegelGreep } from "./grepen.js";

/** De plek van de knoop en de straal van de buis daar (gemeten op de hoekpunten binnen 1,5 cm hoogte en 3 cm van de as). */
function buis(item, knoop) {
  item.updateMatrixWorld(true); const inv = item.matrixWorld.clone().invert(), p = item.getObjectByName(knoop).getWorldPosition(V()).applyMatrix4(inv);
  let r = 0; for (const q of punten(item)) { const d = q.clone().sub(p); if (Math.abs(d.y) > 0.015) continue; const z = Math.hypot(d.x, d.z); if (z < 0.03) r = Math.max(r, z); }
  return { p, r: r || 0.0125 };
}
const ROL = Array.from({ length: 12 }, (_, i) => +(-Math.PI + (i * Math.PI) / 6).toFixed(3));
/** Een cilindergreep om de staande buis bij de knoop: de handpalm aan kant rol (rondom), de wijsvinger omhoog of omlaag. */
const omBuis = (hand, knoop) => ({ item }) => {
  const { p, r } = buis(item, knoop), a = V(0, 1, 0);
  return lijst(ROL, [0, 0.2, 0.4], [-1, 1]).map(([rol, sch, wz]) => ({ hand, primair: hand === "R", soort: "power-cylinder", groep: `${rol}/${sch}/${wz}`,
    palm: omAs(hand, { c: p.toArray(), wijs: a.clone().multiplyScalar(wz).toArray(), uit: [Math.cos(rol), 0, Math.sin(rol)], r, schuin: sch, dy: 0.004 }),
    schuif: { as: a.toArray(), min: -0.12, max: 0.12 }, vingers: vrij({ krom: 0.9, spreid: 0.1, tegen: 1 }) }));   // de duim om de dunne buis (anders steekt hij recht vooruit)
};
const STAND = [["duwen", 0], ["duwen (lopen)", 0], ["duwen (lopen)", 0.66]];
Object.assign(RECEPTEN, {
  "kleding/kledingrek.glb": { soort: "power-cylinder", spiegel: [0, 0, 1],
    regel: "recept: rijdend kledingrek duwen; twee handen om de twee staanders aan jouw kant (knopen greep-rechts en greep-links, ± 1,15 m hoog), het rek op de grond voor je uit",
    handelingen: { duwen: ["rechts", "links"], "duwen (lopen)": ["rechts", "links"] },
    grepen: [{ id: "rechts", stand: STAND, varianten: omBuis("R", "greep-rechts") },
      // links = rechts gespiegeld in het vlak z = 0 (het rek is symmetrisch): zelf gezocht bleef de wijsvinger van links gestrekt naast de buis
      // (de handpalm gespiegeld, de vingers daarna opnieuw dichtgedaan om de buis: de linkerhand is geen exact spiegelbeeld)
      { id: "links", maak: ({ H, item, klaar }) => { const g = spiegelGreep(klaar.rechts, [0, 0, 1]); delete g.id;
        return maakGreep(H, item, { ...g, legPalm: false, vingers: vrij({ krom: 0.9, spreid: 0.1, tegen: 1 }) }).greep; } }] },
});
