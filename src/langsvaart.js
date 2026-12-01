// De karperboot van Lot Experience (de Alu Shark, assets/boten/karperboot.glb) vaart af en toe langs (Paul 1-12: "Die moet langsvaren,
// vanaf die plek komt hij"). Lot Experience zit volgens de kaart op hun eigen contactpagina (lotexperience.com/en/contact/) op
// 44.384707 N, 0.505122 O: ± 430 m west en 310 m noord van het huis, aan de overkant van de bocht. Volgens IGN BD TOPO
// (troncon_hydrographique, "sens direct") stroomt de Lot hier van zuidoost naar noordwest: Lot Experience ligt dus stroomafwaarts.
// Vanaf de steiger (gezicht naar de rivier) komt hij van links, vaart stroomopwaarts midden over de rivier langs het domein en
// verdwijnt rechts; later komt hij soms terug, weer naar huis. Hoe vaak, hoe snel en hoe ver: assets/gedrag.json, "boten/karperboot.glb".
// Het model wordt pas geladen als hij voor het eerst komt (op de telefoon de .tel.glb), en zit niet in de bundel (hij beweegt).
// Botsen: zijn omtrek komt uit de catalogus (botsing.omtrek); src/main.js telt hem mee in W.botsBoot, en hij wacht zelf of wijkt uit
// als er iemand op zijn pad ligt. Geluid: een echte buitenboordmotor (Freesound #690161, CC0), harder naarmate hij dichterbij is.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tussen = (r) => (Array.isArray(r) ? r[0] + Math.random() * (r[1] - r[0]) : r);
const klem = (x, a, b) => Math.min(b, Math.max(a, x));
// zelfde omrekening als tools/bouw.py en tools/overkant/haal.py (x = oost, z = zuid, het huis in de oorsprong)
const LAT0 = 44.3835, LON0 = 0.5085, KX = 111320 * Math.cos((LAT0 * Math.PI) / 180), KY = 110950, OX = 160, OY = -176;
const naarSpel = (lat, lon) => ({ x: (lon - LON0) * KX - OX, z: -((lat - LAT0) * KY - OY) });
const STANDAARD = { thuis: { lat: 44.384707, lon: 0.505122 }, eerste_s: [60, 180], tussen_s: [300, 720], terug_kans: 0.6, terug_na_s: [120, 360],
  snelheid_ms: [2.2, 3.0], voorbij_m: 420, geluid_m: 380, geluid_sterk: 0.9, schipper: null,
  schipper_houding: "hurken", schipper_plek: [0.36, -1.72, 0.35], schipper_hand: [0.03, 0.6, -1.9], schipper_rechtop: 0.5 };

