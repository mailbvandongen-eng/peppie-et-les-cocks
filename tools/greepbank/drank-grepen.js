// De recepten voor de grepen van de groep "drank": blikjes, flesjes, de whiskyfles en de twee kratten.
// Zelfde opzet als kern-grepen.js (een recept zegt WAAR en HOE de hand ligt; de handpalm komt daarna op het oppervlak en de
// vingers gaan dicht tot ze raken). Dit bestand zet zijn recepten bij RECEPTEN; tools/greepbank/test.cjs laadt elk
// bestand <groep>-grepen.js in deze map. Maken: node tools/greepbank/test.cjs --maak drank/heineken-blik.glb,drank/whisky.glb,…
//
// Niets is hier per voorwerp ingetikt behalve de hoogte waar je het vastpakt: de maten (dikte op die hoogte, de bovenkant,
// de dop, het deksel) worden op het model zelf gemeten (profiel), in de assen en de schaal van het voorwerp zoals het in de
// greepbank staat. Zo werkt hetzelfde recept voor een blikje van 5,7 cm, een flesje van 6 cm en een vierkante fles van 7,9 cm.
import * as THREE from "three";
import { V, afstandXZ } from "../../src/wiskunde.js";
import { RECEPTEN, omAs, vrij, lijst, knijpStand, knijpPalm } from "./kern-grepen.js";
import { punten, rond, classificeer, legGrepen, autoGreep } from "./auto.js";
import * as B from "./handelingen.js";
import { spiegelGreep } from "./grepen.js";

const vormen = new WeakMap();
/**
 * De vorm van een staand voorwerp (blik, fles) in zijn eigen assen: box, s (schaal: eigen eenheden → meter), het midden c,
 * ver(y, richting) = hoe ver het voorwerp op hoogte y in die (horizontale) richting uitsteekt, straal(y) = rondom,
 * vlak(r) = de hoogte van het bovenvlak binnen r van de as (het deksel van een blik ligt lager dan de rand).
 * P = eigen punten (bv. van één flesje in een krat) in plaats van het hele voorwerp.
 */
export function profiel(item, P = null) {
  if (!P) { const v = vormen.get(item); if (v) return v; }
  const Q = P ?? punten(item), box = new THREE.Box3().setFromPoints(Q), s = item.getWorldScale(V()).x, c = box.getCenter(V());
  // een rechte wand heeft alleen punten aan zijn uiteinden: de band wordt breder tot er punten in liggen
  const band = (y) => { for (let d = 0.004 / s; d < 1; d *= 2) { const l = Q.filter((p) => Math.abs(p.y - y) < d); if (l.length >= 6) return l; } return Q; };
  const v = { P: Q, box, s, c, top: box.max.y, onder: box.min.y,
    ver: (y, r) => { const R = V(...r).setY(0).normalize(); let m = 0; for (const p of band(y)) m = Math.max(m, (p.x - c.x) * R.x + (p.z - c.z) * R.z); return m; },
    straal: (y) => { let m = 0; for (const p of band(y)) m = Math.max(m, afstandXZ(p, c)); return m; },
    vlak: (r) => { let m = -Infinity; for (const p of Q) if (afstandXZ(p, c) < r) m = Math.max(m, p.y); return m; } };
  if (!P) vormen.set(item, v); return v;
}

/**
 * Cilindergreep om het lijf van een staand voorwerp: de handpalm tegen de zijkant, de wijsvinger boven, de vingers eromheen.
 * y = hoogtes boven de bodem (m, ware grootte) die geprobeerd worden; rol = om de staande as gedraaid (0 = de handpalm tegen
 * de kant van de hand zelf: rechts tegen −x, links tegen +x; een vierkante fles heeft maar een paar kanten);
 * schuin = hoe schuin het voorwerp in de hand ligt.
 */
