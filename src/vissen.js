// Het visbestand van de Lot: het stikt er van de vis. Rond de boot zwemmen altijd honderden vissen: meervallen van klein
// tot reus bij de bodem, groepjes karper, scholen brasem, snoekbaarzen, en grote scholen voorn die voorbij trekken.
// Wie te ver weg raakt, verschijnt opnieuw ergens om je heen, dus waar je ook vaart, de rivier zit vol.
// Ze zijn echt te zien in het heldere water (modellen: Sketchfab CC BY, zie README) en op de livescope.
// Aan het oppervlak: kringen van vissen die azen, en af en toe springt er een karper of een voorntje.
import * as THREE from "three";
import { onderWater } from "./water.js";

const tussen = (a, b) => a + Math.random() * (b - a);
// Bob (28-11): geen vissen zichtbaar in het water (ze zwommen stijf als blokken) en geen springende karper. Alleen op de livescope.
const ZICHTBAAR = false, SPRONG = false;
// de verhouding zoals op de Lot: vooral meerval (van klein tot reus), veel kleine vis op de bodem en in scholen, karper zelden
const SOORTEN = {
  Meerval: { model: "meerval", lengte: [0.6, 1.0], boven: [0.1, 1.2], snel: 0.22, kans: 3.0, groep: [1, 1] },
  Karper: { model: "karper", lengte: [0.55, 0.95], boven: [1, 5], snel: 0.45, kans: 0.12, groep: [1, 2] },
  Brasem: { model: "brasem", lengte: [0.3, 0.42], boven: [0.05, 0.5], snel: 0.28, kans: 1.4, groep: [4, 10] }, // de kleine vis die op de bodem schuilt
  Snoekbaars: { model: "snoekbaars", lengte: [0.4, 0.75], boven: [0.3, 2.5], snel: 0.35, kans: 0.5, groep: [1, 3] },
};
/** De lengte van een meerval: de meeste rond 80 cm, minder rond anderhalve meter, een enkele over de twee. */
const meervalLengte = () => { const r = Math.random(); return r < 0.5 ? tussen(0.6, 1.0) : r < 0.8 ? tussen(1.0, 1.5) : r < 0.95 ? tussen(1.5, 1.95) : tussen(1.95, 2.3); };
const NAMEN = Object.keys(SOORTEN);

