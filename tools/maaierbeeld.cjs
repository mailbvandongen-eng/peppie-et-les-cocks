// node tools/maaierbeeld.cjs — (Bob 5-12) schermafbeeldingen in het spel op iPhone-formaat: Jan op de zitmaaier met een maaispoor achter
// zich, en Nicole die een hoopje opruimt. Liggend (844×390) en staand (390×844). In <tmp>/lot/karakter/jan-maaier-<stand>.png, nicole-<stand>.png.
// Tekent alleen de beelden die het nodig heeft (spel.geenBeeld tussendoor), want SwiftShader is traag.
process.env.ZONDERBEELD = "0";
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const UIT = uitmap("karakter");
(async () => { const b = await lanceer();
  for (const [stand, w, h] of [["liggend", 844, 390], ["staand", 390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, colorScheme: "dark", hasTouch: true, isMobile: true });
    const p = await ctx.newPage(); await serveer(p); p.on("pageerror", (e) => console.log("FOUT", e.message));
    await p.goto("http://spel.test/?snel&kamer=test-maaierbeeld", { timeout: 1200000 }); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
    const teken = async (naam) => { await p.evaluate(() => { const s = window.__spel; s.spel.geenBeeld = false; s.spel.tekenNu = true; s.lus("test"); s.spel.geenBeeld = true; });
      await p.screenshot({ path: `${UIT}/${naam}-${stand}.png`, timeout: 900000 }); console.log(naam, stand); };
    // Jan maait een paar banen
    console.log(await p.evaluate(() => { const s = window.__spel, W = s.W; s.spel.geenBeeld = true; s.spel.vasteDt = 0.1; s.kiesSpeler("jan"); document.querySelector("#spelen").click(); s.lus("test");
      const t = W.tuin, mg = W.maaier.g; mg.position.set(t.x + 3, W.hoogte(t.x + 3, t.z), t.z); mg.rotation.y = W.huis.yaw - Math.PI / 2;   /* midden op het gazon */
      const m = mg.position; s.loop.pos.set(m.x + 1.2, W.vloer(m.x + 1.2, m.z), m.z); s.lus("test"); s.invoer.Atik = true; s.lus("test");
      const rij = (n, y, x) => { s.invoer.y = y; s.invoer.x = x; for (let i = 0; i < n; i++) s.lus("test"); };
      rij(14, 0, 0); rij(45, 0.8, 0); rij(22, 0.6, 1); rij(45, 0.8, 0); rij(22, 0.6, -1); rij(20, 0.8, 0); rij(10, 0, 0); const g = W.maaier.g, f = { x: Math.sin(g.rotation.y), z: Math.cos(g.rotation.y) }, r = { x: f.z, z: -f.x }; s.spel.modus = "kijk";   /* de camera schuin voor de maaier, met het spoor erachter */
      s.camera.position.set(g.position.x + f.x * 3.2 + r.x * 2.6, g.position.y + 2.6, g.position.z + f.z * 3.2 + r.z * 2.6); s.camera.lookAt(g.position.x - f.x * 2.5, g.position.y + 0.3, g.position.z - f.z * 2.5);
      return "kort " + (W.maaier.kort() * 100).toFixed(2) + "%"; }));
    await teken("jan-maaier"); await p.evaluate(() => { window.__spel.spel.modus = "maai"; });
    // Nicole ruimt op
    await p.evaluate(() => { const s = window.__spel, W = s.W; s.invoer.Btik = true; s.lus("test"); document.querySelector("#stop").click(); s.kiesSpeler("nicole"); document.querySelector("#spelen").click(); s.lus("test");
      const L = s.loop; for (let i = 0; i < 3; i++) s.lus("test"); const f = { x: Math.sin(L.yaw), z: Math.cos(L.yaw) }; W.teckels.drolOp(L.pos.x + f.x * 0.7, L.pos.z + f.z * 0.7); s.lus("test");
      s.invoer.Atik = true; s.lus("test"); for (let i = 0; i < 8; i++) s.lus("test");
      const q = s.peppie.g.position, yf = { x: Math.sin(L.yaw), z: Math.cos(L.yaw) }; s.spel.modus = "kijk"; s.camera.position.set(q.x + yf.x * 2.4 + yf.z * 1.2, q.y + 1.5, q.z + yf.z * 2.4 - yf.x * 1.2); s.camera.lookAt(q.x, q.y + 0.5, q.z); });
    await teken("nicole");
    await ctx.close(); }
  await b.close(); })();
