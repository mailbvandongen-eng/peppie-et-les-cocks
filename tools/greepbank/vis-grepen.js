// De recepten voor de grepen van de groep "vis" (2-12; Paul: "vissen vasthouden moet ook een verbetering ondergaan").
// Zelfde opzet als drank-grepen.js: het recept zegt WAAR en HOE de hand ligt, de maten worden op het model zelf gemeten
// (waar de kop zit, hoe dik de vis is op die plek, waar de onderkaak zit). Zo werkt hetzelfde recept voor elke vis die erbij komt.
// Maken: node tools/greepbank/test.cjs --maak vis/meerval.glb,vis/karper.glb,…
//
// Zo houden vissers een vis vast (referenties: carpology.net "How to hold a carp correctly", fieldandstream.com "How to hold a
// bass — 3 ways", si.com "How to hold a fish without hurting it", themeateater.com "7 wrong ways to hold a fish"):
//   kop   — een handpalm onder de kop, net achter de borstvinnen (handpalm omhoog, de vingers dwars over de buik)
//   buik  — de andere handpalm onder de buik, bij de aarsvin (het zwaartepunt ligt daartussen): samen horizontaal voor de borst
//   bek   — de duim in de bek op de onderkaak, de wijsvinger (en de rest) eronder om de kin ("lippen"): een kleine vis hangt
//           er rechtop aan, een grote (meerval, grote bass) ligt horizontaal met de andere hand onder de buik
// Welke houding bij welke soort en lengte hoort, staat als data in assets/grepen.json ("vissen"), niet hier.
import * as THREE from "three";
import { RECEPTEN, omAs, vrij, lijst, knijpStand, knijpPalm } from "./kern-grepen.js";
import { punten, rond } from "./auto.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const vormen = new WeakMap();
/**
 * De vorm van een vis in zijn eigen assen: L (lengte), s (+1 als de kop aan +z zit, anders −1), kop (z van de snuit),
 * z(f) = de z op fractie f van de lengte vanaf de snuit, onder(z) / boven(z) / cx(z) = onderkant, bovenkant en midden op die z,
 * kaak = { z, y }: de punt van de onderkaak (het verste punt naar voren in de onderste helft van de kop).
 * De kop is het dikke eind: de doorsnede op 15 % van het ene eind tegen die van het andere eind.
 */
export function visVorm(item) {
  const al = vormen.get(item); if (al) return al;
  const P = punten(item), box = new THREE.Box3().setFromPoints(P), L = box.max.z - box.min.z;
  const band = (z, d = 0.015 * L) => { for (let k = d; k < L; k *= 2) { const l = P.filter((p) => Math.abs(p.z - z) < k); if (l.length >= 8) return l; } return P; };
  const doorsnede = (z) => { const b = new THREE.Box3().setFromPoints(band(z)); return (b.max.x - b.min.x) * (b.max.y - b.min.y); };
  const s = doorsnede(box.max.z - 0.15 * L) >= doorsnede(box.min.z + 0.15 * L) ? 1 : -1, kop = s > 0 ? box.max.z : box.min.z;
  const z = (f) => kop - s * f * L, bx = (zz) => new THREE.Box3().setFromPoints(band(zz));
  // de onderkaak: in de voorste 6 % de punten onder het midden van de kop; daarvan het verste naar voren
  const zm = z(0.08), midY = (bx(zm).min.y + bx(zm).max.y) / 2, voor = P.filter((p) => s * (p.z - (kop - s * 0.06 * L)) > 0 && p.y < midY);
  const tip = voor.reduce((a, p) => (s * p.z > s * a.z ? p : a), voor[0] ?? V(0, midY, kop));
  // de onderkaak op z: de punten in een dun plakje, in de onderste helft van de kop (de duim komt op de bovenkant, de wijsvinger eronder)
  const kaakOp = (zz) => { const l = P.filter((p) => Math.abs(p.z - zz) < 0.004 * L && p.y < midY); if (l.length < 4) return null; const b = new THREE.Box3().setFromPoints(l); return { y0: b.min.y, y1: b.max.y, x: (b.min.x + b.max.x) / 2 }; };
  const v = { P, box, L, s, kop, z, onder: (zz) => bx(zz).min.y, boven: (zz) => bx(zz).max.y, cx: (zz) => (bx(zz).min.x + bx(zz).max.x) / 2, breed: (zz) => bx(zz).max.x - bx(zz).min.x, kaak: { z: tip.z, y: tip.y, x: tip.x }, kaakOp };
  vormen.set(item, v); return v;
}
/** Handpalm onder de vis op fractie f van de snuit, de vingers dwars over de buik (naar voren, van je af). De handpalm mag iets naar het
 *  midden van de vis kantelen (kz: zoals je een vis in je handen laat rusten: dan hoeft de onderarm niet helemaal om). De duim gestrekt,
 *  langs de wijsvinger of opzij: een gekromde duim drukt in een dikke vis. */
