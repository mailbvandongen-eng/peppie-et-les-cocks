// node tools/duiventilbeneden.cjs — (Bob 4-12, video ref/duiventil-beneden.mp4; Bob 5-12 opnieuw ingedeeld) de duiventil beneden: de trap een kwartslag
// gedraaid (langs de achtermuur, de voet in het westen), rechts naast de voet de glazen deur naar het gangetje met de bruine deur naar buiten,
// links in het gangetje de inham, rechts de gang (naar de keuken: tools/keuken.cjs). Loopt zoals de speler (W.stapNaar en W.inHuis).
// Drie beelden (zonder p.screenshot, zie tools/zwembadtrap.cjs) in <tmp>/lot/duiventilbeneden: de woonkamer met de trap, het gangetje, de entree.
// BEELD=0: zonder beelden. Zie ook tools/duiventil2.cjs (de hele indeling naar Bobs uitleg).
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const UIT = uitmap("duiventilbeneden");
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel&kamer=test-duif", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); s.spel.geenBeeld = true; s.spel.vasteDt = 0.05; });
  // lopen langs punten in de assen van het domein ([x, z]; "t" erachter: in de assen van de toren), zoals de speler loopt; y = de hoogte waar je begint
  const loop = (pts, y = null) => p.evaluate(([pts, y]) => { const s = window.__spel, W = s.W, d = W.domein, T = d.torenBinnen, q = s.loop.pos; s.spel.geenBeeld = true;
    const dom = (pt) => (pt[2] === "t" ? [1.8 + pt[0], -2.3 + pt[1]] : pt);   // de toren staat zonder draaiing op (1,8; -2,3) in het domein
    const [ax, az] = dom(pts[0]), a = d.wereld(ax, y === "boven" ? T.groep.position.y + T.HV + 0.3 : y ?? T.groep.position.y + T.y0 + 0.3, az); q.set(a.x, W.vloer(a.x, a.z, a.y), a.z);
    for (let i = 1; i < pts.length; i++) { const [ex, ez] = dom(pts[i]), e = d.wereld(ex, 0, ez); for (let j = 0; j < 300 && Math.hypot(e.x - q.x, e.z - q.z) > 0.05; j++) { const l = Math.hypot(e.x - q.x, e.z - q.z), st = Math.min(0.06, l), nx = q.x + ((e.x - q.x) / l) * st, nz = q.z + ((e.z - q.z) / l) * st; if (W.inHuis(nx, nz) || !W.stapNaar(q, nx, nz)) break; } }
    const l = d.lokaal(q.clone()); return { x: +l.x.toFixed(2), z: +l.z.toFixed(2), y: +l.y.toFixed(2), tx: +(l.x - 1.8).toFixed(2), tz: +(l.z + 2.3).toFixed(2), vloerT: +(T.groep.position.y + T.y0).toFixed(2), boven: +(T.groep.position.y + T.HV + 0.1).toFixed(2), yp: +d.duiventil.y.toFixed(2) }; }, [pts, y]);
  const bij = (r, x, z, w = 0.15) => Math.abs(r.x - x) < w && Math.abs(r.z - z) < w;
  const info = await p.evaluate(() => { const d = window.__spel.W.domein, T = d.torenBinnen; return { trap: T.TRAP, y0: T.y0, HV: T.HV, dt: { y: d.duiventil.y, gd: d.duiventil.glasdeur, ad: d.duiventil.achterdeur, vd: d.duiventil.voordeur } }; });
  console.log("info", JSON.stringify(info));
  moet(info.trap.langs === "x" && info.trap.z1 < 0 && info.trap.op === -1, "de trap staat langs de achtermuur (een kwartslag gedraaid) en gaat naar het oosten omhoog");
  const gx = (info.dt.gd.x0 + info.dt.gd.x1) / 2, vx = (info.dt.vd.x0 + info.dt.vd.x1) / 2;
  // 1. door de voordeur de woonkamer in, door de glazen deur naast de trap het gangetje in
  let r = await loop([[vx, -0.8], [vx, -1.0], [gx, -3.9], [gx, -5.2]]); console.log("naar het gangetje", JSON.stringify(r));
  moet(bij(r, gx, -5.2) && Math.abs(r.y - r.yp) < 0.1, "door de woonkamer en de glazen deur naast de trap het gangetje in");
  r = await loop([[gx, -5.2], [gx, -7.0]]); console.log("deur naar buiten", JSON.stringify(r)); moet(r.z < -6.5, "de bruine deur naar buiten staat open");
  r = await loop([[gx, -5.2], [1.0, -5.3]]); console.log("inham", JSON.stringify(r)); moet(r.x > 1.95, "de inham loopt dood");
  r = await loop([[gx, -5.2], [6.4, -5.05], [9.0, -5.05]]); console.log("gang", JSON.stringify(r)); moet(r.x > 8.8, "(Bob 6-12, stap 2) de gang loopt door de doorgang de keuken in");
  // 2. de trap op en weer af (in de assen van de toren)
  r = await loop([[1.55, -0.6, "t"], [1.55, -1.45, "t"], [-0.72, -1.45, "t"], [-0.72, -0.6, "t"]]); console.log("trap op", JSON.stringify(r));
  moet(Math.abs(r.y - r.boven) < 0.08 && bij(r, 1.8 - 0.72, -2.3 - 0.6), "de trap op, bovenaan opzij de slaapkamer in");
  r = await loop([[-0.72, -0.6, "t"], [-0.72, -1.45, "t"], [1.55, -1.45, "t"], [1.55, -0.6, "t"]], "boven"); console.log("trap af", JSON.stringify(r));
  moet(Math.abs(r.y - r.vloerT) < 0.08 && bij(r, 1.8 + 1.55, -2.3 - 0.6), "de trap af, weer beneden");
  r = await loop([[0.3, 0.0, "t"], [0.3, -1.6, "t"]]); console.log("onder de trap", JSON.stringify(r)); moet(r.tz > -1.15, "de planken onder de trap zijn hard");
  // 4. beelden: zelf één beeld tekenen en het canvas uitlezen
  if (process.env.BEELD !== "0") {
    const beeld = async (naam, oog, doel, toren) => { const png = await p.evaluate(([oog, doel, toren]) => { const s = window.__spel, d = s.W.domein, T = s.THREE, k = d.torenBinnen.groep;
      const w = (a) => (toren ? k.localToWorld(new T.Vector3(...a)) : d.wereld(a[0], a[1], a[2])); s.spel.modus = "kijk"; s.camera.position.copy(w(oog)); s.camera.lookAt(w(doel)); s.camera.updateMatrixWorld(true);
      s.spel.geenBeeld = true; s.renderer.render(s.scene, s.camera); return s.renderer.domElement.toDataURL("image/png"); }, [oog, doel, toren]);
      require("fs").writeFileSync(`${UIT}/${naam}.png`, Buffer.from(png.split(",")[1], "base64")); console.log("beeld", `${UIT}/${naam}.png`, new Date().toLocaleTimeString()); };
    const y0 = info.y0, yp = info.dt.y;
    await beeld("woonkamer-trap", [-1.2, y0 + 1.55, 1.6], [2.2, y0 + 1.2, -1.9], true);     // zoals de video op 2 s: de trap, rechts ervan de deur naar het gangetje
    await beeld("gangetje", [6.4, yp + 1.6, -4.85], [2.4, yp + 1.0, -5.7], false);           // de ramen, de deur naar buiten met de boei, de inham
    await beeld("entree", [4.7, yp + 1.6, -0.45], [4.0, yp + 1.0, -4.3], false); }
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
