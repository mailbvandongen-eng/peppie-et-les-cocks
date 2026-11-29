// node tools/vecht.cjs — vechten en botsen: schop een kip de lucht in, sla een maat (hij vecht terug), loop tegen de tafel.
// Beelden in /tmp/lot/vecht{1,2,3}.png; uitkomsten op de console.
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 900, height: 700 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/" + (process.env.MOOI ? "" : "?snel")); await p.waitForSelector("#menu:not([hidden])", { timeout: 300000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("paul"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  const fps = await p.evaluate(() => new Promise((ok) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else ok(n / 3); }; requestAnimationFrame(f); }));
  const wacht = (g) => p.waitForTimeout((g / Math.min(1, fps * 0.05)) * 1000);
  console.log("blokken", await p.evaluate(() => window.__spel.W.blokken.length), "knoppen zichtbaar", await p.evaluate(() => !document.querySelector("#vecht").hidden));
  // 1. een kip: zet hem vlak voor je en schop
  console.log(await p.evaluate(() => { const s = window.__spel, k = s.kippen.lijst[3], q = k.g.position, L = s.loop; L.pos.set(q.x, q.y, q.z - 0.7); L.yaw = 0; s.W.vecht.schop(); return "schop gegeven"; }));
  await wacht(0.6); console.log("kip vliegt:", await p.evaluate(() => { const k = window.__spel.kippen.lijst[3]; return !!k.vlucht && k.g.position.y.toFixed(2); }));
  await p.evaluate(() => { const s = window.__spel, k = s.kippen.lijst[3], h = k.g.position; s.spel.modus = "kijk"; s.camera.position.set(h.x + 3, h.y + 1, h.z + 3); s.camera.lookAt(h.x, h.y, h.z); });
  await p.waitForTimeout(1500); await p.screenshot({ path: "/tmp/lot/vecht1.png" }); await p.evaluate(() => { window.__spel.spel.modus = "vrij"; });
  // 2. een maat: Dave op de steiger, drie klappen
  await p.evaluate(() => { const s = window.__spel, w = s.dave, f = { x: Math.sin(w.g.rotation.y), z: Math.cos(w.g.rotation.y) }, L = s.loop; L.pos.set(w.g.position.x + f.x * 0.9, w.g.position.y, w.g.position.z + f.z * 0.9); L.yaw = Math.atan2(-f.x, -f.z); s.W.vecht.sla(); });
  for (let i = 0; i < 2; i++) { await wacht(0.5); await p.evaluate(() => window.__spel.W.vecht.sla()); }
  await wacht(1.2); console.log("Dave:", await p.evaluate(() => JSON.stringify(window.__spel.dave.vecht && { fase: window.__spel.dave.vecht.fase, hp: window.__spel.dave.vecht.hp })));
  await p.evaluate(() => { const s = window.__spel, w = s.dave, h = w.g.position, L = s.loop.pos; s.spel.modus = "kijk"; const m = h.clone().lerp(L, 0.5); s.camera.position.set(m.x + 3, m.y + 1.6, m.z + 2); s.camera.lookAt(m.x, m.y + 0.9, m.z); });
  await p.waitForTimeout(1500); await p.screenshot({ path: "/tmp/lot/vecht2.png" }); await p.evaluate(() => { window.__spel.spel.modus = "vrij"; });
  await wacht(4); console.log("Dave later:", await p.evaluate(() => JSON.stringify(window.__spel.dave.vecht && { fase: window.__spel.dave.vecht.fase })), "jij wankelde:", await p.evaluate(() => window.__spel.loop.wankel !== undefined));
  // 3. botsen: loop recht op de picknicktafel af
  console.log("tafel:", await p.evaluate(() => { const s = window.__spel, t = s.W.tafel.position, L = s.loop; L.pos.set(t.x + 2.5, 0, t.z); L.yaw = -Math.PI / 2; s.invoer.toets.KeyW = true; s.cam.yaw = L.yaw + Math.PI; return "op weg"; }));
  await wacht(1.5); console.log("afstand tot tafelmidden:", await p.evaluate(() => { const s = window.__spel; s.invoer.toets.KeyW = false; const t = s.W.tafel.position, L = s.loop.pos; return Math.hypot(t.x - L.x, t.z - L.z).toFixed(2); }));
  await p.screenshot({ path: "/tmp/lot/vecht3.png" });
  await b.close(); })();
