// Dave aan de rand van de steiger (S19, lokaal 1-12; voorstel: tools/basis/onderzoek-plassen-van-steiger.md).
// Af en toe (vaker als hij gedronken heeft; getallen in assets/gedrag.json, "mensen".plassen.dave) zet Dave zijn biertje neer, loopt naar de
// rand van een steiger waar hij met zijn rug naar de anderen staat, kijkt over zijn schouders, en plast 8-14 s een boogje het water in
// (druppels langs een worpbaan die achter zijn handen en lijf begint, kringen waar hij neerkomt, het geluid van een straal in het water).
// Daarna afschudden, omdraaien (Turn180_L/R; het spel draait hem zelf), teruglopen, zijn biertje oppakken en verder waar hij was.
// Komt de camera vóór hem, dan draait hij weg (zo ver dat de straal nog in het water komt). Niets expliciets: er is geen lichaamsdeel en er
// komt er ook geen; de straal begint tussen zijn handen. Alleen als Dave een bot is, niet in een gevecht, niet als hij meeloopt of helpt.
import * as THREE from "three";
import { V, tussen, bereik, klem, glad, hoekVerschil, afstandXZ } from "./wiskunde.js";

const G = 9.81, WATER_Y = 0;
const qY = new THREE.Quaternion(), qP = new THREE.Quaternion(), qPi = new THREE.Quaternion(), Y = V(0, 1, 0);

/**
 * dave = { m, g, ... } (C.dave); camera; speler() = wie jij speelt; anderen() = de bots (rest); mensen() = iedereen met een lijf (om hun lijf over te slaan
 * bij het zoeken naar obstakels); boten() = de boten (Object3D) op het water; modus() = spel.modus; geluid = { ctx, buf, zet }; fles = het model van zijn biertje.
 */
