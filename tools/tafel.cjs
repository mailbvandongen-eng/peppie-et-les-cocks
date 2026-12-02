// node tools/tafel.cjs [speler] — wie aan de picknicktafel zit (met zijn drank), in <tmp>/lot/tafel.png
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const LOT = uitmap();
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 1100, height: 700 } });
  await serveer(p);
  p.on("pageerror", (e) => console.log("FOUT", e.message)); p.on("console", (m) => m.type() === "error" && console.log("C", m.text()));
  await p.goto("http://spel.test/"); await p.waitForSelector("#menu:not([hidden])", { timeout: 300000 });
  for (const [naam, speler] of [["tafel", process.argv[2] ?? "paul"], ["tafel2", "wim"]]) {
    await p.evaluate(async (speler) => { const s = window.__spel; s.kiesSpeler(speler); document.querySelector("#menu").hidden = true; await s.start("vrij"); }, speler);
    await p.waitForTimeout(800);
    await p.evaluate(() => { const s = window.__spel, d = s.W.domein, m = d.wereld(-6.4, 0, d.oeverZ(-6.5) - 5.6), c = d.wereld(-4.6, 0, d.oeverZ(-6.5) - 3.6), y = s.W.hoogte(m.x, m.z);
      s.spel.modus = "kijk"; s.camera.position.set(c.x, y + 1.5, c.z); s.camera.lookAt(m.x, y + 0.7, m.z); });
    await p.waitForTimeout(1500); await p.screenshot({ path: `${LOT}/${naam}.png` }); }
  await b.close(); })();
