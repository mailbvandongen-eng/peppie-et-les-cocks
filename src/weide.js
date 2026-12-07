// De schapenweide en de dieren van het erf (Bob 1-12). Naast de oprit de weide met prikkeldraad: drie schapen en een bok. De bok
// bespringt de schapen regelmatig van achteren en begint dan te rijen; het schaap blaat dan angstig. Over het erf loopt een ezel met
// een paardendeken om. Onder de bomen bij de oostgrens de kippenren met het hok, en het schuurtje waar de ezel slaapt.
// Bronnen (zie assets/bronnen.json): schaap "Sheep" van kenchoo, ramshoorns "Ram Horns" van WolkaiserDrake, ezel "Realistic Animated
// Donkey" van WildMesh_3D, kippenhok "Chicken Coop (Free)" van wolfgar74, schuurtje "Wooden Garden Shed" van Poligonik, prikkeldraad
// "Wire Fence" van Pixel-bit (Sketchfab, CC BY 4.0); geluiden van Freesound (CC0). Het schaap heeft een echte rustbeweging (ademen,
// knipperen, krabben met een voorpoot); lopen, grazen en het bespringen doen we met zijn eigen botten (src/weide.js: poseer).
import * as THREE from "three";
import { V, tussen, kortsteHoek, hoekVerschil, hoekNaar, afstandXZ } from "./wiskunde.js";

const ZIJ = V(1, 0, 0);   // de dwarsas van een dier (het model kijkt naar +z)

/** Een bot draaien om een as in de assen van het model (niet die van het bot zelf: elk skelet heeft andere assen). */
const _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), _a = new THREE.Vector3();
function draai(bot, as, hoek, model) {
  if (!bot || !hoek) return;
  bot.parent.getWorldQuaternion(_p); model.getWorldQuaternion(_q);
  _a.copy(as).applyQuaternion(_q).applyQuaternion(_p.invert());   // de as van het model, in de assen van de ouder van het bot
  bot.quaternion.premultiply(_q.setFromAxisAngle(_a.normalize(), hoek));
}

/** Een schaap (of de bok): het model, de echte rustbeweging, en de botten voor lopen, grazen en springen. */
export function maakSchaap(bron, { bok = false, hoorns = null, clone }) {
  const g = new THREE.Group(), kantel = new THREE.Group(), m = clone(bron.scene); g.add(kantel); kantel.add(m);
  const S = (bok ? 1.12 : 1) * 0.16; m.scale.setScalar(S); m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; } });
  const bot = (re) => { let b = null; m.traverse((o) => { if (!b && o.isBone && re.test(o.name)) b = o; }); return b; };
  const B = { lijf: bot(/^Body/), voorL: bot(/^FrontUpperLeg\.?L/), voorR: bot(/^FrontUpperLeg\.?R/), voorLo: bot(/^FrontLowerLeg\.?L/), voorRo: bot(/^FrontLowerLeg\.?R/),
    achterL: bot(/^BackLeg\.?L/), achterR: bot(/^BackLeg\.?R/), achterLo: bot(/^BackLowerLeg\.?L/), achterRo: bot(/^BackLowerLeg\.?R/),
    nek1: bot(/^Neck1/), nek2: bot(/^Neck2/), nek3: bot(/^Neck3/), kop: bot(/^Head/), staart: bot(/^Tail1/) };
  // de bewegingen: de eigen rust van het schaap, en lopen, draven en grazen van de ezel overgezet op zijn skelet (tools/weide/ezel2schaap.py, Bob 1-12: "beter lopende schapen")
  const mixer = new THREE.AnimationMixer(m), clip = (n) => bron.animations.find((c) => c.name === n), act = (n) => { const c = clip(n); if (!c) return null; const a = mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); a.time = Math.random() * c.duration; return a; };
  const rust = act("Animation") ?? mixer.clipAction(bron.animations[0]); rust.play(); rust.setEffectiveWeight(1);
  const A = { lopen: act("lopen"), draven: act("draven"), grazen: act("grazen") };
  // de hoorns van een ram op de kop (in de rusthouding op de goede plek gezet, dan aan het bot gehangen)
  if (hoorns && B.kop) { const h = hoorns.clone(true); g.updateMatrixWorld(true); const kp = B.kop.getWorldPosition(V(0, 0, 0)); const hs = 0.8; h.scale.setScalar(hs); h.position.set(0, kp.y + 0.06 - 0.3 * hs, kp.z - 0.04); h.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material = o.material.clone(); Object.assign(o.material, { color: new THREE.Color("#bba783"), roughness: 0.55 }); } });   /* hoornkleur: het model is wit */ g.add(h); g.updateMatrixWorld(true); B.kop.attach(h); }
  g.updateMatrixWorld(true);
  const kp = B.kop?.getWorldPosition(V(0, 0, 0)) ?? V(0, 0.8, 0.6), maat = new THREE.Box3().setFromObject(m, true);
  return { g, kantel, m, B, mixer, rust, A, bok, lengte: maat.max.z - maat.min.z, rug: maat.max.y * 0.78, kopZ: kp.z, fase: Math.random() * 6, graas: 0, loop: 0 };
}

