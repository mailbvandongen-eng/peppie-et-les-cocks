// (Bob 5-12) Een echte vuist: door je eigen ogen zag je bij een klap een halfopen hand (de vingers uit de bewegingsclip). Na mixer.update de
// vingers (wijs-, middel-, ring- en pink, alle drie de kootjes) krommen. Welke kant op ze krommen, wordt per figuur één keer gemeten: de kant
// waarbij het laatste kootje dichter bij de hand komt.
import * as THREE from "three";

const VINGERS = ["index", "middle", "ring", "pinky"], q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), a = new THREE.Vector3(), b = new THREE.Vector3();
const KROM = [1.25, 1.45, 1.1];   // rad per kootje (01, 02, 03)

function botten(m, kant) { const c = (m.__vuist ??= {}); if (c[kant]) return c[kant]; const o = m.object;
  const l = VINGERS.map((v) => [1, 2, 3].map((i) => o.getObjectByName(`DEF-f_${v}0${i}${kant}`)).filter(Boolean)).filter((r) => r.length === 3);
  const hand = o.getObjectByName(`DEF-hand${kant}`), duim = [1, 2, 3].map((i) => o.getObjectByName(`DEF-thumb0${i}${kant}`)), mid = o.getObjectByName(`DEF-f_middle02${kant}`);
  return (c[kant] = { l, hand, teken: 0, duim: duim.every(Boolean) && mid ? duim : null, mid, as: null }); }
const ASSEN = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1)], DUIM = [0.35, 0.7, 0.6];
/** (Bob 5-12) de duim over de vingers: eerst stak hij recht weg (een klauw in plaats van een vuist). De draairichting wordt één keer gemeten: de as
 *  waarbij de duimtop het dichtst bij het middelste kootje van de middelvinger komt. */
function duimOm(m, B, mate) { const d = B.duim; if (!d) return;
  if (!B.as) { const oud = d.map((x) => x.quaternion.clone()); let best = null;
    for (const as of ASSEN) { d.forEach((x, i) => x.quaternion.copy(oud[i]).multiply(q.setFromAxisAngle(as, DUIM[i]))); m.object.updateMatrixWorld(true); d[2].getWorldPosition(a); B.mid.getWorldPosition(b); const l = a.distanceTo(b); if (!best || l < best.l) best = { l, as }; }
    d.forEach((x, i) => x.quaternion.copy(oud[i])); B.as = best.as; }
  d.forEach((x, i) => x.quaternion.multiply(q.setFromAxisAngle(B.as, DUIM[i] * mate))); }

/** Bal de hand van mens m (kant "L" of "R") tot een vuist; mate 0..1. Aanroepen na mixer.update. */
export function balVuist(m, kant, mate = 1) { const B = botten(m, kant); if (!B.hand || !B.l.length) return;
  if (!B.teken) {   // meten: welke draairichting kromt de vinger naar de handpalm?
    const r = B.l[0], oud = r.map((x) => x.quaternion.clone()), afst = (s) => { r.forEach((x, i) => x.quaternion.copy(oud[i]).multiply(q.setFromAxisAngle(X, s * KROM[i]))); m.object.updateMatrixWorld(true); r[2].getWorldPosition(a); B.hand.getWorldPosition(b); return a.distanceTo(b); };
    const plus = afst(1), min = afst(-1); r.forEach((x, i) => x.quaternion.copy(oud[i])); B.teken = plus < min ? 1 : -1; }
  for (const r of B.l) r.forEach((x, i) => x.quaternion.multiply(q.setFromAxisAngle(X, B.teken * KROM[i] * mate)));
  m.object.updateMatrixWorld(true); duimOm(m, B, mate); }
