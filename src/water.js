// Het water van de Lot: helder, je ziet de bodem waar het ondiep is en het wordt groen en donker waar het diep is.
// Bovenop een echte spiegeling (bomen, huis, steigers en lucht), die bij een scheve blik sterker wordt (fresnel),
// kleine golfjes die de spiegeling laten trillen, en de glinstering van de zon.
import * as THREE from "three";

/** (lokaal 1-12) De laag die de spiegelcamera ziet: alleen wat hierop staat, komt in de spiegeling (zie spiegelLaag in maakWater). */
const SPIEGEL = 3;

export function maakWater(renderer, scene, camera, W, { maat = 1080, telefoon = false } = {}) {
  // de diepte van de rivier als textuur (2 m per pixel, 0 – 12,75 m)
  const N = 540, dd = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = -maat / 2 + (i + 0.5) * (maat / N), z = -maat / 2 + (j + 0.5) * (maat / N); dd[j * N + i] = Math.min(255, Math.max(0, -W.hoogte(x, z)) * 20); }
  const diepTex = new THREE.DataTexture(dd, N, N, THREE.RedFormat, THREE.UnsignedByteType); diepTex.magFilter = diepTex.minFilter = THREE.LinearFilter; diepTex.needsUpdate = true;

  // de spiegeling: een tweede camera onder het water (zoals THREE.Reflector), in een halve resolutie
  const schaal = telefoon ? 0.45 : 0.6, rt = new THREE.WebGLRenderTarget(16, 16, { samples: telefoon ? 0 : 4 });
  const spiegelCam = new THREE.PerspectiveCamera(), texMat = new THREE.Matrix4(), vlak = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4();
  spiegelCam.layers.enableAll();   // tot spiegelLaag() gekozen heeft: alles (lokaal 1-12)
  const maatRT = () => { const p = renderer.getPixelRatio(); rt.setSize(Math.round(innerWidth * p * schaal), Math.round(innerHeight * p * schaal)); }; maatRT(); addEventListener("resize", maatRT);

  const zon = new THREE.Vector3(0.45, 0.62, 0.3).normalize();
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { tRefl: { value: rt.texture }, tDiep: { value: diepTex }, uMaat: { value: maat }, uT: { value: 0 }, uTexMat: { value: texMat }, uZon: { value: zon }, uMist: { value: new THREE.Color("#c4d6e2") }, uMistBereik: { value: new THREE.Vector2(220, 700) }, uRust: { value: 1 }, uLampP: { value: new THREE.Vector3() }, uLampR: { value: new THREE.Vector3(0, -1, 0) }, uLampK: { value: new THREE.Color(0, 0, 0) }, uLampHoek: { value: new THREE.Vector2(0.85, 0.95) } },   /* de hoofdlamp 's nachts (src/nacht.js) */
    vertexShader: `
      uniform mat4 uTexMat; varying vec4 vRefl; varying vec3 vWp;
      void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vWp = wp.xyz; vRefl = uTexMat * wp; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `
      uniform sampler2D tRefl, tDiep; uniform float uMaat, uT, uRust; uniform vec3 uZon, uMist; uniform vec2 uMistBereik; uniform vec3 uLampP, uLampR, uLampK; uniform vec2 uLampHoek; varying vec4 vRefl; varying vec3 vWp;
      vec2 golf(vec2 p, vec2 d, float k, float w, float a) { float f = dot(p, d) * k + uT * w; return d * cos(f) * a * k; }
      void main() {
        vec2 p = vWp.xz; float afst = distance(cameraPosition, vWp);
        // kalme rivier: een paar lange golfjes en fijne rimpels, in de verte vlakker
        vec2 g = golf(p, normalize(vec2(0.8, 0.6)), 0.55, 1.1, 0.020) + golf(p, normalize(vec2(-0.5, 0.86)), 0.9, 1.5, 0.012)
               + golf(p, normalize(vec2(0.2, -1.0)), 2.1, 2.3, 0.004) + golf(p, normalize(vec2(-0.9, -0.3)), 3.7, 3.1, 0.0022)
               + golf(p, normalize(vec2(0.6, -0.8)), 7.3, 4.2, 0.0009) + golf(p + 3.1, normalize(vec2(-0.3, 0.95)), 11.0, 5.0, 0.0005);
        g *= uRust * mix(1.0, 0.35, smoothstep(30.0, 250.0, afst));
        vec3 n = normalize(vec3(-g.x, 1.0, -g.y)), v = normalize(cameraPosition - vWp);
        float fres = 0.06 + 0.94 * pow(1.0 - max(dot(n, v), 0.0), 4.0);
        vec4 r = vRefl; r.xy += n.xz * 0.35 * r.w * 0.18; vec3 refl = texture2DProj(tRefl, r).rgb;
        // hoe ver kijk je door het water heen tot de bodem? hoe langer, hoe groener en donkerder
        float diep = texture2D(tDiep, (p + uMaat * 0.5) / uMaat).r * 12.75, pad = diep / max(v.y, 0.18);
        float weg = 1.0 - exp(-pad * 0.55); // de Lot: groengrijs, je ziet maar een meter of twee naar beneden
        vec3 kleur = mix(vec3(0.33, 0.37, 0.30), vec3(0.11, 0.14, 0.11), smoothstep(0.0, 1.0, weg));
        float a = clamp(weg * 1.05, 0.03, 0.94);
        vec3 c = mix(kleur, refl, fres); a = mix(a, 1.0, fres);
        float zon = pow(max(dot(reflect(-v, n), normalize(vec3(0.45, 0.62, 0.3))), 0.0), 380.0) * 3.0; c += vec3(1.0, 0.95, 0.85) * zon; a = max(a, min(1.0, zon));
        // de hoofdlamp ('s nachts, src/nacht.js): een lichtvlek op het water waar je naartoe kijkt, en een glinstering van de lamp in de golfjes
        if (uLampK.r + uLampK.g + uLampK.b > 0.001) { vec3 L = vWp - uLampP; float d = length(L); vec3 l = L / d; float s = smoothstep(uLampHoek.x, uLampHoek.y, dot(l, uLampR)) / (1.0 + d * d * 0.35);
          float glim = pow(max(dot(reflect(-v, n), -l), 0.0), 160.0) * smoothstep(uLampHoek.x - 0.15, uLampHoek.y, dot(l, uLampR)) * 2.0;
          c += uLampK * (kleur * 2.2 * s + glim * 0.35 / (1.0 + d * 0.3)); a = max(a, min(1.0, s * 1.5)); }
        float m = smoothstep(uMistBereik.x, uMistBereik.y, afst); c = mix(c, uMist, m); a = mix(a, 1.0, m);
        gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(maat, maat, 1, 1).rotateX(-Math.PI / 2), mat); mesh.renderOrder = 2; mesh.frustumCulled = false; scene.add(mesh);

  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), doel = new THREE.Vector3(), rot = new THREE.Matrix4(), bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  // ---- (lokaal 1-12) wat er gespiegeld wordt: alleen wat je in het water ziet ----
  // Een "ding" is de grootste groep boven een mesh die nog kleiner is dan KEUS.ding (een stoel, een boot, een mens met haar en pet).
  // Gespiegeld: dingen van minstens KEUS.min groot (op een steiger of aan de rand KEUS.minRand) binnen KEUS.af van het water, en alles groter dan KEUS.groot (grond, overkant, heuvels).
  // Niet: kleine spullen, kippen, pellets, wat onder water ligt, de binnenkant van boten, en wat ver van het water staat.
  // Wat later bijkomt, wordt elke 2 s bekeken; wat alleen "te ver" of "onder water" was en verplaatst (een auto, een boot), wordt opnieuw bekeken.
  const KEUS = { min: 1, minRand: 0.5, af: 40, groot: 20, ding: 6, detail: 0.2, bot: 0.05, elke: 3, draai: 0.07, dicht: telefoon ? 35 : Infinity, verDicht: telefoon ? 90 : Infinity, grootDing: 5 }, reden = new WeakMap(), ver = []; let wortelS = null, wachtNieuw = 2, verI = 0;
  const maatV = new THREE.Vector3(), cV = new THREE.Vector3();
  function doos(o, memo) { let b = memo.get(o); if (b) return b; b = new THREE.Box3();
    if ((o.isMesh || o.isLine || o.isPoints) && o.geometry) {
      if (o.isInstancedMesh) { if (o.count) { o.computeBoundingBox(); b.copy(o.boundingBox).applyMatrix4(o.matrixWorld); } }
      else if (o.isSkinnedMesh) { if (!o.boundingBox) o.computeBoundingBox(); b.copy(o.boundingBox).applyMatrix4(o.matrixWorld); }
      else { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); } }
    for (const k of o.children) b.union(doos(k, memo)); memo.set(o, b); return b; }
  const grootte = (b) => { if (b.isEmpty()) return 0; b.getSize(maatV); return Math.max(maatV.x, maatV.y, maatV.z); };
  const totWater = (b) => { b.getCenter(cV); let m = Infinity; for (const [x, z] of [[cV.x, cV.z], [b.min.x, b.min.z], [b.max.x, b.max.z], [b.min.x, b.max.z], [b.max.x, b.min.z]]) m = Math.min(m, Math.max(0, -W.oever(x, z))); return m; };
  const dingVan = (o, memo) => { let d = o; while (d.parent?.parent && grootte(doos(d.parent, memo)) <= KEUS.ding) d = d.parent; return d; };
  /** null = spiegelen, anders de reden waarom niet. */
  function besluit(o, memo) {
    if (!(o.isMesh || o.isLine || o.isPoints || o.isSprite)) return null;   // groepen, botten, lichten: altijd (lichten moeten in beide passen gelijk zijn)
    if ([o.material].flat().some((m) => m?.customProgramCacheKey?.() === "onderwater")) return "onderwater";
    for (let a = o; a; a = a.parent) if (/^(binnen|interieur)$/i.test(a.name)) return "binnen";
    const b = doos(o, memo); if (b.isEmpty()) return null; if (grootte(b) >= KEUS.groot) return null;
    if (b.max.y < mesh.position.y + 0.02) return "onder";
    const db = doos(dingVan(o, memo), memo), af = totWater(db); if (grootte(db) < (af < 1 ? KEUS.minRand : KEUS.min)) return "klein"; if (af > KEUS.af) return "ver";   // op een steiger of aan de rand: vanaf een halve meter (stoel, vuilnisbak)
    if (o.isSkinnedMesh) return o.material?.side === THREE.BackSide ? "lijn" : grootte(b) < KEUS.detail ? "detail" : null;   // mensen: de omtreklijn niet, wel het haar
    for (let a = o.parent; a; a = a.parent) if (a.isBone) return grootte(b) < KEUS.bot ? "detail" : null;   // aan een bot (kleren, pet, tas, drank in de hand): vanaf 5 cm wel, anders mist een shirt in de spiegeling
    return grootte(b) < Math.max(KEUS.detail, 0.12 * grootte(db)) ? "detail" : null; }   // van een groot ding de kleine onderdelen niet (logo's, knopjes, kabels)
  // (lokaal 30-11) Telefoon: alleen wat dichtbij is. Elk gespiegeld ding (kleiner dan KEUS.groot) krijgt een grens: KEUS.dicht (35 m), of KEUS.verDicht (90 m)
  // als het hoort bij iets groots (huis, toren, steiger, boot: minstens KEUS.grootDing). Verder weg wordt het in de spiegelpas even verborgen,
  // dus de spiegeling kost wat er dichtbij staat, niet wat er in de hele wereld staat. Grond, overkant, bomen (groter dan KEUS.groot) blijven altijd.
  const dicht = new Map();
  function dichtZet(o, memo) { if (KEUS.dicht === Infinity || !(o.isMesh || o.isLine || o.isPoints || o.isSprite)) return; const b = doos(o, memo); if (b.isEmpty() || grootte(b) >= KEUS.groot) return;
    const d = dingVan(o, memo); if (dicht.has(d)) return; let top = d; while (top.parent && top.parent !== scene && top.parent !== wortelS) top = top.parent;
    const db = doos(d, memo), c = db.getCenter(new THREE.Vector3()), e = d.matrixWorld.elements;
    dicht.set(d, { c, p: new THREE.Vector3(e[12], e[13], e[14]), r: grootte(db) / 2, grens: grootte(doos(top, memo)) >= KEUS.grootDing ? KEUS.verDicht : KEUS.dicht }); }
  const verstopt = [];
  function verstopVer(cp) { if (KEUS.dicht === Infinity) return; for (const [d, v] of dicht) { if (!d.parent) { dicht.delete(d); continue; } if (!d.visible) continue;
      const e = d.matrixWorld.elements, x = v.c.x + e[12] - v.p.x, z = v.c.z + e[14] - v.p.z;
      if (Math.hypot(x - cp.x, z - cp.z) - v.r > v.grens) { d.visible = false; verstopt.push(d); } } }
  function zet(o, memo) { const r = besluit(o, memo); reden.set(o, r); if (r) o.layers.disable(SPIEGEL); else { o.layers.enable(SPIEGEL); dichtZet(o, memo); }
    if (r === "ver" || r === "onder") { const d = dingVan(o, memo), e = d.matrixWorld.elements; ver.push({ o, d, x: e[12], y: e[13], z: e[14] }); } }
  /** Eén keer na het laden: kies per object of het gespiegeld wordt, en laat de spiegelcamera alleen die laag zien. */
  function spiegelLaag(wortel = scene) { wortel.updateMatrixWorld(true); const memo = new Map(); wortel.traverse((o) => zet(o, memo)); wortelS = wortel; spiegelCam.layers.set(SPIEGEL);
    const tel = {}; wortel.traverse((o) => { if (o.isMesh) { const r = reden.get(o) ?? "ja"; tel[r] = (tel[r] ?? 0) + 1; } }); return tel; }
  function bijhouden(dt) {
    if ((wachtNieuw -= dt) <= 0) { wachtNieuw = 2; let memo = null; wortelS.traverse((o) => { if (!reden.has(o)) { memo ??= new Map(); if (o.parent) o.parent.updateMatrixWorld(true); zet(o, memo); } }); }
    for (let k = 0; k < 30 && ver.length; k++) { verI %= ver.length; const v = ver[verI], e = v.d.matrixWorld.elements;
      if (Math.hypot(e[12] - v.x, e[13] - v.y, e[14] - v.z) < 1) { verI++; continue; }
      const memo = new Map(), r = besluit(v.o, memo); reden.set(v.o, r); if (r === "ver" || r === "onder") { v.x = e[12]; v.y = e[13]; v.z = e[14]; verI++; } else { if (!r) { v.o.layers.enable(SPIEGEL); dichtZet(v.o, memo); } ver.splice(verI, 1); } } }
  mesh.userData.spiegel = { cam: spiegelCam, reden, KEUS, dicht };   // voor de meetscripts

  let beurt = 0, dunTel = 0;
  const kijk = new THREE.Vector3(), vorigeKijk = new THREE.Vector3();
  /** Elk beeld (op de telefoon om de drie beelden) de spiegeling opnieuw renderen. verberg = dingen die niet gespiegeld hoeven.
   *  (lokaal 1-12) Telefoon: om de drie beelden, en om de twee zolang de camera draait (meer dan ± 4° sinds de vorige spiegeling),
   *  zodat de rand van de spiegeling bij het rondkijken niet achterloopt. De oude spiegeling blijft intussen op zijn plek in de wereld
   *  (texMat hoort bij het beeld waarmee hij gemaakt is), dus hij schuift niet mee. */
  function stap(dt, verberg = []) {
    mat.uniforms.uT.value += dt; if (wortelS) bijhouden(dt);
    if (api.zonderBeeld?.()) return;   /* geen beeld dit keer (tests zonder beeld, src/main.js): dan ook geen spiegelpas; die tekende de hele scène bij elke teststap */
    const y = mesh.position.y; camera.updateMatrixWorld(); const cp = v1.setFromMatrixPosition(camera.matrixWorld);
    rot.extractRotation(camera.matrixWorld); kijk.set(0, 0, -1).applyMatrix4(rot);
    if (telefoon) { beurt++; if (beurt < KEUS.elke - 1 || (beurt < KEUS.elke && kijk.angleTo(vorigeKijk) < KEUS.draai)) return; beurt = 0; vorigeKijk.copy(kijk); }
    if (api.dunner > 1) { dunTel = (dunTel + 1) % api.dunner; if (dunTel && kijk.angleTo(vorigeKijk) < 0.35) return; vorigeKijk.copy(kijk); }   // (Bob 6-12) Beeld "Laag": de spiegeling maar af en toe vernieuwen (bij flink draaien meteen)
    if (cp.y < y) return; // onder water: geen spiegeling
    doel.copy(kijk).add(cp);
    spiegelCam.position.set(cp.x, 2 * y - cp.y, cp.z); spiegelCam.up.set(0, 1, 0).applyMatrix4(rot); spiegelCam.up.y *= -1; spiegelCam.lookAt(doel.x, 2 * y - doel.y, doel.z);
    spiegelCam.far = camera.far; spiegelCam.near = camera.near; spiegelCam.updateMatrixWorld(); spiegelCam.projectionMatrix.copy(camera.projectionMatrix);
    texMat.copy(bias).multiply(spiegelCam.projectionMatrix).multiply(spiegelCam.matrixWorldInverse);
    // schuin afsnijden bij het wateroppervlak, zodat alles onder water niet in de spiegeling komt
    vlak.setFromNormalAndCoplanarPoint(v2.set(0, 1, 0), v1.set(0, y, 0)); vlak.applyMatrix4(spiegelCam.matrixWorldInverse);
    clip.set(vlak.normal.x, vlak.normal.y, vlak.normal.z, vlak.constant); const pm = spiegelCam.projectionMatrix.elements;
    q.x = (Math.sign(clip.x) + pm[8]) / pm[0]; q.y = (Math.sign(clip.y) + pm[9]) / pm[5]; q.z = -1; q.w = (1 + pm[10]) / pm[14];
    clip.multiplyScalar(2 / clip.dot(q)); pm[2] = clip.x; pm[6] = clip.y; pm[10] = clip.z + 1 - 0.003; pm[14] = clip.w;
    mesh.visible = false; for (const o of verberg) o.userData.wasZichtbaar = o.visible, (o.visible = false); verstopVer(spiegelCam.position);
    // de schaduwkaart niet in de spiegelpas bijwerken: dat doet het gewone beeld (dat ook alle kleine schaduwwerpers ziet; three.js kiest de
    // schaduwwerpers met de lagen van de camera). needsUpdate blijft staan voor het gewone beeld (lokaal 1-12).
    const oud = renderer.getRenderTarget(), sm = renderer.shadowMap, schaduw = sm.autoUpdate, nodig = sm.needsUpdate; sm.autoUpdate = false; sm.needsUpdate = false;
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, spiegelCam); renderer.setRenderTarget(oud); sm.autoUpdate = schaduw; sm.needsUpdate = nodig;
    mesh.visible = true; for (const o of verberg) o.visible = o.userData.wasZichtbaar; for (const d of verstopt) d.visible = true; verstopt.length = 0;
  }
  const api = { mesh, mat, stap, spiegelLaag, dunner: 0 };   // dunner: om de hoeveel beelden de spiegeling vernieuwd wordt (0 = elk beeld; Beeld "Laag")
  return api;
}

/** Maak een materiaal "onder water": hoe dieper onder het oppervlak, hoe meer het opgaat in het groene water.
 *  Zulke dingen worden ná het water getekend, zodat je ze door het heldere water heen ziet. */
export function onderWater(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vOnder;").replace("#include <fog_vertex>", "#include <fog_vertex>\n#ifdef USE_INSTANCING\nvOnder = -(modelMatrix * instanceMatrix * vec4(transformed, 1.0)).y;\n#else\nvOnder = -(modelMatrix * vec4(transformed, 1.0)).y;\n#endif");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vOnder;").replace("#include <fog_fragment>", "{ float o = max(vOnder, 0.0), f = 1.0 - exp(-o * 0.42); gl_FragColor.rgb = mix(gl_FragColor.rgb * vec3(0.85, 0.97, 0.9), vec3(0.16, 0.28, 0.22), f); gl_FragColor.a *= exp(-o * 0.22); }\n#include <fog_fragment>"); };
  mat.transparent = true; mat.depthWrite = true; mat.customProgramCacheKey = () => "onderwater"; return mat;
}
