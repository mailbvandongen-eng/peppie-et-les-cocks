// Het blauwe bootje het water in (Bob 2-12). Het stalen roeibootje van Paul (assets/boten/stalen-bootje.glb) ligt omgekeerd op het gras (src/spullen.js,
// W.stalenBootje). Sta je ernaast, dan doet de grote knop: omdraaien, de motor erop, het water in en instappen. Je vaart op de elektromotor; het bootje is
// smal met een V-bodem en schommelt flink (Jan blijft volhouden dat het stabiel is: "Dat gaat niet om, hoor"). Bij de kant of een steiger stap je uit;
// het bootje blijft dan liggen waar het ligt, en je stapt er later weer in.
import * as THREE from "three";
import { V, afstandXZ } from "./wiskunde.js";
import { zetOpStoel } from "./zitten.js";

export function maakBlauweBoot({ scene, W, geluid, spetter }) {
  const g = W.stalenBootje; if (!g) return null;
  const b = g.children[0], MOT = W.stalenMotor;
  const B = { fase: "kant", aan: false, v: 0, yaw: 0, t: 0, rol: 0, rolV: 0, zinT: -99 };
  // de plek waar het in het water gaat: de dichtstbijzijnde plek bij het bootje met genoeg water (60 cm), en de richting van de kant af
  function waterPlek() { const o = g.getWorldPosition(V()); let beste = null;
    for (let r = 1; r < 12 && !beste; r += 0.5) for (let a = 0; a < 6.28; a += 0.15) { const x = o.x + Math.sin(a) * r, z = o.z + Math.cos(a) * r; if (W.inWater(x, z) && (W.diepte(x, z) ?? 0) > 0.6 && W.opSteiger(x, z) == null) { beste = { x, z, yaw: a }; break; } }
    return beste; }
  function kantPlek(p) { let beste = null;   // waar je uitstapt: vaste grond of een steiger, zo dicht mogelijk
    for (let a = 0; a < 6.28; a += 0.2) for (let r = 0.8; r < 3.2; r += 0.2) { const x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (W.opSteiger(x, z) !== null || W.oever(x, z) < -0.6) { if (!beste || r < beste.r) beste = { x, z, r }; break; } }
    return beste; }
  function zetInWater() { const w = waterPlek(); if (!w) return false;
    // het blok op het gras weg (src/main.js W.blokken): waar het bootje lag, kun je weer lopen
    const o = g.getWorldPosition(V()); if (W.blokken) for (let i = W.blokken.length - 1; i >= 0; i--) { const k = W.blokken[i]; if (Math.hypot((k.x0 + k.x1) / 2 - o.x, (k.z0 + k.z1) / 2 - o.z) < 1.2) W.blokken.splice(i, 1); }
    scene.attach(g); b.rotation.set(0, 0, 0); b.position.set(0, 0, 0); b.updateMatrixWorld(true);
    if (MOT) { MOT.motor.removeFromParent(); MOT.thuis.ouder.add(MOT.motor); MOT.motor.position.copy(MOT.thuis.p); MOT.motor.quaternion.copy(MOT.thuis.q); MOT.motor.scale.copy(MOT.thuis.s); MOT.groep.visible = false; }
    b.traverse((m) => { if (m.isMesh && /water-masker/.test(m.name)) { m.visible = true; m.material = new THREE.MeshBasicMaterial({ colorWrite: false }); m.renderOrder = -1; } });   // geen water ín het bootje
    const zit = new THREE.Object3D(); zit.name = "zit"; zit.position.set(0, 0.42, -1.05); b.add(zit);   // de achterbank, bij de motor
    B.yaw = w.yaw; g.position.set(w.x, -0.08, w.z); g.rotation.set(0, B.yaw, 0); g.updateMatrixWorld(true);
    spetter?.(V(w.x, 0, w.z), 40, 1.0); geluid.speel("plons-meerval", { gain: 0.5, rate: 1.1 }); B.fase = "water"; return true; }
  return {
    get boot() { return g; }, get aan() { return B.aan; }, get fase() { return B.fase; },
    /** Sta je bij het bootje (op het gras of aan de kant van het water)? */
    bij(p) { if (B.aan) return false; const o = g.getWorldPosition(V()); return afstandXZ(o, p) < (B.fase === "kant" ? 2.4 : 2.6) && (B.fase !== "kant" || !!waterPlek()); },
    stapIn(w) { if (B.fase === "kant" && !zetInWater()) return false; B.aan = true; B.v = 0; B.rolV += 0.06; w.g.visible = true; w.zit = true; zetOpStoel(w, { g: b }, B.yaw); w.zitPlek = g.worldToLocal(w.g.position.clone());
      geluid.speel("boef", { gain: 0.3, rate: 1.3 }); if (B.t - B.zinT > 20) { B.zinT = B.t; setTimeout(() => W.stem?.("jan-niet-om", W.bewoners?.jan?.g?.position ?? g.position, 1.1), 700); } return true; },
    stapUit(w) { const k = kantPlek(g.position); B.aan = false; B.v = 0; w.zit = false; geluid.zet("motor", 0); return k ? V(k.x, 0, k.z) : g.position.clone(); },
    knoppen() { return B.aan ? { A: null, B: kantPlek(g.position) ? "Uitstappen" : null } : {}; },
    stap(dt, w, stuur) { B.t += dt;
      if (B.fase !== "water") return;
      if (B.aan) { const gas = stuur.y, draai = stuur.x;
        B.v += (gas * 2.0 - B.v) * Math.min(1, dt * 0.9); B.yaw -= draai * 1.0 * dt * Math.min(1, 0.3 + Math.abs(B.v) / 2);
        const f = V(Math.sin(B.yaw), 0, Math.cos(B.yaw)), n = g.position.clone().addScaledVector(f, B.v * dt);
        const raak = W.botsBoot?.(n.x, n.z, 0, null, { o: g, yaw: B.yaw }); if (raak) { n.x = raak.x; n.z = raak.z; B.v *= -0.3; }
        if (W.inWater(n.x, n.z) && (W.diepte(n.x, n.z) ?? 0) > 0.3 && (!W.rompVrij || W.rompVrij(g, n.x, n.z, B.yaw, 0.2) || !W.rompVrij(g, g.position.x, g.position.z, B.yaw, 0.2))) { g.position.x = n.x; g.position.z = n.z; } else B.v *= -0.2;
        B.rolV += (-draai * Math.abs(B.v) * 0.06 + (Math.random() - 0.5) * 0.02) * dt * 10;   // smal en een V-bodem: bij elke bocht en elke beweging schommelt hij
        geluid.zet("motor", 0.1 + Math.abs(gas) * 0.16, 1.8 + Math.abs(B.v) * 0.4); if (Math.abs(B.v) > 0.4 && Math.random() < dt * 3) geluid.speel("kabbelen", { gain: 0.05 }); }
      B.rolV += (-B.rol * 9 - B.rolV * 1.2) * dt; B.rol += B.rolV * dt;   // een veer met weinig demping: hij blijft na-schommelen
      g.position.y = -0.08 + Math.sin(B.t * 1.6) * 0.015; g.rotation.set(Math.sin(B.t * 1.1) * 0.012, B.yaw, B.rol + Math.sin(B.t * 1.3) * 0.015, "YXZ"); g.updateMatrixWorld(true);
      if (B.aan) { w.m.mixer.update(dt); w.g.position.copy(g.localToWorld(w.zitPlek.clone())); w.g.rotation.set(0, B.yaw, 0); } },
    camera(camera, dt) { const f = V(Math.sin(B.yaw), 0, Math.cos(B.yaw)), k = g.position.clone().addScaledVector(f, -5).add(V(0, 2.2, 0)); camera.position.lerp(k, Math.min(1, dt * 2.5)); camera.lookAt(g.position.clone().addScaledVector(f, 3).add(V(0, 0.4, 0))); },
  };
}
