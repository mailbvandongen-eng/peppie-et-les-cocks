// node tools/knoppen.cjs — één knop (Bob 2-12): de grote knop zonder plaatje doet wat er kan, de ring licht op om waar hij iets mee doet,
// weggaan zit altijd op #knopWeg, een tweede knop alleen bij een echte keuze, en is er alleen een B-actie dan doet de grote knop die.
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const LOT = uitmap();
let fout = 0; const moet = (ok, wat) => { console.log((ok ? "ok   " : "FOUT ") + wat); if (!ok) fout++; };
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 900, height: 520 } });
  await serveer(p);
  p.on("pageerror", (e) => { console.log("FOUT", e.message); fout++; });
  await p.goto("http://spel.test/?snel", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  const st = (m, n = 4) => p.evaluate(([m, n]) => { const s = window.__spel, I = s.invoer; for (let i = 0; i < n; i++) { s.MISSIES[m ?? s.spel.modus][1](0.05); I.Atik = I.Btik = I.opstaanTik = false; I.A = I.B = false; } }, [m, n]);   // een tik telt één beeld, zoals in de echte lus
  const stand = () => p.evaluate(() => { const q = (id) => document.querySelector(id), s = window.__spel; return { A: q("#knopA").hidden ? null : q("#knopA").getAttribute("aria-label"), Aplaatje: !!q("#knopA svg"), punt: !!q("#knopA .punt"),
    B: q("#knopB").hidden ? null : q("#knopB").getAttribute("aria-label"), weg: q("#knopWeg").hidden ? null : q("#knopWeg").getAttribute("aria-label"), ring: s.ring.m.visible, modus: s.spel.modus }; });
  const druk = (id) => p.evaluate((id) => { const k = document.querySelector(id); k.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); k.dispatchEvent(new PointerEvent("pointerup", { bubbles: true })); }, id);
  // 1. aan de rand van het zwembad: bommetje (grote knop) of kopsprong (tweede knop)
  await p.evaluate(() => { const s = window.__spel, Z = s.W.domein.zwembad, q = s.W.domein.wereld(Z.x, 0, Z.z - Z.d / 2 - 0.6); s.loop.pos.set(q.x, 0, q.z); }); await st("vrij");
  let r = await stand(); console.log("bad", JSON.stringify(r)); moet(r.A === "Bommetje" && r.punt && !r.Aplaatje && r.B === "Kopsprong" && !r.weg, "bij het bad: de grote knop zonder plaatje, en een tweede knop voor de kopsprong");
  // 2. in het water: Eruit zit op de vaste weg-knop
  await druk("#knopA"); await st(null, 80); r = await stand(); console.log("zwemmen", JSON.stringify(r));
  await p.evaluate(() => { const s = window.__spel; s.invoer.toets.KeyS = true; }); await st(null, 80); await p.evaluate(() => { window.__spel.invoer.toets.KeyS = false; }); await st(null, 2);
  r = await stand(); console.log("aan de rand", JSON.stringify(r)); moet(r.modus === "zwem" && r.weg === "Eruit" && r.B === null, "in het water aan de rand: eruit op de weg-knop");
  await druk("#knopWeg"); await st(null, 40); r = await stand(); moet(r.modus === "vrij", "de weg-knop klimt eruit");
  // 3. naast een stoel: oppakken of zitten; de ring om de stoel
  await p.evaluate(() => { const s = window.__spel, D = s.W.domein, sm = D.steigers.find((x) => x.naam === "midden"), m = D.wereld(sm.x, 0, sm.z0 + 1);
    const st_ = s.W.fys.dingen.filter((d) => /stoel/.test(d.soort)).sort((a, b) => a.body.position.distanceTo(m) - b.body.position.distanceTo(m))[0], q = st_.body.position, binnen = D.wereld(0, 0, -1).sub(D.wereld(0, 0, 0)).normalize(); s.loop.pos.set(q.x + binnen.x * 0.8, q.y, q.z + binnen.z * 0.8); });
  await st("vrij"); r = await stand(); console.log("stoel", JSON.stringify(r)); moet(r.A && r.ring, "naast een stoel: de grote knop, en de ring licht op");
  if (r.B === "Zitten") { moet(true, "zitten is de tweede keuze"); await druk("#knopB"); } else { moet(r.A === "Zitten", "alleen zitten kan: dan doet de grote knop het"); await druk("#knopA"); }
  await st(null, 4); r = await stand(); console.log("zit", JSON.stringify(r)); moet(r.modus === "zit" && !r.ring, "je zit; de ring is weg");
  // 4. vissen vanaf de kant: Stoppen op de weg-knop
  await p.evaluate(() => { const s = window.__spel; s.invoer.opstaanTik = true; }); await st(null, 30);
  await p.evaluate(() => { const s = window.__spel; s.start("kant", { hier: true }); }); await st(null, 4); r = await stand(); console.log("kant", JSON.stringify(r));
  moet(r.weg === "Stoppen" && r.A === "Werp" && !r.B, "vissen: werpen op de grote knop, stoppen op de weg-knop");
  await druk("#knopWeg"); await st(null, 2); r = await stand(); moet(r.modus === "vrij", "de weg-knop stopt met vissen");
  if (process.env.BEELD) await p.screenshot({ path: LOT + "/knoppen.png", timeout: 300000 });
  console.log(fout ? `${fout} fout(en)` : "geen fouten"); await b.close(); process.exit(fout ? 1 : 0); })();
