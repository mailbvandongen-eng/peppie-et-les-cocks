// node tools/weide/pose.cjs [uit.png] — zie pose.html
const { lanceer, serveer, uitmap } = require("../omgeving.cjs"); const LOT = uitmap();
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 1280, height: 520 } });
  await serveer(p, { basis: "http://m.test" });
  p.on("pageerror", (e) => console.log("FOUT", e.message)); p.on("console", (m) => m.type() === "error" && console.log("C", m.text()));
  await p.goto("http://m.test/tools/weide/" + (process.argv[3] || "pose.html") + ""); await p.waitForFunction(() => window.KLAAR, null, { timeout: 300000 });
  console.log(await p.evaluate(() => window.KLAAR)); await p.screenshot({ path: process.argv[2] || `${LOT}/pose.png` }); await b.close(); })();
