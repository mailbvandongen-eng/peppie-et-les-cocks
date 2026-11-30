const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = "/tmp/eztree/www", T = { ".html": "text/html", ".js": "text/javascript" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 1600, height: 600 } }); p.on("pageerror", (e) => console.log("FOUT", e.message)); p.on("console", (m) => { if (m.type() === "error") console.log("C", m.text()); });
  await p.route("http://boom.test/**", (r) => { const f = path.join(ROOT, new URL(r.request().url()).pathname); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  await p.goto("http://boom.test/gen.html"); await p.waitForFunction(() => window.maak);
  console.log(JSON.stringify(await p.evaluate((l) => window.maak(l), JSON.parse(process.argv[2]))));
  await p.waitForTimeout(3000); await p.screenshot({ path: "/tmp/eztree/voorbeeld.png" });
  for (const [bestand, namen] of Object.entries(JSON.parse(process.argv[3] || "{}"))) { const b64 = await p.evaluate((n) => window.exporteer(n), namen); fs.writeFileSync(`/tmp/eztree/${bestand}.glb`, Buffer.from(b64, "base64")); console.log("geschreven", bestand, namen.length); } await b.close(); })();
