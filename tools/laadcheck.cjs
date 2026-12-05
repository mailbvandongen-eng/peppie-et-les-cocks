// node tools/laadcheck.cjs — laadt het spel en meldt fouten en de tijd tot het menu (hulp bij het testen)
const { lanceer, serveer } = require("./omgeving.cjs");
(async () => { const t0 = Date.now(), b = await lanceer(), p = await b.newPage({ viewport: { width: 800, height: 450 } }); await serveer(p); let fouten = 0;
  p.on("pageerror", (e) => { fouten++; console.log("PAGINAFOUT", e.message); }); p.on("console", (m) => { if (m.type() === "error") console.log("CONSOLE", m.text().slice(0, 200)); });
  await p.goto("http://spel.test/?snel&kamer=test-laad", { timeout: 1200000 });
  try { await p.waitForSelector("#menu:not([hidden])", { timeout: 1500000 }); console.log("menu na", Math.round((Date.now() - t0) / 1000), "s"); } catch (e) { console.log("GEEN MENU", Math.round((Date.now() - t0) / 1000), "s"); fouten++; }
  await b.close(); process.exit(fouten ? 1 : 0); })();
