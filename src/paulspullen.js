// Pauls spullen van 5 en 6 december (PR #130) in het spel (Bob 17-12: "haal binnen en maak af"). Alles op ware grootte (Paul bouwde ze zo),
// hard of los zoals de catalogus zegt (assets/bronnen.json "botsing"): wat "los" is, ligt in de natuurkunde (src/fysica.js voegToe) en kun je
// oppakken, neerzetten en gooien; het kledingrek is hard (W.hardUitCatalogus); de broek aan de hanger doet niet mee.
// - Buiten, op de lange picknicktafel bij de middelste steiger (de buitentafel van Chez Jan): een slof Marlboro, een pakje en de gele asbak.
//   Uit zo'n pakje bietsen Jan en Nicole hun sigaretten bij Paul en Dave (src/rookwijn.js: hetzelfde pakje, het dekseltje gaat open).
// - Een tennisbal op het gras: een echte bol, hij rolt. Rolt hij, dan rent de dichtstbijzijnde teckel erachteraan en duwt hem met zijn neus verder.
// - Het tuingereedschap (riek, schop, schep, hark, schoffel) staat schuin tegen de muur van het schuurtje van de ezel, de kop op de grond.
// - In de keuken van de duiventil: het eierdoosje van Paul en een lege jampot op het blad van de buffetkast, de volle jampot "Jean et Nicole" op tafel.
// - In de slaapkamer erachter: het rijdende kledingrek met de spijkerbroeken tegen de muur van de keuken (uit de loop), en een losse broek
//   aan zijn hanger over de deur van de kledingkast.
// - In gîte A: de grijze telefoon (Socotel S63) op de kast naast de tv, en drie lege bloempotjes op elkaar op de onderste plank van de open kast.
// Geen tekst in beeld. Wat er staat en waar: node tools/paulspullen.cjs (BEELD=1 voor de beelden).
import * as THREE from "three";
import { V, tussen, afstandXZ } from "./wiskunde.js";