export const omLijf = (hand, { y, rol = [0], schuin = [0], dy = 0.006, schuif = 0.02, soort = "power-cylinder" }) => ({ item }) => {
  const v = profiel(item), R = hand === "R";
  return lijst(y, rol, schuin).map(([yy, ro, sch]) => { const uit = [(R ? -1 : 1) * Math.cos(ro), 0, -Math.sin(ro)], yl = v.onder + yy / v.s;
    return { hand, primair: R, soort, groep: `${ro}/${sch}`, palm: omAs(hand, { c: [v.c.x, yl, v.c.z], wijs: [0, 1, 0], uit, r: v.ver(yl, uit) + 0.001 / v.s, schuin: sch, dy: dy / v.s }),
      schuif: { as: [0, 1, 0], min: -schuif / v.s, max: schuif / v.s }, vingers: vrij() }; });
};
/** Een knijpstand per dikte (op 1 mm), per hand één keer uitgerekend. */
const knijpen = new Map();
const knijp = (H, item, k, dikte) => { const sl = k + Math.round(dikte * 1000); let m = knijpen.get(H); if (!m) knijpen.set(H, (m = new Map())); if (!m.has(sl)) m.set(sl, knijpStand(H, item, k, Math.round(dikte * 1000) / 1000)); return m.get(sl); };
/**
 * De dop van een fles (schroefdop, kroonkurk) tussen de toppen van duim, wijs- en middelvinger van de rechterhand: de dop wordt
 * gemeten (straal op `onder` m onder de bovenkant). De duim kan aan elke kant (rondom, per 30°); de vingers liggen op een rij
 * óm de dop (de hand komt van boven) of lángs de dop (de hand komt van opzij): de stand zonder botsing waarin de pols het
 * minst geknikt is, wint (maakKern).
 */
const omDop = ({ onder = 0.012 } = {}) => ({ H, item }) => {
  const v = profiel(item), y = v.top - onder / v.s, r = v.straal(y) * v.s, K = knijp(H, item, "R", 2 * r), c = [v.c.x, y, v.c.z], uit = [];
  for (let i = 0; i < 12; i++) { const A = V(Math.cos(i * Math.PI / 6), 0, Math.sin(i * Math.PI / 6));
    for (const R of [V(0, 1, 0).cross(A), A.clone().cross(V(0, 1, 0)), V(0, 1, 0), V(0, -1, 0)]) for (const kantel of [-0.35, 0, 0.35])
      { const Rk = R.clone().applyAxisAngle(A, kantel).toArray().map(rond); uit.push({ hand: "R", primair: false, soort: "pinch", anker: c.map(rond), knijp: { c: c.map(rond), A: A.toArray().map(rond), R: Rk, dikte: Math.round(2 * r * 1000) / 1000 }, groep: `${i}/${R.toArray().map((x) => Math.round(x))}/${kantel}`, palm: knijpPalm(K, c, A.toArray(), Rk), vingers: structuredClone(K.vingers) }); } }
  return uit;
};
/**
 * Het lipje van een blikje optrekken: de top van de wijsvinger op het deksel bij het lipje (iets uit het midden), de top van de
 * duim tegen de buitenkant van het blik vlak onder de rand, de hand van boven. Deksel, rand en wand worden gemeten.
 */
const opLipje = () => ({ H, item }) => {
  const v = profiel(item), deksel = v.vlak(0.008 / v.s), wand = v.straal(v.top - 0.012 / v.s), uit = [];
  for (let i = 0; i < 12; i++) for (const zak of [0.006, 0.012, 0.018]) for (const op of [0.006, 0.008, 0.011]) {
    const u = V(Math.cos(i * Math.PI / 6), 0, Math.sin(i * Math.PI / 6));
    const pw = V(v.c.x, deksel + op, v.c.z).addScaledVector(u, -0.004), pd = V(v.c.x, v.top - zak, v.c.z).addScaledVector(u, wand + 0.008);   // de harten van de twee toppen
    const a = pd.clone().sub(pw), D = a.length() - 0.0165; a.normalize(); const K = knijp(H, item, "R", D), c = pw.clone().lerp(pd, 0.5).toArray();
    for (const sr of [1, -1]) for (const kantel of [-0.3, 0, 0.3]) { const R = V(0, 1, 0).cross(a).normalize().multiplyScalar(sr).applyAxisAngle(a, kantel);
      uit.push({ hand: "R", primair: false, soort: "pinch", anker: c.map(rond), knijp: { c: c.map(rond), A: a.toArray().map(rond), R: R.toArray().map(rond), dikte: Math.round(D * 1000) / 1000 }, groep: `${i}/${sr}/${kantel}`, palm: knijpPalm(K, c, a.toArray(), R.toArray()), vingers: structuredClone(K.vingers) }); } }
  return uit;
};
/** De handgaten van een krat: auto.js zoekt de gaten in de korte kanten (zoekHandgaten) en de stand waarin de vingers erdoor haken. */
const handgat = (hand) => ({ H, item }) => {
  const k = classificeer(item); if (k.soort !== "handgat") throw new Error("geen handgaten gevonden in " + (item.name || "het krat"));
  const g = legGrepen(item, k).find((x) => x.hand === hand); return autoGreep(H, item, g, "handgat");
};
/** De linkerhand in het andere handgat: het spiegelbeeld van de rechter (een krat is symmetrisch), met zijn eigen gat. */
const handgatLinks = (vlak) => ({ klaar }) => { const g = spiegelGreep(klaar.rechts, vlak), N = V(...vlak).normalize(), M = (a) => { const v = V().fromArray(a); return v.addScaledVector(N, -2 * v.dot(N)).toArray().map(rond); };
  return { ...g, primair: false, gat: { ...klaar.rechts.gat, mid: M(klaar.rechts.gat.mid), u: M(klaar.rechts.gat.u) }, palm: { pos: g.palm.pos.map(rond), quat: g.palm.quat.map(rond) } }; };
