// Spelen in de keuken van de duiventil (Bob 5-12: "zodat we eieren kunnen bakken, koffie zetten, koelkast openen, biertje pakken enz.").
// Alleen voor de speler; met de grote A/B-knoppen (en dus ook met de controller), door je eigen ogen en van achteren.
//  - De koelkast: "Open" → de deur zwaait open; binnenin bier (en Fristi voor Wim) in het deurvak, eieren, ham en kaas op de plank.
//    "Pak bier" → het flesje in je hand (zoals bij proosten, W.leven); "Slok" drinkt, "Proost" bij een maat; "Dicht".
//  - Eieren bakken: "Ei bakken" → een rauw ei in de pan dat sist en langzaam stolt (het model van het gebakken ei, met een shader die het eiwit
//    eerst doorzichtig maakt); gaar → "Op een bord" → het bord in je hand → "Eten" (drie happen).
//  - Koffie zetten: "Koffie zetten" → een mok onder het apparaat, pruttelen, de mok loopt vol; "Pak mok" → "Drink" (drie slokken).
//  - De afstandsbediening op het tv-kastje: "Tv aan"/"Tv uit"; het scherm licht op met een eenvoudig getekend beeld (de rivier, geen merk).
//  - Wat je in je hand hebt, zet je met "Neerzetten" op het aanrecht, de tafel of de vloer; daar pak je het weer op ("Pak op").
// Geluiden: Freesound CC0 (assets/bronnen.json: geluid/sissen, pruttelen, koelkast-open, koelkast-dicht, bier-open, afstandsbediening).
import * as THREE from "three";
import { V, afstandXZ, kortsteHoek, klem, glad } from "./wiskunde.js";

const GELUIDEN = ["sissen", "pruttelen", "koelkast-open", "koelkast-dicht", "bier-open", "afstandsbediening"];
const BAK_DUUR = 10, KOFFIE_DUUR = 11;   // seconden; de opnames duren 12 s en vloeien aan het eind weg

