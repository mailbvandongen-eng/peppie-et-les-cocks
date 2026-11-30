// node tools/blackbass.cjs — Wim met de ultralight: uitgooien, zakken, beet, dril (met sprong), aan de bek uit het water. Beelden: /tmp/lot/bass-*.png
// Beelden: /tmp/lot/rij{1,2,3}.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 720, height: 460 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/" + (process.env.MOOI ? "" : "?snel")); await p.waitForSelector("#menu:not([hidden])", { timeout: 1200000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("wim"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  // wacht tot er sec spelseconden voorbij zijn (ook als start() de klok op 0 zet)
  const st = (sec) => p.evaluate((sec) => { const s = window.__spel; for (let t = 0; t < sec; t += 0.05) s.MISSIES.belly[1](0.05); }, sec);
  await p.evaluate(async () => { const s = window.__spel, eb = s.eigenBoot(); await s.start("belly", { boot: eb }); const k = s.W.kolken[0]; s.belly.pos.set(k[0], 0, k[1]); s.wimH.actief = 2; for (let i = 0; i < 4; i++) s.MISSIES.belly[1](0.05); });
  const fase = () => p.evaluate(() => window.__spel.W.ul.fase);
  console.log("start:", await fase(), await p.evaluate(() => document.querySelector("#knopA").dataset.t ?? document.querySelector("#knopA").textContent));
  await p.evaluate(() => { window.__spel.invoer.Atik = true; }); await st(0.1); console.log("na A:", await fase()); await st(0.4);
  await p.screenshot({ path: "/tmp/lot/bass-werp.png", timeout: 240000 });
  await st(1.5); console.log("na de vlucht:", await fase(), await p.evaluate(() => { const S = window.__spel.W.ul.__S, b = window.__spel.belly.pos; return { afstand: +Math.hypot(S.p.x - b.x, S.p.z - b.z).toFixed(1), y: +S.p.y.toFixed(2), structuur: +window.__spel.W.ul.structuur(S.p.x, S.p.z).toFixed(1) }; }));
  await st(8); console.log("na zakken:", await fase());
  // beet forceren, aanslaan, drillen met A vast
  await p.evaluate(() => { const S = window.__spel.W.ul.__S; S.fase = "beet"; S.t = 0; S.beetT = 2; S.nooitLos = true; window.__spel.invoer.Atik = true; }); await st(0.1); console.log("aangeslagen:", await fase());
  await p.evaluate(() => { window.__spel.invoer.A = true; }); let sprong = false;
  for (let i = 0; i < 60 && (await fase()) === "dril"; i++) { await st(0.5); if (!sprong && await p.evaluate(() => window.__spel.W.ul.__S.sprong > 0.3)) { sprong = true; await p.screenshot({ path: "/tmp/lot/bass-sprong.png", timeout: 240000 }); } }
  await p.evaluate(() => { window.__spel.invoer.A = false; }); console.log("na de dril:", await fase(), "sprong gezien:", sprong, "sprongen:", await p.evaluate(() => window.__spel.W.ul.__S.sprongen));
  if ((await fase()) === "landen") { await st(2.4); if (process.env.ROOD) await p.evaluate(() => window.__spel.W.ul.__vis.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set("#ff0000"); o.material.emissive?.set("#ff0000"); o.material.map = null; o.material.emissiveMap = null; o.material.transparent = false; } })); console.log("vis bij het vasthouden:", await p.evaluate(() => { const s = window.__spel, v = s.W.ul.__vis, b = new s.THREE.Box3().setFromObject(v, true), k = s.wim.m.plek("DEF-head"); return { zichtbaar: v.visible, schaal: +v.scale.x.toFixed(3), plek: v.position.toArray().map((x) => +x.toFixed(2)), maat: b.getSize(new s.THREE.Vector3()).toArray().map((x) => +x.toFixed(2)), kop: k.toArray().map((x) => +x.toFixed(2)), fase: s.W.ul.fase, t: +s.W.ul.__S.t.toFixed(1) }; })); await p.screenshot({ path: "/tmp/lot/bass-vast.png", timeout: 240000 }); await st(3); }
  console.log("wie zit bij de boot:", await p.evaluate(() => { const s = window.__spel, b = s.belly.pos; return Object.entries(s.C).map(([n, w]) => n + " " + Math.hypot(w.g.position.x - b.x, w.g.position.z - b.z).toFixed(1) + (w.g.visible ? "" : " (weg)") + (w.zit ? " zit" : "")).join(", "); }));
  console.log("eind:", await fase(), "gevangen:", await p.evaluate(() => window.__spel.W.ul.__S.gevangen));
  await b.close(); })();
