// Wims kabeltje (Bob 30-11): stapt Wim in zijn bellyboat, dan mist hij het stroomkabeltje van zijn strepenkijker. Het scherm
// blijft zwart tot hij het gevonden heeft. Het kabeltje ligt ergens op het terrein (elk spel ergens anders): onder de
// picknicktafel, op het terras, bij de auto, aan de voet van de linker steiger, bij het terras van het gastenhuis of onder
// de grote boom op de oever. Loop je er als Wim overheen, dan pak je het op; vanaf dan werkt de sonar. Model: Pauls
// stroomkabel (assets/elektronica/kabel-stroom.glb).
import * as THREE from "three";
import { afstandXZ } from "./wiskunde.js";

export async function maakWimKabel({ scene, dom, W, laad }) {
  const g = (await laad("elektronica/kabel-stroom.glb")).scene; g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // opgerold neerleggen: het model is een gestrekte kabel; we leggen hem plat op de grond in een losse kronkel
  const pakket = new THREE.Group(); pakket.add(g); scene.add(pakket);
  const b = new THREE.Box3().setFromObject(g), m = b.getSize(new THREE.Vector3()); if (m.y > Math.max(m.x, m.z)) g.rotation.x = Math.PI / 2;
  const plekken = [[-6.5, dom.oeverZ(-6.5) - 6.4], [-8.2, 2.4], [-5.0, -25.6], [15.2, dom.oeverZ(15.2) - 1.6], [26.3, 4.6], [2.0, dom.oeverZ(2.0) - 4.5]];
  const K = { kwijt: true, gemerkt: false };
  const leg = () => { const [x, z] = plekken[(Math.random() * plekken.length) | 0], p = dom.wereld(x, 0, z); pakket.position.set(p.x, (W.vloer?.(p.x, p.z) ?? W.hoogte(p.x, p.z)) + 0.01, p.z); pakket.rotation.y = Math.random() * 6.28; pakket.visible = true; K.kwijt = true; };
  leg();
  return {
    get kwijt() { return K.kwijt; },
    get plek() { return pakket.position; },
    /** Wim stapt in: merkt hij dat zijn kabeltje er niet is? (één keer per spel) */
    instappen() { K.gemerkt = K.kwijt; return K.kwijt; },
    /** dt; p = plek van de speler (alleen als Wim loopt) */
    stap(dt, p) { if (!K.kwijt || !p) return false; if (afstandXZ(p, pakket.position) < 1.1) { K.kwijt = false; pakket.visible = false; return true; } return false; },
    /** (voor de test) */
    __leg: leg,
  };
}
