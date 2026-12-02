// Door een kunststof stoeltje zakken (Paul 2-12: "dat moet juist een feature zijn"). Gaat Wim op een kunststof tuinstoel zitten
// (de monobloc, soort "kunststofstoel") of op een groene kuipfauteuil bij het zwembad (Paul 2-12: "doe maar die witte en groene stoeltjes";
// welke soorten: gedrag.json mensen.stoelbreuk.stoelen), dan bezwijkt die soms: de poten knikken uit, de stoel klapt
// plat en Wim zakt met zijn kont op de grond, zit even en krabbelt op (de bewegingen die er al zijn: zitten, opstaan uit liggen).
// Soms blijft er een stoelpoot in zijn kont steken (aan het heupbot). Speel je zelf Wim, dan trek je hem eruit met knop A; is Wim een
// bot, dan doet hij dat na een tijdje zelf. Daarna is de poot een los ding (W.fys.dingen): oppakken, ermee slaan (src/vechten.js, wapen)
// en gooien; Wim is linkshandig (gedrag.json mensen.linkshandig): hij houdt en trekt de poot links en zwaait gespiegeld. Na het opkrabbelen loopt Wim een tijd mank (ongelijke pas en scheef lijf, op zijn mixer; jij loopt ook langzamer).
// De kapotte stoel blijft liggen (soort "wrak": niet meer om op te zitten, wel op te pakken) tot het spel opnieuw laadt.
// De stukken zijn het echte model: de driehoeken van de stoel (assets/meubels/kunststofstoel.glb of kuipfauteuil.glb) in zitting en vier poten
// geknipt; bij de kuipfauteuil breken de poten op 20 cm af (gedrag.json poot_m), onder het schort en de ronde voorrand.
// Alle getallen staan in assets/gedrag.json, mensen.stoelbreuk (kans per speler; wie er niet in staat, zakt er nooit door).
import * as THREE from "three";
import * as CANNON from "../lib/cannon-es.js";
import { zetOpStoel } from "./zitten.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tussen = (a, b) => a + Math.random() * (b - a);
const getal = (r, d) => (Array.isArray(r) ? tussen(r[0], r[1]) : r ?? d);
const LOPEN = new Set(["Walk_Loop", "Jog_Fwd_Loop", "Sprint_Loop", "Walk_Carry_Loop"]);
const KANTEL = 0.75;   // zo ver (rad) valt hij achterover in de platte stoel: billen op de grond, knieën omhoog
const AS_HAND = V(0, 0, 1);   // de richting van de poot in de assen van het handbot (DEF-handR of DEF-handL) als knuppel

