// node tools/drijf.cjs — (1) een stoel en een emmer het water in: ze moeten blijven drijven; (2) jij proost met Dave op de steiger:
// jullie heffen allebei een fles. Beelden: /tmp/lot/drijf.png, /tmp/lot/proostjij.png
const { chromium } = require("/root/tools/pw/node_modules/playwright-core"); const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".mp3": "audio/mpeg" };
(async () => { const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 1000, height: 650 } });
  await p.route("http://spel.test/**", (r) => { let f = new URL(r.request().url()).pathname; if (f.endsWith("/")) f += "index.html"; f = path.join(ROOT, f); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: T[path.extname(f)] ?? "application/octet-stream" } : { status: 404 }); });
  p.on("pageerror", (e) => console.log("FOUT", e.message));
  await p.goto("http://spel.test/" + (process.env.MOOI ? "" : "?snel")); await p.waitForSelector("#menu:not([hidden])", { timeout: 300000 });
  await p.evaluate(async () => { const s = window.__spel; s.kiesSpeler("paul"); document.querySelector("#menu").hidden = true; await s.start("vrij"); });
  const wachtSpel = async (sec) => { const t0 = await p.evaluate(() => window.__spel.spel.t); await p.waitForFunction((a) => window.__spel.spel.t > a, t0 + sec, { timeout: 900000, polling: 500 }); };
  await wachtSpel(0.3);
  const ALLEEN_PROOST = process.argv[2] === "proost";
  // 1. drijven: een stoel en een emmer 3 m voor de middelste steiger in het water laten vallen
  if (!ALLEEN_PROOST) await p.evaluate(() => { const s = window.__spel, F = s.W.fys, D = s.W.domein, sm = D.steigers.find((x) => x.naam === "midden"), plek = D.wereld(sm.x, 0, sm.z0 + 5.5);
    ["kunststofstoel", "emmer"].forEach((soort, i) => { const d = F.dingen.find((x) => x.soort === soort); d.body.wakeUp(); d.body.position.set(plek.x + i * 1.2, 1.2, plek.z); d.body.velocity.set(0, 0, 0); }); });
  if (!ALLEEN_PROOST) for (const t of [1, 3, 6]) { await wachtSpel(t === 1 ? 1 : t === 3 ? 2 : 3); console.log(`na ${t} s:`, await p.evaluate(() => window.__spel.W.fys.dingen.filter((d) => d.nat).map((d) => `${d.soort} y=${d.body.position.y.toFixed(2)}`).join(", ") || "niets nat")); }
  if (!ALLEEN_PROOST) await p.evaluate(() => { const s = window.__spel, d = s.W.fys.dingen.find((x) => x.soort === "kunststofstoel").body.position; s.spel.modus = "kijk"; s.camera.position.set(d.x + 2.5, 1.6, d.z - 2.5); s.camera.lookAt(d.x, 0, d.z); });
  if (!ALLEEN_PROOST) await p.waitForTimeout(2000); if (!ALLEEN_PROOST) await p.screenshot({ path: "/tmp/lot/drijf.png", timeout: 180000 }); await p.evaluate(() => { window.__spel.spel.modus = "vrij"; });
  // 2. proosten: Paul naast Dave op de steiger
  await p.evaluate(() => { const s = window.__spel, w = s.dave, D = s.W.domein, binnen = D.wereld(0, 0, -1).sub(D.wereld(0, 0, 0)).normalize(); s.loop.pos.copy(w.g.position).addScaledVector(binnen, 1.0);   /* naast Dave, op de steiger */ });
  await wachtSpel(0.3); console.log("knop:", await p.evaluate(() => document.querySelector("#knopA").textContent));
  await p.evaluate(() => { window.__spel.invoer.Atik = true; }); await wachtSpel(2.3);
  console.log("jij hebt een fles:", await p.evaluate(() => !!window.__spel.peppie.eigen?.visible));
  console.log("posities:", await p.evaluate(() => { const s = window.__spel, a = s.peppie.g.position, c = s.dave.g.position; return `paul ${a.x.toFixed(1)},${a.z.toFixed(1)} dave ${c.x.toFixed(1)},${c.z.toFixed(1)}`; }));
  await p.evaluate(() => { const s = window.__spel, a = s.peppie.g.position, c = s.dave.g.position, d = c.clone().sub(a).setY(0).normalize(), r = new s.THREE.Vector3(-d.z, 0, d.x), m = a.clone().lerp(c, 0.5);
    s.spel.modus = "kijk"; s.camera.position.copy(m).addScaledVector(r, 2.2).addScaledVector(d, -0.4).add(new s.THREE.Vector3(0, 1.5, 0)); s.camera.lookAt(m.x, a.y + 1.35, m.z); });
  await p.waitForTimeout(2000); await p.screenshot({ path: "/tmp/lot/proostjij.png", timeout: 180000 });
  await b.close(); })();
