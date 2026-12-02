// node tools/weide/kijk.cjs <glb> [clip] [n] [uit.png] — beelden van een dier door één beweging (zie kijk.html); ZIJ=1 recht van opzij
const { lanceer, serveer, uitmap } = require("../omgeving.cjs"); const LOT = uitmap();
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 1300, height: 270 } });
  await serveer(p, { basis: "http://m.test" });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  const [m, clip = "", n = "4", uit = `${LOT}/dier.png`] = process.argv.slice(2);
  await p.goto(`http://m.test/tools/weide/kijk.html?m=../../${m}&clip=${encodeURIComponent(clip)}&n=${n}&zij=${process.env.ZIJ || ""}`); await p.waitForFunction(() => window.KLAAR, null, { timeout: 300000 });
  console.log(await p.evaluate(() => window.KLAAR)); await p.screenshot({ path: uit }); await b.close(); })();
