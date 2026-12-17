// De voorwerpen in de greepbank: een voorwerp = een pad (assets/... of proc/... voor iets dat het spel zelf bouwt) + zijn handelingen.
// Nieuwe voorwerpen: voeg hier een regel toe, of kies in de greepbank "Voorwerp toevoegen" (elke .glb uit de catalogus;
// die krijgt de algemene handelingen hieronder). Wat in assets/grepen.json staat, verschijnt vanzelf in de lijst.
// Elk voorwerp staat op ware grootte, precies zoals het spel het toont: een .glb zoals hij is (met de schaal van zijn knopen),
// of, als het spel het model zelf schaalt of bouwt (de visspullen in src/hengel.js), via die code van het spel.
import * as THREE from "three";
import * as B from "./handelingen.js";
import { MOLEN_Z } from "./handelingen.js";
import { maakMeervalhengel } from "../../src/meervalhengel.js";
import { netHandeling } from "../../src/nicolenet.js";   // Nicoles schepnetje (lokaal 2-12): dezelfde stand als in het spel
import { laadVisspullen, spiegelOpdruk } from "../../src/hengel.js";
import { glbLader } from "../../src/lader.js";

// src/hengel.js laadt "assets/hengels/…", "assets/drank/…" vanaf de hoofdmap van het spel; de greepbank staat in tools/, dus daar "../assets/…".
// (zonder src te veranderen: de loader van three krijgt een adresvertaling)
let spul = null, vertaald = false, boten = null;
const spelPaden = () => { if (vertaald) return; vertaald = true; const oud = THREE.DefaultLoadingManager.urlModifier; THREE.DefaultLoadingManager.setURLModifier((u) => { u = oud ? oud(u) : u; return /^assets\//.test(u) ? "../" + u : u; }); };
const visspullen = (scene) => (spul ??= (() => { spelPaden(); return laadVisspullen(scene); })());
/** De bellyboten van het spel (src/bellyboat.js: Paul en Bob de Raptor, Wim de Black Cat, Dave de MADCAT). Geeft maak(naam) → { g, zit }. */
export const laadBellyboten = () => (boten ??= (async () => { spelPaden(); const B2 = await import("../../src/bellyboat.js"); await B2.laadBoten(); return (naam) => B2.maakBellyboat2(naam); })());

/**
 * De vaste-spoelmolen (werpmolen) van de hengel, zoals hij hoort (regel R10):
 * het voetje bovenaan in de reelhouder tegen de onderkant van de hengel, de steel omlaag naar het huis, de spoel-as evenwijdig
 * aan de hengel en de spoel naar VOREN (naar de top), de slinger opzij: links voor een rechtshandige (rechts houdt de hengel
 * vast), bij een linkshandige (Wim) gespiegeld.
 *
 * De molen is hengels/penn-spinfisher.glb (Penn Spinfisher VII 6500, tools/molen/penn-spinfisher.py). Dat bestand heeft vaste assen
 * en de ware grootte: oorsprong = midden van de bovenkant van de voet, +y naar de hengel, +z de open voorkant van de spoel, +x de slinger.
 * Er wordt dus niets meer uit de vorm geraden (tot 30-11 werd vis/molen.glb opgemeten: hoogste vlak = voet, verste punt = slinger).
 * De greepbank zet hem zelf op de hengel van het spel; wat src/hengel.js er zelf aan hangt gaat eraf (elke groep met een model erin;
 * de hengel zelf is een los stuk mesh). Wijkt de molen van het spel af (maat, plek of richting), dan staat dat in extra.melding.
 */
export const MOLEN = { z: MOLEN_Z, y: -0.019 };   // plek van het voetje op de hengel (onderkant van de reelhouder)
let molenBron = null;
const laadMolen = () => (molenBron ??= glbLader.loadAsync("../assets/hengels/penn-spinfisher.glb").then((g) => g.scene));
const puntenVan = (o, M = null) => { const P = [], v = new THREE.Vector3(); o.updateMatrixWorld(true); o.traverse((x) => { if (x.isMesh) { const p = x.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(x.matrixWorld); if (M) v.applyMatrix4(M); P.push(v.clone()); } } }); return P; };
/** De matrix die de molen (zijn eigen vaste assen) op de hengel zet: alleen verplaatsen, en spiegelen voor een linkshandige. */
const molenMatrix = (links) => new THREE.Matrix4().makeTranslation(0, MOLEN.y, MOLEN.z).multiply(new THREE.Matrix4().makeScale(links ? -1 : 1, 1, 1));
/**
 * De maten van een molen op de hengel (punten in de assen van de hengel), voor de grepen en de toets:
 * box, voet (het plaatje in de reelhouder), steel (de doorsnede van de steel 1–2,5 cm onder het voetje: op die hoogte gaan de vingers
 * die om de hengel liggen erlangs), spoel (het verste punt langs de hengel: de voorkant van de spoel) en knop (het midden en de maat van de
 * slingerknop). Met delen (de benoemde knopen van de Penn: voet, steel, knop) komen voet, steel en knop uit die onderdelen zelf;
 * zonder (de molen die het spel eraan hing) uit de vorm, zoals vroeger.
 */
function molenMaten(Q, delen = null) {
  const box = new THREE.Box3().setFromPoints(Q), hoog = box.max.y - box.min.y, B = (l) => new THREE.Box3().setFromPoints(l);
  const voet = delen ? B(delen.voet) : B(Q.filter((p) => p.y > box.max.y - 0.025 * hoog)), steel = B((delen?.steel ?? Q).filter((p) => p.y < box.max.y - 0.011 && p.y > box.max.y - 0.024 && Math.abs(p.x) < 0.02));
  const kant = Math.abs(box.min.x) > box.max.x ? -1 : 1, ver = Q.reduce((a, p) => (p.x * kant > a.x * kant ? p : a), Q[0]), kn = delen ? B(delen.knop) : B(Q.filter((p) => p.distanceTo(ver) < 0.026 && p.x * kant > ver.x * kant - 0.022));
  const midZ = (voet.min.z + voet.max.z) / 2, spoelVoor = box.max.z - midZ > midZ - box.min.z;
  return { box, voet, steel, kant, knop: kn.getCenter(new THREE.Vector3()), knopMaat: kn.getSize(new THREE.Vector3()), spoelVoor, asY: (box.min.y + box.max.y) / 2 };
}
/** Zet de goede molen op hengel g (de groep van src/hengel.js) en haal die van het spel eraf. Geeft de maten (zie molenMaten). */
async function zetMolen(g, links) {
  const bron = (await laadMolen()).clone(true); if (links) spiegelOpdruk(bron);   /* Wim: de opdruk niet in spiegelschrift (1-12) */ bron.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  // de molen van het spel: eerst opmeten (klopt hij?), dan eraf
  g.updateMatrixWorld(true); const gi = g.matrixWorld.clone().invert(), spel = g.children.filter((o) => !o.isMesh && o.getObjectByProperty("isMesh", true)), SP = spel.flatMap((o) => puntenVan(o, gi));
  for (const o of spel) o.removeFromParent();
  const molen = new THREE.Group(); molen.name = "molen"; molen.add(bron); bron.position.set(0, 0, 0); bron.quaternion.identity(); bron.scale.set(1, 1, 1);
  molen.matrix.copy(molenMatrix(links)); molen.matrixAutoUpdate = false; g.add(molen); g.updateMatrixWorld(true);
  const deel = (n) => puntenVan(bron.getObjectByName(n), gi), plek = (n) => bron.getObjectByName(n).getWorldPosition(new THREE.Vector3()).applyMatrix4(gi);
  const M = molenMaten(puntenVan(bron, gi), { voet: deel("voet"), steel: deel("steel"), knop: deel("knop") });
  M.lijnUit = plek("lijn-uit"); M.spoelPunt = plek("spoel-voor");   // waar de lijn de molen verlaat (lijnrol) en het midden van de spoelvoorkant
  // vergelijk met het spel (regel R10: voetje tegen de onderkant, spoel naar de top, ware grootte, in de reelhouder)
  let melding = "";
  if (SP.length) { const s = molenMaten(SP), mis = [], lang = (x) => x.box.max.z - x.box.min.z;
    if (Math.abs(lang(s) - lang(M)) > 0.01) mis.push(`${(lang(s) * 100).toFixed(0)} cm lang (hoort ${(lang(M) * 100).toFixed(0)} cm)`);
    if (Math.abs((s.box.min.z + s.box.max.z) / 2 - (M.box.min.z + M.box.max.z) / 2) > 0.03) mis.push(`op ${(((s.box.min.z + s.box.max.z) / 2) * 100).toFixed(0)} cm van de kolf (de reelhouder zit op ${(MOLEN.z * 100).toFixed(0)} cm)`);
    if (s.kant !== M.kant) mis.push("de slinger zit aan de andere kant (rechtshandig: links, bij Wim andersom)");
    if (s.box.max.y > 0.03) mis.push("steekt boven de hengel uit (hoort eronder te hangen, het voetje tegen de onderkant)");
    if (mis.length) melding = `in het spel (src/hengel.js) zit de molen nog anders: ${mis.join("; ")}. De greepbank toont hoe hij hoort.`; }
  return { molen, ...M, matrix: molen.matrix.clone(), melding };
}

export const VOORWERPEN = [
  { pad: "spullen/voerschep.glb", naam: "Voerschep", handelingen: { vasthouden: B.inHand(), voeren: B.voeren() } },
  // (1-12, S17) de halibutfles: greep uit aas-grepen.js; het gieten zelf (ondersteboven boven de zwarte bak) doet het spel (src/spullen.js)
  { pad: "aas/halibut-dynamite-open.glb", naam: "Marine Halibut 300 ml (open)", uitleg: "5,2 × 17,8 cm, dop los ernaast: cilindergreep om het lijf. src/spullen.js: pakken van het dek, gieten boven de grote zwarte bak, terugzetten",
    handelingen: { vasthouden: B.drankVast() } },
  { pad: "spullen/alecto-fr300oe.glb", naam: "Portofoon Alecto FR300OE", uitleg: "20,5 cm met antenne, lijf 6 × 3,8 cm, één hand. Vasthouden: display naar je toe. Praten: de handpalm tegen de rug, de vingers op de spreektoets, rechtop schuin vóór de mond, de elleboog omlaag. Aan de riem: zonder hand, met de clip aan de broekband op de rechterheup (knoop riemclip). In de lader: op de zitplaats (knoop zit-links) van spullen/alecto-fr300oe-lader.glb. Nog niet in src/",
    handelingen: { vasthouden: B.portofoonVast(), praten: B.portofoonPraten(), "aan de riem": B.portofoonRiem(), "in de lader": B.portofoonLader() } },
  { pad: "hengels/hengel.glb", naam: "Hengel met molen (3,30 m)", uitleg: "src/hengel.js (maakHengel): werphengel van 3,30 m; de molen (hengels/penn-spinfisher.glb, Penn Spinfisher VII 6500) hangt in de reelhouder onder de hengel, de spoel naar de top, de slinger links; Wim linkshandig (alles gespiegeld, slinger rechts)",
    maak: async (scene, naam) => {
      const h = (await visspullen(scene)).maakHengel(undefined, { links: naam === "wim" }); h.g.visible = true;   // het spel spiegelt de molen zelf (maakHengel, optie links)
      const m = await zetMolen(h.g, naam === "wim");
      // src/hengel.js buigt de hele hengel vanaf de kolf (y -= bocht × lengte × (z/lengte)²): bij een dril zakt de reelhouder dan
      // 5–10 cm uit de hand en uit de molen. Een hengel buigt pas boven het handvat: hier vanaf 20 cm boven de reelhouder.
      { const mesh = h.g.children.find((o) => o.isMesh), q = mesh.geometry.attributes.position, y0 = Float32Array.from(q.array), L = h.lengte, z0 = MOLEN.z + 0.2;
        h.buig(0); for (let i = 0; i < q.count; i++) y0[i * 3 + 1] = q.array[i * 3 + 1];
        h.buig = (k) => { if (Math.abs(k - h.bocht) < 0.004) return; h.bocht = k; for (let i = 0; i < q.count; i++) { const u = Math.max(0, (y0[i * 3 + 2] - z0) / (L - z0)); q.array[i * 3 + 1] = y0[i * 3 + 1] - k * L * u * u; } q.needsUpdate = true; }; }
      return { item: h.g, extra: { hengel: h, molen: m, melding: m.melding } };
    },
    spiegel: (naam) => naam === "wim",
    // vasthouden = staan aan de kant; lopen/rennen/sprinten/zitten/wachten/drillen = de houdingen van het spel (src/hengel.js HOUDING, drilHouding; 1-12);
    // inwerpen = de wensen van src/hengel.js WORP, hier met zoekStand vrij van het lijf gezocht (het spel neemt de wensen zoals ze zijn)
    handelingen: { vasthouden: B.hengelHouding("naar"), lopen: B.hengelGaan("lopen"), rennen: B.hengelGaan("rennen"), sprinten: B.hengelGaan("sprinten"), zitten: B.hengelZitten(), wachten: B.hengelHouding("wachten"), inwerpen: B.hengelWerpen(), drillen: B.hengelDrilSpel() } },
  { pad: "proc/meervalhengel", naam: "Meervalhengel (1,80 m)", uitleg: "src/meervalhengel.js; Wim draait links (gespiegeld)",
    // de hengel bouwt het spel zelf; Wim heeft de linkshandige (draaiknop links) en houdt hem gespiegeld vast
    maak: (scene, naam) => { const h = maakMeervalhengel(scene, { links: naam === "wim", blank: "groen" }); h.g.visible = true; return { item: h.g, extra: { hengel: h } }; },
    spiegel: (naam) => naam === "wim",
    handelingen: { vasthouden: B.hengelVast(), inwerpen: B.inwerpen() } },
  // ---- drank (src/leven.js: in de rechterhand bij de heup, een slok of proosten; src/main.js: op de picknicktafel van 76 cm) ----
  // De grepen komen uit de recepten in drank-grepen.js (node tools/greepbank/test.cjs --maak <pad>).
  { pad: "drank/fristi.glb", naam: "Fristi-blikje 250 ml (Wim)", uitleg: "5,7 × 13,5 cm (gemeten), cilindergreep; src/main.js r.119 (picknicktafel), bellyboat.js (Wims drank), leven.js (slok/proost)",
    handelingen: { vasthouden: B.drankVast(), drinken: B.slok(false), proosten: B.slok(true), neerzetten: B.neerzetten({ rond: true }), openen: B.openen({ rond: true }) } },
  { pad: "drank/heineken-blik.glb", naam: "Heineken-blik 33 cl", uitleg: "6,0 × 11,5 cm (gemeten; een echt blik is 6,6 cm dik), cilindergreep; drinken en proosten zoals in src/leven.js",
    handelingen: { vasthouden: B.drankVast(), drinken: B.slok(false), proosten: B.slok(true), neerzetten: B.neerzetten({ rond: true }), openen: B.openen({ rond: true }) } },
  { pad: "drank/heineken-fles.glb", naam: "Heineken-flesje", uitleg: "6,0 × 23 cm (gemeten): om het lijf (cilindergreep), niet om de hals; bij een slok komt de hals op de lippen. src/leven.js r.40, main.js r.120. Openen: een kroonkurk gaat in het echt met een opener; hier ligt de hand om de dop",
    handelingen: { vasthouden: B.drankVast(), drinken: B.slokOpening(false, 1.45, { rond: true }), proosten: B.slokOpening(true, 1.45, { rond: true }), neerzetten: B.neerzetten({ rond: true }), openen: B.openen({ rond: true }) } },
  { pad: "drank/heineken-krat.glb", naam: "Heineken-krat (12 flesjes)", uitleg: "31 × 27 × 24 cm (gemeten in de greepbank), vol ± 12 kg: twee handen, de vingers door de handgaten (6,8 × 2,4 cm) in de korte kanten. Niet in src/",
    handelingen: { dragen: B.dragen(), neerzetten: B.neerzettenTwee(), "fles-pakken": B.flesPakken(), "erop-zitten": B.eropZitten() } },
  { pad: "drank/whisky.glb", naam: "Jack Daniel's fles", uitleg: "vierkante fles 7,9 × 23,5 cm (gemeten): de handpalm tegen een vlakke kant (net binnen de 8,5 cm die een hand omvat); de schroefdop met de andere hand. Niet in src/",
    // (rond: true = het voorwerp mag om zijn staande as draaien tot de pols recht staat; ook een vierkante fles houd je zo vast)
    handelingen: { vasthouden: B.voorHeup({ rond: true }), openen: B.openen({ rond: true, draai: 0.25 }), drinken: B.slokOpening(false, 1.5, { rond: true }), inschenken: B.inschenken(), proosten: B.slokOpening(true, 1.5, { rond: true }), neerzetten: B.neerzetten({ rond: true }) } },
  // Kronenbourg (zelf gebouwd, tools/drank/kronenbourg.py): twee flesjes en de kartonnen draagmand met zes flesjes
  { pad: "drank/kronenbourg-fles.glb", naam: "Kronenbourg-flesje 33 cl", uitleg: "6 × 21,5 cm, om het lijf (cilindergreep), niet om de hals; bij een slok komt de hals op de lippen. Nog niet in src/",
    handelingen: { vasthouden: B.voorHeup(), drinken: B.slokOpening(false, 1.45), proosten: B.slokOpening(true, 1.45), "voor je borst": B.voorBorst() } },
  { pad: "drank/kronenbourg-1664-fles.glb", naam: "Kronenbourg 1664-flesje 25 cl", uitleg: "5,7 × 19,6 cm, om het lijf (cilindergreep); bij een slok komt de hals op de lippen. Nog niet in src/",
    handelingen: { vasthouden: B.voorHeup(), drinken: B.slokOpening(false, 1.45), proosten: B.slokOpening(true, 1.45), "voor je borst": B.voorBorst() } },
  { pad: "drank/kronenbourg-panier.glb", naam: "Kronenbourg panier 6 × 33 cl", uitleg: "kartonnen draagmand 19 × 27 × 12 cm, vol ± 3,3 kg: één hand, drie vingers door het greepgat (6,8 × 2,8 cm: vier passen er niet door) en om de strook gekruld (knoop \"greep\", automatisch: draaggat), de arm langs het lijf. Nog niet in src/",
    handelingen: { "aan de hand": B.aanHengsel() } },
  // het bierblikje en het krat (sinds 1-12 in drank/, op ware grootte in het bestand: het spel schaalt ze niet meer, spul.vorm in src/hengel.js)
  { pad: "drank/blik.glb", naam: "Bierblikje", uitleg: "het spel maakt hem met spul.vorm(\"blik\") (src/hengel.js, src/main.js), zoals hij in het bestand staat (ware grootte, R1)",
    maak: async (scene) => { const b = (await visspullen(scene)).vorm("blik"); scene.add(b); return { item: b, extra: {} }; },
    handelingen: { vasthouden: B.drankVast(), drinken: B.slok(false), proosten: B.slok(true), neerzetten: B.neerzetten({ rond: true }) } },
  { pad: "drank/krat.glb", naam: "Bierkrat", uitleg: "spul.vorm(\"krat\") zoals in src/main.js (ware grootte in het bestand); twee handen in de handgaten van de korte kanten; leeg: omgekeerd om op te zitten",
    maak: async (scene) => { const k = (await visspullen(scene)).vorm("krat"); scene.add(k); return { item: k, extra: {} }; },
    handelingen: { dragen: B.dragen(), neerzetten: B.neerzettenTwee(), "erop-zitten": B.eropZitten({ omgekeerd: true }) } },
  // (lokaal 2-12) Nicoles oude schepnetje: src/nicolenet.js (dragen en scheppen op de hurken bij het zwembad); de grepen uit schepnet-grepen.js
  { pad: "spullen/schepnet.glb", naam: "Oud schepnetje (Nicole)", uitleg: "115 cm, beugel 36 cm, houten handvat (knoop greep). Vasthouden = dragen in de rechterhand naast de heup, het net naar voren; scheppen = op de hurken, twee handen op het handvat. src/nicolenet.js netStand",
    handelingen: { vasthouden: netHandeling("dragen"), scheppen: netHandeling("scheppen"), "scheppen vlak": netHandeling("scheppen vlak") } },
  // ---- de badmeester (1-12): fluitje en reddingsboei; de grepen uit badmeester-grepen.js; in het spel: src/badmeester.js (2-12) ----
  { pad: "zwembad/fluitje.glb", naam: "Badmeesterfluitje (rood, met koordje)", uitleg: "5,0 × 2,1 × 2,4 cm, ± 10 g: knijpgreep (duim en wijsvinger om de bol, knoop \"greep\"); fluiten: het mondstuk (knoop \"mond\") op het midden van de mond. In het spel: src/badmeester.js",
    handelingen: { vasthouden: { ...B.fluiten(), sleutel: [0], stap: (c) => B.fluiten().stap(c, 0) } /* in rust vóór het lijf, zoals bij fluiten t = 0 (2-12) */, fluiten: B.fluiten() } },
  { pad: "zwembad/reddingsboei.glb", naam: "Reddingsboei (van de vakantieboot, 60 cm)", uitleg: "60 cm buiten, 40 cm binnen, buis 10 cm, ± 2,5 kg, drijft: twee handen aan de buitenkant (knopen greep-rechts en greep-links). Gooien met twee handen (R18). In het spel: src/badmeester.js",
    handelingen: { dragen: B.dragen() } },
  // ---- spullen van 5-12 (wachtrij nr. 12-17), de grepen uit spullen-grepen.js; nog niet in src/ ----
  { pad: "spullen/marlboro-pakje.glb", naam: "Marlboro-pakje (20)", uitleg: "55 × 88 × 22 mm, ± 22 g, één hand; deksel = knoop \"deksel\" (scharnier achter, rotation.x negatief = open). Nog niet in src/",
    handelingen: { vasthouden: B.voorHeup(), "voor je borst": B.voorBorst(), neerzetten: B.neerzetten() } },
  { pad: "spullen/marlboro-slof.glb", naam: "Marlboro-slof (10 pakjes)", uitleg: "280 × 46 × 90 mm, ± 0,24 kg, één hand om het midden. Nog niet in src/",
    handelingen: { vasthouden: B.voorHeup(), "voor je borst": B.voorBorst() } },
  { pad: "spullen/tennisbal.glb", naam: "Tennisbal", uitleg: "⌀ 6,7 cm, 58 g: bolgreep in één hand; gooien met één hand (R18), bovenhands (de clip \"gooien\"; loslaten doet het spel). Nog niet in src/",
    handelingen: { vasthouden: B.voorHeup({ rond: true }), gooien: { ...B.inHand("gooien"), snelheid: 1.3, eenmalig: true } } },
  { pad: "eten/eierdoos.glb", naam: "Eierdoos met 6 eieren", uitleg: "157 × 69 × 106 mm dicht, ± 0,4 kg; plat houden: één hand naast de heup (draait om zijn as tot de pols recht staat) of twee handen voor het lijf; deksel = knoop \"deksel\", eieren = \"ei-1..6\" op \"plek-1..6\". Nog niet in src/",
    handelingen: { vasthouden: B.voorHeup({ rond: true }), dragen: B.dragen() } },
  { pad: "eten/jampot-leeg.glb", naam: "Jampot, leeg (370 ml)", uitleg: "⌀ 76 × 102 mm, ± 0,2 kg, cilindergreep om het lijf; deksel = knoop \"deksel\". Nog niet in src/",
    handelingen: { vasthouden: B.voorHeup({ rond: true }), "voor je borst": B.voorBorst(), neerzetten: B.neerzetten({ rond: true }) } },
  { pad: "eten/jampot-vol.glb", naam: "Jampot, vol (\"Jean et Nicole\")", uitleg: "⌀ 76 × 102 mm, ± 0,65 kg (337 ml jam), cilindergreep om het lijf. Nog niet in src/",
    handelingen: { vasthouden: B.voorHeup({ rond: true }), "voor je borst": B.voorBorst(), neerzetten: B.neerzetten({ rond: true }) } },
  // ---- tuingereedschap van 5-12 (wachtrij nr. 18-22), bouwsteen tools/bouwstenen/gereedschap.py, de grepen uit gereedschap-grepen.js; nog niet in src/ ----
  // Twee handen om de steel (knopen greep-achter en greep-voor), dwars voor het lijf. Een werkhouding (spitten, harken, scheppen, schoffelen) is er nog niet.
  { pad: "spullen/riek.glb", naam: "Riek (spitvork, 4 tanden)", uitleg: "126 cm, vork 18 × 28 cm, essen steel met T-handvat, 1,66 kg (Polet). Twee handen om de steel; neerzetten met twee handen (R18). Nog niet in src/",
    handelingen: { dragen: B.dragen(), neerzetten: B.neerzettenTwee() } },
  { pad: "spullen/schop.glb", naam: "Schop (spade, plat blad)", uitleg: "125 cm, blad 18 × 28 cm, essen steel met T-handvat, 1,98 kg (Polet). Twee handen om de steel. Nog niet in src/",
    handelingen: { dragen: B.dragen(), neerzetten: B.neerzettenTwee() } },
  { pad: "spullen/schep.glb", naam: "Schep (bol en puntig)", uitleg: "155 cm, blad 22 × 26,5 cm, bolsteel, 2,1 kg (Polet). Twee handen om de steel. Nog niet in src/",
    handelingen: { dragen: B.dragen(), neerzetten: B.neerzettenTwee() } },
  { pad: "spullen/hark.glb", naam: "Hark (12 tanden)", uitleg: "166 cm, kop 35 cm, essen steel, 1,22 kg (Polet). Twee handen om de steel. Nog niet in src/",
    handelingen: { dragen: B.dragen(), neerzetten: B.neerzettenTwee() } },
  { pad: "spullen/schoffel.glb", naam: "Schoffel (Hollandse duwschoffel)", uitleg: "173 cm, blad 16 × 5,2 cm, steel met bolletje, ± 0,9 kg. Twee handen om de steel. Nog niet in src/",
    handelingen: { dragen: B.dragen(), neerzetten: B.neerzettenTwee() } },
  // ---- groep D van 5-12 (wachtrij nr. 23, 25, 26), de grepen uit huis-grepen.js; nog niet in src/ ----
  { pad: "binnen/telefoon-hoorn.glb", naam: "Hoorn van de vaste telefoon (Socotel S63)", uitleg: "216 mm, ± 0,3 kg: één hand om de handgreep (knoop greep). Bellen: het oorstuk (knoop oor) plat tegen het oor, het spreekstuk (knoop mond) vóór de mond. Dezelfde hoorn zit als knoop \"hoorn\" in binnen/telefoon.glb (rustplek: knoop \"haak\"). Nog niet in src/",
    handelingen: { vasthouden: B.voorHeup(), bellen: B.hoornAanOor() } },
  { pad: "spullen/asbak.glb", naam: "Asbak (geel aardewerk, Ø 11 cm)", uitleg: "Ø 110 × 34 mm, ± 0,48 kg, drie rustplekjes (knopen rust-1..3). Eén hand om de rand. Nog niet in src/",
    handelingen: { vasthouden: B.voorHeup({ rond: true }), neerzetten: B.neerzetten({ rond: true }) } },
  { pad: "spullen/bloempot.glb", naam: "Bloempotje (bruin plastic, Ø 9 cm)", uitleg: "Ø 90 × 68 mm, ± 8 g, leeg; stapelbaar (knoop stapel: 15,8 mm hoger in het vorige). Eén hand om de pot. Nog niet in src/",
    handelingen: { vasthouden: B.voorHeup({ rond: true }), neerzetten: B.neerzetten({ rond: true }) } },
  // ---- groep E van 5-12 (wachtrij nr. 24), de grepen uit kledingrek-grepen.js; nog niet in src/ ----
  { pad: "kleding/kledingrek.glb", naam: "Rijdend kledingrek met spijkerbroeken", uitleg: "156 × 162 × 54 cm, stang 1,52 m op 1,61 m, 14 spijkerbroeken, 4 zwenkwielen Ø 75 mm, ± 21 kg. Niet tillen: duwen met twee handen om de staanders aan jouw kant (knopen greep-rechts en greep-links, ± 1,15 m hoog). Nog niet in src/",
    handelingen: { duwen: B.duwen(), "duwen (lopen)": B.duwen("lopen") } },
  // ---- Bobs lijst van 5-12 (asset manager, 8-12): visspullen, opslag, stroom en boot, drank. Automatische grepen (test.cjs --maak), behalve de wodka (recept in drank-grepen.js).
  //      Nog niet in src/: de hengelhandelingen (inwerpen, drillen) en het gebruik in het spel volgen in de vis-fase (PLAN.md).
  { pad: "hengels/westin-ul-183.glb", naam: "Ultralight-hengel 1,83 m (Westin W3 StreetStick UL)", uitleg: "183 cm, greep 36 cm; dragen aan de achterste greep. Molen: hengels/molen-1000.glb op knoop molenvoet",
    handelingen: { vasthouden: B.voorHeup({ rond: true }) } },
  { pad: "hengels/witvishengel-360.glb", naam: "Witvishengel (feeder) 3,60 m", uitleg: "360 cm, kurken greep 62 cm; dragen aan de greep. Molen: hengels/molen-3000.glb op knoop molenvoet",
    handelingen: { vasthouden: B.voorHeup({ rond: true }) } },
  { pad: "hengels/molen-1000.glb", naam: "Molen maat 1000", uitleg: "10 x 13 x 10 cm, ± 200 g: los in de hand",
    handelingen: { vasthouden: B.voorHeup({ rond: true }) } },
  { pad: "hengels/molen-3000.glb", naam: "Molen maat 3000", uitleg: "12 x 15 x 12 cm, ± 280 g: los in de hand",
    handelingen: { "aan de hand": B.aanHengsel() } },
  { pad: "hengels/reel-rond.glb", naam: "Ronde werpreel (6500-maat)", uitleg: "11 x 7 x 10 cm, ± 300 g: los in de hand",
    handelingen: { vasthouden: B.voorHeup({ rond: true }), "voor je borst": B.voorBorst() } },
  { pad: "hengels/reel-laag.glb", naam: "Laagprofiel-werpreel", uitleg: "10 x 5 x 10 cm, ± 200 g: los in de hand",
    handelingen: { vasthouden: B.voorHeup({ rond: true }), "voor je borst": B.voorBorst() } },
  { pad: "hengels/steigersteun.glb", naam: "Hengelsteun voor op de steiger", uitleg: "70 cm lang, ± 1,2 kg: in één hand aan de balk",
    handelingen: { dragen: B.dragen() } },
  { pad: "aas/shad-23-firetiger.glb", naam: "Grote shad 23 cm (firetiger)", uitleg: "23 cm op een jigkop van ± 40 g: tussen duim en vingers",
    handelingen: { vasthouden: B.voorHeup({ rond: true }) } },
  { pad: "aas/shad-23-wit.glb", naam: "Grote shad 23 cm (wit)", uitleg: "23 cm op een jigkop van ± 40 g: tussen duim en vingers",
    handelingen: { vasthouden: B.voorHeup({ rond: true }) } },
  { pad: "aas/kunstaasdoos-groot.glb", naam: "Kunstaasdoos groot (shads en spinners)", uitleg: "36 x 24 x 4,6 cm, ± 0,8 kg: plat in één hand of voor de borst",
    handelingen: { dragen: B.dragen() } },
  { pad: "aas/kunstaasdoos-klein.glb", naam: "Kunstaasdoos klein (pluggen en spinners)", uitleg: "29 x 20 x 4,4 cm, ± 0,5 kg: plat in één hand of voor de borst",
    handelingen: { dragen: B.dragen() } },
  { pad: "spullen/vistas-schouder.glb", naam: "Schoudertas voor kunstaas", uitleg: "38 x 26 x 22 cm: aan het handvat",
    handelingen: { dragen: B.dragen() } },
  { pad: "spullen/vistas-eva.glb", naam: "Waterdichte EVA-tas", uitleg: "50 x 30 x 35 cm: aan het handvat",
    handelingen: { "aan de hand": B.aanHengsel() } },
  { pad: "spullen/leefnet-opgevouwen.glb", naam: "Leefnet (opgevouwen)", uitleg: "ringen ⌀ 45 cm op elkaar, ± 1 kg: aan de bovenste ring",
    handelingen: { dragen: B.dragen() } },
  { pad: "kleding/meervalhandschoen.glb", naam: "Meervalhandschoen (los)", uitleg: "rechterhand, 26 cm met boord: aan de boord vastpakken",
    handelingen: { vasthouden: B.voorHeup({ rond: true }) } },
  { pad: "spullen/samla-45l.glb", naam: "IKEA SAMLA 45 l met deksel", uitleg: "57 x 39 x 28 cm, vol ± 10 kg: twee handen in de greep-panelen",
    handelingen: { "aan de hand": B.aanHengsel() } },
  { pad: "spullen/samla-22l.glb", naam: "IKEA SAMLA 22 l met deksel", uitleg: "39 x 28 x 28 cm, vol ± 6 kg: twee handen",
    handelingen: { "aan de hand": B.aanHengsel() } },
  { pad: "kleding/regenjas.glb", naam: "Regenjas aan een hanger", uitleg: "82 cm lang, aan het haakje van de hanger",
    handelingen: { vasthouden: B.voorHeup({ rond: true }) } },
  { pad: "elektronica/stekkerdoos-6.glb", naam: "Stekkerdoos 6-voudig (type E)", uitleg: "41 x 4 x 5,6 cm + snoer: in één hand",
    handelingen: { "aan de hand": B.aanHengsel() } },
  { pad: "elektronica/accu-lifepo4-100ah.glb", naam: "Lithium-accu 12,8 V 100 Ah", uitleg: "33 x 21,5 x 17 cm, ± 11 kg: aan de draaglussen, met twee handen",
    handelingen: { dragen: B.dragen() } },
  { pad: "elektronica/acculader.glb", naam: "Acculader voor in de boot", uitleg: "19,5 x 8,6 x 6 cm + kabels: in één hand",
    handelingen: { vasthouden: B.voorHeup({ rond: true }) } },
  { pad: "bootspul/scotty-ballmount.glb", naam: "Scotty ball mount met gear head", uitleg: "24 cm hoog: in één hand",
    handelingen: { vasthouden: B.voorHeup({ rond: true }), "voor je borst": B.voorBorst() } },
  { pad: "bootspul/scotty-blok.glb", naam: "Scotty-houder (zij- en dekmontage)", uitleg: "7,6 x 4,5 x 5,1 cm: in één hand",
    handelingen: { vasthouden: B.voorHeup({ rond: true }), "voor je borst": B.voorBorst() } },
  { pad: "bootspul/scotty-telefoonhouder.glb", naam: "Scotty-telefoonhouder", uitleg: "25 cm hoog: in één hand",
    handelingen: { vasthouden: B.voorHeup({ rond: true }), "voor je borst": B.voorBorst() } },
  { pad: "elektronica/garmin-striker-4.glb", naam: "Garmin STRIKER 4 (strepenkijker)", uitleg: "9,2 x 15,1 x 4,3 cm op de beugel: in één hand of voor de borst",
    handelingen: { "aan de hand": B.aanHengsel() } },
  { pad: "elektronica/garmin-echomap-uhd2-93sv.glb", naam: "Garmin ECHOMAP UHD2 93sv", uitleg: "26,4 x 16,6 cm op de beugel: in één hand of voor de borst",
    handelingen: { dragen: B.dragen() } },
  { pad: "drank/wodka.glb", naam: "Fles wodka 70 cl", uitleg: "ronde fles 7,6 x 29 cm (recept in drank-grepen.js zoals de whisky): om het lijf, de schroefdop met de andere hand. Niet in src/",
    handelingen: { vasthouden: B.voorHeup({ rond: true }), openen: B.openen({ rond: true, draai: 0.25 }), drinken: B.slokOpening(false, 1.5, { rond: true }), inschenken: B.inschenken(), proosten: B.slokOpening(true, 1.5, { rond: true }), neerzetten: B.neerzetten({ rond: true }) } },
];
// ---- vissen (2-12, regel R29): elke vis die je vangt en vasthoudt, met de houdingen die echte vissers gebruiken ----
// voorBorst = horizontaal voor de borst, een handpalm onder de kop en een onder de buik; lippen = horizontaal, de duim in de bek en
// de andere hand onder de buik; aanDeBek = hangend aan de duim in de bek. Welke houding het spel bij welke lengte kiest:
// assets/grepen.json "vissen". De grepen: vis-grepen.js (node tools/greepbank/test.cjs --maak vis/meerval.glb,…).
export const VISSEN = [
  { pad: "vis/meerval.glb", naam: "Meerval (1 m in het bestand)", houdingen: ["voorBorst"] },   // lippen/aan de bek: de bek van het model is dicht (de duim zou erin steken)
  { pad: "vis/karper.glb", naam: "Karper (75 cm)", houdingen: ["voorBorst"] },
  { pad: "vis/brasem.glb", naam: "Brasem (36 cm)", houdingen: ["voorBorst"] },
  { pad: "vis/snoekbaars.glb", naam: "Snoekbaars (55 cm; ook de barbeel)", houdingen: ["voorBorst"] },
  { pad: "vis/blackbass.glb", naam: "Blackbass (ultralight)", houdingen: ["aanDeBek", "voorBorst"] },   // lippen (duim in de bek + hand onder de buik): de pols kwam steeds over zijn grens (2-12)
];
const VISHANDELING = { voorBorst: "voor je borst", lippen: "lippen", aanDeBek: "aan de bek" };
// een vis heeft een skelet: kloon hem zoals het spel (SkeletonUtils.clone, src/spullen.js), anders hangt de huid aan de botten van het origineel
const visBron = {}, maakVis = (pad) => async (scene) => { const g = await (visBron[pad] ??= glbLader.loadAsync(`../assets/${pad}`)); const { SkeletonUtils } = await import("../../lib/three-addons.js");
  const o = SkeletonUtils.clone(g.scene); scene.add(o); o.updateMatrixWorld(true); o.traverse((x) => { if (x.isSkinnedMesh) { x.skeleton.update(); x.frustumCulled = false; } }); return { item: o, extra: {} }; };
for (const v of VISSEN) VOORWERPEN.push({ pad: v.pad, naam: v.naam, maak: maakVis(v.pad), uitleg: "src/spullen.js (zwembad, S16) en src/ultralight.js (landen): zetVis in src/grepen.js legt de vis, de handen gaan erop met de grepen",
  handelingen: Object.fromEntries(v.houdingen.map((h) => [VISHANDELING[h], B.visVast(VISHANDELING[h])])) });
/** Handelingen voor elk ander voorwerp (uit de catalogus). */
// (vasthouden: het voorwerp draait om zijn staande as tot de pols recht staat; aan de hand: het hangt loodrecht naast het been, vrij van het lijf)
export const ALGEMEEN = { vasthouden: B.voorHeup({ rond: true }), "aan de hand": B.aanHengsel(), "voor je borst": B.voorBorst(), dragen: B.dragen() };
export const PERSONAGES = ["paul", "bob", "dave", "wim"];
export const NAMEN = { paul: "Paul", bob: "Bob", dave: "Dave", wim: "Wim" };
/** De referentiehand: de grepen in grepen.json zijn op deze hand gemaakt; voor de andere handen gaan de vingers vanzelf mee. */
export const REFERENTIE = "paul";
