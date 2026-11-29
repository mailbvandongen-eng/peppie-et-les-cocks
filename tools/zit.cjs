// node tools/zit.cjs — zelf zitten: naar een stoel op de middelste steiger, Zitten, een slok, een beet en aanslaan.
// Beelden: /tmp/lot/zit{1,2,3}.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 1000, height: 650 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/" + (process.env.MOOI ? "" : "?snel")); await p.waitForSelector("#menu:not([hidden])", { timeout: 300000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("wim"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  const wachtSpel = async (sec) => { const t0 = await p.evaluate(() => window.__spel.spel.t); await p.waitForFunction((a) => window.__spel.spel.t > a, t0 + sec, { timeout: 900000, polling: 500 }); };
  await wachtSpel(0.3);
  // naast een kunststofstoel op de middelste steiger
  console.log(await p.evaluate(() => { const s = window.__spel, D = s.W.domein, sm = D.steigers.find((x) => x.naam === "midden"), m = D.wereld(sm.x, 0, sm.z0 + 1);
    const st = s.W.fys.dingen.filter((d) => /stoel/.test(d.soort)).sort((a, b) => a.body.position.distanceTo(m) - b.body.position.distanceTo(m))[0], q = st.body.position;
    const binnen = D.wereld(0, 0, -1).sub(D.wereld(0, 0, 0)).normalize(); s.loop.pos.set(q.x + binnen.x * 0.8, q.y, q.z + binnen.z * 0.8); return "naast " + st.soort; }));
  await wachtSpel(0.3); console.log("knoppen:", await p.evaluate(() => [document.querySelector("#knopA").textContent, document.querySelector("#knopB").textContent, document.querySelector("#knopB").hidden]));
  await p.evaluate(() => { window.__spel.invoer.Btik = true; }); await wachtSpel(1.5);
  console.log("modus:", await p.evaluate(() => window.__spel.spel.modus), "knop:", await p.evaluate(() => document.querySelector("#knopA").textContent));
  await p.screenshot({ path: "/tmp/lot/zit1.png", timeout: 180000 });
  await p.evaluate(() => { window.__spel.invoer.Atik = true; }); await wachtSpel(1.4); await p.screenshot({ path: "/tmp/lot/zit2.png", timeout: 180000 });
  await wachtSpel(2); await p.evaluate(() => window.__spel.W.zit.testBeet()); await wachtSpel(0.4);
  console.log("bij beet:", await p.evaluate(() => document.querySelector("#knopA").textContent)); await p.screenshot({ path: "/tmp/lot/zit3.png", timeout: 180000 });
  await p.evaluate(() => { window.__spel.invoer.Atik = true; });
  await p.waitForFunction(() => window.__spel.spel.modus === "kant", null, { timeout: 600000, polling: 200 });
  console.log("na aanslaan:", await p.evaluate(() => window.__spel.spel.modus + " " + window.__spel.kant.fase + " " + window.__spel.kant.vis?.soort));
  await b.close(); })();
