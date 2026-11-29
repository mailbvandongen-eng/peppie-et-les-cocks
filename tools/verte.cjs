// node tools/verte.cjs — de verte (echte overkant en heuvels), de knoppen in hun nieuwe stijl, Paul met GoPro die een krat draagt.
// Beelden: /tmp/lot/verte{1,2}.png, /tmp/lot/krat.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 900, height: 560 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/"); await p.waitForSelector("#menu:not([hidden])", { timeout: 400000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("paul"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  const wachtSpel = (sec) => p.evaluate((sec) => new Promise((ok) => { let som = 0, vorig = window.__spel.spel.t; const f = () => { const t = window.__spel.spel.t; som += t >= vorig ? t - vorig : t; vorig = t; if (som >= sec) ok(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }), sec);
  await wachtSpel(0.3);
  // de verte vanaf de middelste steiger, over het water
  await p.evaluate(() => { const s = window.__spel, D = s.W.domein, sm = D.steigers.find((x) => x.naam === "midden"), a = D.wereld(sm.x, 0, sm.z0 + 2), b = D.wereld(sm.x + 10, 0, sm.z0 + 200); s.spel.modus = "kijk"; s.camera.position.set(a.x, 3, a.z); s.camera.lookAt(b.x, 8, b.z); });
  await p.waitForTimeout(3000); await p.screenshot({ path: "/tmp/lot/verte1.png", timeout: 240000 });
  await p.evaluate(() => { const s = window.__spel, a = s.W.tuin; s.camera.position.set(a.x, 45, a.z + 30); s.camera.lookAt(a.x + 200, 0, a.z - 600); });
  await p.waitForTimeout(3000); await p.screenshot({ path: "/tmp/lot/verte2.png", timeout: 240000 });
  // het huis vanaf het zwembad (zoals ref/huis-zwembad-1.jpg) en vanaf de tuin (de afstand tot de schuur)
  for (const [naam, c, d] of [["huis1", [16, 1.7, 13], [2, 2.5, -2]], ["huis2", [30, 1.8, 16], [14, 2.5, -2]], ["huis3", [6, 4, -32], [0, 2, -8]]]) {
    await p.evaluate(([c, d]) => { const s = window.__spel, D = s.W.domein, a = D.wereld(c[0], 0, c[2]), b = D.wereld(d[0], 0, d[2]); s.spel.modus = "kijk"; s.camera.position.set(a.x, s.W.hoogte(a.x, a.z) + c[1], a.z); s.camera.lookAt(b.x, s.W.hoogte(b.x, b.z) + d[1], b.z); }, [c, d]);
    await p.waitForTimeout(3000); await p.screenshot({ path: `/tmp/lot/${naam}.png`, timeout: 240000 }); }
  // Paul pakt de krat op de middelste steiger
  await p.evaluate(() => { const s = window.__spel; s.spel.modus = "vrij"; const k = s.W.fys.dingen.find((d) => d.soort === "krat"), q = k.body.position, D = s.W.domein, binnen = D.wereld(0, 0, -1).sub(D.wereld(0, 0, 0)).normalize(); s.loop.pos.set(q.x + binnen.x * 0.7, q.y, q.z + binnen.z * 0.7); s.loop.yaw = Math.atan2(-binnen.x, -binnen.z); });
  await wachtSpel(0.3); console.log("knop bij krat:", await p.evaluate(() => document.querySelector("#knopA").textContent));
  await p.evaluate(() => { window.__spel.invoer.Atik = true; }); await wachtSpel(0.6); console.log("draagt:", await p.evaluate(() => window.__spel.W.fys.vast?.soort));
  await p.evaluate(() => { const s = window.__spel, a = s.peppie.g.position, r = new s.THREE.Vector3(-Math.cos(s.loop.yaw), 0, Math.sin(s.loop.yaw)); s.spel.modus = "kijk"; s.camera.position.copy(a).addScaledVector(r, 2.2).add(new s.THREE.Vector3(0, 1.3, 0)); s.camera.lookAt(a.x, a.y + 1.0, a.z); });
  await p.waitForTimeout(3000); await p.screenshot({ path: "/tmp/lot/krat.png", timeout: 240000 });
  await b.close(); })();
