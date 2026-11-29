// node tools/kant.cjs [speler] — de speler met de hengel op de kant, van opzij en schuin van voren: /tmp/lot/kant{1,2}.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 900, height: 700 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message, e.stack));
  await p.goto("http://spel.test/"); await p.waitForSelector("#menu:not([hidden])", { timeout: 300000 });
  await p.evaluate(async (sp) => { const s = window.__spel; s.kiesSpeler(sp); document.querySelector("#menu").hidden = true; await s.start("kant"); }, process.argv[2] ?? "bob");
  await p.waitForTimeout(20000);
  console.log(await p.evaluate(() => { const s = window.__spel; return JSON.stringify({ naam: s.peppie.m.naam, pos: s.peppie.g.position, loop: s.loop.pos, modus: s.spel.modus, fase: s.kant?.fase }); }));
  for (const [naam, hoek, afst] of [["kant1", Math.PI / 2, 2.2], ["kant2", 0.6, 2.4], ["kant3", 1.2, 0.9]]) {
    await p.evaluate(([hoek, afst]) => { const s = window.__spel, w = s.peppie, y = w.g.rotation.y, h = w.m.plek("DEF-spine003"); s.spel.modus = "kijk";
      s.camera.position.set(h.x + Math.sin(y + hoek) * afst, h.y + 0.1, h.z + Math.cos(y + hoek) * afst); s.camera.lookAt(h.x, h.y - 0.1, h.z); }, [hoek, afst]);
    await p.waitForTimeout(1500); await p.screenshot({ path: `/tmp/lot/${naam}.png` }); }
  await b.close(); })();
