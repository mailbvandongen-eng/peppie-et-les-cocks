// node tools/weide/pose.cjs [uit.png] — zie pose.html
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "../.."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".glb": "model/gltf-binary" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 1280, height: 520 } });
  await p.route("http://m.test/**", (r) => { const f = path.join(ROOT, new URL(r.request().url()).pathname); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message)); p.on("console", (m) => m.type() === "error" && console.log("C", m.text()));
  await p.goto("http://m.test/tools/weide/" + (process.argv[3] || "pose.html") + ""); await p.waitForFunction(() => window.KLAAR, null, { timeout: 300000 });
  console.log(await p.evaluate(() => window.KLAAR)); await p.screenshot({ path: process.argv[2] || "/tmp/lot/pose.png" }); await b.close(); })();