/** scene, W (wereld), geluid, fx (src/effecten.js), camera, mens(naam) (een personage uit assets/mensen), spelerBoot() = waar jouw bellyboat ligt (of null). */
export function maakLangsvaart({ scene, W, geluid, fx, camera, mens, spelerBoot }) {
  const C = { ...STANDAARD, ...(W.gedrag?.["boten/karperboot.glb"]?.langsvaart ?? {}) }, tel = matchMedia("(pointer: coarse)").matches;
  const S = { fase: "wacht", t: tussen(C.eerste_s), richting: 1, s: 0, v: 0, vDoel: 0, zij: 0, zijDoel: 0, zijTot: 0, vast: 0, klok: 0, zog: 0, laden: null, boot: null, pad: null, schipper: null, ritten: 0, geblokt: 0 };
  const _p = V(), _q = V(), _c = V(), _r = V(), _o = V();

  // ---------- de rivier: het midden van de Lot, van Lot Experience tot voorbij_m voorbij het huis ----------
  // Het midden is de rug van W.oever (de afstand tot de kant): een stap van 4 m vooruit, dan dwars zoeken waar de kant het verst weg is.
  function maakPad() {
    const thuis = naarSpel(C.thuis.lat, C.thuis.lon); let p = null;
    for (let r = 0; r < 300 && !p; r += 4) for (let a = 0; a < 6.28 && !p; a += 0.2) { const x = thuis.x + Math.sin(a) * r, z = thuis.z + Math.cos(a) * r; if (W.oever(x, z) > 15) p = [x, z]; }
    if (!p) return null;
    let d = [-p[0], -p[1]]; { const l = Math.hypot(...d); d = [d[0] / l, d[1] / l]; }   // eerst ruwweg naar het huis: de rivier loopt hier zuidoost
    const pts = [p];
    for (let i = 0; i < 400; i++) {
      const q = [p[0] + d[0] * 4, p[1] + d[1] * 4], n = [-d[1], d[0]]; let best = q, bs = W.oever(q[0], q[1]);
      for (let t = -10; t <= 10; t += 1) { const x = q[0] + n[0] * t, z = q[1] + n[1] * t, s = W.oever(x, z); if (s > bs) { bs = s; best = [x, z]; } }
      const nd = [best[0] - p[0], best[1] - p[1]], l = Math.hypot(...nd) || 1; d = [d[0] * 0.6 + (nd[0] / l) * 0.4, d[1] * 0.6 + (nd[1] / l) * 0.4]; const ld = Math.hypot(...d); d = [d[0] / ld, d[1] / ld];
      p = best; pts.push(p); if (Math.max(Math.abs(p[0]), Math.abs(p[1])) > 515 || bs < 10) break;
    }
    // gladstrijken en per 2 m opnieuw verdelen
    let g = pts; for (let k = 0; k < 3; k++) g = g.map((_, i) => { let x = 0, z = 0, n = 0; for (let j = Math.max(0, i - 4); j <= Math.min(g.length - 1, i + 4); j++) { x += g[j][0]; z += g[j][1]; n++; } return [x / n, z / n]; });
    const uit = [g[0]], s = [0]; let rest = 0;
    for (let i = 1; i < g.length; i++) { const a = g[i - 1], b = g[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let u = 2 - rest; u <= l; u += 2) { uit.push([a[0] + ((b[0] - a[0]) * u) / l, a[1] + ((b[1] - a[1]) * u) / l]); s.push(s.length * 2); } rest = (rest + l) % 2; }
    let sHuis = 0, dHuis = Infinity; uit.forEach(([x, z], i) => { const dd = Math.hypot(x, z); if (dd < dHuis) { dHuis = dd; sHuis = s[i]; } });
    const L = Math.min(s[s.length - 1], sHuis + C.voorbij_m);
    return { pts: uit, L, sHuis, dHuis, thuis };
  }
  /** Punt en richting op afstand s langs het pad, met zij meter opzij (links = +). */
  function op(s, zij, uit) { const P = S.pad.pts, f = klem(s / 2, 0, P.length - 1.001), i = f | 0, u = f - i, a = P[i], b = P[i + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; uit.x = a[0] + dx * u - (dz / l) * zij; uit.z = a[1] + dz * u + (dx / l) * zij; uit.dx = dx / l; uit.dz = dz / l; return uit; }

  // ---------- het model (pas bij de eerste rit) ----------
  async function laad() {
    const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import("../lib/three-addons.js"), import("../lib/meshopt_decoder.mjs")]);
    const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), naam = `boten/karperboot${tel ? ".tel" : ""}.glb`;
    const [g, cat] = await Promise.all([L.loadAsync(`assets/${naam}?v=${window.VERSIE ?? ""}`), fetch(`assets/catalogus.json?v=${window.VERSIE ?? ""}`).then((r) => r.json()).catch(() => [])]);
    const m = g.scene; m.traverse((o) => { if (!o.isMesh) return; if ([o.material].flat().some((q) => q?.name === "onzichtbaar") || o.name === "botsing") o.visible = false; else { o.castShadow = true; o.receiveShadow = true; } });
    const wl = m.getObjectByName("waterlijn"); m.position.y = -(wl?.position.y ?? 0.2);   // de waterlijn op het water
    const boot = new THREE.Group(); boot.name = "karperboot"; boot.add(m); boot.visible = false; scene.add(boot);
    const rij = (Array.isArray(cat) ? cat : []).find((r) => r.bestand === naam) ?? (Array.isArray(cat) ? cat : []).find((r) => r.bestand === "boten/karperboot.glb");
    if (rij?.botsing?.omtrek?.length >= 3) boot.userData.omtrek = rij.botsing.omtrek.map(([x, z]) => [x, z]);   // src/main.js vormVan gebruikt deze omtrek
    boot.userData.motor = m.getObjectByName("motor"); boot.userData.dek = (m.getObjectByName("dek")?.geometry.boundingBox ?? { max: { y: 0.4 } }).max.y + m.position.y;
    if (C.schipper && mens) {   // de schipper bij de buitenboordmotor (Wouter, lokaal 1-12): zijn model komt pas mee met de boot; zijn hand aan de helmstok
      try { let w; try { w = mens(C.schipper); } catch { await (await import("./mensen.js")).laadModel(C.schipper); w = mens(C.schipper); }
        const [x, z, yaw] = C.schipper_plek; boot.add(w.g); w.g.position.set(x, 0, z); w.g.rotation.y = yaw; const [hz, ht] = String(C.schipper_houding).split("@"); w.m.zet(hz, ht ? 0 : 1, ht ? +ht : null, true);   // "naam@s": stil op dat moment van de beweging w.m.mixer.update(0);
        w.g.position.y = boot.userData.dek - w.m.object.position.y - w.m.zool();   // de zolen op het dek (gemeten in deze houding), niet erdoor en niet erboven
        S.schipper = w; } catch (e) { console.warn("schipper:", e.message); } }
    m.rotation.order = boot.rotation.order = "YXZ";
    S.boot = boot; W.langsboot = boot; return boot;
  }

  function begin(richting) {
    S.pad ??= maakPad(); if (!S.pad) { S.fase = "wacht"; S.t = 1e9; return; }
    S.richting = richting; S.s = richting > 0 ? 0 : S.pad.L; S.v = 0; S.vDoel = tussen(C.snelheid_ms); S.zij = S.zijDoel = 0; S.vast = 0; S.fase = "vaart"; S.ritten++;
    const p = op(S.s, 0, {}); S.boot.position.set(p.x, 0, p.z); S.boot.rotation.y = Math.atan2(p.dx * richting, p.dz * richting); S.boot.visible = true;
  }
  function klaar() {
    S.boot.visible = false; geluid?.zet?.("buitenboord", 0); S.fase = "wacht";
    if (S.richting > 0 && Math.random() < C.terug_kans) { S.volgende = -1; S.t = tussen(C.terug_na_s); } else { S.volgende = 1; S.t = tussen(C.tussen_s); }
  }
  /** Ligt er iets op (x, z) met deze draai: een andere boot (W.botsBoot) of jouw bellyboat? Geeft de plek van wat er ligt, of null. */
  function inDeWeg(x, z, yaw) {
    const r = W.botsBoot?.(x, z, 0, null, { o: S.boot, yaw }); if (r) return { x: x - r.nx, z: z - r.nz };
    const b = spelerBoot?.(); if (b) { const c = Math.cos(yaw), s = Math.sin(yaw), lx = (b.x - x) * c - (b.z - z) * s, lz = (b.x - x) * s + (b.z - z) * c; if (Math.abs(lx) < 1.28 + 1.0 && lz > -2.9 - 1.0 && lz < 2.8 + 1.0) return { x: b.x, z: b.z }; }
    return null;
  }

  function stap(dt) {
    S.klok += dt;
    if (S.fase === "wacht") { if ((S.t -= dt) <= 0) { S.fase = "laden"; (S.laden ??= laad()).then(() => begin(S.volgende ?? 1)).catch((e) => { console.warn("karperboot:", e.message); S.fase = "wacht"; S.t = 1e9; }); } return; }
    if (S.fase !== "vaart") return;
    const b = S.boot, R = S.richting;
    // vooruitkijken: ligt er iets op zijn pad, dan inhouden en na 2 s uitwijken (nooit over de kant: alleen waar het diep genoeg en vrij is)
    const vooruit = op(S.s + R * Math.max(2.5, S.v * 1.5), S.zij, {}), yaw = Math.atan2(vooruit.dx * R, vooruit.dz * R), weg = inDeWeg(vooruit.x, vooruit.z, yaw);
    if (weg) { S.vast += dt; S.geblokt += dt; if (S.vast > 2 && S.zijDoel === S.zij) { const kant = (weg.x - vooruit.x) * -vooruit.dz + (weg.z - vooruit.z) * vooruit.dx > 0 ? -1 : 1;
        for (const z of [S.zij + kant * 8, S.zij - kant * 8, S.zij + kant * 16, S.zij - kant * 16]) { const q = op(S.s + R * 8, z, {}); if ((W.diepte(q.x, q.z) ?? 0) > 2 && W.rompVrij(b, q.x, q.z, yaw, 1) && !inDeWeg(q.x, q.z, yaw)) { S.zijDoel = z; S.zijTot = S.s + R * 30; break; } } } }
    else S.vast = 0;
    if (S.zijDoel !== 0 && (S.s - S.zijTot) * R > 0 && !weg) S.zijDoel = 0;   // voorbij: terug naar het midden
    const doelV = weg ? 0 : S.vDoel * (S.zijDoel !== S.zij ? 0.6 : 1);
    S.v += (doelV - S.v) * Math.min(1, dt * (weg ? 1.5 : 0.35));
    const nZij = S.zij + klem(S.zijDoel - S.zij, -dt * 1.2, dt * 1.2), nS = S.s + R * S.v * dt, n = op(nS, nZij, {}), nYaw = Math.atan2(n.dx * R, n.dz * R);
    // de stap zelf: alleen als hij daar vrij en in diep water ligt
    if (!inDeWeg(n.x, n.z, nYaw) && W.inWater(n.x, n.z) && (W.diepte(n.x, n.z) ?? 0) > 1.2) { S.s = nS; S.zij = nZij; b.position.x = n.x; b.position.z = n.z; let dy = nYaw - b.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); b.rotation.y += dy * Math.min(1, dt * 1.5); }
    else S.v *= 0.5;
    b.position.y = Math.sin(S.klok * 1.3) * 0.025; b.rotation.x = -0.035 * (S.v / 3) + Math.sin(S.klok * 0.9) * 0.008; b.rotation.z = Math.sin(S.klok * 1.1 + 1) * 0.012;
    if (S.schipper) { const m_ = S.schipper.m; m_.mixer.update(dt); b.updateMatrixWorld(true);
      if (C.schipper_rechtop) { m_.plek("DEF-spine001", _o); _r.copy(m_.plek("DEF-neck", _r)).sub(_o).normalize(); _q.set(0, 1, 0).applyQuaternion(b.quaternion); m_.buig("DEF-spine001", _r, _q.lerp(_r, 1 - C.schipper_rechtop).normalize()); }   // de rug wat rechter (anders kijkt hij naar het dek)
      // zijn rechterhand om het handvat van de helmstok, de elleboog naar buiten en omlaag
      m_.arm("R", b.localToWorld(_p.fromArray(C.schipper_hand)), _q.set(0.6, -0.8, 0).applyQuaternion(b.quaternion)); m_.vuist("R"); }
    // geluid: aanzwellen en wegsterven met de afstand tot de camera (de opname wordt pas gehaald als hij voor het eerst vaart en het geluid aan staat)
    if (geluid?.ctx && geluid.buf && !geluid.buf.buitenboord && !S.geluidHaal) S.geluidHaal = fetch(`assets/geluid/buitenboord.mp3?v=${window.VERSIE ?? ""}`).then((r) => r.arrayBuffer()).then((a) => geluid.ctx.decodeAudioData(a)).then((b_) => (geluid.buf.buitenboord = b_)).catch(() => {});
    camera.getWorldPosition(_c); const d = Math.hypot(b.position.x - _c.x, b.position.z - _c.z, _c.y);
    const sterk = C.geluid_sterk * Math.min(1, 18 / Math.max(d, 1)) * Math.max(0, 1 - d / C.geluid_m) ** 1.3;
    geluid?.zet?.("buitenboord", sterk, 0.88 + 0.12 * (S.v / Math.max(0.1, S.vDoel)));
    // kielzog: wat schuim achter de motor en langs de boeg (de deeltjes van src/effecten.js), alleen als je dichtbij genoeg bent om het te zien
    if (fx && d < 220 && S.v > 0.4) { S.zog += dt * (4 + 6 * (S.v / 3));
      const c = Math.cos(b.rotation.y), s = Math.sin(b.rotation.y), w = (lx, lz) => _p.set(b.position.x + lx * c + lz * s, 0.04, b.position.z - lx * s + lz * c);
      while (S.zog >= 1) { S.zog -= 1; const kant = Math.random() < 0.5 ? -1 : 1, achter = Math.random() < 0.6;
        if (achter) fx.deeltje(w(kant * Math.random() * 0.5, -3.0), { leven: 2.6, kleur: "#e8f2f2", r0: 0.25, r1: 1.5, a: 0.42, v: V(-s * 0.1 + kant * c * 0.25, 0, -c * 0.1 - kant * s * 0.25) });
        else fx.deeltje(w(kant * 1.2, 2.3), { leven: 1.6, kleur: "#e8f2f2", r0: 0.12, r1: 0.8, a: 0.35, v: V(kant * c * 0.45, 0, -kant * s * 0.45) }); } }
    if ((S.s - (R > 0 ? S.pad.L : 0)) * R >= 0) klaar();
  }

  return {
    stap,
    /** Meteen laten komen (testen): richting 1 = van Lot Experience stroomopwaarts, -1 = terug naar huis. vanaf = meters langs het pad (optioneel). */
    async nu(richting = 1, vanaf = null) { S.volgende = richting; S.fase = "laden"; await (S.laden ??= laad()); begin(richting); if (vanaf != null) { S.s = vanaf; const p = op(S.s, 0, {}); S.boot.position.set(p.x, 0, p.z); S.boot.rotation.y = Math.atan2(p.dx * richting, p.dz * richting); } return this.info(); },
    info: () => ({ fase: S.fase, s: S.s, v: S.v, zij: S.zij, richting: S.richting, t: S.t, ritten: S.ritten, geblokt: S.geblokt, L: S.pad?.L, sHuis: S.pad?.sHuis, dHuis: S.pad?.dHuis, thuis: S.pad?.thuis, start: S.pad?.pts[0] }),
    get boot() { return S.boot; }, get pad() { return S.pad; }, op: (s, zij = 0) => op(s, zij, {}),
  };
}