/** De houding na de echte rustbeweging: lopen (v in m/s), grazen (0..1), en de bok die springt (sprong 0..1) en rijdt (rij: fase). */
export function poseer(s, dt, { v = 0, graas = 0, sprong = 0, rij = 0, schrik = 0 } = {}) {
  const B = s.B, m = s.m, loopt = Math.min(1, v / 0.35);
  if (s.A?.lopen) {   // de echte bewegingen mengen: lopen en draven naar de vaart, grazen als hij stilstaat
    const draf = Math.min(1, Math.max(0, (v - 0.8) / 0.4)), wl = loopt * (1 - draf), wd = loopt * draf, wg = graas * (1 - loopt) * (1 - sprong);
    s.A.lopen.setEffectiveWeight(wl); s.A.lopen.timeScale = Math.max(0.6, v / 0.5); s.A.draven.setEffectiveWeight(wd); s.A.draven.timeScale = Math.max(0.8, v / 1.4);
    s.A.grazen.setEffectiveWeight(wg); s.rust.setEffectiveWeight(Math.max(0, 1 - wl - wd - wg)); s.mixer.update(dt); s.fase += dt;
  } else {   // (zonder de overgezette bewegingen: zoals eerst, met de eigen botten)
  s.rust.setEffectiveWeight(1 - loopt * 0.85); s.mixer.update(dt);
  s.fase += dt * (2.2 + v * 5.2);
  const f = s.fase, A = 0.42 * loopt;
  if (loopt > 0.01) {   // de poten: diagonaal tegelijk (links voor met rechts achter), bij het optillen de knie gebogen
    draai(B.voorL, ZIJ, -A * Math.sin(f), m); draai(B.voorR, ZIJ, -A * Math.sin(f + Math.PI), m);
    draai(B.achterL, ZIJ, -A * Math.sin(f + Math.PI), m); draai(B.achterR, ZIJ, -A * Math.sin(f), m);
    draai(B.voorLo, ZIJ, 0.7 * loopt * Math.max(0, Math.cos(f)), m); draai(B.voorRo, ZIJ, 0.7 * loopt * Math.max(0, -Math.cos(f)), m);
    draai(B.achterLo, ZIJ, -0.6 * loopt * Math.max(0, -Math.cos(f)), m); draai(B.achterRo, ZIJ, -0.6 * loopt * Math.max(0, Math.cos(f)), m);
    draai(B.kop, ZIJ, 0.05 * loopt * Math.sin(f * 2), m);
  }
  // grazen: de nek omlaag tot de bek in het gras, en af en toe een hap (kauwen met de kop)
  if (graas > 0.01) { const k = graas * (1 - sprong); draai(B.nek1, ZIJ, 0.55 * k, m); draai(B.nek2, ZIJ, 0.35 * k, m); draai(B.nek3, ZIJ, 0.25 * k, m); draai(B.kop, ZIJ, (0.25 + 0.06 * Math.sin(f * 3.1)) * k, m); }
  }
  if (schrik > 0.01) { draai(B.nek1, ZIJ, -0.35 * schrik, m); draai(B.kop, ZIJ, -0.3 * schrik, m); draai(B.staart, ZIJ, -0.6 * schrik, m); }
  // de bok: op de achterpoten (het hele lijf kantelt om de achterpoten), de voorpoten over de rug van het schaap, en rijden
  const kh = -0.5 * sprong + (rij ? 0.05 * Math.sin(rij * 2) * sprong : 0);
  s.kantel.rotation.x = kh; s.kantel.position.z = -s.lengte * 0.32 * (1 - Math.cos(kh)) ; s.kantel.position.y = s.lengte * 0.32 * Math.sin(-kh);
  if (sprong > 0.01) { draai(B.voorL, ZIJ, -1.65 * sprong, m); draai(B.voorR, ZIJ, -1.65 * sprong, m); draai(B.voorLo, ZIJ, -0.9 * sprong, m); draai(B.voorRo, ZIJ, -0.9 * sprong, m);   /* negatief = naar voren (tools/weide/pose.html) */
    draai(B.achterL, ZIJ, 0.25 * sprong, m); draai(B.achterR, ZIJ, 0.25 * sprong, m); draai(B.nek1, ZIJ, 0.5 * sprong, m); draai(B.kop, ZIJ, 0.2 * sprong, m);
    if (rij) { draai(B.achterL, ZIJ, 0.12 * Math.sin(rij), m); draai(B.achterR, ZIJ, 0.12 * Math.sin(rij), m); } }
}

