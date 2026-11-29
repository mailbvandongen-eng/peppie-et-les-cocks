// node tools/huis.cjs — het huis van buiten vanuit vaste standpunten (zoals Bobs foto's), snel via tools/huis.html: /tmp/lot/h_*.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".png": "image/png" };
const STANDPUNTEN = { zwembad: [[-6.5, 1.6, 11.5], [2, 2.6, -2], 70], zwembad2: [[-2, 1.6, 12], [-9, 2.4, -2], 62], foto1: [[-5, 1.5, 12.5], [3.5, 3.2, -1], 70], midden: [[-1, 2.6, 15.5], [-1.0, 0.4, 21], 60], links: [[15.8, 1.7, 19], [6, 3, -2], 72], gevel: [[-4, 1.6, 10], [-6.8, 2.4, 0], 58], toren: [[3.5, 1.6, 9], [1.8, 4.5, 0], 62], oprit: [[12, 9, -45], [4, 0, -22], 62], rechts: [[-21.5, 4.5, 30], [-21, 0.3, 19], 62], tuin: [[2, 1.7, 22], [5, 3, -2], 65], schuur: [[30, 1.7, 16], [16, 2.5, -1], 65], achter: [[4, 2.5, -30], [2, 2, -8], 60], steiger: [[-1.7, 1.0, 40], [-1, 3, -2], 60], boven: [[8, 60, 40], [8, 0, -5], 50] };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 960, height: 600 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/tools/huis.html"); await p.waitForFunction(() => window.klaar, null, { timeout: 300000 });
  const welke = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(STANDPUNTEN);
  for (const n of welke) { const [c, d, fov] = STANDPUNTEN[n]; await p.evaluate(([c, d, fov]) => window.kijk(c, d, fov), [c, d, fov]); await p.waitForTimeout(1500); await p.evaluate(([c, d, fov]) => window.kijk(c, d, fov), [c, d, fov]); await p.screenshot({ path: `/tmp/lot/h_${n}.png`, timeout: 120000 }); console.log("beeld", n); }
  await b.close(); })();
