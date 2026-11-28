// node tools/tafel.cjs [speler] — wie aan de picknicktafel zit (met zijn drank), in /tmp/lot/tafel.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 1100, height: 700 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message)); p.on("console", (m) => m.type() === "error" && console.log("C", m.text()));
  await p.goto("http://spel.test/"); await p.waitForSelector("#menu:not([hidden])", { timeout: 300000 });
  for (const [naam, speler] of [["tafel", process.argv[2] ?? "paul"], ["tafel2", "wim"]]) {
    await p.evaluate(async (speler) => { const s = window.__spel; s.kiesSpeler(speler); document.querySelector("#menu").hidden = true; await s.start("vrij"); }, speler);
    await p.waitForTimeout(800);
    await p.evaluate(() => { const s = window.__spel, d = s.W.domein, m = d.wereld(-6.4, 0, d.oeverZ(-6.5) - 5.6), c = d.wereld(-4.6, 0, d.oeverZ(-6.5) - 3.6), y = s.W.hoogte(m.x, m.z);
      s.spel.modus = "kijk"; s.camera.position.set(c.x, y + 1.5, c.z); s.camera.lookAt(m.x, y + 0.7, m.z); });
    await p.waitForTimeout(1500); await p.screenshot({ path: `/tmp/lot/${naam}.png` }); }
  await b.close(); })();
