// node tools/rij.cjs — rijden en meevragen: vraag Dave mee, loop naar de RAV4, stap in, rij een stuk, stap uit (Dave stapt ook uit).
// Beelden: /tmp/lot/rij{1,2,3}.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 720, height: 460 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/" + (process.env.MOOI ? "" : "?snel")); await p.waitForSelector("#menu:not([hidden])", { timeout: 300000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("paul"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  // wacht tot er sec spelseconden voorbij zijn (ook als start() de klok op 0 zet)
  const wachtSpel = (sec) => p.evaluate((sec) => new Promise((ok) => { let som = 0, vorig = window.__spel.spel.t; const f = () => { const t = window.__spel.spel.t; som += t >= vorig ? t - vorig : t; vorig = t; if (som >= sec) ok(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }), sec);
  await wachtSpel(0.3);
  // 1. Dave meevragen op de steiger
  await p.evaluate(() => { const s = window.__spel, w = s.dave, D = s.W.domein, binnen = D.wereld(0, 0, -1).sub(D.wereld(0, 0, 0)).normalize(); s.loop.pos.copy(w.g.position).addScaledVector(binnen, 1.0); });
  await wachtSpel(0.3); console.log("bij Dave:", await p.evaluate(() => [document.querySelector("#knopA").textContent, document.querySelector("#knopB").textContent]));
  await p.evaluate(() => { window.__spel.invoer.Btik = true; }); await wachtSpel(0.3); console.log("Dave volgt:", await p.evaluate(() => !!window.__spel.dave.volgt));
  // 2. naar de RAV4 (Dave komt achter je aan)
  await p.evaluate(() => { const s = window.__spel, a = s.W.autos.rav4.position, D = s.W.domein, zij = D.wereld(1, 0, 0).sub(D.wereld(0, 0, 0)).normalize(); s.loop.pos.set(a.x + zij.x * 2, 0, a.z + zij.z * 2); });
  await wachtSpel(3); console.log("Dave afstand:", await p.evaluate(() => { const s = window.__spel, a = s.dave.g.position, b = s.loop.pos; return Math.hypot(a.x - b.x, a.z - b.z).toFixed(1); }), "knop:", await p.evaluate(() => document.querySelector("#knopA").textContent));
  await p.screenshot({ path: "/tmp/lot/rij1.png", timeout: 180000 });
  await p.evaluate(() => { window.__spel.invoer.Atik = true; }); await wachtSpel(0.3); console.log("modus:", await p.evaluate(() => window.__spel.spel.modus));
  // 3. rijden: 4 seconden gas, iets naar rechts
  await wachtSpel(1.5); const start = await p.evaluate(() => { const a = window.__spel.W.autos.rav4.position; return [a.x, a.z]; });
  await p.evaluate(() => { window.__spel.invoer.toets.KeyW = true; window.__spel.invoer.toets.KeyD = true; }); await wachtSpel(2); await p.evaluate(() => { window.__spel.invoer.toets.KeyD = false; }); await wachtSpel(2);
  await p.screenshot({ path: "/tmp/lot/rij2.png", timeout: 180000 });
  await p.evaluate(() => { window.__spel.invoer.toets.KeyW = false; }); await wachtSpel(2);
  console.log("gereden m:", await p.evaluate((s0) => { const a = window.__spel.W.autos.rav4.position; return Math.hypot(a.x - s0[0], a.z - s0[1]).toFixed(1); }, start));
  await p.evaluate(() => { window.__spel.invoer.Btik = true; }); await wachtSpel(1.5);
  console.log("na uitstappen:", await p.evaluate(() => window.__spel.spel.modus + " Dave zichtbaar " + window.__spel.dave.g.visible));
  await p.screenshot({ path: "/tmp/lot/rij3.png", timeout: 180000 });
  await b.close(); })();
