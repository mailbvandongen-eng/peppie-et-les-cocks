// node tools/rondje.cjs — een rondje langs de steigers en het zwembad (meubels, struiken): /tmp/lot/rondje{1..5}.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 1000, height: 650 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message)); p.on("console", (m) => { if (m.type() === "warning" || m.type() === "error") console.log("C", m.text().slice(0, 160)); });
  await p.goto("http://spel.test/"); await p.waitForSelector("#menu:not([hidden])", { timeout: 300000 });
  await p.evaluate(() => { document.querySelector("#menu").hidden = true; window.__spel.spel.modus = "kijk"; });
  // [naam, kijkpunt lokaal (x, y, z), camera lokaal (x, y, z)]
  for (const [naam, d, c] of [["rondje1", [-1.7, 0.6, 0], [3, 2.4, -6]], ["rondje2", [16.5, 0.6, 0], [21, 2.6, -5]], ["rondje3", [-21, 0.6, 0], [-16, 2.4, -5]], ["rondje4", [11, 0.6, 5], [14, 3.2, -4]], ["rondje5", [15, 1.2, 1], [8, 2.8, 9]]]) {
    await p.evaluate(([d, c]) => { const s = window.__spel, D = s.W.domein, oz = (x) => D.oeverZ(x), dz = d[0] > 9 || d[0] < -15 || Math.abs(d[0] + 1.7) < 0.1 ? oz(d[0]) : 0;
      const doel = D.wereld(d[0], d[1], d[2] + dz), cam = D.wereld(c[0], c[1], c[2] + dz); doel.y = d[1] + (dz ? 0 : s.W.hoogte(doel.x, doel.z)); cam.y = c[1] + (dz ? 0 : s.W.hoogte(cam.x, cam.z));
      s.camera.position.copy(cam); s.camera.lookAt(doel); }, [d, c]);
    await p.waitForTimeout(2500); await p.screenshot({ path: `/tmp/lot/${naam}.png`, timeout: 180000 }); }
  await b.close(); })();