/** Het flesje dat fles-pakken uit het krat tilt (handelingen.js tilFles): cilindergreep om de hals, de duim boven. */
const omHals = () => ({ item, extra }) => {
  B.flesPakken().staat(item, extra); const F = extra.fles, m = new THREE.Matrix4(); F.im.getMatrixAt(F.i, m); item.updateMatrixWorld(true);
  const naar = item.matrixWorld.clone().invert().multiply(F.im.matrixWorld).multiply(m), g = F.im.geometry.attributes.position, P = [];
  for (let i = 0; i < g.count; i++) P.push(V().fromBufferAttribute(g, i).applyMatrix4(naar));
  const v = profiel(item, P), hals = P.filter((p) => p.y > v.top - 0.05), c = hals.reduce((a, p) => a.add(p), V()).multiplyScalar(1 / hals.length);
  return lijst([0.028, 0.04, 0.052], [-1.2, -0.6, 0, 0.6, 1.2, 1.8]).map(([onder, rol]) => { const y = v.top - onder, uit = [-Math.cos(rol), 0, -Math.sin(rol)];
    let r = 0; for (const p of P) if (Math.abs(p.y - y) < 0.006) r = Math.max(r, afstandXZ(p, c));
    return { hand: "R", primair: false, soort: "power-cylinder", groep: String(rol), anker: [c.x, y, c.z].map(rond), palm: omAs("R", { c: [c.x, y, c.z], wijs: [0, 1, 0], uit, r: r + 0.001, schuin: 0, dy: 0.004 }), vingers: vrij() }; });
};

const SLOK = 1.65, PROOST = 1.45, MOND = 2.7;   // de sleutelmomenten van drinken en proosten (zie handelingen.js)
const drinkStand = [["vasthouden", 0], ["drinken", SLOK], ["proosten", PROOST], ["proosten", MOND]];
/** Een blikje: cilindergreep om het midden; openen: de linkerhand houdt het vast, de rechter trekt het lipje op. */
const blik = (regel, y, openen = true) => ({ soort: "power-cylinder", spiegel: [1, 0, 0], regel,
  handelingen: { vasthouden: ["greep"], drinken: ["greep"], proosten: ["greep"], neerzetten: ["greep"], ...(openen ? { openen: ["links", "lipje"] } : {}) },
  grepen: [{ id: "greep", varianten: omLijf("R", { y }) }, ...(openen ? [{ id: "links", varianten: omLijf("L", { y }) }, { id: "lipje", stand: [["openen", 0]], varianten: opLipje() }] : [])] });

