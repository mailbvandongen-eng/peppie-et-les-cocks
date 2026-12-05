// node tools/duiventilbeneden.cjs — (Bob 4-12, video ref/duiventil-beneden.mp4) de duiventil beneden: de trap een kwartslag gedraaid (langs de
// achtermuur), naast de voet van de trap de deur naar het portaal met de bruine voordeur, het gangetje naar het woonhuis en de keuken.
// Loopt zoals de speler (W.stapNaar en W.inHuis): door de deur aan de rivier de woonkamer in, door de deur naast de trap het portaal in,
// door het gangetje en de gang de keuken in, tot bij de kookhoek; de trap op en weer af; de muren, de voordeur en het aanrecht zijn hard.
// Drie beelden (zonder p.screenshot, zie tools/zwembadtrap.cjs) in <tmp>/lot/duiventilbeneden: de woonkamer met de trap, het portaal, de keuken.
// BEELD=0: zonder beelden.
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
    const l = d.lokaal(q.clone()); return { x: +l.x.toFixed(2), z: +l.z.toFixed(2), y: +l.y.toFixed(2), tx: +(l.x - 1.8).toFixed(2), tz: +(l.z + 2.3).toFixed(2), vloerT: +(T.groep.position.y + T.y0).toFixed(2), boven: +(T.groep.position.y + T.HV + 0.1).toFixed(2), yv: +d.giteB.yv.toFixed(2), yp: +d.portaal.y.toFixed(2) }; }, [pts, y]);
  const bij = (r, x, z, w = 0.15) => Math.abs(r.x - x) < w && Math.abs(r.z - z) < w;
  const info = await p.evaluate(() => { const d = window.__spel.W.domein, T = d.torenBinnen; return { trap: T.TRAP, deur: T.ACHTERDEUR, y0: T.y0, HV: T.HV, portaal: d.portaal, yv: d.giteB.yv }; });
  console.log("info", JSON.stringify(info));
  moet(info.trap.langs === "x" && info.trap.z1 < 0, "de trap staat langs de achtermuur (een kwartslag gedraaid)");
  // 1. van de rivier door de deur de woonkamer in, langs de bank naar de deur naast de trap, het portaal in
  let r = await loop([[-0.1, 3.5, "t"], [-0.1, 1.7, "t"], [-0.1, 0.3, "t"], [-0.75, -0.85, "t"], [-1.55, -0.85, "t"], [-1.55, -1.7, "t"], [-1.55, -2.65, "t"]]); console.log("naar het portaal", JSON.stringify(r));
  moet(bij(r, 0.25, -4.95) && Math.abs(r.y - r.yp) < 0.1, "door de woonkamer en de deur naast de trap het portaal in");
  r = await loop([[0.25, -4.95], [0.3, -5.6], [0.3, -6.6]]); console.log("voordeur", JSON.stringify(r)); moet(r.z > -5.95, "de voordeur is dicht en hard");
  r = await loop([[0.25, -4.95], [1.4, -5.2], [2.6, -5.2]]); console.log("westmuur portaal", JSON.stringify(r)); moet(r.x < 1.8, "de westmuur van het portaal is hard");
  // 2. door het gangetje de gang in, en door de deur van de hal achter de keuken in, tot bij de kookhoek
  r = await loop([[0.25, -4.95], [-0.2, -5.0], [-1.2, -4.95], [-3.6, -4.95]]); console.log("gangetje", JSON.stringify(r)); moet(bij(r, -3.6, -4.95) && Math.abs(r.y - r.yv) < 0.1, "door het gangetje de gang van het woonhuis in");
  r = await loop([[-3.6, -4.95], [-3.6, -6.0], [-4.8, -6.0], [-7.0, -6.0], [-7.0, -9.0]], info.yv + 0.3); console.log("keuken", JSON.stringify(r)); moet(bij(r, -7.0, -9.0), "door de deur de keuken in, langs de eethoek naar de kookhoek");
  r = await loop([[-7.0, -9.0], [-7.0, -10.5]], info.yv + 0.3); console.log("aanrecht", JSON.stringify(r)); moet(r.z > -9.35, "het aanrecht onder het raam is hard");
  r = await loop([[-7.0, -9.0], [-8.6, -9.0]], info.yv + 0.3); console.log("kookhoek", JSON.stringify(r)); moet(r.x > -7.5, "de kookhoek is hard");
  r = await loop([[-7.0, -6.0], [-5.3, -7.3]], info.yv + 0.3); console.log("tafel", JSON.stringify(r)); moet(r.z > -6.35, "de eettafel met de stoelen is hard");
  // 3. de trap op en weer af (in de assen van de toren)
  r = await loop([[-1.0, -0.6, "t"], [-1.0, -1.45, "t"], [1.65, -1.45, "t"], [1.65, -0.6, "t"]]); console.log("trap op", JSON.stringify(r));
  moet(Math.abs(r.y - r.boven) < 0.08 && bij(r, 1.8 + 1.65, -2.3 - 0.6), "de trap op, bovenaan opzij de slaapkamer in");
  r = await loop([[1.65, -0.6, "t"], [1.65, -1.45, "t"], [-1.0, -1.45, "t"], [-1.0, -0.6, "t"]], "boven"); console.log("trap af", JSON.stringify(r));
  moet(Math.abs(r.y - r.vloerT) < 0.08 && bij(r, 1.8 - 1.0, -2.3 - 0.6), "de trap af, weer beneden");
  r = await loop([[0.5, -0.6, "t"], [0.5, -1.6, "t"]]); console.log("onder de trap", JSON.stringify(r)); moet(r.tz > -1.15, "de planken onder de trap zijn hard");
  // 4. beelden: zelf één beeld tekenen en het canvas uitlezen
  if (process.env.BEELD !== "0") {
    const beeld = async (naam, oog, doel, toren) => { const png = await p.evaluate(([oog, doel, toren]) => { const s = window.__spel, d = s.W.domein, T = s.THREE, k = d.torenBinnen.groep;
      const w = (a) => (toren ? k.localToWorld(new T.Vector3(...a)) : d.wereld(a[0], a[1], a[2])); s.spel.modus = "kijk"; s.camera.position.copy(w(oog)); s.camera.lookAt(w(doel)); s.camera.updateMatrixWorld(true);
      s.spel.geenBeeld = true; s.renderer.render(s.scene, s.camera); return s.renderer.domElement.toDataURL("image/png"); }, [oog, doel, toren]);
      require("fs").writeFileSync(`${UIT}/${naam}.png`, Buffer.from(png.split(",")[1], "base64")); console.log("beeld", `${UIT}/${naam}.png`, new Date().toLocaleTimeString()); };
    const y0 = info.y0, yp = info.portaal.y, yv = info.yv;
    await beeld("woonkamer-trap", [0.6, y0 + 1.55, 1.75], [-1.3, y0 + 1.25, -1.9], true);   // zoals de video op 2 s: de trap, de deur naast de trap
    await beeld("portaal", [1.55, yp + 1.6, -4.85], [-0.6, yp + 1.0, -5.75], false);          // de voordeur met de boei, het gangetje
    await beeld("keuken", [-4.5, yv + 1.65, -5.9], [-8.0, yv + 0.95, -8.7], false); }        // de kookhoek, de koelkast, de eethoek
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
