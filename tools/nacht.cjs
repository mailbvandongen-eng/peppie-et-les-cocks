// node tools/nacht.cjs — (1) de nacht op de middelste steiger (steigertalk in het donker), (2) de groene boot: instappen, naar de
// boei varen, een lijn uitleggen, terug, uitstappen, een beet en aanslaan. Beelden: /tmp/lot/nacht{1,2}.png, /tmp/lot/groen{1,2}.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 720, height: 460 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/" + (process.env.MOOI ? "" : "?snel")); await p.waitForSelector("#menu:not([hidden])", { timeout: 300000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("paul"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  const wachtSpel = (sec) => p.evaluate((sec) => new Promise((ok) => { let som = 0, vorig = window.__spel.spel.t; const f = () => { const t = window.__spel.spel.t; som += t >= vorig ? t - vorig : t; vorig = t; if (som >= sec) ok(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }), sec);
  await wachtSpel(0.3);
  // 2. de groene boot (eerst, bij daglicht)
  await p.evaluate(() => { const s = window.__spel, b = s.W.groen.boot.position; s.loop.pos.set(b.x - 1.5, 0, b.z); });
  await wachtSpel(0.3); console.log("bij de boot:", await p.evaluate(() => document.querySelector("#knopA").textContent));
  await p.evaluate(() => { window.__spel.invoer.Atik = true; }); await wachtSpel(0.5); console.log("modus:", await p.evaluate(() => window.__spel.spel.modus));
  await p.evaluate(() => { const s = window.__spel, g = s.W.groen, b = g.boot, d = g.boeiPlek; b.position.set(d.x + 2, 0, d.z); });   // naar de boei (vooruitgespoeld)
  await wachtSpel(0.5); console.log("bij de boei:", await p.evaluate(() => document.querySelector("#knopA").textContent));
  await p.screenshot({ path: "/tmp/lot/groen1.png", timeout: 180000 });
  await p.evaluate(() => { window.__spel.invoer.Atik = true; }); await wachtSpel(0.3);
  console.log("uitgelegd:", await p.evaluate(() => window.__spel.W.groen.hengels.filter((h) => h.uit).length));
  // 4 s varen
  await p.evaluate(() => { window.__spel.invoer.toets.KeyW = true; }); await wachtSpel(3); await p.evaluate(() => { window.__spel.invoer.toets.KeyW = false; });
  console.log("gevaren:", await p.evaluate(() => { const s = window.__spel, b = s.W.groen.boot.position, d = s.W.groen.boeiPlek; return Math.hypot(b.x - d.x - 2, b.z - d.z).toFixed(1); }));
  await p.evaluate(() => { const s = window.__spel, g = s.W.groen; g.boot.position.set(s.W.domein.wereld(16.5 - 0.6, 0, s.W.domein.oeverZ(16.5) + 2.4).x, 0, s.W.domein.wereld(16.5 - 0.6, 0, s.W.domein.oeverZ(16.5) + 2.4).z); });
  await wachtSpel(0.3); console.log("terug:", await p.evaluate(() => document.querySelector("#knopB").textContent));
  await p.evaluate(() => { window.__spel.invoer.Btik = true; }); await wachtSpel(0.5);
  await p.evaluate(() => { const s = window.__spel, h = s.W.groen.hengels.find((x) => x.uit); s.W.groen.testBeet(); s.loop.pos.set(h.voet.x - 1, 0, h.voet.z); });
  await wachtSpel(0.4); console.log("bij de hengel:", await p.evaluate(() => document.querySelector("#knopA").textContent));
  await p.evaluate(() => { const s = window.__spel, h = s.W.groen.hengels[0].voet; s.spel.modus = "kijk"; s.camera.position.set(h.x - 4, h.y + 2.5, h.z - 4); s.camera.lookAt(h.x, h.y + 0.8, h.z); });
  await p.waitForTimeout(2000); await p.screenshot({ path: "/tmp/lot/groen2.png", timeout: 180000 }); await p.evaluate(() => { window.__spel.spel.modus = "vrij"; });
  await p.evaluate(() => { window.__spel.invoer.Atik = true; }); await p.waitForFunction(() => window.__spel.spel.modus === "kant", null, { timeout: 600000, polling: 200 });
  console.log("na aanslaan:", await p.evaluate(() => window.__spel.spel.modus + " " + window.__spel.kant.fase));
  await p.evaluate(() => { window.__spel.start("vrij", { hier: true }); });
  // 1. de nacht: steigertalk in het donker
  await p.evaluate(() => document.querySelector("#nachtKnop").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))); await wachtSpel(3.5);
  await p.evaluate(() => document.querySelector("#talk").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))); await wachtSpel(2);
  await p.screenshot({ path: "/tmp/lot/nacht1.png", timeout: 180000 });
  await p.evaluate(() => { const s = window.__spel; s.W.talk.stop(); s.start("vrij", { hier: true }); const m = s.W.tuin; s.loop.pos.set(m.x, 0, m.z); s.loop.yaw = s.W.domein.yaw ?? 0; }); await wachtSpel(1.5);
  await p.screenshot({ path: "/tmp/lot/nacht2.png", timeout: 180000 });
  await b.close(); })();
