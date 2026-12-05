// Jans zitmaaier (Bob 5-12): Jan stapt op het tractortje en maait het gazon. Het model is een echte oude Sears-tuintrekker
// ("Vintage SEARS Lawn Tractor" van haohao2210, Sketchfab, CC BY 4.0; tools/maaier/maak.mjs), het geluid een echte opname
// (Freesound #440591 en #440592 van ursenfuns, CC0).
// Het maaien doet echt iets: het gazon (domein-assen x -46..46, z -32..30) is een raster van 25 cm met per vakje hoe lang het gras is.
// - Waar het maaidek onder de maaier overheen gaat, wordt het gras kort; daarna groeit het langzaam weer aan (± 6 minuten).
// - Het lange gras staat als grassprieten op de grond rond de speler (één tekenopdracht, in de vertex-shader neergezet en zo lang als
//   het raster zegt); het korte gras is op de grond lichter, met de strepen van de maairichting (src/grond.js MAAI).
// - Maai je door lang gras, dan vliegen de grassnippers eruit en zakt de motor even in toeren.
import * as THREE from "three";
import { V, klem, afstandXZ, kortsteHoek } from "./wiskunde.js";
import { MAAI } from "./grond.js";

const S = 2.3;                                   // het model is op schaal 1:2,3 (achterwielen 25 cm → 58 cm)
const VELD = { x0: -46, z0: -32, x1: 46, z1: 30, stap: 0.25 }, HSTAP = 0.5;
const GROEI = 1 / 360;                           // per seconde: in 6 minuten weer helemaal lang
const DEK = { b: 0.98, l: 0.5, z: 0.0 };         // het maaidek: breedte, lengte (m) en waar het zit (lokaal z, m vanaf het midden)

