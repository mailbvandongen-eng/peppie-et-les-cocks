// Nicole en het oude schepnetje (Paul, lokaal 2-12): "als Nicole vissen in het zwembad ziet zwemmen wordt ze helemaal gek. Ze gaat
// proberen de vissen te vangen met een heel oud netje en het lukt haar niet."
// Zwemmen er vissen in het zwembad (src/spullen.js zwembad, S16) en is Nicole in de buurt, dan ziet ze ze na een paar tellen. Ze schrikt,
// rent naar het netje (assets/spullen/schepnet.glb; het staat tegen de gevel van het lage bakstenen gebouw, links van de koelkast), rent
// ermee naar de huiskant van het bad, gaat op haar hurken op de tegelrand zitten en schept met wilde, haastige halen naar de dichtstbijzijnde
// vis. Het lukt bijna nooit (alleen bij te veel vissen soms wel, Bob 3-12): elke vis die het net nadert schiet weg, het net komt leeg boven. Tussendoor schudt ze nee, roept ze iets in de chat
// (W.zeg, zoals Jan in de steigertalk) en zoekt ze een nieuw plekje langs de rand. Na een tijdje geeft ze het op, zet het netje terug tegen
// de muur en gaat verder met wat ze deed (src/bewoners.js). Instellingen: assets/gedrag.json "spullen/schepnet.glb".nicole.
// De handen liggen op het handvat met de grepen uit de greepbank (assets/grepen.json, recept tools/greepbank/schepnet-grepen.js, R29);
// de stand van het net (netStand) is dezelfde in het spel en in de greepbank (tools/greepbank/voorwerpen.js).
// (Bob 6-12) De dikke pad (src/pad.js) springt overdag soms zelf in het bad. Dan haalt Nicole hem er op dezelfde manier uit: netje pakken, op de
// hurken aan de rand, scheppen. Een pad is traag: binnen een paar halen heeft ze hem. Ze draagt hem in het net naar het gras tussen het bad en
// het gebouw, zet hem daar neer en brengt het netje terug. Zonder woorden (geen nieuwe zinnen in de chat). Instellingen: "pad_kans", "pad_ziet_s".
import * as THREE from "three";
import { V, tussen, bereik, kies, glad, kortsteHoek, afstandXZ } from "./wiskunde.js";
import { laadGlb } from "./lader.js";

const NET = "spullen/schepnet.glb";
const UP = V(0, 1, 0);
/** Een waarde langs sleutels [[u, waarde], ...] (u 0..1), glad tussen de sleutels. */
const sleutel = (u, l) => { for (let i = 1; i < l.length; i++) if (u <= l[i][0]) { const [u0, a] = l[i - 1], [u1, b] = l[i]; return a + (b - a) * glad((u - u0) / Math.max(1e-6, u1 - u0)); } return l[l.length - 1][1]; };

/** De steel in de assen van het netje: p = midden van het houten handvat (knoop "greep"), a = langs de steel naar het eind, kop = midden van de beugel. */
export function netAs(item) {
  if (item.userData.netAs) return item.userData.netAs;
  item.updateMatrixWorld(true); const inv = item.matrixWorld.clone().invert(), k = item.getObjectByName("greep"), b = item.getObjectByName("beugel-midden");
  const q = item.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(k.getWorldQuaternion(new THREE.Quaternion()));
  return (item.userData.netAs = { p: k.getWorldPosition(V()).applyMatrix4(inv), a: V(1, 0, 0).applyQuaternion(q).normalize(), kop: b.getWorldPosition(V()).applyMatrix4(inv) });
}
/** Een greep uit de hoekpunten van het netje (assen van het netje), voor de controle op de rand en de vloer. */
function netPunten(item, n = 400) {
  if (item.userData.netPunten) return item.userData.netPunten;
  item.updateMatrixWorld(true); const inv = item.matrixWorld.clone().invert(), l = [], v = V();
  item.traverse((o) => { if (!o.isMesh) return; const P = o.geometry.attributes.position, M = inv.clone().multiply(o.matrixWorld), stap = Math.max(1, Math.floor(P.count / n)); for (let i = 0; i < P.count; i += stap) l.push(v.fromBufferAttribute(P, i).applyMatrix4(M).clone()); });
  return (item.userData.netPunten = l);
}
const _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion();
/**
 * Leg het netje (in de wereld; zijn ouder is de scene) zo dat het punt tt m langs de steel (vanaf het midden van het handvat, + = naar het eind)
 * op wereldpunt hand ligt, de steel van daar naar het net in richting d wijst, en de beugel niet om de steel gekanteld is (zijn dwarsas horizontaal).
 */
function legNet(item, hand, d, tt = 0) {
  const { p, a } = netAs(item), na = a.clone().negate(), z0 = V(0, 0, 1).addScaledVector(na, -na.z).normalize(), b0 = V().crossVectors(z0, na);
  const dn = d.clone().normalize(), zw = V().crossVectors(UP, dn); if (zw.lengthSq() < 1e-6) zw.set(1, 0, 0); zw.normalize(); const bw = V().crossVectors(zw, dn);
  _m1.makeBasis(na, b0, z0); _m2.makeBasis(dn, bw, zw); _q.setFromRotationMatrix(_m2.multiply(_m1.transpose()));
  item.quaternion.copy(_q); item.position.copy(hand).sub(p.clone().addScaledVector(a, tt).applyQuaternion(_q)); item.updateMatrixWorld(true);
}
/** De slinger (Bob 5-12): duur (s), en bij welk deel (0..1) de vis het net uit vliegt. */
const WORP = { duur: 1.0, los: 0.7 };
/** Hoe lang één haal duurt (s) als het gedrag niets zegt. */
export const HAAL = 1.4;
/** Waar de hand op de steel zit (m vanaf het midden van het handvat): achter (rechts, bij het eind). */
export const STEEL = { achter: 0.13 };
/**
 * De stand van het netje bij iemand (Nicole in het spel; in de greepbank ook de Cocks). g = de groep van het personage, m = zijn mens
 * (src/mensen.js). soort "dragen": in de rechterhand naast de heup, het net naar voren en iets omhoog. soort "scheppen" (op de hurken,
 * één hand): t = tijd in de haal (0..o.duur): opzwaaien, het net schuin het water in, een haastige veeg opzij (o.gier0 → o.gier1, rad;
 * + = naar rechts), en weer omhoog. o.diep = hoe steil de steel in het water gaat (rad onder de horizon). Geeft de richting van de ellebogen.
 */