export function maakDavePlas({ scene, W, dave, camera, speler, anderen, mensen, boten, modus, geluid, fles }) {
  const A = () => W.gedrag?.mensen?.plassen?.dave ?? {};
  const m = dave.m;
  const S = { fase: "wacht", t: 0, tijd: 0, T: bereik(A().elke_s, 420), slokken: 0, bijMond: false, keer: 0, reden: null, landingen: [], laatst: null };
  const f = (yaw) => V(Math.sin(yaw), 0, Math.cos(yaw)), r = (yaw) => V(-Math.cos(yaw), 0, Math.sin(yaw));

  // ---------- het biertje: in zijn hand, en op de grond terwijl hij plast ----------
  const bier = fles.clone(true); bier.traverse((o) => { if (o.isMesh) o.castShadow = true; }); bier.visible = false; scene.add(bier);
  const inHand = () => W.leven?.inHand(m, bier, { yaw: dave.g.rotation.y });   // in de hand met de greep uit de greepbank, zoals aan tafel (src/leven.js inHand; eerst een vuist)

  // ---------- de straal: druppels langs een worpbaan (één InstancedMesh), kringen op het water ----------
  const N = 120, druppels = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshStandardMaterial({ color: "#efe2a0", transparent: true, opacity: 0.6, roughness: 0.2, depthWrite: false }), N);
  druppels.frustumCulled = false; druppels.count = 0; druppels.visible = false; scene.add(druppels);
  const lijst = [];   // { p0, v0, a }
  const ringen = []; for (let i = 0; i < 10; i++) { const k = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#f4fbff", transparent: true, opacity: 0, depthWrite: false })); k.visible = false; k.renderOrder = 3; scene.add(k); ringen.push({ k, t: 1 }); }
  const kring = (p) => { const k = ringen.find((q) => q.t >= 1) ?? ringen[0]; k.t = 0; k.k.position.set(p.x, WATER_Y + 0.015, p.z); k.k.visible = true; };
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V(1, 1, 1), _p = V(), Z = V(0, 0, 1);
  /** Waar komt een druppel uit s met snelheid v (m/s), hoek th (rad) in richting d (horizontaal, eenheid) op het water? */
  const landt = (s, d, v, th) => { const vy = v * Math.sin(th), vx = v * Math.cos(th), h = s.y - WATER_Y, t = (vy + Math.sqrt(vy * vy + 2 * G * Math.max(0, h))) / G; return s.clone().addScaledVector(d, vx * t).setY(WATER_Y); };
  /** De snelheid waarmee je vanuit s op hoek th precies D m verderop (horizontaal) op het water komt. */
  const snelheid = (s, D, th) => Math.sqrt((G * D * D) / (2 * Math.cos(th) ** 2 * Math.max(0.05, s.y - WATER_Y + D * Math.tan(th))));

  // ---------- geluid: een echte opname (assets/geluid/dave-plas.mp3, zie tools/lokaal/bronnen-nieuw/dave.json), alleen geladen als er geluid is ----------
  let geladen = false; const laadGeluid = () => { if (geladen || !geluid?.ctx) return; geladen = true;
    fetch(`assets/geluid/dave-plas.mp3?v=${window.VERSIE ?? ""}`).then((x) => (x.ok ? x.arrayBuffer() : Promise.reject())).then((a) => geluid.ctx.decodeAudioData(a)).then((b) => { geluid.buf["dave-plas"] = b; }).catch(() => {}); };

  // ---------- botten ----------
  const bot = (n) => { let b = null; m.object.traverse((o) => { if (!b && o.isBone && o.name === n) b = o; }); return b; };
  const B = { nek: bot("DEF-neck"), kop: bot("DEF-head"), rug1: bot("DEF-spine001") ?? bot("DEF-spine.001"), rug2: bot("DEF-spine002") ?? bot("DEF-spine.002") };
  function draaiY(b, hoek) { if (!b || Math.abs(hoek) < 1e-4) return; b.parent.getWorldQuaternion(qP); qPi.copy(qP).invert(); qY.setFromAxisAngle(Y, hoek); b.quaternion.premultiply(qP).premultiply(qY).premultiply(qPi); b.updateWorldMatrix(false, true); }
  function knik(b, as, hoek) { if (!b || Math.abs(hoek) < 1e-4) return; b.parent.getWorldQuaternion(qP); qPi.copy(qP).invert(); qY.setFromAxisAngle(as, hoek); b.quaternion.premultiply(qP).premultiply(qY).premultiply(qPi); b.updateWorldMatrix(false, true); }
  /** Hoe ver de tenen voor zijn oorsprong uitsteken (staand), één keer gemeten op de botten (+4 cm schoen voorbij het teenbot). */
  let teen = null; const meetTeen = () => { if (teen != null) return teen; m.object.updateMatrixWorld(true); const o = dave.g.position, d = f(dave.g.rotation.y); teen = Math.max(0.08, ...["DEF-toe.L", "DEF-toe.R", "DEF-toeL", "DEF-toeR"].map((n) => bot(n)).filter(Boolean).map((b) => b.getWorldPosition(V()).sub(o).dot(d) + 0.04)); return teen; };

  // ---------- obstakels: alles wat op of boven een dek staat (stoelen, emmers, hengelsteunen, parasols, het trapje), als dozen ----------
  function obstakels() { const uit = [], lijven = new Set(mensen().map((w) => w.g)), b = new THREE.Box3(), maat = V();
    scene.updateMatrixWorld(true);
    scene.traverseVisible((o) => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o === druppels || ringen.some((q) => q.k === o) || o === bier) return;
      if ([o.material].flat().some((x) => x?.name === "onzichtbaar")) return;
      for (let a = o.parent; a; a = a.parent) if (lijven.has(a)) return;
      b.setFromObject(o); b.getSize(maat); if (maat.x > 4 || maat.z > 4 || maat.y > 6 || b.max.y < -0.2) return;
      uit.push(b.clone()); });
    return uit; }
  const raakt = (doos, x, z, rr, y0, y1) => x > doos.min.x - rr && x < doos.max.x + rr && z > doos.min.z - rr && z < doos.max.z + rr && doos.max.y > y0 && doos.min.y < y1;
  const vrij = (L, x, z, rr, y0, y1) => !L.some((d) => raakt(d, x, z, rr, y0, y1));

  /** De randen van alle steigers: punten om de 0,4 m langs elke buitenrand van elk dekstuk, met de normaal naar buiten. */
  let randen = null; function maakRanden() { randen = []; for (const s of W.steigers) for (const stuk of s.stukken) { const dek = stuk.children[0], p = dek.geometry.parameters; stuk.updateMatrixWorld(true);
      const hw = p.width / 2, hd = p.depth / 2;
      for (const [nx, nz, len] of [[0, 1, p.width], [0, -1, p.width], [1, 0, p.depth], [-1, 0, p.depth]]) for (let a = -len / 2 + 0.45; a <= len / 2 - 0.45; a += 0.4) {
        const lx = nx ? nx * hw : a, lz = nz ? nz * hd : a, E = stuk.localToWorld(V(lx, 0, lz)), n = stuk.localToWorld(V(lx + nx, 0, lz + nz)).sub(E).setY(0).normalize(); E.y = W.opSteiger(E.x - n.x * 0.1, E.z - n.z * 0.1) ?? 0;
        if (W.opSteiger(E.x + n.x * 0.12, E.z + n.z * 0.12) != null) continue;   // geen buitenrand: daar ligt nog een stuk dek
        randen.push({ s, E, n, dek: E.y }); } } }

  /** Kies een randplek: in het water voor hem (1,4-1,8 m), niets in de weg, rug naar de anderen, niet te ver lopen. Geeft null of de plek. */
  function kiesPlek(start = dave.g.position.clone()) {
    if (!randen) maakRanden(); const L = obstakels(), a = A(), tn = meetTeen();
    const groep = [speler(), ...anderen()].filter((w) => w && w !== dave && w.g.visible && !w.weg).map((w) => w.g.position);
    const mid = groep.length ? groep.reduce((s, p) => s.add(p), V()).multiplyScalar(1 / groep.length) : null;
    const bootDozen = boten().filter((o) => o?.visible).map((o) => new THREE.Box3().setFromObject(o));
    let best = null; S.wegens = { randen: randen.length }; const nee = (k) => { S.wegens[k] = (S.wegens[k] ?? 0) + 1; };
    for (const R of randen) { const { E, n } = R, tenen = bereik(a.tenen_m, 0.25), P = E.clone().addScaledVector(n, -(tenen + tn)); P.y = R.dek;
      if (W.opSteiger(P.x, P.z) == null || Math.abs(W.opSteiger(P.x, P.z) - R.dek) > 0.01) { nee('dek'); continue; }
      const d = bereik(a.afstand_m, 1.6), Lp = E.clone().addScaledVector(n, d).setY(WATER_Y);
      // het water ervoor: overal waar de straal kan komen water, geen steiger
      let nat = true; for (let k = 0.2; k <= d + 0.6 && nat; k += 0.2) for (const z of [-0.5, 0, 0.5]) { const q = E.clone().addScaledVector(n, k).addScaledVector(V(n.z, 0, -n.x), z); if (!W.inWater(q.x, q.z) || W.opSteiger(q.x, q.z) != null) { nat = false; break; } }
      if (!nat) { nee('water'); continue; }
      // niets op het dek waar hij staat, en niets tussen hem en het water (een hengel in zijn steun, het trapje)
      if (!vrij(L, P.x, P.z, 0.32, R.dek + 0.04, R.dek + 1.9)) { nee('obstakel'); continue; }
      let open = true; for (let k = 0; k <= tenen + tn + 0.5; k += 0.1) { const q = P.clone().addScaledVector(n, k); if (!vrij(L, q.x, q.z, 0.12, R.dek + 0.04, R.dek + 1.3)) { open = false; break; } } if (!open) { nee('voor'); continue; }
      // geen boot of bellyboat binnen 3 m van waar hij neerkomt; niemand naast de plek
      if (bootDozen.some((b) => Math.hypot(Lp.x - klem(Lp.x, b.min.x, b.max.x), Lp.z - klem(Lp.z, b.min.z, b.max.z)) < 3)) { nee('boot'); continue; }
      if (groep.some((p) => afstandXZ(p, P) < 1.0)) { nee('iemand'); continue; }
      // rug naar de groep: de hoek tussen zijn kijkrichting en de richting naar het midden van de anderen
      const hoek = mid ? Math.acos(klem(n.dot(mid.clone().sub(P).setY(0).normalize()), -1, 1)) : Math.PI;
      if (hoek < (2 * Math.PI) / 3) { nee('rug'); continue; }
      const lang = afstandXZ(P, start); if (lang > (a.max_pad_m ?? 30)) { nee('ver'); continue; }
      const score = Math.cos(Math.PI - hoek) * 2 - lang * 0.05 + (hoek >= (150 / 180) * Math.PI ? 1 : 0);
      if (best && score <= best.score) continue;
      // het pad erheen: rechtdoor, met de randen (W.stapNaar), om niets heen en niet door het water
      const q = start.clone(); let ok = true; const stap = 0.2, nst = Math.ceil(lang / stap);
      for (let i = 1; i <= nst && ok; i++) { const t = i / nst, x = start.x + (P.x - start.x) * t, z = start.z + (P.z - start.z) * t;
        if ((W.opSteiger(x, z) == null && W.oever(x, z) > -0.3) || W.inHuis?.(x, z) || !W.stapNaar(q, x, z, 0.25) || (i < nst - 1 && i > 1 && !vrij(L, x, z, 0.2, W.vloer(x, z) + 0.12, W.vloer(x, z) + 1.7))) ok = false; }
      if (!ok) { nee('pad'); continue; }
      best = { R, E: E.clone(), n: n.clone(), P, d, Lp, hoek, lang, score, yaw: Math.atan2(n.x, n.z) }; }
    return best;
  }

  // ---------- mag hij, en moet hij stoppen? ----------
  const geenBot = () => dave === speler() || dave.extern || !anderen().includes(dave) || !dave.g.visible;
  const bezet = () => dave.volgt || dave.vecht || dave.helpt || W.daveRaam?.bezig || ["talk", "menu", "kijk"].includes(modus()) || anderen().some((w) => w.vecht);
  // (Bob 4-12) Ook als hij aan de picknicktafel zit: dan staat hij eerst op (Sitting_Exit) en gaat hij daarna weer zitten (dave.terug). Eerst mocht
  // hij alleen als hij stond, en dat doet hij alleen als je Paul speelt: speelde je Wim, dan zat Dave aan tafel en plaste hij nooit.
  const aanTafel = () => dave.zit && !dave.eigen && !!W.tafel && !!W.tafelInstap && afstandXZ(dave.g.position, W.tafel.getWorldPosition(V())) < 3.5;
  const magBeginnen = () => !geenBot() && !bezet() && (!dave.zit || aanTafel()) && !dave.weg && !dave.terugLoop && !dave.eigen;
  /** Waar hij begint te lopen: waar hij staat, of naast de bank als hij aan tafel zit. */
  const vertrek = () => { if (!aanTafel()) return dave.g.position.clone(); const q = W.tafelInstap(dave.g.position.x, dave.g.position.z); q.y = W.vloer(q.x, q.z); return q; };

  function begin(plek) { const tafel = aanTafel(); Object.assign(S, { fase: tafel ? "opstaan" : "neer", tafel, t: 0, plek, yaw0: dave.g.rotation.y, start: vertrek(), duur: bereik(A().duur_s, 11), th: (bereik(A().hoek_graden, 27) * Math.PI) / 180, delta: 0, deltaDoel: 0, keerT: 0, min: null, bierOp: null, reden: null, landingen: [], straalAan: false });
    S.laatst = dave.g.position.clone(); dave.weg = true; W.leven?.verberg(); bier.visible = !tafel; if (!tafel) inHand(); S.keer++; }   // aan tafel: zijn biertje blijft op tafel staan
  function stop(reden) { S.reden = reden; S.fase = "wacht"; S.t = 0; S.tijd = 0; S.T = bereik(A().elke_s, 420); S.slokken = 0; bier.visible = false; druppels.visible = false; lijst.length = 0; druppels.count = 0; geluid?.zet?.("dave-plas", 0);
    if (!W.daveRaam?.bezig) dave.weg = false;
    if (S.tafel && reden === "bezet" && !geenBot() && !dave.vecht && !dave.volgt && !dave.helpt && !W.daveRaam?.bezig && modus() !== "talk") dave.terug?.();   // van tafel opgestaan en onderbroken: terug naar zijn plek aan tafel
  }

  // ---------- lopen langs een rechte lijn ----------
  function loopNaar(dt, doel, v = 1.4) { const p = dave.g.position, dx = doel.x - p.x, dz = doel.z - p.z, l = Math.hypot(dx, dz); if (l < 0.03) return true;
    const s = Math.min(l, v * dt); W.stapNaar(p, p.x + (dx / l) * s, p.z + (dz / l) * s, 0.25); const y = Math.atan2(dx, dz), d = hoekVerschil(y, dave.g.rotation.y); dave.g.rotation.y += d * Math.min(1, dt * 6);
    m.zet("lopen"); return l - s < 0.03; }
  /** Draai op de plek naar yaw (met de stapjes van Turn90), geeft true als hij er is. */
  function draaiNaar(dt, yaw, v = Math.PI / 4) { const d = hoekVerschil(yaw, dave.g.rotation.y); if (Math.abs(d) < 0.02) { dave.g.rotation.y = yaw; return true; }
    m.zet(d > 0 ? "draaiL" : "draaiR"); if (m.actie && m.actie.time > 1.6) m.actie.time = 0.4; dave.g.rotation.y += Math.sign(d) * Math.min(Math.abs(d), v * dt); return false; }

  // ---------- de handen voor zijn kruis, het hoofd ----------
  let voorBuik = null;
  function handen(k, schud = 0) { const yaw = dave.g.rotation.y, fw = f(yaw), rt = r(yaw), hp = m.plek("DEF-hips");
    voorBuik ??= Math.max(0.15, m.voorkant(hp.y - 0.12, hp.y + 0.02, 0.1) + 0.06);   // de handen vóór buik en dijen, op de huid gemeten
    const doel = (kant) => hp.clone().addScaledVector(fw, voorBuik).addScaledVector(rt, kant * 0.05).add(V(0, -0.07 + schud, 0));
    for (const [kant, n] of [[1, "R"], [-1, "L"]]) { const rust = m.plek(`DEF-hand${n}`), d = rust.lerp(doel(kant), glad(k)); m.arm(n, d, V(0, -1, 0).addScaledVector(rt, kant * 0.6).addScaledVector(fw, -0.3)); m.vuist(n); }
    return hp.clone().addScaledVector(fw, voorBuik - 0.03).add(V(0, -0.09 + schud, 0)); }   // waar de straal begint: achter de handen
  let kijk = 0; function hoofd(dt, doel) { kijk += (doel - kijk) * Math.min(1, dt * 3); m.object.updateMatrixWorld(true); draaiY(B.nek, kijk * 0.4); draaiY(B.kop, kijk * 0.6); }

  // ---------- de straal per beeld ----------
  function straal(dt, s0, aan, factor) { const yaw = dave.g.rotation.y, d = f(yaw);
    if (aan) { S.emit = (S.emit ?? 0) + dt * 140; while (S.emit >= 1) { S.emit--; const v = S.v * factor * tussen(0.993, 1.007), th = S.th + tussen(-0.008, 0.008);
        lijst.push({ p0: s0.clone(), v0: d.clone().multiplyScalar(v * Math.cos(th)).add(V(tussen(-0.02, 0.02), v * Math.sin(th), tussen(-0.02, 0.02))), a: Math.random() * dt }); } }
    let n = 0; for (let i = lijst.length - 1; i >= 0; i--) { const q = lijst[i]; q.a += dt; _p.copy(q.p0).addScaledVector(q.v0, q.a); _p.y -= 0.5 * G * q.a * q.a;
      if (_p.y <= WATER_Y) { S.ringT = (S.ringT ?? 0) - 1; if (S.ringT <= 0) { kring(_p); S.ringT = 18; } S.landingen.push(_p.clone()); if (S.landingen.length > 40) S.landingen.shift(); lijst.splice(i, 1); continue; }
      if (n >= N) continue; const vel = q.v0.clone(); vel.y -= G * q.a; _q.setFromUnitVectors(Z, vel.normalize()); _s.set(0.0045, 0.0045, 0.018); _m.compose(_p, _q, _s); druppels.setMatrixAt(n++, _m); }
    druppels.count = n; druppels.instanceMatrix.needsUpdate = true; druppels.visible = n > 0; S.s0 = s0.clone(); }

  /** Komt de straal bij draaiing delta (t.o.v. recht naar buiten) in het water, vrij van de steiger? */
  const goedeHoek = (s0, delta, factor = 1) => { const L = landt(s0, f(S.plek.yaw + delta), S.v * factor, S.th); for (let k = 0; k <= 0.4; k += 0.2) { const q = L.clone().addScaledVector(f(S.plek.yaw + delta), -k); if (!W.inWater(q.x, q.z) || W.opSteiger(q.x, q.z) != null) return false; } return true; };

  return {
    staat: S,
    /** Laat hem nu gaan (voor de tests). Geeft de plek, of de reden waarom niet. */
    forceer() { if (S.fase !== "wacht") return { ok: false, reden: "bezig" }; if (!magBeginnen()) return { ok: false, reden: "mag niet" }; const p = kiesPlek(vertrek()); if (!p) return { ok: false, reden: "geen plek", wegens: S.wegens }; begin(p); return { ok: true, plek: p, tafel: S.tafel }; },
    stap(dt) {
      for (const q of ringen) if (q.t < 1) { q.t = Math.min(1, q.t + dt / 1.3); q.k.scale.setScalar(0.05 + 0.4 * q.t); q.k.material.opacity = 0.45 * (1 - q.t); if (q.t >= 1) q.k.visible = false; }
      if (S.fase === "wacht") {
        if (geenBot() || dave.weg) return;
        // slokken tellen: zijn rechterhand bij zijn mond (leven.js geeft hem een slok)
        const mond = m.lippen?.(); if (mond) { const bij = m.plek("DEF-handR").distanceTo(mond) < 0.13; if (bij && !S.bijMond) S.slokken++; S.bijMond = bij; }
        const bieren = S.slokken / bereik(A().slokken_per_bier, 8); S.tijd += dt * Math.min(8, Math.pow(1 / bereik(A().per_bier, 0.5), bieren));
        if (S.tijd >= S.T) { if (magBeginnen()) { const p = kiesPlek(vertrek()); if (p) begin(p); else S.tijd = S.T - 20; } else S.tijd = S.T - 5; }
        return; }
      // eruit gehaald (jij speelt hem nu, hij vecht, loopt mee, helpt, staat achter het raam, of is ergens anders neergezet)?
      if (geenBot()) return stop("geen bot meer");
      if (bezet()) return stop("bezet");
      if (S.laatst && dave.g.position.distanceTo(S.laatst) > 0.5) return stop("verplaatst");
      laadGeluid(); S.t += dt; const P = S.plek, yaw = () => dave.g.rotation.y;
      let straalAan = false, factor = 1, s0 = null, kijkDoel = 0;
      const verder = (fase) => { S.fase = fase; S.t = 0; S.min = null; };
      const mixer = () => { m.mixer.update(dt); m.object.updateMatrixWorld(true); };
      switch (S.fase) {
        case "opstaan": {   // van de bank af naar de plek naast de bank (W.tafelInstap), zoals iedereen die van de picknicktafel opstaat (main.js w.terug)
          if (dave.zit) { dave.zit = false; dave.houding = null; m.zet("staan", 1, null, true); }
          if (loopNaar(dt, S.start, 1.0) || S.t > 2.5) { dave.g.position.copy(S.start); S.laatst = dave.g.position.clone(); verder("heen"); } mixer(); break; }   // lukt de stap over de bank niet, dan staat hij er
        case "neer": case "op": {   // biertje neerzetten (of oppakken): op één knie, het flesje gaat op de vloer onder de rechterhand
          if (S.t < dt * 1.5) m.zet("knielPak", 1, 0); mixer();
          const h = m.plek("DEF-handR"); if (!S.min || h.y < S.min.y) S.min = h.clone();
          const omlaag = S.min && h.y > S.min.y + 0.02 && S.t > 0.3;
          if (S.fase === "neer") { if (!S.bierOp) { inHand(); if (omlaag) { S.bierOp = bier.position.clone().setY(W.vloer(bier.position.x, bier.position.z)); bier.position.copy(S.bierOp); bier.rotation.set(0, yaw(), 0); } } }
          else { if (omlaag || S.bierOp == null) { inHand(); S.bierOp = null; } }
          if (S.t >= 1.93) { if (S.fase === "neer") verder("heen"); else { S.laatst = null; bier.visible = false; dave.weg = false; S.fase = "wacht"; S.t = 0; S.tijd = 0; S.T = bereik(A().elke_s, 420); S.slokken = 0; dave.terug?.(); return; } }
          break; }
        case "heen": { if (loopNaar(dt, P.P)) verder("draai"); mixer(); break; }
        case "draai": { const klaar = draaiNaar(dt, P.yaw, 1.6); mixer(); if (klaar) { m.zet("staan"); verder("kijk"); } break; }
        case "kijk": { m.zet("staan"); mixer(); kijkDoel = S.t < 0.5 ? 1.05 : S.t < 1.1 ? -1.05 : 0; if (S.t > 1.3) verder("rits"); break; }
        case "rits": { mixer(); knik(B.kop, r(yaw()), -0.3 * glad(S.t / 0.5)); s0 = handen(S.t / 0.6, S.t > 0.6 ? 0.008 * Math.sin(S.t * 25) : 0); if (S.t > 1.0) { const D = s0.distanceTo(P.Lp.clone().setY(s0.y)); S.v = snelheid(s0, D, S.th); verder("plas"); } break; }
        case "plas": case "na": {
          mixer(); knik(B.rug1, r(yaw()), 0.05); knik(B.rug2, r(yaw()), 0.05);   // heup iets naar voren, romp iets achterover
          // komt de camera vóór hem? dan draait hij weg, zo ver dat de straal nog in het water komt; daarna weer recht naar buiten
          if ((S.keerT -= dt) <= 0 && S.v) { S.keerT = 0.5; const c = camera.position.clone().sub(dave.g.position).setY(0), cl = c.length(); c.normalize();
            const voor = (dl) => Math.acos(klem(f(P.yaw + dl).dot(c), -1, 1)), s_ = S.s0 ?? handen(1);
            if (cl < 40 && voor(S.delta) < (70 / 180) * Math.PI) { let bd = S.delta, bh = voor(S.delta); for (let dl = -1.4; dl <= 1.41; dl += 0.175) { if (!goedeHoek(s_, dl)) continue; const h_ = voor(dl); if (h_ > bh + 0.05) { bh = h_; bd = dl; } } S.deltaDoel = bd; }
            else if (cl >= 40 || voor(0) > (100 / 180) * Math.PI) S.deltaDoel = 0; }
          const draait = Math.abs(hoekVerschil(P.yaw + S.deltaDoel, yaw())) > 0.03;
          if (draait) draaiNaar(dt, P.yaw + S.deltaDoel); else { dave.g.rotation.y = P.yaw + S.deltaDoel; m.zet("staan"); } S.delta = hoekVerschil(yaw(), P.yaw);
          m.object.updateMatrixWorld(true);
          s0 = handen(1);
          if (S.fase === "plas") { const rest = S.duur - S.t;
            // de laatste 2 s: het boogje wordt korter (niet korter dan nog net in het water) en eindigt in 2-3 spurtjes
            factor = rest > 2 ? 1 : 0.8 + 0.2 * (rest / 2); while (factor < 1 && !goedeHoek(s0, S.delta, factor)) factor += 0.05;
            straalAan = !draait && (rest > 1.2 || Math.sin(rest * Math.PI * 2.4) > 0) && goedeHoek(s0, S.delta, factor) && !boten().some((o) => o?.visible && S.landingen.length && new THREE.Box3().setFromObject(o).distanceToPoint(S.landingen[S.landingen.length - 1]) < 1.5);
            kijkDoel = S.t < 3 ? 0 : 0.5 * Math.sin(S.t * 0.6);   // eerst omlaag, dan rustig rondkijken
            if (S.t < 3) knik(B.kop, r(yaw()), -0.3); else knik(B.kop, r(yaw()), 0.25 * Math.sin(S.t * 0.4) + 0.1);
            if (S.t >= S.duur) verder("na"); }
          else {   // afschudden: drie korte schokjes, een rilling door het hele lijf, rits dicht
            const schud = S.t < 0.75 ? 0.03 * Math.sin(S.t * Math.PI * 8) : 0; if (S.t > 0.75 && S.t < 1.15) { knik(B.rug2, f(yaw()), 0.04 * Math.sin(S.t * 90)); knik(B.kop, f(yaw()), 0.05 * Math.sin(S.t * 90 + 1)); }
            handen(S.t < 1.3 ? 1 : 1 - (S.t - 1.3) / 0.4, schud + (S.t > 1.15 && S.t < 1.3 ? 0.03 : 0));
            if (S.t > 1.7) { S.kant = Math.random() < 0.5 ? 1 : -1; S.yawStart = yaw(); verder("om"); } }
          break; }
        case "om": {   // omdraaien op de plek: Turn180_L/R (de voeten stappen, het spel draait hem)
          if (S.t < dt * 1.5) m.zet(S.kant > 0 ? "omdraaienL" : "omdraaienR", 1, 0); mixer();
          dave.g.rotation.y = S.yawStart + S.kant * Math.PI * glad(S.t / 1.67); if (S.t >= 1.67) verder("terug"); break; }
        case "terug": { if (loopNaar(dt, S.start)) { if (S.tafel) { S.laatst = null; dave.weg = false; S.fase = "wacht"; S.t = 0; S.tijd = 0; S.T = bereik(A().elke_s, 420); S.slokken = 0; dave.terug?.(); return; } verder("draaiTerug"); } mixer(); break; }   // aan tafel: weer gaan zitten (main.js w.terug)
        case "draaiTerug": { const klaar = draaiNaar(dt, S.yaw0, 1.6); mixer(); if (klaar) { verder("op"); S.bierOp = true; } break; }
      }
      hoofd(dt, kijkDoel);
      // komt iemand dichtbij (< 4 m), dan kijkt hij over zijn schouder (hoofd, niet zijn lijf)
      if (S.fase === "plas") { const sp = speler()?.g.position; if (sp) { const d = sp.clone().sub(dave.g.position), l = Math.hypot(d.x, d.z), a = hoekVerschil(Math.atan2(d.x, d.z), yaw()); if (l < 4 && Math.abs(a) > 1.2) { draaiY(B.nek, Math.sign(a) * 0.45); draaiY(B.kop, Math.sign(a) * 0.75); } } }
      if (s0 || lijst.length) straal(dt, s0 ?? S.s0 ?? dave.g.position, straalAan, factor);
      S.straalAan = straalAan;
      // het geluid: luider als de camera dichtbij is
      if (geluid?.ctx) { const c = camera.position, lp = S.landingen[S.landingen.length - 1] ?? P.Lp, d = afstandXZ(c, lp); geluid.zet("dave-plas", straalAan ? 0.55 * Math.max(0, 1 - d / 28) : 0, factor); }
      dave.g.position.y = W.vloerLoper(dave.g.position.x, dave.g.position.z, dave.g.position.y, 0.13, yaw());
      S.laatst = dave.g.position.clone();
    },
  };
}
