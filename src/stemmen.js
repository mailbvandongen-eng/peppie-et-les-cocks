// Echte stemmen uit Bobs video's (Bob 1-12, zie ref/stemmen en assets/bronnen.json): wie wat zegt, hoe hard (hoe dichter de camera, hoe
// harder), en het blauwe bootje van Paul dat wiebelt als je ertegenaan loopt. Jan houdt vol dat het stabiel is: eerst "Dat gaat niet om,
// hoor", en bots je er kort daarna weer tegen: "Nee, nee, nee, maar het is als je stabiel wil vissen." (Jan in Bobs video van het bootje.)
import * as THREE from "three";
import { V, afstandXZ } from "./wiskunde.js";


export function maakStemmen({ W, geluid, camera }) {
  /** Een zin laten horen vanaf pos (wereld; null = gewoon), zachter naarmate de camera verder weg is. */
  const zeg = (naam, pos = null, gain = 1) => { const k = pos ? afstandXZ(camera.position, pos) : 0; geluid.speel(naam, { gain: gain * Math.max(0.3, 1 - k / 40) }); };
  // het blauwe bootje: omgekeerd op de kant (src/spullen.js, W.stalenBootje); de maat in zijn eigen assen, de lange as
  const B = { g: null, q0: null, as: null, half: null, t: 9, a: 0, binnen: false, botsT: -99, zinT: -99, n: 0, tijd: 0 };
  function meet() { const g = W.stalenBootje; if (!g) return false; B.g = g; B.q0 = g.quaternion.clone(); g.updateMatrixWorld(true);
    // de doos in de eigen assen van het bootje (de groep staat gedraaid in het domein)
    const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), bb = new THREE.Box3(), m = new THREE.Matrix4();
    g.traverse((o) => { if (!o.isMesh || !o.visible || !o.geometry) return; o.geometry.computeBoundingBox(); bb.union(o.geometry.boundingBox.clone().applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld))); });
    B.mid = bb.getCenter(V(0, 0, 0)); B.half = bb.getSize(V(0, 0, 0)).multiplyScalar(0.5); B.as = B.half.x > B.half.z ? V(1, 0, 0) : V(0, 0, 1); return true; }
  function stapBoot(dt, speler) {
    if (W.blauw?.fase === "water") return;   // in het water schommelt het zelf (src/blauweboot.js)
    if (!B.g && !meet()) return; B.tijd += dt; const g = B.g;
    if (speler) { const l = g.worldToLocal(V(speler.x, g.getWorldPosition(V(0, 0, 0)).y, speler.z)).sub(B.mid), r = 0.45 / (g.scale.x || 1), tegen = Math.abs(l.x) < B.half.x + r && Math.abs(l.z) < B.half.z + r;
      if (tegen && (!B.binnen || (speler.v > 0.5 && B.tijd - B.botsT > 1.6))) { B.botsT = B.tijd; B.t = 0; B.a = 0.07 + Math.min(0.06, (speler.v ?? 0) * 0.015); geluid.speel("boef", { gain: 0.35, rate: 1.4 });
        // Jan: de eerste keer "Dat gaat niet om, hoor", komt er binnen 10 s nog een bots: "het is als je stabiel wil vissen"
        if (B.tijd - B.zinT > 4) { const jan = W.bewoners?.jan?.g?.position ?? g.position; const tweede = B.n > 0 && B.tijd - B.zinT < 14; B.zinT = B.tijd; B.n = tweede ? 0 : 1;
          setTimeout(() => W.stem(tweede ? "jan-stabiel" : "jan-niet-om", jan, 1.1), 450); } }
      B.binnen = tegen; }
    // het wiebelen: een uitdempende schommeling om de lange as
    if (B.t < 4) { B.t += dt; const h = B.a * Math.sin(B.t * 9) * Math.exp(-B.t * 1.6); g.quaternion.copy(B.q0).multiply(new THREE.Quaternion().setFromAxisAngle(B.as, h)); if (B.t >= 4) g.quaternion.copy(B.q0); }
  }
  W.stem = zeg;   // niet W.zeg: dat is de chat (een verhaal in de chatbox)
  return { zeg, stap(dt, speler) { stapBoot(dt, speler); }, get boot() { return B; } };
}
