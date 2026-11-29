// node tools/teckels.cjs — de Pleurisbeesten: alle vijf in beeld, een hoopje, een kip pakken (veren in de bek). /tmp/lot/teckel{1,2}.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 1000, height: 650 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/" + (process.env.MOOI ? "" : "?snel")); await p.waitForSelector("#menu:not([hidden])", { timeout: 300000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  const wachtSpel = async (sec) => { const t0 = await p.evaluate(() => window.__spel.spel.t); await p.waitForFunction((a) => window.__spel.spel.t > a, t0 + sec, { timeout: 900000, polling: 500 }); };
  await wachtSpel(0.3);
  // alle vijf bij elkaar op het gras, een paar hoopjes, en de eerste op jacht naar een kip vlakbij
  console.log(await p.evaluate(() => { const s = window.__spel, T = s.W.teckels, m = s.W.tuin;
    T.lijst.forEach((t, i) => { t.groep.position.set(m.x + i * 0.9 - 1.8, 0, m.z + 2); t.doel = { x: m.x + i * 0.9 - 1.8, z: m.z + 2 }; t.wacht = 6; t.jacht = null; });
    const k = s.kippen.lijst[2]; k.g.position.set(m.x - 1.8, 0, m.z + 3.2); k.doel = { x: k.g.position.x, z: k.g.position.z }; k.wacht = 8; T.lijst[0].jacht = { kip: k, t: 0 };
    for (let i = 0; i < 2; i++) T.lijst[3].poepT = 0.01, T.lijst[3].wacht = 3; return "klaar"; }));
  await wachtSpel(1.5);
  console.log("veren:", await p.evaluate(() => window.__spel.W.teckels.lijst[0].veren.toFixed(1)), "hoopjes:", await p.evaluate(() => window.__spel.W.drollen.length), "maten:", await p.evaluate(() => window.__spel.W.teckels.lijst.map((t) => { const b = new window.__spel.THREE.Box3().setFromObject(t.o), m = b.getSize(new window.__spel.THREE.Vector3()); return m.y.toFixed(2); }).join(",")));
  await p.evaluate(() => { const s = window.__spel, m = s.W.tuin; s.spel.modus = "kijk"; s.camera.position.set(m.x + 2.6, 1.3, m.z + 5.2); s.camera.lookAt(m.x - 0.3, 0.2, m.z + 2.4); });
  await p.waitForTimeout(2000); await p.screenshot({ path: "/tmp/lot/teckel1.png", timeout: 180000 });
  await p.evaluate(() => { const s = window.__spel, t = s.W.teckels.lijst[0].groep.position; s.camera.position.set(t.x + 0.9, 0.6, t.z + 0.9); s.camera.lookAt(t.x, 0.25, t.z); });
  await p.waitForTimeout(2000); await p.screenshot({ path: "/tmp/lot/teckel2.png", timeout: 180000 });
  await b.close(); })();
