// De pad bij het zwembad (Paul 30-11, wachtrij nr. 2d; lokaal 1-12). Een gewone pad (Bufo spinosus, assets/dieren/pad.glb, 12 cm)
// zit 's avonds en 's nachts op de tegelrand boven de zwembadtrap, kop naar het water; overdag is hij er niet. Hij ademt, pompt met
// zijn keel en roept (echte opname van een gewone pad, assets/geluid/pad-roep.mp3). Kom je te dicht bij, dan maakt hij eerst een
// sprongetje naar de rand en springt dan met een plonsje het water in; na een tijdje (en als jij weg bent) zit hij er weer.
// De bovenste trede ligt in het spel 10 cm onder water: daarom zit hij op de rand erboven, niet op de trede zelf.
// Getallen per pad in assets/gedrag.json ("dieren/pad.glb"), elk een vaste waarde uit [laagste, hoogste] (R25).
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tussen = (a, b) => a + Math.random() * (b - a);
const STD = { schrik_m: [1.6, 2.4], hup_m: [3.0, 4.5], terug_s: [40, 90], weg_m: [6, 9], roep_s: [9, 22], keel_s: [3, 8], donker: [0.45, 0.6] };

/** dom = het domein; W = de wereld; scene; geluid; speler() = waar de speler staat; spetter(p, n, k) = spetters. */
export async function maakPad({ dom, W, scene, geluid, speler, spetter }) {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import("../lib/three-addons.js"), import("../lib/meshopt_decoder.mjs")]);
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`assets/dieren/pad.glb?v=${window.VERSIE ?? ""}`);
  const aard = await fetch(`assets/gedrag.json?v=${window.VERSIE ?? ""}`).then((r) => r.json()).then((g) => g["dieren/pad.glb"] ?? {}).catch(() => ({}));
  const A = {}; for (const [k, v] of Object.entries({ ...STD, ...aard })) if (Array.isArray(v)) A[k] = tussen(v[0], v[1]);
  const pad = gltf.scene; pad.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); pad.visible = false; scene.add(pad);
  const mixer = new THREE.AnimationMixer(pad), clip = (n) => mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations, n));
  const zitten = clip("zitten"), keel = clip("keel"), hup = clip("hup"), duik = clip("duik");
  for (const a of [hup, duik]) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
  keel.setLoop(THREE.LoopRepeat, 2);
  // de plek: op de tegelrand aan de korte kant van de trap (src/domein.js: trap in de hoek x0, z0, 1,6 m breed), 25 cm van de waterkant
  const ZB = dom.zwembad, rand = ZB.x - ZB.b / 2, zMid = ZB.z - ZB.d / 2 + 0.1 + 0.8;
  const thuis = (afstand) => { const p = dom.wereld(rand - afstand, 0, zMid); p.y = W.vloer(p.x, p.z); return p; };
  const naar = dom.wereld(1, 0, 0).sub(dom.wereld(0, 0, 0)), yaw = Math.atan2(naar.x, naar.z);   // kop naar het water (+x van het domein)
  const waterY = ZB.y - 0.12, trap = dom.wereld(rand + 0.4, waterY, zMid);
  const P = { fase: "weg", t: 0, roep: tussen(2, 6), keel: A.keel_s, plons: false };
  function zet() { pad.position.copy(thuis(0.25)); pad.rotation.set(0, yaw, 0); mixer.stopAllAction(); zitten.play(); pad.visible = true; P.fase = "zit"; P.plons = false; }
  function afstand() { const s = speler(); return s ? Math.hypot(s.x - pad.position.x, s.z - pad.position.z) : Infinity; }
  // het geluid laden we zelf, de eerste keer dat er een geluid is (zelfde manier als de andere opnames)
  let laden = false; const laad = () => { if (laden || !geluid.ctx) return; laden = true; fetch(`assets/geluid/pad-roep.mp3?v=${window.VERSIE ?? ""}`).then((r) => (r.ok ? r.arrayBuffer() : null)).then((a) => a && geluid.ctx.decodeAudioData(a)).then((b) => { if (b) geluid.buf["pad-roep"] = b; }).catch(() => {}); };
  const P_ = {
    get fase() { return P.fase; }, pad, A,
    /** Testen: de pad nu neerzetten (ook overdag). */
    zet,
    stap(dt) {
      const donker = (W.nacht?.mate ?? 0) > A.donker; laad(); mixer.update(dt); P.t += dt;
      // roepen: 's avonds en 's nachts, ook als hij in het water zit; zachter hoe verder je weg bent
      if (donker && (P.roep -= dt) <= 0) { P.roep = A.roep_s; const s = speler(), d = s ? Math.hypot(s.x - trap.x, s.z - trap.z) : 99; if (d < 40) geluid.speel("pad-roep", { gain: 0.55 * (1 - d / 40), rate: tussen(0.95, 1.05) }); }
      if (P.fase === "weg") { if (donker && P.t > 0 && afstand() > A.weg_m && afstandThuis() > A.weg_m) zet(); return; }
      if (!donker && P.fase === "zit") { pad.visible = false; mixer.stopAllAction(); P.fase = "weg"; P.t = 0; return; }   // overdag is hij er niet
      if (P.fase === "zit") { const d = afstand();
        if ((P.keel -= dt) <= 0) { P.keel = A.keel_s; keel.reset().play(); }
        if (d < A.schrik_m) springIn(); else if (d < A.hup_m && pad.position.distanceTo(thuis(0.25)) < 0.01) { hup.reset().play(); P.fase = "hup"; P.t = 0; } }
      else if (P.fase === "hup") { if (P.t > 0.5) { hup.stop(); pad.position.copy(thuis(0.14)); P.fase = "zit"; } if (afstand() < A.schrik_m) springIn(); }
      else if (P.fase === "duik") { if (!P.plons && P.t > 0.42) { P.plons = true; const p = dom.wereld(rand + 0.15, waterY, zMid); geluid.speel("plons-meerval", { gain: 0.12, rate: 1.8 });   /* een klein plonsje */ spetter?.(p, 6, 0.25); }
        if (P.t > 0.8) { pad.visible = false; mixer.stopAllAction(); P.fase = "weg"; P.t = -A.terug_s; } }
    },
  };
  function afstandThuis() { const s = speler(), h = thuis(0.25); return s ? Math.hypot(s.x - h.x, s.z - h.z) : Infinity; }
  function springIn() { hup.stop(); keel.stop(); pad.position.copy(thuis(0.14)); duik.reset().play(); P.fase = "duik"; P.t = 0; }
  return P_;
}
