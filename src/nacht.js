// De nacht (zoals Bobs foto ref/steigertalk-nacht.jpg): donker, alleen de maan; op de middelste steiger een groen oplichtende
// lamp tussen de stoelen, iedereen een hoofdlampje op (jij schijnt waar je kijkt), de ramen van het huis branden warm, en
// in plaats van de vogels de krekels. Met de knop 🌙 / ☀️ wissel je; de overgang duurt een paar seconden.
// In de bellyboat (Bob 4-12, zoals hij zelf 's nachts op de Lot vist): je hoofdlamp schijnt waar je kijkt, met een lichtvlek op het water;
// rood zolang je stil zit te wachten (zo blijven je ogen aan het donker gewend en schrik je de vis niet), wit als je vaart of drilt.
// Het Garmin-scherm geeft een zwak blauw licht op je gezicht en handen. De maten hebben een lampje op hun voorhoofd dat je van ver ziet.
import * as THREE from "three";
import { V } from "./wiskunde.js";

const mix = (a, b, f) => a + (b - a) * f;

export function maakNacht({ scene, renderer, zon, hemel, dom, mensen, speler, water = null }) {
  const dag = { hemel: hemel.intensity, hemelKleur: hemel.color.clone(), grondKleur: hemel.groundColor.clone(), zon: zon.intensity, zonKleur: zon.color.clone(), env: scene.environmentIntensity ?? 1, bg: scene.backgroundIntensity ?? 1, mist: scene.fog.color.clone(), exp: renderer.toneMappingExposure };
  const nacht = { hemel: 0.12, hemelKleur: new THREE.Color("#5a6f9c"), grondKleur: new THREE.Color("#1a1d24"), zon: 0.35, zonKleur: new THREE.Color("#9fb4e8"), env: 0.06, bg: 0.035, mist: new THREE.Color("#0b0f18"), exp: 1.2 };
  // de groene lamp op de middelste steiger (tussen de stoelen, zoals op de foto)
  const SM = dom.steigers.find((s) => s.naam === "midden"), lampPlek = dom.groep.localToWorld(V(SM.x - 0.25, SM.dek + 0.22 + 0.32, SM.z0 + 1.15));
  const lamp = new THREE.PointLight("#7dff6a", 0, 9, 1.6); lamp.position.copy(lampPlek); scene.add(lamp);
  const lampBol = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.24, 24), new THREE.MeshStandardMaterial({ color: "#3fbf3a", emissive: "#5cff4a", emissiveIntensity: 0, roughness: 0.4, transparent: true, opacity: 0.92 }));
  lampBol.position.copy(lampPlek).add(V(0, -0.2, 0)); lampBol.visible = false; scene.add(lampBol);
  // jouw hoofdlamp: een spot vanaf je voorhoofd, in de richting waarin je kijkt
  const hoofdlamp = new THREE.SpotLight("#fff6e8", 0, 16, 0.42, 0.55, 1.3); hoofdlamp.castShadow = false; scene.add(hoofdlamp, hoofdlamp.target);
  // (Bob 4-12) de lichtbundel in de nevel boven het water: een flauwe kegel vanaf je hoofd, alleen van buitenaf (door je eigen ogen zie je de vlek op het water)
  const kegelTex = (() => { const c = document.createElement("canvas"); c.width = 4; c.height = 64; const g = c.getContext("2d"), v = g.createLinearGradient(0, 0, 0, 64); v.addColorStop(0, "rgba(255,255,255,0.2)"); v.addColorStop(0.08, "rgba(255,255,255,0.8)"); v.addColorStop(0.45, "rgba(255,255,255,0.35)"); v.addColorStop(1, "rgba(255,255,255,0)");   /* boven = bij de lamp (smal), onder = ver weg */ g.fillStyle = v; g.fillRect(0, 0, 4, 64); const t = new THREE.CanvasTexture(c); return t; })();
  const kegel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 2.2, 5, 24, 1, true).translate(0, -2.5, 0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#fff6e8", alphaMap: kegelTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  kegel.visible = false; kegel.renderOrder = 5; scene.add(kegel);
  // (Bob 4-12) het licht van het Garmin-scherm op je gezicht en handen: een klein blauw puntlicht vlak voor het scherm. Het staat er altijd (sterkte 0
  // overdag), zodat aan/uit geen nieuwe shaders vraagt.
  const schermLicht = new THREE.PointLight("#7fb4ff", 0, 1.3, 2); scene.add(schermLicht);
  const WIT = new THREE.Color("#fff6e8"), ROOD = new THREE.Color("#ff2a14"), lampKleur = new THREE.Color().copy(WIT), _v = V(), _d = V();
  // de anderen: een klein lichtje op het voorhoofd (een witte stip, geen eigen licht: dat kost te veel), met een gloed zodat je het ook van ver ziet (bellyboat)
  const stipMat = new THREE.MeshBasicMaterial({ color: "#fffbe8" }), stippen = new Map();
  const gloedTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,250,230,1)"); r.addColorStop(0.18, "rgba(255,245,220,0.55)"); r.addColorStop(1, "rgba(255,240,210,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const gloedMat = new THREE.SpriteMaterial({ map: gloedTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  // de ramen van het huis branden: het glas krijgt warm licht
  const ramen = []; dom.groep.traverse((o) => { if (o.isMesh && /glas/.test(o.material?.name ?? "")) ramen.push(o.material); });
  const ramenUniek = [...new Set(ramen)]; const raamDag = ramenUniek.map((m) => ({ m, e: m.emissive.clone(), i: m.emissiveIntensity }));
  const N = { aan: false, f: 0, kijk: null, scherm: null, rood: 0 };
  return {
    get aan() { return N.aan; },
    get mate() { return N.f; },
    zet(aan) { N.aan = aan; },
    wissel() { N.aan = !N.aan; return N.aan; },
    /** (bellyboat) waar je hoofdlamp heen schijnt, dit beeld: { oog, richting (genormaliseerd), wit (varen/drillen; anders rood), eigen (je kijkt door je eigen ogen) }. */
    richt(k) { N.kijk = k; },
    /** (bellyboat) het scherm dat licht geeft, dit beeld (of null). */
    set scherm(m) { N.scherm = m; },
    /** voor de tests en src/meerval.js: de lampen zelf */
    hoofdlamp, schermLicht, kegel,
    stap(dt) {
      const doel = N.aan ? 1 : 0; if (N.f === doel && doel === 0) { N.kijk = N.scherm = null; kegel.visible = false; schermLicht.intensity = 0; if (water) water.mat.uniforms.uLampK.value.setRGB(0, 0, 0); return; } N.f += Math.sign(doel - N.f) * Math.min(Math.abs(doel - N.f), dt / 3); const f = N.f;
      hemel.intensity = mix(dag.hemel, nacht.hemel, f); hemel.color.copy(dag.hemelKleur).lerp(nacht.hemelKleur, f); hemel.groundColor.copy(dag.grondKleur).lerp(nacht.grondKleur, f);
      zon.intensity = mix(dag.zon, nacht.zon, f); zon.color.copy(dag.zonKleur).lerp(nacht.zonKleur, f);
      scene.environmentIntensity = mix(dag.env, nacht.env, f); scene.backgroundIntensity = mix(dag.bg, nacht.bg, f); scene.fog.color.copy(dag.mist).lerp(nacht.mist, f); renderer.toneMappingExposure = mix(dag.exp, nacht.exp, f);
      lamp.intensity = 5 * f; lampBol.visible = f > 0.05; lampBol.material.emissiveIntensity = 2.2 * f;
      for (const { m, e, i } of raamDag) { m.emissive.copy(e).lerp(new THREE.Color("#ffb25a"), f); m.emissiveIntensity = mix(i, 1.4, f); }
      // hoofdlampen
      const sp = speler(), k = N.kijk; N.kijk = null;
      // rood of wit: in de bellyboat rood zolang je stil zit te wachten, wit als je vaart of drilt (een halve seconde om te wisselen); op de kant wit
      N.rood += ((k && !k.wit ? 1 : 0) - N.rood) * Math.min(1, dt * 2); lampKleur.copy(WIT).lerp(ROOD, N.rood); hoofdlamp.color.copy(lampKleur);
      hoofdlamp.intensity = 14 * f * (1 - N.rood * 0.45);   // het rode licht van een hoofdlamp is zwakker dan het witte
      if (sp && f > 0.02) { const kop = sp.m.plek("DEF-head"), voor = k ? _d.copy(k.richting) : _d.set(Math.sin(sp.g.rotation.y), -0.35, Math.cos(sp.g.rotation.y)).normalize();
        if (k) hoofdlamp.position.copy(k.oog).addScaledVector(voor, 0.05); else hoofdlamp.position.copy(kop).add(V(0, 0.08, 0)).addScaledVector(voor, 0.1);
        hoofdlamp.target.position.copy(hoofdlamp.position).addScaledVector(voor, 6); hoofdlamp.target.updateMatrixWorld();
        if (water) { const u = water.mat.uniforms; u.uLampP.value.copy(hoofdlamp.position); u.uLampR.value.copy(voor); u.uLampK.value.copy(lampKleur).multiplyScalar(f * (1 - N.rood * 0.45)); u.uLampHoek.value.set(Math.cos(hoofdlamp.angle), Math.cos(hoofdlamp.angle * (1 - hoofdlamp.penumbra * 0.8))); }
        // de bundel in de nevel: alleen als je niet zelf door je ogen kijkt (dan zit je erin)
        kegel.visible = !!k && !k.eigen && f > 0.05; if (kegel.visible) { kegel.position.copy(hoofdlamp.position); kegel.lookAt(_v.copy(hoofdlamp.position).add(voor)); kegel.material.color.copy(lampKleur); kegel.material.opacity = 0.09 * f; } }
      else { kegel.visible = false; if (water) water.mat.uniforms.uLampK.value.setRGB(0, 0, 0); }
      // het scherm: een zwak blauw licht vlak voor het beeld
      const sc = N.scherm; N.scherm = null; schermLicht.intensity = sc ? 0.9 * f : 0;
      if (sc) { sc.updateWorldMatrix(true, false); sc.getWorldPosition(schermLicht.position); sc.getWorldDirection(_v); schermLicht.position.addScaledVector(_v, 0.12); }
      for (const w of mensen()) { let s = stippen.get(w); if (!s) { s = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), stipMat); const gl = new THREE.Sprite(gloedMat); gl.scale.setScalar(0.32); s.add(gl); s.userData.gloed = gl; scene.add(s); stippen.set(w, s); }
        // ook je eigen lampje (van buitenaf), behalve als je door je eigen ogen kijkt; de gloed alleen als de lamp aan is (vanaf de helft van de schemering)
        s.visible = f > 0.3 && w.g.visible && (w !== sp || (!!k && !k.eigen)); if (s.visible) { const kop = w.m.plek("DEF-head"), voor = V(Math.sin(w.g.rotation.y), 0, Math.cos(w.g.rotation.y)); s.position.copy(kop).add(V(0, 0.09, 0)).addScaledVector(voor, 0.1); s.userData.gloed.material = w === sp ? (s.userData.eigenMat ??= gloedMat.clone()) : gloedMat; if (w === sp) s.userData.gloed.material.color.copy(lampKleur); s.userData.gloed.material.opacity = (f - 0.3) / 0.7; } }
    },
  };
}