/** scene, W, dom, geluid, fx (effecten), laad (laadGlb), plek: domein-plek {x, z, r} waar hij geparkeerd staat. */
export async function maakMaaier({ scene, W, dom, geluid, fx, laad, plek }) {
  // ---------- het model ----------
  const gltf = await laad("autos/zitmaaier.glb"), model = gltf.scene;
  model.scale.setScalar(S); model.position.y = 0.066 * S;   // de wielen op de grond
  const g = new THREE.Group(); g.name = "zitmaaier"; g.add(model); scene.add(g);
  model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  model.updateMatrixWorld(true);
  // de wielen draaien om hun eigen as: elk wiel in een draaipunt in zijn midden (modelassen: x = de as, z = vooruit)
  const wielen = [];
  for (const n of ["wiel_vl", "wiel_vr", "wiel_al", "wiel_ar"]) { const m = model.getObjectByName(n); if (!m) continue;
    const c = new THREE.Box3().setFromObject(m).getCenter(V()), d = new THREE.Object3D(); model.add(d); d.position.copy(model.worldToLocal(c.clone())); d.updateMatrixWorld(true); d.attach(m);
    wielen.push({ d, voor: n.includes("_v"), r: (n.includes("_v") ? 0.0855 : 0.126) * S }); }
  // waar Jan zit en waar het stuur is (modelassen, zonder schaal; gemeten op het model)
  const ZIT = V(-0.017, 0.262, -0.235), STUUR = V(-0.017, 0.392, -0.06), STUURR = 0.072;
  const L = 0.516 * S;   // wielbasis
  { const p = dom.wereld(plek.x, 0, plek.z); g.position.set(p.x, W.hoogte(p.x, p.z), p.z); g.rotation.y = dom.huis.yaw + (plek.r ?? 0); }
  const R = { aan: false, v: 0, stuur: 0, richting: g.rotation.y, start: 0, botsT: 0, wie: null, snipper: 0, last: 0 };

  // ---------- het maaiveld ----------
  const NX = Math.round((VELD.x1 - VELD.x0) / VELD.stap), NZ = Math.round((VELD.z1 - VELD.z0) / VELD.stap);
  const veld = new Uint8Array(NX * NZ * 4), tex = new THREE.DataTexture(veld, NX, NZ, THREE.RGBAFormat);
  tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.needsUpdate = true;
  // domein-assen in de wereld: lx = (p - O)·ex, lz = (p - O)·ez
  const O = dom.wereld(0, 0, 0), ex = dom.wereld(1, 0, 0).sub(O), ez = dom.wereld(0, 0, 1).sub(O);
  const lok = (x, z) => [(x - O.x) * ex.x + (z - O.z) * ex.z, (x - O.x) * ez.x + (z - O.z) * ez.z];
  { // waar gras groeit: op het land, niet in of op gebouwen, steigers, tegels, het terras, het zwembad, grind of asfalt
    const verhard = new Uint8Array(NX * NZ);
    for (const me of W.verhard ?? []) { me.updateMatrixWorld(true); const pos = me.geometry.attributes.position, I = me.geometry.index, v = V(), P = [];
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(me.matrixWorld); const [a, b] = lok(v.x, v.z); P.push([(a - VELD.x0) / VELD.stap, (b - VELD.z0) / VELD.stap]); }
      const n = I ? I.count : pos.count;
      for (let t = 0; t < n; t += 3) { const [A, B, C] = [0, 1, 2].map((k) => P[I ? I.getX(t + k) : t + k]);
        const i0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), i1 = Math.min(NX - 1, Math.ceil(Math.max(A[0], B[0], C[0]))), j0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), j1 = Math.min(NZ - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
        const kant = (p, q, x, y) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = i + 0.5, y = j + 0.5, a = kant(A, B, x, y), b = kant(B, C, x, y), c = kant(C, A, x, y);
          if ((a >= -0.6 && b >= -0.6 && c >= -0.6) || (a <= 0.6 && b <= 0.6 && c <= 0.6)) verhard[j * NX + i] = 1; } } }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, lx = VELD.x0 + (i + 0.5) * VELD.stap, lz = VELD.z0 + (j + 0.5) * VELD.stap, p = dom.wereld(lx, 0, lz);
      const gras = !verhard[k] && W.oever(p.x, p.z) < -0.9 && !W.inHuis(p.x, p.z, 0.05) && W.opSteiger(p.x, p.z) === null && !dom.inToren?.(p.x, p.z) && !W.zwem?.inBad?.(p, -0.3)
        && Math.abs(W.vloer(p.x, p.z) - W.hoogte(p.x, p.z)) < 0.03;
      veld[k * 4] = 255; veld[k * 4 + 1] = 128; veld[k * 4 + 2] = gras ? 255 : 0; veld[k * 4 + 3] = 255; } }
  Object.assign(MAAI.uMO.value.set(O.x, O.z), {}); MAAI.uMEx.value.set(ex.x, ex.z); MAAI.uMEz.value.set(ez.x, ez.z);
  MAAI.uMRect.value.set(VELD.x0, VELD.z0, VELD.x1 - VELD.x0, VELD.z1 - VELD.z0); MAAI.tMaai.value = tex;
  // de hoogte van de grond (voor de sprieten), op het raster van de grond van het domein (0,5 m)
  const HX = Math.round((VELD.x1 - VELD.x0) / HSTAP) + 1, HZ = Math.round((VELD.z1 - VELD.z0) / HSTAP) + 1, hd = new Float32Array(HX * HZ);
  for (let j = 0; j < HZ; j++) for (let i = 0; i < HX; i++) { const p = dom.wereld(VELD.x0 + i * HSTAP, 0, VELD.z0 + j * HSTAP); hd[j * HX + i] = W.hoogte(p.x, p.z); }
  const htex = new THREE.DataTexture(hd, HX, HZ, THREE.RedFormat, THREE.FloatType); htex.magFilter = htex.minFilter = THREE.NearestFilter; htex.needsUpdate = true;

  // ---------- de grassprieten rond de speler ----------
  const NS = 84, SST = 0.27, SPR = 5;   // 84 × 84 plukjes van 5 sprieten, 27 cm uit elkaar (± 23 m in het vierkant)
  const geo = new THREE.InstancedBufferGeometry(); { const pos = [], buig = [], kl = [], c0 = new THREE.Color("#5f8a3a"), c1 = new THREE.Color("#a8c46a");
    for (let s = 0; s < SPR; s++) { const a = (s / SPR) * Math.PI * 2 + s * 1.7, r = 0.035 * ((s * 37) % 5) / 4, ox = Math.cos(a) * r, oz = Math.sin(a) * r, w = 0.007 + 0.003 * (s % 2);
      const bx = -Math.sin(a) * w, bz = Math.cos(a) * w, lean = 0.25 + 0.2 * ((s * 13) % 3) / 2, h = 0.75 + 0.25 * ((s * 7) % 4) / 3;
      pos.push(ox - bx, 0, oz - bz, ox + bx, 0, oz + bz, ox, h, oz); buig.push(0, 0, 0, 0, Math.cos(a) * lean, Math.sin(a) * lean);
      for (const c of [c0, c0, c1]) kl.push(c.r, c.g, c.b); }
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("aBuig", new THREE.Float32BufferAttribute(buig, 2)); geo.setAttribute("color", new THREE.Float32BufferAttribute(kl, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const idx = new Float32Array(NS * NS * 2); for (let j = 0; j < NS; j++) for (let i = 0; i < NS; i++) idx.set([i, j], (j * NS + i) * 2);
    geo.setAttribute("aIdx", new THREE.InstancedBufferAttribute(idx, 2)); geo.instanceCount = NS * NS; }
  const U = { uPatch: { value: new THREE.Vector2() }, uMid: { value: new THREE.Vector2() }, uStap: { value: SST }, uStraal: { value: NS * SST * 0.46 }, uLang: { value: 0.13 }, tH: { value: htex }, uHRaster: { value: new THREE.Vector4(VELD.x0, VELD.z0, HSTAP, 0) } };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  mat.customProgramCacheKey = () => "maaigras";
  mat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U, MAAI);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
      attribute vec2 aIdx, aBuig; uniform vec2 uPatch, uMid, uMO, uMEx, uMEz; uniform float uStap, uStraal, uLang; uniform vec4 uMRect, uHRaster; uniform sampler2D tMaai; uniform highp sampler2D tH;
      float hoogteH(vec2 l) { vec2 f = (l - uHRaster.xy) / uHRaster.z; ivec2 n = textureSize(tH, 0); vec2 c = clamp(f, vec2(0.0), vec2(n - 1) - 0.001); ivec2 i = ivec2(floor(c)); vec2 t = c - vec2(i);
        float a = texelFetch(tH, i, 0).r, b = texelFetch(tH, i + ivec2(1, 0), 0).r, d = texelFetch(tH, i + ivec2(0, 1), 0).r, e = texelFetch(tH, i + ivec2(1, 1), 0).r; return mix(mix(a, b, t.x), mix(d, e, t.x), t.y); }`)
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = vec3(0.0, 1.0, 0.0);")
      .replace("#include <begin_vertex>", `
      vec2 cel = uPatch + aIdx * uStap, hc = floor(cel / uStap + 0.5);
      float h1 = fract(sin(dot(hc, vec2(12.9898, 78.233))) * 43758.5453), h2 = fract(sin(dot(hc, vec2(39.3468, 11.135))) * 24634.6345);
      vec2 wp = cel + (vec2(h1, h2) - 0.5) * uStap * 0.95, dm = wp - uMO, lc = vec2(dot(dm, uMEx), dot(dm, uMEz)), um = (lc - uMRect.xy) / uMRect.zw;
      float binnen = step(0.0, um.x) * step(0.0, um.y) * step(um.x, 1.0) * step(um.y, 1.0); vec4 mm = texture2D(tMaai, um);
      float rand = 1.0 - smoothstep(uStraal * 0.62, uStraal, length(wp - uMid));
      float lengte = binnen * step(0.5, mm.b) * rand * mix(0.018, uLang, mm.r) * (0.65 + 0.7 * h2);
      float an = h1 * 6.2832, ca = cos(an), sa = sin(an); vec2 xz = position.xz + aBuig * position.y * lengte * 2.2; xz = vec2(ca * xz.x - sa * xz.y, sa * xz.x + ca * xz.y);
      vec3 transformed = vec3(wp.x + xz.x, hoogteH(lc) - 0.008 + position.y * lengte, wp.y + xz.y);`)
      .replace("#include <color_vertex>", "#include <color_vertex>\n { vec2 hk = floor((uPatch + aIdx * uStap) / uStap + 0.5); vColor.rgb *= 0.82 + 0.3 * fract(sin(dot(hk, vec2(39.3468, 11.135))) * 24634.6345); }");
    /* de achterkant van een spriet niet donker maken (dubbelzijdig): altijd de normaal omhoog, zoals de grond eronder */
    sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n normal = normalize(vNormal);"); };
  const gras = new THREE.Mesh(geo, mat); gras.frustumCulled = false; gras.receiveShadow = true; gras.castShadow = false; gras.userData.bundelEigen = true; gras.name = "maaigras"; scene.add(gras);

  // ---------- maaien ----------
  const cel = (lx, lz) => { const i = Math.floor((lx - VELD.x0) / VELD.stap), j = Math.floor((lz - VELD.z0) / VELD.stap); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; };
  let vuil = 0, groeiT = 0;
  /** Maai onder het dek (wereld-midden m, richting yaw). Geeft hoeveel lang gras er net af ging (0..). */
  function maai(m, yaw) { const [mx, mz] = lok(m.x, m.z), fx = Math.sin(yaw), fz = Math.cos(yaw), lf = [fx * ex.x + fz * ex.z, fx * ez.x + fz * ez.z], lr = [lf[1], -lf[0]];
    const streep = (Math.abs(lf[0]) > Math.abs(lf[1]) ? lf[0] : lf[1]) > 0 ? 235 : 20, r = Math.hypot(DEK.b, DEK.l) / 2; let af = 0;
    for (let lz = mz - r; lz <= mz + r; lz += VELD.stap) for (let lx = mx - r; lx <= mx + r; lx += VELD.stap) { const k = cel(lx, lz); if (k < 0 || !veld[k * 4 + 2]) continue;
      const cx = VELD.x0 + (Math.floor((lx - VELD.x0) / VELD.stap) + 0.5) * VELD.stap - mx, cz = VELD.z0 + (Math.floor((lz - VELD.z0) / VELD.stap) + 0.5) * VELD.stap - mz;
      if (Math.abs(cx * lf[0] + cz * lf[1]) > DEK.l / 2 || Math.abs(cx * lr[0] + cz * lr[1]) > DEK.b / 2) continue;
      if (veld[k * 4] > 40) { af += veld[k * 4] / 255; veld[k * 4] = 0; vuil++; } else veld[k * 4] = 0; veld[k * 4 + 1] = streep; }
    return af; }
  function groei(d) { let n = 0; for (let k = 0; k < NX * NZ; k++) { const i = k * 4; if (veld[i + 2] && veld[i] < 255) { veld[i] = Math.min(255, veld[i] + d); n++; } } return n > 0; }
  /** hoe lang het gras is op deze plek (wereld): 0 = net gemaaid, 1 = lang; null = daar groeit geen gras */
  function lengte(x, z) { const [lx, lz] = lok(x, z), k = cel(lx, lz); return k < 0 || !veld[k * 4 + 2] ? null : veld[k * 4] / 255; }

  // ---------- rijden ----------
  const bomen = W.bomenLijst ?? [];
  function vrij(x, z) { if (W.inHuis(x, z, 0.15) || W.inWater(x, z) || W.oever(x, z) > -0.4 || W.opSteiger(x, z) !== null || dom.inToren?.(x, z) || W.inBlok?.(x, z, 0.05) || W.inTafel?.(x, z) || W.zwem?.inBad?.(V(x, 0, z), -0.35) || W.iemandBij?.(x, z, 0.42, R.wie)) return false;
    for (const b of bomen) if ((x - b.x) ** 2 + (z - b.z) ** 2 < 0.2) return false; return true; }
  const zitW = () => model.localToWorld(ZIT.clone()), dekW = () => g.localToWorld(V(0, 0, DEK.z));
  return {
    g, lengte, veld: { NX, NZ, stap: VELD.stap },
    get aan() { return R.aan; }, get v() { return R.v; },
    /** Sta je naast de maaier (binnen 2,2 m)? */
    bij(p) { return !R.aan && afstandXZ(g.position, p) < 2.2; },
    /** Hoeveel van het gazon is kort (0..1)? (voor de test) */
    kort() { let k = 0, n = 0; for (let i = 0; i < NX * NZ; i++) if (veld[i * 4 + 2]) { n++; if (veld[i * 4] < 128) k++; } return n ? k / n : 0; },
    stapIn(w) { Object.assign(R, { aan: true, wie: w, v: 0, stuur: 0, richting: g.rotation.y, start: 1.2 }); geluid.speel("maaier-start", { gain: 0.8 }); w.m.zet("zitten", 1, 0, true); },
    /** Uitstappen: links naast de maaier, anders rechts of erachter. Geeft de plek, of null als je klem staat. */
    stapUit() { const c = Math.cos(R.richting), s = Math.sin(R.richting);
      for (const [zij, langs] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) { const x = g.position.x + c * zij * 0.95 + s * langs * 1.4, z = g.position.z - s * zij * 0.95 + c * langs * 1.4;
        if (!W.inHuis(x, z, 0.2) && !W.inWater(x, z) && W.oever(x, z) < -0.3) { R.aan = false; R.wie = null; R.v = 0; geluid.zet("maaier", 0); return V(x, W.vloer(x, z), z); } }
      return null; },
    /** Meteen eraf (naar het menu): de motor uit, de maaier blijft staan waar hij staat. */
    stop() { if (!R.aan) return; R.aan = false; R.wie = null; R.v = 0; geluid.zet("maaier", 0); },
    /** Rijden en maaien: dt, invoer { x (sturen), y (gas/remmen) }. */
    stap(dt, { x: stuurIn, y: gas }) {
      R.start = Math.max(0, R.start - dt); if (R.start > 0) gas = 0;
      const top = 2.8, snel0 = Math.abs(R.v);
      if (gas > 0.05) R.v += gas * (R.v < -0.2 ? 6 : 2.6 * (1 - 0.6 * Math.max(0, R.v) / top)) * dt;
      else if (gas < -0.05) R.v += gas * (R.v > 0.2 ? 6 : 1.8) * dt;
      else R.v -= Math.sign(R.v) * Math.min(snel0, 2.2 * dt);
      R.v = klem(R.v, -1.3, top);
      let sx = klem(stuurIn * 1.2, -1, 1); sx *= 0.4 + 0.6 * Math.abs(sx);
      const doel = sx * 0.62, tempo = 3 * dt; R.stuur += klem(doel - R.stuur, -tempo, tempo);
      const oud = R.richting, ox = g.position.x, oz = g.position.z;
      R.richting -= (R.v * Math.tan(R.stuur)) / L * dt;
      const vx = Math.sin(R.richting), vz = Math.cos(R.richting), nx = ox + vx * R.v * dt, nz = oz + vz * R.v * dt;
      const hb = 0.48, hl = 0.82, kant = R.v >= 0 ? 1 : -1;
      const raakt = (x0, z0, r) => { const rx = Math.sin(r), rz = Math.cos(r); for (const [px, pz] of [[hb, hl * kant], [-hb, hl * kant], [0, hl * kant], [hb, 0], [-hb, 0]]) { const x = x0 + rz * px + rx * pz, z = z0 - rx * px + rz * pz; if (!vrij(x, z)) return true; } return false; };
      if (!raakt(nx, nz, R.richting)) g.position.set(nx, g.position.y, nz);
      else { if (snel0 > 1 && R.botsT <= 0) { geluid.speel("boot-bots", { gain: Math.min(0.8, snel0 / 3), rate: 0.8 }); R.botsT = 0.5; } R.v *= -0.2; R.richting = oud; }
      R.botsT -= dt;
      // het terrein volgen (helling voor/achter en opzij)
      const rz = Math.cos(R.richting), rx = Math.sin(R.richting), h = (px, pz) => W.hoogte(g.position.x + rz * px + rx * pz, g.position.z - rx * px + rz * pz);
      const vl = h(hb, 0.6), vr = h(-hb, 0.6), al = h(hb, -0.6), ar = h(-hb, -0.6), y = (vl + vr + al + ar) / 4;
      g.position.y += (y - g.position.y) * Math.min(1, dt * 10);
      g.rotation.set(0, 0, 0); g.rotateY(R.richting); g.rotateX(Math.atan2((al + ar) / 2 - (vl + vr) / 2, 1.2)); g.rotateZ(Math.atan2((vr + ar) / 2 - (vl + al) / 2, 2 * hb));
      for (const w of wielen) { w.d.rotation.x += (R.v * dt) / w.r; if (w.voor) w.d.rotation.y = -R.stuur * 0.8; }
      g.updateMatrixWorld(true);
      // maaien: alles onder het dek, zolang hij rijdt (en de motor loopt)
      let af = 0; if (Math.abs(R.v) > 0.12 && R.start <= 0) af = maai(dekW(), R.richting);
      R.last += (Math.min(1, af * 0.6) - R.last) * Math.min(1, dt * 4);   // hoe zwaar hij het heeft (lang gras)
      if (af > 0 && fx?.deeltje) { R.snipper += af * 2.2; const rechts = V(-rz, 0, rx);   // de snippers komen er rechts uit
        while (R.snipper > 1) { R.snipper -= 1; const p = g.position.clone().addScaledVector(rechts, 0.55).add(V(0, 0.12, 0));
          fx.deeltje(p, { leven: 0.5 + Math.random() * 0.5, kleur: Math.random() < 0.5 ? "#7d9a3e" : "#a3b860", r0: 0.03, r1: 0.06, v: rechts.clone().multiplyScalar(1.4 + Math.random()).add(V((Math.random() - 0.5) * 0.6, 0.6 + Math.random() * 0.8, (Math.random() - 0.5) * 0.6)), g: 6, a: 0.95 }); } }
      geluid.zet("maaier", 0.4 + Math.min(0.3, Math.abs(gas) * 0.25), 0.85 + Math.min(0.45, Math.abs(R.v) / top * 0.35 + Math.abs(gas) * 0.12) - R.last * 0.12);
    },
    /** Jan op de stoel: billen op de zitting, handen aan het stuur. Na stap(). */
    zet(w) { w.g.rotation.set(0, R.richting, 0); w.m.zet("zitten"); w.m.mixer.update(0); w.g.position.set(0, 0, 0); w.g.updateMatrixWorld(true);
      const heup = w.m.heup.getWorldPosition(V()), z = zitW(); w.g.position.set(z.x - heup.x, z.y - heup.y + 0.06, z.z - heup.z); w.g.quaternion.copy(g.quaternion); w.g.updateMatrixWorld(true);
      const st = model.localToWorld(STUUR.clone()), rechts = V(-1, 0, 0).applyQuaternion(g.quaternion), achter = V(0, 0, -1).applyQuaternion(g.quaternion);
      for (const [k, t] of [["L", -1], ["R", 1]]) { const hand = st.clone().addScaledVector(rechts, t * STUURR * S * 0.85); w.m.arm(k, hand, V(0, -1, 0).addScaledVector(rechts, t * 0.8).addScaledVector(achter, 0.3)); } },
    /** De camera: achter de maaier aan, iets hoog. */
    camera(camera, dt) { const r = R.richting + (R.v < -0.4 ? Math.PI : 0) - R.stuur * 0.3, d = 4.4;
      const doel = g.position.clone().add(V(-Math.sin(r) * d, 2.3, -Math.cos(r) * d)); camera.position.lerp(doel, Math.min(1, dt * 3)); camera.lookAt(g.position.x, g.position.y + 0.9, g.position.z); },
    /** Elk beeld (ook als niemand rijdt): het gras groeit aan, de sprieten staan rond p (wereld), de textuur bijwerken. */
    altijd(dt, p) { groeiT += dt; if (groeiT > 2) { const d = Math.floor(groeiT * GROEI * 255); if (d >= 1) { if (groei(d)) vuil++; groeiT -= d / (GROEI * 255); } }   /* de rest telt mee voor de volgende keer */
      if (vuil) { tex.needsUpdate = true; vuil = 0; }
      U.uPatch.value.set(Math.floor(p.x / SST) * SST - (NS / 2) * SST, Math.floor(p.z / SST) * SST - (NS / 2) * SST); U.uMid.value.set(p.x, p.z); },
  };
}
