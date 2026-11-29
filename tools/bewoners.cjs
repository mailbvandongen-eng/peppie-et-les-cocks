// node tools/bewoners.cjs — Jan (mank, hand in de rug, voorover), Nicole (ruimt een hoopje op) en de Pleurisbeesten.
// Beelden: /tmp/lot/bew{1,2,3,4}.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 720, height: 460 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/" + (process.env.MOOI ? "" : "?snel")); await p.waitForSelector("#menu:not([hidden])", { timeout: 300000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  const wachtSpel = (sec) => p.evaluate((sec) => new Promise((ok) => { let som = 0, vorig = window.__spel.spel.t; const f = () => { const t = window.__spel.spel.t; som += t >= vorig ? t - vorig : t; vorig = t; if (som >= sec) ok(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }), sec);
  const kijk = async (naam, wat, a, h) => { await p.evaluate(([wat, a, h]) => { const s = window.__spel, q = eval(wat).clone(), y = s.W.hoogte(q.x, q.z); s.spel.modus = "kijk"; s.camera.position.set(q.x + a * 0.8, y + h, q.z + a * 0.6); s.camera.lookAt(q.x, y + h * 0.45, q.z); }, [wat, a, h]);
    await p.waitForTimeout(2000); await p.screenshot({ path: `/tmp/lot/${naam}.png`, timeout: 180000 }); await p.evaluate(() => { window.__spel.spel.modus = "vrij"; }); };
  await wachtSpel(0.3);
  // Jan in de tuin: eerst hand in de rug, dan voorover
  await p.evaluate(() => { const s = window.__spel, w = s.W.bewonersLijst[0], m = s.W.tuin; w.g.position.set(m.x + 3, s.W.hoogte(m.x + 3, m.z), m.z); s.W.__J = true; });
  const zetJan = (h) => p.evaluate((h) => { const J = window.__spel.W.bewoners; J.__zet?.(h); }, h);
  await p.evaluate(() => { const s = window.__spel; s.W.bewoners.__zet = (h) => { const J = s.W.bewoners.__J ?? null; }; });
  await p.evaluate(() => window.__spel.W.bewoners.zetJan?.("rug", 20)); await wachtSpel(1.5); await kijk("bew1", "s.W.bewonersLijst[0].g.position", 2.4, 1.3);
  await p.evaluate(() => window.__spel.W.bewoners.zetJan?.("knieen", 20)); await wachtSpel(2); await kijk("bew2", "s.W.bewonersLijst[0].g.position", 2.4, 1.2);
  // Nicole naar een hoopje
  console.log(await p.evaluate(() => { const s = window.__spel, T = s.W.teckels, n = s.W.bewonersLijst[1], m = s.W.tuin; T.lijst[2].groep.position.set(m.x - 3, 0, m.z + 1); T.__poep?.(T.lijst[2]); n.g.position.set(m.x - 5, s.W.hoogte(m.x - 5, m.z), m.z + 1); return "hoopjes " + T.drollen.length; }));
  await wachtSpel(4); console.log("hoopjes na 4 s:", await p.evaluate(() => window.__spel.W.drollen.length)); await kijk("bew3", "s.W.bewonersLijst[1].g.position", 2.6, 1.3);
  await wachtSpel(4); console.log("hoopjes na 8 s:", await p.evaluate(() => window.__spel.W.drollen.length));
  // de teckels bij elkaar (camera op hoogte)
  await p.evaluate(() => { const s = window.__spel, m = s.W.tuin; s.W.teckels.lijst.forEach((t, i) => { t.groep.position.set(m.x + i * 0.9 - 1.8, 0, m.z + 4); t.wacht = 8; t.jacht = null; t.doel = { x: t.groep.position.x, z: t.groep.position.z }; }); s.W.teckels.lijst[1].veren = 20; });
  await wachtSpel(0.5); await kijk("bew4", "new window.__spel.THREE.Vector3(window.__spel.W.tuin.x, 0, window.__spel.W.tuin.z + 4)", 3, 1.4);
  await b.close(); })();
