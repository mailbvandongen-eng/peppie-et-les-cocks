// De recepten voor de grepen van de badmeester (1-12, regel R29): het fluitje (zwembad/fluitje.glb) en de reddingsboei (zwembad/reddingsboei.glb).
// Maken: node tools/greepbank/test.cjs --maak zwembad/fluitje.glb,zwembad/reddingsboei.glb
import * as THREE from "three";
import { RECEPTEN, omAs, vrij, lijst, knijpStand, knijpPalm } from "./kern-grepen.js";
import { rond } from "./auto.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Een knoop van het voorwerp in zijn eigen assen. */
const knoop = (item, naam) => { const o = item.getObjectByName(naam); item.updateMatrixWorld(true); return item.worldToLocal(o.getWorldPosition(V())); };
/** De breedte (x) van het lijf van het fluitje (zonder het koordje) bij de knoop "greep". */
const breedte = (item) => { const b = new THREE.Box3(); item.getObjectByName("fluitje").traverse((o) => { if (o.isMesh) b.expandByObject(o, true); }); const s = item.getWorldScale(V()).x; return (b.max.x - b.min.x) / s; };

/** Handpalmen om de buis van de ring (hart 25 cm, buis 5 cm straal), aan kant x = zij * 25 cm, iets naar voren of achteren gedraaid
 *  (hoek a om de ring), de handpalm van buiten-onder tot binnen-boven (op), de wijsvinger naar voren of naar achteren (w). */
const omRing = (hand, zij) => lijst([-0.35, 0, 0.35], [-0.6, -0.2, 0.2, 0.6, 1.0, 1.4, 1.8, 2.2, 2.6], [1, -1], [-0.3, 0, 0.3]).map(([a, op, w, schuin]) => {
  const rad = [zij * Math.cos(a), 0, Math.sin(a)], raak = [-Math.sin(a) * zij, 0, Math.cos(a)];
  return { hand, primair: hand === "R", soort: "power-cylinder", groep: `${a}/${op}/${w}/${schuin}`,
    palm: omAs(hand, { c: [0.25 * rad[0], 0.05, 0.25 * rad[2]], wijs: raak.map((v) => v * w), uit: [rad[0] * Math.cos(op), Math.sin(op), rad[2] * Math.cos(op)], r: 0.05, schuin, dy: 0.004 }), vingers: vrij() }; });

Object.assign(RECEPTEN, {
  // Fluitje (5,0 x 2,1 x 2,4 cm): de bol tussen de top van de duim en de top van de wijsvinger (knijpgreep, zoals een badmeester hem
  // voor de mond houdt), de duim aan de ene platte kant, de wijsvinger aan de andere; de andere vingers gekromd eronder.
  // De rij vingers draait rondom (per 30 graden) om de as door de bol. De eis (keur): de handpalm zit ónder het fluitje en niet aan de
  // kant van het mondstuk (anders ligt de hand over het gezicht of komt de arm boven het hoofd); daarna wint de stand die het best
  // knijpt én bij de mond de pols het minst knikt.
  "zwembad/fluitje.glb": { soort: "pinch", spiegel: [1, 0, 0], regel: "recept: knijpgreep, de bol van het fluitje tussen de toppen van duim en wijsvinger; fluiten: het mondstuk op de lippen",
    handelingen: { vasthouden: ["greep"], fluiten: ["greep"] },
    grepen: [{ id: "greep", stand: [["fluiten", 1.45], ["fluiten", 0]],
      keur: ({ item, greep }) => { const c = knoop(item, "greep"), p = greep.palm.pos; return -400 * Math.max(0, p[1] - (c.y - 0.02)) - 400 * Math.max(0, p[2] - c.z); },
      varianten: ({ H, item }) => { const c = knoop(item, "greep"), d = breedte(item), K = knijpStand(H, item, "R", d);
        // (2-12) de stand van een badmeester: de hand ónder het fluitje, het gezicht vrij (Paul: "de vuist vóór neus en ogen ziet er raar
        // uit"). De duim aan de -x-kant (sa = -1), de rij vingers 240° om de as (i = 8), samen met de standen van "fluiten"
        // (tools/greepbank/handelingen.js) gezocht over alle 24 rondom (scratchpad fluit5/zoek.cjs): alleen zo is de pols bij alle vier
        // overal binnen zijn grenzen mét de handpalm onder de mond. (1-12 was het i = 9, sa = 1: de vuist voor het gezicht, pols 86-97° gebogen.)
        return lijst([8], [-1], [0]).map(([i, sa, dz]) => { const A = [sa, 0, 0], R = [0, -Math.cos(i * Math.PI / 6), Math.sin(i * Math.PI / 6)], p = [c.x, c.y, c.z + dz].map(rond);
          return { hand: "R", primair: true, soort: "pinch", groep: `${i}/${sa}`, anker: p, knijp: { c: p, A, R, dikte: rond(d) }, palm: knijpPalm(K, p, A, R), vingers: structuredClone(K.vingers) }; }); } }] },
  // Reddingsboei (60 cm buiten, 40 cm binnen, buis 10 cm): met twee handen aan de buitenkant, links en rechts (knopen greep-rechts en
  // greep-links): de handpalm op de buitenkant van de buis, de vingers over de bovenkant naar binnen. Dragen met twee handen; gooien
  // doe je ook met twee handen (regel R18), van onderaf of vanaf de borst.
  "zwembad/reddingsboei.glb": { soort: "power-cylinder", spiegel: [1, 0, 0], regel: "recept: twee handen aan de buitenkant van de ring, links en rechts, de vingers over de buis",
    handelingen: { dragen: ["rechts", "links"] },
    grepen: [
      { id: "rechts", stand: [["dragen", 0]], varianten: () => omRing("R", -1) },
      { id: "links", stand: [["dragen", 0]], varianten: () => omRing("L", 1) },
    ] },
});