const DUIMEN = [{ tegen: 0, spreid: 0.1 }, { tegen: 0, spreid: 0.7 }, { tegen: 0.2, spreid: 1.1 }];
const onder = (hand, f) => ({ item }) => { const v = visVorm(item);
  // dx: de handpalm onder de kant van de buik die naar je toe ligt (een dikke vis: dan hoeven de armen niet zo ver naar voren)
  // (dan kantelt de handpalm mee: hij ligt onder de flank, de vingers om de buik naar de verre kant)
  return lijst(f, [0, 0.5, -0.5, 1.0, -1.0], [1, -1], [0, 0.4, -0.4, 0.7, -0.7], DUIMEN.slice(0, 2)).map(([ff, kz, fs, dx, du]) => { const z = v.z(ff), cy = (v.onder(z) + v.boven(z)) / 2, n = V(dx, -1, kz).normalize(), zp = n.clone().negate(), bz = v.breed(z);
    const vi = V(fs, 0, 0).addScaledVector(n, -fs * n.x).normalize();
    const w = hand === "R" ? V().crossVectors(vi, zp) : V().crossVectors(zp, vi);
    return { hand, primair: hand === "R", soort: "palm-support", groep: `${ff}/${kz}/${fs}/${dx}/${du.spreid}`, palm: omAs(hand, { c: [v.cx(z) + dx * bz / 2, cy, z], wijs: w.toArray(), uit: n.toArray(), r: cy - v.onder(z), dy: 0.01 }),
      schuif: { as: [0, 0, 1], min: -0.03 * v.L, max: 0.03 * v.L }, vingers: vrij({ krom: 0, g: [0, 0, 0], ...du, modus: "vast" }, { wijs: { krom: 0.25 }, middel: { krom: 0.25 }, ring: { krom: 0.25 }, pink: { krom: 0.25 } }) }; }); };
/** De duim in de bek op de onderkaak, de wijsvinger eronder om de kin (een knijpgreep om de onderkaak). */
const bek = (hand) => ({ H, item }) => { const v = visVorm(item), K = {}, uit = [];
  for (const f of [0.006, 0.012, 0.02, 0.03]) { const z = v.kaak.z - v.s * f * v.L, k = v.kaakOp(z); if (!k) continue;
    const dik = rond(Math.min(0.035, Math.max(0.006, k.y1 - k.y0))), Kd = (K[dik] ??= knijpStand(H, item, hand, dik)), c = [k.x, k.y0 + dik / 2, z];
    for (const [A0, r, kantel] of lijst([[0, 1, 0], [0, 1, 0.35], [0, 1, -0.35]], [[0, 0, -1], [1, 0, -1], [-1, 0, -1], [1, 0, 0], [-1, 0, 0]], [-0.3, 0, 0.3])) {
      const A = V(A0[0], A0[1], A0[2] * v.s).normalize().toArray().map(rond), R = V(r[0], r[1], r[2] * v.s).normalize().applyAxisAngle(V(...A), kantel).toArray().map(rond);
      uit.push({ hand, primair: true, soort: "pinch", groep: `${f}/${A0}/${r}/${kantel}`, anker: c.map(rond), knijp: { c: c.map(rond), A, R, dikte: dik }, palm: knijpPalm(Kd, c, A, R), vingers: structuredClone(Kd.vingers) }); } }
  return uit; };

const HOUD = { voorBorst: "voor je borst", lippen: "lippen", aanDeBek: "aan de bek" };
/** Een recept voor één vis: welke houdingen hij krijgt (zie voorwerpen.js VISSEN, dezelfde lijst). */
export const visRecept = (houdingen, naam) => ({ soort: "palm-support", spiegel: [1, 0, 0],
  regel: `recept (vis-grepen.js): ${naam}; ${houdingen.map((h) => HOUD[h]).join(", ")}. kop/buik: de handpalm onder de vis, bek: de duim in de bek op de onderkaak`,
  handelingen: Object.fromEntries(houdingen.map((h) => [HOUD[h], h === "voorBorst" ? ["kop", "buik"] : h === "lippen" ? ["bek-links", "buik"] : ["bek"]])),
  grepen: [
    // eerst de kop- of bekgreep (dan staat de andere hand nog gespiegeld over het midden), daarna de buik met de echte eerste greep erbij
    ...(houdingen.includes("voorBorst") ? [{ id: "kop", stand: [[HOUD.voorBorst, 0]], varianten: onder("L", [0.22, 0.28, 0.34]) }] : []),
    ...(houdingen.includes("lippen") ? [{ id: "bek-links", stand: [[HOUD.lippen, 0]], varianten: bek("L") }] : []),
    ...(houdingen.includes("voorBorst") || houdingen.includes("lippen") ? [{ id: "buik", stand: [[HOUD[houdingen.includes("voorBorst") ? "voorBorst" : "lippen"], 0]], varianten: onder("R", [0.4, 0.46, 0.52, 0.58]) }] : []),
    ...(houdingen.includes("aanDeBek") ? [{ id: "bek", stand: [[HOUD.aanDeBek, 0]], varianten: bek("R") }] : []),
  ] });

// Welke vis welke houdingen heeft: voorwerpen.js VISSEN (één lijst, ook voor de handelingen in de greepbank)
import { VISSEN } from "./voorwerpen.js";
for (const v of VISSEN) RECEPTEN[v.pad] = visRecept(v.houdingen, v.naam);
