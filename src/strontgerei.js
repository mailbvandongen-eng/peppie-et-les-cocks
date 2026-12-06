// (Bob 5-12) Nicole ruimt de stront van de Pleurisbeesten: een strontschep in haar rechterhand (met de greep van de voerschep uit de
// greepbank: dezelfde steel langs +x, assets/grepen.json "spullen/strontschep.glb") en een poepzakje aan de knoop in haar linkerhand.
// Modellen: "Dustpan" (KargaEntiti, Sketchfab, CC BY 4.0) en "plastic Bag" (saruedaacevedo, Sketchfab, CC BY 4.0); zie assets/bronnen.json.
import * as THREE from "three";

export async function maakStrontgerei({ scene, W, laad }) {
  const [s, z] = await Promise.all([laad("spullen/strontschep.glb"), laad("spullen/poepzak.glb")]);
  const schaduw = (g) => { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
  const sets = new Map();   // per mens (m) een eigen schep en zak
  const set = (m) => { let x = sets.get(m); if (!x) { x = { schep: schaduw(s.scene.clone(true)), zak: schaduw(z.scene.clone(true)) }; scene.add(x.schep, x.zak); sets.set(m, x); } return x; };
  const hand = (m, kant) => m.object.getObjectByName(`DEF-hand${kant}`);
  const p = new THREE.Vector3(), q = new THREE.Quaternion();
  return {
    /** (voor de test) de schep en het zakje van m */
    van: (m) => sets.get(m),
    /** Elk beeld na de beweging: m draagt schep en zak (aan = true), of niet. */
    stap(m, aan) { if (!m) return; const x = aan ? set(m) : sets.get(m); if (!x) return; x.schep.visible = x.zak.visible = !!aan; if (!aan) return;
      if (!W.houd(m, x.schep, "spullen/strontschep.glb", "vasthouden")) { const h = hand(m, "R"); if (h) { h.getWorldPosition(x.schep.position); h.getWorldQuaternion(x.schep.quaternion); } }
      const l = hand(m, "L"); if (l) { l.updateWorldMatrix(true, false); l.getWorldPosition(p); l.getWorldQuaternion(q); x.zak.position.copy(p).addScaledVector(new THREE.Vector3(0, -0.06, 0).applyQuaternion(q), 1); x.zak.quaternion.identity(); }   // het zakje hangt recht naar beneden aan de knoop
    },
  };
}
