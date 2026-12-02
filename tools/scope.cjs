// node tools/scope.cjs — tekent de livescope naast Bobs echte opname (ref/), in <tmp>/lot/scope.png
const { lanceer, serveer, uitmap } = require("./omgeving.cjs"); const LOT = uitmap();
(async () => { const b = await lanceer(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await serveer(p, { basis: "http://s.test" });
  p.on("pageerror", (e) => console.log("FOUT", e.message)); await p.goto("http://s.test/tools/scope.html" + (process.argv[2] || "")); await p.waitForFunction(() => window.KLAAR); await p.screenshot({ path: process.argv[3] || `${LOT}/scope.png` }); await b.close(); })();
