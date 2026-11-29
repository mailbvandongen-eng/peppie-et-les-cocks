// node tools/fysica.cjs — losse spullen: oppakken, neerzetten op iets anders (stapelen), het water in gooien (drijven), opzij duwen.
// Beelden: /tmp/lot/fys{1,2,3}.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 900, height: 650 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/" + (process.env.MOOI ? "" : "?snel")); await p.waitForSelector("#menu:not([hidden])", { timeout: 300000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("paul"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  const fps = await p.evaluate(() => new Promise((ok) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else ok(n / 3); }; requestAnimationFrame(f); }));
  const wacht = (g) => p.waitForTimeout((g / Math.min(1, fps * 0.05)) * 1000);
  const shot = async (naam, wat) => { await p.evaluate((wat) => { const s = window.__spel, q = eval(wat); s.spel.modus = "kijk"; s.camera.position.set(q.x + 2.6, q.y + 1.8, q.z + 2.6); s.camera.lookAt(q.x, q.y + 0.4, q.z); }, wat);
    await p.waitForTimeout(2000); await p.screenshot({ path: `/tmp/lot/${naam}.png`, timeout: 180000 }); await p.evaluate(() => { window.__spel.spel.modus = "vrij"; }); };
  console.log("losse spullen:", await p.evaluate(() => window.__spel.W.fys.dingen.map((d) => d.soort).join(", ")));
  // 1. pak een stoel van de middelste steiger
  console.log(await p.evaluate(() => { const s = window.__spel, d = s.W.fys.dingen.find((d) => d.soort === "kunststofstoel"), q = d.body.position; s.loop.pos.set(q.x - 0.9, s.W.opSteiger(q.x - 0.9, q.z) ?? q.y, q.z); s.loop.yaw = Math.PI / 2; return "naast stoel"; }));
  await wacht(0.3); console.log("knop:", await p.evaluate(() => document.querySelector("#knopA").textContent));
  await p.evaluate(() => { window.__spel.invoer.Atik = true; }); await wacht(0.4);
  console.log("vast:", await p.evaluate(() => window.__spel.W.fys.vast?.soort), "knoppen:", await p.evaluate(() => [document.querySelector("#knopA").textContent, document.querySelector("#knopB").textContent]));
  await shot("fys1", "s.peppie.g.position");
  // 2. naar de rand en gooien
  await p.evaluate(() => { const s = window.__spel, D = s.W.domein, u = D.wereld(0, 0, 1).sub(D.wereld(0, 0, 0)); s.loop.yaw = Math.atan2(u.x, u.z); s.invoer.Btik = true; });
  await wacht(3);
  console.log("na gooien:", await p.evaluate(() => { const s = window.__spel, d = s.W.fys.dingen.find((d) => d.soort === "kunststofstoel"), q = d.body.position; return `y ${q.y.toFixed(2)}, in water ${s.W.inWater(q.x, q.z)}, nat ${d.nat}`; }));
  await shot("fys2", "s.W.fys.dingen.find((d) => d.soort === 'kunststofstoel').body.position");
  // 3. emmer op het krukje stapelen
  console.log(await p.evaluate(() => { const s = window.__spel, F = s.W.fys, e = F.dingen.find((d) => d.soort === "emmer"), k = F.dingen.find((d) => d.soort === "krukje"); if (!e || !k) return "geen emmer/krukje";
    F.pak(e); const kq = k.body.position; e.body.position.set(kq.x, kq.y + 0.75, kq.z); F.laatLos(false, 0); e.body.position.set(kq.x, kq.y + 0.75, kq.z); return "emmer boven krukje losgelaten"; }));
  await wacht(2.5); console.log("stapel:", await p.evaluate(() => { const F = window.__spel.W.fys, e = F.dingen.find((d) => d.soort === "emmer"), k = F.dingen.find((d) => d.soort === "krukje"); return e && k ? `emmer y ${e.body.position.y.toFixed(2)}, krukje y ${k.body.position.y.toFixed(2)}, afstand ${Math.hypot(e.body.position.x - k.body.position.x, e.body.position.z - k.body.position.z).toFixed(2)}` : "-"; }));
  await shot("fys3", "window.__spel.W.fys.dingen.find((d) => d.soort === 'krukje').body.position");
  await b.close(); })();