export async function maakVisbestand(scene, W, { telefoon = false, fx = null, geluid = null } = {}) {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import("../lib/three-addons.js"), import("../lib/meshopt_decoder.mjs")]);
  const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), M = {};
  await Promise.all(["meerval", "karper", "brasem", "snoekbaars", "voorn"].map(async (n) => { M[n] = await L.loadAsync(`assets/vis/${n}.glb?v=${window.VERSIE ?? ""}`); }));
  // elk bestand: kop naar +z, midden in de oorsprong, op een gewone lengte (meerval 1 m, karper 75 cm, brasem 36, snoekbaars 55, voorn 17; in het bestand zelf, issue #16, lokaal 1-12).
  // De lengte van elke vis is een factor op die gewone lengte (L0, gemeten uit het bestand). Tot 1-12 werd elk model hier gedraaid, gecentreerd en op lengte 1 gezet.
  const vorm = {}, L0 = {};
  for (const [n, g] of Object.entries(M)) { g.scene.updateMatrixWorld(true); const delen = []; g.scene.traverse((o) => { if (o.isMesh) { const m = onderWater(o.material.clone()); m.metalness = 0; m.roughness = 0.5; const geo = o.geometry.clone();
      if (o.isSkinnedMesh) { const p = geo.attributes.position, v = new THREE.Vector3(), a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { o.getVertexPosition(i, v); a.set([v.x, v.y, v.z], i * 3); } geo.setAttribute("position", new THREE.BufferAttribute(a, 3)); }   // de karper heeft een skelet: de rusthouding (zonder skelet was hij een klomp; lokaal 1-12)
      geo.morphAttributes = {}; geo.deleteAttribute("skinIndex"); geo.deleteAttribute("skinWeight"); delen.push({ geo: geo.applyMatrix4(o.matrixWorld), mat: m }); } });
    if (n === "voorn") for (const d of delen) d.mat.color = new THREE.Color("#c9d3dc");
    const b = new THREE.Box3(); for (const d of delen) { d.geo.computeBoundingBox(); b.union(d.geo.boundingBox); } L0[n] = b.max.z - b.min.z; vorm[n] = delen; }

  const R = telefoon ? 34 : 40, NIND = telefoon ? 200 : 260, NSCHOOL = telefoon ? 22 : 30;
  const lijst = [], scholen = []; let midden = new THREE.Vector3();
  const bodem = (x, z) => W.diepte(x, z);
  /** Een plek in het water rond het midden (niet te ondiep). */
  // een derde van de vis zoekt de structuur op: rond de muren onder water is het altijd druk
  const bijMuur = () => { const m = W.muren.filter((q) => Math.hypot(q.midden.x - midden.x, q.midden.z - midden.z) < R * 1.4); if (!m.length) return null; const q = m[(Math.random() * m.length) | 0], f = tussen(-0.6, 0.6), dx = q.b[0] - q.a[0], dz = q.b[1] - q.a[1];
    return [q.midden.x + dx * f * 0.5 + tussen(-3.5, 3.5), q.midden.z + dz * f * 0.5 + tussen(-3.5, 3.5)]; };
  const plek = (rmin, rmax, minDiep = 1.5) => { if (Math.random() < 0.33) { const p = bijMuur(); if (p && bodem(p[0], p[1]) > minDiep) return p; } for (let i = 0; i < 25; i++) { const a = Math.random() * 6.283, r = tussen(rmin, rmax), x = midden.x + Math.cos(a) * r, z = midden.z + Math.sin(a) * r; if (bodem(x, z) > minDiep) return [x, z]; } return null; };
  const nieuw = (v, soort, x, z) => { const S = SOORTEN[soort]; Object.assign(v, { soort, x, z, x0: x, z0: z, tx: x, tz: z, h: Math.random() * 6.28, lengte: soort === "Meerval" ? meervalLengte() : tussen(...S.lengte), boven: tussen(...S.boven), zin: 0, d: 0, staart: Math.random() * 6, lok: null, straal: soort === "Meerval" ? 8 : 14 }); v.d = Math.max(0.5, bodem(x, z) - v.boven); return v; };
  const vulGroep = (n0 = 0) => { while (lijst.length < NIND + n0) { const soort = (() => { let r = Math.random() * NAMEN.reduce((s, n) => s + SOORTEN[n].kans, 0); for (const n of NAMEN) if ((r -= SOORTEN[n].kans) <= 0) return n; return "Meerval"; })(), p = plek(4, R); if (!p) break;
      const [g0, g1] = SOORTEN[soort].groep, n = Math.round(tussen(g0, g1)); for (let i = 0; i < n && lijst.length < NIND + n0; i++) { const v = nieuw({}, soort, p[0] + tussen(-2, 2), p[1] + tussen(-2, 2)); lijst.push(v);
        // meervallen zwemmen vaak met z'n tweeën (Bob, 28-11): een maatje van ongeveer dezelfde lengte, schuin achter hem
        if (soort === "Meerval" && v.lengte > 1.0 && Math.random() < 0.45 && lijst.length < NIND + n0 + 6) { const m = nieuw({}, soort, v.x - 0.8, v.z - 0.6); m.lengte = Math.max(0.9, v.lengte + tussen(-0.25, 0.2)); m.leider = v; m.zij = Math.random() < 0.5 ? -1 : 1; lijst.push(m); } } } };
  // de reuzen: in elke diepe kolk één
  const reuzen = W.kolken.map(([x, z, r]) => { const v = nieuw({}, "Meerval", x + tussen(-4, 4), z + tussen(-4, 4)); v.lengte = tussen(2.04, 2.45); v.straal = r * 0.45; v.reus = true; v.boven = 0.3; return v; });
  const nieuweSchool = (q = {}, rmin = 8, rmax = R) => { const p = plek(rmin, rmax, 2.5) ?? [midden.x + 20, midden.z]; const a = Math.random() * 6.28, sn = tussen(0.45, 1.0);
    return Object.assign(q, { x: p[0], z: p[1], vx: Math.sin(a) * sn, vz: Math.cos(a) * sn, d: tussen(0.6, Math.min(5, bodem(p[0], p[1]) - 0.8)), n: 18 + ((Math.random() * 30) | 0), r: tussen(1.2, 3), zaad: Math.random() * 100, lengte: tussen(0.12, 0.22) }); };

  // ---- in 3D: één InstancedMesh per onderdeel per soort ----
  const NMAX = NIND + 12 + 40, inst = {};
  for (const n of ["meerval", "karper", "brasem", "snoekbaars"]) inst[n] = vorm[n].map((d) => { const m = new THREE.InstancedMesh(d.geo, d.mat, NMAX); m.count = 0; m.frustumCulled = false; m.renderOrder = 3; scene.add(m); return m; });
  const VOORN = NSCHOOL * 48, voorn = vorm.voorn.map((d) => { const m = new THREE.InstancedMesh(d.geo, d.mat, VOORN); m.count = 0; m.frustumCulled = false; m.renderOrder = 3; scene.add(m); return m; });
  // kringen op het water
  const ringMat = new THREE.MeshBasicMaterial({ color: "#f4fbff", transparent: true, opacity: 0, depthWrite: false }), ringen = [];
  for (let i = 0; i < 14; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 40).rotateX(-Math.PI / 2), ringMat.clone()); r.visible = false; r.renderOrder = 3; scene.add(r); ringen.push({ r, t: 1, groot: 1 }); }
  const kring = (x, z, groot = 1) => { const k = ringen.find((q) => q.t >= 1) ?? ringen[0]; k.t = 0; k.groot = groot; k.r.position.set(x, 0.015, z); k.r.visible = true; };
  // een springende vis
  const springer = new THREE.Group(); for (const d of vorm.karper) springer.add(new THREE.Mesh(d.geo, d.mat)); springer.visible = false; scene.add(springer);
  const sprong = { t: 1, x: 0, z: 0, h: 0, l: 0.7 };

  // ---------- een kip in het water (S8, lokaal 1-12): een grote meerval komt van onderen en hapt hem weg ----------
  // De meerval zwemt (op de livescope te zien) naar de kip toe, komt onder hem omhoog, breekt met zijn bek door het water en duikt weer weg.
  // Alleen bij de hap is hij in 3D te zien (de vissen zelf staan uit, zie ZICHTBAAR). Zijn aard (van hoe ver, hoe graag, hoe snel): assets/gedrag.json "vis/meerval.glb".kip.
  const happer = new THREE.Group(); for (const d of vorm.meerval) happer.add(new THREE.Mesh(d.geo, d.mat)); happer.visible = false; scene.add(happer);
  const glad = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  let hap = null;
  /** Gaat er een grote meerval op de kip bij p af? Elke meerval die hem opmerkt beslist één keer (gezien = de meervallen die al beslist hebben). */
  function kipJager(p, gezien = new Set(), g = {}) { if (hap || bodem(p.x, p.z) < (g.min_diepte_m ?? 0.7)) return null;
    const rol = (w, s) => (Array.isArray(w) ? tussen(w[0], w[1]) : w ?? s);
    for (const v of lijst.concat(reuzen)) { if (v.vast || v.soort !== "Meerval" || v.lengte < (g.groot_vanaf_m ?? 1.4) || gezien.has(v)) continue;
      const a = (v.kipAard ??= { ziet_m: rol(g.ziet_m, 10), hapt: rol(g.hapt, 0.35), komt_s: rol(g.komt_s, 4) }); if (Math.hypot(v.x - p.x, v.z - p.z) > a.ziet_m) continue;
      gezien.add(v); if (Math.random() < a.hapt) return v; }
    return null; }
  function doeHap(v, p, klaar) { hap = { v, p, klaar, t: 0, T: v.kipAard?.komt_s ?? 4, x0: v.x, z0: v.z, d0: v.d, gehapt: false }; v.vast = true; v.nieuws = false; v.lok = null; }
  const _f = new THREE.Vector3();
  function stapHap(dt, cp) { const H = hap; if (!H) return; const v = H.v, L = v.lengte; H.t += dt; let a = 0, c;
    if (H.t < H.T) {   // erheen en omhoog, onder de kip door
      const f = glad(H.t / H.T); v.h = Math.atan2(H.p.x - v.x, H.p.z - v.z); const sx = H.p.x - Math.sin(v.h) * L * 0.55, sz = H.p.z - Math.cos(v.h) * L * 0.55;
      v.x = H.x0 + (sx - H.x0) * f; v.z = H.z0 + (sz - H.z0) * f; v.d = H.d0 + (0.35 + L * 0.2 - H.d0) * f; c = p3.set(v.x, -v.d, v.z); H.kx = H.p.x; H.kz = H.p.z;
      if (H.t > H.T - 0.5 && !H.bult) { H.bult = true; kring(H.kx, H.kz, 0.8); } }
    else { const s = (H.t - H.T) / 0.8;   // de hap: de kop schiet omhoog door het water, de bek om de kip, en hij rolt terug naar beneden
      a = s < 0.5 ? Math.sin((s / 0.5) * Math.PI / 2) * 1.05 : 1.05 - (s - 0.5) * 3.2; a = Math.max(-0.7, a);
      const bekY = s < 0.45 ? -0.5 + (s / 0.45) * 0.72 : 0.22 - (s - 0.45) * 1.6;
      _f.set(Math.sin(v.h) * Math.cos(a), Math.sin(a), Math.cos(v.h) * Math.cos(a)); c = p3.set(H.kx, bekY, H.kz).addScaledVector(_f, -L * 0.5).addScaledVector(_f.set(Math.sin(v.h), 0, Math.cos(v.h)), Math.max(0, s - 0.45) * 0.8);
      v.x = c.x; v.z = c.z; v.d = Math.max(0.2, -c.y);
      if (s >= 0.4 && !H.gehapt) { H.gehapt = true; kring(H.kx, H.kz, 2.2); kring(H.kx, H.kz, 1.2); fx?.(V3(H.kx, 0, H.kz), 30); H.klaar?.(); }
      if (s >= 1.6) { hap = null; happer.visible = false; v.vast = false; v.d = 1.2; v.x0 = v.x; v.z0 = v.z; v.tx = v.x; v.tz = v.z; return; } }
    happer.visible = c.y > -1.4 && Math.hypot(c.x - cp.x, c.z - cp.z) < 80; happer.position.copy(c); happer.rotation.set(0, v.h, 0); happer.rotateX(-a); happer.scale.setScalar(L / L0.meerval); }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  let ringT = 0, sprongT = tussen(4, 10), klok = 0;
  /** Elk beeld: de vissen laten zwemmen rond `centrum` (de boot) en tekenen. */
  function stap(dt, centrum, camera) {
    klok += dt; midden.copy(centrum); stapHap(dt, camera.position);   // de meerval die een kip pakt (S8, lokaal 1-12)
    if (!lijst.length) { vulGroep(); for (let i = 0; i < NSCHOOL; i++) scholen.push(nieuweSchool({}, 6, R)); }
    // te ver weg: opnieuw ergens om de boot heen (buiten beeld van de livescope)
    for (let i = lijst.length - 1; i >= 0; i--) { const v = lijst[i]; if (v.vast) continue; if (Math.hypot(v.x - midden.x, v.z - midden.z) > R * 1.35) { const p = plek(R * 0.55, R * 1.2); if (p) nieuw(v, v.soort, p[0], p[1]); } }
    for (const s of scholen) { s.x += s.vx * dt; s.z += s.vz * dt; if (Math.random() < dt * 0.05) s.dDoel = tussen(0.8, Math.max(1, bodem(s.x, s.z) - 0.6)); if (s.dDoel != null) s.d += (s.dDoel - s.d) * Math.min(1, dt * 0.25); if (Math.hypot(s.x - midden.x, s.z - midden.z) > R * 1.4 || bodem(s.x, s.z) < s.d + 0.5) nieuweSchool(s, R * 0.5, R * 1.1); }
    const alle = lijst.concat(reuzen);
    for (const v of alle) { if (v.vast) continue;
      if (!v.leider && Math.hypot(v.tx - v.x, v.tz - v.z) < 0.8) { const a = Math.random() * 6.28, r = Math.random() * v.straal; v.tx = v.x0 + Math.cos(a) * r; v.tz = v.z0 + Math.sin(a) * r; }
      if (v.leider && !v.nieuws) { const L = v.leider; if (L.vast || !lijst.includes(L)) v.leider = null; else { const vh = L.h; v.tx = L.x - Math.sin(vh) * 0.9 + Math.cos(vh) * 0.6 * v.zij; v.tz = L.z - Math.cos(vh) * 0.9 - Math.sin(vh) * 0.6 * v.zij; v.boven = L.boven + 0.15; } }   // het maatje volgt
      const dx = v.tx - v.x, dz = v.tz - v.z, l = Math.hypot(dx, dz) || 1, sn = (SOORTEN[v.soort].snel * (0.7 + v.lengte * 0.3) + (v.zin > 0 ? 0.3 : 0)) * (v.leider ? Math.min(2.2, 0.8 + l * 0.6) : 1);
      const nx = v.x + (dx / l) * sn * dt, nz = v.z + (dz / l) * sn * dt; if (bodem(nx, nz) > 0.8) { v.x = nx; v.z = nz; } else { v.tx = v.x0; v.tz = v.z0; }
      let dh = Math.atan2(dx, dz) - v.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); const dr = dh * Math.min(1, dt * 2); v.h += dr; v.draai = (v.draai ?? 0) * 0.9 + (dr / Math.max(dt, 0.001)) * 0.1;
      const doelD = v.lok ?? Math.max(0.4, bodem(v.x, v.z) - v.boven); v.d += (doelD - v.d) * Math.min(1, dt * (v.lok != null ? 1.2 : 0.4)); v.staart += dt * (4 + sn * 8); }
    if (!ZICHTBAAR) { for (const ms of Object.values(inst)) for (const m of ms) m.count = 0; for (const m of voorn) m.count = 0; }
    else {
    // tekenen (alleen wat in de buurt van de camera is; diep onder water zie je het toch niet)
    const cp = camera.position, n = { meerval: 0, karper: 0, brasem: 0, snoekbaars: 0 };
    for (const v of alle) { if (v.verborgen) continue; const dx = v.x - cp.x, dz = v.z - cp.z; if (dx * dx + dz * dz > 45 * 45) continue; const mod = SOORTEN[v.soort].model, i = n[mod]++; if (i >= NMAX) continue;
      m4.compose(p3.set(v.x, -v.d, v.z), q.setFromEuler(e.set(Math.sin(v.staart * 0.5) * 0.04, v.h + Math.sin(v.staart) * 0.08, 0)), s3.setScalar(v.lengte / L0[mod])); for (const m of inst[mod]) m.setMatrixAt(i, m4); }
    for (const [mod, ms] of Object.entries(inst)) for (const m of ms) { m.count = Math.min(NMAX, n[mod]); m.instanceMatrix.needsUpdate = true; }
    let nv = 0; for (const s of scholen) { const dx = s.x - cp.x, dz = s.z - cp.z; if (dx * dx + dz * dz > 40 * 40) continue; const h = Math.atan2(s.vx, s.vz);
      for (let i = 0; i < Math.min(48, s.n) && nv < VOORN; i++) { const a = s.zaad + i * 2.4, o = schoolPunt(s, i); m4.compose(p3.set(o.x, -o.d, o.z), q.setFromEuler(e.set(0, h + Math.sin(klok * 3 + a) * 0.25, 0)), s3.setScalar(s.lengte / L0.voorn)); for (const m of voorn) m.setMatrixAt(nv, m4); nv++; } }
    for (const m of voorn) { m.count = nv; m.instanceMatrix.needsUpdate = true; }
    }
    // kringen en sprongen
    if ((ringT -= dt) <= 0) { ringT = tussen(0.4, 1.6); const s = scholen[(Math.random() * scholen.length) | 0], v = lijst[(Math.random() * lijst.length) | 0];
      if (Math.random() < 0.6 && s && Math.hypot(s.x - midden.x, s.z - midden.z) < 45) { for (let k = 0; k < 3; k++) kring(s.x + tussen(-s.r, s.r), s.z + tussen(-s.r, s.r), tussen(0.3, 0.7)); } else if (v && v.soort === "Karper" && Math.hypot(v.x - midden.x, v.z - midden.z) < 45) kring(v.x, v.z, 1.3); }
    for (const k of ringen) { if (k.t >= 1) continue; k.t = Math.min(1, k.t + dt / 2.6); const s = (0.15 + k.t * 1.6) * k.groot; k.r.scale.set(s, 1, s); k.r.material.opacity = (1 - k.t) * 0.55; if (k.t >= 1) k.r.visible = false; }
    if (SPRONG && (sprongT -= dt) <= 0 && sprong.t >= 1) { sprongT = tussen(6, 16); const p = plek(8, 38, 1.5); if (p) { Object.assign(sprong, { t: 0, x: p[0], z: p[1], h: Math.random() * 6.28, l: tussen(0.5, 0.9) }); fx?.(V3(p[0], 0, p[1]), 10); } }
    if (sprong.t < 1) { const t0 = sprong.t; sprong.t = Math.min(1, sprong.t + dt / 1.1); const f = sprong.t, h = Math.sin(f * Math.PI) * 1.1 * sprong.l, vx = Math.sin(sprong.h), vz = Math.cos(sprong.h);
      springer.visible = f < 0.97; springer.position.set(sprong.x + vx * (f - 0.5) * 1.6, h - 0.2, sprong.z + vz * (f - 0.5) * 1.6); springer.rotation.set(0, sprong.h, 0); springer.rotateX(-Math.cos(f * Math.PI) * 0.9); springer.scale.setScalar(sprong.l / L0.karper);
      if (t0 < 0.82 && f >= 0.82) { fx?.(springer.position.clone().setY(0), 26); kring(springer.position.x, springer.position.z, 1.6); geluid?.(Math.hypot(sprong.x - cp.x, sprong.z - cp.z)); } }
  }
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  /** De plek van vis i in een school (voor de livescope en in 3D). */
  function schoolPunt(s, i) { const a = s.zaad + i * 2.4, f = (i * 0.618) % 1; return { x: s.x + Math.sin(a + klok * 0.3) * s.r * f, z: s.z + Math.cos(a * 1.3 + klok * 0.25) * s.r * f, d: s.d + Math.sin(a * 0.7) * 0.6 * f }; }
  return { lijst, reuzen, scholen, stap, schoolPunt, kipJager, hap: doeHap, get hapBezig() { return hap; }, happer, alle: () => lijst.concat(reuzen), weg: (v) => { const i = lijst.indexOf(v); if (i >= 0) lijst.splice(i, 1); const j = reuzen.indexOf(v); if (j >= 0) reuzen.splice(j, 1); vulGroep(); } };
}