Object.assign(RECEPTEN, {
  // Fristi-blikje (5,7 × 13,5 cm): hetzelfde recept als in kern-grepen.js, met het openen erbij
  "drank/fristi.glb": blik("recept: blikje van 5,7 cm, cilindergreep om het midden; openen: links houdt vast, rechts trekt het lipje op", [0.062, 0.068, 0.074]),
  "drank/heineken-blik.glb": blik("recept: blik van 6 cm, cilindergreep om het midden; openen: links houdt vast, rechts trekt het lipje op", [0.052, 0.058, 0.064]),
  // het bierblikje van het spel, in de greepbank op de maat van een echt blik van 33 cl (zie voorwerpen.js)
  "drank/blik.glb": blik("recept: blik van 6,6 cm, cilindergreep om het midden", [0.052, 0.058, 0.064], false),
  // Heineken-flesje (6 × 23 cm): om het lijf, onder de schouder; de kroonkurk tussen duim en vingers (in het echt met een opener)
  "drank/heineken-fles.glb": { soort: "power-cylinder", spiegel: [1, 0, 0], regel: "recept: flesje van 6 cm, cilindergreep om het lijf onder de schouder; openen: links om het lijf, rechts om de kroonkurk",
    handelingen: { vasthouden: ["greep"], drinken: ["greep"], proosten: ["greep"], neerzetten: ["greep"], openen: ["links", "dop"] },
    grepen: [{ id: "greep", varianten: omLijf("R", { y: [0.07, 0.08, 0.09] }) }, { id: "links", varianten: omLijf("L", { y: [0.07, 0.08, 0.09] }) }, { id: "dop", stand: [["openen", 0]], varianten: omDop({ onder: 0.008 }) }] },
  // Jack Daniel's (vierkant, 7,9 cm): de handpalm tegen een vlakke kant, de vingers om de hoek; de schroefdop tussen duim en vingers
  "drank/whisky.glb": { soort: "power-cylinder", spiegel: [1, 0, 0], regel: "recept: vierkante fles van 7,9 cm, de handpalm tegen een vlakke kant en de vingers om de hoeken; openen: links om het lijf, rechts om de schroefdop",
    handelingen: { vasthouden: ["lijf"], drinken: ["lijf"], proosten: ["lijf"], inschenken: ["lijf"], neerzetten: ["lijf"], openen: ["links", "dop"] },
    grepen: [{ id: "lijf", stand: [...drinkStand, ["inschenken", 2.3]], varianten: omLijf("R", { y: [0.085, 0.1, 0.115], rol: [0, Math.PI / 2] }) },
      { id: "links", stand: [["openen", 0]], varianten: omLijf("L", { y: [0.085, 0.1, 0.115], rol: [0, Math.PI / 2] }) }, { id: "dop", stand: [["openen", 0], ["openen", 0.75], ["openen", 2.25]], varianten: omDop({ onder: 0.02 }) }] },
  // (8-12) fles wodka 70 cl, rond ⌀ 7,6 cm: zoals de whisky (om het lijf, de schroefdop met de andere hand)
  "drank/wodka.glb": { soort: "power-cylinder", spiegel: [1, 0, 0], regel: "recept: ronde fles van 7,6 cm, cilindergreep om het lijf; openen: links om het lijf, rechts om de schroefdop",
    handelingen: { vasthouden: ["lijf"], drinken: ["lijf"], proosten: ["lijf"], inschenken: ["lijf"], neerzetten: ["lijf"], openen: ["links", "dop"] },
    grepen: [{ id: "lijf", stand: [...drinkStand, ["inschenken", 2.3]], varianten: omLijf("R", { y: [0.09, 0.11, 0.13], schuin: [0, 0.15, -0.15], dy: 0.01 }) },
      { id: "links", stand: [["openen", 0]], varianten: omLijf("L", { y: [0.09, 0.11, 0.13], schuin: [0, 0.15, -0.15], dy: 0.01 }) }, { id: "dop", stand: [["openen", 0], ["openen", 0.75], ["openen", 2.25]], varianten: omDop({ onder: 0.016 }) }] },
  // Heineken-krat: twee handen in de handgaten; een flesje aan de hals eruit
  "drank/heineken-krat.glb": { soort: "handgat", spiegel: [1, 0, 0], regel: "recept: twee handen, de vingers door de handgaten in de korte kanten (auto.js zoekt de gaten); fles pakken: links aan het handgat, rechts om de hals",
    handelingen: { dragen: ["rechts", "links"], neerzetten: ["rechts", "links"], "fles-pakken": ["links", "fles"], "erop-zitten": [] },
    grepen: [{ id: "rechts", maak: handgat("R") }, { id: "links", maak: handgatLinks([1, 0, 0]) }, { id: "fles", stand: [["fles-pakken", 0]], varianten: omHals() }] },
  "drank/krat.glb": { soort: "handgat", spiegel: [0, 0, 1], regel: "recept: twee handen, de vingers door de handgaten in de korte kanten (auto.js zoekt de gaten)",
    handelingen: { dragen: ["rechts", "links"], neerzetten: ["rechts", "links"], "erop-zitten": [] },
    grepen: [{ id: "rechts", maak: handgat("R") }, { id: "links", maak: handgatLinks([0, 0, 1]) }] },
});
