// node tools/keuken.cjs — (Bob 6-12, stap 2 van de duiventil) de keuken, de keukentafel en de slaapkamer erachter (src/keuken.js, DT.keuken in src/domein.js).
// Loopt zoals de speler (W.stapNaar en W.inHuis): van het gangetje door de doorgang de keuken in, langs de eettafel naar de deur van de slaapkamer, de
// slaapkamer in, de badkamer in; niet door muren, het aanrecht, de koelkast, de tafel, het bed, de kast, de douche, de wc of het raam. Kijkt of alle spullen
// op hun plek staan (op de vloer, op het werkblad of op tafel) en of de koelkastdeur aan een eigen scharnier hangt en open kan.
// Beelden (BEELD=1, of BEELD=gang-keuken,keuken-raam,...) in <tmp>/lot/keuken, iPhone liggend (844 × 390).
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const UIT = uitmap("keuken");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  p.on("console", (m) => { if (m.type() === "error" && !/favicon|404/.test(m.text())) console.log("console", m.text()); });
  await p.goto("http://spel.test/?snel&kamer=test-keuken", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; });
  // lopen langs punten in de assen van het domein ([x, z]), op de vloer van de duiventil
  const loop = (pts) => p.evaluate((pts) => { const s = window.__spel, W = s.W, d = W.domein, DT = d.duiventil, q = s.loop.pos; s.spel.geenBeeld = true;
    const a = d.wereld(pts[0][0], DT.y + 0.3, pts[0][1]); q.set(a.x, W.vloer(a.x, a.z, a.y), a.z);
    for (let i = 1; i < pts.length; i++) { const e = d.wereld(pts[i][0], 0, pts[i][1]); for (let j = 0; j < 400 && Math.hypot(e.x - q.x, e.z - q.z) > 0.05; j++) { const l = Math.hypot(e.x - q.x, e.z - q.z), st = Math.min(0.06, l), nx = q.x + ((e.x - q.x) / l) * st, nz = q.z + ((e.z - q.z) / l) * st; if (W.inHuis(nx, nz) || !W.stapNaar(q, nx, nz)) break; } }
    const l = d.lokaal(q.clone()); return { x: +l.x.toFixed(2), z: +l.z.toFixed(2), y: +l.y.toFixed(2), vloer: +DT.y.toFixed(2) }; }, pts);
  const bij = (r, x, z, w = 0.15) => Math.abs(r.x - x) < w && Math.abs(r.z - z) < w, opVloer = (r) => Math.abs(r.y - r.vloer) < 0.05;
  const info = await p.evaluate(() => { const s = window.__spel, d = s.W.domein, DT = d.duiventil, K = DT.keuken, B = s.W.binnen.keuken, V3 = s.THREE.Vector3;
    const doos = (o) => { const bb = new s.THREE.Box3().setFromObject(o), c = d.lokaal(bb.getCenter(new V3())); return { x: +c.x.toFixed(2), z: +c.z.toFixed(2), onder: +(bb.min.y - d.groep.position.y).toFixed(3), boven: +(bb.max.y - d.groep.position.y).toFixed(3) }; };
    const m = {}; for (const [k, o] of Object.entries(B.meubels)) if (Array.isArray(o)) o.forEach((x, i) => (m[`${k}${i}`] = doos(x))); else m[k] = doos(o);
    const kk = B.koelkast; m.koelkast = doos(kk.groep);
    // de koelkastdeur open: draait om zijn scharnier, de deur komt los van de kast en de kast blijft staan
    const voor = doos(kk.deur), scharnier = d.lokaal(kk.deur.getWorldPosition(new V3())); kk.deur.rotation.y = -1.6; kk.groep.updateMatrixWorld(true); const open = doos(kk.deur), sch2 = d.lokaal(kk.deur.getWorldPosition(new V3())); kk.deur.rotation.y = 0; kk.groep.updateMatrixWorld(true);
    const kamers = DT.kamers.map((k) => k.n), binnenKeuken = d.binnen(d.wereld(9, DT.y + 1.5, -6)), binnenSlaap = d.binnen(d.wereld(13, DT.y + 1.5, -6));
    const cam = d.klemBinnen(d.wereld(9, DT.y + 1.8, -1.0), d.wereld(9, DT.y + 1, -6)), camL = cam ? d.lokaal(cam) : null;
    return { K, y: DT.y, H: DT.H, m, deur: { naam: kk.deur?.name, vries: kk.vriesdeur?.name, voor, open, scharnierStil: +scharnier.distanceTo(sch2).toFixed(3) }, kamers, binnenKeuken, binnenSlaap, cam: camL && { x: +camL.x.toFixed(2), z: +camL.z.toFixed(2) } }; });
  console.log("info", JSON.stringify(info));
  // geen kapotte modellen (NaN in de hoekpunten) in de keuken en de slaapkamer
  const nan = await p.evaluate(() => { const s = window.__spel, d = s.W.domein, K = d.duiventil.keuken, uit = []; d.groep.traverse((o) => { if (!o.isMesh) return; const pos = o.geometry.attributes.position; if (!pos) return;
    for (let i = 0; i < pos.array.length; i++) if (!Number.isFinite(pos.array[i])) { const w = d.lokaal(o.getWorldPosition(new s.THREE.Vector3())); uit.push(`${o.name || o.parent?.name || "?"} @ ${w.x.toFixed(1)},${w.z.toFixed(1)} in ${o.parent?.parent?.name ?? ""}`); break; } }); return uit; });
  console.log("nan", JSON.stringify(nan)); moet(!nan.some((t) => { const m = t.match(/@ ([-\d.]+),([-\d.]+)/); return m && +m[1] > 6.5 && +m[1] < 15.3 && +m[2] > -9.2 && +m[2] < -2.7; }), "geen kapotte hoekpunten (NaN) in de keuken en de slaapkamer");
  const K = info.K, S = K.slaap, M = info.m, y = info.y, dz = (K.doorgang[0] + K.doorgang[1]) / 2;
  // 1. de spullen: allemaal geladen en op hun plek
  const nodig = ["douche", "wc", "wasbak", "oven", "pan", "ei", "kookpan", "magnetron", "klok", "tafel", "stoelen0", "stoelen1", "stoelen2", "stoelen3", "eieren", "ham", "kaas", "buffet", "bed", "bureau", "kast", "afstandsbediening", "koelkast"];
  for (const n of nodig) moet(!!M[n], `${n} is er`);
  const inKeuken = (q) => q && q.x > K.x0 && q.x < K.x1 && q.z > K.z0 && q.z < K.z1, inSlaap = (q) => q && q.x > S.x0 && q.x < S.x1 && q.z > S.z0 && q.z < S.z1;
  for (const n of ["oven", "pan", "ei", "kookpan", "magnetron", "tafel", "eieren", "ham", "kaas", "buffet", "koelkast", "stoelen0", "stoelen3"]) moet(inKeuken(M[n]), `${n} staat in de keuken (${M[n]?.x}, ${M[n]?.z})`);
  for (const n of ["bed", "bureau", "kast"]) moet(inSlaap(M[n]), `${n} staat in de slaapkamer (${M[n]?.x}, ${M[n]?.z})`);
  const WB = y + 0.92, TOP = y + 0.76;
  for (const n of ["koelkast", "tafel", "buffet", "bed", "kast", "stoelen0", "bureau"]) moet(Math.abs(M[n].onder - y) < 0.02, `${n} staat op de vloer (${(M[n].onder - y).toFixed(3)})`);
  for (const n of ["magnetron", "kookpan"]) moet(Math.abs(M[n].onder - WB) < 0.03, `${n} staat op het werkblad (${(M[n].onder - WB).toFixed(3)})`);
  for (const n of ["eieren", "ham"]) moet(Math.abs(M[n].onder - TOP) < 0.03, `${n} ligt op tafel (${(M[n].onder - TOP).toFixed(3)})`);
  moet(M.ei.onder > M.pan.onder && M.ei.boven < M.pan.boven + 0.02 && Math.hypot(M.ei.x - M.pan.x, M.ei.z - M.pan.z) < 0.15, "het gebakken ei ligt in de koekenpan");
  moet(Math.abs(M.koelkast.boven - M.koelkast.onder - 1.8) < 0.08, `de koelkast is 1,80 m hoog (${(M.koelkast.boven - M.koelkast.onder).toFixed(2)}, met de flesjes erop)`);
  moet(M.klok.onder > M.koelkast.onder + 1.8 && Math.abs(M.klok.z - M.koelkast.z) < 0.1, "de zonneklok hangt boven de koelkast");
  moet(M.oven.x > K.x1 - 0.65 && Math.abs(M.oven.z - M.pan.z) < 0.4, "de oven zit onder de kookplaat met de pan");
  moet(M.tafel.z > -4.6 && M.tafel.x > M.buffet.x, "de eettafel staat in de noordhelft, de buffetkast ernaast tegen de muur");
  moet(M.bed.x > S.x1 - 1.3 && M.kast.z > M.bed.z && M.bureau.x > S.x1 - 0.5, "het bed met het hoofdbord tegen de westmuur, de kast en het bureautje ernaast");
  // 2. de koelkastdeur hangt aan een eigen scharnier en kan open
  moet(info.deur.naam === "deur" && info.deur.vries === "vriesdeur", "de koelkast heeft de nodes deur en vriesdeur");
  moet(info.deur.scharnierStil < 0.001 && Math.hypot(info.deur.open.x - info.deur.voor.x, info.deur.open.z - info.deur.voor.z) > 0.2, `de deur zwaait open om zijn scharnier (${JSON.stringify(info.deur.open)})`);
  // 3. de camera: binnen in de keuken en de slaapkamer
  moet(info.kamers.includes("keuken") && info.kamers.includes("slaapkamer") && info.kamers.includes("badkamer"), "de keuken, de badkamer en de slaapkamer zijn kamers (camera)");
  moet(info.binnenKeuken && info.binnenSlaap, "binnen in de keuken en de slaapkamer (de camera door je eigen ogen)");
  moet(info.cam && info.cam.z < K.z1 && info.cam.x > K.x0, `de camera blijft in de keuken (${JSON.stringify(info.cam)})`);
  // 4. lopen: van het gangetje de keuken in, langs de tafel de slaapkamer in
  let r = await loop([[5.6, -5.15], [6.6, dz], [7.8, dz]]); console.log("doorgang", JSON.stringify(r)); moet(bij(r, 7.8, dz) && opVloer(r), "van het gangetje door de doorgang de keuken in");
  r = await loop([[7.8, dz], [11.0, dz], [12.2, dz], [12.4, -6.0]]); console.log("slaapkamer", JSON.stringify(r)); moet(bij(r, 12.4, -6.0) && opVloer(r), "langs de eettafel door de deur de slaapkamer in");
  r = await loop([[9.6, -6.5], [9.6, -7.47], [8.2, -7.47]]); console.log("badkamer", JSON.stringify(r)); moet(bij(r, 8.2, -7.47) && opVloer(r), "door de open deur de badkamer in");
  r = await loop([[12.4, -6.0], [11.8, dz], [9.0, dz], [6.0, -5.2], [4.6, -5.2]]); console.log("terug", JSON.stringify(r)); moet(r.x < 5.0 && opVloer(r), "en weer terug naar het gangetje");
  // 5. niet door muren en meubels
  r = await loop([[9.6, -6.6], [9.6, -9.6]]); console.log("aanrecht", JSON.stringify(r)); moet(r.z > K.z0 + 0.55, "niet door het aanrecht (en het raam)");
  r = await loop([[10.2, -6.65], [12.5, -6.65]]); console.log("koelkast", JSON.stringify(r)); moet(r.x < K.x1 - 0.7, "niet door de koelkast");
  r = await loop([[9.6, -5.6], [10.6, -5.6], [10.6, -6.2], [13.0, -6.2]]); console.log("tussenmuur", JSON.stringify(r)); moet(r.x < K.x1 - 0.3, "niet door de muur tussen de keuken en de slaapkamer (naast de deur)");
  r = await loop([[9.8, -5.3], [9.8, -2.0]]); console.log("tafel", JSON.stringify(r)); moet(r.z < -4.8, "niet door de eettafel en de stoelen");
  r = await loop([[7.9, -4.6], [7.9, -2.0]]); console.log("buffet", JSON.stringify(r)); moet(r.z < -3.45, "niet door de buffetkast");
  // (Bob 7-12) de badkamer: rechts de wasbak, direct links de douche, in de nis erachter de wc die naar de wasbak kijkt, tegenover de deur het draadglas
  const W_ = K.wc, Md = M.douche, Mw = M.wc, Mb = M.wasbak, inBad = (q) => q && q.x > W_.x0 && q.x < W_.x1 && q.z > K.z0 && q.z < W_.z1, dzB = (W_.deur[0] + W_.deur[1]) / 2;
  moet(inBad(Md) && inBad(Mw) && inBad(Mb), "douche, wc en wasbak staan in de badkamer");
  moet(Mb.z < dzB - 0.4 && Md.z > dzB + 0.3 && Md.x > W_.x0 + 0.5, "binnenkomen: rechts (zuid) de wasbak, direct links (noord) de douchecabine");
  moet(Mw.x < Md.x - 0.6 && Mw.z > dzB && Mw.x < W_.x0 + 0.6, "de wc staat in de nis achter de douche");
  moet(Math.abs(K.wc.raam[0] + K.wc.raam[1] - 2 * dzB) < 0.3, "het raam (draadglas) zit recht tegenover de deur");
  moet(Math.abs(M.douche.boven - M.douche.onder - 2.1) < 0.05 && Math.abs(Mw.onder - y) < 0.02 && Math.abs(Mb.onder - y) < 0.02, "douche (2,10 m), wc en wasbak staan op de vloer");
  r = await loop([[9.6, -7.9], [6.0, -7.9]]); console.log("badkamermuur", JSON.stringify(r)); moet(r.x > 9.05, "niet door de muur van de badkamer (naast de deur)");
  r = await loop([[8.0, -5.5], [8.0, -7.0]]); console.log("badkamer noord", JSON.stringify(r)); moet(r.z > -5.95, "niet door de noordmuur van de badkamer");
  r = await loop([[8.2, -7.47], [6.0, -7.47]]); console.log("badkamer oost", JSON.stringify(r)); moet(r.x > 7.1, "niet door het raam van de badkamer naar buiten");
  r = await loop([[8.4, -7.5], [8.4, -5.0]]); console.log("douche", JSON.stringify(r)); moet(r.z < -6.95, "niet door de douchecabine");
  r = await loop([[7.4, -7.5], [7.4, -5.0]]); console.log("wc", JSON.stringify(r)); moet(r.z < -6.62, "niet door de wc");
  r = await loop([[8.35, -7.5], [8.35, -9.5]]); console.log("wasbak", JSON.stringify(r)); moet(r.z > K.z0 + 0.4, "niet door de wasbak");
  r = await loop([[7.6, -4.2], [5.0, -4.2]]); console.log("oostmuur", JSON.stringify(r)); moet(r.x > 6.85, "niet door de oostmuur naast de doorgang");
  r = await loop([[12.5, -7.0], [12.5, -10.5]]); console.log("raam slaapkamer", JSON.stringify(r)); moet(r.z > S.z0 && S.raam && !S.deur, "(Bob 7-12) de slaapkamer heeft geen buitendeur maar een raam");
  r = await loop([[12.3, -6.9], [15.5, -6.9]]); console.log("bed", JSON.stringify(r)); moet(r.x < 12.8, "niet door het bed");
  r = await loop([[12.3, -5.3], [12.3, -3.0]]); console.log("kast", JSON.stringify(r)); moet(r.z < -4.95, "niet door de kledingkast");
  r = await loop([[13.4, -5.2], [15.5, -5.2]]); console.log("bureau", JSON.stringify(r)); moet(r.x < 14.1, "niet door het bureautje en de stoel");
  r = await loop([[13.4, -6.0], [13.4, -3.0]]); console.log("noordmuur slaapkamer", JSON.stringify(r)); moet(r.z < S.z1, "niet door de noordmuur van de slaapkamer");
  // 6. beelden (BEELD=1): zelf één beeld tekenen en het canvas uitlezen
  if (process.env.BEELD) {
    const beeld = async (naam, oog, doel) => { if (process.env.BEELD !== "1" && !process.env.BEELD.split(",").includes(naam)) return; const png = await p.evaluate(([oog, doel]) => { const s = window.__spel, d = s.W.domein;
      s.renderer.setPixelRatio(2); s.spel.modus = "kijk"; s.camera.position.copy(d.wereld(...oog)); s.camera.lookAt(d.wereld(...doel)); s.camera.updateMatrixWorld(true);
      s.spel.geenBeeld = true; s.renderer.render(s.scene, s.camera); return s.renderer.domElement.toDataURL("image/png"); }, [oog, doel]);
      require("fs").writeFileSync(`${UIT}/${naam}.png`, Buffer.from(png.split(",")[1], "base64")); console.log("beeld", `${UIT}/${naam}.png`, new Date().toLocaleTimeString()); };
    // zoals op de video's: vanuit het gangetje de keuken in (rondgang 59 s), het raam met het aanrecht (video 17 s), het fornuis, de koelkast en de klok
    // (rondgang 66 s), de eethoek, de slaapkamer vanuit de deur (rondgang 93-95 s), het raam van de slaapkamer, de badkamer vanaf de deur (Bob 7-12)
    await beeld("gang-keuken", [5.2, y + 1.6, -5.1], [11.3, y + 1.3, -5.4]);
    await beeld("keuken-raam", [9.7, y + 1.6, -6.1], [9.9, y + 1.1, -8.8]);
    await beeld("keuken-fornuis", [8.7, y + 1.6, -5.4], [11.3, y + 1.35, -7.4]);
    await beeld("keuken-tafel", [9.6, y + 1.6, -5.7], [10.4, y + 0.9, -3.4]);
    await beeld("keuken-terug", [10.6, y + 1.6, -6.0], [7.1, y + 1.2, -4.3]);
    await beeld("slaapkamer", [11.55, y + 1.6, -5.05], [14.9, y + 1.0, -6.4]);
    await beeld("slaapkamer-raam", [14.1, y + 1.6, -5.4], [12.3, y + 1.3, -8.8]);
    await beeld("badkamer", [9.45, y + 1.6, -7.47], [7.1, y + 1.05, -7.1]);
    await beeld("badkamer-wasbak", [8.95, y + 1.55, -6.95], [7.4, y + 0.8, -8.75]); }   // naar rechts: de wasbak met kraan, de wc kijkt erop   // (Bob 7-12) vanaf de deur: rechts de wasbak, links de douche, de wc erachter, het draadglas
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
