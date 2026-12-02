// Dave achter het raam (PLAN §16, Bobs "iconische foto"): 's avonds staat Dave ineens binnen achter het glas van de witte
// tuindeur, grijnzend, met een biertje in zijn hand en de lamp aan achter hem. Hij blijft even staan en is dan weer weg.
// Alleen als Dave een bot is (niet als jij Dave speelt of als iemand anders hem speelt) en als jij in de buurt van de deur bent.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tussen = (a, b) => a + Math.random() * (b - a);

export function maakDaveRaam({ scene, dom, W, dave, fles, speler, nacht, leven }) {
  // het glas van de tuindeur van het witte huis (raam(-6.2, …, { deur: true }) in domein.js)
  const doel = dom.wereld(-6.2, 0, 0); let glas = null, bd = Infinity;
  dom.groep.traverse((o) => { if (o.isMesh && o.material?.name === "deurglas") { const p = o.getWorldPosition(V()), d = Math.hypot(p.x - doel.x, p.z - doel.z); if (d < bd) { bd = d; glas = o; } } });
  if (!glas) return { stap() {} };
  glas.material = glas.material.clone(); const glasDag = { o: glas.material.opacity, t: glas.material.transparent };
  const p = glas.getWorldPosition(V()), naarBuiten = V(0, 0, 1).applyQuaternion(glas.getWorldQuaternion(new THREE.Quaternion())).setY(0).normalize();
  const plek = p.clone().addScaledVector(naarBuiten, -0.55);   // binnen, net achter het glas
  const binnenLicht = new THREE.PointLight("#ffd6a0", 0, 4, 1.5); binnenLicht.position.copy(plek).addScaledVector(naarBuiten, -0.6).add(V(0, 0.9, 0)); scene.add(binnenLicht);
  const R = { t: tussen(20, 60), aan: 0, was: null, fles: null };
  return {
    stap(dt) {
      const sp = speler(), mag = nacht.aan && dave !== sp && !dave.extern && !dave.volgt && !dave.helpt;
      const dichtbij = sp && Math.hypot(sp.g.position.x - p.x, sp.g.position.z - p.z) < 14;
      if (R.aan > 0) {
        R.aan -= dt;
        dave.g.position.set(plek.x, p.y - 1.05, plek.z); dave.g.rotation.y = Math.atan2(naarBuiten.x, naarBuiten.z);
        dave.m.zet("praten"); dave.m.mixer.update(dt);
        // het biertje in zijn hand, iets geheven
        R.fles ??= (() => { const f = fles.clone(true); scene.add(f); return f; })(); R.fles.visible = true; leven?.inHand(dave.m, R.fles, { yaw: dave.g.rotation.y });   /* met de greep uit de greepbank (src/leven.js inHand; eerst 6 cm onder de pols met een vuist) */
        if (R.aan <= 0 || !mag) { R.aan = 0; R.fles.visible = false; binnenLicht.intensity = 0; glas.material.opacity = glasDag.o; glas.material.transparent = glasDag.t; dave.terug?.(true); dave.weg = false; R.t = tussen(60, 150); }
        return;
      }
      if (!mag || !dichtbij) return;
      if ((R.t -= dt) <= 0) {   // daar is hij
        R.aan = tussen(12, 22); dave.weg = true; leven?.verberg(); dave.zit = false; binnenLicht.intensity = 3.5; glas.material.transparent = true; glas.material.opacity = 0.32; glas.material.needsUpdate = true;
      }
    },
    get bezig() { return R.aan > 0; },
  };
}
