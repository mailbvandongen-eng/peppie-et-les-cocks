// De nacht (zoals Bobs foto ref/steigertalk-nacht.jpg): donker, alleen de maan; op de middelste steiger een groen oplichtende
// lamp tussen de stoelen, iedereen een hoofdlampje op (jij schijnt waar je kijkt), de ramen van het huis branden warm, en
// in plaats van de vogels de krekels. Met de knop 🌙 / ☀️ wissel je; de overgang duurt een paar seconden.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, f) => a + (b - a) * f;

export function maakNacht({ scene, renderer, zon, hemel, dom, mensen, speler }) {
  const dag = { hemel: hemel.intensity, hemelKleur: hemel.color.clone(), grondKleur: hemel.groundColor.clone(), zon: zon.intensity, zonKleur: zon.color.clone(), env: scene.environmentIntensity ?? 1, bg: scene.backgroundIntensity ?? 1, mist: scene.fog.color.clone(), exp: renderer.toneMappingExposure };
  const nacht = { hemel: 0.12, hemelKleur: new THREE.Color("#5a6f9c"), grondKleur: new THREE.Color("#1a1d24"), zon: 0.35, zonKleur: new THREE.Color("#9fb4e8"), env: 0.06, bg: 0.035, mist: new THREE.Color("#0b0f18"), exp: 1.2 };
  // de groene lamp op de middelste steiger (tussen de stoelen, zoals op de foto)
  const SM = dom.steigers.find((s) => s.naam === "midden"), lampPlek = dom.groep.localToWorld(V(SM.x - 0.25, SM.dek + 0.22 + 0.32, SM.z0 + 1.15));
  const lamp = new THREE.PointLight("#7dff6a", 0, 9, 1.6); lamp.position.copy(lampPlek); scene.add(lamp);
  const lampBol = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.24, 24), new THREE.MeshStandardMaterial({ color: "#3fbf3a", emissive: "#5cff4a", emissiveIntensity: 0, roughness: 0.4, transparent: true, opacity: 0.92 }));
  lampBol.position.copy(lampPlek).add(V(0, -0.2, 0)); lampBol.visible = false; scene.add(lampBol);
  // jouw hoofdlamp: een spot vanaf je voorhoofd, in de richting waarin je kijkt
  const hoofdlamp = new THREE.SpotLight("#fff6e8", 0, 16, 0.42, 0.55, 1.3); hoofdlamp.castShadow = false; scene.add(hoofdlamp, hoofdlamp.target);
  // de anderen: een klein lichtje op het voorhoofd (een witte stip, geen eigen licht: dat kost te veel)
  const stipMat = new THREE.MeshBasicMaterial({ color: "#fffbe8" }), stippen = new Map();
  // de ramen van het huis branden: het glas krijgt warm licht
  const ramen = []; dom.groep.traverse((o) => { if (o.isMesh && /glas/.test(o.material?.name ?? "")) ramen.push(o.material); });
  const ramenUniek = [...new Set(ramen)]; const raamDag = ramenUniek.map((m) => ({ m, e: m.emissive.clone(), i: m.emissiveIntensity }));
  const N = { aan: false, f: 0 };
  return {
    get aan() { return N.aan; },
    get mate() { return N.f; },
    zet(aan) { N.aan = aan; },
    wissel() { N.aan = !N.aan; return N.aan; },
    stap(dt) {
      const doel = N.aan ? 1 : 0; if (N.f === doel && doel === 0) return; N.f += Math.sign(doel - N.f) * Math.min(Math.abs(doel - N.f), dt / 3); const f = N.f;
      hemel.intensity = mix(dag.hemel, nacht.hemel, f); hemel.color.copy(dag.hemelKleur).lerp(nacht.hemelKleur, f); hemel.groundColor.copy(dag.grondKleur).lerp(nacht.grondKleur, f);
      zon.intensity = mix(dag.zon, nacht.zon, f); zon.color.copy(dag.zonKleur).lerp(nacht.zonKleur, f);
      scene.environmentIntensity = mix(dag.env, nacht.env, f); scene.backgroundIntensity = mix(dag.bg, nacht.bg, f); scene.fog.color.copy(dag.mist).lerp(nacht.mist, f); renderer.toneMappingExposure = mix(dag.exp, nacht.exp, f);
      lamp.intensity = 5 * f; lampBol.visible = f > 0.05; lampBol.material.emissiveIntensity = 2.2 * f;
      for (const { m, e, i } of raamDag) { m.emissive.copy(e).lerp(new THREE.Color("#ffb25a"), f); m.emissiveIntensity = mix(i, 1.4, f); }
      // hoofdlampen
      const sp = speler(); hoofdlamp.intensity = 14 * f;
      if (sp && f > 0.02) { const kop = sp.m.plek("DEF-head"), voor = V(Math.sin(sp.g.rotation.y), -0.35, Math.cos(sp.g.rotation.y)); hoofdlamp.position.copy(kop).add(V(0, 0.08, 0)).addScaledVector(voor, 0.1); hoofdlamp.target.position.copy(hoofdlamp.position).addScaledVector(voor, 6); }
      for (const w of mensen()) { let s = stippen.get(w); if (!s) { s = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), stipMat); scene.add(s); stippen.set(w, s); }
        s.visible = f > 0.3 && w.g.visible && w !== sp; if (s.visible) { const kop = w.m.plek("DEF-head"), voor = V(Math.sin(w.g.rotation.y), 0, Math.cos(w.g.rotation.y)); s.position.copy(kop).add(V(0, 0.09, 0)).addScaledVector(voor, 0.1); } }
    },
  };
}