/** De ezel: het echte model met zijn eigen bewegingen, zonder zadel, met een paardendeken om (een iets opgeblazen kopie van de romp). */
export function maakEzel(bron, { clone, schaal = 0.9, deken = true, broek = true, vliegen = true, tint = null }) {
  const g = new THREE.Group(), m = clone(bron.scene); g.add(m); m.scale.setScalar(schaal); m.rotation.y = -Math.PI / 2;   // het model kijkt naar +x
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (tint && !/Eye/i.test(o.name + o.material.name)) { o.material = o.material.clone(); o.material.color.multiply(new THREE.Color(tint)); } } });
  g.updateMatrixWorld(true);
  { let kop = null; m.traverse((o) => { if (!kop && o.isBone && /^Head/.test(o.name)) kop = o; }); if (kop && g.worldToLocal(kop.getWorldPosition(V(0, 0, 0))).z < 0) { m.rotation.y += Math.PI; g.updateMatrixWorld(true); } }   // de kop naar +z
  // de deken: de driehoeken van de romp tussen schoft en kruis, boven de buik, een fractie naar buiten (huidkleur weg, blauw met een rand)
  let romp = null; m.traverse((o) => { if (o.isSkinnedMesh && /Body/i.test(o.name + " " + o.material.name) && !romp) romp = o; });
  const info = { romp: romp?.name ?? null };
  // meten in de staande houding (de rusthouding van het bestand is een andere: daar zit de romp waar de voorpoot staat)
  { const mx = new THREE.AnimationMixer(m), c = bron.animations.find((a) => /Idle_01/.test(a.name)); if (c) { mx.clipAction(c).play(); mx.update(0.01); g.updateMatrixWorld(true); } }
  if (romp) {
    const geo = romp.geometry, pos = geo.attributes.position, idx = geo.index, wp = [], v = V(0, 0, 0), M = romp.matrixWorld, inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
    let x0 = Infinity, x1 = -Infinity, y1 = -Infinity; let r0 = Infinity, r1 = -Infinity; for (let i = 0; i < pos.count; i++) { romp.getVertexPosition(i, v); r0 = Math.min(r0, pos.getZ(i), pos.getX(i)); r1 = Math.max(r1, pos.getZ(i), pos.getX(i)); v.applyMatrix4(M).applyMatrix4(inv); wp.push(v.clone());   /* met de botten: de rusthouding van het skelet, niet die van het bestand */ x0 = Math.min(x0, v.z); x1 = Math.max(x1, v.z); y1 = Math.max(y1, v.y); }
    // in de assen van de groep kijkt de ezel naar +z: de romp van het kruis (12 % van achter) tot de schoft (58 %), boven 60 % van de schofthoogte (daaronder de bovenbenen)
    const L = x1 - x0, za = x0 + L * 0.04, zb = x0 + L * 0.6, rugTop = wp.reduce((h, w) => (w.z > za && w.z < zb ? Math.max(h, w.y) : h), 0), yb = rugTop * 0.62, houd = [];
    const in_ = (i) => wp[i].z > za && wp[i].z < zb && wp[i].y > yb;
    for (let t = 0; t < idx.count; t += 3) { const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2); if (in_(a) && in_(b) && in_(c)) houd.push(a, b, c); }
    Object.assign(info, { L, za, zb, yb, y1, houd: houd.length / 3, tri: idx.count / 3 });
    const eenheid = (r1 - r0) / Math.max(L, 1e-6) / 1.2;   // meter -> eenheden van het bestand (grofweg: lengte in het bestand / lengte in de wereld)
    // een laag stof over een stuk van de romp: dezelfde driehoeken, een fractie naar buiten, met de botten mee
    const laag = (tris, uitM, mat, kleurVan = null, uv = null) => { if (!tris.length) return null;
      const d = geo.clone(); d.setIndex(tris); const p2 = d.attributes.position, n2 = d.attributes.normal, uit = uitM * eenheid;
      const P = new Float32Array(p2.count * 3); for (let i = 0; i < p2.count; i++) { P[i * 3] = p2.getX(i) + n2.getX(i) * uit; P[i * 3 + 1] = p2.getY(i) + n2.getY(i) * uit; P[i * 3 + 2] = p2.getZ(i) + n2.getZ(i) * uit; }
      d.setAttribute("position", new THREE.BufferAttribute(P, 3));
      if (kleurVan) { const k = new Float32Array(p2.count * 3); for (let i = 0; i < p2.count; i++) { const c = kleurVan(wp[i]); k.set([c.r, c.g, c.b], i * 3); } d.setAttribute("color", new THREE.BufferAttribute(k, 3)); }
      if (uv) { const U = new Float32Array(p2.count * 2); for (let i = 0; i < p2.count; i++) U.set(uv(wp[i]), i * 2); d.setAttribute("uv", new THREE.BufferAttribute(U, 2)); }
      const l = new THREE.SkinnedMesh(d, mat); l.castShadow = true; l.frustumCulled = false; l.bind(romp.skeleton, romp.bindMatrix); romp.parent.add(l); l.position.copy(romp.position); l.quaternion.copy(romp.quaternion); l.scale.copy(romp.scale); return l; };
    const kies = (f, midden = false) => { const t = [], c3 = V(0, 0, 0); for (let k = 0; k < idx.count; k += 3) { const a = idx.getX(k), b = idx.getX(k + 1), c = idx.getX(k + 2); if (midden ? f(c3.copy(wp[a]).add(wp[b]).add(wp[c]).multiplyScalar(1 / 3)) : f(a) && f(b) && f(c)) t.push(a, b, c); } return t; };
    if (deken) { const blauw = new THREE.Color("#203a63"), bies = new THREE.Color("#c9b98a");
      laag(houd, 0.025, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }), (w) => (w.y < yb + 0.05 ? bies : blauw)); }
    if (broek) {   // Bobs foto: een broek van blauw-wit geruite stof om de voorbenen, met bretels van dezelfde stof over de schoft
      const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); x.fillStyle = "#f4f4f2"; x.fillRect(0, 0, 64, 64); x.fillStyle = "rgba(38,62,160,0.55)"; x.fillRect(0, 0, 32, 64); x.fillRect(0, 0, 64, 32);
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter;
      const stof = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide }), ruit = 0.06;   // één ruit van 3 cm
      const voor = zb - L * 0.13, schoft = zb - L * 0.06, buik = yb - 0.02;   // de voorbenen: vóór het midden van de buik; de schoft: waar de bretels over gaan
      laag(kies((i) => wp[i].z > voor && wp[i].y < buik + 0.08 && wp[i].y > 0.1), 0.035, stof, null, (w) => [(w.x + w.z) / ruit, w.y / ruit]);
      laag(kies((w) => Math.abs(w.z - schoft) < 0.05 && w.y > buik - 0.05, true), 0.045, stof, null, (w) => [(w.x + w.z) / ruit, w.y / ruit]);
      info.broek = { voor, schoft, buik }; }
  }
  // de vliegenrand (Bobs foto): een band over het voorhoofd met franjes over de ogen, aan het bot van de kop
  if (vliegen) { let kopM = null, kop = null; m.traverse((o) => { if (o.isSkinnedMesh && /Head/i.test(o.name + " " + o.material.name) && !kopM) kopM = o; if (!kop && o.isBone && /^Head/.test(o.name)) kop = o; });
    if (kopM && kop) { const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), v = V(0, 0, 0), pk = g.worldToLocal(kop.getWorldPosition(V(0, 0, 0))), punten = [];
      for (let i = 0; i < kopM.geometry.attributes.position.count; i += 2) { kopM.getVertexPosition(i, v); punten.push(v.clone().applyMatrix4(kopM.matrixWorld).applyMatrix4(inv)); }
      // de neus: het verste punt naar voren; het voorhoofd: een derde van de kruin naar de neus, aan de voorkant van de kop
      const neus = punten.reduce((a, b) => (b.z > a.z ? b : a)), hoofd = pk.clone().lerp(neus, 0.36), plak = punten.filter((q) => Math.abs(q.y - hoofd.y) < 0.03 && Math.abs(q.z - hoofd.z) < 0.12);
      const breed = plak.length ? Math.max(...plak.map((q) => q.x)) - Math.min(...plak.map((q) => q.x)) + 0.03 : 0.2, voorZ = plak.length ? Math.max(...plak.map((q) => q.z)) : hoofd.z + 0.08;
      const rand = new THREE.Group(), grijs = new THREE.MeshStandardMaterial({ color: "#93a6ab", roughness: 0.8 }), band = new THREE.MeshStandardMaterial({ color: "#2a3b55", roughness: 0.7 });
      rand.add(new THREE.Mesh(new THREE.BoxGeometry(breed, 0.03, 0.02), band));
      const n = 15; for (let k = 0; k < n; k++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.16, 0.004), grijs); f.position.set(-breed / 2 + (breed * (k + 0.5)) / n, -0.08, 0.003 * (k % 2)); f.rotation.z = (Math.random() - 0.5) * 0.15; f.castShadow = true; rand.add(f); }
      rand.position.set(plak.length ? (Math.max(...plak.map((q) => q.x)) + Math.min(...plak.map((q) => q.x))) / 2 : hoofd.x, hoofd.y, voorZ + 0.01); g.add(rand); g.updateMatrixWorld(true); kop.attach(rand); info.vliegen = { hoofd: hoofd.toArray().map((x) => +x.toFixed(2)), breed: +breed.toFixed(2) }; } }
  const mixer = new THREE.AnimationMixer(m), clips = Object.fromEntries(bron.animations.map((c) => [c.name.replace(/^H_/, ""), c]));
  const acties = {}; let nu = null;
  const zet = (naam, snel = 0.35) => { const c = clips[naam]; if (!c) return; const a = (acties[naam] ??= mixer.clipAction(c)); if (nu === a) return; a.reset().setEffectiveWeight(1).play(); if (nu) a.crossFadeFrom(nu, snel, false); nu = a; };
  zet("Idle_01");
  return { g, m, mixer, zet, clips, info, get actie() { return nu; } };
}