export function maakKeukenDoen({ W, scene, dom, geluid, speler, stil = () => {}, modus = () => "vrij", ogen = () => false }) {
  const K = W.binnen?.keuken; if (!K?.koelkast?.deur) return null;
  const D = dom.groep, DT = dom.duiventil, KK = DT.keuken, y = DT.y, WB = K.WB ?? 0.92, M = K.meubels, G = K.G;
  const XW = KK.x1, ZA = KK.z0;
  const mat = (k, o = {}) => new THREE.MeshStandardMaterial({ color: k, roughness: 0.5, ...o });
  const schaduw = (o) => { o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
  /** Een kopie van een model op maat (h: hoogte, b: grootste maat in het vlak), de onderkant op 0 en het midden in de oorsprong. */
  const opMaat = (bron, { h = null, b = null } = {}) => { const binnen = bron.clone(true), g = new THREE.Group(); g.add(binnen); binnen.updateMatrixWorld(true);
    let bb = new THREE.Box3().setFromObject(binnen); const m = bb.getSize(V()), s = h ? h / m.y : b ? b / Math.max(m.x, m.z) : 1; binnen.scale.multiplyScalar(s); binnen.updateMatrixWorld(true);
    bb = new THREE.Box3().setFromObject(binnen); const c = bb.getCenter(V()); binnen.position.sub(V(c.x, bb.min.y, c.z)); return schaduw(g); };
  const wereld = (o) => o.getWorldPosition(V());
  const lokaal = (p) => D.worldToLocal(p.clone());

  // ---------- de geluiden: pas gehaald als je in de keuken iets doet ----------
  let gehaald = false;
  const haal = () => { if (gehaald || !geluid.ctx) return; gehaald = true; for (const n of GELUIDEN) if (!geluid.buf[n]) fetch(`assets/geluid/${n}.mp3?v=${window.VERSIE ?? ""}`).then((r) => r.arrayBuffer()).then((a) => geluid.ctx.decodeAudioData(a)).then((b) => { geluid.buf[n] = b; }).catch(() => {}); };
  const speel = (n, p, gain = 0.8) => { haal(); return geluid.speelBij?.(n, p, { gain }) ?? null; };
  const stop = (s_) => { try { s_?.stop(); } catch {} };

  // ---------- de koelkast: wat erin staat ----------
  const kk = K.koelkast, kg = kk.groep; kg.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  /** De planken onder een punt (in de assen van de koelkast): de hoogtes waar een straal naar beneden iets raakt, van hoog naar laag. */
  const heeftOuder = (o, l) => { for (let q = o; q; q = q.parent) if (l.includes(q)) return true; return false; };
  const planken = (x, z, waarin, van = 1.76, tot = 0.8, zonder = null) => { const o = kg.localToWorld(V(x, van, z)), r = kg.localToWorld(V(x, van - 1, z)).sub(o).normalize(); ray.set(o, r); ray.far = van - tot;
    const h = []; for (const i of ray.intersectObject(waarin, true)) { if (zonder && heeftOuder(i.object, zonder)) continue; const ly = kg.worldToLocal(i.point.clone()).y; if (!h.some((q) => Math.abs(q - ly) < 0.03)) h.push(ly); } return h.sort((a, b) => b - a); };
  const kastDeel = kg.children[0];   // het model zonder de deuren telt mee voor de planken
  const hPlank = planken(0.02, -0.02, kastDeel, 1.74, 0.8, [kk.deur, kk.vriesdeur]);
  // de onderste plank boven de laden (± 1,08 m) en de plank daarboven; anders de maten van het model
  const plank1 = hPlank.filter((h) => h > 1.0 && h < 1.2).pop() ?? 1.085, plank2 = hPlank.filter((h) => h > plank1 + 0.15 && h < 1.6).pop() ?? 1.32;
  const inKast = new THREE.Group(); kg.add(inKast);
  const eieren = opMaat(G.eierdoos.scene, { b: 0.155 }); eieren.position.set(-0.11, plank1 + 0.003, -0.02); eieren.rotation.y = 0.1; inKast.add(eieren);
  for (const [soort, x, dy] of [["ham", 0.1, 0], ["kaas", 0.1, 0.024]]) { const v = K.verpakking(soort, 0, 0, 0, 0); inKast.add(v); v.position.set(x, plank2 + 0.003 + dy, -0.04); v.rotation.y = Math.PI / 2 + (dy ? 0.2 : -0.1); }
  { const kaas2 = K.verpakking("kaas", 0, 0, 0, 0); inKast.add(kaas2); kaas2.position.set(-0.1, plank2 + 0.003, 0.0); kaas2.rotation.y = 0.3; }
  // het bier (en Wims Fristi) staat in het onderste deurvak: met de deur mee
  kg.updateMatrixWorld(true);
  const deurVak = (() => { const h = planken(0.0, 0.25, kk.deur, 1.62, 0.85); return h.length ? h[h.length - 1] : 0.95; })();
  const flessen = [];
  for (let i = 0; i < 7; i++) { const fristi = i >= 5, f = (fristi ? W.drankModel.blik : W.drankModel.fles).clone(true); schaduw(f); f.position.set(0, 0, 0); f.rotation.set(0, 0, 0); const g = new THREE.Group(); g.add(f);   /* het voorbeeld kan al ergens staan (de picknicktafel) */
    g.position.set(-0.19 + i * 0.063, deurVak + 0.004, 0.25); kg.add(g); g.updateMatrixWorld(true); kk.deur.attach(g); flessen.push({ g, fristi }); }
  const KOELKAST = { open: 0, doel: 0 };

  // ---------- de koekenpan: het ei (rauw → gebakken) ----------
  const pan = M.pan, ei = M.ei, gaar = { value: 1 };
  ei.traverse((o) => { if (!o.isMesh) return; o.material = o.material.clone(); o.material.transparent = true;
    o.material.onBeforeCompile = (sh) => { sh.uniforms.uGaar = gaar;
      sh.fragmentShader = "uniform float uGaar;\n" + sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
        { float eiwit = 1.0 - smoothstep(0.42, 0.7, diffuseColor.r - diffuseColor.b); float rauw = eiwit * (1.0 - uGaar);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.91, 0.82), rauw * 0.75); diffuseColor.a *= mix(1.0, 0.32, rauw); }`); };   /* rauw eiwit is doorzichtig, de dooier blijft */
    o.material.customProgramCacheKey = () => "ei-gaar"; o.material.needsUpdate = true; });
  const PAN = { staat: "klaar", t: 0, geluid: null };   // klaar = er ligt een gebakken ei in (zoals Bob de keuken keurde); leeg; bakt

  // ---------- het koffiezetapparaat ----------
  const kz = M.koffie; kz.rotation.y = 0; kz.updateMatrixWorld(true);   // (de achterkant met het rooster stond naar de keuken) de voorkant naar de keuken, de mok eronder
  const kzB = new THREE.Box3().setFromObject(kz), kzMid = lokaal(kzB.getCenter(V())), kzMin = lokaal(kzB.min), kzMax = lokaal(kzB.max);
  const kzVoor = Math.max(kzMin.z, kzMax.z);   // de voorkant (de kant van de keuken, +z in het domein)
  /** Een mok met koffie erin (k = 0..1 vol). */
  const maakMok = () => { const g = opMaat(G.mok.scene, { h: 0.095 }), bb = new THREE.Box3().setFromObject(g), z = bb.getSize(V()), r = Math.min(z.x, z.z) / 2 * 0.8;
    const koffie = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, 0.004, 20), mat("#3a2214", { roughness: 0.12 })); koffie.visible = false; g.add(koffie); g.userData.koffie = koffie; g.userData.pad = "binnen/mok.glb"; return g; };
  const zetKoffie = (g, k) => { const c = g.userData.koffie; c.visible = k > 0.02; c.position.y = 0.012 + 0.07 * k; };
  const KOFFIE = { staat: "leeg", t: 0, mok: null, geluid: null };

  // ---------- de tv in de woonkamer ----------
  const tv = W.binnen.meubels?.tv, ab = M.afstandsbediening;
  const TV = { aan: false, scherm: null, licht: null, t: 0, doek: null };
  /** Het scherm zoeken: stralen van voor de tv naar de tv; wat het eerst geraakt wordt over een vlak stuk is het glas. */
  /** Het scherm zoeken, in de eigen assen van de tv (het domein staat schuin): stralen van beide platte kanten op de tv af; de kant waar ze in het
   *  bovenste stuk het vlakst raken is het glas (de achterkant heeft een bult en een voet). Daar komt een lichtgevend vlak op. */
  function maakScherm() { if (TV.scherm || !tv) return; tv.updateMatrixWorld(true);
    const inv = tv.matrixWorld.clone().invert(), lb = new THREE.Box3(); tv.traverse((o) => { if (!o.isMesh) return; o.geometry.computeBoundingBox(); lb.union(o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld))); });
    const lc = lb.getCenter(V()), lz = lb.getSize(V()), as = lz.x < lz.z ? V(1, 0, 0) : V(0, 0, 1), naarW = (l) => tv.localToWorld(l.clone());
    const taster = (n) => { const u = V(-n.z, 0, n.x), breed = Math.abs(u.x) * lz.x + Math.abs(u.z) * lz.z, diep = Math.abs(n.x) * lz.x + Math.abs(n.z) * lz.z, punten = [];
      for (let i = 0; i <= 20; i++) for (let j = 0; j <= 14; j++) { const uu = (i / 20 - 0.5) * breed * 0.98, yy = lb.min.y + (j / 14) * lz.y, oL = lc.clone().addScaledVector(u, uu).setY(yy).addScaledVector(n, diep / 2 + 0.3), o = naarW(oL);
        ray.set(o, naarW(oL.clone().sub(n)).sub(o).normalize()); ray.far = 5; const h = ray.intersectObject(tv, true)[0]; if (!h) continue; const pL = tv.worldToLocal(h.point.clone()); punten.push({ d: h.distance, u: pL.dot(u), y: pL.y, n: pL.dot(n) }); }
      const boven = punten.filter((q) => q.y > lb.min.y + lz.y * 0.4).map((q) => q.d), gem = boven.reduce((a, b) => a + b, 0) / Math.max(1, boven.length);
      return { n, u, punten, sd: boven.length > 10 ? Math.sqrt(boven.reduce((a, b) => a + (b - gem) ** 2, 0) / boven.length) : 9 }; };
    // de voorkant wijst de entree in: naar het houten bankje aan de overkant (Bob 5-12: links de tv, rechts het bankje)
    const bankje = W.binnen.meubels?.bankje, c0_ = naarW(lc), naarBank = bankje ? wereld(bankje).sub(c0_).setY(0) : null;
    const kant = naarBank ? (naarW(lc.clone().add(as)).sub(c0_).dot(naarBank) > 0 ? as.clone() : as.clone().negate()) : null;
    const { n, u, punten } = kant ? taster(kant) : [taster(as.clone()), taster(as.clone().negate())].sort((a, b) => a.sd - b.sd)[0];
    if (!punten.length) return; const voor = Math.min(...punten.map((q) => q.d)), glas = punten.filter((q) => q.d < voor + 0.02 && q.y > lb.min.y + lz.y * 0.2);
    const u0 = Math.min(...glas.map((q) => q.u)), u1 = Math.max(...glas.map((q) => q.u)), y0 = Math.min(...glas.map((q) => q.y)), y1 = Math.max(...glas.map((q) => q.y)), front = Math.max(...glas.map((q) => q.n));
    const c0 = naarW(V()), sU = naarW(u).distanceTo(c0), sY = naarW(V(0, 1, 0)).distanceTo(c0), sN = naarW(n).distanceTo(c0);
    const b = Math.max(0.1, (u1 - u0) * sU * 0.97 + 0.02), h = Math.max(0.06, (y1 - y0) * sY * 0.97 + 0.02);
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 144; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; TV.doek = { cv, t };
    const s_ = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })), nW = naarW(n).sub(c0).normalize();
    s_.position.copy(naarW(V().addScaledVector(u, (u0 + u1) / 2).setY((y0 + y1) / 2).addScaledVector(n, front + 0.004 / sN)));
    s_.lookAt(s_.position.clone().add(nW)); s_.visible = false; scene.add(s_); TV.scherm = s_; tekenTv(0);
    TV.licht = new THREE.PointLight("#9fc4ff", 0, 3.2, 1.6); TV.licht.position.copy(s_.position).addScaledVector(nW, 0.4); scene.add(TV.licht); }
  /** Het beeld op de tv: de rivier met een oever, de lucht en drijvende wolken (zelf getekend; geen merk of zender). */
  function tekenTv(t) { const { cv, t: tx } = TV.doek, x = cv.getContext("2d"), w = cv.width, h = cv.height;
    let g = x.createLinearGradient(0, 0, 0, h * 0.55); g.addColorStop(0, "#5c9bd6"); g.addColorStop(1, "#bcdcf2"); x.fillStyle = g; x.fillRect(0, 0, w, h * 0.55);
    x.fillStyle = "rgba(255,255,255,0.85)"; for (let i = 0; i < 4; i++) { const cx = ((i * 83 + t * 9) % (w + 80)) - 40, cy = 18 + (i % 2) * 16; x.beginPath(); x.ellipse(cx, cy, 26, 8, 0, 0, 6.3); x.ellipse(cx + 16, cy - 5, 16, 7, 0, 0, 6.3); x.fill(); }
    x.fillStyle = "#4f7a3a"; x.beginPath(); x.moveTo(0, h * 0.55); for (let i = 0; i <= 8; i++) x.lineTo((i / 8) * w, h * (0.44 + 0.06 * Math.sin(i * 1.7))); x.lineTo(w, h * 0.6); x.lineTo(0, h * 0.6); x.fill();
    g = x.createLinearGradient(0, h * 0.58, 0, h); g.addColorStop(0, "#5f7d6b"); g.addColorStop(1, "#2f4a40"); x.fillStyle = g; x.fillRect(0, h * 0.58, w, h * 0.42);
    x.strokeStyle = "rgba(230,240,235,0.35)"; x.lineWidth = 1.5; for (let i = 0; i < 9; i++) { const yy = h * 0.64 + i * 6, ox = (t * 14 + i * 37) % 60; x.beginPath(); for (let k = -60; k < w; k += 60) { x.moveTo(k + ox, yy); x.lineTo(k + ox + 22, yy); } x.stroke(); }
    x.fillStyle = "#2c5a22"; x.fillRect(0, h * 0.56, w, 4); tx.needsUpdate = true; }

  // ---------- wat je in je hand hebt, en wat je neerzette ----------
  let hand = null; const los = [];   // hand = { soort: "bier" | "fristi" | "mok" | "bord", obj, koffie, ei, happen }
  let eten = null, slokT = 0, vorigeEigen = undefined;
  const pakIn = (h) => { const p = speler(); hand = h; scene.add(h.obj); h.obj.visible = true; if (h.soort !== "bord") { if (vorigeEigen === undefined) vorigeEigen = p.eigen ?? null; p.eigen = h.obj; } };
  const legNeer = (plek) => { const p = speler(), h = hand; if (!h) return; hand = null; eten = null; if (p && p.eigen === h.obj) { p.eigen = vorigeEigen ?? undefined; vorigeEigen = undefined; if (p.proostT > 0) { p.proostT = 0; p.proostMaat = null; } }
    h.obj.position.copy(plek); h.obj.rotation.set(0, p ? p.g.rotation.y : 0, 0); h.obj.visible = true; h.obj.updateMatrixWorld(true); los.push(h); };
  /** Waar je iets neerzet: op het aanrecht of de tafel als je ervoor staat, anders op de vloer voor je voeten. */
  function neerPlek(pos, yaw) { const l = lokaal(pos), f = V(Math.sin(yaw), 0, Math.cos(yaw)), tafel = M.tafel ? new THREE.Box3().setFromObject(M.tafel) : null;
    const vlakken = [{ x0: (KK.wc?.x1 ?? 8.85) + 0.22, x1: XW - 0.15, z0: ZA + 0.12, z1: ZA + 0.5, y: y + WB + 0.005, wereld: false }, { x0: XW - 0.5, x1: XW - 0.12, z0: ZA + 0.7, z1: -7.05, y: y + WB + 0.005, wereld: false }];
    let best = null, bd = 0.95;
    for (const v of vlakken) { const q = V(klem(l.x, v.x0, v.x1), v.y, klem(l.z, v.z0, v.z1)), d = Math.hypot(q.x - l.x, q.z - l.z); if (d < bd) { bd = d; best = D.localToWorld(q); } }
    if (tafel) { const q = V(klem(pos.x, tafel.min.x + 0.15, tafel.max.x - 0.15), tafel.max.y + 0.002, klem(pos.z, tafel.min.z + 0.15, tafel.max.z - 0.15)); if (afstandXZ(q, pos) < Math.min(bd, 0.85)) { bd = afstandXZ(q, pos); best = q; } }
    if (best) return best; const q = pos.clone().addScaledVector(f, 0.45); q.y = W.vloer(q.x, q.z, pos.y + 0.3); return q; }

  // ---------- wat er in de buurt is ----------
  const voorKoelkast = () => kg.localToWorld(V(0, 1.0, 0.75)), voorPan = () => D.localToWorld(V(XW - 0.95, y, -7.75)), voorKoffie = () => D.localToWorld(V(kzMid.x, y, kzVoor + 0.65));
  function dichtste(pos, yaw) { const f = V(Math.sin(yaw), 0, Math.cos(yaw)), kand = [];
    const zet = (n, p, r, doel, extra = {}) => { const d = afstandXZ(p, pos); if (d > r || Math.abs(p.y - pos.y) > 1.6) return; const naar = V(doel.x - pos.x, 0, doel.z - pos.z).normalize(); kand.push({ n, d: d + 0.45 * (1 - naar.dot(f)), ...extra }); };
    const kgW = wereld(kg); zet("koelkast", voorKoelkast().setY(y + D.position.y), 1.0, kgW);
    zet("pan", voorPan().setY(y + D.position.y), 0.9, wereld(pan)); zet("koffie", voorKoffie().setY(y + D.position.y), 0.85, wereld(kz));
    if (ab) { const a = wereld(ab); maakScherm(); const sc = TV.scherm, voorTv = !sc || V(0, 0, 1).applyQuaternion(sc.quaternion).dot(pos.clone().sub(sc.position).setY(0)) > 0.15;   /* alleen vanuit de kamer, niet door de muur */
      if (voorTv) zet("tv", a.clone().setY(a.y - 0.6), 1.5, a); }
    if (!hand) for (const h of los) { const p = h.obj.position; if (afstandXZ(p, pos) < 1.15 && Math.abs(p.y - pos.y) < 1.6) kand.push({ n: "los", d: afstandXZ(p, pos) + 0.7, h }); }   /* wat je neerzette telt pas na de apparaten */
    return kand.sort((a, b) => a.d - b.d)[0] ?? null; }

  // ---------- de handelingen ----------
  const doe = {
    open() { KOELKAST.doel = 1; speel("koelkast-open", wereld(kg)); },
    dicht() { KOELKAST.doel = 0; KOELKAST.dichtGeluid = true; },
    pakDrank(fristi) { const f = flessen.find((q) => q.fristi === fristi && q.g.visible); if (!f) return; f.g.visible = false;
      const o = (fristi ? W.drankModel.blik : W.drankModel.fles).clone(true); schaduw(o); pakIn({ soort: fristi ? "fristi" : "bier", obj: o }); speel("bier-open", wereld(kg), 0.7); },
    slok() { const p = speler(); if (!hand || !p) return; p.eigen = hand.obj; p.proostT = 3.1; p.proostMaat = null; p.geenTik = true; W.leven.slok(p); stil(3.1); if (hand.soort === "mok") slokT = 1.4; },
    bakEi() { PAN.staat = "bakt"; PAN.t = 0; gaar.value = 0; ei.visible = true; PAN.geluid = speel("sissen", wereld(pan), 0.9); },
    opBord() { const b = opMaat(G.bord.scene, { b: 0.26 }), e = opMaat(G["gebakken-ei"].scene, { b: 0.14 }); e.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.onBeforeCompile = () => {}; o.material.customProgramCacheKey = () => "ei-bord"; o.material.transparent = false; } }); e.position.y = 0.012; e.rotation.y = 0.4; b.add(e); ei.visible = false; PAN.staat = "leeg"; pakIn({ soort: "bord", obj: b, ei: e, happen: 0 }); },
    eet() { if (!hand?.ei || hand.happen >= 3) return; eten = { t: 0 }; stil(3.4); },
    zetKoffie() { const m = maakMok(); m.position.set(kzMid.x, y + WB + 0.002, kzVoor - 0.045); m.rotation.y = Math.PI / 2; D.add(m); zetKoffie(m, 0); KOFFIE.mok = m; KOFFIE.staat = "loopt"; KOFFIE.t = 0; KOFFIE.geluid = speel("pruttelen", wereld(kz), 0.9); },
    pakMok() { const m = KOFFIE.mok; if (!m) return; const w_ = wereld(m); D.remove(m); m.position.copy(w_); KOFFIE.mok = null; KOFFIE.staat = "leeg"; pakIn({ soort: "mok", obj: m, koffie: 1 }); },
    tv() { maakScherm(); TV.aan = !TV.aan; if (TV.scherm) TV.scherm.visible = TV.aan; if (TV.licht) TV.licht.intensity = TV.aan ? 0.9 : 0; if (ab) speel("afstandsbediening", wereld(ab), 0.9); },
    neerzetten() { const p = speler(); if (!hand || !p) return; legNeer(neerPlek(p.g.position, p.g.rotation.y)); },
    pakOp(h) { const i = los.indexOf(h); if (i < 0 || hand) return; los.splice(i, 1); pakIn(h); },
  };
  const handA = () => { if (!hand) return null; if (hand.soort === "bord") return hand.happen < 3 ? { tekst: "Eten", doe: doe.eet } : null; return { tekst: hand.soort === "mok" ? "Drink" : "Slok", doe: doe.slok }; };

  // (hotfix 13-12) het tv-scherm en zijn lamp meteen maken, niet pas als je in de buurt komt: een lamp erbij laat three.js ALLE shaders opnieuw maken
  // (het aantal lampen zit in elke shader). Dat gebeurde bij Start, als je in de tuin bij de duiventil begint: seconden lang niets.
  try { maakScherm(); } catch (e) { console.warn("tv-scherm:", e.message); }
  return {
    /** De knoppen in de keuken (en bij de afstandsbediening): { A, B, doel } of null. maat/proost: een maat naast je (proosten met je biertje). */
    acties(pos, yaw, { maat = null, proost = null } = {}) {
      const p = speler(); if (modus() !== "vrij" || eten || (p?.proostT > 0 && hand)) return hand ? { A: null, B: null, bezig: true } : null;
      const d = dichtste(pos, yaw), HA = handA(), HB = hand ? (maat && proost && hand.soort !== "bord" && hand.soort !== "mok" ? { tekst: "Proost", doe: proost } : { tekst: "Neerzetten", doe: doe.neerzetten }) : null;
      if (!d) return hand ? { A: HA, B: HB, doel: null } : null;
      const wimDrinkt = p?.m?.naam === "wim";
      if (d.n === "koelkast") { if (KOELKAST.doel < 0.5) return { A: { tekst: "Open", doe: doe.open }, B: HA ?? HB, doel: kg };
        const rest = flessen.some((q) => q.fristi === wimDrinkt && q.g.visible);
        return { A: !hand && rest ? { tekst: wimDrinkt ? "Pak Fristi" : "Pak bier", doe: () => doe.pakDrank(wimDrinkt) } : HA, B: { tekst: "Dicht", doe: doe.dicht }, doel: kg }; }
      if (d.n === "pan") { if (!hand && PAN.staat === "klaar") return { A: { tekst: "Op een bord", doe: doe.opBord }, B: null, doel: pan };
        if (!hand && PAN.staat === "leeg") return { A: { tekst: "Ei bakken", doe: doe.bakEi }, B: null, doel: pan }; }
      if (d.n === "koffie") { if (!hand && KOFFIE.staat === "leeg") return { A: { tekst: "Koffie zetten", doe: doe.zetKoffie }, B: null, doel: kz };
        if (!hand && KOFFIE.staat === "klaar") return { A: { tekst: "Pak mok", doe: doe.pakMok }, B: null, doel: kz }; }
      if (d.n === "tv") return { A: { tekst: TV.aan ? "Tv uit" : "Tv aan", doe: doe.tv }, B: HA ?? HB, doel: ab };
      if (d.n === "los") return { A: { tekst: "Pak op", doe: () => doe.pakOp(d.h) }, B: null, doel: d.h.obj };
      return hand ? { A: HA, B: HB, doel: null } : null; },
    /** Na de proost/slok van de speler (stapVrij): het ding in je hand, en eten. */
    stapSpeler(dt) { const p = speler(); if (!hand || !p?.m || modus() !== "vrij") return; if (p.proostT > 0 && p.eigen === hand.obj) return;   // W.leven doet de slok
      W.leven.los(p);   // de slok is klaar: niet meer opruimen (W.leven.ruimOp), wij houden hem vast
      const m = p.m, yaw = p.g.rotation.y, f = V(Math.sin(yaw), 0, Math.cos(yaw)), r = V(-Math.cos(yaw), 0, Math.sin(yaw)), heup = m.plek("DEF-hips");
      if (hand.soort === "bord") { let hoog = 0;
        if (eten) { eten.t += dt; const fase = (eten.t % 1.1) / 1.1; hoog = Math.sin(Math.PI * klem(fase * 1.3)) ;   // drie happen: het bord naar de mond en terug
          const n = Math.floor(eten.t / 1.1); if (fase > 0.45 && hand.gehapt !== n && n < 3) { hand.gehapt = n; hand.happen++; const s_ = Math.max(0.001, 1 - hand.happen / 3); hand.ei.scale.setScalar(s_); hand.ei.visible = hand.happen < 3; }
          if (eten.t >= 3.3 || hand.happen >= 3) eten = null; }
        const mond = m.lippen?.() ?? m.plek("DEF-head"), rust = heup.clone().addScaledVector(f, ogen() ? 0.42 : 0.36).addScaledVector(r, 0.08).add(V(0, ogen() ? 0.4 : 0.3, 0)), naar = mond.clone().addScaledVector(f, 0.16).add(V(0, -0.12, 0));
        m.arm("R", rust.lerp(naar, glad(hoog)), V(0, -1, 0).addScaledVector(r, 0.6)); const hp = m.plek("DEF-handR");
        hand.obj.position.copy(hp).add(V(0, 0.03, 0)).addScaledVector(f, 0.06).addScaledVector(r, 0.04); hand.obj.rotation.set(0, yaw, 0); hand.obj.updateMatrixWorld(true); return; }
      const rust = ogen() ? heup.addScaledVector(f, 0.42).addScaledVector(r, 0.16).add(V(0, 0.4, 0)) : heup.addScaledVector(f, 0.3).addScaledVector(r, 0.2).add(V(0, 0.02, 0));   /* door je ogen hoger en verder voor je: dan zie je wat je vasthoudt */
      m.arm("R", rust, V(0, -1, 0).addScaledVector(r, 0.6));
      W.leven.inHand(m, hand.obj, { yaw, pols: true }); },
    /** Elke beeld (ook buiten de vrije stand): de deur, de pan, de koffie, de tv. */
    stap(dt) {
      const p = speler();
      if (hand && modus() !== "vrij" && p) legNeer(p.g.position.clone().setY(W.vloer(p.g.position.x, p.g.position.z, p.g.position.y + 0.3)));   // ga je iets anders doen, dan zet je het neer
      // de koelkastdeur zwaait open en dicht
      const k0 = KOELKAST.open; KOELKAST.open += Math.sign(KOELKAST.doel - KOELKAST.open) * Math.min(Math.abs(KOELKAST.doel - KOELKAST.open), dt / 0.7);
      if (k0 !== KOELKAST.open) { kk.deur.rotation.y = -1.75 * glad(KOELKAST.open); inKast.visible = KOELKAST.open > 0.01; if (KOELKAST.dichtGeluid && KOELKAST.open < 0.25) { KOELKAST.dichtGeluid = false; speel("koelkast-dicht", wereld(kg)); } }
      inKast.visible = KOELKAST.open > 0.01;
      // het ei bakt
      if (PAN.staat === "bakt") { PAN.t += dt; gaar.value = glad(klem((PAN.t - 1) / (BAK_DUUR - 1))); if (PAN.t >= BAK_DUUR) { PAN.staat = "klaar"; gaar.value = 1; } }
      // de koffie loopt
      if (KOFFIE.staat === "loopt") { KOFFIE.t += dt; zetKoffie(KOFFIE.mok, klem((KOFFIE.t - 2) / (KOFFIE_DUUR - 3))); if (KOFFIE.t >= KOFFIE_DUUR) KOFFIE.staat = "klaar"; }
      // een slok koffie: de mok raakt leger
      if (slokT > 0 && (slokT -= dt) <= 0 && hand?.soort === "mok") { hand.koffie = Math.max(0, hand.koffie - 0.34); zetKoffie(hand.obj, hand.koffie); }
      // de tv
      if (TV.aan && TV.doek) { TV.t += dt; if ((TV.tel = (TV.tel ?? 0) + dt) > 0.2) { TV.tel = 0; tekenTv(TV.t); } if (TV.licht) TV.licht.intensity = 0.8 + 0.12 * Math.sin(TV.t * 3.1) * Math.sin(TV.t * 1.3); }
    },
    /** Is dit wat de speler uit de keuken in zijn hand heeft? (src/main.js: dan niet wegstoppen na een slok of proost) */
    houdt: (o) => !!hand && hand.obj === o,
    /** Voor de test (tools/keukendoen.cjs). */
    staat: () => ({ koelkast: +KOELKAST.open.toFixed(2), deurHoek: +kk.deur.rotation.y.toFixed(2), flessen: flessen.filter((q) => q.g.visible && !q.fristi).length, fristi: flessen.filter((q) => q.g.visible && q.fristi).length,
      inKast: inKast.visible, plank1: +plank1.toFixed(3), plank2: +plank2.toFixed(3), deurVak: +deurVak.toFixed(3), pan: PAN.staat, gaar: +gaar.value.toFixed(2), koffie: KOFFIE.staat,
      mokVol: KOFFIE.mok ? +KOFFIE.mok.userData.koffie.position.y.toFixed(3) : null, tv: TV.aan, scherm: !!TV.scherm?.visible, hand: hand ? { soort: hand.soort, koffie: hand.koffie ?? null, happen: hand.happen ?? null, zichtbaar: hand.obj.visible } : null, los: los.map((h) => h.soort), eten: !!eten }),
    __dichtste: (pos, yaw) => dichtste(pos, yaw),
    __maakScherm: () => { maakScherm(); return TV.scherm; },
    __hand: () => hand?.obj ?? null, __los: () => los, __scherm: () => TV.scherm,
    __plekken: () => ({ koelkast: voorKoelkast(), pan: voorPan(), koffie: voorKoffie(), tv: ab ? wereld(ab) : null, kg: wereld(kg), panW: wereld(pan), kz: wereld(kz), tvW: tv ? wereld(tv) : null }),
  };
}