function netStand(g, m, item, soort, t = 0, o = {}) {
  const y = g.rotation.y, f = V(Math.sin(y), 0, Math.cos(y)), r = V(-Math.cos(y), 0, Math.sin(y)), h = m.plek("DEF-hips").clone();
  const richting = (e, gier) => f.clone().multiplyScalar(Math.cos(gier)).addScaledVector(r, Math.sin(gier)).multiplyScalar(Math.cos(e)).addScaledVector(UP, Math.sin(e));
  // (Bob 5-12) "zwaaien" (t = u, 0..1): de slinger. Het net gaat eerst opzij naar achteren (rechts), dan zwiept het laag-vóór langs naar voren en
  // omhoog; bij u = WORP.los staat het net schuin vóór haar omhoog en vliegt de vis eruit. De pols blijft bij de heup en de borst (niet boven het hoofd).
  if (soort === "zwaaien") { const u = Math.min(1, Math.max(0, t));
    const gier = sleutel(u, [[0, -0.12], [0.35, 1.2], [0.72, 0.05], [1, -0.2]]), e = sleutel(u, [[0, 0.3], [0.35, 0.12], [0.72, 0.6], [1, 0.45]]);
    legNet(item, h.addScaledVector(r, sleutel(u, [[0, 0.25], [0.35, 0.36], [0.72, 0.16], [1, 0.12]])).addScaledVector(f, sleutel(u, [[0, 0.14], [0.35, -0.16], [0.72, 0.3], [1, 0.32]])).addScaledVector(UP, sleutel(u, [[0, 0.02], [0.35, 0.08], [0.72, 0.3], [1, 0.26]])), richting(e, gier), STEEL.achter);
    return { R: V(0, -1, 0).addScaledVector(r, 0.6).addScaledVector(f, -0.2), L: V(0, -1, 0).addScaledVector(r, -0.6) }; }
  if (soort === "dragen") { legNet(item, h.addScaledVector(r, 0.25).addScaledVector(f, 0.14).addScaledVector(UP, 0.02), richting(0.3, -0.12), STEEL.achter);
    return { R: V(0, -1, 0).addScaledVector(r, 0.5).addScaledVector(f, -0.3), L: V(0, -1, 0).addScaledVector(r, -0.6) }; }
  // op de hurken leunt het lijf ver naar voren en staan de knieën vóór de heup: de handen vóór de knieën (gemeten op de knieën zelf, niet vanaf de heup),
  // de steel steil naar beneden over de rand (Nicole hurkt vlak bij de rand)
  const knie = m.plek("DEF-shinL").clone().add(m.plek("DEF-shinR")).multiplyScalar(0.5).setY(Math.max(m.plek("DEF-shinL").y, m.plek("DEF-shinR").y));
  const u = Math.min(1, Math.max(0, t / (o.duur ?? HAAL))), diep = o.diep ?? 1.0;
  const e = sleutel(u, [[0, -0.7], [0.2, -0.62], [0.42, -diep], [0.75, -diep * 0.97], [1, -0.7]]);
  const gier = sleutel(u, [[0, 0], [0.3, o.gier0 ?? 0], [0.8, o.gier1 ?? 0], [1, (o.gier1 ?? 0) * 0.5]]);
  const op = sleutel(u, [[0, 0.14], [0.2, 0.2], [0.42, 0.04], [0.75, 0.06], [1, 0.14]]);
  legNet(item, knie.addScaledVector(r, 0.0 + 0.18 * gier).addScaledVector(f, 0.2 + (o.voor ?? 0)).addScaledVector(UP, op - (o.laag ?? 0) * Math.min(1, u * 3) * Math.min(1, (1 - u) * 4)), richting(e, gier * 0.4), STEEL.achter);   // de veeg: de handen schuiven opzij, de steel draait maar een beetje mee (anders kan de pols niet mee)
  return { R: V(0, -1, 0).addScaledVector(r, 0.8) };   // één hand: de linker blijft op de knie (met twee handen kwam de linkeronderarm over zijn grens)
}
/** Voor de greepbank: een handeling met deze stand (c = { m, g, item }, zoals in tools/greepbank/handelingen.js). */
export const netHandeling = (soort) => soort === "dragen" ? { duur: 2.5, clip: "staan", modus: "wereld", trek: false, volg: false, stap: (c) => netStand(c.g, c.m, c.item, "dragen") }
  : { duur: HAAL, clip: "hurken", modus: "wereld", trek: false, volg: false, sleutel: [HAAL * 0.2, HAAL * 0.42, HAAL * 0.75], stap: (c, t) => netStand(c.g, c.m, c.item, "scheppen", t, soort === "scheppen vlak" ? { gier0: -0.5, gier1: 0.5, diep: 0.8, voor: 0.04 } : { gier0: -0.5, gier1: 0.5, voor: 0.04 }) };   // de uiterste veeg (± 0,5) en de verste handen (4 cm) van het spel; "scheppen vlak": zo vlak als het spel de steel zet als hij anders de rand raakt

const ZIET = ["Vissen! Er zwemmen vissen in mijn zwembad!", "Wat?! Wie heeft er vissen in het zwembad gedaan?", "Kijk nou! Vissen! Wacht maar, die krijg ik wel."];
const MIS = ["Hè! Bijna!", "Kom hier, jij!", "Ah nee, weer weg!", "Hoe kán dat nou?!", "Blijf liggen, stom beest!", "Dit netje deugt ook niks meer.", "Er zit natuurlijk een gat in.", "Pak je! Pak je! ... Nee."];
const HEBBES = ["Hebbes! Eruit jij.", "Eindelijk! Eén minder.", "Zie je wel, Jan? Het kán wel.", "Ha! Terug naar de rivier, jij."];
const OP = ["Laat ook maar. Stomme vissen.", "Ik geef het op. Jan, dit is jouw schuld!", "Pff. Morgen vang ik ze wel."];

/**
 * Maak het gedrag. nicole = { g, m } (src/main.js mens("nicole")); dom = het domein; W = de wereld (zwembad in W.spullen.zwembad, W.houd,
 * W.zeg, W.gedrag, W.vloerLoper, W.magLoper, W.vloer); kippen.mag = waar je mag lopen; geluid.plons. Geeft { stap(dt), heeft(w), N }:
 * heeft(w) = true zolang Nicole met het netje bezig is (dan doet src/bewoners.js niets met haar behalve haar beweging afspelen).
 * stap(dt) na W.bewoners.stap (dan is haar beweging al afgespeeld en kunnen de armen naar het netje).
 */