/** W, scene, geluid, fys (W.fys), zit (W.zit), speler() = wie je speelt, loop() = jouw loop (wankel = even stilstaan). */
export function maakStoelbreuk({ W, scene, geluid, fys, zit, speler, loop }) {
  const R = () => W.gedrag?.mensen?.stoelbreuk ?? {};
  let B = null;                  // de breuk die nu bezig is
  const poten = [];              // in een kont: { w, g (aan de heup), t, trekT, trek (s), bot }
  const q1 = new THREE.Quaternion();
  const hand = (w) => ((W.gedrag?.mensen?.linkshandig ?? ["wim"]).includes(w?.m?.naam) ? "L" : "R");   // linkshandig (Wim): de poot links (lokaal 2-12)

  /** Knip de stoel in stukken (in de assen van d.g): de zitting met rug en armen, en vier poten (driehoeken onder 40 % van de hoogte, per hoek). */
  function knip(d) {
    const g = d.g; g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), bron = [];
    g.traverse((o) => { if (o.isMesh && o.visible) bron.push(o); });
    let H = 0, cx = 0, cz = 0, n = 0; const a = V(), b = V(), c = V(), na = V(), nb = V(), nc = V();
    const stukken = { top: [], poot: [[], [], [], []] }, tri = [];
    for (const o of bron) { o.updateMatrixWorld(true); const rel = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), nm = new THREE.Matrix3().getNormalMatrix(rel);
      const G = o.geometry, P = G.attributes.position, N = G.attributes.normal, U = G.attributes.uv, I = G.index, tel = I ? I.count : P.count;
      for (let i = 0; i < tel; i += 3) { const ix = [0, 1, 2].map((k) => (I ? I.getX(i + k) : i + k));
        const p = ix.map((j) => V().fromBufferAttribute(P, j).applyMatrix4(rel)), nn = ix.map((j) => (N ? V().fromBufferAttribute(N, j).applyMatrix3(nm).normalize() : V(0, 1, 0))), uu = ix.map((j) => (U ? [U.getX(j), U.getY(j)] : [0, 0]));
        tri.push({ p, nn, uu, mat: o.material }); for (const q of p) { H = Math.max(H, q.y); cx += q.x; cz += q.z; n++; } } }
    cx /= n || 1; cz /= n || 1; const snij = R().poot_m?.[d.soort], grens = snij ?? 0.4 * H;   // de kuipfauteuil: 20 cm, onder het schort en de ronde voorrand (alleen de hoekpoten)
    // met een vaste breukhoogte (poot_m) de driehoeken die de breuk kruisen echt doorknippen: de kuipfauteuil heeft hoge vlakken langs de poten
    // (tot 33 cm), die anders half aan de kuip en half aan de poot bleven hangen
    if (snij != null) { const heel = tri.splice(0); for (const t of heel) { const onder = t.p.map((q) => q.y < grens); if (onder.every((x) => x) || onder.every((x) => !x)) { tri.push(t); continue; }
      const zij = [[], []];   // [onder, boven]: veelhoeken van { p, nn, uu }
      for (let k = 0; k < 3; k++) { const k2 = (k + 1) % 3, A = { p: t.p[k], nn: t.nn[k], uu: t.uu[k] }; zij[onder[k] ? 0 : 1].push(A);
        if (onder[k] !== onder[k2]) { const f = (grens - t.p[k].y) / (t.p[k2].y - t.p[k].y), X = { p: t.p[k].clone().lerp(t.p[k2], f), nn: t.nn[k].clone().lerp(t.nn[k2], f).normalize(), uu: [t.uu[k][0] + (t.uu[k2][0] - t.uu[k][0]) * f, t.uu[k][1] + (t.uu[k2][1] - t.uu[k][1]) * f] };
          zij[0].push(X); zij[1].push({ ...X, p: X.p.clone() }); } }
      for (const [s, l] of zij.entries()) for (let k = 1; k + 1 < l.length; k++) { const v3 = [l[0], l[k], l[k + 1]]; tri.push({ p: v3.map((x) => x.p), nn: v3.map((x) => x.nn), uu: v3.map((x) => x.uu), mat: t.mat, kant: s }); } } }
    for (const t of tri) { const m = t.p[0].clone().add(t.p[1]).add(t.p[2]).multiplyScalar(1 / 3);
      if (t.kant === 0 || (t.kant == null && m.y < grens)) stukken.poot[(m.x > cx ? 1 : 0) + (m.z > cz ? 2 : 0)].push(t); else stukken.top.push(t); }
    const bouw = (lijst, terug = V()) => { const pos = [], nor = [], uv = []; for (const t of lijst) for (let k = 0; k < 3; k++) { pos.push(t.p[k].x - terug.x, t.p[k].y - terug.y, t.p[k].z - terug.z); nor.push(t.nn[k].x, t.nn[k].y, t.nn[k].z); uv.push(...t.uu[k]); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.computeBoundingBox(); geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, lijst[0]?.mat); mesh.castShadow = mesh.receiveShadow = true; return mesh; };
    const kapot = new THREE.Group(); kapot.name = "kapotte stoel";
    const top = new THREE.Group(); top.add(bouw(stukken.top)); kapot.add(top);
    const lijst = [];
    for (const l of stukken.poot) { if (!l.length) continue; let y1 = -Infinity, y0 = Infinity; for (const t of l) for (const q of t.p) { y1 = Math.max(y1, q.y); y0 = Math.min(y0, q.y); }
      const bov = V(), ond = V(); let nb_ = 0, no = 0; for (const t of l) for (const q of t.p) { if (q.y > y1 - 0.05) { bov.add(q); nb_++; } if (q.y < y0 + 0.05) { ond.add(q); no++; } }
      bov.multiplyScalar(1 / nb_); bov.y = y1; ond.multiplyScalar(1 / no); const as = ond.clone().sub(bov).normalize();   // as: van de bovenkant (breuk) naar de voet, in de assen van de poot
      const pg = new THREE.Group(); pg.position.copy(bov); const mesh = bouw(l, bov); pg.add(mesh); kapot.add(pg);
      const uit = V(bov.x - cx, 0, bov.z - cz).normalize();
      lijst.push({ g: pg, mesh, p0: bov.clone(), L: y1 - y0, as, draai: V(-uit.z, 0, uit.x), knik: tussen(0.92, 1.06), weg: false }); }
    for (const o of bron) o.visible = false;   // het hele model uit, de stukken erin
    g.add(kapot); kapot.userData.bundel = { soort: "los" };
    // de zitting (op de helft van de hoogte) zakt tot 9 cm boven de grond, maar niet verder dan 5 cm minder dan de breuk hoog is (de kuipfauteuil:
    // de kuip komt op de platgeknikte poten te liggen, niet in de grond); een poot knikt hooguit 85° uit
    return { kapot, top, poten: lijst, val: Math.max(0.1, Math.min(0.5 * H - 0.09, snij != null ? grens - 0.05 : Infinity)), H };
  }
  /** e = 0 (heel) … 1 (plat): de zitting zakt, de poten knikken naar buiten (hun voet schuift over de grond weg). */
  function knik(s, e) { const val = e * s.val; s.top.position.y = -val; s.top.rotation.x = -0.1 * e;
    for (const p of s.poten) { p.g.position.y = p.p0.y - val; const h = Math.min(1.48, Math.acos(Math.max(0, Math.min(1, 1 - val / p.L))) * p.knik); p.g.quaternion.setFromAxisAngle(p.draai, h); p.g.visible = !p.weg; } }
  /** Het wrak: een platte doos om de stukken heen, en niet meer om op te zitten (soort "wrak"). */
  function maakWrak(d, s) { const g = d.g; g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), b = new THREE.Box3(), t = new THREE.Box3();
    s.kapot.traverse((o) => { if (o.isMesh && o.visible) { o.updateMatrixWorld(true); t.copy(o.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); b.union(t); } });
    const maat = b.getSize(V()), mid = b.getCenter(V()), half = new CANNON.Vec3(Math.max(0.05, maat.x / 2), Math.max(0.04, maat.y / 2), Math.max(0.05, maat.z / 2)), body = d.body;
    while (body.shapes.length) body.removeShape(body.shapes[0]);
    body.addShape(new CANNON.Box(half), new CANNON.Vec3(mid.x, mid.y, mid.z)); d.half = half; d.lok = mid; d.soort = "wrak"; d.wrak = true; }

  /** Waar hij naast de kapotte stoel gaat staan: van zijn plek recht naar voren, opzij of naar achteren tot buiten de stukken (hun omtrek + 30 cm,
   *  zijn lijf is 25 cm), de kortste weg die niet in het water, het huis of een ander meubel uitkomt. { x, z, yaw } (yaw = de looprichting). */
  function uitstap(w, s) { const bb = new THREE.Box3().setFromObject(s.kapot), p = w.g.position, M = 0.3;
    const buiten = (x, z) => x < bb.min.x - M || x > bb.max.x + M || z < bb.min.z - M || z > bb.max.z + M;
    const vrij = (x, z) => !(W.inWater?.(x, z) && W.opSteiger?.(x, z) == null) && !W.inHuis?.(x, z) && !W.inBlok?.(x, z, 0.25);
    let best = null;
    for (const da of [0, Math.PI / 2, -Math.PI / 2, Math.PI, Math.PI / 4, -Math.PI / 4]) { const a = B.yaw + da, dx = Math.sin(a), dz = Math.cos(a);
      for (let t = 0; t <= 2.0; t += 0.05) { const x = p.x + dx * t, z = p.z + dz * t; if (!buiten(x, z)) continue; if (vrij(x, z) && (!best || t < best.t)) best = { x, z, yaw: a, t }; break; } }
    return best ?? { x: p.x, z: p.z, yaw: B.yaw, t: 0 }; }
  /** Het wrak is hard voor wie loopt (jij en de anderen, W.botst): een blok in W.blokken om de stukken heen, elk beeld bijgewerkt (je kunt het
   *  wrak oppakken en ergens anders neerzetten); zolang je het vasthoudt of het drijft, telt het niet. */
  const wrakken = [];
  function hard(d, s) { if (!W.blokken) return; const k = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, wrak: d }; W.blokken.push(k); wrakken.push({ d, s, k }); werkBij(wrakken.at(-1)); }
  const bbW = new THREE.Box3();
  function werkBij({ d, s, k }) { if (d === fys.vast || d.nat || !d.g.parent) { k.x0 = k.z0 = Infinity; k.x1 = k.z1 = -Infinity; return; }
    bbW.setFromObject(s.kapot); k.x0 = bbW.min.x; k.x1 = bbW.max.x; k.z0 = bbW.min.z; k.z1 = bbW.max.z; }

  /** Een los ding maken van een poot (zoals de andere spullen in W.fys.dingen): oppakken, gooien, drijven. */
  function losDing(gp, as) { scene.attach(gp); gp.scale.set(1, 1, 1); gp.updateMatrixWorld(true);
    const bb = new THREE.Box3(); gp.traverse((o) => { if (o.isMesh) bb.union(o.geometry.boundingBox); });
    const maat = bb.getSize(V()), lok = bb.getCenter(V()), half = new CANNON.Vec3(Math.max(0.03, maat.x / 2), Math.max(0.03, maat.y / 2), Math.max(0.03, maat.z / 2));
    const body = new CANNON.Body({ mass: 0.5, linearDamping: 0.15, angularDamping: 0.3, allowSleep: true, sleepSpeedLimit: 0.15, sleepTimeLimit: 0.6 });
    body.addShape(new CANNON.Box(half), new CANNON.Vec3(lok.x, lok.y, lok.z)); body.position.set(gp.position.x, gp.position.y, gp.position.z); body.quaternion.set(gp.quaternion.x, gp.quaternion.y, gp.quaternion.z, gp.quaternion.w);
    fys.dingen.find((x) => x.body.world)?.body.world.addBody(body);
    gp.userData.bundel = { soort: "los" };
    const d = { g: gp, soort: "stoelpoot", body, half, lok, drijft: true, nat: false, knuppel: true, as }; fys.dingen.push(d); return d; }

  /** De poot in de kont, aan het heupbot. Gemeten in de staande houding (even staan, meten, terug): het achterste punt van de billen
   *  op 4-18 cm onder de heup, de poot schuin naar achteren en omlaag, 4 cm erin. Daarna gaat hij met de heup mee, ook zittend en liggend. */
  function steek(w, p) { p.weg = true; p.g.visible = false; const m = w.m, rot = w.g.rotation.clone(), pos = w.g.position.clone();
    const gp = new THREE.Group(), mesh = p.mesh.clone(); gp.add(mesh); gp.name = "stoelpoot in de kont"; scene.add(gp);
    m.zitvlak(); m.zet("staan", 1, 0, true); m.mixer.update(0); w.g.rotation.set(0, B.yaw, 0); w.g.updateMatrixWorld(true);
    const hp = m.heup.getWorldPosition(V()), f = V(Math.sin(B.yaw), 0, Math.cos(B.yaw)), v = V(); let bil = null, bd = -Infinity;
    m.object.traverse((o) => { if (!o.isSkinnedMesh || !o.visible || !o.userData.zitPunten) return; for (const i of o.userData.zitPunten) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); const dy = hp.y - v.y; if (dy < 0.04 || dy > 0.18) continue; const d = -v.clone().sub(hp).dot(f); if (d > bd) { bd = d; bil = v.clone(); } } });
    bil ??= hp.clone().addScaledVector(f, -0.13).add(V(0, -0.08, 0));
    const richting = f.clone().multiplyScalar(-0.8).add(V(0, -0.6, 0)).normalize();
    gp.quaternion.setFromUnitVectors(p.as, richting); gp.position.copy(bil).addScaledVector(richting, -0.04); gp.updateMatrixWorld(true); m.heup.attach(gp);
    m.zet("zitten", 1, 0, true); m.mixer.update(0); w.g.rotation.copy(rot); w.g.position.copy(pos); w.g.updateMatrixWorld(true);
    poten.push({ w, g: gp, as: p.as, t: 0, trekT: null, trek: getal(R().bot_trek_s, 7) }); }

  /** Wim zo neerzetten: kantel (rad achterover) en zijn heup op doel (wereld). Na mixer.update. */
  function plaats(w, kantel, doel) { w.g.rotation.order = "YXZ"; w.g.rotation.set(-kantel, B.yaw, 0); w.g.updateMatrixWorld(true);
    const hp = w.m.heup.getWorldPosition(V()); w.g.position.add(doel.sub(hp)); }

  /** Mank lopen: op zijn mixer, zodat het bij jou en bij een bot hetzelfde gaat. De pas met het zere been gaat snel, de andere langzaam,
   *  en het bovenlijf hangt naar de goede kant als hij op het zere been staat. De laatste 3 s gaat het weg. */
  function mank(w, s) { w.mankT = s; if (w.mankOud) return; const m = w.m, oud = m.mixer.update, rug = m.object.getObjectByName("DEF-spine001"), rug2 = m.object.getObjectByName("DEF-spine002");
    w.mankOud = oud;
    m.mixer.update = (dt) => { const a = m.actie, loopt = !!a && LOPEN.has(m.huidig); w.mankT -= dt; const f = Math.max(0, Math.min(1, w.mankT / 3)), basis = a?.timeScale ?? 1;
      const fase = loopt ? (a.time / a.getClip().duration) % 1 : 0;
      if (loopt && f > 0) a.timeScale = basis * (fase < 0.5 ? 1 + 0.45 * f : 1 - 0.35 * f);
      const r = oud(dt); if (a) a.timeScale = basis;
      if (loopt && f > 0) { const op = Math.max(0, Math.sin(fase * Math.PI * 2)); for (const b of [rug, rug2]) if (b) { b.rotateZ(0.09 * f * op); b.rotateX(0.04 * f * op); } }
      if (w.mankT <= 0) { m.mixer.update = oud; w.mankOud = null; }
      return r; }; }

  /** Een stap van de breuk zelf. eigen = de mixer hier bijwerken (jij; een bot doet main.js, w.helpt). Geeft true als hij klaar is. */
  function stapBreuk(dt, eigen) { const w = B.w, s = B.s, r = R(); B.t += dt; if (eigen) w.m.mixer.update(dt);
    const zak = r.zak_s ?? 0.45, grond = r.grond_s ?? 1.6, f = V(Math.sin(B.yaw), 0, Math.cos(B.yaw));
    if (B.fase === "zak") { const k = Math.min(1, B.t / zak), e = k * k; knik(s, e);
      plaats(w, KANTEL * e, V(B.heup0.x - f.x * 0.1 * e, B.heup0.y + (B.zitEind + B.dz - B.heup0.y) * e, B.heup0.z - f.z * 0.1 * e));
      if (k >= 1) { geluid.speel("boef", { gain: 0.9, rate: 0.8 }); geluid.speel("oef", { gain: 0.8, rate: 0.85 }); if (B.poot) steek(w, B.poot); B.fase = "grond"; B.t = 0; } }
    else if (B.fase === "grond") { plaats(w, KANTEL, V(B.heup0.x - f.x * 0.1, B.zitEind + B.dz, B.heup0.z - f.z * 0.1));
      if (B.t > grond) { B.pin = w.m.heup.getWorldPosition(V()); w.m.zet("opstaan", 1, 0); B.fase = "op"; B.t = 0; } }
    else if (B.fase === "op") { const k = Math.min(1, B.t / 0.3); w.g.rotation.set(-KANTEL * (1 - k), B.yaw, 0); w.g.position.y = W.vloer(w.g.position.x, w.g.position.z);
      if (B.t < 0.35) { w.g.updateMatrixWorld(true); const hp = w.m.heup.getWorldPosition(V()); w.g.position.x += B.pin.x - hp.x; w.g.position.z += B.pin.z - hp.z; }
      if (B.t > 1.45) { w.m.zet("staan"); B.fase = "staan"; B.t = 0; } }
    else if (B.fase === "staan") { w.g.rotation.order = "XYZ";
      // hij staat nog midden in de kapotte stoel: eerst een paar passen eruit, naar de dichtste vrije kant (Paul 2-12: "hij staat DOOR de stoel heen")
      B.uit ??= uitstap(w, s); const u = B.uit, p = w.g.position, rest = Math.hypot(u.x - p.x, u.z - p.z);
      if (rest > 0.02) { const v = Math.min(rest, 1.1 * dt); p.x += ((u.x - p.x) / rest) * v; p.z += ((u.z - p.z) / rest) * v; w.g.rotation.set(0, u.yaw, 0); w.m.zet("lopen"); B.t = 0; }
      else { w.g.rotation.set(0, u.yaw, 0); w.m.zet("staan"); }
      p.y = W.vloer(p.x, p.z);
      if (rest <= 0.02 && B.t > 0.2) { B.yaw = u.yaw; w.stoelBreuk = false; maakWrak(B.d, s); hard(B.d, s); mank(w, getal(r.mank_s, 20)); B.fase = "klaar"; return true; } }
    return false; }

  /** Begin het bezwijken: de stoel in stukken, Wim gemeten (zijn zitvlak nu, en hoe ver de heup daarboven zit als hij achterover ligt). */
  function bezwijk() { const { w, d } = B, r = R();
    if (zit.aan && B.w === speler()) zit.stop();
    w.zit = false; w.houding = null; w.klets = false; w.stoelBreuk = true; if (w.eigen) w.eigen.visible = false;
    d.body.type = CANNON.Body.KINEMATIC; d.body.velocity.setZero(); d.body.angularVelocity.setZero();
    B.s = knip(d); B.yaw = w.g.rotation.y; w.g.updateMatrixWorld(true); B.zit0 = w.m.zitvlak() ?? w.m.heup.getWorldPosition(V()).add(V(0, -0.1, 0)); B.heup0 = w.m.heup.getWorldPosition(V());
    w.g.rotation.order = "YXZ"; w.g.rotation.set(-KANTEL, B.yaw, 0); w.g.updateMatrixWorld(true); const zv = w.m.zitvlak(), hp = w.m.heup.getWorldPosition(V()); B.dz = zv ? hp.y - zv.y : 0.12; w.g.rotation.set(0, B.yaw, 0); w.g.updateMatrixWorld(true);
    B.zitEind = B.zit0.y - B.s.val;
    if (Math.random() < (r.poot_kans ?? 0.5)) { let best = null, bd = Infinity; for (const p of B.s.poten) { const pw = d.g.localToWorld(p.p0.clone()), l = Math.hypot(pw.x - B.heup0.x, pw.z - B.heup0.z); if (l < bd) { bd = l; best = p; } } B.poot = best; }
    geluid.speel("knap", { gain: 1, rate: 1.5 }); B.fase = "zak"; B.t = 0; }

  /** Trek de poot eruit: de hand naar de kont, eruit, en dan heb je hem vast (jij) of valt hij naast hem (bot). */
  function stapTrek(p, dt) { const w = p.w, m = w.m, k_ = hand(w); p.trekT += dt; const t = p.trekT, f = V(Math.sin(w.g.rotation.y), 0, Math.cos(w.g.rotation.y)), rechts = V(-f.z, 0, f.x).multiplyScalar(k_ === "L" ? -1 : 1);   // rechts = de kant van zijn hand (een linkshandige: links)
    p.g.updateMatrixWorld(true); const greep = V(0, 0, 0).addScaledVector(p.as, 0.12).applyMatrix4(p.g.matrixWorld);
    if (t < 0.45) { m.arm(k_, greep, V(0, -0.3, 0).addScaledVector(f, -1).addScaledVector(rechts, 0.5)); m.vuist(k_); return false; }
    if (!p.los) { p.los = true; scene.attach(p.g); p.g.scale.set(1, 1, 1); geluid.speel("oef", { gain: 0.9, rate: 1.15 }); p.van = p.g.position.clone(); }
    const k = Math.min(1, (t - 0.45) / 0.35), voorHand = w.g.position.clone().add(V(0, 1.0, 0)).addScaledVector(f, 0.35).addScaledVector(rechts, 0.28), van = greep.clone();
    const doel = van.lerp(voorHand, k); m.arm(k_, doel, V(0, -1, 0).addScaledVector(rechts, 0.5)); m.vuist(k_);
    const h = m.plek("DEF-hand" + k_, V()); p.g.position.add(h.clone().sub(V(0, 0, 0).addScaledVector(p.as, 0.12).applyMatrix4(p.g.matrixWorld)));
    if (t < 0.8) return false;
    const d = losDing(p.g, p.as); poten.splice(poten.indexOf(p), 1);
    if (p.w === speler() && !fys.vast) fys.pak(d); else { d.body.wakeUp(); d.body.velocity.set(rechts.x * 0.8, 0.5, rechts.z * 0.8); }
    if (w.helpt === "stoelpoot") w.helpt = false;
    return true; }

  return {
    /** Je gaat zitten (src/zitten.js begin): zakt hij er deze keer doorheen? */
    zit(w, d) { const r = R(), kans = r.kans?.[w.m.naam] ?? 0; B = null;
      if (!d || !(r.stoelen ?? ["kunststofstoel"]).includes(d.soort) || !(Math.random() < kans)) return false;
      B = { w, d, fase: "wacht", t: 0, wacht: getal(r.wacht_s, 1.5) }; return true; },
    /** Een bot zakt door deze stoel (voor als bots ooit op de stoeltjes gaan zitten; nu alleen vanuit de waakhond). */
    zakDoor(w, d) { w.helpt = "stoelpoot"; w.zit = true; w.m.zet("zitten", 1, 0, true); w.m.mixer.update(0.01); w.g.rotation.set(0, w.g.rotation.y, 0);
      zetOpStoel(w, d, w.g.rotation.y, W.vloer);   // de billen op de zitting, zoals jij gaat zitten (src/zitten.js; eerst de heup op een vaste 54 cm boven het midden van de stoel)
      B = { w, d, fase: "wacht", t: 0, wacht: 0.5 }; },
    get bezig() { return !!B && B.fase !== "wacht"; },
    /** In stapZit (main.js): null = gewoon zitten; anders is hij aan het doorzakken ({ klaar, p, yaw } aan het eind: jij staat weer). */
    zitStap(dt) { if (!B || B.w !== speler()) return null;
      if (B.fase === "wacht") { if (!zit.aan) { B = null; return null; } B.t += dt; if (B.t < B.wacht) return null; bezwijk(); }
      if (!stapBreuk(dt, true)) return { bezig: true };
      const uit = { klaar: true, p: B.w.g.position.clone(), yaw: B.yaw }; B = null; return uit; },
    /** Knop A als je zelf een poot in je kont hebt. */
    knop(w) { const p = poten.find((x) => x.w === w && x.trekT == null); return p && !B ? { tekst: "Poot eruit", doe: () => { p.trekT = 0; const l = loop(); l.wankel = Math.max(l.wankel ?? 0, 0.85); } } : null; },
    /** Loopt hij mank: zijn loopsnelheid (1 = gewoon). */
    tempo(w) { return w.mankT > 0 ? 1 - (1 - (R().mank_tempo ?? 0.6)) * Math.min(1, w.mankT / 3) : 1; },
    /** Elk beeld, na W.fys.stap en de mixers van de anderen. */
    stap(dt) {
      for (const x of wrakken) werkBij(x);   // het wrak blijft hard waar het ligt
      if (B && B.w !== speler()) { if (B.fase === "wacht") { if (B.w.helpt !== "stoelpoot") B = null; else if ((B.t += dt) >= B.wacht) bezwijk(); } else if (stapBreuk(dt, false)) { if (B.w.helpt === "stoelpoot") B.w.helpt = false; B.w.terug?.(); B = null; } }
      for (const p of [...poten]) { if (B?.w === p.w) continue; p.t += dt;
        if (p.trekT == null && p.w !== speler() && p.t > p.trek && !p.w.vecht && !p.w.zit) { p.trekT = 0; p.w.helpt = "stoelpoot"; }
        if (p.trekT != null) stapTrek(p, dt); }
      // de poot als knuppel: in je rechterhand (een linkshandige als Wim: links), met de breuk in je vuist. AS_HAND en de palm gelden voor
      // beide handen: het linker handbot is het spiegelbeeld van het rechter (x gespiegeld), en de poot ligt in het y-z-vlak van de hand.
      const d = fys.vast, w = speler(), k_ = hand(w); if (d?.knuppel && w?.g.visible) { const h = w.m.object.getObjectByName("DEF-hand" + k_); if (h) { h.updateWorldMatrix(true, false);
        const hq = h.getWorldQuaternion(q1), as = AS_HAND.clone().applyQuaternion(hq), palm = h.getWorldPosition(V()).add(V(0, 0.08, 0).applyQuaternion(hq));
        d.g.quaternion.setFromUnitVectors(d.as, as); d.g.position.copy(palm).addScaledVector(as, -0.06); d.g.updateMatrixWorld(true);
        d.body.position.set(d.g.position.x, d.g.position.y, d.g.position.z); d.body.quaternion.set(d.g.quaternion.x, d.g.quaternion.y, d.g.quaternion.z, d.g.quaternion.w); w.m.vuist(k_); } }
    },
    /** Met welke hand w een stoelpoot vasthoudt en ermee zwaait: "L" als hij linkshandig is (gedrag.json mensen.linkshandig), anders "R". */
    hand,
    /** Voor de waakhond. */
    get breuk() { return B; }, poten,
  };
}
