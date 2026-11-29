// node tools/proost.cjs — jij staat ACHTER Dave op de steiger en proost: hij moet zich eerst omdraaien. /tmp/lot/proost{1,2,3}.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 900, height: 700 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/" + (process.env.MOOI ? "" : "?snel")); await p.waitForSelector("#menu:not([hidden])", { timeout: 300000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("bob"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  await p.waitForTimeout(8000);
  // Bob achter Paul (1,4 m), dan proosten; de camera kijkt van opzij
  await p.evaluate(() => { const s = window.__spel, w = s.C.paul, f = new s.THREE.Vector3(Math.sin(w.g.rotation.y), 0, Math.cos(w.g.rotation.y));
    const q = w.g.position.clone().addScaledVector(f, -1.4); s.loop.pos.copy(q); s.loop.yaw = Math.atan2(f.x, f.z); s.W.leven.proost(w); });
  const fps = await p.evaluate(() => new Promise((ok) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else ok(n / 3); }; requestAnimationFrame(f); }));
  const sec = (g) => (g / Math.min(1, fps * 0.05)) * 1000;
  for (const [naam, wacht] of [["proost1", 0.6], ["proost2", 1.4], ["proost3", 1.6]]) {
    await p.waitForTimeout(sec(wacht));
    await p.evaluate(() => { const s = window.__spel, w = s.C.paul, h = w.m.plek("DEF-head"), f = new s.THREE.Vector3(Math.sin(w.plekYaw), 0, Math.cos(w.plekYaw)), r = new s.THREE.Vector3(-f.z, 0, f.x);
      s.spel.modus = "kijk"; s.camera.position.copy(h).addScaledVector(r, 3).add(new s.THREE.Vector3(0, 0.3, 0)); s.camera.lookAt(h.x, h.y - 0.5, h.z); });
    await p.waitForTimeout(1500); await p.screenshot({ path: `/tmp/lot/${naam}.png` });
    await p.evaluate(() => { window.__spel.spel.modus = "vrij"; }); }
  await b.close(); })();