export async function maakNicoleNet({ scene, dom, W, nicole, kippen, geluid }) {
  const net = (await laadGlb(NET)).scene;
  net.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); net.name = "schepnet"; scene.add(net);
  const G = () => W.gedrag?.[NET]?.nicole ?? {}, ZB = dom.zwembad, waterY = ZB.y - 0.12, BIN = { x0: ZB.x - ZB.b / 2 + 0.1, x1: ZB.x + ZB.b / 2 - 0.1, z0: ZB.z - ZB.d / 2 + 0.1, z1: ZB.z + ZB.d / 2 - 0.1 };
  const w = nicole, L = (x, z) => dom.wereld(x, 0, z), richtingL = (x, z) => dom.wereld(x, 0, z).sub(dom.wereld(0, 0, 0)).normalize(), yawL = (x, z) => { const d = richtingL(x, z); return Math.atan2(d.x, d.z); };
  const grond = (x, z, yaw = null) => W.vloerLoper(x, z, null, yaw == null ? 0.22 : 0.25, yaw), mag = (x, z) => kippen.mag(x, z) && W.magLoper(x, z, null, 0.3);

  // ---- de rustplek: tegen de gevel van het lage gebouw (domein.js: gevel op z = 0, x 4,1–15,2), tussen het tegelpaadje (x 8,0) en het linkerluik
  // van het raam op x 10,4 (luik 9,28–9,75; daaronder raakte de steel het luik): op x 8,75, de steel tegen de muur, de beugel op het gras ----
  const RUST = { x: 8.75, leun: 0.27 };
  function legRust() {
    const up = UP.clone().multiplyScalar(Math.cos(RUST.leun)).add(richtingL(0, -1).multiplyScalar(Math.sin(RUST.leun)));   // het eind van de steel omhoog, naar de muur
    legNet(net, L(RUST.x, 0.6).setY(1), up.clone().negate(), 0);   // d = van de steel naar het net: omlaag
    // op de grond en met het eind tegen de muur: gemeten op de punten van het model
    const P = netPunten(net).map((p) => dom.lokaal(p.clone().applyMatrix4(net.matrixWorld)));
    const zMin = Math.min(...P.map((p) => p.z)), onder = P.reduce((a, p) => (p.y < a.y ? p : a), P[0]);
    const dz = 0.015 - zMin, vloer = W.vloer(...(() => { const q = dom.wereld(onder.x, 0, onder.z + dz); return [q.x, q.z]; })());
    net.position.add(richtingL(0, 1).multiplyScalar(dz)).add(V(0, vloer + 0.003 - onder.y, 0)); net.updateMatrixWorld(true);
  }
  legRust(); const rustPos = net.position.clone(), rustQ = net.quaternion.clone();
  const pakPlek = () => ({ x: RUST.x - 0.22, z: 0.62 }), yawMuur = yawL(0, -1), yawBad = yawL(0, 1);

  /** Ligt het netje ergens in de tegelrand, de wand of de bodem van het bad (of onder de vloer)? Geeft hoe diep (m), 0 = nergens. */
  const raak = () => { let rand = 0, bodem = 0; for (const q of netPunten(net)) { const p = dom.lokaal(q.clone().applyMatrix4(net.matrixWorld)), inWater = p.x > BIN.x0 && p.x < BIN.x1 && p.z > BIN.z0 && p.z < BIN.z1;
    if (inWater) bodem = Math.max(bodem, ZB.y - 1.45 - p.y); else if (p.x > ZB.x - ZB.b / 2 - 1.8 && p.x < ZB.x + ZB.b / 2 + 1.8 && p.z > ZB.z - ZB.d / 2 - 1.8 && p.z < ZB.z + ZB.d / 2 + 1.8) rand = Math.max(rand, ZB.y - 0.005 - p.y); }
    return { rand, bodem }; };
  const inRand = () => { const x = raak(); return Math.max(x.rand, x.bodem); };

  // ---- de toestand ----
  const N = { fase: "rust", t: 0, zie: 0, wacht: bereik(G().opnieuw_s, 180) * 0.25, probeer: 0, haal: null, praat: 0, doel: null, vlucht: new Map(), y: 0 };
  const zeg = (l) => { if (N.praat > 0) return; W.zeg?.("Nicole", kies(l)); N.praat = bereik(G().praat_s, 7); };
  const fase = (f) => { N.fase = f; N.t = 0; };
  /** (6-12) Ligt dit punt (wereld) in het water van het bad (10 cm marge)? Sinds je het bad in kunt lopen (trap, zwemmen) laat W.magLoper dat toe; Nicole loopt er nooit in. */
  const inBadW = (x, z) => { const q = dom.lokaal(V(x, 0, z)); return Math.abs(q.x - ZB.x) < ZB.b / 2 + 0.1 && Math.abs(q.z - ZB.z) < ZB.d / 2 + 0.1; };
  function loopNaar(doel, snel, dt) {
    const p = w.g.position, dx = doel.x - p.x, dz = doel.z - p.z, l = Math.hypot(dx, dz); if (l < 0.12) { p.y = grond(p.x, p.z); return true; }
    const s = Math.min(l, snel * dt), nx = p.x + (dx / l) * s, nz = p.z + (dz / l) * s; if (mag(nx, nz) && !inBadW(nx, nz)) { p.x = nx; p.z = nz; } else { p.y = grond(p.x, p.z); return true; }
    let d = kortsteHoek(Math.atan2(dx, dz) - w.g.rotation.y); w.g.rotation.y += d * Math.min(1, dt * 6); p.y = grond(p.x, p.z, w.g.rotation.y); return false;
  }
  /** Een klein stapje naar of van de rand (lokaal z), zonder te lopen: op de hurken schuift ze naar 24 cm van de rand, staand blijft ze op 36 cm. */
  const schuif = (afstand, dt) => { const p = dom.lokaal(w.g.position.clone()), z = ZB.z - ZB.d / 2 - afstand, dz = Math.max(-0.5 * dt, Math.min(0.5 * dt, z - p.z)); if (Math.abs(dz) < 1e-4) return; const q = dom.wereld(p.x, 0, p.z + dz); w.g.position.set(q.x, grond(q.x, q.z, w.g.rotation.y), q.z); };
  // ---- de voeten op de hurken (Paul/coördinator 2-12: "ze zweeft naast het bad"): de hurkbeweging zet de achterste voet 5 cm boven de grond en de
  // voorste stak 26 cm vóór haar uit, over de rand. Hier: beide zolen óp W.vloer (het lijf zo dat geen voet erdoor gaat, de andere voet met
  // beensturing omlaag, de voet zelf houdt zijn stand) en ze schuift zo ver terug dat haar zool 8 cm vóór de rand blijft. ----
  const _v = V(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(); let zoolIdx = null;
  /** De zolen: per voet het onderste 35 % van de huidpunten van voet en tenen in de rusthouding, langs de as van de voeten naar het hoofd, over alle
   *  zichtbare stukken huid samen (precies zoals de waakhond, tools/waakhond/pagina.js huidInfo): niet de wreef of de neus van de schoen. */
  const maakZolen = () => { const v = V(), hoofd = V(), vm = V(), alle = []; let nh = 0, nv = 0;
    w.m.object.traverseVisible((mesh) => { if (!mesh.isSkinnedMesh) return; const P = mesh.geometry.attributes.position, SI = mesh.geometry.attributes.skinIndex, SW = mesh.geometry.attributes.skinWeight, bn = mesh.skeleton.bones.map((b) => b.name);
      for (let i = 0; i < P.count; i++) { let bj = 0, bw = -1; for (let j = 0; j < 4; j++) { const g = SW.getComponent(i, j); if (g > bw) { bw = g; bj = SI.getComponent(i, j); } } const b = bn[bj] ?? "";
        v.fromBufferAttribute(P, i).applyMatrix4(mesh.bindMatrix); if (/head/.test(b)) { hoofd.add(v); nh++; } if (/foot|toe/.test(b)) { vm.add(v); nv++; alle.push({ mesh, i, b, p: v.clone() }); } } });
    const as = hoofd.divideScalar(Math.max(1, nh)).sub(vm.divideScalar(Math.max(1, nv))).normalize(), uit = {};
    for (const k of ["L", "R"]) { const l = alle.filter((a) => a.b.endsWith(k)).map((a) => [a, a.p.dot(as)]).sort((a, b) => a[1] - b[1]); uit[k] = l.slice(0, Math.max(20, Math.ceil(l.length * 0.35))).map((x) => x[0]); }
    return uit; };
  /** De zoolpunten van voet k (L/R) in de wereld, zoals de beweging ze nu zet. */
  const voetPunten = (k) => { w.g.updateMatrixWorld(true);   // de groep zelf ook: na een nieuwe hoogte is zijn matrix anders nog die van het vorige beeld
    zoolIdx ??= maakZolen(); const gezien = new Set();
    for (const a of zoolIdx[k]) if (!gezien.has(a.mesh)) { gezien.add(a.mesh); a.mesh.skeleton.update(); }   // de huid volgt de botten pas na skeleton.update()
    return zoolIdx[k].map((a) => a.mesh.getVertexPosition(a.i, _v).applyMatrix4(a.mesh.matrixWorld).clone()); };
  const zool = (k) => voetPunten(k).reduce((a, p) => (!a || p.y < a.y ? p : a), null);
  /** Draai bot b (wereld) zodat de richting van zijn kind (van → naar) meedraait. */
  const draaiBot = (b, van, naar) => { _q1.setFromUnitVectors(van.clone().normalize(), naar.clone().normalize()); b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(_q2);
    const wq = _q2.clone().multiply(b.quaternion); b.quaternion.copy(_q2.invert().multiply(_q1.multiply(wq))); b.updateWorldMatrix(false, true); };
  /** Beensturing: de enkel van been k dy omhoog (- = omlaag), de knie blijft naar dezelfde kant gebogen, de voet houdt zijn stand in de wereld. */
  const been = (k, dy) => { const o = (n) => w.m.object.getObjectByName(n), A = o("DEF-thigh" + k), B = o("DEF-shin" + k), C = o("DEF-foot" + k); if (!A || !B || !C) return;
    w.g.updateMatrixWorld(true); const qC = C.getWorldQuaternion(new THREE.Quaternion()), a = A.getWorldPosition(V()), b = B.getWorldPosition(V()), c = C.getWorldPosition(V());
    const la = a.distanceTo(b), lb = b.distanceTo(c), doel = c.clone().add(V(0, dy, 0)), naar = doel.clone().sub(a), d = Math.min(la + lb - 1e-3, Math.max(Math.abs(la - lb) + 1e-3, naar.length())), n = naar.normalize();
    const buig = b.clone().sub(a.clone().add(c).multiplyScalar(0.5)), p = buig.addScaledVector(n, -buig.dot(n)).normalize(), hoek = Math.acos(Math.min(1, Math.max(-1, (la * la + d * d - lb * lb) / (2 * la * d))));
    draaiBot(A, b.clone().sub(a), a.clone().addScaledVector(n, la * Math.cos(hoek)).addScaledVector(p, la * Math.sin(hoek)).sub(a));
    B.getWorldPosition(b); C.getWorldPosition(c); draaiBot(B, c.clone().sub(b), doel.clone().sub(b));
    C.parent.updateWorldMatrix(true, false); C.quaternion.copy(C.parent.getWorldQuaternion(_q2).invert().multiply(qC)); C.updateWorldMatrix(false, true); };
  /** Beide voeten op de tegels, niet over de rand. Geeft hoe ver haar tenen vóór haar uitsteken (m, naar het water). */
  function voetenOpVloer() {
    const z = { L: zool("L"), R: zool("R") }; if (!z.L || !z.R) return 0.3;
    const d = { L: W.vloer(z.L.x, z.L.z) - z.L.y, R: W.vloer(z.R.x, z.R.z) - z.R.y }, s = Math.max(d.L, d.R);   // s: zoveel moet het lijf omhoog (- = omlaag) zodat geen voet erdoor gaat
    w.g.position.y += s; w.g.updateMatrixWorld(true);
    for (const k of ["L", "R"]) if (s - d[k] > 0.004) been(k, -(s - d[k]));   // de voet die nu boven de vloer hangt, omlaag
    const o = dom.lokaal(w.g.position.clone()).z; let ver = 0; for (const k of ["L", "R"]) for (const p of voetPunten(k)) ver = Math.max(ver, dom.lokaal(p).z - o);
    return ver;
  }
  const draai = (yaw, dt) => { let d = kortsteHoek(yaw - w.g.rotation.y); w.g.rotation.y += d * Math.min(1, dt * 6); };
  const vissen = () => (W.spullen?.zwembad?.vissen ?? []).filter((v) => v.g);
  /** De plek op de tegelrand aan de huiskant, recht voor de dichtstbijzijnde vis (voeten 30 cm van de rand; niet bij de trap, niet bij de rol). */
  const padIn = () => !!W.pad?.inBad;
  const randPlek = () => { if (N.prooi === "pad") { if (!padIn()) return null; const q = W.pad.lokaal; return { x: Math.min(ZB.x + ZB.b / 2 - 0.9, Math.max(ZB.x - ZB.b / 2 + 2.0, q.x)), z: ZB.z - ZB.d / 2 - 0.36, pad: true }; }
    const p = dom.lokaal(w.g.position.clone()), l = vissen(); if (!l.length) return null;
    const v = l.reduce((a, x) => (afstandXZ(x.g.position, p) < afstandXZ(a.g.position, p) ? x : a), l[0]);
    return { x: Math.min(ZB.x + ZB.b / 2 - 0.9, Math.max(ZB.x - ZB.b / 2 + 2.0, v.g.position.x + tussen(-0.3, 0.3))), z: ZB.z - ZB.d / 2 - 0.36, vis: v }; };   // 36 cm van de rand: staand komt haar voorste voet niet over de rand
  const houd = (handeling, buig) => W.houd(w.m, net, NET, handeling, { modus: "wereld", trek: false, volg: false, buig });
  const terug = () => { net.position.copy(rustPos); net.quaternion.copy(rustQ); net.updateMatrixWorld(true); };
  const klaar = () => { N.buit?.g?.removeFromParent(); N.buit = null; if (N.vlieg && N.vlieg.D?.soort === "gras") { N.vlieg.v.g?.removeFromParent(); N.vlieg = null; }   /* wat nog op het gras zou belanden, ruimt niemand op: weg */ N.worp = null; N.route = null; N.kant = false; N.raap = null; if (N.padNet) laatPadLos(); terug(); N.vlucht.clear(); const pad = N.prooi === "pad"; N.prooi = null; W.pad?.wand?.(undefined); fase("rust"); N.wacht = pad ? 3 : bereik(G().opnieuw_s, 180); N.zie = 0; N.padZie = 0; };
  /** De pad in de beugel van het netje: hij spartelt met zijn achterpoten (src/pad.js "zwem"). */
  function padInNet(t) { const P = W.pad?.pad; if (!P) return; net.updateMatrixWorld(true); const kop = netAs(net).kop.clone().applyMatrix4(net.matrixWorld);
    P.position.copy(kop).add(V(0, -0.05, 0)); P.rotation.set(Math.sin(t * 9) * 0.15, w.g.rotation.y + Math.PI / 2, 0); }
  /** De pad uit het net op de grond onder de beugel (op het gras). */
  function laatPadLos() { net.updateMatrixWorld(true); const kop = netAs(net).kop.clone().applyMatrix4(net.matrixWorld); W.pad?.laatLos?.(kop); N.padNet = false; }
  /** Een plek op het gras tussen het bad en het gebouw, recht achter haar (lokaal z 2,6: de rand houdt op bij 3,7, de gevel staat op 0). */
  const grasPlek = () => { const o = dom.lokaal(w.g.position.clone()); for (const dx of [0, 0.6, -0.6, 1.2, -1.2, 2, -2]) { const x = o.x + dx, q = L(x, 2.6); if (mag(q.x, q.z)) return { x, z: 2.6 }; } return { x: o.x, z: 2.9 }; };
  /** Overgang tussen de rustplek en de draagstand (k 0 = tegen de muur, 1 = in de hand). */
  const tussenStand = (k) => { const b = netStand(w.g, w.m, net, "dragen"), p = net.position.clone(), q = net.quaternion.clone(); net.position.copy(rustPos).lerp(p, glad(k)); net.quaternion.copy(rustQ).slerp(q, glad(k)); net.updateMatrixWorld(true); return b; };

  /** De vissen schieten weg van het net: wie binnen 0,9 m van de beugel zit terwijl die in of vlak boven het water is, zwemt 0,8 s hard de andere kant op. */
  function schrikVissen(dt) {
    const Z = W.spullen?.zwembad; if (!Z) return; const kop = dom.lokaal(netAs(net).kop.clone().applyMatrix4(net.matrixWorld));
    for (const v of vissen()) { const q = v.g.position, d = afstandXZ(q, kop);
      if (kop.y < waterY + 0.35 && d < 0.9 + v.lengte * 0.3 && !N.vlucht.has(v)) { const r = V(q.x - kop.x, 0, q.z - kop.z); if (r.lengthSq() < 1e-4) r.set(Math.random() - 0.5, 0, Math.random() - 0.5); r.normalize();
        N.vlucht.set(v, { t: 0.8, r }); v.h = Math.atan2(r.x, r.z); for (let i = 0; i < 12; i++) { const x = q.x + r.x * tussen(1.5, 3.5), z = q.z + r.z * tussen(1.5, 3.5), y = q.y + tussen(-0.3, 0.1); if (Z.magIn(v, x, y, z)) { v.doel = V(x, y, z); break; } r.applyAxisAngle(UP, 0.5); } } }
    for (const [v, s] of N.vlucht) { s.t -= dt; if (s.t <= 0) { N.vlucht.delete(v); continue; } const q = v.g.position, sn = 1.8 * Math.min(1, s.t / 0.4);
      for (const hoek of [0, 0.6, -0.6, 1.2, -1.2]) { const r = s.r.clone().applyAxisAngle(UP, hoek), x = q.x + r.x * sn * dt, z = q.z + r.z * sn * dt; if (Z.magIn(v, x, q.y, z)) { q.x = x; q.z = z; v.h = Math.atan2(r.x, r.z); if (hoek) s.r.copy(r); break; } } }
  }

  /** De gevangen vis in de beugel van het net, spartelend (t = seconden sinds de vangst). */
  function buitInNet(t) { const v = N.buit; if (!v?.g) return; net.updateMatrixWorld(true); const kop = netAs(net).kop.clone().applyMatrix4(net.matrixWorld);
    if (v.g.parent !== scene) scene.attach(v.g); v.g.position.copy(kop).add(V(0, -(v.half ?? 0.08) * 0.6, 0)); v.g.rotation.set(0, w.g.rotation.y + Math.PI / 2, Math.sin(t * 22) * 0.45); }
  /** Eén nieuwe haal: naar de vis toe gericht, wild opzij vegend. */
  function nieuweHaal() {
    const p = dom.lokaal(w.g.position.clone()), v = N.doel?.vis && vissen().includes(N.doel.vis) ? N.doel.vis : null, wild = bereik(G().wild, 1);
    // de hoek naar de vis in haar eigen assen (+ = naar rechts): ze kijkt naar +z (lokaal), rechts is dan -x
    const gier = v ? Math.max(-0.3, Math.min(0.3, Math.atan2(-(v.g.position.x - p.x), v.g.position.z - p.z))) : 0;
    const veeg = Math.min(0.4, tussen(0.2, 0.35) * wild) * (Math.random() < 0.5 ? -1 : 1);
    N.haal = { t: 0, duur: bereik(G().haal_s, HAAL), gier0: Math.max(-0.5, Math.min(0.5, gier - veeg / 2)), gier1: Math.max(-0.5, Math.min(0.5, gier + veeg / 2)), diep: tussen(0.85, 1.0), voor: tussen(0, 0.04), plons: false };
  }

  // ---- de worp (Bob 5-12): de vis vliegt in een echte boog. Is de rivier binnen bereik (worp_m), dan landt hij met een plons in het water en zwemt
  // weg. Is hij te ver, dan komt de vis voorbij het bad op het gras terecht, spartelt daar, en Nicole schept hem met het netje op, loopt naar de
  // waterkant en slingert hem vandaar de rivier in. Alles in domein-assen (lokaal x langs de oever, z naar de rivier). ----
  const ZBrand = ZB.z + ZB.d / 2 + 1.8;   // de rivierkant van de tegelrand (domein.js: 1,8 m rondom)
  const vrijWater = (x, z) => { for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = L(x + a, z + b); if (!W.inWater(q.x, q.z) || W.opSteiger(q.x, q.z) !== null) return false; } return true; };   // water, en een meter rondom geen steiger
  /** Waar de rivier begint op de lijn x (lokaal), vanaf z; null = niet binnen 40 m. */
  const kantZ = (x, z) => { for (let k = z; k < z + 40; k += 0.2) { const q = L(x, k); if (W.inWater(q.x, q.z)) return k; } return null; };
  /** Het doel van de worp vanaf p (lokaal): { soort: "water" | "gras", x, z, y } (lokaal; y in de wereld). */
  function doelWorp(p, max) {
    let best = null;
    for (const dx of [0, 1.2, -1.2, 2.4, -2.4, 3.6, -3.6]) { const x = p.x + dx, k = kantZ(x, p.z + 0.5); if (k == null) continue;
      for (let z = k + 1.0; z < k + 4; z += 0.25) if (vrijWater(x, z)) { const d = Math.hypot(dx, z - p.z); if (!best || d < best.d) best = { soort: "water", x, z, y: 0, d }; break; } }
    if (best && best.d <= max) return best;
    // te ver: op het gras voorbij het bad, op de lijn recht naar de rivier, niet op de tegels en niet tot op het talud
    const k = kantZ(p.x, p.z + 0.5) ?? p.z + 30; let z = Math.min(Math.max(p.z + max * 0.85, ZBrand + 0.6), k - 1.4), x = p.x;
    for (let i = 0; i < 12 && !mag(...(() => { const q = L(x, z); return [q.x, q.z]; })()); i++) { z -= 0.3; if (z < ZBrand + 0.4) { z = ZBrand + 0.6; x += 0.8; } }
    const q = L(x, z); return { soort: "gras", x, z, y: W.vloer(q.x, q.z), d: Math.hypot(x - p.x, z - p.z) };
  }
  /** Gooi de vis v vanaf waar hij nu is (wereld) naar doel D (lokaal): een boog die precies daar uitkomt. */
  function werp(v, D) {
    if (v.g.parent !== scene) scene.attach(v.g); v.g.rotation.order = "YXZ";
    const van = v.g.position.clone(), naar = L(D.x, D.z).setY(D.y + (D.soort === "gras" ? (v.half ?? 0.08) : 0)), d = afstandXZ(van, naar), T = 0.45 + d * 0.085;   // 10 m: 1,3 s in de lucht, top ± 2 m hoog
    N.vlieg = { v, D, fase: "lucht", t: 0, p: van, v3: V((naar.x - van.x) / T, (naar.y - van.y + 0.5 * 9.8 * T * T) / T, (naar.z - van.z) / T), draai: tussen(-1, 1) };
    geluid?.speel?.("zwiep", { gain: 0.35, rate: tussen(1.2, 1.5) });
  }
  /** De gegooide vis: vliegen, landen, wegzwemmen of spartelen op het gras. */
  function stapVlieg(dt) {
    const F = N.vlieg; if (!F) return; const v = F.v, g = v.g; if (!g) { N.vlieg = null; return; } F.t += dt; const h = v.half ?? g.userData.half ?? 0.08, p = g.position;
    if (F.fase === "lucht") { F.v3.y -= 9.8 * dt; p.addScaledVector(F.v3, dt);
      const hz = Math.hypot(F.v3.x, F.v3.z); g.rotation.set(-Math.atan2(F.v3.y, hz) * 0.8, Math.atan2(F.v3.x, F.v3.z), F.draai * F.t * 4 + Math.sin(F.t * 25) * 0.3);   // de kop in de vliegrichting, draaiend en spartelend
      g.rotation.y += Math.sin(F.t * 18) * 0.35;
      if (F.D.soort === "water" && p.y <= 0 && W.inWater(p.x, p.z)) { p.y = 0; F.fase = "water"; F.t = 0; const k = Math.min(1.6, 0.6 + v.lengte);
        W.spetter?.(p.clone().setY(0), Math.round(16 + 14 * k), 0.55 + 0.25 * k); geluid?.speel?.("plons-meerval", { gain: Math.min(0.9, 0.35 + 0.3 * k), rate: tussen(1.15, 1.35) - v.lengte * 0.1 });
        // weg van de kant, naar het diepe (het verloop van W.oever: > 0 = verder in het water)
        const e = 0.8, gx = W.oever(p.x + e, p.z) - W.oever(p.x - e, p.z), gz = W.oever(p.x, p.z + e) - W.oever(p.x, p.z - e), l = Math.hypot(gx, gz) || 1; F.weg = V(gx / l, 0, gz / l).applyAxisAngle(UP, tussen(-0.6, 0.6)); F.yaw0 = g.rotation.y; }
      else if (F.D.soort === "gras" && F.v3.y < 0 && p.y <= W.vloer(p.x, p.z) + h) { p.y = W.vloer(p.x, p.z) + h;
        if (!F.stuit) { F.stuit = true; F.v3.multiplyScalar(0.25); F.v3.y = Math.abs(F.v3.y) * 0.6 + 0.6; }   // één keer opstuiten
        else { F.fase = "gras"; F.t = 0; F.yaw = g.rotation.y; F.hop = tussen(0.2, 0.5); F.kant = Math.random() < 0.5 ? 1 : -1; } }
      if (p.y < -5 || F.t > 5) { g.removeFromParent(); N.vlieg = null; }   // (vangnet) ergens anders terechtgekomen
      return; }
    if (F.fase === "water") {   // even aan het oppervlak, dan met een paar slagen van de staart weg en de diepte in
      const s = Math.min(1, F.t / 0.5), sn = 0.3 + 1.6 * glad(Math.min(1, F.t / 1.5));
      p.addScaledVector(F.weg, sn * dt * s); p.y = -h * 0.4 - 0.55 * glad(Math.min(1, F.t / 2.2));
      const yaw = Math.atan2(F.weg.x, F.weg.z); g.rotation.set(0.15 * s, F.yaw0 + kortsteHoek(yaw - F.yaw0) * glad(Math.min(1, F.t / 0.35)) + Math.sin(F.t * 14) * 0.18, 0);
      if (F.t > 3.2) { g.removeFromParent(); N.vlieg = null; } return; }
    if (F.fase === "gras") {   // op zijn zij, af en toe een sprongetje met een slag van de staart
      F.hop -= dt; if (F.hop <= 0 && !F.op) { F.op = { t: 0, h: tussen(0.04, 0.12) * Math.min(1.3, 0.6 + v.lengte), d: tussen(-0.5, 0.5) }; F.hop = tussen(0.35, 0.9); if (Math.random() < 0.3) F.kant *= -1; }
      let y = 0, dr = 0; if (F.op) { F.op.t += dt / 0.28; y = Math.sin(Math.PI * Math.min(1, F.op.t)) * F.op.h; dr = Math.sin(Math.PI * Math.min(1, F.op.t)); F.yaw += F.op.d * dt * 3; if (F.op.t >= 1) F.op = null; }
      p.y = W.vloer(p.x, p.z) + h * 0.55 + y; g.rotation.set(0, F.yaw + Math.sin(F.t * 9) * 0.12 * (1 + dr * 2), F.kant * (Math.PI / 2 - dr * 0.5));
      return; }
  }
  /** Een looproute om het bad heen (lokaal): loopt de rechte lijn door het bad, dan via de korte kant (op de tegelrand). */
  function route(van, naar) {
    const x0 = ZB.x - ZB.b / 2 - 0.5, x1 = ZB.x + ZB.b / 2 + 0.5, z0 = ZB.z - ZB.d / 2 - 0.5, z1 = ZB.z + ZB.d / 2 + 0.5;
    let snijdt = false; for (let i = 1; i < 20; i++) { const x = van.x + (naar.x - van.x) * i / 20, z = van.z + (naar.z - van.z) * i / 20; if (x > x0 && x < x1 && z > z0 && z < z1) snijdt = true; }
    if (!snijdt) return [naar];
    // de kant met de minste obstakels (de trap met de leuning, de rol, stoelen): de hele weg om de 30 cm nagelopen
    const opties = [x0 - 0.5, x1 + 0.5].map((xs) => { const l = [{ x: xs, z: Math.min(van.z, z0 - 0.4) }, { x: xs, z: Math.max(naar.z, z1 + 0.4) }, naar];
      let d = 0, dicht = 0, a = van; for (const q of l) { const s_ = Math.hypot(q.x - a.x, q.z - a.z); for (let k = 0.3; k < s_; k += 0.3) { const w_ = L(a.x + (q.x - a.x) * k / s_, a.z + (q.z - a.z) * k / s_); if (!mag(w_.x, w_.z)) dicht++; } d += s_; a = q; } return { l, d: d + dicht * 3 }; });
    return opties.sort((a, b) => a.d - b.d)[0].l;
  }
  /** Loop de route (N.route, lokale punten) af; true = aangekomen. */
  // Staat er iets in de weg (een stoel, het zeil; loopNaar stopt dan), dan eerst een stapje opzij: een omweg van 1,2 m naar de kant waar het vrij is (hooguit 4 keer per route).
  const volgRoute = (snel, dt) => { const q = N.route?.[0]; if (!q) return true;
    if (loopNaar(L(q.x, q.z), snel, dt)) { const p = dom.lokaal(w.g.position.clone()), dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz);
      if (l > 0.3 && (N.omweg = (N.omweg ?? 0) + 1) <= 4) { for (const k of [1, -1]) { const o = { x: p.x - (dz / l) * 1.2 * k + (dx / l) * 0.5, z: p.z + (dx / l) * 1.2 * k + (dz / l) * 0.5 }, ow = L(o.x, o.z); if (mag(ow.x, ow.z) && !inBadW(ow.x, ow.z)) { N.route.unshift(o); return false; } } }
      N.route.shift(); if (!N.route.length) N.omweg = 0; }
    return !N.route.length; };
  /** De waterkant achter de vis (lokaal): de laatste plek waar je mag staan, vlak boven het talud. */
  function kantPlek(p) { let best = null; for (const dx of [0, 1, -1, 2, -2, 3, -3]) { const x = p.x + dx; for (let z = p.z; z < p.z + 25; z += 0.2) { const q = L(x, z); if (W.oever(q.x, q.z) > -0.8) break; if (mag(q.x, q.z)) { if (!best || z - Math.abs(dx) * 0.3 > best.z - Math.abs(best.x - p.x) * 0.3) best = { x, z }; } } if (best && dx === 0) break; } return best; }

  return {
    N, net, doelWorp /* (voor de test) waar een worp vanaf p (lokaal) landt */,
    heeft: (x) => x === w && N.fase !== "rust",
    /** (voor de waakhond) meteen beginnen: ze heeft de vissen gezien */
    nu() { if (N.fase === "rust") { N.zie = 1e3; N.wacht = 0; } },
    /** hoe diep het netje nu in de rand of de bodem zit (m) */
    inRand,
    stap(dt) {
      stapVlieg(dt); if (!w.g.visible) return; if (w.bestuurd || w.extern || w.opTalk /* bij de steigertalk */) { if (N.fase !== "rust") klaar(); return; }   /* (Bob 5-12) je speelt Nicole zelf: zij schept niet uit zichzelf */ N.t += dt; N.praat -= dt;
      if (N.fase === "rust") { N.wacht -= dt; if ((N.wacht > 0 && !padIn()) || w.helpt /* (Bob 4-12) ze maakt de foto bij de onthaakmat */) return;
        const p = dom.lokaal(w.g.position.clone()), ver = Math.hypot(Math.max(0, Math.abs(p.x - ZB.x) - ZB.b / 2), Math.max(0, Math.abs(p.z - ZB.z) - ZB.d / 2));
        if (padIn() && ver < bereik(G().zicht_m, 35) && !w.vecht) { N.padZie = (N.padZie ?? 0) + dt; if (N.padZie >= bereik(G().pad_ziet_s, 4)) { N.padZie = 0; N.prooi = "pad"; N.pogingen = 0; fase("schrik"); w.m.zet("schrikMolen"); } return; }   // (Bob 6-12) de pad in het bad
        if (vissen().length && ver < bereik(G().zicht_m, 35) && !w.vecht) { N.prooi = "vis"; N.zie += dt; if (N.zie >= (N.zieNodig ??= bereik(G().ziet_s, 6))) { N.zieNodig = null; fase("schrik"); w.m.zet("schrikMolen"); zeg(ZIET); N.praat = 0; } } else N.zie = 0;
        return; }
      if (w.vecht) { klaar(); return; }   // een klap (src/vechten.js): het netje staat meteen weer tegen de muur
      const tot = (x, z, snel) => loopNaar(L(x, z), snel, dt);
      switch (N.fase) {
        case "schrik": { const b = L(ZB.x, ZB.z); draai(Math.atan2(b.x - w.g.position.x, b.z - w.g.position.z), dt); if (N.t > 1.3) { fase("naarNet"); } break; }
        case "naarNet": { w.m.zet("rennen", 1.1); const p = pakPlek(); if (tot(p.x, p.z, 2.6)) { fase("pakken"); w.m.zet("staan"); } break; }
        case "pakken": { draai(yawMuur, dt); const k = Math.max(0, (N.t - 0.35) / 0.6), b = tussenStand(Math.min(1, k)); houd("vasthouden", b); if (N.t > 1.0) { fase("naarBad"); N.doel = randPlek(); if (N.prooi === "pad") W.pad?.wand?.(-1); /* de pad zwemt naar de wand aan haar kant */ } break; }
        case "naarBad": { if (!N.doel) { fase("opgeven"); break; } w.m.zet("rennen", 1.1); const b = netStand(w.g, w.m, net, "dragen"); houd("vasthouden", b);
          if (N.route?.length) { volgRoute(2.4, dt); break; }   // eerst om het bad heen (na de worp vanaf de waterkant)
          if (tot(N.doel.x, N.doel.z, 2.4)) { fase("scheppen"); N.haal = null; } break; }
        case "scheppen": {
          draai(yawBad, dt); w.m.zet("hurken"); schuif(N.randAf ?? 0.36, dt); { const p = w.g.position; p.y = grond(p.x, p.z, w.g.rotation.y); } N.probeer += dt;
          { const ver = voetenOpVloer(), rand = ZB.z - ZB.d / 2, o = dom.lokaal(w.g.position.clone()); N.randAf = ver + 0.08;   // de zool 8 cm vóór de rand (de neus van de schoen steekt nog een paar cm verder dan de zool)
            if (o.z + ver > rand - 0.075) { const q = dom.wereld(o.x, 0, rand - 0.08 - ver), y = w.g.position.y; w.g.position.set(q.x, y, q.z); w.g.updateMatrixWorld(true); } }
          if (!N.haal) nieuweHaal(); const H = N.haal; H.t += dt;
          let b = netStand(w.g, w.m, net, "scheppen", H.t, H);
          for (let i = 0; i < 10; i++) { const x = raak(); if (x.rand < 0.005 && x.bodem < 0.005) break; if (x.rand >= 0.005) { H.diep = Math.max(0.8, H.diep - 0.05); /* minder steil: steil hangt de zak van het net terug tegen de wand. Verder naar voren of lager kan de arm niet (greepbank, 2-12): binnen wat de greepbank toetst blijven */ } else H.diep *= 0.9; b = netStand(w.g, w.m, net, "scheppen", H.t, H); }   // nooit door de rand (steiler, verder naar voren) of de bodem (minder diep)
          houd("scheppen", b); schrikVissen(dt);
          const kop = dom.lokaal(netAs(net).kop.clone().applyMatrix4(net.matrixWorld)); if (!H.plons && kop.y < waterY) { H.plons = true; geluid?.plons?.(0.35); }
          if (H.t >= H.duur) { N.haal = null;
            if (N.prooi === "pad") {   // (Bob 6-12) de pad: binnen 0,9 m van de beugel heeft ze hem met kans pad_kans, na drie halen zeker
              if (!padIn()) { fase("terug"); break; }
              const q = W.pad.lokaal, k = dom.lokaal(netAs(net).kop.clone().applyMatrix4(net.matrixWorld)); N.pogingen = (N.pogingen ?? 0) + 1;
              if (Math.hypot(q.x - k.x, q.z - k.z) < 0.9 && (Math.random() < bereik(G().pad_kans, 0.5) || N.pogingen >= 3) && W.pad.pakOp()) { N.padNet = true; fase("hebbes"); w.m.zet("staan"); geluid?.plons?.(0.3); break; }
              const d = randPlek(); if (d && Math.abs(d.x - N.doel.x) > 0.8) { N.doel = d; fase("naarBad"); } break; }
            // (Bob 3-12) "Nicole vist ze er af en toe uit als het er te veel worden": boven teveel vissen lukt een haal soms wél. Alleen bij de speler
            // die over de bots beslist (W.samen.baas), anders vangt elke speler een andere vis; de anderen zien de vis via steigertalk verdwijnen.
            { const Z = W.spullen?.zwembad, l = vissen().filter((v) => !(v.soort === "Meerval" && v.lengte >= bereik(G().te_groot_m, 1.2))) /* (Bob 4-12) een grote meerval krijgt ze er met haar netje niet uit */; if (Z?.vangUit && l.length && vissen().length > bereik(G().teveel, 6) && (W.samen?.baas ?? true) && Math.random() < bereik(G().vangt_kans, 0.35)) {
              const kop = dom.lokaal(netAs(net).kop.clone().applyMatrix4(net.matrixWorld)), v = l.reduce((a, x) => (afstandXZ(x.g.position, kop) < afstandXZ(a.g.position, kop) ? x : a), l[0]);
              Z.vangUit(v); N.vlucht.delete(v); N.buit = v; fase("hebbes"); w.m.zet("staan"); zeg(HEBBES); N.praat = 0; geluid?.plons?.(0.4); break; } }
            if (!vissen().length || N.probeer > (N.probeerNodig ??= bereik(G().probeert_s, 40))) { fase("opgeven"); break; }
            const r = Math.random(); if (r < 0.3) { fase("boos"); w.m.zet("boos"); zeg(MIS); } else if (r < 0.5) { const d = randPlek(); if (d && Math.abs(d.x - N.doel.x) > 1.2) { N.doel = d; fase("naarBad"); } } else if (r < 0.6) zeg(MIS); }
          break; }
        // (Bob 3-12) gevangen: ze komt overeind met de spartelende vis in het net, draait naar waar hij heen moet, en slingert hem (Bob 5-12) in een
        // echte boog de rivier in; is die te ver, dan op het gras voorbij het bad (daar raapt ze hem op en brengt hem naar de waterkant)
        case "hebbes": if (N.padNet) { draai(yawBad, dt); houd("vasthouden", netStand(w.g, w.m, net, "dragen")); padInNet(N.t); if (N.t > 1.2) { N.doel = grasPlek(); fase("padNaarGras"); } break; }
        { if (!N.worp) { const p = dom.lokaal(w.g.position.clone()); N.worp = doelWorp(p, N.kant ? 99 : bereik(G().worp_m, 9)); N.worpYaw = yawL(N.worp.x - p.x, N.worp.z - p.z); }
          draai(N.worpYaw, dt); w.m.zet("staan"); const b = netStand(w.g, w.m, net, "dragen"); houd("vasthouden", b); buitInNet(N.t);
          if (N.t > (N.kant ? 0.9 : 1.5)) { fase("gooien"); N.yaw0 = N.worpYaw; } break; }
        case "gooien": { const u = Math.min(1, N.t / WORP.duur);
          w.g.rotation.y = N.yaw0 + sleutel(u, [[0, 0], [0.35, -0.4], [0.72, 0.12], [1, 0.05]]);   // het lijf draait mee: eerst naar rechts in de aanzwaai, dan door
          houd("vasthouden", netStand(w.g, w.m, net, "zwaaien", u)); const v = N.buit;
          if (v?.g) { if (u < WORP.los) buitInNet(N.t); else { net.updateMatrixWorld(true); werp(v, N.worp); N.buit = null; } }
          if (N.t > WORP.duur + 0.5) { const naarGras = N.vlieg?.D?.soort === "gras"; N.worp = null; N.kant = false; w.g.rotation.y = N.yaw0;
            if (naarGras) { fase("naarVis"); break; }
            N.probeer = 0; N.probeerNodig = null; if (vissen().length > bereik(G().teveel, 6)) { const p = dom.lokaal(w.g.position.clone()); N.doel = randPlek(); N.route = N.doel ? route(p, N.doel) : null; fase(N.doel ? "naarBad" : "terug"); } else { N.route = route(dom.lokaal(w.g.position.clone()), pakPlek()); fase("terug"); } } break; }
        // de vis ligt op het gras: kijken tot hij ligt, erheen (om het bad heen), opscheppen, naar de waterkant, en vandaar de rivier in
        case "naarVis": { const F = N.vlieg; if (!F || F.fase === "water") { fase("terug"); break; } houd("vasthouden", netStand(w.g, w.m, net, "dragen"));
          const vp = dom.lokaal(F.v.g.position.clone()), p = dom.lokaal(w.g.position.clone());
          if (F.fase === "lucht") { const d = L(vp.x, vp.z); draai(Math.atan2(d.x - w.g.position.x, d.z - w.g.position.z), dt); w.m.zet("staan"); break; }
          if (!N.route) { const l = route(p, vp), a = l[l.length - 2] ?? p, r = Math.hypot(vp.x - a.x, vp.z - a.z) || 1; l[l.length - 1] = { x: vp.x - ((vp.x - a.x) / r) * 0.95, z: vp.z - ((vp.z - a.z) / r) * 0.95 }; N.route = l; }   // om het bad heen, en van de laatste bocht recht op de vis af (tot 95 cm ervoor)
          w.m.zet("rennen", 1.1); if (volgRoute(2.4, dt)) { N.route = null; const nu = dom.lokaal(w.g.position.clone());
            if (Math.hypot(vp.x - nu.x, vp.z - nu.z) > 1.5 && (N.opnieuw = (N.opnieuw ?? 0) + 1) <= 3) break;   // ergens blijven steken: nog eens (een nieuwe route vanaf hier)
            N.opnieuw = 0; N.bij = 0; fase("oprapen"); } break; }
        case "oprapen": { const F = N.vlieg; if (!F?.v?.g) { fase("terug"); break; } const d = F.v.g.position;
          if (F.fase === "gras" && afstandXZ(w.g.position, d) > 1.15 && (N.bij = (N.bij ?? 0) + dt) < 6) { const r = afstandXZ(w.g.position, d), q = d.clone().lerp(w.g.position, 0.95 / r); w.m.zet("lopen"); houd("vasthouden", netStand(w.g, w.m, net, "dragen")); loopNaar(q, 1.2, dt); N.t = 0; break; }   // nog niet vlak bij de vis: de laatste stappen
          /* (6-12) N.bij niet terug op 0: kwam ze er in 6 s niet dichterbij (iets in de weg), dan schept ze vanaf hier; anders begon ze elk beeld opnieuw met lopen */ draai(Math.atan2(d.x - w.g.position.x, d.z - w.g.position.z), dt); w.m.zet("hurken");
          const H = N.raap ??= { duur: 1.3, gier0: 0, gier1: 0, diep: 0.75, voor: 0.04 }; houd("scheppen", netStand(w.g, w.m, net, "scheppen", Math.min(N.t, H.duur), H));
          if (N.t > 0.55 && F.fase === "gras") { F.fase = "schep"; F.van = d.clone(); F.t = 0; }   // het net schuift onder de vis
          if (F.fase === "schep") { net.updateMatrixWorld(true); const kop = netAs(net).kop.clone().applyMatrix4(net.matrixWorld).add(V(0, -(F.v.half ?? 0.08) * 0.6, 0)); const k = glad(Math.min(1, F.t / 0.3)); F.t += dt; d.lerpVectors(F.van, kop, k); F.v.g.rotation.z *= 1 - k * 0.2; }
          if (N.t > H.duur) { N.buit = F.v; N.vlieg = null; N.raap = null; const p = dom.lokaal(w.g.position.clone()), k = kantPlek(p); if (!k) { N.buit.g.removeFromParent(); N.buit = null; fase("terug"); break; }
            N.route = route(p, k); w.m.zet("staan"); fase("naarKant"); }
          break; }
        case "naarKant": { w.m.zet("lopen"); houd("vasthouden", netStand(w.g, w.m, net, "dragen")); buitInNet(N.t); if (volgRoute(1.3, dt)) { N.route = null; N.kant = true; fase("hebbes"); } break; }
        case "padNaarGras": { w.m.zet("lopen"); houd("vasthouden", netStand(w.g, w.m, net, "dragen")); padInNet(N.t); if (tot(N.doel.x, N.doel.z, 1.0) || N.t > 12) { fase("padNeer"); w.m.zet("staan"); } break; }
        case "padNeer": { draai(yawMuur, dt); houd("vasthouden", netStand(w.g, w.m, net, "dragen")); if (N.padNet) padInNet(N.t); if (N.t > 0.8 && N.padNet) laatPadLos(); if (N.t > 1.6) fase("terug"); break; }
        case "boos": { draai(yawBad, dt); schuif(0.36, dt); houd("vasthouden", netStand(w.g, w.m, net, "dragen")); if (N.t > 1.7) { const d = randPlek(); if (d && Math.abs(d.x - dom.lokaal(w.g.position.clone()).x) > 1.2) { N.doel = d; fase("naarBad"); } else fase("scheppen"); } break; }
        case "opgeven": { schuif(0.36, dt); if (N.t < 0.05) { w.m.zet("visKwijt"); if (N.prooi !== "pad") zeg(OP); N.praat = 0; N.probeer = 0; N.probeerNodig = null; } houd("vasthouden", netStand(w.g, w.m, net, "dragen")); if (N.t > 2.4) fase("terug"); break; }
        case "terug": { w.m.zet("lopen"); houd("vasthouden", netStand(w.g, w.m, net, "dragen")); if (N.route?.length) { volgRoute(1.0, dt); break; } const p = pakPlek(); if (tot(p.x, p.z, 1.0)) { fase("neerzetten"); w.m.zet("staan"); } break; }
        case "neerzetten": { draai(yawMuur, dt); const k = 1 - Math.min(1, N.t / 0.7), b = tussenStand(k); if (k > 0.05) houd("vasthouden", b); if (N.t > 1.0) klaar(); break; }
      }
      for (const [v, s] of N.vlucht) if (N.fase !== "scheppen") { s.t -= dt; if (s.t <= 0) N.vlucht.delete(v); }
    },
  };
}