export async function maakWeide({ scene, W, dom, laad, geluid, camera, opTrap = null }) {
  const E = dom.erf, Y = dom.yaw;
  const wereld = (x, z) => { const p = dom.wereld(x, 0, z); p.y = W.hoogte(p.x, p.z); return p; };
  const lokaal = (p) => dom.lokaal(V(p.x, 0, p.z));
  const { SkeletonUtils } = await import("../lib/three-addons.js"), clone = SkeletonUtils.clone;
  const [schaapG, hoornG, ezelG, hokG, schuurG, draadG] = await Promise.all(["schaap", "hoorns", "ezel", "kippenhok", "schuurtje", "draad"].map((n) => laad(`weide/${n}.glb`)));
  const schaduw = (o) => o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });

  // ---------- het hek: palen met prikkeldraad om de weide (en op de erfgrenzen onder de planten) ----------
  { draadG.scene.updateMatrixWorld(true); let paal = null, draad = null, dMat = null, pMat = null;
    draadG.scene.traverse((o) => { if (!o.isMesh) return; const geo = o.geometry.clone().applyMatrix4(o.matrixWorld); if (/wood/i.test(o.name + o.material.name)) { paal = geo; pMat = o.material; } else { draad = geo; dMat = o.material; } });
    // één paal (het model heeft er twee), met het midden op de oorsprong; het draad van 0 tot 1 langs z
    paal = paal.toNonIndexed(); const pp = paal.attributes.position, houd = []; for (let i = 0; i < pp.count; i += 3) { if ((pp.getZ(i) + pp.getZ(i + 1) + pp.getZ(i + 2)) / 3 > -1.08) houd.push(i, i + 1, i + 2); }
    const een = new THREE.BufferGeometry(); for (const k of Object.keys(paal.attributes)) { const a = paal.attributes[k], n = a.itemSize, arr = new Float32Array(houd.length * n); houd.forEach((i, j) => { for (let c = 0; c < n; c++) arr[j * n + c] = a.array[i * n + c]; }); een.setAttribute(k, new THREE.BufferAttribute(arr, n)); }
    een.computeBoundingBox(); const pc = een.boundingBox.getCenter(V(0, 0, 0)); een.translate(-pc.x, -0.05, -pc.z);
    draad.computeBoundingBox(); const db = draad.boundingBox; draad.translate(-pc.x, -0.05, -db.min.z); draad.scale(1, 1, 1 / (db.max.z - db.min.z));
    Object.assign(dMat, { alphaTest: 0.4, transparent: false, side: THREE.DoubleSide });
    const palen = [], stukken = [];
    const hek = (P, stap = 3, gat = null) => { for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / stap));
      for (let k = 0; k <= n; k++) { const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n; if (k < n || i === P.length - 2) palen.push([x, z]);
        if (k < n) { const x2 = ax + ((bx - ax) * (k + 1)) / n, z2 = az + ((bz - az) * (k + 1)) / n; if (gat && Math.max(x, x2) > gat[0] && Math.min(x, x2) < gat[1]) continue; stukken.push([x, z, x2, z2]); } } } };
    // de weide: het gat in het hek aan de kant van het huis (de poort) heeft twee dikke palen
    const W_ = E.weide, rond = [...W_, W_[0]], [g0, g1] = E.poort;
    { const [ax, az] = rond[3], [bx, bz] = rond[4]; const op = (x) => [x, az + ((bz - az) * (x - ax)) / (bx - ax)];
      hek([...rond.slice(0, 4), op(g0)]); hek([op(g1), rond[4]]); }
    hek(E.west, 3.2); hek(E.oost, 3.2);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = V(1, 1, 1), YAS = V(0, 1, 0);
    const pi = new THREE.InstancedMesh(een, pMat, palen.length); palen.forEach(([x, z], i) => { const p = wereld(x, z); q.setFromAxisAngle(YAS, Y + ruis(x, z) * 6); pi.setMatrixAt(i, m4.compose(p, q, sc.set(1, 0.85 + ruis(z, x) * 0.15, 1))); });
    const di = new THREE.InstancedMesh(draad, dMat, stukken.length); stukken.forEach(([x, z, x2, z2], i) => { const a = wereld(x, z), b = wereld(x2, z2); q.setFromAxisAngle(YAS, Math.atan2(b.x - a.x, b.z - a.z)); a.y = Math.min(a.y, b.y); di.setMatrixAt(i, m4.compose(a, q, sc.set(1, 1, afstandXZ(b, a)))); });
    for (const im of [pi, di]) { im.castShadow = true; im.receiveShadow = false; im.frustumCulled = false; scene.add(im); } }

  // ---------- de kippenren met het hok, en het schuurtje van de ezel ----------
  const zetModel = (gltf, x, z, yaw) => { const o = gltf.scene; schaduw(o); const p = wereld(x, z); o.position.copy(p); o.position.y -= 0.03; o.rotation.y = Y + yaw; scene.add(o); return o; };
  zetModel(schuurG, E.schuur.x, E.schuur.z, E.schuur.yaw);
  zetModel(hokG, E.hok.x, E.hok.z, E.hok.yaw);
  { // de ren: palen en kippengaas (zeskantig gevlochten draad), 1,5 m hoog, om het hok heen
    const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"); x.strokeStyle = "rgba(170,172,168,1)"; x.lineWidth = 2.2;
    const r = 16, h = r * Math.sqrt(3); for (let j = -1; j < 128 / h + 1; j++) for (let i = -1; i < 128 / (r * 3) + 1; i++) for (const [ox, oy] of [[0, 0], [r * 1.5, h / 2]]) { const cx = i * r * 3 + ox, cy = j * h + oy; x.beginPath(); for (let k = 0; k <= 6; k++) { const a = (k * Math.PI) / 3; x.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); } x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    const gaasM = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.3, transparent: false, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.4 }), houtM = new THREE.MeshStandardMaterial({ color: "#7b6248", roughness: 0.95 });
    const R = E.ren, hoeken = [[R.x - R.b / 2, R.z - R.d / 2], [R.x + R.b / 2, R.z - R.d / 2], [R.x + R.b / 2, R.z + R.d / 2], [R.x - R.b / 2, R.z + R.d / 2]];
    for (let i = 0; i < 4; i++) { const [ax, az] = hoeken[i], [bx, bz] = hoeken[(i + 1) % 4], a = wereld(ax, az), b = wereld(bx, bz), l = a.distanceTo(b);
      const g = new THREE.PlaneGeometry(l, 1.5); t.repeat.set(l / 0.32, 1.5 / 0.32); const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * l / 0.32, uv.getY(k) * 1.5 / 0.32);
      const vlak = new THREE.Mesh(g, gaasM); vlak.position.copy(a).lerp(b, 0.5); vlak.position.y = Math.min(a.y, b.y) + 0.75; vlak.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) - Math.PI / 2; scene.add(vlak);
      const paal = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.6, 0.08), houtM); paal.position.copy(a); paal.position.y += 0.8; paal.castShadow = true; scene.add(paal); } }

  // ---------- de dieren ----------
  const binnen = (x, z, marge = 0.9) => { if (!E.binnen(x, z)) return false; const P = E.weide; for (let i = 0; i < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < marge) return false; } return true; };
  const ergens = () => { for (let i = 0; i < 60; i++) { const x = tussen(-33, 31), z = tussen(-97, -44); if (binnen(x, z, 2)) return [x, z]; } return [0, -70]; };
  const kudde = [], hoorn = hoornG.scene;
  for (let i = 0; i < 4; i++) { const bok = i === 3, s = maakSchaap(schaapG, { bok, hoorns: bok ? hoorn : null, clone }); scene.add(s.g);
    const [x, z] = i === 0 ? [2, -52] : ergens(); Object.assign(s, { x, z, yaw: Math.random() * 6.28, doel: null, wacht: tussen(1, 6), toestand: "graas", graasK: 1, v: 0, schrikK: 0, naam: bok ? "bok" : `schaap${i + 1}` }); kudde.push(s); }
  const bok = kudde[3], ooien = kudde.slice(0, 3);
  const ezel = Object.assign(maakEzel(ezelG, { clone, tint: "#8f6c58", deken: false /* Bob 1-12: geen deken meer, alleen de broek */ }), { x: -36, z: -24, yaw: 1.2, doel: null, wacht: 3, toestand: "staan", v: 0 }); scene.add(ezel.g);   // donkerbruin, zoals op Bobs foto
  // het veulen (Bob 1-12): klein en lichtbruin, loopt achter zijn moeder aan en doet haar na
  const veulen = Object.assign(maakEzel(ezelG, { clone, schaal: 0.55, deken: false, broek: false, vliegen: false, tint: "#e2c8a4" }), { x: -37.5, z: -25.5, yaw: 1.2 }); scene.add(veulen.g);
  // de ezel loopt over het erf: het gras ten oosten en achter het huis, bij zijn schuurtje, langs de weide (niet in de weide, niet in huis of water)
  const EZELPLEKKEN = [[-30, -28], [-38, -20], [-44, -26], [-44, -4], [-38, 6], [-30, -10], [-20, -26], [-10, -34], [4, -34], [-26, 6], [-46, -30], [-34, -36]];
  // (Bob 6-12 "hij loopt door bomen heen") de stammen in de buurt van het erf, één keer opgezocht; de ezel komt met kop en kont niet binnen 0,8 m van een stam
  let stammen = null; const bijStam = (p) => { stammen ??= (W.bomenLijst ?? []).filter((b) => b.soort !== "struik" && Math.hypot(b.x - p.x, b.z - p.z) < 90);
    return stammen.some((b) => Math.hypot(b.x - p.x, b.z - p.z) < 0.55 + Math.min(0.5, (b.h ?? 8) * 0.025)); };
  const magEzel = (x, z, yaw = null) => { const p = dom.wereld(x, 0, z); if (E.binnen(x, z) || W.inHuis(p.x, p.z, 0.5) || W.oever(p.x, p.z) >= -2 || W.inTafel?.(p.x, p.z) || bijStam(p)) return false;
    if (yaw == null) return true; for (const k of [-0.75, 0.75]) { const q = dom.wereld(x + Math.sin(yaw) * k, 0, z + Math.cos(yaw) * k); if (bijStam(q) || W.inHuis(q.x, q.z, 0.2)) return false; } return true; };

  // de wereldplek en de draaiing van een dier zetten (lokaal x, z, yaw in de assen van het domein)
  const zet = (d) => { const p = wereld(d.x, d.z); d.g.position.copy(p); d.g.rotation.y = Y + d.yaw; };
  const naar = (d, dt, v, x, z) => { const dx = x - d.x, dz = z - d.z, l = Math.hypot(dx, dz); if (l < 0.05) return true; const doelYaw = Math.atan2(dx, dz); let dy = kortsteHoek(doelYaw - d.yaw);
    d.yaw += Math.sign(dy) * Math.min(Math.abs(dy), dt * 2.2); const stap = Math.min(l, v * dt * Math.max(0, Math.cos(dy))); d.x += Math.sin(d.yaw) * stap; d.z += Math.cos(d.yaw) * stap; return l < 0.3; };
  const camAfstand = (d) => afstandXZ(camera.position, d.g.position);
  const gehoord = [];
  const klank = (d, n, opties = {}) => { gehoord.push(n); const k = camAfstand(d); if (k < 55) geluid.speel(n, { ...opties, gain: (opties.gain ?? 1) * Math.max(0.08, 1 - k / 55) }); };
  const blaat = (d) => { const k = camAfstand(d); if (k < 60) geluid.stuk("schapen", tussen(1.4, 2.4), 0.55 * Math.max(0.08, 1 - k / 60)); };

  const D = { dekken: null, volgende: tussen(25, 45), blaat: tussen(4, 10), balk: tussen(25, 60), trapRust: 0, trappen: 0 };
  let spelerL = null;
  function stapSchaap(s, dt) {
    let v = 0, graas = 0;
    // weg van de speler (wie op de kudde af loopt, ziet ze wegdrentelen)
    if (spelerL && !s.dekt && afstandXZ(spelerL, s) < 2.6 && s.toestand !== "vlucht") { const a = Math.atan2(s.x - spelerL.x, s.z - spelerL.z); let x = s.x + Math.sin(a) * 5, z = s.z + Math.cos(a) * 5; if (!binnen(x, z, 1.2)) [x, z] = ergens(); s.doel = [x, z]; s.toestand = "vlucht"; }
    if (s.toestand === "graas") { graas = 1; if ((s.wacht -= dt) <= 0) { s.toestand = Math.random() < 0.65 ? "loop" : "staan"; s.wacht = tussen(2, 6); if (s.toestand === "loop") { let x = s.x + tussen(-6, 6), z = s.z + tussen(-6, 6); if (!binnen(x, z, 1.2)) [x, z] = ergens(); s.doel = [x, z]; } } }
    else if (s.toestand === "staan") { if ((s.wacht -= dt) <= 0) { s.toestand = "graas"; s.wacht = tussen(4, 12); } }
    else if (s.toestand === "loop" || s.toestand === "vlucht") { v = s.toestand === "vlucht" ? 1.3 : 0.45; if (naar(s, dt, v, ...s.doel) || !binnen(s.x, s.z, 0.6)) { if (!binnen(s.x, s.z, 0.6)) { const [x, z] = ergens(); s.doel = [x, z]; } else { s.toestand = "graas"; s.wacht = tussen(4, 12); } } }
    // niet in elkaar: een zacht duwtje uit elkaar
    for (const o of kudde) { if (o === s || s.dekt || o.dekt) continue; const dx = s.x - o.x, dz = s.z - o.z, l = Math.hypot(dx, dz); if (l < 1.0 && l > 1e-3) { s.x += (dx / l) * (1.0 - l) * 0.5; s.z += (dz / l) * (1.0 - l) * 0.5; } }
    if (s.dekt && s.schrikK > 0.3) graas = 0;   // als de bok op haar springt: de kop omhoog
    s.graasK += (graas - s.graasK) * Math.min(1, dt * 2.5); s.v += (v - s.v) * Math.min(1, dt * 4); s.schrikK = Math.max(0, s.schrikK - dt * 0.4);
    return { v: s.v, graas: s.graasK, schrik: s.schrikK };
  }
  // de bok: kiest een schaap, loopt erheen, springt erop van achteren, rijdt; zij blaat angstig en drentelt daarna weg
  function stapDekken(dt) {
    const K = D.dekken;
    if (!K) { if ((D.volgende -= dt) > 0) return null; const o = ooien[(Math.random() * 3) | 0]; D.dekken = { o, fase: "erheen", t: 0, rij: 0 }; bok.dekt = true; return null; }
    const o = K.o, achter = [o.x - Math.sin(o.yaw) * o.lengte * 0.36, o.z - Math.cos(o.yaw) * o.lengte * 0.36]; K.t += dt;
    if (K.fase === "erheen") { o.dekt = true; if (o.toestand === "loop" || o.toestand === "vlucht") { o.toestand = "graas"; o.wacht = 30; }
      if (naar(bok, dt, 0.75, ...achter) || K.t > 25) { K.fase = "op"; K.t = 0; } return { v: 0.75 }; }
    // recht achter haar, met de kop naar haar toe
    let dy = kortsteHoek(o.yaw - bok.yaw); bok.yaw += dy * Math.min(1, dt * 6); bok.x += (achter[0] - bok.x) * Math.min(1, dt * 5); bok.z += (achter[1] - bok.z) * Math.min(1, dt * 5);
    if (K.fase === "op") { const s = Math.min(1, K.t / 0.7); if (K.t > 0.15 && !K.bang) { K.bang = true; klank(o, "schaap-bang", { gain: 0.9, rate: tussen(1.05, 1.2) }); o.schrikK = 1; } if (s >= 1) { K.fase = "rij"; K.t = 0; K.duur = tussen(4, 7); } return { sprong: s }; }
    if (K.fase === "rij") { K.rij += dt * 15; const naar_ = Math.sin(K.rij) * 0.07; bok.x += Math.sin(bok.yaw) * naar_ * dt * 10; bok.z += Math.cos(bok.yaw) * naar_ * dt * 10; o.schrikK = 1;
      if (!K.tweede && K.t > K.duur * 0.55) { K.tweede = true; klank(o, "schaap-bang", { gain: 0.8, rate: tussen(1.1, 1.25) }); }
      // zij schuifelt een beetje naar voren
      o.x += Math.sin(o.yaw) * dt * 0.05; o.z += Math.cos(o.yaw) * dt * 0.05;
      if (K.t > K.duur) { K.fase = "af"; K.t = 0; } return { sprong: 1, rij: K.rij }; }
    if (K.fase === "af") { const s = Math.max(0, 1 - K.t / 0.6); if (s <= 0) { let x = o.x + Math.sin(o.yaw) * 6, z = o.z + Math.cos(o.yaw) * 6; if (!binnen(x, z, 1.2)) [x, z] = ergens(); o.doel = [x, z]; o.toestand = "vlucht"; o.dekt = false; bok.dekt = false; bok.toestand = "graas"; bok.wacht = tussen(6, 12); D.dekken = null; D.volgende = tussen(35, 80); } return { sprong: s }; }
    return null;
  }
  function stapEzel(dt) {
    const e = ezel, nacht = W.nacht?.aan;
    if (nacht) { if (e.toestand !== "slaap" && e.toestand !== "naarHuis") { e.toestand = "naarHuis"; e.doel = [E.schuur.x + 2.2, E.schuur.z]; } }
    else if (e.toestand === "slaap" || e.toestand === "naarHuis") { e.toestand = "staan"; e.wacht = 2; }
    // achter de ezel langs (Bob 1-12): hij trapt met beide achterbenen; wie geraakt wordt, gaat ondersteboven (src/main.js: W.weide.opTrap)
    const achter = spelerL ? (() => { const fx = Math.sin(e.yaw), fz = Math.cos(e.yaw), rx = spelerL.x - e.x, rz = spelerL.z - e.z, langs = rx * fx + rz * fz, zij = rx * fz - rz * fx; return { langs, zij, in: langs < -0.55 && langs > -2.5 && Math.abs(zij) < 0.95 }; })() : null;
    if (e.toestand === "trap") { e.trapT += dt; if (!e.raak && e.trapT > 0.55) { e.raak = true; if (achter && achter.langs > -2.9 && Math.abs(achter.zij) < 1.2) { klank(e, "boef", { gain: 1, rate: 0.7 }); const w = dom.wereld(spelerL.x - e.x, 0, spelerL.z - e.z).sub(dom.wereld(0, 0, 0)).setY(0).normalize(); D.trappen++; opTrap?.(w); } }
      if (e.trapT > 1.25) { e.toestand = "staan"; e.wacht = tussen(1.5, 3); if (e.raak) { D.balk = 0.6; } } e.zet("Attack_Back_Legs", 0.12); return; }
    if (achter?.in && e.toestand !== "slaap" && D.trapRust <= 0) { e.toestand = "trap"; e.trapT = 0; e.raak = false; D.trapRust = tussen(6, 10); const a = e.mixer.clipAction(e.clips.Attack_Back_Legs); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; e.zet("Attack_Back_Legs", 0.12); return; }
    if (spelerL && !achter?.in && achter.langs > -0.3 && afstandXZ(spelerL, e) < 2.2 && e.toestand !== "slaap") { e.yaw += hoekVerschil(hoekNaar(e, spelerL), e.yaw) * Math.min(1, dt * 1.5); }
    switch (e.toestand) {
      case "staan": case "eet": if ((e.wacht -= dt) <= 0) { if (e.toestand === "staan" && Math.random() < 0.5) { e.toestand = "eet"; e.wacht = tussen(6, 16); } else { e.toestand = "loop"; let k = 0, p; do p = EZELPLEKKEN[(Math.random() * EZELPLEKKEN.length) | 0]; while (k++ < 8 && Math.hypot(p[0] - e.x, p[1] - e.z) < 4); e.doel = [p[0] + tussen(-2, 2), p[1] + tussen(-2, 2)]; } }
        e.zet(e.toestand === "eet" ? "Eat" : "Idle_01"); break;
      case "loop": case "naarHuis": { const ox = e.x, oz = e.z; const klaar = naar(e, dt, 1.0, ...e.doel); const opJou = spelerL && Math.hypot(e.x - spelerL.x, e.z - spelerL.z) < 1.25 && Math.hypot(ox - spelerL.x, oz - spelerL.z) > Math.hypot(e.x - spelerL.x, e.z - spelerL.z);   /* (Bob 6-12) hij loopt niet door je heen: vlak voor je blijft hij staan */
        if (opJou || !magEzel(e.x, e.z, e.yaw)) { e.x = ox; e.z = oz; e.toestand = "staan"; e.wacht = 1; e.yaw += Math.PI * 0.6; break; }
        e.zet("Walk"); if (klaar) { if (e.toestand === "naarHuis") { e.toestand = "slaap"; e.yaw = E.schuur.yaw + Math.PI; } else { e.toestand = "staan"; e.wacht = tussen(3, 9); } } break; }
      case "balk": if ((e.wacht -= dt) <= 0) { e.toestand = "staan"; e.wacht = tussen(2, 5); } e.zet("Neigh", 0.2); break;
      case "slaap": e.zet("Sleep_Loop", 0.8); break;
    }
    if (!nacht && e.toestand !== "loop" && (D.balk -= dt) <= 0) { D.balk = tussen(45, 120); e.toestand = "balk"; e.wacht = 2.4; klank(e, "ezel", { gain: 0.85 }); }
  }

  function stapVeulen(dt) {
    const e = ezel, v = veulen, a = e.yaw + 2.6, doel = [e.x + Math.sin(a) * 1.7, e.z + Math.cos(a) * 1.7], l = Math.hypot(doel[0] - v.x, doel[1] - v.z);
    if (l > 0.5) { const ox = v.x, oz = v.z; naar(v, dt, Math.min(1.6, 0.6 + l * 0.5), ...doel); if (!magEzel(v.x, v.z)) { v.x = ox; v.z = oz; } v.zet(l > 2.5 ? "Trot" : "Walk"); }
    else { let dy = kortsteHoek(e.yaw - v.yaw); v.yaw += dy * Math.min(1, dt); v.zet(e.toestand === "eet" ? "Eat" : e.toestand === "slaap" ? "Sleep_Loop" : "Idle_01"); }
  }
  const raakDieren = [...kudde.map((s) => ({ d: s, r: 0.32, half: 0.45 })), { d: ezel, r: 0.42, half: 0.7 }, { d: veulen, r: 0.26, half: 0.4 }];
  return {
    kudde, ezel, veulen, bok, ooien, gehoord, get trappen() { return D.trappen; },
    /** Elk beeld: de schapen, de bok en de ezel. speler: wereldpositie van wie je speelt (of null). */
    stap(dt, speler) {
      dt = Math.min(dt, 0.1); D.trapRust -= dt; spelerL = speler ? lokaal(speler) : null;
      const dk = stapDekken(dt);
      for (const s of kudde) { let p = s === bok && D.dekken ? (dk ?? {}) : stapSchaap(s, dt); if (s === bok && D.dekken) p = { graas: 0, ...p }; zet(s);
        if (camAfstand(s) < 110) poseer(s, dt, p); }
      stapEzel(dt); zet(ezel); if (camAfstand(ezel) < 110) ezel.mixer.update(dt); stapVeulen(dt); zet(veulen); if (camAfstand(veulen) < 110) veulen.mixer.update(dt);
      if ((D.blaat -= dt) <= 0) { D.blaat = tussen(6, 16); blaat(ooien[(Math.random() * 3) | 0]); }
    },
    /** Botst iets op (x, z) (wereld) met een dier? Wie er al in staat (van), mag eruit. */
    raak(x, z, van = null) { for (const { d, r, half } of raakDieren) { const p = d.g.position, f = V(Math.sin(d.g.rotation.y), 0, Math.cos(d.g.rotation.y)), in_ = (qx, qz) => { const t = Math.max(-half, Math.min(half, (qx - p.x) * f.x + (qz - p.z) * f.z)); return Math.hypot(qx - p.x - f.x * t, qz - p.z - f.z * t) < r; };
      if (in_(x, z) && !(van && in_(van.x, van.z))) return true; } return false; },
    /** (Bob 7-12) Een knal op p (wereld, de cobra): schapen binnen r meter schrikken en drentelen weg (zoals voor de speler). */
    knal(p, r = 14) { const q = lokaal(p); let n = 0; for (const s of kudde) { if (s.dekt || afstandXZ(q, s) > r) continue; const a = Math.atan2(s.x - q.x, s.z - q.z); let x = s.x + Math.sin(a) * 6, z = s.z + Math.cos(a) * 6; if (!binnen(x, z, 1.2)) [x, z] = ergens(); s.doel = [x, z]; s.toestand = "vlucht"; s.schrikK = 1; n++; } return n; },
    /** (voor de test) de bok nu laten springen */
    __dek(i = 0) { D.volgende = 0; D.dekken = null; const o = ooien[i]; D.dekken = { o, fase: "erheen", t: 0, rij: 0 }; bok.dekt = true; },
    get dekken() { return D.dekken && { fase: D.dekken.fase, schaap: D.dekken.o.naam }; },
  };
}
function ruis(x, z) { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); }
