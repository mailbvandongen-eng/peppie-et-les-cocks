// node tools/model.cjs <glb> [regex] [uit.png]
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const LOT = uitmap();
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 900, height: 700 } });
  await serveer(p, { basis: "http://m.test" });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto(`http://m.test/tools/model.html?m=../${process.argv[2]}&n=${encodeURIComponent(process.argv[3] || "")}&zij=${process.env.ZIJ || ""}&lak=${encodeURIComponent(process.env.LAK || "")}&kleur=${encodeURIComponent(process.env.KLEUR || "")}`); await p.waitForFunction(() => window.KLAAR, null, { timeout: 120000 });
  console.log(await p.evaluate(() => window.KLAAR)); await p.screenshot({ path: process.argv[4] || `${LOT}/model.png` }); await b.close(); })();
