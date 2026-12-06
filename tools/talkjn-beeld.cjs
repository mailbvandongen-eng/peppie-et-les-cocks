// node tools/talkjn-beeld.cjs — (Bob 5-12) schermafbeeldingen op iPhone-formaat (liggend 844 × 390) van Jan en Nicole bij de steigertalk:
// de rij, Jan met rode wijn en een sigaret (dichtbij, ook bij een trek), Jan die van zijn stoel valt, het pakje bij het bietsen, en Jan en
// Nicole samen (Nicole met een glas witte wijn). Uit: <tmp>/lot/talkjn/*.png. FOTOS=5,6 maakt alleen die foto's; DPR=2 voor scherpere beelden. Het spel stapt zonder te tekenen (ZONDERBEELD) en tekent alleen
// voor elke foto één beeld: op deze server kost één beeld met SwiftShader tot een paar minuten.
process.env.ZONDERBEELD = "1";
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const UIT = uitmap("talkjn");
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: Number(process.env.DPR ?? 1) }); /* DPR=2 is scherper, maar met SwiftShader 4× zo traag */ await serveer(p);
  p.on("pageerror", (e) => console.log("PAGINAFOUT", e.message)); p.on("console", (m) => { if (m.text().startsWith("[stap]")) console.log(m.text()); });
  await p.goto("http://spel.test/", { timeout: 1800000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1800000 });
  await p.evaluate(async () => { const s = window.__spel, W = s.W, V = (x, y, z) => new s.THREE.Vector3(x, y, z); s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); s.spel.vasteDt = 0.2;
    Object.assign(W.gedrag.steigertalk, { sigaret_eerste_s: [1e4, 1e4], boer_s: [1e4, 1e4], scheet_s: [1e4, 1e4] });
    for (const st of document.querySelectorAll("style")) if (/visibility:hidden!important/.test(st.textContent)) st.remove();   // het canvas weer zichtbaar (alleen getekend bij een foto)
    window.__h = { naam: (w) => w?.m?.naam, wie: (n) => W.talk.wie.find((w) => w.m.naam === n),
      stap: (n) => { for (let i = 0; i < n; i++) s.lus("test"); },
      dichtbij: (w, afst = 1.4, zij = 0.5, hoog = 0.1, bot = "DEF-spine003") => { const y = w.g.rotation.y, f = V(Math.sin(y), 0, Math.cos(y)), l = V(Math.cos(y), 0, -Math.sin(y)), q = w.m.plek(bot);
        W.talk.camera = () => {}; /* de camera blijft staan, maar de steigertalk loopt door (in de stand "kijk" stapt niemand en legt leven.ruimOp alle drank weg) */ document.querySelector("#hud").hidden = true; s.camera.position.copy(q).addScaledVector(f, afst).addScaledVector(l, zij).add(V(0, hoog, 0)); s.camera.lookAt(q); },
      terug: () => { W.talk.camera = W.talk.__echt; document.querySelector("#hud").hidden = false; } };
    W.talk.__echt = W.talk.camera; });
  const KIES = process.env.FOTOS ? process.env.FOTOS.split(",").map(Number) : null;   // FOTOS=5,6,7: alleen die foto's (de rest wordt wel afgespeeld)
  const foto = async (naam) => { if (KIES && !KIES.includes(parseInt(naam))) return; const t0 = Date.now(); await p.evaluate(() => { window.__spel.spel.teken(); window.__spel.spel.teken(); }); await p.screenshot({ path: `${UIT}/${naam}.png`, timeout: 2400000 }); console.log("foto", naam, Math.round((Date.now() - t0) / 1000), "s"); };
  const st = (code) => p.evaluate(code);
  // ---------- Jan alleen ----------
  await st(async () => { const s = window.__spel; s.W.talk.erbijTest = { jan: true, nicole: false }; await s.start("talk"); __h.stap(8); });
  await foto("1-rij-jan");
  await st(() => { const jan = __h.wie("jan"); window.__spel.W.talk.rw.zetRook(jan, null); __h.stap(3); __h.dichtbij(jan); });
  await foto("2-jan-wijn-sigaret");
  await st(() => { const jan = __h.wie("jan"); __h.terug(); window.__spel.W.talk.rw.zetRook(jan, 0.42, 0.4); __h.stap(1); __h.dichtbij(jan, 1.1, 0.35, 0.25, "DEF-head"); });
  await foto("3-jan-trek");
  // het pakje: Paul of Dave gooit, Jan trekt er met zijn lippen een sigaret uit
  await st(async () => { __h.terug(); const s = window.__spel; await s.start("vrij"); s.W.talk.erbijTest = { jan: true, nicole: false }; s.W.gedrag.steigertalk.sigaret_eerste_s = [0.2, 0.3]; await s.start("talk");
    const jan = __h.wie("jan"), rw = s.W.talk.rw; for (let i = 0; i < 80; i++) { __h.stap(1); const r = rw.toestand(jan).rook; if (r?.fase === "neem" && rw.sigaret(jan)) break; } console.log("[stap] bietsen", JSON.stringify(rw.toestand(jan))); __h.dichtbij(jan, 1.6, 0.9, 0.2, "DEF-head"); });
  await foto("4-jan-pakje");
  await st(() => { __h.terug(); const s = window.__spel, jan = __h.wie("jan"), rw = s.W.talk.rw; for (let i = 0; i < 40; i++) { __h.stap(1); if (rw.toestand(jan).rook?.fase === "steek") break; } __h.stap(4); __h.dichtbij(jan, 1.0, 0.3, 0.2, "DEF-head"); });
  await foto("5-jan-steekt-op");
  // ---------- de fles leeg: Jan valt ----------
  await st(() => { __h.terug(); const s = window.__spel, jan = __h.wie("jan"), rw = s.W.talk.rw; rw.leeg(jan); for (let i = 0; i < 60; i++) { __h.stap(1); if (rw.toestand(jan).val === "glijd") break; } __h.stap(1); __h.dichtbij(jan, 2.0, 1.2, 0.5, "DEF-hips"); });
  await foto("6-jan-glijdt");
  await st(() => { __h.terug(); const s = window.__spel, jan = __h.wie("jan"), rw = s.W.talk.rw; for (let i = 0; i < 20; i++) { __h.stap(1); if (rw.toestand(jan).val === "grond") break; } __h.stap(2); __h.dichtbij(jan, 2.2, 1.4, 0.6, "DEF-hips"); });
  await foto("7-jan-op-de-steiger");
  await st(() => { __h.terug(); });
  await foto("8-rij-jan-ligt");
  await st(() => { const s = window.__spel, jan = __h.wie("jan"), rw = s.W.talk.rw; for (let i = 0; i < 60; i++) { __h.stap(1); if (rw.toestand(jan).val === "pak") break; } __h.stap(5); __h.dichtbij(jan, 2.2, 1.2, 0.6, "DEF-hips"); });
  await foto("9-jan-pakt-fles");
  await st(() => { __h.terug(); const s = window.__spel, jan = __h.wie("jan"), rw = s.W.talk.rw; for (let i = 0; i < 80; i++) { __h.stap(1); if (!rw.toestand(jan).val) break; } __h.stap(3); __h.dichtbij(jan, 1.6, 0.6, 0.1); console.log("[stap] na val", JSON.stringify(rw.toestand(jan))); });
  await foto("10-jan-zit-weer");
  // ---------- Jan en Nicole samen ----------
  await st(async () => { __h.terug(); const s = window.__spel; await s.start("vrij"); s.W.talk.erbijTest = { jan: true, nicole: true }; await s.start("talk"); __h.stap(8); });
  await foto("11-rij-jan-nicole");
  await st(() => { __h.dichtbij(__h.wie("nicole"), 1.5, -0.4, 0.1); });
  await foto("12-nicole-witte-wijn");
  await b.close(); })();
