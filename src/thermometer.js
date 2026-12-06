// De drijvende zwembadthermometer met het witte zeehondje (Bob 6-12, ref/zwembad-tegels-pad-zeehond.jpg; assets/zwembad/thermometer.glb,
// gemaakt met tools/zwembad/thermometer.py). Hij dobbert rustig rond op het water van het zwembad: hij deint mee op de rimpels, drijft
// langzaam met de wind, tikt zacht tegen de wand en kaatst terug, en wordt opzij geduwd door wie er zwemt (jij, en de pad).
// Niet boven de treden: daar zit de staaf eronder (16 cm) tegen de trap. In de assen van het domein (dom.groep), net als de vissen en de robot.
// Getallen in assets/gedrag.json ("zwembad/thermometer.glb").
import * as THREE from "three";
import { tussen } from "./wiskunde.js";
import { laadGlb } from "./lader.js";

const STD = { wind_mps: [0.015, 0.035], wind_s: [12, 30], duw_m: 0.7, duw_mps: 0.5, kaats: 0.35, deinen_m: 0.006, kantel: 0.07 };

/** dom = het domein; W = de wereld (W.zwem: de zwemmer, W.pad: de pad, W.gedrag); speler() = waar de speler staat (wereld). */
export async function maakThermometer({ dom, W, speler }) {
  const g = (await laadGlb("zwembad/thermometer.glb")).scene; g.name = "thermometer";
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  const G = { ...STD, ...(W.gedrag?.["zwembad/thermometer.glb"] ?? {}) }, waarde = (v) => (Array.isArray(v) ? tussen(v[0], v[1]) : v);
  const ZB = dom.zwembad, WATER = ZB.y - 0.12, R = 0.09;   // de straal van de drijver met de flippers van het zeehondje erbij
  const BIN = { x0: (ZB.trap ? ZB.trap.x1 : ZB.x - ZB.b / 2) + R + 0.05, x1: ZB.x + ZB.b / 2 - R, z0: ZB.z - ZB.d / 2 + R, z1: ZB.z + ZB.d / 2 - R };
  const p = new THREE.Vector3(tussen(BIN.x0 + 1, BIN.x1 - 1), WATER, tussen(BIN.z0 + 0.5, BIN.z1 - 0.5)), v = new THREE.Vector3(), wind = new THREE.Vector3();
  let t = Math.random() * 10, windT = 0, yaw = Math.random() * 6.28, draai = 0;
  dom.groep.add(g); g.position.copy(p);
  const lok = (q) => dom.lokaal(q.clone());
  return {
    g, p, BIN, WATER,
    /** Ligt hij in het bad, op het water (testen)? */
    binnen: () => p.x >= BIN.x0 - 1e-3 && p.x <= BIN.x1 + 1e-3 && p.z >= BIN.z0 - 1e-3 && p.z <= BIN.z1 + 1e-3,
    stap(dt) {
      dt = Math.min(dt, 0.1); t += dt;
      // de wind: om de zoveel seconden een andere zachte richting
      if ((windT -= dt) <= 0) { windT = waarde(G.wind_s); const a = Math.random() * 6.28, s = waarde(G.wind_mps); wind.set(Math.cos(a) * s, 0, Math.sin(a) * s); }
      v.x += (wind.x - v.x) * Math.min(1, dt * 0.3); v.z += (wind.z - v.z) * Math.min(1, dt * 0.3);
      // wie zwemt, duwt hem opzij (de golf voor je uit); de pad ook een beetje
      const duwers = []; if (W.zwem && W.zwem.fase !== "uit") { const s = speler?.(); if (s) duwers.push([lok(s), 1]); }
      if (W.pad?.inBad) duwers.push([W.pad.lokaal, 0.3]);
      for (const [q, k] of duwers) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d < G.duw_m && d > 1e-3) { const f = (1 - d / G.duw_m) * G.duw_mps * k; v.x += (dx / d) * f * dt * 4; v.z += (dz / d) * f * dt * 4; draai += (Math.random() - 0.5) * dt * 4; } }
      const sn = Math.hypot(v.x, v.z); if (sn > G.duw_mps) v.multiplyScalar(G.duw_mps / sn);
      p.x += v.x * dt; p.z += v.z * dt;
      // zacht tegen de wand: terugkaatsen met wat minder vaart
      if (p.x < BIN.x0) { p.x = BIN.x0; v.x = Math.abs(v.x) * G.kaats; draai += 0.3 * (Math.random() - 0.5); } else if (p.x > BIN.x1) { p.x = BIN.x1; v.x = -Math.abs(v.x) * G.kaats; draai += 0.3 * (Math.random() - 0.5); }
      if (p.z < BIN.z0) { p.z = BIN.z0; v.z = Math.abs(v.z) * G.kaats; draai += 0.3 * (Math.random() - 0.5); } else if (p.z > BIN.z1) { p.z = BIN.z1; v.z = -Math.abs(v.z) * G.kaats; draai += 0.3 * (Math.random() - 0.5); }
      draai *= 1 - Math.min(1, dt * 0.5); yaw += (draai + 0.02) * dt;
      // deinen op de rimpels: een beetje op en neer en heen en weer kantelen
      p.y = WATER + G.deinen_m * (Math.sin(t * 1.7) * 0.6 + Math.sin(t * 2.9 + 1.3) * 0.4);
      g.position.copy(p); g.rotation.set(G.kantel * Math.sin(t * 1.3 + 0.5) * 0.6, yaw, G.kantel * Math.sin(t * 1.1) * 0.5, "YXZ");
    },
  };
}