/** scene, dom, W (met W.fys, W.tafel, W.binnen, W.teckels), laad(pad) -> gltf. Geeft { spullen: { naam: object }, bal, stap(dt) }. */
export async function maakPaulsSpullen({ scene, dom, W, laad }) {
  const D = dom.groep, Y = dom.yaw, fys = W.fys, uit = {};
  const namen = ["spullen/marlboro-pakje", "spullen/marlboro-slof", "spullen/asbak", "spullen/tennisbal", "spullen/riek", "spullen/schop", "spullen/schep", "spullen/hark", "spullen/schoffel",
    "eten/eierdoos", "eten/jampot-leeg", "eten/jampot-vol", "kleding/kledingrek", "kleding/spijkerbroek", "binnen/telefoon", "spullen/bloempot"];
  const M = Object.fromEntries(await Promise.all(namen.map(async (n) => [n.split("/")[1], await laad(`${n}.glb`)])));
  const BOTS = await fetch(`assets/catalogus.json?v=${window.VERSIE ?? ""}`).then((r) => r.json()).then((l) => Object.fromEntries(l.map((r) => [r.bestand, r.botsing]))).catch(() => ({}));
  const kopie = (n) => { const s = M[n].scene.clone(true); s.userData = { ...M[n].scene.userData }; s.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if ([o.material].flat().some((m) => m?.name === "onzichtbaar") || /^botsing$/.test(o.name)) o.visible = false; } }); return s; };
  const qDom = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Y);
  /** Zet model o met zijn onderkant op (x, y, z) in de assen van het domein, met draai yaw (0 = zoals het domein) en eventueel gekanteld (q, eigen assen). */
  function zet(o, x, y, z, yaw = 0, q = null) { o.quaternion.setFromAxisAngle(V(0, 1, 0), yaw); if (q) o.quaternion.multiply(q); o.position.set(0, 0, 0); D.add(o); o.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(o), c = bb.getCenter(V()), lo = D.worldToLocal(V(c.x, bb.min.y, c.z)), oo = D.worldToLocal(o.getWorldPosition(V()));
    o.position.set(x - (lo.x - oo.x), y - (lo.y - oo.y), z - (lo.z - oo.z)); o.updateMatrixWorld(true); return o; }
  /** Los maken zoals de catalogus zegt (natuurkunde); anders blijft het staan waar het staat. */
  function maakLos(o, pad, soort) { const b = BOTS[pad] ?? {}; if (!fys?.voegToe || b.soort !== "los") return o; const d = fys.voegToe(o, { soort, massa: b.massa ?? 0.5, drijft: !!b.drijft, bol: b.vorm === "bol" ? b.straal ?? null : null }); o.userData.ding = d; return o; }
  /** Een vaste plank onder wat op een tafel of aanrecht staat: rechthoek x0..x1, z0..z1 in de assen van het domein, de bovenkant op y (lokaal). */
  const steun = (x0, z0, x1, z1, y) => fys?.steun?.(D.localToWorld(V((x0 + x1) / 2, y, (z0 + z1) / 2)), Y, (x1 - x0) / 2, (z1 - z0) / 2);
  const plat = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2);   // het pakje op zijn rug (de slof ligt in het model al plat)

  // ---------- 1. de buitentafel: de lange picknicktafel (W.tafel, src/main.js) ----------
  if (W.tafel) { const T = W.tafel; T.updateMatrixWorld(true);
    // de lange as en het blad van de tafel: meten zonder draaiing, dan een straal naar beneden voor de hoogte van het blad
    const q0 = T.quaternion.clone(); T.quaternion.identity(); T.updateMatrixWorld(true); const tb = new THREE.Box3().setFromObject(T), ts = tb.getSize(V()), tc = tb.getCenter(V()).sub(T.position); T.quaternion.copy(q0); T.updateMatrixWorld(true);
    const lang = ts.x > ts.z ? V(1, 0, 0) : V(0, 0, 1), dwars = ts.x > ts.z ? V(0, 0, 1) : V(1, 0, 0);
    // de bovenkant van het blad onder (a, b): vijf stralen (het midden en 4 cm eromheen) die allemaal een plank raken, anders een stukje verder (tussen de planken zit een kier)
    const straal = (a, b) => { const p = tc.clone().addScaledVector(lang, a).addScaledVector(dwars, b).applyQuaternion(T.quaternion).add(T.position), r = new THREE.Raycaster(V(p.x, tb.max.y + 1, p.z), V(0, -1, 0), 0, 3); return r.intersectObject(T, true)[0]?.point ?? null; };
    const opTafel = (a, b) => { for (const db of [0, 0.04, -0.04, 0.08, -0.08, 0.12, -0.12]) for (const da of [0, 0.03, -0.03, 0.06, -0.06, 0.09, -0.09]) { const h = [[0, 0], [0.04, 0], [-0.04, 0], [0, 0.03], [0, -0.03]].map(([x, z]) => straal(a + da + x, b + db + z));
        if (h.every(Boolean) && Math.max(...h.map((q) => q.y)) - Math.min(...h.map((q) => q.y)) < 0.003) { const q = h[0].clone(); q.y = Math.max(...h.map((v) => v.y)); return D.worldToLocal(q); } } return null; };
    const tyaw = new THREE.Euler().setFromQuaternion(T.quaternion, "YXZ").y - Y, lyaw = tyaw + (ts.x > ts.z ? 0 : Math.PI / 2);   // draai van de lange as, in de assen van het domein
    const plek = [[0.25, 0.0, "asbak", "spullen/asbak", null], [0.42, 0.08, "pakje", "spullen/marlboro-pakje", plat], [-0.35, -0.05, "slof", "spullen/marlboro-slof", null]];
    for (const [a, b, naam, pad, q] of plek) { const p = opTafel(a, b); if (!p) continue; const o = zet(kopie(pad.split("/")[1]), p.x, p.y + 0.001, p.z, lyaw + (naam === "asbak" ? 0.4 : naam === "pakje" ? 0.35 : -0.1), q); uit[`tafel-${naam}`] = o;
      fys?.steun?.(D.localToWorld(p.clone()), lyaw + Y, 0.25, 0.14); }   // onder elk een stukje vast blad op precies de hoogte van zijn planken
    for (const [k, pad] of [["tafel-asbak", "spullen/asbak.glb"], ["tafel-pakje", "spullen/marlboro-pakje.glb"], ["tafel-slof", "spullen/marlboro-slof.glb"]]) if (uit[k]) maakLos(uit[k], pad, k); }

  // ---------- 2. de tennisbal op het gras tussen de buitentafel en het huis, waar de teckels rondscharrelen ----------
  { const x = -5.2, z = 14.6, w = D.localToWorld(V(x, 0, z)), o = kopie("tennisbal"); zet(o, x, W.vloer(w.x, w.z) - D.position.y + 0.002, z, 0); uit.tennisbal = maakLos(o, "spullen/tennisbal.glb", "tennisbal"); }

  // ---------- 3. het tuingereedschap tegen het schuurtje van de ezel (src/weide.js), de kop op de grond, de steel tegen de muur ----------
  { let schuur = null; scene.traverse((o) => { if (!schuur && o.userData?.pad === "weide/schuurtje.glb") schuur = o; });
    if (schuur) { schuur.updateMatrixWorld(true); const bb = new THREE.Box3(), _v = V(); schuur.traverse((o) => { if (!o.isMesh) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i += Math.max(1, P.count >> 10)) bb.expandByPoint(D.worldToLocal(_v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld))); });
      // de muur aan de kant van de kippenren (+z in het domein): daar zie je ze als je van het huis komt. De muur zelf, niet de dakrand: alleen de punten
      // tussen 0,4 en 1,6 m boven de grond. Vijf stuks naast elkaar, 38 cm uit elkaar.
      const gy0 = bb.min.y; let muurZ = -Infinity; schuur.traverse((o) => { if (!o.isMesh) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const l = D.worldToLocal(_v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld)); if (l.y > gy0 + 0.4 && l.y < gy0 + 1.6) muurZ = Math.max(muurZ, l.z); } });
      if (!isFinite(muurZ)) muurZ = bb.max.z; const mx = (bb.min.x + bb.max.x) / 2;
      ["riek", "schop", "schep", "hark", "schoffel"].forEach((n, i) => {
        const a = 0.2 + (i % 2) * 0.05, kopOm = n === "hark";   // 11-14 graden uit het lood; de hark met de tanden omhoog (zo zet je hem neer), de rest met de kop op de grond
        const o = kopie(n), q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), kopOm ? Math.PI / 2 - a : -Math.PI / 2 - a);   // eigen +x (de kop) omlaag of omhoog; met yaw 90 graden leunt de steel naar -z, de muur
        const x = mx + (i - 2) * 0.38; zet(o, x, 0, muurZ + 0.5, Math.PI / 2, q);
        let zMin = Infinity, yMin = Infinity; o.traverse((c) => { if (!c.isMesh) return; const P = c.geometry.attributes.position; for (let j = 0; j < P.count; j++) { const l = D.worldToLocal(_v.fromBufferAttribute(P, j).applyMatrix4(c.matrixWorld)); zMin = Math.min(zMin, l.z); yMin = Math.min(yMin, l.y); } });
        const voet = D.localToWorld(V(x, 0, muurZ + 0.3)), vy = W.vloer(voet.x, voet.z) - D.position.y;
        o.position.y += vy - yMin + 0.004; o.position.z += muurZ + 0.015 - zMin; o.updateMatrixWorld(true);
        uit[n] = maakLos(o, `spullen/${n}.glb`, n); }); } }

  // ---------- 4. de keuken van de duiventil (src/keuken.js) ----------
  const DT = dom.duiventil, K = DT.keuken, y = DT.y, WB = 0.92, kk = W.binnen?.keuken;
  if (K && kk) {
    // het eierdoosje en de lege jampot op het blad van de witte buffetkast (voor de mokken): niet bij het fornuis, daar is de knop voor het bakken
    const bu = kk.meubels?.buffet; if (bu) { bu.updateMatrixWorld(true);
      // het blad onder (x, z): een straal van boven op het model (het hoogste punt van vijf, 4 cm uit elkaar)
      const blad = (x, z) => { let y_ = -Infinity; for (const [a, b] of [[0, 0], [0.04, 0], [-0.04, 0], [0, 0.04], [0, -0.04]]) { const w = D.localToWorld(V(x + a, y + 1.12, z + b)), h = new THREE.Raycaster(w, V(0, -1, 0), 0, 1.1).intersectObject(bu, true)[0]; if (h) y_ = Math.max(y_, h.point.y - D.position.y); } return isFinite(y_) ? y_ : null; };
      for (const [k, pad, x, zz, r] of [["eierdoos", "eten/eierdoos", 7.6, K.z1 - 0.37, Math.PI / 2 + 0.1], ["jampot-leeg", "eten/jampot-leeg", 8.45, K.z1 - 0.38, 0.4]]) { const top = blad(x, zz); if (top == null) continue;
        steun(x - 0.12, zz - 0.12, x + 0.12, zz + 0.12, top); uit[k] = maakLos(zet(kopie(pad.split("/")[1]), x, top + 0.001, zz, r), `${pad}.glb`, k); } }
    const t = kk.meubels?.tafel; if (t) { const tb = new THREE.Box3().setFromObject(t), top = tb.max.y - D.position.y, c = D.worldToLocal(tb.getCenter(V()));
      steun(c.x - 0.93, c.z - 0.46, c.x + 0.93, c.z + 0.46, top);
      uit["jampot-vol"] = maakLos(zet(kopie("jampot-vol"), 9.55, top, -3.9, Math.PI - 0.3), "eten/jampot-vol.glb", "jampot-vol"); }   // tussen de borden, het etiket naar de stoelen aan de keukenkant
    // ---------- 5. de slaapkamer: het kledingrek tegen de oostmuur (de muur van de keuken), tussen de lamp en de doorgang; de broek aan de kast ----------
    const S = K.slaap; uit.kledingrek = zet(kopie("kledingrek"), S.x0 + 0.33, y, -7.05, Math.PI / 2);
    const kast = kk.meubels?.kast; if (kast) { const kb = new THREE.Box3().setFromObject(kast), b0 = D.worldToLocal(kb.min.clone()), b1 = D.worldToLocal(kb.max.clone()), kz = Math.min(b0.z, b1.z), top = Math.max(b0.y, b1.y);
      const br = kopie("spijkerbroek"), haak = br.getObjectByName("haak"), hl = haak ? haak.position.clone() : V(0, 1.227, 0);
      zet(br, S.x0 + 1.25, 0, kz - 0.03, 0); br.position.y = top - hl.y - 0.02; br.updateMatrixWorld(true); uit.broek = br; } }   // de haak over de bovenkant van de deur, de broek hangt ervoor

  // ---------- 6. gîte A (src/binnen.js): de telefoon op de kast naast de tv, de bloempotjes op de onderste plank van de open kast ----------
  const GA = dom.giteA; if (GA) { const yv = GA.yv;
    steun(32.24, -0.3, 32.66, 1.5, yv + 0.525);
    uit.telefoon = maakLos(zet(kopie("telefoon"), 32.45, yv + 0.526, 1.33, -Math.PI / 2 + 0.25), "binnen/telefoon.glb", "telefoon");
    steun(22.02, 0.4, 22.38, 1.4, yv + 0.035);   // de onderste plank van de open kast
    const pot = M.bloempot.scene, st = pot.getObjectByName("stapel"), stap = st ? st.position.y : 0.0158;
    const stapel = new THREE.Group(); for (let i = 0; i < 3; i++) { const p = kopie("bloempot"); p.position.y = i * stap; p.rotation.y = i * 1.3; stapel.add(p); }
    stapel.userData.pad = "spullen/bloempot.glb"; uit.bloempotjes = maakLos(zet(stapel, 22.2, yv + 0.035, 1.15, 0), "spullen/bloempot.glb", "bloempotjes"); }

  // ---------- de teckels en de tennisbal: rolt hij, dan gaat de dichtstbijzijnde erachteraan en duwt hem met zijn neus ----------
  const bal = uit.tennisbal?.userData.ding ?? null; let achter = null, rustT = 0;
  return { spullen: uit, bal,
    stap(dt) { if (!bal || !W.teckels?.lijst?.length) return; const b = bal.body, p = b.position, v = Math.hypot(b.velocity.x, b.velocity.z);
      if (fys.vast === bal) { achter = null; return; }
      if (!achter && v > 1.2 && rustT <= 0) { let best = null, bd = 14; for (const t of W.teckels.lijst) { const d = afstandXZ(t.groep.position, p); if (d < bd && !t.jacht) { bd = d; best = t; } } if (best) achter = { t: best, tijd: 0 }; }
      if (rustT > 0) rustT -= dt; if (!achter) return; const t = achter.t, tp = t.groep.position; achter.tijd += dt;
      t.doel = { x: p.x, z: p.z }; t.rent = 1; t.wacht = 0;
      if (afstandXZ(tp, p) < 0.32 && v < 2.5) { const r = V(p.x - tp.x, 0, p.z - tp.z).normalize(), k = tussen(1.2, 2.4); b.wakeUp(); b.velocity.set(r.x * k, 0.6, r.z * k); }   // een duw met de neus: hij rolt weer verder
      if (achter.tijd > tussen(8, 14) || W.inWater(p.x, p.z)) { achter = null; rustT = 6; t.doel = { x: tp.x + tussen(-2, 2), z: tp.z + tussen(-2, 2) }; t.rent = 0; } } };
}
