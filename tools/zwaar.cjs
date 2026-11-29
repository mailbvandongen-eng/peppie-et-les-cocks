// node tools/zwaar.cjs — wat laadt het spel bij het opstarten (bytes per soort, de grootste bestanden) en hoeveel geheugen
// gebruiken de texturen en modellen (renderer.info). Voor de telefoon.
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".png": "image/png", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 400, height: 800 }, isMobile: true, hasTouch: true });
  const geladen = [];
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); if (fs.existsSync(f)) { geladen.push([f.replace(ROOT, ""), fs.statSync(f).size]); r.fulfill({ body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" }); } else r.fulfill({ status: 404 }); });
  await p.goto("http://spel.test/?snel"); await p.waitForSelector("#menu:not([hidden])", { timeout: 600000 });
  const som = {}; for (const [f, n] of geladen) { const s = path.extname(f); som[s] = (som[s] ?? 0) + n; }
  console.log("totaal MB:", (geladen.reduce((a, [, n]) => a + n, 0) / 1e6).toFixed(1), Object.entries(som).map(([k, v]) => `${k} ${(v / 1e6).toFixed(1)}`).join(", "));
  console.log("grootste:", geladen.sort((a, c) => c[1] - a[1]).slice(0, 12).map(([f, n]) => `${f} ${(n / 1e6).toFixed(2)}`).join("\n  "));
  console.log("info:", await p.evaluate(() => { const r = window.__spel?.renderer ?? null; return JSON.stringify(r ? r.info.memory : "geen renderer in __spel"); }));
  await b.close(); })();
