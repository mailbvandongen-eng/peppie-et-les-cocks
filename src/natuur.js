// Echte bomen (Sketchfab, CC BY 4.0, zie README): esdoorns in de bossen en heggen, treurwilgen langs het water,
// Italiaanse populieren in de rij achter het huis. Dichtbij het volle model, ver weg een plaatje van dezelfde boom
// (de esdoorns hebben er zelf een; voor de wilg en de populier maken we het bij het laden). Elke soort is één
// InstancedMesh per onderdeel, dus duizend bomen kosten maar een handvol tekenopdrachten.
import * as THREE from "three";
import { laadGlb } from "./lader.js";

const SOORTEN = {
  // Bob 30-11: de esdoorns waren van dichtbij een oerwoud van platte vlakken. Nu bomen uit EZ-Tree (Daniel Greenheck, MIT) met
  // echte schors (Poly Haven, CC0): eiken en essen, gemaakt met tools/bomen/ (afbeeldingen 512 px, zuinig voor de iPhone).
  esdoorn: { bestand: "eztree-boom", varianten: [1, 2, 3, 4, 5, 6].map((i) => ({ naam: `boom${i}`, dicht: new RegExp(`^boom${i}_`), ver: null })), dichtbij: 75 },
  struik: { bestand: "eztree-struik", varianten: [1, 2, 3].map((i) => ({ naam: `struik${i}`, dicht: new RegExp(`^struik${i}_`), ver: null })), dichtbij: 70 },
  populier: { bestand: "populier", varianten: [{ naam: "pop", dicht: /./, ver: null }], dichtbij: 140 },
  wilg: { bestand: "wilg", varianten: [{ naam: "wilg", dicht: /./, ver: null }], dichtbij: 90 },
};
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };

/** Een plaatje van het model van voren, met doorzichtige achtergrond, op twee gekruiste vlakken. */
function maakPlaatje(renderer, delen, maat) {
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight("#e4f0ff", "#56603e", 1.6)); const z = new THREE.DirectionalLight("#fff4e0", 2.2); z.position.set(3, 6, 5); sc.add(z);
  for (const d of delen) sc.add(new THREE.Mesh(d.geo, d.mat));
  const b = maat, h = b.max.y - b.min.y, w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z), cam = new THREE.OrthographicCamera(-w / 2, w / 2, b.max.y, b.min.y, -100, 100); cam.position.set(0, 0, 10); cam.lookAt(0, 0, 0);
  const rt = new THREE.WebGLRenderTarget(256, Math.round((256 * h) / w), { samples: 4 }), oud = renderer.getRenderTarget(), kleur = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha();
  renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, cam); renderer.setRenderTarget(oud); renderer.setClearColor(kleur, a);
  const g = new THREE.PlaneGeometry(w, h).translate(0, b.min.y + h / 2, 0), g2 = g.clone().rotateY(Math.PI / 2);
  const geo = new THREE.BufferGeometry(); const pos = [...g.attributes.position.array, ...g2.attributes.position.array], uv = [...g.attributes.uv.array, ...g2.attributes.uv.array], nor = [...g.attributes.normal.array, ...g2.attributes.normal.array];
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex([0, 2, 1, 2, 3, 1, 4, 6, 5, 6, 7, 5]);
  return { geo, mat: new THREE.MeshBasicMaterial({ map: rt.texture, alphaTest: 0.45, side: THREE.DoubleSide, transparent: false }) };
}

