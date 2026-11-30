// node tools/kabel.cjs — Wims kabeltje: als Wim is het strepenscherm zwart tot hij het kabeltje vindt; dan werkt het weer. Beeld: /tmp/lot/kabel.png
// Beelden: /tmp/lot/rij{1,2,3}.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 720, height: 460 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/" + (process.env.MOOI ? "" : "?snel")); await p.waitForSelector("#menu:not([hidden])", { timeout: 300000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("wim"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  // wacht tot er sec spelseconden voorbij zijn (ook als start() de klok op 0 zet)
  const wachtSpel = (sec) => p.evaluate((sec) => new Promise((ok) => { let som = 0, vorig = window.__spel.spel.t; const f = () => { const t = window.__spel.spel.t; som += t >= vorig ? t - vorig : t; vorig = t; if (som >= sec) ok(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }), sec);
  const zwart = () => p.evaluate(() => { const c = document.querySelector("#scope"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let som = 0; for (let i = 0; i < d.length; i += 400) som += d[i] + d[i + 1] + d[i + 2]; return som / (d.length / 400) < 30; });
  console.log("kwijt bij start:", await p.evaluate(() => window.__spel.W.kabel.kwijt));
  await p.evaluate(async () => { await window.__spel.start("belly"); }); await wachtSpel(1.5);
  console.log("scherm zwart zonder kabeltje:", await zwart());
  await p.evaluate(async () => { const s = window.__spel; await s.start("vrij"); s.loop.pos.copy(s.W.kabel.plek); }); await wachtSpel(0.5);
  console.log("kabeltje gevonden:", await p.evaluate(() => !window.__spel.W.kabel.kwijt));
  await p.evaluate(async () => { await window.__spel.start("belly"); }); await wachtSpel(2);
  console.log("scherm werkt met kabeltje:", !(await zwart()));
  await p.screenshot({ path: "/tmp/lot/kabel.png", timeout: 240000 }); await b.close(); })();
