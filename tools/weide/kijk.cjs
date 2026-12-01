// node tools/weide/kijk.cjs <glb> [clip] [n] [uit.png] — beelden van een dier door één beweging (zie kijk.html); ZIJ=1 recht van opzij
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "../.."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".glb": "model/gltf-binary" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 1300, height: 270 } });
  await p.route("http://m.test/**", (r) => { const f = path.join(ROOT, new URL(r.request().url()).pathname); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  const [m, clip = "", n = "4", uit = "/tmp/lot/dier.png"] = process.argv.slice(2);
  await p.goto(`http://m.test/tools/weide/kijk.html?m=../../${m}&clip=${encodeURIComponent(clip)}&n=${n}&zij=${process.env.ZIJ || ""}`); await p.waitForFunction(() => window.KLAAR, null, { timeout: 300000 });
  console.log(await p.evaluate(() => window.KLAAR)); await p.screenshot({ path: uit }); await b.close(); })();