// Bomen uit beeld (Bob 30-11: "die bomen staan behoorlijk in de weg"). Zoals in de meeste spellen met een camera achter de
// speler: bladeren en takken vlak voor de camera, en alles in een buis tussen de camera en je figuur, worden met een
// fijn rasterpatroon doorzichtig (dithering, dus geen gedoe met de tekenvolgorde). Je figuur blijft altijd te zien.
// Bob 1-12: dat raster gaf een waas als je door de bomen keek; nu wordt het stuk in de buis gewoon weggelaten (een schoon gat, geen waas).
const ZICHT = { uSpeler: { value: new THREE.Vector3(0, -999, 0) } };
function doorzicht(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSpeler = ZICHT.uSpeler;
    sh.vertexShader = "varying vec3 vWereldZ;\n" + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n  { vec4 wz = vec4(transformed, 1.0);\n  #ifdef USE_INSTANCING\n  wz = instanceMatrix * wz;\n  #endif\n  vWereldZ = (modelMatrix * wz).xyz; }");
    sh.fragmentShader = "uniform vec3 uSpeler;\nvarying vec3 vWereldZ;\n" + sh.fragmentShader.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
  { vec3 doel = uSpeler + vec3(0.0, 1.0, 0.0), ab = doel - cameraPosition; float L = length(ab); vec3 rr = ab / max(L, 1e-3);
    float t = dot(vWereldZ - cameraPosition, rr), dl = length(vWereldZ - (cameraPosition + rr * clamp(t, 0.0, L)));
    float weg = (t > 0.0 && t < L - 0.5 && uSpeler.y > -900.0) ? 1.0 - smoothstep(0.9, 2.0, dl) : 0.0;
    weg = max(weg, 1.0 - smoothstep(1.4, 3.2, distance(vWereldZ, cameraPosition)));
    if (weg > 0.5) discard; }`);   /* (Bob 1-12) een schoon gat in plaats van een raster: dat raster gaf een waas over het beeld */
  };
  mat.customProgramCacheKey = () => "doorzicht";
}
export async function laadBomen(renderer, scene, lijst, { telefoon = false } = {}) {
  const modellen = {};
  await Promise.all(Object.values(SOORTEN).map(async (s) => { modellen[s.bestand] = await laadGlb(`bomen/${s.bestand}.glb`); }));
  const groepen = []; // per variant: { soort, dicht: [InstancedMesh], ver: InstancedMesh, bomen: [...] }
  const q = new THREE.Quaternion(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  for (const [soortNaam, S] of Object.entries(SOORTEN)) {
    const sc = modellen[S.bestand].scene; sc.updateMatrixWorld(true);
    const bomen = lijst.filter((b) => b.soort === soortNaam); if (!bomen.length) continue;
    const per = S.varianten.map(() => []); for (const b of bomen) per[Math.floor(hash(b.x, b.z) * S.varianten.length)].push(b);
    S.varianten.forEach((va, i) => { const mijn = per[i]; if (!mijn.length) return;
      const pak = (re) => { const uit = []; sc.traverse((o) => { if (o.isMesh && re.test(o.name)) { const mat = o.material.clone(); if (mat.alphaTest || mat.transparent || mat.alphaMode === "MASK" || /leaf|Cluster|branch|Billboard|lf/i.test(mat.name)) Object.assign(mat, { alphaTest: 0.45, transparent: false, side: THREE.DoubleSide }); mat.metalness = 0; mat.roughness = 0.9; const geo = o.geometry.clone(); geo.morphAttributes = {}; for (const n of ["position", "normal"]) { const a = geo.attributes[n]; if (a && !(a.array instanceof Float32Array)) { const f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) f.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3); geo.setAttribute(n, new THREE.BufferAttribute(f, 3)); } }   /* meshopt slaat de punten op als kleine gehele getallen: eerst naar gewone getallen, anders lopen ze vast bij het schalen (scherven) */
          uit.push({ geo: geo.applyMatrix4(o.matrixWorld), mat }); } }); return uit; };
      const dicht = pak(va.dicht); if (!dicht.length) return;
      // op de grond zetten: stamvoet in de oorsprong, hoogte 1
      const b = new THREE.Box3(); for (const d of dicht) { d.geo.computeBoundingBox(); b.union(d.geo.boundingBox); }
      const c = b.getCenter(new THREE.Vector3()), h = b.max.y - b.min.y, zet = (g) => g.translate(-c.x, -b.min.y, -c.z).scale(1 / h, 1 / h, 1 / h);
      for (const d of dicht) zet(d.geo); let ver = null; // ook voor de esdoorns een eigen plaatje: hun meegeleverde kruisjes tonen strepen
      const maat = new THREE.Box3(); for (const d of dicht) { d.geo.computeBoundingBox(); maat.union(d.geo.boundingBox); }
      if (!ver) ver = maakPlaatje(renderer, dicht, maat);
      const n = mijn.length, dm = dicht.map((d) => { doorzicht(d.mat); const m = new THREE.InstancedMesh(d.geo, d.mat, n); m.castShadow = true; m.receiveShadow = false; m.count = 0; m.frustumCulled = false; scene.add(m); return m; });
      const vm = new THREE.InstancedMesh(ver.geo, ver.mat, n); vm.count = 0; vm.frustumCulled = false; vm.castShadow = false; scene.add(vm);
      // de vaste matrix per boom (plek, draai, maat; de populieren iets in de grond, want hun wortels steken uit)
      const mats = mijn.map((bm) => { const zak = soortNaam === "populier" ? 0.025 * bm.h : 0.01 * bm.h; return new THREE.Matrix4().compose(v.set(bm.x, bm.y - zak, bm.z), q.setFromAxisAngle(Y, hash(bm.z, bm.x) * 6.28), s3.setScalar(bm.h * (0.92 + hash(bm.x + 1, bm.z) * 0.16))); });
      // (13-12, snelheidsronde 2) de bomen buiten beeld die wel schaduw in beeld kunnen werpen: dezelfde meshes, maar alleen op laag 5
      // (alleen de schaduwcamera ziet die, zie src/bundel.js "schaduw apart"), dus niet in het beeld en niet in de spiegeling
      const ds = dicht.map((d, k) => { const m = new THREE.InstancedMesh(d.geo, d.mat, n); m.castShadow = true; m.receiveShadow = false; m.count = 0; m.frustumCulled = false; m.layers.set(5); m.userData.bundelEigen = true; scene.add(m); return m; });
      groepen.push({ soort: soortNaam, dichtbij: S.dichtbij * (telefoon ? 0.7 : 1), dm, ds, vm, bomen: mijn, mats, h: maat.max.y - maat.min.y });
    });
  }
  let wacht = 0; const cp = new THREE.Vector3(), kijk = new THREE.Vector3(), vorigP = new THREE.Vector3(1e9, 0, 0), vorigK = new THREE.Vector3();
  // (13-12, snelheidsronde 2) Alleen de bomen in beeld (plus een ruime marge van 35° naast het beeld en alles binnen 15 m) gaan naar het
  // beeld; een boom achter je die schaduw in beeld kan werpen (binnen het schaduwgebied plus zijn eigen hoogte) alleen naar de schaduwkaart.
  // Eerst werden alle bomen binnen de afstand getekend, ook achter je, en allemaal ook in de schaduwkaart. Wat je ziet blijft hetzelfde.
  // Opnieuw gekozen zodra de camera 5° draait of 1 m verplaatst, en anders elke 0,35 s. ?bomenoud zet het uit.
  const OUD = typeof location !== "undefined" && location.search.includes("bomenoud");
  /** camera: de camera van het beeld; schaduw: () => { x, z, r } het gebied van de schaduwkaart (of null). */
  function stap(dt, camera, schaduw = null) { wacht -= dt; cp.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(kijk);
    if (wacht > 0 && (OUD || (cp.distanceToSquared(vorigP) < 1 && kijk.dot(vorigK) > Math.cos(0.087)))) return; wacht = 0.35; vorigP.copy(cp); vorigK.copy(kijk);
    const fl = Math.hypot(kijk.x, kijk.z), alles = OUD || fl < 0.5, kx = kijk.x / (fl || 1), kz = kijk.z / (fl || 1);
    const half = camera.isPerspectiveCamera ? Math.atan(Math.tan((camera.fov * Math.PI) / 360) * Math.max(camera.aspect, 1)) : Math.PI, grens = Math.cos(Math.min(Math.PI, half + 0.61));
    const sg = !OUD && schaduw ? schaduw() : null;
    // valt de schaduw van een boom achter je (zijn top: sx, sz meter per meter hoogte, van de zon af) wel in beeld? Zo niet, dan hoeft hij niet in de schaduwkaart
    const zieSchaduw = (x, z) => { const dx = x - cp.x, dz = z - cp.z, dd = dx * dx + dz * dz; return dd < 225 || (dx * kx + dz * kz) / Math.sqrt(dd) > grens; };
    for (const g of groepen) { let nd = 0, ns = 0, nv = 0; const d2 = g.dichtbij * g.dichtbij;
      for (let i = 0; i < g.bomen.length; i++) { const b = g.bomen[i], dx = b.x - cp.x, dz = b.z - cp.z, dd = dx * dx + dz * dz, d = Math.sqrt(dd);
        const inBeeld = alles || dd < 225 || (dx * kx + dz * kz) / d > grens;
        if (dd < d2) { if (inBeeld) { for (const m of g.dm) m.setMatrixAt(nd, g.mats[i]); nd++; }
          else if (sg && Math.hypot(b.x - sg.x, b.z - sg.z) < sg.r + b.h * 1.2 && (sg.sx === undefined || zieSchaduw(b.x + sg.sx * b.h, b.z + sg.sz * b.h) || zieSchaduw(b.x + sg.sx * b.h * 0.5, b.z + sg.sz * b.h * 0.5))) { for (const m of g.ds) m.setMatrixAt(ns, g.mats[i]); ns++; } }
        else if (inBeeld) g.vm.setMatrixAt(nv++, g.mats[i]); }
      for (const m of g.dm) { m.count = nd; m.instanceMatrix.needsUpdate = true; } for (const m of g.ds) { m.count = ns; m.instanceMatrix.needsUpdate = true; m.layers.mask = 1 << 5; } g.vm.count = nv; g.vm.instanceMatrix.needsUpdate = true; } }
  /** De plek van je figuur (of null): wat ertussen staat wordt doorzichtig. */
  const zicht = (p) => { if (p) ZICHT.uSpeler.value.copy(p); else ZICHT.uSpeler.value.set(0, -999, 0); };
  return { stap, groepen, zicht };
}
