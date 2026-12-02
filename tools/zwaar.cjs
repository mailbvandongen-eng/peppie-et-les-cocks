// node tools/zwaar.cjs — wat laadt het spel bij het opstarten (bytes per soort, de grootste bestanden) en hoeveel geheugen
// gebruiken de texturen en modellen (renderer.info). Voor de telefoon.
const { lanceer, serveer, ROOT } = require("./omgeving.cjs"); const path = require("path");
(async () => { const b = await lanceer();
  const p = await b.newPage({ viewport: { width: 400, height: 800 }, isMobile: true, hasTouch: true });
  const geladen = [];
  await serveer(p, { geladen: (f, n) => geladen.push([f.replace(ROOT, ""), n]) });
  await p.goto("http://spel.test/?snel"); await p.waitForSelector("#menu:not([hidden])", { timeout: 600000 });
  const som = {}; for (const [f, n] of geladen) { const s = path.extname(f); som[s] = (som[s] ?? 0) + n; }
  console.log("totaal MB:", (geladen.reduce((a, [, n]) => a + n, 0) / 1e6).toFixed(1), Object.entries(som).map(([k, v]) => `${k} ${(v / 1e6).toFixed(1)}`).join(", "));
  console.log("grootste:", geladen.sort((a, c) => c[1] - a[1]).slice(0, 12).map(([f, n]) => `${f} ${(n / 1e6).toFixed(2)}`).join("\n  "));
  console.log("info:", await p.evaluate(() => { const r = window.__spel?.renderer ?? null; return JSON.stringify(r ? r.info.memory : "geen renderer in __spel"); }));
  await b.close(); })();
